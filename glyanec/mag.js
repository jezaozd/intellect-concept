(function () {
  'use strict';
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  var clamp = function (v) { return Math.max(0, Math.min(1, v)); };
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var wide = window.matchMedia('(min-width: 900px) and (min-aspect-ratio: 1/1)');

  /* a dropped connection should not leave an empty frame: ask once more */
  document.addEventListener('error', function (e) {
    var img = e.target;
    if (img.tagName !== 'IMG' || img.dataset.retried) return;
    img.dataset.retried = '1';
    var src = img.getAttribute('src');
    setTimeout(function () { img.setAttribute('src', src); }, 900);
  }, true);
  $$('img').forEach(function (i) { if (i.complete && !i.naturalWidth && i.getAttribute('src')) { var s = i.getAttribute('src'); i.dataset.retried = '1'; setTimeout(function () { i.setAttribute('src', s); }, 900); } });

  var book = $('#book');
  var pages = $$('.page', book);
  var prevBtn = $('.bar .prev'), nextBtn = $('.bar .next'), count = $('.count');
  var leaves = [], spread = false, turned = 0, busy = false;

  /* ---------- leaves ---------- */
  function build(page) {
    spread = wide.matches;
    leaves.forEach(function (l) { l.remove(); });
    leaves = [];
    var per = spread ? 2 : 1;
    for (var i = 0; i < pages.length; i += per) {
      var leaf = document.createElement('div'); leaf.className = 'leaf';
      var front = document.createElement('div'); front.className = 'face front';
      var rear = document.createElement('div'); rear.className = 'face rear';
      front.appendChild(pages[i]);
      if (spread && pages[i + 1]) rear.appendChild(pages[i + 1]);
      leaf.appendChild(front); leaf.appendChild(rear);
      book.appendChild(leaf);
      leaves.push(leaf);
    }
    turned = spread ? Math.ceil(page / 2) : page;
    turned = Math.min(turned, maxTurn());
    settle();
  }
  function maxTurn() { return spread ? Math.floor(pages.length / 2) : pages.length - 1; }
  function currentPage() { return spread ? Math.max(0, turned * 2 - 1) : turned; }

  function visiblePages() {
    if (!spread) return [turned];
    return [turned * 2 - 1, turned * 2].filter(function (n) { return n >= 0 && n < pages.length; });
  }

  function pose(leaf, deg) {
    var p = -deg / 180, s = Math.sin(p * Math.PI);
    leaf.style.transform = 'rotateY(' + deg.toFixed(2) + 'deg)';
    leaf.firstChild.style.setProperty('--shade', (s * 0.75).toFixed(3));
    leaf.lastChild.style.setProperty('--shade', (s * 0.6).toFixed(3));
    /* Safari does not reliably hide a reversed face, so only the side facing the reader is shown */
    leaf.firstChild.style.visibility = deg <= -90 ? 'hidden' : '';
    leaf.lastChild.style.visibility = deg <= -90 ? '' : 'hidden';
  }

  function bookShift(t) {
    $('.stage').classList.toggle('open', spread && t > 0 && t < leaves.length);
    if (!spread) { book.style.transform = ''; book.style.setProperty('--gutter', 0); return; }
    var x = t <= 0 ? -25 : t >= leaves.length ? 25 : 0;
    book.style.transform = 'translateX(' + x + '%)';
    book.style.setProperty('--gutter', x === 0 ? 1 : 0);
  }

  function settle() {
    var n = leaves.length;
    leaves.forEach(function (leaf, i) {
      var t = i < turned;
      leaf.style.zIndex = t ? i + 1 : n - i;
      pose(leaf, t ? -180 : 0);
      leaf.classList.toggle('gone', !spread && t);
    });
    bookShift(turned);
    var vis = visiblePages();
    pages.forEach(function (p, i) { if (vis.indexOf(i) > -1) p.removeAttribute('inert'); else p.setAttribute('inert', ''); });
    prevBtn.disabled = turned <= 0;
    nextBtn.disabled = turned >= maxTurn();
    var last = pages.length - 1;
    count.textContent = vis[0] === 0 && vis.length === 1 ? 'Обложка'
      : vis.length === 2 ? (vis[0] + 1) + '–' + (vis[1] + 1) + ' из ' + pages.length
      : vis[0] === last ? 'Конец' : (vis[0] + 1) + ' из ' + pages.length;
  }

  function animate(leaf, from, to, ms, done) {
    if (reduce || ms <= 0) { pose(leaf, to); done(); return; }
    var t0 = performance.now();
    (function step(now) {
      var k = clamp(((now || performance.now()) - t0) / ms);
      var e = 1 - Math.pow(1 - k, 3);
      pose(leaf, from + (to - from) * e);
      if (k < 1) requestAnimationFrame(step); else done();
    })(t0);
  }

  function go(dir) {
    if (busy) return;
    if (dir > 0 && turned >= maxTurn()) return;
    if (dir < 0 && turned <= 0) return;
    var idx = dir > 0 ? turned : turned - 1;
    turnLeaf(idx, dir > 0 ? 0 : -180, dir > 0 ? -180 : 0, 720, turned + dir);
  }

  function lift(leaf) { leaf.classList.remove('gone'); leaf.style.zIndex = 50; }

  function turnLeaf(idx, from, to, ms, newTurned) {
    var leaf = leaves[idx];
    busy = true;
    lift(leaf);
    bookShift(newTurned);
    animate(leaf, from, to, ms, function () { turned = newTurned; busy = false; settle(); });
  }

  /* ---------- finger and mouse ---------- */
  var drag = null, swallow = false;
  book.addEventListener('pointerdown', function (e) {
    swallow = false;
    if (busy || (e.button !== undefined && e.button !== 0)) return;
    drag = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId, on: false };
  });
  window.addEventListener('pointermove', function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.on) {
      if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(dy) * 1.2) { if (Math.abs(dy) > 14) drag = null; return; }
      var dir = dx < 0 ? 1 : -1;
      if ((dir > 0 && turned >= maxTurn()) || (dir < 0 && turned <= 0)) { drag = null; return; }
      drag.on = true; drag.dir = dir; drag.idx = dir > 0 ? turned : turned - 1;
      drag.w = leaves[drag.idx].offsetWidth * (spread ? 1.6 : 0.95);
      lift(leaves[drag.idx]);
      swallow = true;
    }
    var p = clamp((drag.dir > 0 ? -dx : dx) / drag.w);
    drag.deg = drag.dir > 0 ? -180 * p : -180 * (1 - p);
    drag.p = p; drag.dx = dx;
    pose(leaves[drag.idx], drag.deg);
  }, { passive: true });
  function release(e) {
    if (!drag || e.pointerId !== drag.id) return;
    var d = drag; drag = null;
    if (!d.on) return;
    var speed = Math.abs(d.dx) / Math.max(1, performance.now() - d.t);
    var finish = e.type !== 'pointercancel' && (d.p > 0.28 || (speed > 0.45 && d.p > 0.05));
    var end = d.dir > 0 ? (finish ? -180 : 0) : (finish ? 0 : -180);
    var ms = 180 + 420 * Math.abs(end - d.deg) / 180;
    turnLeaf(d.idx, d.deg, end, ms, finish ? turned + d.dir : turned);
  }
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);
  book.addEventListener('click', function (e) { if (swallow) { e.preventDefault(); e.stopPropagation(); swallow = false; } }, true);
  book.addEventListener('dragstart', function (e) { e.preventDefault(); });

  prevBtn.addEventListener('click', function () { go(-1); });
  nextBtn.addEventListener('click', function () { go(1); });
  book.addEventListener('click', function (e) { if (e.target.closest('[data-next]')) go(1); });
  window.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight' || e.key === 'PageDown') go(1);
    if (e.key === 'ArrowLeft' || e.key === 'PageUp') go(-1);
  });
  var wheelAt = 0;
  window.addEventListener('wheel', function (e) {
    var sc = e.target.closest && e.target.closest('.scroll');
    var d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (sc && Math.abs(e.deltaY) >= Math.abs(e.deltaX)) {
      if ((d > 0 && sc.scrollTop + sc.clientHeight < sc.scrollHeight - 2) || (d < 0 && sc.scrollTop > 2)) { wheelAt = performance.now(); return; }
    }
    if (Math.abs(d) < 24) return;
    var now = performance.now();
    if (now - wheelAt < 850) { wheelAt = now - 500; return; }
    wheelAt = now;
    go(d > 0 ? 1 : -1);
  }, { passive: true });

  (wide.addEventListener ? wide.addEventListener.bind(wide, 'change') : wide.addListener.bind(wide))(function () { build(currentPage()); });
  build(0);

  /* the cover lifts its corner once, so the gesture is obvious */
  if (!reduce) setTimeout(function () {
    if (turned !== 0 || busy || drag) return;
    var leaf = leaves[0];
    busy = true; lift(leaf);
    animate(leaf, 0, -22, 520, function () { animate(leaf, -22, 0, 620, function () { busy = false; settle(); }); });
  }, 1900);

  /* ---------- the two-way dress ---------- */
  var turnBox = $('.turn'), spin = $('.spin'), side = $('.side');
  spin.addEventListener('click', function () {
    var back = turnBox.getAttribute('data-side') !== 'back';
    turnBox.setAttribute('data-side', back ? 'back' : 'front');
    spin.setAttribute('aria-pressed', back ? 'true' : 'false');
    side.textContent = back ? 'сейчас: вырез на спине' : 'сейчас: вырез спереди';
  });

  /* ---------- photobooth ---------- */
  var strip = $('.strip'), snap = $('.snap'), flash = $('.flash');
  var SETS = [
    [['booth1', 'Крупный план в очках'], ['booth2', 'Селфи в леопардовой кепке'], ['booth3', 'В красных очках и шапке'], ['grey', 'Улыбается, в сером платье']],
    [['pink2', 'В розовом костюме у стены'], ['door', 'В шоколадном платье у зелёной двери'], ['white', 'Селфи в белом у зеркала'], ['booth4', 'С чашкой кофе в кафе']]
  ];
  var FOCUS = { pink2: '50% 18%', door: '52% 46%', white: '50% 24%', booth4: '46% 30%' };
  var set = 0, printing = false;
  SETS[1].forEach(function (p) { var i = new Image(); i.src = 'img/' + p[0] + '.webp'; });
  snap.addEventListener('click', function () {
    if (printing) return;
    printing = true;
    flash.classList.remove('go'); void flash.offsetWidth; flash.classList.add('go');
    set = (set + 1) % SETS.length;
    setTimeout(function () {
      strip.classList.remove('printing');
      strip.style.setProperty('--sy', '-103%');
      $$('li img', strip).forEach(function (img, i) {
        var p = SETS[set][i];
        img.src = 'img/' + p[0] + '.webp'; img.alt = p[1];
        img.style.objectPosition = FOCUS[p[0]] || '';
      });
      strip.style.setProperty('--sr', (set ? -1.5 : 1.5) + 'deg');
      void strip.offsetWidth;
      strip.classList.add('printing');
      strip.style.setProperty('--sy', '0%');
      setTimeout(function () { printing = false; }, reduce ? 0 : 1650);
    }, reduce ? 0 : 220);
  });

  /* ---------- quiz ---------- */
  var quiz = $('.quiz'), steps = $$('.q', quiz), result = $('.result', quiz), dots = $$('.dots i', quiz), answers = [];
  var WB = 'https://www.wildberries.ru/catalog/';
  var RESULTS = {
    d: { title: 'Дива вечера', photo: 'red_s', alt: 'Виктория в тёмном пальто и красной блузе', nm: 2117314016, item: 'Атласный костюм', price: '6\u00a0030\u00a0₽' },
    s: { title: 'Умная красота', photo: 'smart_s', alt: 'Виктория в серой юбке и кожаной куртке с сумкой', nm: 2258320827, item: 'Костюм с палаццо', price: '4\u00a0653\u00a0₽' },
    z: { title: 'Солнце в кармане', photo: 'jeans_s', alt: 'Виктория смеётся, в шляпе и джинсах', nm: 399271072, item: 'Топ и юбка, лимон', price: '3\u00a0472\u00a0₽' },
    q: { title: 'Тихая роскошь', photo: 'leather_s', alt: 'Виктория в кожаной куртке и очках', nm: 338489820, item: 'Сарафан макси, шоколад', price: '1\u00a0746\u00a0₽' }
  };
  Object.keys(RESULTS).forEach(function (k) { var i = new Image(); i.src = 'img/' + RESULTS[k].photo + '.webp'; });
  function show(n) {
    steps.forEach(function (s, i) { s.hidden = i !== n; });
    dots.forEach(function (d, i) { d.classList.toggle('on', i <= n); });
  }
  quiz.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    if (b.classList.contains('again')) { answers = []; result.hidden = true; quiz.classList.remove('done'); show(0); return; }
    if (!b.dataset.a) return;
    answers.push(b.dataset.a);
    if (answers.length < steps.length) { show(answers.length); return; }
    var n = { d: 0, s: 0, z: 0 };
    answers.forEach(function (a) { n[a]++; });
    var key = Object.keys(n).filter(function (k) { return n[k] >= 2; })[0] || 'q';
    var r = RESULTS[key];
    steps.forEach(function (s) { s.hidden = true; });
    $('h3', result).textContent = r.title;
    var persona = $('.persona', result); persona.src = 'img/' + r.photo + '.webp'; persona.alt = r.alt;
    var pick = $('.pick', result); pick.href = WB + r.nm + '/detail.aspx';
    $('img', pick).src = 'img/p' + r.nm + '.webp'; $('img', pick).alt = r.item;
    $('span', pick).textContent = r.item;
    $('b', pick).textContent = r.price;
    result.hidden = false; quiz.classList.add('done');
  });
})();
