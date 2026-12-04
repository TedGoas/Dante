(function () {
  'use strict';

  var model = window.PasswordGenerator;
  var words = window.PASSWORD_WORDS;
  var FULL_BAR_BITS = 80;

  function byId(id) {
    return document.getElementById(id);
  }

  var input = byId('password');
  var mirror = byId('password-mirror');
  var strength = byId('strength');
  var strengthFill = byId('strength-fill');
  var strengthText = byId('strength-text');
  var status = byId('status');
  var spaces = byId('spaces');
  var caps = byId('caps');
  var steppers = { symbol: byId('symbols'), number: byId('numbers') };

  var stepButtons = {};
  Object.keys(steppers).forEach(function (kind) {
    stepButtons[kind] = Array.prototype.slice.call(
      document.querySelectorAll('[data-stepper="' + steppers[kind].id + '"]')
    );
  });
  var labels = { symbol: 'Symbols', number: 'Numbers' };

  var chars = [];
  var handEdited = false; // Any typing since the last "Generate another".
  var statusTimer;
  var COPY_RESET_MS = 2000; // How long the check stays before the copy icon returns.
  var copyButton = byId('copy');
  var live = byId('live'); // Hidden polite region for screen reader announcements.
  var copyTimer;

  function charClass(ch) {
    if (/\s/.test(ch)) return 'space';
    if (/\d/.test(ch)) return 'number';
    return /[\p{L}\p{M}]/u.test(ch) ? 'letter' : 'symbol';
  }

  function renderMirror(text) {
    var fragment = document.createDocumentFragment();
    var run = null;
    var runClass = '';
    text.split('').forEach(function (ch) {
      var type = charClass(ch);
      if (!run || type !== runClass) {
        run = document.createElement('span');
        run.className = 'password__' + type;
        runClass = type;
        fragment.appendChild(run);
      }
      run.textContent += ch;
    });
    // Holds the line open when the field is empty.
    fragment.appendChild(document.createTextNode('\u200B'));
    mirror.replaceChildren(fragment);
  }

  function render() {
    var text = model.toText(chars);
    if (input.value !== text) input.value = text;
    renderMirror(text);

    Object.keys(steppers).forEach(function (kind) {
      var value = model.count(chars, kind);
      steppers[kind].value = value;
      stepButtons[kind].forEach(function (button) {
        var step = Number(button.dataset.step);
        // aria-disabled, not disabled, so a button at its limit keeps keyboard focus.
        var atLimit = step < 0 ? value <= 0 : value >= model.MAX_EXTRAS;
        button.setAttribute('aria-disabled', String(atLimit));
      });
    });

    var result = model.strength(chars, words.length);
    strength.dataset.level = result.label.toLowerCase().replace(' ', '-');
    strengthFill.style.width = Math.min(100, (result.bits / FULL_BAR_BITS) * 100) + '%';
    strengthText.textContent = chars.length
      ? 'Strength: ' + result.label + (handEdited ? ' (edited)' : '')
      : 'No password yet';
  }

  // Announce after buttons and options, never while typing. The password itself isn't spoken.
  function say(message) {
    live.textContent = '';
    live.textContent = message;
  }

  function sayStrength(prefix) {
    say((prefix ? prefix + '. ' : '') + strengthText.textContent + '.');
  }

  function announce(message) {
    clearTimeout(statusTimer);
    status.textContent = message;
    statusTimer = setTimeout(function () { status.textContent = ''; }, 3000);
  }

  function update(next) {
    chars = next;
    status.textContent = '';
    render();
  }

  function readStepper(stepper) {
    var value = Math.round(Number(stepper.value));
    return Math.min(model.MAX_EXTRAS, Math.max(0, value || 0));
  }

  function regenerate() {
    handEdited = false;
    update(model.generate(words, {
      spaces: spaces.checked,
      caps: caps.checked,
      symbols: readStepper(steppers.symbol),
      numbers: readStepper(steppers.number)
    }));
  }

  input.addEventListener('beforeinput', function (event) {
    if (event.inputType === 'insertLineBreak' || event.inputType === 'insertParagraph') {
      event.preventDefault();
    }
  });

  input.addEventListener('input', function () {
    var caret = input.selectionEnd;
    var text = input.value;
    if (/[\r\n]/.test(text)) {
      caret = text.slice(0, caret).replace(/[\r\n]/g, '').length;
      text = text.replace(/[\r\n]/g, '');
      input.value = text;
      input.setSelectionRange(caret, caret);
    }
    handEdited = true;
    update(model.applyEdit(chars, text, caret));
  });

  spaces.addEventListener('change', function () {
    update(model.setSpaces(chars, spaces.checked));
    sayStrength();
  });

  caps.addEventListener('change', function () {
    update(model.setCaps(chars, caps.checked));
    sayStrength();
  });

  Object.keys(steppers).forEach(function (kind) {
    var stepper = steppers[kind];
    stepper.addEventListener('input', function () {
      // Blank means mid-edit; wait for a number.
      if (stepper.value !== '') update(model.setCount(chars, kind, readStepper(stepper)));
    });
    // Announce once the number is settled, not on every keystroke.
    stepper.addEventListener('change', function () {
      sayStrength(labels[kind] + ' ' + model.count(chars, kind));
    });
    stepper.addEventListener('blur', render);
    stepButtons[kind].forEach(function (button) {
      button.addEventListener('click', function () {
        if (button.getAttribute('aria-disabled') === 'true') return;
        var target = model.count(chars, kind) + Number(button.dataset.step);
        update(model.setCount(chars, kind, Math.min(model.MAX_EXTRAS, Math.max(0, target))));
        sayStrength(labels[kind] + ' ' + model.count(chars, kind));
      });
    });
  });

  byId('regenerate').addEventListener('click', function () {
    regenerate();
    sayStrength('New password');
  });

  function setCopied(copied) {
    var label = copied ? 'Copied' : 'Copy to clipboard';
    copyButton.classList.toggle('is-copied', copied);
    copyButton.setAttribute('aria-label', label);
    copyButton.setAttribute('data-tooltip', label);
  }

  copyButton.addEventListener('click', function () {
    if (!input.value) {
      announce('Nothing to copy');
      return;
    }
    Promise.resolve()
      .then(function () { return navigator.clipboard.writeText(input.value); })
      .then(function () {
        setCopied(true);
        say('Copied');
        clearTimeout(copyTimer);
        copyTimer = setTimeout(function () {
          setCopied(false);
          if (live.textContent === 'Copied') live.textContent = '';
        }, COPY_RESET_MS);
      })
      .catch(function () {
        input.focus();
        input.select();
        announce('Couldn’t copy. The password is selected, so copy it by hand.');
      });
  });

  // "What is this?" window. The native dialog handles Escape and returning focus.
  var about = byId('about');
  var pressedOutside = false;
  byId('about-open').addEventListener('click', function () {
    about.showModal();
    byId('about-title').focus(); // Start reading at the heading, not the close button.
  });
  byId('about-close').addEventListener('click', function () { about.close(); });

  // Backdrop clicks land on the dialog itself; its padding does too, so check the box.
  function outsideBox(event) {
    if (event.target !== about) return false;
    var box = about.getBoundingClientRect();
    return event.clientX < box.left || event.clientX > box.right ||
      event.clientY < box.top || event.clientY > box.bottom;
  }
  // Close only when the press and the click both land outside, so dragging a text
  // selection out of the window doesn't close it.
  about.addEventListener('pointerdown', function (event) { pressedOutside = outsideBox(event); });
  about.addEventListener('click', function (event) {
    if (pressedOutside && outsideBox(event)) about.close();
    pressedOutside = false;
  });

  regenerate();
})();
