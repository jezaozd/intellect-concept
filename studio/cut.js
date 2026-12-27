/* Removes a plain studio background right in the browser; a brush fixes the rest. */
window.Cut = function (src, done) {
  'use strict';
  var box = document.createElement('div');
  box.className = 'cut';
  box.innerHTML = '<div class="cut-view"><canvas></canvas></div>' +
    '<div class="cut-tools">' +
    '<p>Лучше всего получается с ровным студийным фоном. Остальное подправьте кистью.</p>' +
    '<label class="row">Сколько убирать<input type="range" min="0" max="70" value="22" data-r="tol"></label>' +
    '<div class="seg"><button type="button" data-t="1" class="on">Стереть кистью</button><button type="button" data-t="2">Вернуть кистью</button></div>' +
    '<label class="row">Толщина кисти<input type="range" min="6" max="120" value="36" data-r="size"></label>' +
    '<div class="btns"><button type="button" data-a="cancel">Отмена</button><button type="button" data-a="ok" class="primary">Готово</button></div></div>';
  document.body.appendChild(box);
  var cv = box.querySelector('canvas'), ctx, W, H, px, auto, manual, tool = 1, size = 36, tol = 22, im = new Image();
  im.onerror = function () { box.remove(); done(null); };
  im.onload = function () {
    var k = Math.min(1, 1200 / Math.max(im.naturalWidth, im.naturalHeight));
    W = cv.width = Math.round(im.naturalWidth * k); H = cv.height = Math.round(im.naturalHeight * k);
    ctx = cv.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(im, 0, 0, W, H);
    px = ctx.getImageData(0, 0, W, H); manual = new Uint8Array(W * H);
    /* a busy background eats the person too: back off until the middle of the picture survives */
    var steps = [22, 14, 8, 0];
    for (var n = 0; n < steps.length; n++) { tol = steps[n]; flood(); if (middleLost() < 0.3) break; }
    box.querySelector('[data-r=tol]').value = tol;
    if (!tol) box.querySelector('p').textContent = 'Здесь фон неровный, сам он не уберётся. Сотрите лишнее кистью.';
    paint();
  };
  function middleLost() {
    var lost = 0, all = 0;
    for (var y = H * 0.35 | 0; y < H * 0.8; y += 3) for (var x = W * 0.35 | 0; x < W * 0.65; x += 3) { all++; if (!auto[y * W + x]) lost++; }
    return lost / all;
  }
  im.src = src;

  function flood() {
    var d = px.data, n = W * H, seed = new Int32Array(n).fill(-1), stack = new Int32Array(n), top = 0, x, y;
    var local = tol * 0.75, global = tol * 4.5;
    if (!tol) { auto = new Uint8Array(n).fill(255); return; }
    function diff(a, b) { a *= 4; b *= 4; return Math.abs(d[a] - d[b]) + Math.abs(d[a + 1] - d[b + 1]) + Math.abs(d[a + 2] - d[b + 2]); }
    function start(i) { if (seed[i] < 0) { seed[i] = i; stack[top++] = i; } }
    for (x = 0; x < W; x++) start(x);
    for (y = 0; y < H; y++) { start(y * W); start(y * W + W - 1); }
    for (x = 0; x < W * 0.12; x++) { start((H - 1) * W + x); start(H * W - 1 - x); }
    function grow(i, from) {
      if (seed[i] >= 0) return;
      if (diff(i, from) > local || diff(i, seed[from]) > global) return;
      seed[i] = seed[from]; stack[top++] = i;
    }
    while (top) {
      var i = stack[--top]; x = i % W;
      if (x > 0) grow(i - 1, i);
      if (x < W - 1) grow(i + 1, i);
      if (i >= W) grow(i - W, i);
      if (i < n - W) grow(i + W, i);
    }
    auto = new Uint8Array(n);
    for (var j = 0; j < n; j++) auto[j] = seed[j] < 0 ? 255 : 0;
    var soft = auto.slice();
    for (y = 1; y < H - 1; y++) for (x = 1; x < W - 1; x++) {
      var p = y * W + x;
      if (auto[p] && (!auto[p - 1] || !auto[p + 1] || !auto[p - W] || !auto[p + W])) soft[p] = 110;
    }
    auto = soft;
  }
  function alphaAt(i) { return manual[i] === 1 ? 0 : manual[i] === 2 ? 255 : auto[i]; }
  function paint() {
    var out = new ImageData(new Uint8ClampedArray(px.data), W, H);
    for (var i = 0; i < W * H; i++) out.data[i * 4 + 3] = Math.min(px.data[i * 4 + 3], alphaAt(i));
    ctx.putImageData(out, 0, 0);
  }
  var down = false, raf = 0;
  function brush(e) {
    var r = cv.getBoundingClientRect(), s = W / r.width, cx = (e.clientX - r.left) * s, cy = (e.clientY - r.top) * s, rad = size * s / 2;
    for (var y = Math.max(0, cy - rad | 0); y < Math.min(H, cy + rad); y++)
      for (var x = Math.max(0, cx - rad | 0); x < Math.min(W, cx + rad); x++)
        if ((x - cx) * (x - cx) + (y - cy) * (y - cy) <= rad * rad) manual[y * W + x] = tool;
    if (!raf) raf = requestAnimationFrame(function () { raf = 0; paint(); });
  }
  cv.addEventListener('pointerdown', function (e) { down = true; cv.setPointerCapture(e.pointerId); brush(e); });
  cv.addEventListener('pointermove', function (e) { if (down) brush(e); });
  cv.addEventListener('pointerup', function () { down = false; });
  cv.addEventListener('pointercancel', function () { down = false; });
  box.addEventListener('input', function (e) {
    if (e.target.dataset.r === 'size') size = +e.target.value;
    if (e.target.dataset.r === 'tol') { tol = +e.target.value; flood(); paint(); }
  });
  box.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.t) { tool = +b.dataset.t; [].forEach.call(box.querySelectorAll('[data-t]'), function (x) { x.classList.toggle('on', x === b); }); }
    if (b.dataset.a === 'cancel') { box.remove(); done(null); }
    if (b.dataset.a === 'ok') {
      paint();
      var x0 = W, y0 = H, x1 = 0, y1 = 0, x, y;
      for (y = 0; y < H; y++) for (x = 0; x < W; x++) if (alphaAt(y * W + x) > 30) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      if (x1 <= x0 || y1 <= y0) { box.remove(); return done(null); }
      var out = document.createElement('canvas'); out.width = x1 - x0 + 1; out.height = y1 - y0 + 1;
      out.getContext('2d').drawImage(cv, x0, y0, out.width, out.height, 0, 0, out.width, out.height);
      out.toBlob(function (blob) { box.remove(); done(blob, out.width, out.height); }, 'image/png');
    }
  });
};
