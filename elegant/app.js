(function () {
  var $ = function (s) { return document.querySelector(s); };
  var T = [[530901975, 'Вязаное платье, баклажан', '3 233 ₽'], [2117314016, 'Атласный костюм с юбкой макси', '6 030 ₽'], [2258320827, 'Костюм с палаццо, серый меланж', '4 653 ₽'], [493981278, 'Платье-трансформер, оливковое', '3 111 ₽'], [994690306, 'Сарафан на бретелях, розовый', '3 724 ₽'], [399271072, 'Топ и юбка, лимонный', '3 472 ₽'], [398571300, 'Топ и юбка, белый', '2 346 ₽'], [399275341, 'Топ и юбка, карамель', '2 346 ₽'], [338491990, 'Сарафан макси, бежевый', '1 984 ₽'], [338489820, 'Сарафан макси, шоколад', '1 746 ₽']];
  var cur = 0, photo = $('#photo'), token = 0;
  var rows = T.map(function (t, i) {
    var li = document.createElement('li'), b = document.createElement('button');
    b.innerHTML = '<span>' + t[1] + '</span><span>' + t[2] + '</span>';
    b.addEventListener('click', function () { show(i); });
    li.appendChild(b); $('#list').appendChild(li); return b;
  });
  function show(i) {
    cur = (i + T.length) % T.length; var t = T[cur], mine = ++token, next = new Image();
    rows.forEach(function (b, n) { if (n === cur) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
    $('#name').textContent = t[1]; $('#price').textContent = t[2];
    $('#buy').href = 'https://www.wildberries.ru/catalog/' + t[0] + '/detail.aspx';
    var src = 'img/w' + t[0] + '.webp'; if (photo.getAttribute('src') === src) return;
    photo.classList.add('out');
    next.onload = next.onerror = function () { setTimeout(function () { if (mine !== token) return; photo.src = src; photo.alt = t[1]; photo.classList.remove('out'); }, 200); };
    next.src = src;
  }
  document.querySelectorAll('[data-step]').forEach(function (b) { b.addEventListener('click', function () { show(cur + +b.dataset.step); }); });
  addEventListener('keydown', function (e) { if (location.hash !== '#things') return; if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); show(cur + 1); } if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); show(cur - 1); } });
  function route() {
    var id = ['home', 'things', 'stylist'].indexOf(location.hash.slice(1)) < 0 ? 'home' : location.hash.slice(1);
    document.querySelectorAll('.page').forEach(function (p) { p.classList.toggle('on', p.id === id); });
    document.querySelectorAll('nav a').forEach(function (a) { if (a.hash === '#' + id) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  }
  /* the ids would make the browser jump; the pages never move */
  addEventListener('hashchange', function () { route(); scrollTo(0, 0); document.querySelector('main').scrollTop = 0; });
  show(0); route();
})();
