/*
 * Character-grid backdrop. Decorative only, so it uses Math.random, never the
 * password generator's randomness.
 *
 * Only an oval around the pointer is visible; the rest of the screen stays empty.
 * Beats: the pointer moves → the oval eases in, nearby cells brighten (ease toward target) and re-roll
 * their characters, more often the closer and faster the pointer → the pointer
 * stops → cells settle over ~SETTLE_MS → the loop stops. The pointer leaves → the
 * oval fades out.
 * Touch devices and reduced motion get one still frame of the oval, as a hint of
 * the desktop effect.
 */
(function () {
  'use strict';

  var FONT_SIZE = 14;
  var CELL_WIDTH = 16;
  var CELL_HEIGHT = 24;
  var OVAL_RADIUS_X = 450; // Visible area around the pointer; fades to nothing at the edge.
  var OVAL_RADIUS_Y = 300;
  var OVAL_ALPHA = 0.1; // Opacity across the oval before the close glow is added.
  var PEAK_ALPHA = 0.3; // Even right next to the cursor, characters stay light gray.
  var GLOW_RADIUS = 200; // Extra brightening close to the pointer.
  var SCRAMBLE_RADIUS = 150;
  var SCRAMBLE_RATE = 0.55; // Max chance per frame that a cell right under the pointer re-rolls.
  var FAST_SPEED = 1.2; // px per ms; at or above this, scrambling runs at full rate.
  var RISE = 0.3; // Share of the gap closed per frame while brightening.
  var SETTLE_MS = 400;
  var CENTER_QUIET = 0.4; // Grid opacity multiplier behind the centered controls.
  var STILL_PATCH = { x: 0.22, y: 0.68 }; // Where the oval sits in the still frame.
  var RESIZE_DEBOUNCE_MS = 150;
  var CHARS =
    'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%&*?-_+=<>/';
  var INK = '20, 20, 20';

  var canvas = document.getElementById('backdrop');
  if (!canvas || !canvas.getContext) return;
  var context = canvas.getContext('2d');
  var animated = window.matchMedia(
    '(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)'
  );

  var width = 0;
  var height = 0;
  var cells = [];
  var pointer = null;
  var lastMove = null;
  var frame = 0;
  var lastFrame = 0;
  var resizeTimer;

  function randomChar() {
    return CHARS[Math.floor(Math.random() * CHARS.length)];
  }

  function easeOut(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  // Quieter in an ellipse around the center, where the password and options sit.
  function centerMask(x, y) {
    var dx = (x - width / 2) / Math.max(width * 0.42, 1);
    var dy = (y - height / 2) / Math.max(height * 0.34, 1);
    var t = Math.min(1, Math.sqrt(dx * dx + dy * dy));
    return CENTER_QUIET + (1 - CENTER_QUIET) * t * t * (3 - 2 * t);
  }

  function build() {
    var ratio = window.devicePixelRatio || 1;
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.font = '400 ' + FONT_SIZE + 'px "Hanken Grotesk", system-ui, sans-serif';
    context.textAlign = 'center';
    context.textBaseline = 'middle';

    cells = [];
    var columns = Math.ceil(width / CELL_WIDTH);
    var rows = Math.ceil(height / CELL_HEIGHT);
    var offsetX = (width - columns * CELL_WIDTH) / 2 + CELL_WIDTH / 2;
    var offsetY = (height - rows * CELL_HEIGHT) / 2 + CELL_HEIGHT / 2;
    for (var row = 0; row < rows; row += 1) {
      for (var column = 0; column < columns; column += 1) {
        var x = offsetX + column * CELL_WIDTH;
        var y = offsetY + row * CELL_HEIGHT;
        cells.push({ x: x, y: y, ch: randomChar(), glow: 0, mask: centerMask(x, y) });
      }
    }
  }

  function smoothstep(t) {
    return t * t * (3 - 2 * t);
  }

  // Target opacity for a cell: a soft oval around the point, plus a brighter close glow.
  function opacityAt(cell, point) {
    if (!point) return 0;
    var dx = (cell.x - point.x) / OVAL_RADIUS_X;
    var dy = (cell.y - point.y) / OVAL_RADIUS_Y;
    var oval = Math.sqrt(dx * dx + dy * dy);
    if (oval >= 1) return 0;
    var distance = Math.hypot(cell.x - point.x, cell.y - point.y);
    var close = distance >= GLOW_RADIUS ? 0 : easeOut(1 - distance / GLOW_RADIUS);
    return OVAL_ALPHA * (1 - smoothstep(oval)) + (PEAK_ALPHA - OVAL_ALPHA) * close;
  }

  function draw() {
    context.clearRect(0, 0, width, height);
    cells.forEach(function (cell) {
      var alpha = cell.glow * cell.mask;
      if (alpha < 0.002) return;
      context.fillStyle = 'rgba(' + INK + ', ' + alpha.toFixed(3) + ')';
      context.fillText(cell.ch, cell.x, cell.y);
    });
  }

  function drawStill() {
    var patch = { x: width * STILL_PATCH.x, y: height * STILL_PATCH.y };
    cells.forEach(function (cell) {
      cell.glow = opacityAt(cell, patch);
    });
    draw();
  }

  function tick(now) {
    frame = 0;
    var elapsed = lastFrame ? Math.min(now - lastFrame, 64) : 16;
    lastFrame = now;

    var speed = 0;
    if (pointer && lastMove) {
      speed = Math.hypot(pointer.x - lastMove.x, pointer.y - lastMove.y) / elapsed;
    }
    lastMove = pointer ? { x: pointer.x, y: pointer.y } : null;
    var energy = Math.min(1, speed / FAST_SPEED);

    var busy = false;
    var fall = (elapsed / SETTLE_MS) * PEAK_ALPHA;
    cells.forEach(function (cell) {
      var target = opacityAt(cell, pointer);
      if (target > cell.glow) {
        cell.glow += (target - cell.glow) * RISE;
      } else {
        cell.glow = Math.max(target, cell.glow - fall);
      }
      if (Math.abs(target - cell.glow) > 0.001) busy = true;

      if (energy > 0 && pointer) {
        var distance = Math.hypot(cell.x - pointer.x, cell.y - pointer.y);
        if (distance < SCRAMBLE_RADIUS) {
          var closeness = 1 - distance / SCRAMBLE_RADIUS;
          if (Math.random() < SCRAMBLE_RATE * closeness * closeness * energy) {
            cell.ch = randomChar();
          }
        }
      }
    });

    draw();
    if (busy || energy > 0) request();
    else lastFrame = 0;
  }

  function request() {
    if (!frame && !document.hidden) frame = requestAnimationFrame(tick);
  }

  function stop() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    lastFrame = 0;
  }

  function onPointerMove(event) {
    if (!animated.matches || event.pointerType === 'touch') return;
    pointer = { x: event.clientX, y: event.clientY };
    request();
  }

  function onPointerLeave() {
    pointer = null;
    lastMove = null;
    request();
  }

  function onVisibility() {
    if (document.hidden) stop();
    else request();
  }

  function start() {
    stop();
    pointer = null;
    lastMove = null;
    build();
    if (animated.matches) draw();
    else drawStill();
  }

  window.addEventListener('pointermove', onPointerMove, { passive: true });
  document.documentElement.addEventListener('pointerleave', onPointerLeave);
  window.addEventListener('blur', onPointerLeave);
  document.addEventListener('visibilitychange', onVisibility);
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(start, RESIZE_DEBOUNCE_MS);
  });
  if (animated.addEventListener) animated.addEventListener('change', start);
  else animated.addListener(start);

  var fontReady = document.fonts && document.fonts.load
    ? document.fonts.load('400 ' + FONT_SIZE + 'px "Hanken Grotesk"').catch(function () {})
    : Promise.resolve();
  fontReady.then(start);
})();
