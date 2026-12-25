/* Menu digitale: categorie, ricerca, filtri, due viste, dettaglio */
(function () {
  var L = window.LBN, R = window.LBN_R, M = window.LBN_MENU, C = window.LBN_CONFIG, IMG = window.LBN_IMG, $ = L.$, $$ = L.$$;
  var st = L.menuState = { view: C.menu.defaultView, q: '', cat: '', ing: '', onlyPrice: false }, box = $('#menu-list'), LI = { de: 0, it: 1, en: 2 };
  function draw(anim) {
    var r = R.menu(M, C, IMG, st, L.lang, window.LBN_I18N[L.lang]);
    box.innerHTML = r.html; box.className = 'paper v-' + st.view + (anim ? ' in' : '');
    if (anim) { void box.offsetWidth; box.classList.add('go'); }
    $('#count').textContent = L.t(r.n === 1 ? 'menu.count1' : 'menu.count', { n: r.n });
  }
  function cats() { $$('#catnav button').forEach(function (b) { var c = M.categories.find(function (c) { return c.id === b.getAttribute('data-cat'); }); if (c) b.textContent = c.name[L.lang]; b.setAttribute('aria-pressed', String(b.getAttribute('data-cat') === st.cat)); }); }
  function ings() {
    var used = {}; M.dishes.forEach(function (d) { d.ingredients.forEach(function (i) { used[i] = 1; }); });
    var o = Object.keys(used).map(function (i) { return [i, M.ingredients[i][LI[L.lang]]]; }).sort(function (a, b) { return a[1].localeCompare(b[1], L.lang); });
    $('#ing').innerHTML = '<option value="">' + L.t('menu.ingredient.any') + '</option>' + o.map(function (x) { return '<option value="' + x[0] + '">' + R.esc(x[1]) + '</option>'; }).join(''); $('#ing').value = st.ing;
  }
  function toTop() { var y = $('#tools').getBoundingClientRect(), p = box.getBoundingClientRect().top; if (p < 0) window.scrollTo({ top: window.scrollY + p - y.height - $('#hd').offsetHeight - 24, behavior: 'auto' }); }
  $('#catnav').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return; st.cat = b.getAttribute('data-cat'); cats(); draw(true); toTop();
    var n = $('#catnav'); n.scrollTo({ left: b.offsetLeft - n.clientWidth / 2 + b.offsetWidth / 2, behavior: L.motion ? 'smooth' : 'auto' });
  });
  $('#q').addEventListener('input', function () { st.q = this.value; if (st.q && st.cat) { st.cat = ''; cats(); } draw(); });
  $('#ing').addEventListener('change', function () { st.ing = this.value; draw(true); });
  $('#onlyprice').addEventListener('change', function () { st.onlyPrice = this.checked; draw(true); });
  $$('input[name=view]').forEach(function (i) { i.addEventListener('change', function () { st.view = this.value; draw(true); toTop(); }); });
  function reset() { st.q = st.cat = st.ing = ''; st.onlyPrice = false; $('#q').value = ''; $('#ing').value = ''; $('#onlyprice').checked = false; cats(); draw(true); $('#q').focus(); }

  var cur = null;
  function detail() {
    if (!cur) return; var d = L.dish(cur), t = L.t, e = R.esc, l = L.lang, card = d.status === 'card';
    var list = function (a, names) { return a && a.length ? '<ul class="tags">' + a.map(function (n) { return '<li>' + e(names[n - 1]) + '</li>'; }).join('') + '</ul>' : '<p class="miss">' + e(t('dish.missing')) + '</p>'; };
    $('#dish').innerHTML = '<button class="x" type="button" data-close aria-label="' + e(t('close')) + '">' + R.icon('x') + '</button>' +
      (d.image ? '<figure>' + R.img(IMG, d.image, '(min-width:760px) 420px, 100vw', d.name[l], {}).replace('loading="lazy"', '') + '<figcaption>' + e(t('photo.' + d.imageType)) + '</figcaption></figure>' : '') +
      '<div class="dish__t"><p class="kick">' + e(M.categories.find(function (c) { return c.id === d.category; }).name[l]) + '</p><h2 id="dish-h">' + e(d.name[l]) + '</h2>' +
      (d.description[l] ? '<p class="lead">' + e(d.description[l]) + '</p>' : '') + '<p class="dish__p">' + (d.price != null ? R.price(d.price, l) : e(t('menu.noprice'))) + '</p>' +
      (d.ingredients.length ? '<h3>' + e(t('dish.ingredients')) + '</h3><ul class="tags">' + d.ingredients.map(function (i) { return '<li>' + e(M.ingredients[i][LI[l]]) + '</li>'; }).join('') + '</ul>' : '') +
      '<div class="two"><div><h3>' + e(t('dish.allergens')) + '</h3>' + list(d.allergens, window.LBN_I18N[l]._allergens) + '</div><div><h3>' + e(t('dish.additives')) + '</h3>' + list(d.additives, window.LBN_I18N[l]._additives) + '</div></div>' +
      '<p class="src">' + e(t(card ? 'dish.src.card' : 'dish.src.reported')) + '</p>' +
      (card && C.takeaway.enabled ? '<button class="btn red wide" type="button" data-add="' + d.id + '" data-close>' + R.icon('plus') + '<span>' + e(t('dish.add')) + '</span></button>' : '') + '</div>';
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-dish]'); if (b) { cur = b.getAttribute('data-dish'); detail(); $('#d-dish').classList.toggle('noimg', !L.dish(cur).image); L.openDlg('d-dish'); $('#d-dish').scrollTop = 0; }
    if (e.target.closest('[data-reset]')) reset();
  });
  L.onLang(function () { cats(); ings(); draw(); detail(); });
})();
