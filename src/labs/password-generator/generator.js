/*
 * Password model: no DOM, so it can be exercised on its own.
 *
 * A password is an array of characters that remember where they came from:
 *   { ch, kind: 'word', word, src, len }   generated letter (src/len identify the original word)
 *   { ch, kind: 'word', word, typed }      typed by hand, attached to a word
 *   { ch, kind: 'space', typed }           typed is set when a person typed the space
 *   { ch, kind: 'symbol' | 'number' }      added by a stepper
 * A word's first character can carry joined: true, meaning a person deleted the space
 * before it. That lets each option change only generated characters and leave anything
 * typed by hand alone: letters, capitals, and spaces added or deleted.
 */
(function (root) {
  'use strict';

  var WORD_COUNT = 4;
  var MAX_EXTRAS = 5;
  var SETS = { symbol: '!@#$%&*?-_', number: '0123456789' };
  var TYPED_BITS_PER_CHAR = 2;
  var nextId = 1;

  // Unbiased random integer in [0, max): values past the last full multiple are redrawn.
  function randomInt(max) {
    var limit = Math.floor(0x100000000 / max) * max;
    var buffer = new Uint32Array(1);
    do {
      root.crypto.getRandomValues(buffer);
    } while (buffer[0] >= limit);
    return buffer[0] % max;
  }

  function isExtra(char) {
    return Boolean(char) && (char.kind === 'symbol' || char.kind === 'number');
  }

  function isWord(char) {
    return Boolean(char) && char.kind === 'word';
  }

  function toText(chars) {
    return chars.map(function (char) { return char.ch; }).join('');
  }

  function count(chars, kind) {
    return chars.filter(function (char) { return char.kind === kind; }).length;
  }

  // Renumber words 0..n-1. A space inside a word splits it in two.
  function renumber(chars) {
    var id = -1;
    var previous = null;
    var spaced = false;
    return chars.map(function (char) {
      if (char.kind === 'space') spaced = true;
      if (!isWord(char)) return char;
      if (id === -1 || spaced || char.word !== previous) id += 1;
      previous = char.word;
      spaced = false;
      return Object.assign({}, char, { word: id });
    });
  }

  function groupWords(chars) {
    var words = [];
    chars.forEach(function (char) {
      if (!isWord(char)) return;
      (words[char.word] = words[char.word] || []).push(char);
    });
    return words;
  }

  function firstIndexOfWord(chars, word) {
    return chars.findIndex(function (char) { return isWord(char) && char.word === word; });
  }

  // Slots run start, each gap, end. An extra's slot is the number of words begun before it.
  function slotCounts(chars, kind) {
    var counts = new Array(groupWords(chars).length + 1).fill(0);
    var begun = 0;
    chars.forEach(function (char) {
      if (isWord(char)) begun = char.word + 1;
      if (char.kind === kind) counts[begun] += 1;
    });
    return counts;
  }

  function addExtra(chars, kind) {
    var counts = slotCounts(chars, kind);
    var slot = counts.indexOf(Math.min.apply(null, counts));
    var index = slot === counts.length - 1 ? chars.length : firstIndexOfWord(chars, slot);
    if (kind === 'symbol') {
      while (index > 0 && chars[index - 1].kind === 'number') index -= 1;
    }
    var set = SETS[kind];
    var result = chars.slice();
    result.splice(index, 0, { ch: set[randomInt(set.length)], kind: kind });
    return result;
  }

  function removeExtra(chars, kind) {
    var counts = slotCounts(chars, kind);
    var slot = counts.lastIndexOf(Math.max.apply(null, counts));
    var begun = 0;
    var index = -1;
    chars.forEach(function (char, i) {
      if (isWord(char)) begun = char.word + 1;
      if (char.kind === kind && begun === slot) index = i;
    });
    return chars.filter(function (_, i) { return i !== index; });
  }

  function setCount(chars, kind, target) {
    while (count(chars, kind) < target) chars = addExtra(chars, kind);
    while (count(chars, kind) > target) chars = removeExtra(chars, kind);
    return chars;
  }

  function setSpaces(chars, on) {
    // Typed spaces stay; a hand-deleted space (joined) isn't put back.
    if (!on) return chars.filter(function (char) { return char.kind !== 'space' || char.typed; });

    var result = [];
    var lastWord = null;
    var spaced = false;
    var lastWordEnd = 0;
    chars.forEach(function (char) {
      if (isWord(char) && lastWord !== null && char.word !== lastWord && !spaced && !char.joined) {
        result.splice(lastWordEnd, 0, { ch: ' ', kind: 'space' });
      }
      result.push(char);
      if (char.kind === 'space') spaced = true;
      if (isWord(char)) {
        lastWord = char.word;
        lastWordEnd = result.length;
        spaced = false;
      }
    });
    return result;
  }

  function setCaps(chars, on) {
    var done = {};
    return chars.map(function (char) {
      if (!isWord(char) || done[char.word] || !/\p{L}/u.test(char.ch)) return char;
      done[char.word] = true;
      if (char.typed) return char; // A capital (or lowercase) typed by hand stays as typed.
      var ch = on ? char.ch.toUpperCase() : char.ch.toLowerCase();
      return ch.length === 1 ? Object.assign({}, char, { ch: ch }) : char;
    });
  }

  function generate(list, options) {
    var chars = [];
    var picked = {};
    for (var i = 0; i < WORD_COUNT; i += 1) {
      var word;
      do {
        word = list[randomInt(list.length)];
      } while (picked[word]); // No word twice in one password.
      picked[word] = true;
      var src = nextId++;
      if (i > 0 && options.spaces) chars.push({ ch: ' ', kind: 'space' });
      for (var j = 0; j < word.length; j += 1) {
        chars.push({ ch: word[j], kind: 'word', word: i, src: src, len: word.length });
      }
    }
    if (options.caps) chars = setCaps(chars, true);
    chars = setCount(chars, 'symbol', options.symbols);
    return setCount(chars, 'number', options.numbers);
  }

  // Nearest word in one direction, looking past extras but not past a space.
  function neighbor(chars, index, step) {
    while (isExtra(chars[index])) index += step;
    return isWord(chars[index]) ? chars[index].word : null;
  }

  function tagTyped(text, before, after) {
    var touchesLeft = isWord(before[before.length - 1]);
    var touchesRight = isWord(after[0]);
    var left = neighbor(before, before.length - 1, -1);
    var right = neighbor(after, 0, 1);
    var pieces = text.split(/\s/);
    var tagged = [];
    var offset = 0;

    pieces.forEach(function (piece, i) {
      var first = i === 0;
      var last = i === pieces.length - 1;
      var word = null;
      if (first && last) {
        word = !touchesLeft && touchesRight ? right : left !== null ? left : right;
      } else if (first) {
        word = left;
      } else if (last) {
        word = right;
      }
      if (word === null) word = 'typed-' + nextId++;
      piece.split('').forEach(function (ch) {
        tagged.push({ ch: ch, kind: 'word', word: word, typed: true });
      });
      offset += piece.length;
      if (!last) tagged.push({ ch: text[offset], kind: 'space', typed: true });
      offset += 1;
    });
    return tagged;
  }

  // Fold a manual edit into the model. The caret sits at the end of the edit, which
  // settles ambiguous cases like deleting one of two identical characters.
  function applyEdit(chars, text, caret) {
    var old = toText(chars);
    var suffix = 0;
    var maxSuffix = Math.min(text.length - caret, old.length);
    while (suffix < maxSuffix && old[old.length - 1 - suffix] === text[text.length - 1 - suffix]) {
      suffix += 1;
    }
    var prefix = 0;
    var maxPrefix = Math.min(old.length, text.length) - suffix;
    while (prefix < maxPrefix && old[prefix] === text[prefix]) prefix += 1;

    var before = chars.slice(0, prefix);
    var after = chars.slice(old.length - suffix);
    var removed = chars.slice(prefix, old.length - suffix);

    // Cutting from the middle of one word into another leaves a single word.
    var left = before[before.length - 1];
    var right = after[0];
    if (isWord(left) && isWord(right) && left.word !== right.word) {
      var cutInto = function (word) {
        return removed.some(function (char) { return isWord(char) && char.word === word; });
      };
      if (cutInto(left.word) && cutInto(right.word)) {
        var merged = right.word;
        after = after.map(function (char) {
          return isWord(char) && char.word === merged
            ? Object.assign({}, char, { word: left.word })
            : char;
        });
      }
    }

    var inserted = text.slice(prefix, text.length - suffix);

    // Deleting the space before a word keeps it deleted when Spaces is toggled.
    var deletedSpace = removed.some(function (char) { return char.kind === 'space'; });
    if (deletedSpace && !/\s/.test(inserted)) {
      var next = after.findIndex(function (char) { return isWord(char) || char.kind === 'space'; });
      if (next !== -1 && isWord(after[next])) {
        after = after.slice();
        after[next] = Object.assign({}, after[next], { joined: true });
      }
    }

    var typed = inserted ? tagTyped(inserted, before, after) : [];
    return renumber(before.concat(typed, after));
  }

  // Hand-typed or edited text. Letters split into parts at symbols, numbers and
  // capitals ("enjoyPizza" is two parts). Each part earns a little per unique letter
  // (so "aaaaaaaa" earns almost nothing), up to one generated word, and a repeated
  // part counts once. Typed symbols and numbers
  // earn the same as generated ones.
  function typedBits(word, wordBits, seen) {
    var bits = 0;
    var part = '';
    function flush() {
      var key = part.toLowerCase();
      if (part && !seen[key]) {
        seen[key] = true;
        bits += Math.min(wordBits, new Set(key).size * TYPED_BITS_PER_CHAR);
      }
      part = '';
    }
    word.forEach(function (char) {
      var ch = char.ch;
      if (/\p{L}/u.test(ch)) {
        var upper = ch !== ch.toLowerCase();
        var prev = part[part.length - 1];
        if (upper && prev && prev === prev.toLowerCase()) flush();
        part += ch;
        return;
      }
      flush();
      bits += /[0-9]/.test(ch) ? Math.log2(SETS.number.length) : Math.log2(SETS.symbol.length);
    });
    flush();
    return bits;
  }

  // Estimate from how the password was made. Untouched random parts get full credit,
  // hand-typed text gets much less.
  function strength(chars, listSize) {
    var wordBits = Math.log2(listSize);
    var seen = {};
    var bits = 0;

    groupWords(chars).forEach(function (word) {
      var intact = word.length === word[0].len && word.every(function (char) {
        return !char.typed && char.src === word[0].src;
      });
      if (intact) {
        bits += wordBits;
        return;
      }
      bits += typedBits(word, wordBits, seen);
    });
    bits += count(chars, 'symbol') * Math.log2(SETS.symbol.length);
    bits += count(chars, 'number') * Math.log2(SETS.number.length);

    // Four untouched words (about 46.2 bits with 3,000 words) is the baseline.
    // Anything below it is Weak.
    var label = bits >= 70 ? 'Very strong' : bits >= 56 ? 'Strong' : bits >= 46 ? 'Good' : 'Weak';
    return { bits: bits, label: chars.length ? label : 'Empty' };
  }

  var api = {
    MAX_EXTRAS: MAX_EXTRAS,
    generate: generate,
    applyEdit: applyEdit,
    setSpaces: setSpaces,
    setCaps: setCaps,
    setCount: setCount,
    count: count,
    strength: strength,
    toText: toText
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.PasswordGenerator = api;
})(typeof globalThis !== 'undefined' ? globalThis : window);
