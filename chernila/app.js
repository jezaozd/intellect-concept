(function () {
  'use strict';
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var canvas = $('#sheet'), back = $('#back'), root = document.documentElement;

  /* c1: the garment, c2: what the pigment lets go at the edge. rect: axis in the picture, top, width, height */
  var P = {
    cover: { c1: '#171a21', c2: '#3f5f9a', a: .7762, ax: .575, top: .05, h: .76, wideTop: .012, wideH: .70, org: [.02, .34], seed: 3 },
    hat:   { c1: '#141d1c', c2: '#b07f1e', a: .8, ax: .475, top: .10, h: .70, org: [0, .27], seed: 11 },
    wine:  { c1: '#4d0f16', c2: '#e2501f', a: .9863, ax: .5, top: .13, h: .60, org: [0, .3], seed: 21 },
    green: { c1: '#143f33', c2: '#a9b400', a: .8259, ax: .545, top: .12, h: .665, org: [0, .22], seed: 31 },
    terra: { c1: '#8a3a26', c2: '#f2c800', a: .7395, ax: .52, top: .11, h: .60, org: [0, .2], seed: 47, half: '#9f4d36' },
    pink:  { c1: '#e35fd0', c2: '#f5b63a', a: .7185, ax: .50, top: 0, edge: 1, h: .85, org: [.03, .1], seed: 53, on: '#19020f', half: '#ea8fdd' },
    think: { c1: '#17161b', c2: '#7a3cc0', a: .5938, ax: .40, top: .085, h: .76, org: [0, .2], seed: 61 },
    blue:  { c1: '#0c1c8e', c2: '#2f7bff', a: 1.4918, ax: .5, top: .10, h: .60, org: [0, .36], seed: 71 },
    mine:  { c1: '#15171d', c2: '#15171d', seed: 5, table: '#c9ced8', bare: 1 },
    end:   { c1: '#16181e', c2: '#8d6a2c', a: .75, ax: .47, top: 0, edge: 1, h: .80, chin: .55, org: [0, .3], seed: 83 }
  };
  var ORDER = Object.keys(P), idx = 0, cur = 'cover', state = 'boot', said = [], busy = false, keys = false;
  var secs = {}; document.querySelectorAll('.plate').forEach(function (s) { secs[s.dataset.k] = s; });

  var S = { uS: 1, uFold: 0, uSide: 0, uGo: 0, uGc: 0, uWave: -1, uPool: 1.4, uTime: 0, uWet: 0, uHw: .4, uMode: 0, uMir: 0, uFigOn: 1, org: [0, .3], par: [0, 0] };
  var ink = null, W = 0, H = 0, dpr = 1, cap = 2, wide = false;
  try { ink = window.Ink(canvas); } catch (e) { console.error(e); }

  /* ---------- loading ---------- */
  var pics = {};
  function pic(src) {
    return pics[src] || (pics[src] = new Promise(function (ok, no) {
      var tries = 0; (function load() { /* phone networks drop files: ask again before giving up */
        var i = new Image(); i.decoding = 'async'; i.onload = function () { ok(i); };
        i.onerror = function () { if (++tries < 4) setTimeout(load, 400 * tries); else { delete pics[src]; no(new Error(src)); } };
        i.src = src + (tries ? '?r=' + tries : '');
      })();
    }));
  }
  function ready(k) {
    var p = P[k], v = wide ? 'l' : 'p';
    if (p.bare || !ink) return Promise.resolve();
    p.maps = p.maps || {};
    return Promise.all([pic('img/' + k + '.webp'), pic('img/' + k + '_' + v + '.webp')]).then(function (r) {
      if (!p.fig) p.fig = ink.tex(r[0], { premul: true, mip: true });
      if (!p.maps[v]) p.maps[v] = ink.tex(r[1]);
      p.map = p.maps[v]; 
    });
  }

  /* ---------- tweens ---------- */
  var tw = [];
  var ease = {
    out: function (t) { return 1 - Math.pow(1 - t, 3); },
    slow: function (t) { return 1 - Math.pow(1 - t, 2.2); },
    in: function (t) { return t * t * t; },
    io: function (t) { return t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
  };
  function to(k, v, ms, e, delay) {
    tw = tw.filter(function (t) { return t.k !== k; });
    if (calm) ms = Math.min(ms, 1);
    return new Promise(function (ok) { tw.push({ k: k, a: null, b: v, t0: performance.now() + (calm ? 0 : delay || 0), ms: Math.max(ms, 1), e: ease[e || 'out'], ok: ok }); });
  }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, calm ? 0 : ms); }); }
  function step(now) {
    tw = tw.filter(function (t) {
      if (now < t.t0) return true;
      if (t.a === null) t.a = S[t.k];
      var q = Math.min((now - t.t0) / t.ms, 1); S[t.k] = t.a + (t.b - t.a) * t.e(q);
      if (q >= 1) { t.ok(); return false; } return true;
    });
  }

  /* ---------- sheet ---------- */
  function size() {
    W = innerWidth; H = innerHeight; dpr = Math.min(devicePixelRatio || 1, cap);
    var w = W / H > .95; if (w !== wide) { wide = w; ready(cur).then(function () { if (ink) ink.plate(P[cur]); }); }
    var half = W / H / 2;
    S.uHw = wide ? 1 : .4;
    S.uS = wide ? Math.max(1, half / .97) : Math.max(.74, Math.min(half / .26, 1.06));
    if (ink) ink.size(Math.round(W * dpr), Math.round(H * dpr));
    fit();
    if (ink) ink.plate(P[cur]);
    drops.size();
    if (state === 'open') to('uPool', pool(), 300);
  }
  function fit() {
    for (var k in P) {
      var p = P[k]; if (!p.h) continue;
      var h = wide && p.wideH || p.h, y = wide && p.wideTop || p.top;
      if (p.chin && k === cur) h = Math.max(.42, Math.min(h, (pool() - .085) / p.chin)); /* the ink never reaches the face */
      p.rect = [p.ax, y - (p.edge ? .003 : 0), h * p.a, h];
    }
  }
  function pool() {
    var c = $('.cap', secs[cur]), p = P[cur]; if (p.bare) return 1.6;
    var h = c.offsetHeight + (cur === 'cover' ? H * .035 : H * .055);
    return (1 - h / H) / S.uS;
  }

  var par = [0, 0], aim = [0, 0], acc = 0, frames = 0, lastT = 0;
  function loop(now) {
    requestAnimationFrame(loop);
    if (document.hidden) return;
    var dt = now - lastT; lastT = now;
    if (dt < 200 && cap > 1.25) { acc += dt; if (++frames === 50) { if (acc / 50 > 26) { cap = cap > 1.5 ? 1.5 : 1.25; size(); } acc = 0; frames = 0; } }
    step(now); if (!calm) S.uTime = now / 1000;
    for (var i = 0; i < 2; i++) par[i] += (aim[i] - par[i]) * .06;
    S.par = par; drops.run(now);
    if (ink) ink.draw(S);
  }

  function show(k, mode) {
    for (var n in secs) { secs[n].classList.toggle('on', n === k); secs[n].classList.remove('is-ask', 'is-open'); }
    if (mode) secs[k].classList.add('is-' + mode);
    state = mode || 'move';
    if (mode && keys) { var f = $(mode === 'ask' ? '.ask button' : '.cap .main', secs[k]); if (f) f.focus({ preventScroll: true }); }
    back.classList.toggle('on', !!mode && k !== 'cover');
  }
  function skin(k) {
    var p = P[k]; root.style.setProperty('--pig', p.c1); root.style.setProperty('--on', p.on || '#f6f7f9'); root.style.setProperty('--half', p.half || 'color-mix(in srgb, #f6f7f9 17%, ' + p.c1 + ')');
  }
  function set(k) { /* new sheet, swapped while the old one stands edge-on */
    cur = k; idx = ORDER.indexOf(k); skin(k);
    S.uGo = 0; S.uGc = 0; S.uWave = -1; S.uPool = 1.4; S.uSide = 0; S.uMode = P[k].bare ? 1 : 0; S.uFigOn = P[k].bare ? 0 : 1; S.uMir = 0;
    S.org = (P[k].org || [0, .3]).slice(); drops.clear();
    fit(); if (ink) ink.plate(P[k]);
  }
  function fold() { S.uWet = 1; return to('uFold', Math.PI / 2, 430, 'in'); }
  function unfold() { return to('uFold', 0, 760, 'out'); }

  function open(at) {
    if (state !== 'ask' || P[cur].bare) return Promise.resolve();
    show(cur); state = 'move'; if (at) S.org = at; S.uWet = 1;
    var k = cur;
    to('uGo', 1, 2300, 'slow'); to('uWave', 1.9, 2600, 'io'); to('uPool', pool(), 1700, 'io', 120); to('uWet', 0, 3400, 'io', 900);
    return wait(1150).then(function () { if (cur === k) show(k, 'open'); });
  }
  function go(k, straight) {
    if (busy) return; busy = true; show(cur); state = 'move';
    ready(k).then(fold).then(function () {
      set(k); show(k);
      unfold();
      if (P[k].bare) return wait(560).then(function () { show(k, 'ask'); });
      to('uGc', .86, 1500, 'slow', 90); to('uWet', .35, 2200, 'io', 600);
      if (straight || k === 'end') { state = 'ask'; return wait(k === 'end' ? 900 : 300).then(function () { state = 'ask'; return open(); }); }
      return wait(820).then(function () { show(k, 'ask'); });
    }).catch(function (e) { console.error(e); show(cur, 'open'); S.uFold = 0; }).then(function () {
      busy = false; var n = ORDER[idx + 1]; if (n) ready(n).catch(function () {});
    });
  }
  function next() {
    if (busy) return;
    if (state === 'ask' && !P[cur].bare) return open();
    if (cur === 'mine' && state === 'ask') return foldMine();
    if (state === 'open' && idx < ORDER.length - 1) { if (ORDER[idx + 1] === 'end') verdict(); go(ORDER[idx + 1]); }
  }
  function prev() { if (!busy && idx > 0 && state !== 'move') go(ORDER[idx - 1], true); }
  function verdict() {
    var a = said.filter(function (x, i) { return said.indexOf(x) === i; });
    $('#seen').textContent = a.length > 1 ? 'Вы увидели ' + a.slice(0, -1).join(', ') + ' и ' + a[a.length - 1] + '.'
      : 'Вы смотрели молча. Это тоже ответ.';
  }

  /* ---------- the visitor's own blot ---------- */
  var drops = (function () {
    var f = document.createElement('canvas'), c = document.createElement('canvas'), fx = f.getContext('2d'), cx = c.getContext('2d');
    var list = [], tf = null, tc = null, dirty = false, color = '#15171d', dw = 0, dh = 0;
    function up() { if (!ink) return; tf = ink.tex(f, { into: tf }); tc = ink.tex(c, { into: tc, premul: true }); ink.user(tf, tc); }
    return {
      size: function () { var h = 420, w = Math.max(120, Math.round(h * W / H)); if (w === dw) return; dw = f.width = c.width = w; dh = f.height = c.height = h; dirty = true; },
      color: function (h) { color = h; },
      add: function (x, y, r) { if (list.length > 220) list.shift(); list.push({ x: x, y: y, r: r, t: performance.now(), c: color, g: 0 }); dirty = true; },
      squeeze: function () { list.forEach(function (d) { d.r *= 1.32; d.t = performance.now(); d.g0 = .76; }); dirty = true; },
      clear: function () { list = []; dirty = true; },
      get n() { return list.length; },
      run: function (now) {
        if (S.uMode < .5 || !dirty || !dw) return;
        var live = false; fx.globalCompositeOperation = 'source-over'; fx.fillStyle = '#000'; fx.fillRect(0, 0, dw, dh); cx.clearRect(0, 0, dw, dh);
        fx.globalCompositeOperation = 'lighter';
        list.forEach(function (d) {
          var q = Math.min((now - d.t) / (d.g0 ? 1500 : 1100), 1); if (q < 1) live = true;
          var g0 = d.g0 || .25, R = d.r * (g0 + (1 - g0) * (1 - Math.pow(1 - q, 3))) * dh, x = d.x * dw, y = d.y * dh;
          var g = fx.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, 'rgba(255,255,255,.85)'); g.addColorStop(.45, 'rgba(255,255,255,.42)'); g.addColorStop(1, 'rgba(255,255,255,0)');
          fx.fillStyle = g; fx.fillRect(x - R, y - R, 2 * R, 2 * R);
          var k = cx.createRadialGradient(x, y, 0, x, y, R * 1.25); k.addColorStop(0, d.c); k.addColorStop(.55, d.c); k.addColorStop(1, d.c + '00');
          cx.fillStyle = k; cx.fillRect(x - R * 1.3, y - R * 1.3, 2.6 * R, 2.6 * R);
        });
        up(); dirty = live;
      }
    };
  })();
  function foldMine() {
    if (busy) return; busy = true; var auto = !drops.n;
    if (auto) { [[.30, .24, .10], [.40, .47, .085], [.34, .68, .07]].forEach(function (w) { /* nobody dripped: the sheet does it itself, three strokes from the fold */
        var bend = (Math.random() - .5) * .14; for (var i = 0; i < 7; i++) { var q = i / 6; drops.add(.485 - w[0] * q, .46 + (w[1] - .46) * q + bend * Math.sin(q * 3.14), w[2] * (1 - q * .62) * (.75 + Math.random() * .5)); }
      }); }
    show('mine'); S.uWet = 1;
    wait(auto ? 700 : 60).then(fold).then(function () { S.uMir = 1; drops.squeeze(); to('uWet', 0, 2600, 'io', 500); return unfold(); })
      .then(function () { show('mine', 'open'); busy = false; ready('end').catch(function () {}); });
  }
  function save() {
    var b = document.createElement('canvas'), x = b.getContext('2d'); var w0 = wide ? 1920 : 1080, h0 = wide ? 1200 : 1920, k = wide ? .8 : 1; b.width = w0; b.height = h0;
    ink.draw(S);
    var r = Math.max(w0 / canvas.width, h0 / canvas.height), w = canvas.width * r, h = canvas.height * r;
    x.drawImage(canvas, (w0 - w) / 2, (h0 - h) / 2, w, h);
    x.textAlign = 'center'; x.fillStyle = '#14161c';
    x.font = '700 ' + 92 * k + 'px "Old Standard TT", serif'; x.fillText('Что вы видите?', w0 / 2, wide ? 130 : 250);
    x.font = '700 ' + 150 * k + 'px "Old Standard TT", serif'; x.fillText('INTELLECT', w0 / 2, h0 - (wide ? 100 : 230));
    x.font = '500 34px Onest, sans-serif'; x.fillText('моё пятно, психология стиля', w0 / 2, h0 - (wide ? 48 : 168));
    b.toBlob(function (blob) {
      var file; try { file = new File([blob], 'intellect-pyatno.png', { type: 'image/png' }); } catch (e) {}
      if (file && navigator.canShare && navigator.canShare({ files: [file] }) && matchMedia('(pointer: coarse)').matches) { navigator.share({ files: [file] }).catch(function () {}); return; }
      var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'intellect-pyatno.png'; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
    }, 'image/png');
  }

  /* ---------- hands ---------- */
  document.addEventListener('click', function (e) {
    var t = e.target.closest('button'); if (!t) return;
    if (t.dataset.say) { said[idx - 1] = t.dataset.say; return void open(); }
    if (t.dataset.ink) { drops.color(t.dataset.ink); t.parentNode.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-checked', b === t); }); return; }
    ({ next: next, back: prev, fold: foldMine, save: save,
      wipe: function () { drops.clear(); },
      again: function () { if (!busy) { drops.clear(); S.uMir = 0; show('mine', 'ask'); } },
      restart: function () { said = []; go('cover', true); } }[t.dataset.do] || function () {})();
  });
  var dn = null, trail = null;
  canvas.addEventListener('pointerdown', function (e) {
    dn = { x: e.clientX, y: e.clientY, t: performance.now() };
    if (cur === 'mine' && state === 'ask') { try { canvas.setPointerCapture(e.pointerId); } catch (_) {} trail = dn; S.uWet = .9; drops.add(e.clientX / W, e.clientY / H, .05 + Math.random() * .045); }
  });
  addEventListener('pointermove', function (e) {
    if (e.pointerType === 'mouse') aim = [(e.clientX / W - .5) * -.014, (e.clientY / H - .5) * -.010];
    if (trail && e.buttons) {
      var d = Math.hypot(e.clientX - trail.x, e.clientY - trail.y);
      if (d > H * .022) { drops.add(e.clientX / W, e.clientY / H, Math.max(.022, .058 - d / H * .35) * (.7 + Math.random() * .6)); trail = { x: e.clientX, y: e.clientY }; }
    }
  });
  addEventListener('pointerup', function (e) {
    if (trail) { trail = null; dn = null; to('uWet', .25, 1600, 'io'); return; }
    if (!dn) return; var dx = e.clientX - dn.x, dy = e.clientY - dn.y; var was = dn; dn = null;
    if (Math.hypot(dx, dy) < 12) {
      if (state === 'ask') { var half = W / H; open([(was.x / W - .5) * half / S.uS, was.y / H / S.uS]); }
      return;
    }
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 44) return;
    var fwd = Math.abs(dx) > Math.abs(dy) ? dx < 0 : dy < 0; fwd ? next() : prev();
  });
  addEventListener('pointercancel', function () { dn = trail = null; });
  var wheelT = 0;
  addEventListener('wheel', function (e) {
    var n = performance.now(); if (Math.abs(e.deltaY) + Math.abs(e.deltaX) < 14 || n - wheelT < 900 || cur === 'mine') return;
    if (busy || state === 'move') return; wheelT = n; (e.deltaY + e.deltaX > 0) ? next() : prev();
  }, { passive: true });
  addEventListener('pointerdown', function () { keys = false; }, true);
  canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); });
  canvas.addEventListener('webglcontextrestored', function () { location.reload(); });
  addEventListener('keydown', function (e) {
    keys = true;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === 'PageDown') next();
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp' || e.key === 'PageUp') prev();
  });
  addEventListener('resize', size);

  /* ---------- begin ---------- */
  if (!ink) { /* printed version: no ink, same sheets */
    root.classList.add('flat'); document.querySelectorAll('img[data-src]').forEach(function (i) { i.src = i.dataset.src; });
    fold = unfold = function () { return Promise.resolve(); }; secs.mine.remove(); ORDER.splice(ORDER.indexOf('mine'), 1);
    ready = function () { return Promise.resolve(); }; wide = W / H > .95;
  }
  wide = innerWidth / innerHeight > .95; size(); skin('cover');
  Promise.all([ready('cover'), ink ? pic('img/noise.webp').then(function (i) { ink.noise(i); }) : 0]).then(function () {
    set('cover'); show('cover'); requestAnimationFrame(loop);
    var hash = location.hash.slice(1);
    if (P[hash] && hash !== 'cover') { S.uFold = 1.5; return go(hash); }
    /* ink falls on one half, the sheet folds, and she is there */
    S.uSide = 1; S.uWet = 1; busy = true; back.classList.remove('on');
    to('uGc', .47, 1000, 'slow', 150);
    return wait(980).then(fold).then(function () { S.uSide = 0; S.uGc = .5; to('uGc', .86, 1100, 'slow'); unfold(); return wait(640); })
      .then(function () { state = 'ask'; return open(); }).then(function () { busy = false; ready('hat').catch(function () {}); });
  }).catch(function (e) { console.error(e); root.classList.add('flat'); show('cover', 'open'); });
})();
