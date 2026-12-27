(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var frame = $('#site'), box = $('#box'), device = $('#device'), stage = $('#stage');
  var win, doc, data, scale = 1, mode = 'phone', page = 'home', sel = null, prod = null, view = null, preview = false;
  var cursor = null, redo = [], pending = null, timer = 0, queue = Promise.resolve();
  var mine = {}, assetsMap = {}, LIB = window.LIBRARY, libBy = {};
  var UI = 'intellect-studio.ui';
  LIB.forEach(function (i) { libBy[i.id] = i; assetsMap[i.id] = '../lib/full/' + i.id.slice(4) + '.webp'; });

  var CATS = [['mine', 'Мои фото'], ['cut', 'Вырезанные'], ['ig', 'Instagram'], ['wb', 'Вещи с Wildberries'], ['bg', 'Фоны'], ['deco', 'Украшения']];
  var FONT_NAMES = [['noto', 'Журнальный'], ['golos', 'Простой'], ['oldstd', 'Классика'], ['tenor', 'Тонкий'], ['onest', 'Мягкий'], ['unbounded', 'Широкий'], ['caveat', 'От руки']];
  var COLORS = ['#121312', '#fbfbfa', '#9d9e9d', '#2e3231', '#6d1f2c', '#4b1538', '#5b3a29', '#b98a62', '#d9c7b0', '#31443a', '#e9df9a', '#c4544a'];
  var NAMES = { 'home.title': 'Большое название', 'header.brand': 'Имя вверху', 'header.nav': 'Меню', 'stylist.title': 'Заголовок', title: 'Заголовок', her: 'Фото на главной', cover: 'Подпись', who: 'Кто мы', wall: 'Фон', note: 'Мелкая приписка', b1: 'Левая кнопка', b2: 'Главная кнопка', big: 'Крупная фигура', tag: 'Название и цена', line: 'Ряд вещей', prev: 'Стрелка назад', next: 'Стрелка вперёд', text: 'Текст о стилисте' };

  var I = {
    undo: 'M9 7L4 12l5 5M4 12h10a6 6 0 016 6', redo: 'M15 7l5 5-5 5M20 12H10a6 6 0 00-6 6', clock: 'M12 7v5l3 2M4 12a8 8 0 108-8 8 8 0 00-6 3M4 4v3h3',
    eye: 'M2 12s4-6 10-6 10 6 10 6-4 6-10 6-10-6-10-6zM12 9.5a2.500 2.500 0 100 5 2.500 2.500 0 000-5', off: 'M4 4l16 16M9 6.500A10 10 0 0112 6c6 0 10 6 10 6a17 17 0 01-3 3.500M6 8a17 17 0 00-4 4s4 6 10 6a9 9 0 003-.500',
    send: 'M12 15V4M8 8l4-4 4 4M5 12v7h14v-7', dots: 'M5 12h.01M12 12h.01M19 12h.01', plus: 'M12 5v14M5 12h14', minus: 'M5 12h14', text: 'M5 6h14M12 6v13',
    photo: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15.500 9h.01', btn: 'M3 8h18v8H3zM8 12h8', bag: 'M5 8h14l-1 12H6zM9 8a3 3 0 016 0', page: 'M6 3h8l4 4v14H6zM14 3v4h4',
    layers: 'M12 4l9 5-9 5-9-5zM3 14l9 5 9-5', palette: 'M12 3a9 9 0 100 18c2 0 2-1.500 1.500-2.500s0-2.500 2-2.500H18a3 3 0 003-3c0-5-4-10-9-10zM8 11h.01M11 7.500h.01M15.500 8h.01',
    close: 'M6 6l12 12M18 6L6 18', trash: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13', copy: 'M9 9h11v11H9zM5 15V4h11', up: 'M12 19V5M6 11l6-6 6 6', down: 'M12 5v14M6 13l6 6 6-6', left: 'M19 12H5M11 6l-6 6 6 6', right: 'M5 12h14M13 6l6 6-6 6',
    check: 'M5 13l4 4L19 7', edit: 'M4 20h4L19 9l-4-4L4 16zM13 7l4 4', cut: 'M6 6a2 2 0 110 4 2 2 0 010-4zM6 14a2 2 0 110 4 2 2 0 010-4zM8 9l12 9M8 15L20 6', reset: 'M4 4v6h6M5 10a7.500 7.500 0 111 7',
    phone: 'M7 3h10v18H7zM11 18h2', desktop: 'M3 5h18v11H3zM9 20h6M12 16v4',
    alL: 'M4 6h16M4 11h10M4 16h13', alC: 'M4 6h16M7 11h10M5.500 16h13', alR: 'M4 6h16M10 11h10M7 16h13'
  };
  function icon(n) { return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + I[n] + '"/></svg>'; }

  function h(tag, a) {
    var e = document.createElement(tag), i, k;
    for (k in a || {}) {
      var v = a[k];
      if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v);
      else if (k === 'text') e.textContent = v;
      else if (k === 'icon') e.insertAdjacentHTML('afterbegin', icon(v));
      else if (v !== false && v != null) e.setAttribute(k, v === true ? '' : v);
    }
    for (i = 2; i < arguments.length; i++) [].concat(arguments[i]).forEach(function (c) { if (c) e.append(c); });
    return e;
  }
  function btn(label, fn, cls, ic, extra) {
    var a = { type: 'button', 'class': cls || '', onclick: fn };
    if (ic) a.icon = ic;
    for (var k in extra || {}) a[k] = extra[k];
    return h('button', a, label ? h('span', { text: label }) : null);
  }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function uid() { return Math.random().toString(36).slice(2, 9); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function isPhoneUI() { return matchMedia('(max-width: 860px)').matches; }
  function time(ts) { return new Date(ts).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }); }

  function normalize(d) {
    var base = clone(window.DEFAULTS);
    ['v', 'brand', 'owner', 'theme', 'pages', 't', 'products', 'current', 'contact', 'extras', 'st', 'pos'].forEach(function (k) { if (d[k] == null) d[k] = base[k]; });
    d.pos.phone = d.pos.phone || {}; d.pos.wide = d.pos.wide || {};
    delete d.assets;
    return d;
  }
  function pageObj(id) { return data.pages.filter(function (p) { return p.id === id; })[0]; }
  function extraOf(key) { if (!key || key.indexOf('x.') !== 0) return null; var id = key.slice(2); return data.extras.filter(function (x) { return x.id === id; })[0]; }
  function productOf(id) { return data.products.filter(function (p) { return p.id === id; })[0]; }
  function nameOf(key) {
    if (!key) return 'Сайт';
    if (key.indexOf('p:') === 0) { var p = productOf(key.slice(2)); return p ? '«' + p.name + '»' : 'Вещь'; }
    var x = extraOf(key);
    if (x) return x.type === 'text' ? 'Мой текст «' + String(x.text).slice(0, 18) + '»' : x.type === 'photo' ? 'Моё фото' : 'Моя кнопка «' + x.label + '»';
    return NAMES[key] || NAMES[key.split('.')[1]] || key;
  }
  var isWall = function (k) { return /\.wall$/.test(k || ''); };
  var movable = function (k) { return !!k && !/\.(note|b1|b2|bar)$/.test(k) && k !== 'header' && k.indexOf('p:') !== 0; };
  var isText = function (k) { var x = extraOf(k); if (x) return x.type !== 'photo'; return /\.(title|cover|who|note|text|tag|brand|nav|b1|b2)$/.test(k || ''); };

  /* ---------- saving: at once, and as a step in the history ---------- */
  function status(ok) {
    var s = $('#saved');
    s.textContent = ok ? 'Сохранено ' + time(Date.now()) : 'Память заполнена: скачайте копию';
    s.classList.toggle('bad', !ok);
  }
  function persist(label) { status(Store.saveDraft({ data: data, label: label, ts: Date.now(), cursor: cursor, redo: redo, dirty: !!pending })); }
  function commit() {
    clearTimeout(timer);
    if (!pending) return queue;
    var label = pending.label, snap = JSON.stringify(data);
    pending = null;
    queue = queue.then(function () { return Store.add({ ts: Date.now(), label: label, parent: cursor, data: snap }); })
      .then(function (id) { cursor = id; persist(label); marks(); })
      .catch(function () { status(false); });
    return queue;
  }
  function change(label, fn, ckey) {
    if (pending && pending.ckey !== (ckey || null)) commit();
    fn();
    redo = [];
    pending = { label: label, ckey: ckey || null };
    persist(label);
    apply();
    clearTimeout(timer);
    if (ckey) timer = setTimeout(commit, 1400); else commit();
  }
  function take(entry) {
    data = normalize(JSON.parse(entry.data));
    if (!pageObj(page)) page = data.pages[0].id;
    if (sel && !elOf(sel)) sel = null;
    cursor = entry.id;
  }
  function undo() {
    commit().then(function () { return Store.get(cursor); }).then(function (now) {
      if (!now || now.parent == null) return toast('Это самое начало');
      return Store.get(now.parent).then(function (prev) {
        if (!prev) return toast('Это самое начало');
        redo.push(cursor); take(prev); persist('Отмена'); apply(); render(); toast('Отменено: ' + now.label);
      });
    });
  }
  function redoIt() {
    var id = redo.pop(); if (id == null) return toast('Возвращать нечего');
    Store.get(id).then(function (e) { if (!e) return; take(e); persist(e.label); apply(); render(); toast('Возвращено: ' + e.label); });
  }
  function marks() { $('#undo').disabled = false; $('#redo').disabled = !redo.length; }

  /* ---------- showing ---------- */
  function apply() {
    if (!productOf(prod)) prod = data.current;
    win.Site.sync(Object.assign({}, data, { assets: assetsMap }), prod);
    win.Site.go(page);
    if (prod) win.Site.show(prod);
    marks(); tabs(); layers(); placeBox();
  }
  function layout() {
    var pad = preview ? 0 : (isPhoneUI() ? 8 : 24);
    var W = mode === 'phone' ? 390 : 1440, H = mode === 'phone' ? 844 : 900;
    if (preview && mode === 'phone' && innerWidth < 600) { W = stage.clientWidth; H = stage.clientHeight; }
    if (preview && mode === 'wide' && innerWidth > 900) { W = stage.clientWidth; H = stage.clientHeight; }
    var sw = stage.clientWidth, sh = stage.clientHeight;
    scale = Math.max(0.05, Math.min((sw - pad * 2) / W, (sh - pad * 2) / H));
    /* with the settings open on a phone, come closer to what is being changed */
    if (!preview && isPhoneUI() && view === 'sel' && sel && mode === 'phone') scale = Math.max(scale, Math.min((sw - 16) / W, 0.72));
    frame.style.width = W + 'px'; frame.style.height = H + 'px'; frame.style.transform = 'scale(' + scale + ')';
    if (win && win.Site && data) win.Site.fit();
    var dw = W * scale, dh = H * scale, top = (sh - dh) / 2;
    var e = dh > sh && elOf(sel);
    if (e) { var r = e.getBoundingClientRect(); top = clamp(sh / 2 - (r.top + r.height / 2) * scale, sh - dh - pad, pad); }
    device.style.width = dw + 'px'; device.style.height = dh + 'px'; device.style.left = (sw - dw) / 2 + 'px'; device.style.top = top + 'px';
    placeBox();
  }
  function elOf(key) {
    if (!key || !doc) return null;
    var e = doc.querySelector('[data-k="' + key + '"]'); if (!e) return null;
    if (/\.big$/.test(key) || key.indexOf('p:') === 0) return e.querySelector('img');
    if (e.tagName === 'H1') return e.firstChild;
    return e;
  }
  function placeBox() {
    var e = !preview && elOf(sel), r = e && e.getBoundingClientRect();
    if (!r || !r.width || !r.height) { box.hidden = true; return; }
    var W = r.width * scale, H = r.height * scale, x = r.left * scale, y = r.top * scale;
    if (W < 40) { x -= (40 - W) / 2; W = 40; }
    if (H < 36) { y -= (36 - H) / 2; H = 36; }
    var dw = device.clientWidth, dh = device.clientHeight;
    var x2 = Math.min(dw, x + W), y2 = Math.min(dh, y + H); x = Math.max(0, x); y = Math.max(0, y);
    box.hidden = false;
    box.style.left = x + 'px'; box.style.top = y + 'px'; box.style.width = Math.max(0, x2 - x) + 'px'; box.style.height = Math.max(0, y2 - y) + 'px';
    box.classList.toggle('still', !movable(sel));
    box.classList.toggle('wall', isWall(sel));
    $('#grip').hidden = !movable(sel) || isWall(sel);
  }

  /* ---------- picking and dragging ---------- */
  var alphaCache = {};
  function opaque(im, x, y) {
    var r = im.getBoundingClientRect(); if (!im.naturalWidth) return true;
    var c = alphaCache[im.src];
    if (!c) {
      try {
        var k = 160 / Math.max(im.naturalWidth, im.naturalHeight), cv = document.createElement('canvas');
        cv.width = Math.max(1, im.naturalWidth * k | 0); cv.height = Math.max(1, im.naturalHeight * k | 0);
        var g = cv.getContext('2d'); g.drawImage(im, 0, 0, cv.width, cv.height);
        c = alphaCache[im.src] = { w: cv.width, h: cv.height, d: g.getImageData(0, 0, cv.width, cv.height).data };
      } catch (e) { return true; }
    }
    var px = clamp((x - r.left) / r.width * c.w | 0, 0, c.w - 1), py = clamp((y - r.top) / r.height * c.h | 0, 0, c.h - 1);
    return c.d[(py * c.w + px) * 4 + 3] > 20;
  }
  function hit(x, y) {
    var list = doc.elementsFromPoint(x, y), wall = null;
    for (var i = 0; i < list.length; i++) {
      var e = list[i], k = e.closest('[data-k]'); if (!k) continue;
      var key = k.getAttribute('data-k');
      if (isWall(key)) { wall = wall || key; continue; }
      if (key === 'header' || /\.bar$/.test(key)) continue;
      if (/\.big$/.test(key) && e.tagName !== 'IMG') continue;
      if (e.tagName === 'H1') continue;
      if (e.tagName === 'IMG' && !/^p:/.test(key) && !opaque(e, x, y)) continue;
      return key;
    }
    return wall || page + '.wall';
  }
  function select(key) {
    if (key && key.indexOf('p:') === 0) { prod = key.slice(2); win.Site.show(prod); }
    sel = key; if (isPhoneUI()) view = view === 'sel' && key ? 'sel' : null;
    if (!key) view = null;
    render(); placeBox();
    requestAnimationFrame(layout);
  }
  function guides(v, hz) { $('#gv').hidden = !v; $('#gh').hidden = !hz; }
  function dragger(key, x0, y0, k) {
    commit();
    var m = mode, start = clone(data.pos[m][key] || {}), had = !!data.pos[m][key], moved = false;
    var el = elOf(key), r0 = el && el.getBoundingClientRect(), W = win.innerWidth, H = win.innerHeight;
    if (isWall(key) && start.ox == null) { var op = win.getComputedStyle(el).objectPosition.split(' '); start.ox = parseFloat(op[0]); start.oy = parseFloat(op[1]); if (!isFinite(start.ox)) start.ox = 50; if (!isFinite(start.oy)) start.oy = 50; }
    return {
      move: function (cx, cy) {
        var dx = (cx - x0) * k, dy = (cy - y0) * k;
        if (!moved && Math.hypot(dx, dy) * scale < 6) return;
        moved = true;
        var p = Object.assign({}, start), ex = !!extraOf(key);
        if (isWall(key)) {
          p.ox = clamp(start.ox - dx / W * 130, 0, 100); p.oy = clamp(start.oy - dy / H * 130, 0, 100);
        } else {
          /* catch the middle of the screen */
          var sx = r0.left + r0.width / 2 + dx - W / 2, sy = r0.top + r0.height / 2 + dy - H / 2, snap = 7 / scale;
          var onX = Math.abs(sx) < snap, onY = Math.abs(sy) < snap;
          if (onX) dx -= sx; if (onY) dy -= sy;
          guides(onX, onY);
          /* nothing can be thrown off the screen and lost: its middle stays in sight */
          var cx0 = r0.left + r0.width / 2, cy0 = r0.top + r0.height / 2;
          dx = clamp(cx0 + dx, 0, W) - cx0; dy = clamp(cy0 + dy, 0, H) - cy0;
          p.x = (start.x != null ? start.x : ex ? 50 : 0) + dx / W * 100;
          p.y = (start.y != null ? start.y : ex ? 50 : 0) + dy / H * 100;
        }
        data.pos[m][key] = p;
        win.Site.sync(Object.assign({}, data, { assets: assetsMap }), prod); placeBox();
      },
      end: function () {
        guides(false, false);
        if (moved) change('Передвинуто: ' + nameOf(key), function () {});
        else if (!had) delete data.pos[m][key];
        return moved;
      }
    };
  }
  function sizer(key) {
    commit();
    var m = mode, x = extraOf(key), start = clone(data.pos[m][key] || (x ? {} : { s: 1 }));
    return {
      to: function (k) {
        var p = Object.assign({}, start);
        if (x) { p.w = clamp((start.w || 50) * k, 4, 220); if (x.type !== 'photo') p.fs = clamp((start.fs || 5) * k, 0.6, 40); }
        else p.s = clamp((start.s || 1) * k, 0.2, 5);
        data.pos[m][key] = p;
        win.Site.sync(Object.assign({}, data, { assets: assetsMap }), prod); placeBox();
      },
      end: function () { change('Размер: ' + nameOf(key), function () {}); render(); }
    };
  }

  function wireBox() {
    var pts = {}, drag = null, pinch = null, size = null, down = null;
    var dist = function () { var v = Object.keys(pts).map(function (i) { return pts[i]; }); return v.length < 2 ? 0 : Math.hypot(v[0].x - v[1].x, v[0].y - v[1].y); };
    box.addEventListener('pointerdown', function (e) {
      e.preventDefault(); box.setPointerCapture(e.pointerId);
      pts[e.pointerId] = { x: e.clientX, y: e.clientY };
      if (Object.keys(pts).length === 2 && movable(sel)) { if (drag) drag.end(); drag = null; pinch = { d: dist(), z: sizer(sel), used: false }; return; }
      down = { x: e.clientX, y: e.clientY, moved: false };
      if (e.target.id === 'grip') {
        var r = box.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        size = { cx: cx, cy: cy, d: Math.max(20, Math.hypot(e.clientX - cx, e.clientY - cy)), z: sizer(sel), used: false };
      } else if (movable(sel)) drag = dragger(sel, e.clientX, e.clientY, 1 / scale);
    });
    box.addEventListener('pointermove', function (e) {
      if (!pts[e.pointerId]) return;
      pts[e.pointerId] = { x: e.clientX, y: e.clientY };
      if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) down.moved = true;
      if (pinch) { var d = dist(); if (d && pinch.d) { pinch.used = true; pinch.z.to(d / pinch.d); } }
      else if (size) { size.used = true; size.z.to(Math.hypot(e.clientX - size.cx, e.clientY - size.cy) / size.d); }
      else if (drag) drag.move(e.clientX, e.clientY);
    });
    function up(e) {
      if (!pts[e.pointerId]) return;
      delete pts[e.pointerId];
      if (pinch) { if (!Object.keys(pts).length) { if (pinch.used) pinch.z.end(); pinch = null; down = null; } return; }
      var moved = down && down.moved;
      if (size) { if (size.used) size.z.end(); size = null; }
      else if (drag) { moved = drag.end() || moved; drag = null; }
      if (!moved && down && e.type === 'pointerup' && e.target.id !== 'grip') {
        /* a plain tap goes through to whatever is under the finger */
        var f = frame.getBoundingClientRect(), k = hit((e.clientX - f.left) / scale, (e.clientY - f.top) / scale);
        if (k !== sel) select(k); else if (isPhoneUI()) openView('sel');
      }
      down = null;
    }
    box.addEventListener('pointerup', up); box.addEventListener('pointercancel', up);
  }
  function wireFrame() {
    var drag = null;
    doc.addEventListener('pointerdown', function (e) {
      if (preview || e.button > 0) return;
      e.preventDefault();
      if (e.pointerType === 'mouse') try { e.target.setPointerCapture(e.pointerId); } catch (x) { }
      var k = hit(e.clientX, e.clientY);
      select(k);
      if (e.pointerType === 'mouse' && movable(k) && !isWall(k)) { drag = dragger(k, e.clientX, e.clientY, 1); }
    }, true);
    doc.addEventListener('pointermove', function (e) { if (drag) drag.move(e.clientX, e.clientY); });
    doc.addEventListener('pointerup', function () { if (drag) { drag.end(); drag = null; render(); } });
    doc.addEventListener('click', function (e) { if (!preview && e.target.closest('.arrow')) { prod = win.Site.shown(); render(); placeBox(); } });
    doc.addEventListener('keydown', keys);
  }

  /* ---------- photos ---------- */
  function addMine(a) { mine[a.id] = a; a.url = URL.createObjectURL(a.blob); assetsMap[a.id] = a.url; }
  function fullURL(ref) { return mine[ref] ? mine[ref].url : libBy[ref] ? 'lib/full/' + ref.slice(4) + '.webp' : ''; }
  function thumbURL(ref) { return mine[ref] ? mine[ref].url : libBy[ref] ? 'lib/thumb/' + ref.slice(4) + '.webp' : ''; }
  function keep(blob, w, h_, name, cut) {
    var a = { id: 'my:' + uid() + uid(), blob: blob, w: w, h: h_, name: name || 'Моё фото', ts: Date.now(), cut: cut ? 1 : 0 };
    return Store.putAsset({ id: a.id, blob: blob, w: w, h: h_, name: a.name, ts: a.ts, cut: a.cut }).then(function () { addMine(a); return a.id; });
  }
  function intake(file) {
    return new Promise(function (ok, fail) {
      var url = URL.createObjectURL(file), im = new Image();
      im.onload = function () {
        var k = Math.min(1, 1800 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k));
        var g = c.getContext('2d'); g.drawImage(im, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        var clear = false;
        if (file.type !== 'image/jpeg') { var d = g.getImageData(0, 0, c.width, c.height).data; for (var i = 3; i < d.length; i += 4 * 37) if (d[i] < 250) { clear = true; break; } }
        c.toBlob(function (b) { if (!b) return fail(); keep(b, c.width, c.height, file.name, clear).then(ok, fail); }, clear ? 'image/png' : 'image/jpeg', 0.86);
      };
      im.onerror = function () { URL.revokeObjectURL(url); fail(); };
      im.src = url;
    });
  }
  function chooseFile(then, many) {
    var inp = h('input', { type: 'file', accept: 'image/*', multiple: !!many, style: 'display:none' });
    inp.addEventListener('change', function () {
      var files = [].slice.call(inp.files), f = files[0]; inp.remove(); if (!f) return;
      if (many) {
        toast('Добавляю фото: ' + files.length); var refs = [], bad = 0;
        files.reduce(function (q, one) { return q.then(function () { return intake(one).then(function (r) { refs.push(r); }, function () { bad++; }); }); }, Promise.resolve())
          .then(function () { toast(bad ? 'Не открылось фото: ' + bad + '. Подойдут JPG или PNG.' : 'Фото сохранены в «Мои фото»'); if (refs.length) then(refs); });
        return;
      }
      toast('Добавляю фото…');
      intake(f).then(function (ref) { toast('Фото сохранено в «Мои фото»'); then(ref); }, function () { toast('Это фото не открылось. Попробуйте другое: JPG или PNG.'); });
    });
    document.body.append(inp); inp.click();
  }
  function cutOut(ref, then) {
    window.Cut(fullURL(ref), function (blob, w, h_) {
      if (!blob) return;
      keep(blob, w, h_, 'Вырезанное фото', true).then(then, function () { toast('Не получилось сохранить фото: мало памяти'); });
    });
  }
  function picker(cat, then) {
    var grid = h('div', { 'class': 'grid' }), bar = h('div', { 'class': 'chips scroll' });
    var close = modal('Выберите фото', h('div', {}, bar, grid), 'wide');
    function show(c) {
      [].forEach.call(bar.children, function (b) { b.classList.toggle('on', b.dataset.c === c); });
      grid.textContent = ''; grid.scrollTop = 0;
      var list = c === 'mine' ? Object.keys(mine).map(function (k) { return mine[k]; }).sort(function (a, b) { return b.ts - a.ts; }) : LIB.filter(function (i) { return i.cat === c; });
      if (c === 'mine') grid.append(btn('Загрузить с телефона или компьютера', function () { chooseFile(function (r) { close(); then(r); }); }, 'tile add', 'plus'));
      list.forEach(function (i) {
        grid.append(h('button', { type: 'button', 'class': 'tile' + (i.cut ? ' cutbg' : ''), title: i.title || i.name || '', onclick: function () { close(); then(i.id); } },
          h('img', { src: thumbURL(i.id), loading: 'lazy', alt: i.title || i.name || 'Фото' })));
      });
    }
    CATS.forEach(function (c) { bar.append(btn(c[1], function () { show(c[0]); }, 'chip', null, { 'data-c': c[0] })); });
    show(cat);
  }

  /* ---------- small controls ---------- */
  function group(title) { var g = h('section', { 'class': 'group' }, title ? h('h3', { text: title }) : null); for (var i = 1; i < arguments.length; i++) [].concat(arguments[i]).forEach(function (c) { if (c) g.append(c); }); return g; }
  function field(label, control) { return h('label', { 'class': 'field' }, h('span', { text: label }), control); }
  function input(label, value, fn, multi) {
    var c = multi ? h('textarea', { rows: 3 }) : h('input', { type: 'text' });
    c.value = value == null ? '' : value;
    c.addEventListener('input', function () { fn(c.value); });
    return field(label, c);
  }
  function range(label, min, max, step, value, fn) {
    var c = h('input', { type: 'range', min: min, max: max, step: step });
    c.value = value;
    c.addEventListener('input', function () { fn(+c.value); });
    return field(label, c);
  }
  function swatches(current, fn, reset) {
    var row = h('div', { 'class': 'swatches' });
    COLORS.forEach(function (c) { row.append(h('button', { type: 'button', 'class': 'sw' + (current === c ? ' on' : ''), style: 'background:' + c, 'aria-label': 'Цвет ' + c, onclick: function () { fn(c); render(); } })); });
    var any = h('input', { type: 'color', 'aria-label': 'Любой другой цвет' });
    any.value = /^#[0-9a-f]{6}$/i.test(current || '') ? current : '#888888';
    any.addEventListener('input', function () { fn(any.value); });
    row.append(h('label', { 'class': 'sw any' }, any));
    if (reset) row.append(btn('Как было', function () { reset(); render(); }, 'chip'));
    return row;
  }
  function chips(list, current, fn, font) {
    var row = h('div', { 'class': 'chips' });
    list.forEach(function (o) { row.append(btn(o[1], function () { fn(o[0]); render(); }, 'chip' + (current === o[0] ? ' on' : ''), null, font ? { style: 'font-family:' + win.Site.FONTS[o[0]] } : {})); });
    return row;
  }
  function toggle(label, on, fn) { return btn(label, function () { fn(!on); render(); }, 'chip' + (on ? ' on' : ''), null, { 'aria-pressed': on ? 'true' : 'false' }); }

  function setSt(key, prop, val, label, ck) {
    change(label || 'Оформление: ' + nameOf(key), function () {
      var s = Object.assign({}, data.st[key]);
      if (val == null || val === false) delete s[prop]; else s[prop] = val;
      if (Object.keys(s).length) data.st[key] = s; else delete data.st[key];
    }, ck);
  }
  function setPos(key, patch, label, ck) { change(label, function () { data.pos[mode][key] = Object.assign({}, data.pos[mode][key], patch); }, ck); }

  /* one place that says where people write to her: every "write" button follows it */
  var CONTACTS = [['ig', 'Instagram Direct', 'Имя в Instagram, например viktoriyaminosyan_'], ['wa', 'WhatsApp', 'Номер, например +7 999 000-00-00'], ['tg', 'Telegram', 'Имя в Telegram, например viktoria'], ['tel', 'Звонок', 'Номер, например +7 999 000-00-00']];
  function contactParts(c) {
    var m = /^https:\/\/ig\.me\/m\/(.+)$/.exec(c); if (m) return ['ig', m[1]];
    m = /^https:\/\/wa\.me\/(\d+)/.exec(c); if (m) return ['wa', '+' + m[1]];
    m = /^https:\/\/t\.me\/(.+)$/.exec(c); if (m) return ['tg', m[1]];
    m = /^tel:(.+)$/.exec(c); return m ? ['tel', m[1]] : ['ig', ''];
  }
  function contactLink(kind, v) {
    v = v.trim();
    if (kind === 'wa' || kind === 'tel') {
      var n = v.replace(/\D/g, ''); if (n.length === 10) n = '7' + n; if (n.length === 11 && n[0] === '8') n = '7' + n.slice(1);
      return n.length < 11 || n.length > 15 ? '' : kind === 'wa' ? 'https://wa.me/' + n : 'tel:+' + n;
    }
    v = v.replace(/^https?:\/\/[^\/]+\/(m\/)?/i, '').replace(/^@/, '').replace(/[\/?#].*$/, '');
    return !/^[\w.]{3,40}$/.test(v) ? '' : (kind === 'ig' ? 'https://ig.me/m/' : 'https://t.me/') + v;
  }
  function contactWindow() {
    var now = contactParts(data.contact), kind = now[0], close;
    var s = h('select', {}), inp = h('input', { type: 'text', autocapitalize: 'off', autocorrect: 'off' }), err = h('p', { 'class': 'warn', role: 'alert', hidden: true });
    CONTACTS.forEach(function (c) { s.append(h('option', { value: c[0], text: c[1] })); });
    s.value = kind; inp.value = now[1];
    var tip = function () { inp.placeholder = CONTACTS.filter(function (c) { return c[0] === s.value; })[0][2]; }; tip();
    s.addEventListener('change', function () { inp.value = s.value === now[0] ? now[1] : ''; err.hidden = true; tip(); inp.focus(); });
    var save = function () {
      var link = contactLink(s.value, inp.value);
      if (!link) { err.textContent = 'Проверьте: ' + inp.placeholder; err.hidden = false; return; }
      close();
      change('Куда пишут: ' + CONTACTS.filter(function (c) { return c[0] === s.value; })[0][1], function () {
        var old = data.contact; data.contact = link;
        data.pages.forEach(function (p) { ['b1', 'b2'].forEach(function (k) { if (p[k] && p[k].href === old) p[k].href = link; }); });
        data.extras.forEach(function (x) { if (x.href === old) x.href = link; });
      });
      render(); toast('Готово. Все кнопки «Написать» ведут сюда.');
    };
    close = modal('Куда вам пишут', h('div', { 'class': 'col' },
      h('p', { text: 'Сюда ведут все кнопки «Написать» на сайте.' }), field('Где удобнее отвечать', s), field('Ваш контакт', inp), err,
      h('p', { 'class': 'hint', text: 'В WhatsApp и Telegram название вещи подставится в сообщение само.' }),
      h('div', { 'class': 'btns' }, btn('Сохранить', save, 'primary'))));
  }

  function linkField(href, fn) {
    var presets = [['', 'Своя ссылка (впишите ниже)']].concat(data.pages.map(function (p) { return ['#' + p.id, 'Страница «' + p.title + '»']; }), [
      [data.contact, 'Написать вам (' + CONTACTS.filter(function (c) { return c[0] === contactParts(data.contact)[0]; })[0][1] + ')'], ['https://www.instagram.com/viktoriyaminosyan_/', 'Instagram Виктории'],
      ['https://www.instagram.com/intellect__brand/', 'Instagram бренда'], ['https://www.wildberries.ru/brands/311513307-intellect-brand', 'Бренд на Wildberries']]);
    var s = h('select', {}), inp = h('input', { type: 'url', placeholder: 'https://', inputmode: 'url', autocapitalize: 'off' });
    presets.forEach(function (p) { s.append(h('option', { value: p[0], text: p[1] })); });
    s.value = presets.some(function (p) { return p[0] === href; }) ? href : ''; inp.value = href || '';
    s.addEventListener('change', function () { if (s.value) { inp.value = s.value; fn(s.value); } else inp.focus(); });
    inp.addEventListener('input', function () { fn(inp.value.trim()); s.value = presets.some(function (p) { return p[0] === inp.value; }) ? inp.value : ''; });
    return [field('Куда ведёт', s), field('Адрес', inp), h('p', { 'class': 'hint', text: 'Ссылка начинается с https://. WhatsApp: https://wa.me/79990000000, Telegram: https://t.me/имя, звонок: tel:+79990000000' })];
  }
  function photoField(ref, cat, fn) {
    var it = mine[ref] || libBy[ref];
    return h('div', { 'class': 'photo' },
      h('div', { 'class': 'thumb cutbg' }, ref ? h('img', { src: thumbURL(ref), alt: '' }) : h('span', { text: 'без фото' })),
      h('div', { 'class': 'col' },
        btn('Заменить из библиотеки', function () { picker(cat, fn); }, 'wide', 'photo'),
        btn('Загрузить своё', function () { chooseFile(fn); }, 'wide', 'plus'),
        ref && !(it && it.cut) ? btn('Убрать ровный фон', function () { cutOut(ref, fn); }, 'wide', 'cut') : (ref ? btn('Подправить вырез', function () { cutOut(ref, fn); }, 'wide', 'cut') : null)));
  }

  /* ---------- panels ---------- */
  function textStyle(key) {
    var s = data.st[key] || {};
    return group('Шрифт и цвет',
      chips(FONT_NAMES, s.font, function (v) { setSt(key, 'font', s.font === v ? null : v); }, true),
      swatches(s.color, function (c) { setSt(key, 'color', c, 'Цвет: ' + nameOf(key), 'col' + key); }, s.color ? function () { setSt(key, 'color', null); } : null),
      h('div', { 'class': 'chips' },
        toggle('Жирный', !!s.bold, function (v) { setSt(key, 'bold', v ? true : null); }),
        toggle('Курсив', !!s.italic, function (v) { setSt(key, 'italic', v); }),
        toggle('ЗАГЛАВНЫЕ', !!s.upper, function (v) { setSt(key, 'upper', v); }),
        ['left', 'center', 'right'].map(function (a, i) { return btn('', function () { setSt(key, 'align', s.align === a ? null : a); render(); }, 'chip' + (s.align === a ? ' on' : ''), ['alL', 'alC', 'alR'][i], { 'aria-label': ['По левому краю', 'По центру', 'По правому краю'][i] }); })));
  }
  function place(key) {
    var x = extraOf(key), p = data.pos[mode][key] || {}, nodes = [];
    nodes.push(h('p', { 'class': 'hint', text: 'Место и размер запоминаются отдельно для телефона и компьютера. Сейчас: ' + (mode === 'phone' ? 'телефон' : 'компьютер') + '.' }));
    if (x) {
      nodes.push(range('Ширина', 4, 180, 1, p.w || 50, function (v) { setPos(key, { w: v }, 'Размер: ' + nameOf(key), 'w' + key); }));
      if (x.type !== 'photo') nodes.push(range(mode === 'phone' ? 'Размер букв' : 'Размер букв', 0.6, mode === 'phone' ? 30 : 12, 0.1, p.fs || 5, function (v) { setPos(key, { fs: v }, 'Размер букв: ' + nameOf(key), 'fs' + key); }));
      nodes.push(range('Поворот', -180, 180, 1, p.r || 0, function (v) { setPos(key, { r: v }, 'Поворот: ' + nameOf(key), 'r' + key); }));
    } else {
      nodes.push(range('Размер', 0.3, 3, 0.01, p.s || 1, function (v) { setPos(key, { s: v }, 'Размер: ' + nameOf(key), 's' + key); }));
    }
    var nudge = function (dx, dy) { var q = data.pos[mode][key] || {}; setPos(key, { x: (q.x != null ? q.x : x ? 50 : 0) + dx, y: (q.y != null ? q.y : x ? 50 : 0) + dy }, 'Передвинуто: ' + nameOf(key), 'n' + key); };
    nodes.push(h('div', { 'class': 'chips' },
      btn('', function () { nudge(-0.5, 0); }, 'chip', 'left', { 'aria-label': 'Левее' }), btn('', function () { nudge(0.5, 0); }, 'chip', 'right', { 'aria-label': 'Правее' }),
      btn('', function () { nudge(0, -0.5); }, 'chip', 'up', { 'aria-label': 'Выше' }), btn('', function () { nudge(0, 0.5); }, 'chip', 'down', { 'aria-label': 'Ниже' }),
      x ? btn('По центру', function () { setPos(key, { x: 50 }, 'По центру: ' + nameOf(key)); }, 'chip') :
        (data.pos[mode][key] ? btn('Вернуть на место', function () { change('Вернули на место: ' + nameOf(key), function () { delete data.pos[mode][key]; }); render(); }, 'chip', 'reset') : null)));
    return group('Место и размер', nodes);
  }
  function hideRow(key) {
    var s = data.st[key] || {};
    return btn(s.hide ? 'Показать на сайте' : 'Убрать с сайта', function () { setSt(key, 'hide', !s.hide, (s.hide ? 'Вернули: ' : 'Убрали: ') + nameOf(key)); render(); }, 'wide', s.hide ? 'eye' : 'off');
  }

  function productPanel(id) {
    var p = productOf(id); if (!p) return group(null, h('p', { 'class': 'hint', text: 'Вещей пока нет.' }), btn('Добавить вещь', addProduct, 'wide primary', 'plus'));
    var i = data.products.indexOf(p), set = function (k, v) { change('Вещь «' + p.name + '»: ' + ({ name: 'название', price: 'цена', link: 'ссылка', img: 'фото', h: 'размер', desc: 'описание', mark: 'метка', btn: 'надпись на кнопке', buy: 'кнопка', photos: 'ещё фото', off: v ? 'скрыта' : 'снова на сайте' })[k], function () { var o = productOf(id); if (v == null || v === '' && k !== 'name' && k !== 'price' && k !== 'link' || v === false) delete o[k]; else o[k] = v; }, /^(photos|off|buy)$/.test(k) ? null : 'p' + k + id); };
    var how = p.buy || (p.link ? 'link' : 'write'), shots = p.photos || [];
    var move = function (d) { change('Порядок вещей', function () { var P = data.products, n = clamp(i + d, 0, P.length - 1); P.splice(n, 0, P.splice(i, 1)[0]); }); render(); };
    return [group('Вещь ' + (i + 1) + ' из ' + data.products.length,
      h('div', { 'class': 'chips' }, btn('Назад', function () { select('p:' + data.products[(i - 1 + data.products.length) % data.products.length].id); }, 'chip', 'left'), btn('Дальше', function () { select('p:' + data.products[(i + 1) % data.products.length].id); }, 'chip', 'right')),
      photoField(p.img, 'cut', function (ref) { set('img', ref); render(); }),
      input('Название', p.name, function (v) { set('name', v); }),
      input('Цена (можно оставить пустой)', p.price, function (v) { set('price', v); }),
      toggle('Скрыта с сайта', !!p.off, function (v) { set('off', v); toast(v ? 'Вещь скрыта. Она осталась здесь, вернуть можно в любой момент.' : 'Вещь снова на сайте'); })),
    group('Как купить',
      chips([['link', 'По ссылке'], ['write', 'Написать мне'], ['none', 'Без кнопки']], how, function (v) { set('buy', v); }),
      how === 'link' ? input('Ссылка: Wildberries, Ozon, любой магазин', p.link, function (v) { set('link', v.trim()); }) : null,
      how === 'link' && !p.link ? h('p', { 'class': 'hint', text: 'Пока ссылки нет, кнопка не показывается.' }) : null,
      how !== 'none' ? input('Надпись на кнопке (пусто — как у всех)', p.btn, function (v) { set('btn', v); }) : null,
      how === 'write' ? btn('Куда мне пишут', contactWindow, 'wide', 'edit') : null),
    group('Подробнее о вещи',
      input('Размеры, ткань, сроки', p.desc, function (v) { set('desc', v); }, true),
      h('div', { 'class': 'shots' }, shots.map(function (r, n) { return h('div', {}, h('img', { src: thumbURL(r), alt: 'Фото ' + (n + 2) }), btn('', function () { set('photos', shots.length > 1 ? shots.filter(function (x, m) { return m !== n; }) : null); render(); }, '', 'close', { 'aria-label': 'Убрать фото ' + (n + 2) })); })),
      btn('Ещё фото: загрузить свои', function () { chooseFile(function (refs) { set('photos', (productOf(id).photos || []).concat(refs)); render(); }, true); }, 'wide', 'plus'),
      btn('Ещё фото: из библиотеки', function () { picker('wb', function (r) { set('photos', (productOf(id).photos || []).concat(r)); render(); }); }, 'wide', 'photo'),
      h('p', { 'class': 'hint', text: 'На сайте появится «Подробнее» с этими фото и текстом. Проверить: кнопка «Посмотреть» вверху.' }),
      h('div', { 'class': 'chips' }, ['Новинка', 'Скоро', 'Под заказ', 'Нет в наличии'].map(function (m) { return toggle(m, p.mark === m, function (v) { set('mark', v ? m : null); }); })),
      input('Своя метка', p.mark, function (v) { set('mark', v); })),
    group('Место в ряду',
      range('Рост фигуры в ряду (компьютер)', 60, 120, 1, p.h || 100, function (v) { set('h', v); }),
      h('div', { 'class': 'chips' }, btn('Левее', function () { move(-1); }, 'chip', 'left'), btn('Правее', function () { move(1); }, 'chip', 'right'),
        toggle('Открывается первой', data.current === p.id, function () { change('Первая вещь: ' + p.name, function () { data.current = p.id; }); })),
      btn('Сделать копию (другой цвет)', function () { var c = clone(p); c.id = 'p' + uid(); change('Копия вещи «' + p.name + '»', function () { data.products.splice(i + 1, 0, c); }); select('p:' + c.id); toast('Копия добавлена рядом'); }, 'wide', 'copy'),
      btn('Добавить ещё вещь', addProduct, 'wide', 'plus'),
      btn('Удалить эту вещь', function () { change('Удалена вещь «' + p.name + '»', function () { data.products.splice(i, 1); var n = data.products[Math.min(i, data.products.length - 1)]; prod = n ? n.id : null; if (data.current === id) data.current = prod; }); sel = prod ? 'p:' + prod : null; render(); placeBox(); toast('Вещь удалена. Вернуть: кнопка «Отменить».'); }, 'wide danger', 'trash')), marketGroup()];
  }
  /* Wildberries on the whole site: one press off, one press back */
  function onWB() {
    var W = win.Site.isWB;
    return data.products.some(function (p) { return W(p.link) && (!p.buy || p.buy === 'link'); }) || data.extras.some(function (x) { return x.type === 'btn' && W(x.href); }) ||
      data.pages.some(function (p) { return W((p.b1 || {}).href) || W((p.b2 || {}).href); });
  }
  function marketGroup() {
    var W = win.Site.isWB, on = onWB(), some = data.products.some(function (p) { return W(p.link); });
    if (!on && !some) return null;
    return group('Wildberries на всём сайте',
      h('p', { 'class': 'hint', text: on ? 'Можно убрать все кнопки Wildberries сразу. Вместо покупки будет «Написать». Ссылки сохранятся.' : 'Кнопок Wildberries на сайте нет. Ссылки у вещей сохранены.' }),
      btn(on ? 'Убрать Wildberries полностью' : 'Вернуть Wildberries', function () {
        change(on ? 'Убрали Wildberries со всего сайта' : 'Вернули Wildberries', function () {
          if (on) {
            data.products.forEach(function (p) { if (W(p.link) && (!p.buy || p.buy === 'link')) { p.buy = 'write'; p.wb = 1; if (/wildberries/i.test(p.btn || '')) delete p.btn; } });
            data.pages.forEach(function (p) {
              ['b1', 'b2'].forEach(function (k) { if (p[k] && W(p[k].href)) { p['was_' + k] = p[k]; p[k] = p.kind === 'stylist' ? { label: 'Смотреть вещи', href: '#things' } : { label: 'Личный стилист', href: pageObj('stylist') ? '#stylist' : data.contact }; } });
              p.note = String(p.note || '').replace('карточек Wildberries', 'карточек товаров бренда');
            });
            data.extras.forEach(function (x) { if (x.type === 'btn' && W(x.href)) { x.was = { label: x.label, href: x.href }; x.href = data.contact; if (/wildberries/i.test(x.label)) x.label = 'Написать Виктории'; } });
          } else {
            data.products.forEach(function (p) { if (W(p.link) && (p.wb || p.buy === 'write')) { delete p.buy; delete p.wb; } });
            data.pages.forEach(function (p) { ['b1', 'b2'].forEach(function (k) { if (p['was_' + k]) { p[k] = p['was_' + k]; delete p['was_' + k]; } }); p.note = String(p.note || '').replace('карточек товаров бренда', 'карточек Wildberries'); });
            data.extras.forEach(function (x) { if (x.was) { x.label = x.was.label; x.href = x.was.href; delete x.was; } });
          }
        });
        render(); toast(on ? 'Wildberries убран. Вернуть можно этой же кнопкой.' : 'Кнопки Wildberries снова на сайте');
      }, 'wide', on ? 'off' : 'eye'));
  }

  function selectionPanel(key) {
    var x = extraOf(key), nodes = [], pid = key.split('.')[0], kind = key.split('.')[1], pg = pageObj(pid);
    if (key.indexOf('p:') === 0) return [productPanel(key.slice(2)), group(null, btn('Подвинуть весь ряд', function () { select(page + '.line'); }, 'wide', 'layers'))];
    if (isWall(key)) return wallPanel(pid);
    if (x) {
      if (x.type === 'text') nodes.push(group(null, input('Текст', x.text, function (v) { change('Текст: ' + v.slice(0, 24), function () { extraOf(key).text = v; }, 't' + key); }, true)));
      if (x.type === 'photo') nodes.push(group(null, photoField(x.img, 'ig', function (ref) { change('Заменено фото', function () { extraOf(key).img = ref; }); render(); })));
      if (x.type === 'btn') nodes.push(group(null, input('Надпись на кнопке', x.label, function (v) { change('Кнопка: ' + v, function () { extraOf(key).label = v; }, 't' + key); }), linkField(x.href, function (v) { change('Ссылка кнопки', function () { extraOf(key).href = v; }, 'h' + key); }),
        chips([['', 'Тёмная'], ['light', 'Светлая'], ['line', 'С обводкой']], x.look || '', function (v) { change('Вид кнопки', function () { extraOf(key).look = v; }); })));
      if (x.type !== 'photo') nodes.push(textStyle(key));
      else nodes.push(group('Прозрачность', range('Насколько видно', 0.1, 1, 0.05, (data.st[key] || {}).opacity != null ? data.st[key].opacity : 1, function (v) { setSt(key, 'opacity', v < 1 ? v : null, 'Прозрачность фото', 'o' + key); })));
      nodes.push(place(key));
      nodes.push(group(null, h('div', { 'class': 'chips' },
        toggle('Позади остального', !!x.behind, function (v) { change('Слой: ' + nameOf(key), function () { extraOf(key).behind = v; }); }),
        btn('Поверх других', function () { change('Слой: выше', function () { var a = data.extras, i = a.indexOf(extraOf(key)); a.push(a.splice(i, 1)[0]); }); }, 'chip', 'up')),
        btn('Сделать копию', function () { duplicate(key); }, 'wide', 'copy'),
        btn('Удалить', function () { removeExtra(key); }, 'wide danger', 'trash')));
      return nodes;
    }
    if (kind === 'big') return [productPanel(win.Site.shown()), place(key)];
    if (kind === 'line') return [group(null, h('p', { 'class': 'hint', text: 'Это весь ряд вещей на компьютере. Чтобы изменить одну вещь, нажмите на неё.' })), place(key), group(null, hideRow(key))];
    if (kind === 'her') return [group(null, photoField(pg.her, 'cut', function (ref) { change('Фото на главной заменено', function () { pageObj(pid).her = ref; }); render(); if (mine[ref] && !mine[ref].cut || libBy[ref] && !libBy[ref].cut) toast('Фото с фоном. Нажмите «Убрать ровный фон», чтобы вырезать фигуру.'); })), place(key), group(null, hideRow(key))];
    if (kind === 'b1' || kind === 'b2') {
      var b = pg[kind] || {};
      var deal = pg.kind === 'things' && kind === 'b2', put = function (k, v) { change('Кнопка: ' + v, function () { var o = {}; o[k] = v; pageObj(pid)[kind] = Object.assign({}, pageObj(pid)[kind], o); }, k + key); };
      nodes.push(group(null, input(deal ? 'Надпись, когда у вещи есть ссылка' : 'Надпись на кнопке', b.label, function (v) { put('label', v); }),
        deal ? [input('Надпись, когда вещь покупают через вас', b.write || 'Написать Виктории', function (v) { put('write', v); }),
          btn('Кнопка у этой вещи', function () { select('p:' + win.Site.shown()); if (isPhoneUI()) openView('sel'); }, 'wide', 'bag'), btn('Куда мне пишут', contactWindow, 'wide', 'edit')] :
          linkField(b.href, function (v) { change('Ссылка кнопки', function () { pageObj(pid)[kind] = Object.assign({}, pageObj(pid)[kind], { href: v }); }, 'h' + key); })));
      if (deal) nodes.push(marketGroup());
      nodes.push(group('Цвет кнопки', swatches((data.st[key] || {}).bg, function (c) { setSt(key, 'bg', c, 'Цвет кнопки', 'bg' + key); }, function () { setSt(key, 'bg', null); })), textStyle(key), group(null, hideRow(key)));
      return nodes;
    }
    if (kind === 'note') return [group(null, input('Текст', pg.note, function (v) { change('Приписка', function () { pageObj(pid).note = v; }, 'note' + pid); }, true)), textStyle(key), group(null, hideRow(key))];
    if (key === 'header.brand') return [group(null, input('Имя на главной', data.owner, function (v) { change('Имя вверху', function () { data.owner = v; }, 'own'); }), input('Название на других страницах', data.brand, function (v) { change('Название бренда', function () { data.brand = v; }, 'brand'); })), textStyle(key), place(key), group(null, hideRow(key))];
    if (key === 'header.nav') return [group(null, h('p', { 'class': 'hint', text: 'Названия в меню меняются в настройках каждой страницы.' })), textStyle(key), place(key)];
    if (kind === 'tag') { var p = productOf(win.Site.shown()); return [p ? productPanel(p.id) : null, textStyle(key), place(key), group(null, hideRow(key))]; }
    if (kind === 'prev' || kind === 'next') return [group('Цвет', swatches((data.st[key] || {}).color, function (c) { setSt(key, 'color', c, 'Цвет стрелки', 'col' + key); }, function () { setSt(key, 'color', null); })), place(key), group(null, hideRow(key))];
    var tk = key;
    return [group(null, input('Текст', data.t[tk], function (v) { change('Текст: ' + nameOf(key), function () { data.t[tk] = v; }, 't' + key); }, true)), textStyle(key), place(key), group(null, hideRow(key))];
  }
  function wallPanel(pid) {
    var pg = pageObj(pid), key = pid + '.wall', p = data.pos[mode][key] || {}, s = data.st[key] || {};
    var pan = function (k, v) { setPos(key, k === 'ox' ? { ox: v, oy: (data.pos[mode][key] || {}).oy != null ? data.pos[mode][key].oy : 50 } : k === 'oy' ? { oy: v, ox: (data.pos[mode][key] || {}).ox != null ? data.pos[mode][key].ox : 50 } : { s: v }, 'Кадр фона', k + key); };
    return [group('Фон страницы',
      photoField(pg.wall, 'bg', function (ref) { change('Заменён фон: ' + pg.title, function () { pageObj(pid).wall = ref; delete data.pos.phone[key]; delete data.pos.wide[key]; }); render(); }),
      pg.wall ? btn('Без фото, один цвет', function () { change('Фон без фото', function () { pageObj(pid).wall = ''; pageObj(pid).color = pageObj(pid).color || '#9d9e9d'; }); render(); }, 'wide') : null,
      swatches(pg.color, function (c) { change('Цвет фона', function () { pageObj(pid).color = c; pageObj(pid).wall = ''; }, 'bgc' + pid); })),
    pg.wall ? group('Кадр и свет',
      range('Приблизить', 1, 3, 0.01, p.s || 1, function (v) { pan('s', v); }),
      range('Сдвинуть по ширине', 0, 100, 1, p.ox != null ? p.ox : 50, function (v) { pan('ox', v); }),
      range('Сдвинуть по высоте', 0, 100, 1, p.oy != null ? p.oy : 50, function (v) { pan('oy', v); }),
      range('Темнее — светлее', 0.3, 1.4, 0.01, s.dim != null ? s.dim : 1, function (v) { setSt(key, 'dim', v, 'Свет фона', 'dim' + key); }),
      data.pos[mode][key] ? btn('Вернуть кадр', function () { change('Кадр фона возвращён', function () { delete data.pos[mode][key]; }); render(); }, 'wide', 'reset') : null) : null];
  }
  function pagePanel() {
    var pg = pageObj(page);
    return [group('Страница «' + pg.title + '»',
      input('Название в меню', pg.title, function (v) { change('Название страницы: ' + v, function () { pageObj(page).title = v; }, 'ttl' + page); }),
      h('div', { 'class': 'chips' },
        toggle('Белые надписи сверху', !!pg.dark, function (v) { change('Цвет надписей сверху', function () { pageObj(page).dark = v; }); }),
        pg.kind !== 'home' ? toggle('Видна в меню', !pg.noNav, function (v) { change(v ? 'Страница в меню' : 'Страница убрана из меню', function () { pageObj(page).noNav = !v; }); }) : null),
      pg.kind !== 'home' && data.pages.length > 2 ? h('div', { 'class': 'chips' }, btn('Левее в меню', function () { movePage(-1); }, 'chip', 'left'), btn('Правее в меню', function () { movePage(1); }, 'chip', 'right')) : null,
      btn('Фон этой страницы', function () { select(page + '.wall'); if (isPhoneUI()) openView('sel'); }, 'wide', 'photo'),
      pg.kind === 'free' ? btn('Удалить страницу', removePage, 'wide danger', 'trash') : null), group('Связь', btn('Куда мне пишут', contactWindow, 'wide', 'edit')), marketGroup(), themePanel()];
  }
  function themePanel() {
    var t = data.theme, set = function (k, v, label) { change(label, function () { data.theme[k] = v; }, 'th' + k); };
    return [group('Цвет текста и кнопок', swatches(t.ink, function (c) { set('ink', c, 'Цвет сайта'); })),
      group('Светлый цвет', swatches(t.paper, function (c) { set('paper', c, 'Светлый цвет сайта'); })),
      group('Шрифт заголовков', chips(FONT_NAMES, t.display, function (v) { set('display', v, 'Шрифт заголовков'); }, true)),
      group('Шрифт остального текста', chips(FONT_NAMES, t.body, function (v) { set('body', v, 'Шрифт текста'); }, true))];
  }
  function addPanel() {
    var pg = pageObj(page);
    return group('Добавить на страницу', h('div', { 'class': 'adds' },
      btn('Текст', function () { addExtra('text', { text: 'Новый текст' }); }, 'add', 'text'),
      btn('Фото', function () { picker('ig', function (ref) { addExtra('photo', { img: ref }); }); }, 'add', 'photo'),
      btn('Кнопку', function () { addExtra('btn', { label: 'Написать Виктории', href: data.contact }); }, 'add', 'btn'),
      pg.kind === 'things' ? btn('Вещь', addProduct, 'add', 'bag') : null,
      btn('Страницу', addPage, 'add', 'page')));
  }
  function layerKeys() {
    var pg = pageObj(page), p = page + '.', list = [p + 'wall'];
    if (pg.kind === 'home') list.push(p + 'title', p + 'her', p + 'cover', p + 'who');
    if (pg.kind === 'things') { list = list.concat(mode === 'phone' ? [p + 'big', p + 'prev', p + 'next'] : [p + 'line']); list.push(p + 'tag'); }
    if (pg.kind === 'stylist') list.push(p + 'title', p + 'text');
    data.extras.forEach(function (x) { if (x.page === page) list.push('x.' + x.id); });
    return list.concat([p + 'b1', p + 'b2', p + 'note', 'header.brand', 'header.nav']);
  }
  function layerList() {
    return [pageObj(page).kind === 'things' ? productList() : null, group('Всё на странице', h('ul', { 'class': 'layers' }, layerKeys().map(function (k) {
      var off = (data.st[k] || {}).hide;
      return h('li', { 'class': (sel === k ? 'on' : '') + (off ? ' off' : '') },
        btn(nameOf(k), function () { select(k); if (isPhoneUI()) openView('sel'); }, 'name'),
        isWall(k) || extraOf(k) ? null : btn('', function () { setSt(k, 'hide', !off, (off ? 'Вернули: ' : 'Убрали: ') + nameOf(k)); render(); }, 'eye', off ? 'off' : 'eye', { 'aria-label': (off ? 'Показать: ' : 'Убрать: ') + nameOf(k) }));
    })))];
  }
  function productList() {
    return group('Вещи: ' + data.products.length, h('ul', { 'class': 'layers' }, data.products.map(function (p) {
      return h('li', { 'class': (sel === 'p:' + p.id ? 'on' : '') + (p.off ? ' off' : '') },
        btn(p.name || 'Без названия', function () { select('p:' + p.id); if (isPhoneUI()) openView('sel'); }, 'name'),
        btn('', function () { change('Вещь «' + p.name + '»: ' + (p.off ? 'снова на сайте' : 'скрыта'), function () { var o = productOf(p.id); if (o.off) delete o.off; else o.off = true; }); render(); }, 'eye', p.off ? 'off' : 'eye', { 'aria-label': (p.off ? 'Показать: ' : 'Скрыть: ') + p.name }));
    })));
  }
  function layers() { var l = $('#left'); if (l.contains(document.activeElement) && document.activeElement.tagName !== 'BUTTON') return; l.textContent = ''; fill(l, [addPanel(), layerList()]); }

  function fill(node, list) { [].concat(list).forEach(function (c) { if (Array.isArray(c)) fill(node, c); else if (c) node.append(c); }); }
  var lastPanel = '';
  function render() {
    if (!data) return;
    var phone = isPhoneUI(), body = $('#panel-body'), show = phone ? view : (sel ? 'sel' : 'page');
    var sig = show + '|' + sel + '|' + page, keepAt = sig === lastPanel ? body.scrollTop : 0; lastPanel = sig;
    body.textContent = '';
    var title = show === 'add' ? 'Добавить' : show === 'layers' ? 'Всё на странице' : show === 'colors' ? 'Цвета и шрифты' : show === 'page' ? 'Страница' : nameOf(sel);
    $('#panel-title').textContent = title;
    if (show === 'sel' && sel) fill(body, selectionPanel(sel));
    else if (show === 'add') fill(body, addPanel());
    else if (show === 'layers') fill(body, layerList());
    else if (show === 'colors') fill(body, themePanel());
    else if (show === 'page') fill(body, pagePanel());
    body.scrollTop = keepAt;
    $('#panel').classList.toggle('open', !phone || !!view);
    document.body.classList.toggle('sheeted', phone && !!view);
    $('#panel-close').hidden = !phone && !sel;
    dock(); layers();
  }
  function openView(v) { view = v; render(); layout(); }
  function dock() {
    var d = $('#dock'); d.textContent = '';
    if (!sel) {
      [['add', 'Добавить', 'plus'], ['layers', 'Всё', 'layers'], ['page', 'Страница', 'page'], ['colors', 'Цвета', 'palette']].forEach(function (i) {
        d.append(btn(i[1], function () { openView(view === i[0] ? null : i[0]); }, view === i[0] ? 'on' : '', i[2]));
      });
      return;
    }
    d.append(btn('Изменить', function () { openView('sel'); }, 'primary', 'edit'));
    if (movable(sel) && !isWall(sel)) {
      var grow = function (k) { var z = sizer(sel); z.to(k); z.end(); };
      d.append(btn('Меньше', function () { grow(1 / 1.08); }, '', 'minus'), btn('Больше', function () { grow(1.08); }, '', 'plus'));
    }
    if (extraOf(sel)) d.append(btn('Удалить', function () { removeExtra(sel); }, '', 'trash'));
    else if (!isWall(sel) && sel.indexOf('p:') !== 0) d.append(btn((data.st[sel] || {}).hide ? 'Вернуть' : 'Убрать', function () { var off = (data.st[sel] || {}).hide; setSt(sel, 'hide', !off, (off ? 'Вернули: ' : 'Убрали: ') + nameOf(sel)); render(); }, '', 'off'));
    d.append(btn('Готово', function () { select(null); }, '', 'check'));
  }
  function tabs() {
    var t = $('#pages'); t.textContent = '';
    data.pages.forEach(function (p) { t.append(btn(p.title || 'Без названия', function () { goPage(p.id); }, p.id === page ? 'on' : '')); });
    t.append(btn('', addPage, 'plus', 'plus', { 'aria-label': 'Новая страница' }));
  }
  function goPage(id) { commit(); page = id; sel = null; view = null; saveUI(); apply(); render(); requestAnimationFrame(layout); }
  function setMode(m) { mode = m; saveUI(); [].forEach.call(document.querySelectorAll('[data-mode]'), function (b) { b.classList.toggle('on', b.dataset.mode === m); }); layout(); if (data) requestAnimationFrame(function () { apply(); render(); }); }
  function saveUI() { try { localStorage.setItem(UI, JSON.stringify({ mode: mode, page: page })); } catch (e) { } }

  /* ---------- adding and removing ---------- */
  function addExtra(type, more) {
    var id = uid(), key = 'x.' + id;
    change('Добавлено: ' + ({ text: 'текст', photo: 'фото', btn: 'кнопка' })[type], function () {
      data.extras.push(Object.assign({ id: id, page: page, type: type }, more));
      var n = data.extras.filter(function (x) { return x.page === page; }).length - 1, y = 30 + (n % 6) * 7;
      var deco = libBy[more.img] && libBy[more.img].cat === 'deco';
      data.pos.phone[key] = { x: 50, y: y, w: deco ? 26 : type === 'photo' ? 56 : type === 'btn' ? 66 : 86, fs: type === 'btn' ? 4.200 : 8, r: 0 };
      data.pos.wide[key] = { x: 50, y: y, w: deco ? 9 : type === 'photo' ? 22 : type === 'btn' ? 20 : 44, fs: type === 'btn' ? 1.200 : 3, r: 0 };
    });
    view = null; select(key);
    if (type !== 'photo' && isPhoneUI()) openView('sel');
    toast(type === 'photo' ? 'Добавлено. Тащите пальцем или мышкой куда нужно.' : 'Добавлено. Впишите своё, потом тащите куда нужно.');
  }
  function removeExtra(key) {
    change('Удалено: ' + nameOf(key), function () { var x = extraOf(key); data.extras.splice(data.extras.indexOf(x), 1); delete data.pos.phone[key]; delete data.pos.wide[key]; delete data.st[key]; });
    view = null; select(null); toast('Удалено. Вернуть: кнопка «Отменить».');
  }
  function duplicate(key) {
    var x = clone(extraOf(key)), id = uid(), to = 'x.' + id;
    change('Копия: ' + nameOf(key), function () {
      x.id = id; data.extras.push(x);
      ['phone', 'wide'].forEach(function (m) { var p = clone(data.pos[m][key] || { x: 50, y: 50, w: 50, fs: 5 }); p.x += 4; p.y += 4; data.pos[m][to] = p; });
      if (data.st[key]) data.st[to] = clone(data.st[key]);
    });
    select(to);
  }
  function addProduct() {
    var close = modal('Какую вещь добавить?', h('div', { 'class': 'col' },
      btn('Своя вещь, её нет на Wildberries', function () { close(); newProduct(true); }, 'wide', 'plus'),
      h('p', { 'class': 'hint', text: 'Ваше фото, название и цена. Вместо покупки кнопка «Написать» или ссылка на любой магазин.' }),
      btn('Готовая вещь с Wildberries', function () { close(); newProduct(false); }, 'wide', 'bag'),
      h('p', { 'class': 'hint', text: 'Фото, цена и ссылка подставятся сами.' })));
  }
  function newProduct(own) {
    picker(own ? 'mine' : 'wb', function (ref) {
      var lib = libBy[ref], id = 'p' + uid(), nm = !own && lib && lib.nm;
      change('Добавлена вещь', function () {
        var i = data.products.indexOf(productOf(prod || data.current));
        data.products.splice(i < 0 ? data.products.length : i + 1, 0, { id: id, name: nm ? lib.title : 'Новая вещь', price: nm ? String(lib.price).replace(/\B(?=(\d{3})+$)/g, ' ') + ' ₽' : '', link: nm ? win.Site.WB + nm + '/detail.aspx' : '', img: ref, h: 100 });
      });
      var t = data.pages.filter(function (p) { return p.kind === 'things'; })[0];
      if (page !== t.id) goPage(t.id);
      view = null; select('p:' + id);
      if (isPhoneUI()) openView('sel');
      if (!(lib && lib.cut) && !(mine[ref] && mine[ref].cut)) toast('Вещь добавлена. Чтобы фигура стояла без фона, нажмите «Убрать ровный фон».');
    });
  }
  function movePage(d) {
    var P = data.pages, i = P.indexOf(pageObj(page)), n = clamp(i + d, 1, P.length - 1); if (n === i) return;
    change('Порядок страниц', function () { P.splice(n, 0, P.splice(i, 1)[0]); }); render();
  }
  function addPage() {
    var id = 'pg' + uid();
    change('Добавлена страница', function () {
      data.pages.push({ id: id, kind: 'free', title: 'Новая', wall: 'lib:studio', note: '', b1: { label: 'На главную', href: '#home' }, b2: { label: 'Написать Виктории', href: data.contact } });
      var x = uid(); data.extras.push({ id: x, page: id, type: 'text', text: 'Новая страница' });
      data.pos.phone['x.' + x] = { x: 50, y: 22, w: 88, fs: 10, r: 0 }; data.pos.wide['x.' + x] = { x: 50, y: 24, w: 60, fs: 5, r: 0 };
    });
    goPage(id); openView('page');
  }
  function removePage() {
    var pg = pageObj(page);
    change('Удалена страница «' + pg.title + '»', function () {
      data.extras = data.extras.filter(function (x) { if (x.page !== page) return true; delete data.pos.phone['x.' + x.id]; delete data.pos.wide['x.' + x.id]; return false; });
      data.pages.splice(data.pages.indexOf(pg), 1); page = data.pages[0].id;
    });
    sel = null; view = null; apply(); render(); toast('Страница удалена. Вернуть: кнопка «Отменить».');
  }

  /* ---------- windows ---------- */
  function modal(title, content, cls) {
    var wrap = h('div', { 'class': 'modal ' + (cls || '') });
    var close = function () { wrap.remove(); };
    $('#toast').classList.remove('on');
    wrap.append(h('div', { 'class': 'sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': title }, h('header', {}, h('h2', { text: title }), btn('', close, 'x', 'close', { 'aria-label': 'Закрыть' })), h('div', { 'class': 'content' }, content)));
    wrap.addEventListener('pointerdown', function (e) { if (e.target === wrap) close(); });
    document.body.append(wrap);
    return close;
  }
  var toastT = 0;
  function toast(s) {
    var t = $('#toast'); t.textContent = s; t.classList.add('on');
    /* over the lower edge of the preview, where it hides no buttons */
    t.style.top = Math.max(8, stage.getBoundingClientRect().bottom - t.offsetHeight - 10) + 'px';
    clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove('on'); }, 2600);
  }

  function history() {
    commit().then(function () { return Store.all(); }).then(function (all) {
      all.sort(function (a, b) { return b.id - a.id; });
      var name = h('input', { type: 'text', placeholder: 'Например: с новыми платьями' }), list = h('ul', { 'class': 'history' }), only = false, close;
      function draw() {
        list.textContent = '';
        var day = '';
        all.forEach(function (e) {
          if (only && !e.name) return;
          var d = new Date(e.ts).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
          if (d !== day) { day = d; list.append(h('li', { 'class': 'day', text: d })); }
          list.append(h('li', { 'class': (e.id === cursor ? 'now' : '') + (e.name ? ' named' : '') },
            h('time', { text: time(e.ts) }), h('span', { text: e.name || e.label }),
            e.id === cursor ? h('em', { text: 'сейчас' }) : btn('Вернуть', function () { close(); change('Вернулись к версии от ' + d + ', ' + time(e.ts), function () { data = normalize(JSON.parse(e.data)); if (!pageObj(page)) page = data.pages[0].id; }); sel = null; view = null; apply(); render(); toast('Готово. То, что было до этого, тоже осталось в истории.'); }, 'chip')));
        });
        if (!list.children.length) list.append(h('li', { 'class': 'day', text: 'Здесь будут версии, которые вы сохраните с названием.' }));
      }
      var save = function () {
        var n = name.value.trim() || 'Моя версия ' + time(Date.now());
        Store.get(cursor).then(function (e) { e.name = n; return Store.put(e).then(function () { all.forEach(function (x) { if (x.id === e.id) x.name = n; }); name.value = ''; draw(); toast('Версия сохранена: ' + n); }); });
      };
      var filter = btn('Только мои сохранения', function () { only = !only; filter.classList.toggle('on', only); draw(); }, 'chip');
      close = modal('История изменений', h('div', {}, h('div', { 'class': 'saveas' }, name, btn('Сохранить версию', save, 'primary')), h('div', { 'class': 'chips' }, filter), list));
      draw();
    });
  }

  function refsIn(json, into) { (json.match(/my:[a-z0-9]+/g) || []).forEach(function (r) { into[r] = 1; }); }
  function toDataURL(blob) { return new Promise(function (ok, fail) { var r = new FileReader(); r.onload = function () { ok(r.result); }; r.onerror = fail; r.readAsDataURL(blob); }); }
  function bundle() {
    return commit().then(function () { return Store.all(); }).then(function (all) {
      var versions = all.filter(function (e) { return e.name; }).map(function (e) { return { name: e.name, ts: e.ts, data: e.data }; });
      var used = {}, assets = {};
      refsIn(JSON.stringify(data), used); versions.forEach(function (v) { refsIn(v.data, used); });
      return Promise.all(Object.keys(used).filter(function (id) { return mine[id]; }).map(function (id) {
        var a = mine[id]; return toDataURL(a.blob).then(function (u) { assets[id] = { url: u, w: a.w, h: a.h, name: a.name, cut: a.cut }; });
      })).then(function () {
        var d = new Date(), stamp = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') + '_' + String(d.getHours()).padStart(2, '0') + '-' + String(d.getMinutes()).padStart(2, '0');
        return new File([JSON.stringify({ app: 'intellect-studio', v: 1, at: d.toISOString(), data: data, versions: versions, assets: assets })], 'intellect-sait_' + stamp + '.json', { type: 'application/json' });
      });
    });
  }
  function download(file) { var u = URL.createObjectURL(file), a = h('a', { href: u, download: file.name }); document.body.append(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 30000); }
  /* the whole site as one page that opens anywhere and can be put on any hosting */
  function readySite() {
    toast('Собираю сайт…');
    var get = function (u) { return fetch(u).then(function (r) { if (!r.ok) throw u; return r; }); };
    var inline = function (u) { return get(u).then(function (r) { return r.blob(); }).then(toDataURL); };
    commit().then(function () { return Promise.all(['site/index.html', 'site/style.css', 'site/render.js', 'fonts.css'].map(function (u) { return get(u).then(function (r) { return r.text(); }); })); }).then(function (t) {
      var d = clone(data), json = JSON.stringify(d), refs = {}, assets = {};
      (json.match(/"(?:lib:[\w-]+|my:[a-z0-9]+)"/g) || []).forEach(function (r) { r = r.slice(1, -1); if (fullURL(r)) refs[r] = 1; });
      var used = [d.theme.display, d.theme.body, 'noto', 'golos'].concat(Object.keys(d.st).map(function (k) { return d.st[k].font; })).map(function (f) { return ((win.Site.FONTS[f] || '').match(/'([^']+)'/) || [])[1]; });
      var faces = (t[3].match(/@font-face\s*\{[^}]*\}/g) || []).filter(function (f) { return used.indexOf((f.match(/font-family:\s*['"]([^'"]+)/) || [])[1]) >= 0; });
      return Promise.all([
        Promise.all(Object.keys(refs).map(function (r) { return inline(fullURL(r)).then(function (u) { assets[r] = u; }); })),
        Promise.all(faces.map(function (f) { var u = f.match(/url\(['"]?([^'")]+)/)[1]; return inline(u).then(function (x) { return f.replace(/url\([^)]*\)/, function () { return 'url(' + x + ')'; }); }); }))
      ]).then(function (r) {
        d.assets = assets;
        var code = 'window.SITE=' + JSON.stringify(d).replace(/</g, '\\u003c') + ';';
        var page_ = t[0].replace(/<link rel="stylesheet"[^>]*fonts\.css[^>]*>/, '').replace(/<link rel="stylesheet"[^>]*style\.css[^>]*>/, function () { return '<style>' + r[1].join('\n') + '\n' + t[1] + '</style>'; })
          .replace(/<script src="render\.js[^>]*><\/script>/, function () { return '<script>' + code + '<\/script>\n<script>' + t[2] + '<\/script>'; });
        download(new File([page_], 'index.html', { type: 'text/html' })); toast('Готово: файл index.html');
      });
    }).catch(function () { toast('Не получилось собрать сайт. Проверьте интернет и попробуйте ещё раз.'); });
  }
  function openCopy() {
    var inp = h('input', { type: 'file', accept: '.json,application/json,text/plain', style: 'display:none' });
    inp.addEventListener('change', function () {
      var f = inp.files[0]; inp.remove(); if (!f) return;
      f.text().then(function (s) {
        var j = JSON.parse(s); if (j.app !== 'intellect-studio' || !j.data || !Array.isArray(j.data.pages)) throw 0;
        var ids = Object.keys(j.assets || {}).filter(function (id) { return /^my:[a-z0-9]+$/.test(id) && /^data:image\//.test(j.assets[id].url); });
        return Promise.all(ids.map(function (id) {
          if (mine[id]) return;
          return fetch(j.assets[id].url).then(function (r) { return r.blob(); }).then(function (b) {
            var a = { id: id, blob: b, w: j.assets[id].w, h: j.assets[id].h, name: j.assets[id].name, ts: Date.now(), cut: j.assets[id].cut };
            return Store.putAsset(a).then(function () { addMine(a); });
          });
        })).then(function () {
          return (j.versions || []).reduce(function (q, v) { return q.then(function () { return Store.add({ ts: v.ts, label: v.name, name: v.name, parent: null, data: v.data }); }); }, commit());
        }).then(function () {
          change('Открыта копия из файла', function () { data = normalize(j.data); if (!pageObj(page)) page = data.pages[0].id; });
          sel = null; view = null; apply(); render(); toast('Копия открыта.');
        });
      }).catch(function () { toast('Это не файл конструктора. Выберите файл intellect-sait_….json'); });
    });
    document.body.append(inp); inp.click();
  }
  function send() {
    bundle().then(function (file) {
      var share = null;
      if (navigator.canShare) {
        if (navigator.canShare({ files: [file] })) share = file;
        else { var t = new File([file], file.name + '.txt', { type: 'text/plain' }); if (navigator.canShare({ files: [t] })) share = t; }
      }
      var close = modal('Отправить на публикацию', h('div', {},
        h('p', { text: 'Всё, что вы сделали, собрано в один файл: тексты, расположение и ваши фото. Отправьте его тому, кто публикует сайт.' }),
        h('p', { 'class': 'hint', text: 'Сам сайт в интернете меняется только после публикации. Ваша работа здесь никуда не денется.' }),
        h('div', { 'class': 'btns' },
          share ? btn('Отправить файл', function () { navigator.share({ files: [share], title: 'Сайт INTELLECT' }).then(close, function () { }); }, 'primary', 'send') : null,
          btn('Скачать файл', function () { download(file); close(); }, share ? '' : 'primary'))));
    });
  }
  function menu() {
    var close = modal('Ещё', h('div', { 'class': 'col' },
      btn('Куда мне пишут', function () { close(); contactWindow(); }, 'wide', 'edit'),
      btn('Скачать готовый сайт (index.html)', function () { close(); readySite(); }, 'wide', 'desktop'),
      btn('Скачать копию (на всякий случай)', function () { close(); bundle().then(download); }, 'wide', 'down'),
      btn('Открыть копию из файла', function () { close(); openCopy(); }, 'wide', 'up'),
      btn('Начать с исходного сайта', function () { close(); change('Начали с исходного сайта', function () { data = clone(window.DEFAULTS); page = 'home'; prod = null; }); sel = null; view = null; apply(); render(); toast('Открыт исходный сайт. Прежняя работа осталась в истории.'); }, 'wide', 'reset'),
      btn('Как пользоваться', function () { close(); help(); }, 'wide', 'eye')));
  }
  function help() {
    var standalone = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
    var ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    var inside = /Instagram|FBAN|FBAV|Telegram|Line\/|; wv\)/i.test(navigator.userAgent) || window.TelegramWebview || window.TelegramWebviewProxy;
    var close = modal('Как пользоваться', h('div', {},
      inside ? h('p', { 'class': 'warn', text: 'Вы открыли конструктор внутри мессенджера. Нажмите меню вверху и выберите «Открыть в браузере», иначе правки могут пропасть.' }) : null,
      ios && !standalone ? h('p', { 'class': 'warn', text: 'Сначала сделайте так: откройте эту ссылку в Safari, нажмите «Поделиться» → «На экран „Домой“» и работайте через значок на экране. Иначе iPhone может стереть правки, если неделю не заходить.' }) : null,
      h('ol', {},
        h('li', { text: 'Нажмите на любую часть сайта: текст, фото, кнопку или фон.' }),
        h('li', { text: 'Выбранное можно тащить пальцем или мышкой. Уголок в рамке меняет размер.' }),
        h('li', { text: '«Изменить» открывает настройки: текст, цвет, шрифт, другое фото.' }),
        h('li', { text: 'Всё сохраняется само. Обновили страницу или закрыли — всё на месте.' }),
        h('li', { text: '«История» хранит каждый шаг: можно вернуться к любому.' }),
        h('li', { text: 'Своя вещь не с Wildberries: страница «Вещи» → «Добавить» → «Вещь».' }),
        h('li', { text: 'Закончили — нажмите «Отправить» и перешлите файл тому, кто делает вам сайт.' })),
      h('p', { 'class': 'hint', text: 'Правки живут в этом телефоне или компьютере. Время от времени нажимайте «Ещё» → «Скачать копию».' }),
      h('div', { 'class': 'btns' }, btn('Понятно', function () { close(); }, 'primary'))));
  }
  function setPreview(on) {
    commit(); preview = on; document.body.classList.toggle('preview', on);
    win.Site.setEdit(!on);
    sel = null; view = null; render(); box.hidden = true;
    requestAnimationFrame(function () { layout(); apply(); });
  }

  function keys(e) {
    var typing = /^(INPUT|TEXTAREA|SELECT)$/.test((e.target || {}).tagName);
    if ((e.metaKey || e.ctrlKey) && /^[zZяЯ]$/.test(e.key)) { if (typing) return; e.preventDefault(); e.shiftKey ? redoIt() : undo(); return; }
    if (typing) return;
    if (e.key === 'Escape') { if (document.querySelector('.modal')) document.querySelector('.modal').remove(); else if (preview) setPreview(false); else select(null); return; }
    if (!sel || preview) return;
    var arrows = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (arrows && movable(sel) && !isWall(sel)) {
      e.preventDefault(); var p = data.pos[mode][sel] || {}, ex = !!extraOf(sel), k = e.shiftKey ? 2 : 0.25;
      setPos(sel, { x: (p.x != null ? p.x : ex ? 50 : 0) + arrows[0] * k, y: (p.y != null ? p.y : ex ? 50 : 0) + arrows[1] * k }, 'Передвинуто: ' + nameOf(sel), 'n' + sel);
    }
    if ((e.key === 'Delete' || e.key === 'Backspace') && extraOf(sel)) { e.preventDefault(); removeExtra(sel); }
  }

  /* ---------- start ---------- */
  function ready() {
    return new Promise(function (ok) {
      (function wait() { var w = frame.contentWindow; if (w && w.Site && w.document.readyState === 'complete') return ok(w); setTimeout(wait, 40); })();
    });
  }
  function boot() {
    var draft = Store.readDraft(), first = false;
    return Store.open().then(function () { return Store.assets(); }).then(function (list) {
      list.forEach(addMine);
      return Store.all();
    }).then(function (all) {
      var last = all[all.length - 1];
      if (draft && draft.data) { data = normalize(draft.data); cursor = draft.cursor; redo = draft.redo || []; }
      else if (last) { data = normalize(JSON.parse(last.data)); cursor = last.id; }
      else { data = clone(window.DEFAULTS); first = true; }
      if (!all.length) {
        return Store.add({ ts: Date.now(), label: 'Исходный сайт', name: 'Исходный сайт', parent: null, data: JSON.stringify(window.DEFAULTS) }).then(function (id) {
          cursor = id;
          if (JSON.stringify(data) !== JSON.stringify(window.DEFAULTS)) { pending = { label: 'Восстановленная работа', ckey: null }; return commit(); }
          persist('Исходный сайт');
        });
      }
      if (draft && draft.dirty) { pending = { label: draft.label || 'Последняя правка', ckey: null }; return commit(); }
      status(true);
    }).then(ready).then(function (w) {
      win = w; doc = w.document;
      try { var ui = JSON.parse(localStorage.getItem(UI)) || {}; if (ui.mode) mode = ui.mode; if (ui.page && pageObj(ui.page)) page = ui.page; } catch (e) { }
      prod = data.current;
      wireFrame(); wireBox();
      setMode(mode); apply(); render(); layout();
      Store.prune(800);
      if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
      if (first) help();
      if (Store.broken()) toast('Браузер не даёт сохранять историю (частный режим?). Откройте в обычной вкладке.');
      document.body.classList.add('ready');
    });
  }

  $('#undo').addEventListener('click', undo);
  $('#redo').addEventListener('click', redoIt);
  $('#history').addEventListener('click', history);
  $('#view').addEventListener('click', function () { setPreview(true); });
  $('#back').addEventListener('click', function () { setPreview(false); });
  $('#send').addEventListener('click', send);
  $('#more').addEventListener('click', menu);
  $('#panel-close').addEventListener('click', function () { if (isPhoneUI()) openView(null); else select(null); });
  [].forEach.call(document.querySelectorAll('[data-mode]'), function (b) { b.addEventListener('click', function () { setMode(b.dataset.mode); }); });
  [].forEach.call(document.querySelectorAll('[data-icon]'), function (b) { b.insertAdjacentHTML('afterbegin', icon(b.dataset.icon)); });
  addEventListener('keydown', keys);
  /* keep the settings above the on-screen keyboard */
  if (window.visualViewport) visualViewport.addEventListener('resize', function () {
    var kb = isPhoneUI() && innerHeight - visualViewport.height > 150;
    document.body.classList.toggle('kbd', kb);
    document.body.style.height = kb ? visualViewport.height + 'px' : '';
    if (kb) scrollTo(0, 0);
  });
  new ResizeObserver(function () { layout(); }).observe(stage);
  /* redraw only when the layout itself changes: a keyboard opening must not take the field away */
  var wasPhone = isPhoneUI();
  addEventListener('resize', function () { if (data && wasPhone !== isPhoneUI()) { wasPhone = !wasPhone; render(); } });
  addEventListener('pagehide', function () { commit(); });
  document.addEventListener('visibilitychange', function () { if (document.hidden) commit(); });
  /* a second open tab must not overwrite this one with something older */
  addEventListener('storage', function (e) {
    if (e.key !== Store.KEY || !e.newValue || !win) return;
    var d = JSON.parse(e.newValue); data = normalize(d.data); cursor = d.cursor; redo = d.redo || []; pending = null; clearTimeout(timer);
    Store.assets().then(function (l) { l.forEach(function (a) { if (!mine[a.id]) addMine(a); }); if (!pageObj(page)) page = data.pages[0].id; apply(); render(); });
  });
  boot();
})();
