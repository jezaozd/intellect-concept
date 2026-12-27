/* The site exactly as she saw it: every "start over" returns here. */
window.DEFAULTS = {
  v: 1, brand: 'INTELLECT', owner: 'Виктория Миносян',
  theme: { ink: '#121312', paper: '#fbfbfa', display: 'noto', body: 'golos' },
  pages: [
    { id: 'home', kind: 'home', title: 'Главная', wall: 'lib:studio', her: 'lib:her', note: 'Концепт, не официальный сайт',
      b1: { label: 'Личный стилист', href: '#stylist' }, b2: { label: 'Смотреть вещи', href: '#things' } },
    { id: 'things', kind: 'things', title: 'Вещи', wall: 'lib:floor', note: 'Концепт, не официальный сайт. Цены на 24 декабря 2026',
      b1: { label: 'Весь бренд', href: 'https://www.wildberries.ru/brands/311513307-intellect-brand' }, b2: { label: 'Купить на Wildberries', href: '' } },
    { id: 'stylist', kind: 'stylist', title: 'Стилист', wall: 'lib:chair', dark: true,
      note: 'Концепт, не официальный сайт. Фото из Instagram Виктории Миносян и карточек Wildberries',
      b1: { label: 'Instagram', href: 'https://www.instagram.com/viktoriyaminosyan_/' }, b2: { label: 'Написать Виктории', href: 'https://ig.me/m/viktoriyaminosyan_' } }
  ],
  t: {
    'home.title': 'INTELLECT', 'home.cover': 'Потому что интеллект\u00a0— это очень красиво', 'home.who': 'Женская одежда и\u00a0личный стилист',
    'stylist.title': 'Личный стилист', 'stylist.text': 'Виктория Миносян едет с\u00a0вами и\u00a0помогает подобрать одежду. Напишите ей, что вы ищете.'
  },
  products: [[398571300, 'Топ и юбка, белый', '2 346 ₽'], [399271072, 'Топ и юбка, лимонный', '3 472 ₽'], [399275341, 'Топ и юбка, карамель', '2 346 ₽'], [338489820, 'Сарафан макси, шоколад', '1 746 ₽'], [530901975, 'Вязаное платье, баклажан', '3 233 ₽'], [2117314016, 'Атласный костюм с\u00a0юбкой макси', '6 030 ₽'], [493981278, 'Платье-трансформер, оливковое', '3 111 ₽'], [2258320827, 'Костюм с\u00a0палаццо, серый меланж', '4 653 ₽'], [338491990, 'Сарафан макси, бежевый', '1 984 ₽'], [994690306, 'Сарафан на бретелях, розовый', '3 724 ₽']]
    .map(function (t) { return { id: 'p' + t[0], name: t[1], price: t[2], link: 'https://www.wildberries.ru/catalog/' + t[0] + '/detail.aspx', img: 'lib:f' + t[0], h: t[0] === 994690306 ? 95 : 100 }; }),
  current: 'p530901975',
  contact: 'https://ig.me/m/viktoriyaminosyan_',
  extras: [],
  st: { 'home.wall': { dim: 0.93 } },
  pos: { phone: {}, wide: {} }
};
