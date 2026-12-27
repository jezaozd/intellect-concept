/* Draws the site from data. The same file runs the published site and the live preview in the studio. */
(function () {
  'use strict';
  var FONTS = {
    noto: "'Noto Serif Display', 'Didot', serif", golos: "'Golos Text', system-ui, sans-serif", tenor: "'Tenor Sans', sans-serif",
    oldstd: "'Old Standard TT', 'Times New Roman', serif", onest: "'Onest', system-ui, sans-serif", unbounded: "'Unbounded', sans-serif", caveat: "'Caveat', cursive"
  };
  var WB = 'https://www.wildberries.ru/catalog/';
  var edit = window.parent !== window && /[?&]edit/.test(location.search);
  var data = null, url = function (ref) { return (data.assets && data.assets[ref]) || ''; };
  var secs = {}, cur = null, shown = null, pageNow = 'home';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var main = $('main');
  if (edit) document.documentElement.classList.add('edit');

  function el(tag, attrs, parent) {
    var e = document.createElement(tag);
    for (var a in attrs) e.setAttribute(a, attrs[a]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function text(e, s) { s = s == null ? '' : String(s); if (e.textContent !== s) e.textContent = s; }
  function img(e, ref) {
    var u = ref ? url(ref) : '';
    if (!u) { e.removeAttribute('src'); return; }
    if (e.getAttribute('src') !== u) e.src = u;
  }
  function safeHref(h) { h = String(h || '').trim(); return /^(https?:|tel:|mailto:|#)/i.test(h) ? h : '#'; }
  function link(a, b) {
    var h = safeHref(b.href);
    a.href = h;
    if (/^https?:/i.test(h)) { a.target = '_blank'; a.rel = 'noopener'; } else { a.removeAttribute('target'); }
    text(a, b.label);
    a.hidden = !b.label;
  }
  function num(v, d) { v = Number(v); return isFinite(v) ? v : d; }
  function color(v) { return /^#[0-9a-f]{3,8}$/i.test(v || '') ? v : ''; }
  function q(k) { return 'html [data-k="' + String(k).replace(/[^\w.:-]/g, '') + '"]'; }

  function build(p) {
    var k = p.kind, id = p.id;
    var s = el('section', { 'class': 'page k-' + k, 'data-page': id });
    el('img', { 'class': 'wall', 'data-k': id + '.wall', alt: '' }, s);
    if (k === 'home') {
      el('h1', { 'data-k': id + '.title' }, s).appendChild(document.createElement('span'));
      el('img', { 'class': 'her', 'data-k': id + '.her', alt: 'Виктория Миносян' }, s);
      el('p', { 'class': 'cover', 'data-k': id + '.cover' }, s);
      el('p', { 'class': 'who', 'data-k': id + '.who' }, s);
    }
    if (k === 'things') {
      var one = el('div', { 'class': 'one', 'data-k': id + '.big' }, s);
      el('img', { id: 'big', alt: '' }, one);
      [['prev', -1, 'Предыдущая вещь', 'M15 4l-8 8 8 8'], ['next', 1, 'Следующая вещь', 'M9 4l8 8-8 8']].forEach(function (a) {
        var b = el('button', { 'class': 'arrow ' + a[0], 'data-step': a[1], 'aria-label': a[2], 'data-k': id + '.' + a[0] }, s);
        b.innerHTML = '<svg viewBox="0 0 24 24"><path d="' + a[3] + '"/></svg>';
        b.addEventListener('click', function () { step(a[1]); });
      });
      var tag = el('div', { 'class': 'tag', 'aria-live': 'polite', 'data-k': id + '.tag' }, s);
      var more = el('div', { 'class': 'more' }, tag);
      el('span', { 'class': 'mark' }, more);
      var mb = el('button', { type: 'button' }, more); text(mb, 'Подробнее');
      mb.addEventListener('click', function () { openCard(); });
      el('p', { id: 'name' }, tag); el('p', { id: 'price' }, tag);
      el('ul', { id: 'line', 'data-k': id + '.line' }, s);
      var sx = null;
      one.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
      one.addEventListener('touchend', function (e) { var d = e.changedTouches[0].clientX - sx; if (!edit && Math.abs(d) > 40) step(d < 0 ? 1 : -1); }, { passive: true });
    }
    if (k === 'stylist') {
      var say = el('div', { 'class': 'say' }, s);
      el('h2', { 'data-k': id + '.title' }, say); el('p', { 'data-k': id + '.text' }, say);
    }
    var bar = el('div', { 'class': 'bar', 'data-k': id + '.bar' }, s);
    el('span', { 'class': 'note', 'data-k': id + '.note' }, bar);
    el('a', { 'data-k': id + '.b1' }, bar);
    el('a', { 'class': 'main', 'data-k': id + '.b2' }, bar);
    return s;
  }

  /* ---- products ---- */
  /* a switched-off product stays visible, pale, to the one who edits */
  function products() { return (data.products || []).filter(function (p) { return edit || !p.off; }); }
  function hasMore(p) { return !!(p && (p.desc || (p.photos || []).some(url))); }
  function isWB(h) { return /^https?:\/\/([\w-]+\.)*(wildberries\.\w+|wb\.ru)(\/|$)/i.test(h || ''); }
  /* what the button under a product says and where it leads */
  function buyOf(p) {
    var b = data.pages.filter(function (x) { return x.kind === 'things'; })[0].b2 || {};
    var how = p && p.buy || (p && p.link ? 'link' : p && b.href ? 'page' : 'write');
    if (!p || how === 'none' || (how === 'link' && !p.link)) return { label: '', href: '#' };
    if (how === 'page') return { label: b.label, href: b.href };
    if (how === 'link') return { label: p.btn || (/wildberries/i.test(b.label) && !isWB(p.link) ? 'Купить' : b.label), href: p.link };
    var c = data.contact || '#';
    if (/^https:\/\/(wa\.me|t\.me)\/[^?]+$/.test(c)) c += '?text=' + encodeURIComponent('Здравствуйте! Хочу спросить про «' + String(p.name).replace(/\u00a0/g, ' ') + '»');
    return { label: p.btn || b.write || 'Написать Виктории', href: c };
  }
  var card = null;
  function closeCard() { if (card) { card.remove(); card = null; } }
  function openCard() {
    var p = products()[indexOf(shown)], s = secs[pageOfKind('things')]; closeCard();
    if (edit || !hasMore(p)) return;
    card = el('div', { 'class': 'card', role: 'dialog', 'aria-label': p.name }, s);
    var x = el('button', { 'class': 'close', type: 'button', 'aria-label': 'Закрыть' }, card);
    x.innerHTML = '<svg viewBox="0 0 24 24"><path d="M5 5l14 14M19 5L5 19"/></svg>'; x.addEventListener('click', closeCard);
    var ph = el('div', { 'class': 'shots', tabindex: '0', 'aria-label': 'Фото' }, card);
    [p.img].concat(p.photos || []).forEach(function (r) { if (url(r)) img(el('img', { alt: p.name }, ph), r); });
    var info = el('div', { 'class': 'info' }, card);
    if (p.mark) text(el('span', { 'class': 'mark' }, info), p.mark);
    text(el('h2', {}, info), p.name);
    if (p.price) text(el('p', { 'class': 'cost' }, info), p.price);
    if (p.desc) text(el('p', { 'class': 'desc' }, info), p.desc);
    x.focus({ preventScroll: true });
  }
  function indexOf(id) { var P = products(); for (var i = 0; i < P.length; i++) if (P[i].id === id) return i; return -1; }
  function step(d) { var P = products(); if (!P.length) return; var i = indexOf(shown); show(P[(i + d + P.length) % P.length].id); }
  var token = 0;
  function show(id, quiet) {
    var s = secs[pageOfKind('things')]; if (!s) return;
    var P = products(), i = indexOf(id); if (i < 0) i = 0;
    var p = P[i];
    if (card && shown !== (p && p.id)) closeCard();
    shown = p ? p.id : null;
    var big = $('#big', s);
    text($('#name', s), p ? p.name : ''); text($('#price', s), p ? p.price : '');
    [].forEach.call($('#line', s).children, function (li) {
      var on = li.dataset.id === shown;
      if (on) li.firstChild.setAttribute('aria-current', 'true'); else li.firstChild.removeAttribute('aria-current');
    });
    link($('.bar .main', s), buyOf(p));
    text($('.more .mark', s), p && p.mark);
    $('.more button', s).hidden = !hasMore(p);
    $('.more', s).hidden = !hasMore(p) && !(p && p.mark);
    var u = p ? url(p.img) : '';
    if (big.getAttribute('src') === u) return;
    var mine = ++token;
    if (!u) { big.removeAttribute('src'); return; }
    if (edit || quiet || !big.getAttribute('src')) { big.classList.remove('out'); big.src = u; return; }
    var n = new Image(); big.classList.add('out');
    n.onload = n.onerror = function () { setTimeout(function () { if (mine === token) { big.src = u; big.classList.remove('out'); } }, 240); };
    n.src = u;
  }
  function syncLine(s) {
    var line = $('#line', s), have = {};
    [].slice.call(line.children).forEach(function (li) { have[li.dataset.id] = li; });
    products().forEach(function (p, i) {
      var li = have[p.id];
      if (!li) {
        li = el('li', {}); li.dataset.id = p.id;
        var b = el('button', {}, li); el('img', { alt: '' }, b);
        b.addEventListener('click', function () { if (shown === p.id) openCard(); else show(p.id); });
        b.addEventListener('pointerenter', function (e) { if (!edit && e.pointerType === 'mouse') show(p.id); });
      }
      delete have[p.id];
      var btn = li.firstChild, im = btn.firstChild;
      btn.setAttribute('data-k', 'p:' + p.id);
      btn.setAttribute('aria-label', p.name + (p.price ? ', ' + p.price : ''));
      li.classList.toggle('off', !!p.off);
      img(im, p.img);
      if (line.children[i] !== li) line.insertBefore(li, line.children[i] || null);
    });
    for (var id in have) have[id].remove();
  }

  /* ---- her own additions ---- */
  function syncExtras() {
    var have = {};
    [].forEach.call(document.querySelectorAll('.x'), function (e) { have[e.dataset.k] = e; });
    var order = {};
    (data.extras || []).forEach(function (x) {
      var s = secs[x.page]; if (!s) return;
      var key = 'x.' + x.id, e = have[key];
      if (!e) {
        e = el(x.type === 'btn' ? 'a' : 'div', { 'data-k': key });
        if (x.type === 'photo') el('img', { alt: '' }, e);
      }
      delete have[key];
      e.className = 'x x-' + x.type + (x.behind ? ' behind' : '') + (x.type === 'btn' && x.look ? ' ' + x.look : '');
      if (x.type === 'text') text(e, x.text);
      if (x.type === 'photo') img(e.firstChild, x.img);
      if (x.type === 'btn') link(e, x);
      var before = x.behind ? s.querySelector('.wall').nextSibling : s.querySelector('.bar');
      if (x.behind) { var o = order[x.page]; if (o) before = o.nextSibling; order[x.page] = e; }
      if (e.parentNode !== s || e.nextSibling !== before) s.insertBefore(e, before);
    });
    for (var k in have) have[k].remove();
  }

  /* ---- her changes to what was already there ---- */
  function styles() {
    var t = data.theme || {}, out = [];
    out.push(':root{--ink:' + (color(t.ink) || '#121312') + ';--white:' + (color(t.paper) || '#fbfbfa') + ';--display:' + (FONTS[t.display] || FONTS.noto) + ';--body:' + (FONTS[t.body] || FONTS.golos) + '}');
    var st = data.st || {};
    Object.keys(st).forEach(function (k) {
      var s = st[k], r = [], wall = /\.wall$/.test(k);
      if (color(s.color)) r.push('color:' + color(s.color));
      if (color(s.bg)) r.push('background:' + color(s.bg));
      if (FONTS[s.font]) r.push('font-family:' + FONTS[s.font]);
      if (s.bold != null) r.push('font-weight:' + (s.bold ? 700 : 300));
      if (s.italic) r.push('font-style:italic');
      if (/^(left|center|right)$/.test(s.align)) r.push('text-align:' + s.align);
      if (s.upper) r.push('text-transform:uppercase');
      if (s.opacity != null && !wall) r.push('opacity:' + num(s.opacity, 1));
      if (wall && s.dim != null) r.push('filter:brightness(' + num(s.dim, 1) + ')');
      if (r.length) out.push(q(k) + '{' + r.join(';') + '}');
      if (s.hide) out.push(q(k) + '{display:none!important}');
    });
    var media = { phone: 'not all and (min-aspect-ratio: 1/1)', wide: '(min-aspect-ratio: 1/1)' };
    var extraIds = {}; (data.extras || []).forEach(function (x) { extraIds['x.' + x.id] = x; });
    var wideNow = { phone: false, wide: true };
    Object.keys(media).forEach(function (mode) {
      var P = (data.pos && data.pos[mode]) || {}, rows = [];
      Object.keys(P).forEach(function (k) {
        var p = P[k], x = extraIds[k];
        if (x) {
          var fs = x.type !== 'photo' ? 'font-size:' + num(p.fs, 5) + 'vw;' : '';
          rows.push(q(k) + '{left:' + num(p.x, 50) + '%;top:' + num(p.y, 50) + '%;width:' + num(p.w, 50) + '%;' + fs + 'transform:translate(-50%,-50%) rotate(' + num(p.r, 0) + 'deg)}');
          return;
        }
        var s = num(p.s, 1);
        if (/\.wall$/.test(k)) {
          var w = [];
          if (p.ox != null) w.push('object-position:' + num(p.ox, 50) + '% ' + num(p.oy, 50) + '%');
          if (s !== 1) w.push('scale:' + s, 'transform-origin:' + num(p.ox, 50) + '% ' + num(p.oy, 50) + '%');
          if (w.length) rows.push(q(k) + '{' + w.join(';') + '}');
          return;
        }
        var shift = /\.her$/.test(k) ? ' + ' + ((s - 1) * 50).toFixed(3) + '%' : '';
        rows.push(q(k) + '{translate:calc(' + num(p.x, 0).toFixed(3) + 'vw' + shift + ') ' + num(p.y, 0).toFixed(3) + 'vh;scale:' + s + '}');
      });
      if (rows.length) out.push('@media ' + media[mode] + '{' + rows.join('') + '}');
    });
    /* sizes of the figures in the line */
    products().forEach(function (p) { var h = num(p.h, 100); if (h !== 100) out.push('@media ' + media.wide + '{html #line [data-k="p:' + String(p.id).replace(/[^\w-]/g, '') + '"] img{height:' + h + '%}}'); });
    var css = out.join('\n'), ov = document.getElementById('ov');
    if (ov.textContent !== css) ov.textContent = css;
  }

  /* the big name never runs off the screen, whatever she types */
  function fit() {
    [].forEach.call(document.querySelectorAll('h1'), function (h) {
      var span = h.firstChild; if (!span || !h.clientWidth) return;
      h.style.removeProperty('--fit');
      span.style.letterSpacing = '-.005em'; /* the entrance animation spreads the letters: measure them at rest */
      var w = span.offsetWidth;
      span.style.removeProperty('letter-spacing');
      if (w > h.clientWidth + 2) h.style.setProperty('--fit', ((h.clientWidth - 16) / w).toFixed(4));
    });
  }

  function pageOfKind(kind) { var p = data.pages.filter(function (x) { return x.kind === kind; })[0]; return p && p.id; }

  function sync(d, keepShown) {
    data = d;
    var live = {};
    d.pages.forEach(function (p, i) {
      var s = secs[p.id] || (secs[p.id] = build(p));
      live[p.id] = 1;
      if (main.children[i] !== s) main.insertBefore(s, main.children[i] || null);
      s.classList.toggle('dark', !!p.dark);
      var wall = s.querySelector('.wall');
      img(wall, p.wall);
      s.style.backgroundColor = color(p.color) || '';
      var st = function (k) { return d.t[p.id + '.' + k]; };
      if (p.kind === 'home') {
        text(s.querySelector('h1 span'), st('title'));
        var her = s.querySelector('.her'); img(her, p.her);
        text(s.querySelector('.cover'), st('cover')); text(s.querySelector('.who'), st('who'));
      }
      if (p.kind === 'stylist') { text(s.querySelector('h2'), st('title')); text(s.querySelector('.say p'), st('text')); }
      var note = s.querySelector('.note'); text(note, p.note);
      link(s.querySelector('.bar a'), p.b1 || {});
      if (p.kind !== 'things') link(s.querySelector('.bar .main'), p.b2 || {});
      if (p.kind === 'things') syncLine(s);
    });
    Object.keys(secs).forEach(function (id) { if (!live[id]) { secs[id].remove(); delete secs[id]; } });
    syncExtras();
    var nav = $('header nav');
    var want = d.pages.filter(function (p) { return p.kind !== 'home' && !p.noNav; });
    var sig = want.map(function (p) { return p.id + '|' + p.title; }).join('~');
    if (nav.dataset.sig !== sig) {
      nav.dataset.sig = sig; nav.textContent = '';
      want.forEach(function (p) { text(el('a', { href: '#' + p.id }, nav), p.title); });
    }
    text($('.brand b'), d.brand); text($('.brand i'), d.owner);
    styles();
    if (pageOfKind('things')) show(keepShown || shown || d.current, true);
    go(secs[pageNow] ? pageNow : d.pages[0].id);
    fit();
  }

  function go(id) {
    if (!secs[id]) id = data.pages[0].id;
    var p = data.pages.filter(function (x) { return x.id === id; })[0];
    if (pageNow !== id) closeCard();
    pageNow = id;
    document.body.dataset.page = p.kind === 'home' ? 'home' : id;
    document.body.classList.toggle('dark', !!p.dark);
    Object.keys(secs).forEach(function (k) { secs[k].classList.toggle('on', k === id); });
    [].forEach.call(document.querySelectorAll('header nav a'), function (a) { if (a.getAttribute('href') === '#' + id) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    $('meta[name=theme-color]').content = p.dark ? '#2e3231' : '#a3a3a3';
  }

  function route() { if (data && !edit) { go(location.hash.slice(1) || data.pages[0].id); fit(); } }

  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a');
    if (!a) return;
    var h = a.getAttribute('href') || '';
    if (edit) { e.preventDefault(); return; }
    if (window.parent !== window && h.charAt(0) === '#') { e.preventDefault(); go(h.slice(1) || data.pages[0].id); fit(); }
  }, true);
  addEventListener('hashchange', route);
  addEventListener('resize', function () { if (data) fit(); });
  addEventListener('keydown', function (e) { if (edit || !data) return; if (e.key === 'Escape') closeCard(); if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1); });
  if (document.fonts) { document.fonts.ready.then(function () { if (data) fit(); }); document.fonts.addEventListener('loadingdone', function () { if (data) fit(); }); }

  window.Site = {
    FONTS: FONTS, WB: WB,
    sync: sync, go: function (id) { go(id); fit(); }, show: function (id) { show(id, true); }, fit: fit,
    isWB: isWB, setEdit: function (on) { edit = on; closeCard(); document.documentElement.classList.toggle('edit', on); },
    page: function () { return pageNow; }, shown: function () { return shown; }
  };
  if (window.SITE) { sync(window.SITE, window.SITE.current); route(); }
})();
