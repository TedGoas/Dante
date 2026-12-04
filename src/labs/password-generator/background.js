/*
 * Character-grid backdrop. Decorative only, so it uses Math.random, never the
 * password generator's randomness.
 *
 * The whole grid shows very faintly (BASE_ALPHA); an oval around the pointer brings it into focus.
 * Beats: the pointer moves → the oval eases in, nearby cells brighten (ease toward target) and re-roll
 * their characters, more often the closer and faster the pointer → the pointer
 * stops → cells settle over ~SETTLE_MS → the loop stops. The pointer leaves → the
 * oval fades out.
 * Touch devices and reduced motion get one still frame of the oval, as a hint of
 * the desktop effect.
 *
 * Speed: the faint grid is drawn once to an offscreen canvas. Each frame copies it in,
 * then touches only the cells near the pointer plus any still fading back, so the
 * cost depends on the oval's size, not the screen's.
 */
(function () {
  'use strict';

  var FONT_SIZE = 14;
  var CELL_WIDTH = 16;
  var CELL_HEIGHT = 24;
  var BASE_ALPHA = 0.06; // Always-on opacity for every cell, so the grid is faintly there.
  var OVAL_RADIUS_X = 650; // Focus area around the pointer; fades back to BASE_ALPHA at the edge.
  var OVAL_RADIUS_Y = 400;
  var OVAL_ALPHA = 0.1; // Opacity across the oval before the close glow is added.
  var PEAK_ALPHA = 0.3; // Even right next to the cursor, characters stay light gray.
  var GLOW_RADIUS = 200; // Extra brightening close to the pointer.
  var SCRAMBLE_RADIUS = 150;
  var SCRAMBLE_RATE = 0.55; // Max chance per frame that a cell right under the pointer re-rolls.
  var FAST_SPEED = 1.2; // px per ms; at or above this, scrambling runs at full rate.
  var RISE = 0.3; // Share of the gap closed per frame while brightening.
  var SETTLE_MS = 400;
  var STILL_PATCH = { x: 0.22, y: 0.68 }; // Where the oval sits in the still frame.
  var RESIZE_DEBOUNCE_MS = 150;
  var CHARS =
    'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%&*?-_+=<>/';
  // Characters shift from a dim green-gray to the accent green as they brighten near the cursor.
  var INK_FAR = [143, 163, 154];
  var INK_NEAR = [62, 207, 142];

  var canvas = document.getElementById('backdrop');
  if (!canvas || !canvas.getContext) return;
  var context = canvas.getContext('2d');
  var animated = window.matchMedia(
    '(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)'
  );

  var width = 0;
  var height = 0;
  var columns = 0;
  var rows = 0;
  var offsetX = 0;
  var offsetY = 0;
  var cells = []; // Row by row; cells[row * columns + column].
  var active = new Set(); // Indexes of cells brighter than BASE_ALPHA.
  var base = document.createElement('canvas');
  var baseContext = base.getContext('2d');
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

  function setUp(target, ratio) {
    target.canvas.width = Math.round(width * ratio);
    target.canvas.height = Math.round(height * ratio);
    target.setTransform(ratio, 0, 0, ratio, 0, 0);
    target.font = '400 ' + FONT_SIZE + 'px "Hanken Grotesk", system-ui, sans-serif';
    target.textAlign = 'center';
    target.textBaseline = 'middle';
  }

  // Paint one cell, clearing whatever character was there before.
  function paint(target, cell, alpha) {
    target.clearRect(cell.x - CELL_WIDTH / 2, cell.y - CELL_HEIGHT / 2, CELL_WIDTH, CELL_HEIGHT);
    target.fillStyle = ink(alpha);
    target.fillText(cell.ch, cell.x, cell.y);
  }

  function build() {
    var ratio = window.devicePixelRatio || 1;
    width = window.innerWidth;
    height = window.innerHeight;
    setUp(context, ratio);
    setUp(baseContext, ratio);

    cells = [];
    active.clear();
    columns = Math.ceil(width / CELL_WIDTH);
    rows = Math.ceil(height / CELL_HEIGHT);
    offsetX = (width - columns * CELL_WIDTH) / 2 + CELL_WIDTH / 2;
    offsetY = (height - rows * CELL_HEIGHT) / 2 + CELL_HEIGHT / 2;
    baseContext.fillStyle = ink(BASE_ALPHA);
    for (var row = 0; row < rows; row += 1) {
      for (var column = 0; column < columns; column += 1) {
        var cell = {
          x: offsetX + column * CELL_WIDTH,
          y: offsetY + row * CELL_HEIGHT,
          ch: randomChar(),
          glow: BASE_ALPHA
        };
        cells.push(cell);
        baseContext.fillText(cell.ch, cell.x, cell.y);
      }
    }
  }

  // Calls back with the index of every cell in the oval's bounding box around a point.
  function eachNear(point, callback) {
    var firstColumn = Math.max(0, Math.floor((point.x - OVAL_RADIUS_X - offsetX) / CELL_WIDTH));
    var lastColumn = Math.min(columns - 1, Math.ceil((point.x + OVAL_RADIUS_X - offsetX) / CELL_WIDTH));
    var firstRow = Math.max(0, Math.floor((point.y - OVAL_RADIUS_Y - offsetY) / CELL_HEIGHT));
    var lastRow = Math.min(rows - 1, Math.ceil((point.y + OVAL_RADIUS_Y - offsetY) / CELL_HEIGHT));
    for (var row = firstRow; row <= lastRow; row += 1) {
      for (var column = firstColumn; column <= lastColumn; column += 1) {
        callback(row * columns + column);
      }
    }
  }

  function track(index) {
    if (cells[index].glow > BASE_ALPHA + 0.001) {
      active.add(index);
    } else {
      cells[index].glow = BASE_ALPHA;
      active.delete(index);
    }
  }

  function smoothstep(t) {
    return t * t * (3 - 2 * t);
  }

  // Target opacity for a cell: a soft oval around the point, plus a brighter close glow.
  function opacityAt(cell, point) {
    if (!point) return BASE_ALPHA;
    var dx = (cell.x - point.x) / OVAL_RADIUS_X;
    var dy = (cell.y - point.y) / OVAL_RADIUS_Y;
    var oval = Math.sqrt(dx * dx + dy * dy);
    if (oval >= 1) return BASE_ALPHA;
    var distance = Math.hypot(cell.x - point.x, cell.y - point.y);
    var close = distance >= GLOW_RADIUS ? 0 : easeOut(1 - distance / GLOW_RADIUS);
    return Math.max(BASE_ALPHA, OVAL_ALPHA * (1 - smoothstep(oval)) + (PEAK_ALPHA - OVAL_ALPHA) * close);
  }

  function ink(alpha) {
    var t = Math.min(1, Math.max(0, (alpha - OVAL_ALPHA) / (PEAK_ALPHA - OVAL_ALPHA)));
    var rgb = INK_FAR.map(function (far, i) {
      return Math.round(far + (INK_NEAR[i] - far) * t);
    });
    return 'rgba(' + rgb.join(', ') + ', ' + alpha.toFixed(3) + ')';
  }

  function draw() {
    context.clearRect(0, 0, width, height);
    context.drawImage(base, 0, 0, width, height);
    active.forEach(function (index) {
      paint(context, cells[index], cells[index].glow);
    });
  }

  function drawStill() {
    var patch = { x: width * STILL_PATCH.x, y: height * STILL_PATCH.y };
    eachNear(patch, function (index) {
      cells[index].glow = opacityAt(cells[index], patch);
      track(index);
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
    var near = new Set(active);
    if (pointer) eachNear(pointer, function (index) { near.add(index); });
    near.forEach(function (index) {
      var cell = cells[index];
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
            paint(baseContext, cell, BASE_ALPHA); // Keep the faint copy in step.
          }
        }
      }
      track(index);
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
