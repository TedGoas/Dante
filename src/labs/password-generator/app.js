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

  var chars = [];

  function stepButtons(kind) {
    return Array.prototype.slice.call(
      document.querySelectorAll('[data-stepper="' + steppers[kind].id + '"]')
    );
  }
  var statusTimer;
  var COPY_RESET_MS = 2000; // How long the check stays before the copy icon returns.
  var copyButton = byId('copy');
  var copyLive = byId('copy-live');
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
    fragment.appendChild(document.createTextNode('​'));
    mirror.replaceChildren(fragment);
  }

  function render() {
    var text = model.toText(chars);
    if (input.value !== text) input.value = text;
    renderMirror(text);

    Object.keys(steppers).forEach(function (kind) {
      var value = model.count(chars, kind);
      steppers[kind].value = value;
      stepButtons(kind).forEach(function (button) {
        var step = Number(button.dataset.step);
        button.disabled = step < 0 ? value <= 0 : value >= model.MAX_EXTRAS;
      });
    });

    var result = model.strength(chars, words.length);
    strength.dataset.level = result.label.toLowerCase().replace(' ', '-');
    strengthFill.style.width = Math.min(100, (result.bits / FULL_BAR_BITS) * 100) + '%';
    strengthText.textContent = chars.length
      ? 'Strength: ' + result.label + (result.edited ? ' (edited by hand)' : '')
      : 'No password yet';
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
    update(model.applyEdit(chars, text, caret));
  });

  spaces.addEventListener('change', function () {
    update(model.setSpaces(chars, spaces.checked));
  });

  caps.addEventListener('change', function () {
    update(model.setCaps(chars, caps.checked));
  });

  Object.keys(steppers).forEach(function (kind) {
    var stepper = steppers[kind];
    stepper.addEventListener('input', function () {
      // Blank means mid-edit; wait for a number.
      if (stepper.value !== '') update(model.setCount(chars, kind, readStepper(stepper)));
    });
    stepper.addEventListener('blur', render);
    stepButtons(kind).forEach(function (button) {
      button.addEventListener('click', function () {
        var target = model.count(chars, kind) + Number(button.dataset.step);
        update(model.setCount(chars, kind, Math.min(model.MAX_EXTRAS, Math.max(0, target))));
      });
    });
  });

  byId('regenerate').addEventListener('click', regenerate);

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
        copyLive.textContent = '';
        copyLive.textContent = 'Copied';
        clearTimeout(copyTimer);
        copyTimer = setTimeout(function () {
          setCopied(false);
          copyLive.textContent = '';
        }, COPY_RESET_MS);
      })
      .catch(function () {
        input.focus();
        input.select();
        announce('Couldn’t copy. The password is selected, so copy it by hand.');
      });
  });

  // "What is this?" window. The native dialog handles focus, Escape, and returning focus.
  var about = byId('about');
  byId('about-open').addEventListener('click', function () { about.showModal(); });
  byId('about-close').addEventListener('click', function () { about.close(); });
  about.addEventListener('click', function (event) {
    // Backdrop clicks land on the dialog itself; close only when outside its box (not its padding).
    if (event.target !== about) return;
    var box = about.getBoundingClientRect();
    var inside = event.clientX >= box.left && event.clientX <= box.right &&
      event.clientY >= box.top && event.clientY <= box.bottom;
    if (!inside) about.close();
  });

  regenerate();
})();
