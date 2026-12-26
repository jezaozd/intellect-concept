(function () {
  var $ = function (s) { return document.querySelector(s); };
  var T = [[398571300, 'Топ и юбка, белый', '2 346 ₽'], [399271072, 'Топ и юбка, лимонный', '3 472 ₽'], [399275341, 'Топ и юбка, карамель', '2 346 ₽'], [338489820, 'Сарафан макси, шоколад', '1 746 ₽'], [530901975, 'Вязаное платье, баклажан', '3 233 ₽'], [2117314016, 'Атласный костюм с\u00a0юбкой макси', '6 030 ₽'], [493981278, 'Платье-трансформер, оливковое', '3 111 ₽'], [2258320827, 'Костюм с\u00a0палаццо, серый меланж', '4 653 ₽'], [338491990, 'Сарафан макси, бежевый', '1 984 ₽'], [994690306, 'Сарафан на бретелях, розовый', '3 724 ₽']];
  var cur = -1, big = $('#big'), token = 0;
  var btn = T.map(function (t, i) {
    var li = document.createElement('li'), b = document.createElement('button'), im = new Image();
    b.setAttribute('aria-label', t[1] + ', ' + t[2]); im.src = 'img/f' + t[0] + '.webp'; im.alt = ''; if (t[0] === 994690306) im.className = 'short'; b.appendChild(im);
    b.addEventListener('click', function () { show(i); });
    b.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') show(i); });
    li.appendChild(b); $('#line').appendChild(li); return b;
  });
  function show(i) {
    i = (i + T.length) % T.length; if (i === cur) return; cur = i; var t = T[i], mine = ++token, src = 'img/f' + t[0] + '.webp';
    btn.forEach(function (b, n) { if (n === i) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
    $('#name').textContent = t[1]; $('#price').textContent = t[2]; $('#buy').href = 'https://www.wildberries.ru/catalog/' + t[0] + '/detail.aspx';
    if (big.getAttribute('src') === src) return;
    var n = new Image(); big.classList.add('out');
    n.onload = n.onerror = function () { setTimeout(function () { if (mine === token) { big.src = src; big.classList.remove('out'); } }, 240); }; n.src = src;
  }
  document.querySelectorAll('[data-step]').forEach(function (b) { b.addEventListener('click', function () { show(cur + +b.dataset.step); }); });
  var sx = null, one = $('.one');
  one.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
  one.addEventListener('touchend', function (e) { var d = e.changedTouches[0].clientX - sx; if (Math.abs(d) > 40) show(cur + (d < 0 ? 1 : -1)); }, { passive: true });
  addEventListener('keydown', function (e) { if (document.body.dataset.page !== 'things') return; if (e.key === 'ArrowRight') show(cur + 1); if (e.key === 'ArrowLeft') show(cur - 1); });
  function route() {
    var id = location.hash.slice(1); if (id !== 'things' && id !== 'stylist') id = 'home';
    document.body.dataset.page = id;
    document.querySelectorAll('.page').forEach(function (p) { p.classList.toggle('on', p.dataset.page === id); });
    document.querySelectorAll('header a').forEach(function (a) { if (a.hash === '#' + id) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    $('meta[name=theme-color]').content = id === 'stylist' ? '#2e3231' : '#a3a3a3';
  }
  addEventListener('hashchange', route); show(4); route();
})();
