(function () {
  'use strict';
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.min(b === undefined ? 1 : b, Math.max(a === undefined ? 0 : a, v)); };
  var sm = function (a, b, v) { var t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

  /* collection arrows */
  var rail = $('.rail');
  $$('.arrows button').forEach(function (b) {
    b.addEventListener('click', function () { rail.scrollBy({ left: +b.dataset.dir * Math.min(rail.clientWidth * 0.8, 660), behavior: 'smooth' }); });
  });

  /* first paint belongs to the cloth and the hero; then fetch the rest so no scene arrives empty */
  window.addEventListener('load', function () {
    var queue = $$('main img[loading="lazy"]');
    function next() {
      var img = queue.shift();
      if (!img) return;
      var src = img.getAttribute('src'), tried = false;
      function done() { img.removeEventListener('load', done); img.removeEventListener('error', fail); next(); }
      function fail() {
        if (tried) return done();
        tried = true;
        setTimeout(function () { img.src = src; }, 800);
      }
      if (img.complete && img.naturalWidth) return next();
      img.addEventListener('load', done); img.addEventListener('error', fail);
      img.loading = 'eager';
      if (img.complete && !img.naturalWidth) fail();
    }
    setTimeout(function () { next(); next(); }, 400);
  });

  if (reduce) return;

  var canvas = $('#silk');
  var silk = window.createSilk ? window.createSilk(canvas) : null;
  if (!silk) root.classList.add('no-silk');

  var WINE = { base: [0.47, 0.045, 0.12], deep: [0.085, 0.004, 0.022], hi: [1.0, 0.66, 0.6], ink: [0.97, 0.89, 0.8], back: [0.83, 0.6, 0.49], backDeep: [0.34, 0.17, 0.14] };
  var NOIR = { base: [0.11, 0.07, 0.085], deep: [0.012, 0.006, 0.01], hi: [0.85, 0.66, 0.6], ink: [0.97, 0.89, 0.8], back: [0.44, 0.04, 0.11], backDeep: [0.08, 0.004, 0.02] };
  var CHOCO = { base: [0.36, 0.17, 0.08], deep: [0.065, 0.024, 0.012], hi: [1.0, 0.76, 0.5], ink: [1.0, 0.9, 0.76], back: [0.87, 0.73, 0.6], backDeep: [0.44, 0.3, 0.22] };
  var CHAMP = { base: [0.87, 0.73, 0.6], deep: [0.44, 0.3, 0.22], hi: [1.0, 0.97, 0.93], ink: [0.3, 0.02, 0.07], back: [0.47, 0.045, 0.12], backDeep: [0.085, 0.004, 0.022] };

  /* the name printed on the cloth, drawn for the current screen shape */
  var logoAspect = 0;
  function makeLogo(aspect, place, word, sub) {
    var W = 1024, H = Math.min(2048, Math.max(300, Math.round(W / aspect)));
    var c = document.createElement('canvas'); c.width = W; c.height = H;
    var x = c.getContext('2d');
    var vis = W / 1.14;                       /* the sheet overhangs the screen by 14% */
    var target = aspect < 1 ? vis * 0.86 : vis * 0.62;
    x.fillStyle = '#fff';
    x.textBaseline = 'alphabetic';
    function widthFor(fs, track) {
      x.font = '400 ' + fs + 'px "Tenor Sans", Optima, sans-serif';
      var w = 0; for (var i = 0; i < word.length; i++) w += x.measureText(word[i]).width + (i ? fs * track : 0);
      return w;
    }
    var track = 0.08, fs = 100;
    fs = fs * target / widthFor(fs, track);
    var total = widthFor(fs, track), cx = (W - total) / 2;
    var vPad = H * 0.061;                     /* same overhang vertically */
    var y = vPad + (H - 2 * vPad) * place;
    x.save();
    x.translate(cx, y);
    x.scale(1, aspect < 1 ? 1.75 : 1.25);     /* tall perfume-bottle capitals */
    var px = 0;
    for (var i = 0; i < word.length; i++) { x.fillText(word[i], px, 0); px += x.measureText(word[i]).width + fs * track; }
    x.restore();
    x.font = '400 ' + Math.round(aspect < 1 ? Math.max(fs * 0.26, 31) : fs * 0.18) + 'px "Golos Text", sans-serif';
    x.textAlign = 'center';
    if (sub) x.fillText(sub, W / 2, y + fs * 0.62);
    return c;
  }

  var aspect = 1, logoPlace = 0, logoWord = '';
  var BRAND = ['INTELLECT', 'женская одежда · Виктория Миносян'];
  function setLogo(place, text) {
    if (!silk) return;
    if (logoAspect === aspect && logoPlace === place && logoWord === text[0]) return;
    logoAspect = aspect; logoPlace = place; logoWord = text[0];
    silk.setLogo(makeLogo(aspect, place, text[0], text[1]));
  }
  var fontsReady = false;
  if (document.fonts && document.fonts.load) {
    Promise.all([document.fonts.load('400 100px "Tenor Sans"', 'INTELLECT Вечер'), document.fonts.load('400 40px "Golos Text"', 'женская одежда INTELLECT')])
      .then(function () { fontsReady = true; logoAspect = 0; dirty = true; }, function () { fontsReady = true; });
    setTimeout(function () { if (!fontsReady) { fontsReady = true; dirty = true; } }, 1800);
  } else fontsReady = true;

  var sec = {
    veil: $('#veil'), portrait: $('#portrait'), evening: $('#evening'), gold: $('#gold'),
    moods: $('#moods'), finale: $('#finale'), collection: $('#collection')
  };
  var el = {
    heroStick: $('#veil .stick'), heroPh: $('.hero-ph'), hint: $('.hint'), top: $('.top'),
    faceA: $('.face.a'), faceB: $('.face.b'), words: $$('.slogan .w'),
    frames: $$('.fr'), eveTitle: $('#evening .big'),
    track: $('.track'), trackWin: $('.track-window'), ring: $('.ring'), figs: $$('.ring figure'), moodName: $('.mood-name'),
    door: $('.door'), end: $('.end')
  };

  var vh = window.innerHeight, vw = window.innerWidth, desktop = false, trackMax = 0, dirty = true;
  function measure() {
    vh = window.innerHeight; vw = window.innerWidth;
    desktop = window.matchMedia('(min-width: 900px) and (min-aspect-ratio: 1/1)').matches;
    trackMax = Math.max(0, el.track.scrollWidth - el.trackWin.clientWidth);
    if (silk) aspect = silk.resize();
    dirty = true;
  }
  window.addEventListener('resize', measure);
  window.addEventListener('load', measure);

  function prog(s) {
    var r = s.getBoundingClientRect();
    return clamp(-r.top / Math.max(1, r.height - vh));
  }
  function near(s) {
    var r = s.getBoundingClientRect();
    return r.top < vh * 1.2 && r.bottom > -vh * 0.2;
  }

  var state = { p: {} };
  function update() {
    /* 1. veil */
    var p = prog(sec.veil);
    state.p.veil = p;
    var lin = clamp((p - 0.012) / 0.73);
    var exit = lin * 0.65 + sm(0, 1, lin) * 0.35;
    el.heroPh.style.setProperty('--z', (1.16 - 0.16 * sm(0.05, 0.85, p)).toFixed(4));
    el.heroStick.style.setProperty('--in', sm(0.05, 0.34, p).toFixed(3));
    el.hint.style.setProperty('--hint', (1 - sm(0.0, 0.07, p)).toFixed(3));
    el.heroStick.style.setProperty('--exit', exit.toFixed(3));
    state.exit = exit;

    /* 2. portrait */
    if (near(sec.portrait)) {
      var q = prog(sec.portrait);
      el.faceA.style.setProperty('--sa', (1.16 - 0.14 * q).toFixed(4));
      el.faceB.style.setProperty('--ob', sm(0.46, 0.66, q).toFixed(3));
      el.faceB.style.setProperty('--sb', (1.1 - 0.09 * q).toFixed(4));
      el.words.forEach(function (w, i) { w.style.setProperty('--w', sm(0.04 + i * 0.17, 0.22 + i * 0.17, q).toFixed(3)); });
    }

    /* 3. evening */
    if (near(sec.evening)) {
      var e = prog(sec.evening);
      if (desktop) {
        el.frames.forEach(function (f, i) { f.style.setProperty('--v', sm(i * 0.24 - 0.14, i * 0.24 + 0.14, e).toFixed(3)); f.style.removeProperty('--c'); f.style.setProperty('--s', '1'); });
      } else {
        el.frames[1].style.setProperty('--c', (sm(0.27, 0.39, e) * 130).toFixed(2) + '%');
        el.frames[2].style.setProperty('--c', (sm(0.63, 0.75, e) * 130).toFixed(2) + '%');
        el.frames.forEach(function (f, i) { f.style.setProperty('--s', (1.12 - 0.12 * sm(i * 0.3 - 0.2, i * 0.3 + 0.4, e)).toFixed(4)); f.style.removeProperty('--v'); });
      }
      el.eveTitle.style.setProperty('--bx', ((0.5 - e) * 5).toFixed(2) + 'vw');
    }

    /* 4. gold */
    if (near(sec.gold)) {
      var g = prog(sec.gold);
      el.track.style.setProperty('--tx', (-trackMax * sm(0.06, 0.88, g)).toFixed(1) + 'px');
    }

    /* 5. moods ring */
    if (near(sec.moods)) {
      var m = prog(sec.moods);
      var k = clamp((m - 0.06) / 0.88) * 7;
      var b = Math.floor(k), f = sm(0.2, 0.8, k - b);
      var turn = b + f;
      el.ring.style.setProperty('--a', (-turn * 45).toFixed(2) + 'deg');
      var front = Math.round(turn);
      el.figs.forEach(function (fig, i) {
        var d = Math.min(Math.abs(i - turn), 8 - Math.abs(i - turn));
        fig.style.setProperty('--dim', clamp(d * 0.45, 0, 0.72).toFixed(3));
      });
      var name = el.figs[front] && el.figs[front].getAttribute('data-name');
      if (name && el.moodName.textContent !== name) el.moodName.textContent = name;
    }

    /* 7. finale */
    if (near(sec.finale)) {
      var z = prog(sec.finale);
      el.door.style.setProperty('--dz', (1.26 - 0.22 * sm(0, 0.6, z)).toFixed(4));
      var endv = sm(0.56, 0.72, z);
      el.end.style.setProperty('--end', endv.toFixed(3));
      el.end.classList.toggle('on', endv > 0.5);
    }
  }

  /* which cloth is on stage right now */
  function cloth() {
    /* finale: champagne satin sweeps over the doorway */
    var fr = sec.finale.getBoundingClientRect();
    if (fr.top < 0) {
      var z = prog(sec.finale);
      var en = sm(0.2, 0.66, z);
      if (en > 0.002) return { enter: en, exit: 0, color: CHAMP, text: BRAND, logo: sm(0.5, 0.9, en), place: desktop ? 0.3 : 0.26, wind: 0.95 - 0.6 * en };
    }
    /* wipe: gold -> moods, wine */
    var w1 = wipe(sec.moods); if (w1) return { enter: w1[0], exit: w1[1], color: WINE, text: ['НАСТРОЕНИЯ', 'восемь образов'], logo: sm(0.45, 0.95, w1[0]), place: 0.45, wind: 0.8 };
    /* wipe: evening -> gold, chocolate satin */
    var w3 = wipe(sec.gold); if (w3) return { enter: w3[0], exit: w3[1], color: CHOCO, text: ['ШОКОЛАД', 'в золотом свете'], logo: sm(0.45, 0.95, w3[0]), place: 0.45, wind: 0.8 };
    /* wipe: portrait -> evening, black satin */
    var w2 = wipe(sec.evening); if (w2) return { enter: w2[0], exit: w2[1], color: NOIR, text: ['ВЕЧЕР', 'в чёрном'], logo: sm(0.45, 0.95, w2[0]), place: 0.45, wind: 0.8 };
    /* opening veil */
    if (state.exit < 0.999 && sec.veil.getBoundingClientRect().bottom > 0) {
      var p = state.p.veil;
      return { enter: 1, exit: state.exit, color: WINE, text: BRAND, logo: 1, place: desktop ? 0.52 : 0.46, wind: 0.24 + 0.76 * sm(0.0, 0.25, p) };
    }
    return null;
  }
  function wipe(next) {
    var t = (vh - next.getBoundingClientRect().top) / vh;   /* 0: next enters, 1: next is pinned */
    if (t <= -0.3 || t >= 1.4) return null;
    var en = sm(-0.3, 0.34, t), ex = sm(0.72, 1.38, t);
    if (en <= 0.001 || ex >= 0.999) return null;
    return [en, ex];
  }

  /* touch or mouse leaves a ripple in the cloth */
  var ptr = [0, 0, 0];
  function touch(x, y) { ptr[0] = (x / vw) * 2 - 1; ptr[1] = 1 - (y / vh) * 2; ptr[2] = 1; }
  window.addEventListener('pointermove', function (e) { touch(e.clientX, e.clientY); }, { passive: true });
  window.addEventListener('touchmove', function (e) { var t = e.touches[0]; touch(t.clientX, t.clientY); }, { passive: true });

  var lastY = -1, t0 = performance.now(), shown = false;
  function frame(now) {
    var y = window.scrollY;
    if (y !== lastY || dirty) { lastY = y; update(); dirty = false; el.top.classList.toggle('hide', sec.veil.getBoundingClientRect().bottom > vh * 0.6 || sec.finale.getBoundingClientRect().top < -vh * 0.5); }
    if (silk) {
      var c = cloth();
      if (c) {
        if (c.logo > 0 && fontsReady) setLogo(c.place, c.text);
        ptr[2] *= 0.95;
        silk.draw({ time: (now - t0) / 1000, wind: c.wind, enter: c.enter, exit: c.exit, color: c.color, logo: fontsReady ? c.logo : 0, ptr: ptr });
        if (!shown) { canvas.style.visibility = 'visible'; shown = true; }
      } else if (shown) { canvas.style.visibility = 'hidden'; shown = false; }
    }
    requestAnimationFrame(frame);
  }
  measure();
  requestAnimationFrame(frame);
})();
