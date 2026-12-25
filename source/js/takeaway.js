/* Lista per l'asporto, dimostrativa. Resta in memoria: niente salvataggi, invii o pagamenti. */
(function () {
  var L = window.LBN, R = window.LBN_R, C = window.LBN_CONFIG, X = C.takeaway, $ = L.$, e = R.esc; if (!X.enabled) return;
  var cart = [], st = { step: 'list', day: '', time: '', note: '', err: '' }, box = $('#take'), fab = $('#fab');
  var count = function () { return cart.reduce(function (a, c) { return a + c.n; }, 0); }, nm = function (c) { return L.dish(c.id).name[L.lang]; };
  L.cart = function () { return cart.map(function (c) { return { id: c.id, n: c.n }; }); };
  function badge(p) { var n = count(); fab.hidden = !n; $('#fab-n').textContent = n; fab.setAttribute('aria-label', L.t('take.open', { n: n })); if (p) { fab.classList.remove('pop'); void fab.offsetWidth; fab.classList.add('pop'); } }
  function days() { var o = [], d = L.now().date; for (var i = 0; i < X.maxDaysAhead; i++) { if (L.usable(d, X.stepMinutes)) o.push(d); d = L.addDays(d, 1); } return o; }
  function total() { return C.menu.pricesConfirmed ? '<p class="tot"><span>' + e(L.t('take.total')) + '</span><b>' + R.price(cart.reduce(function (a, c) { return a + c.n * L.dish(c.id).price; }, 0), L.lang) + '</b></p>' : '<p class="hint">' + e(L.t('take.nototal')) + '</p>'; }
  function draw() {
    var h = '', t = L.t;
    if (!cart.length && st.step !== 'done') { st.step = 'list'; h = '<div class="empty"><span class="empty__i">' + R.icon('bag') + '</span><p class="empty__t">' + e(t('take.empty')) + '</p><p>' + e(t('take.empty.hint')) + '</p><a class="btn blue" href="#menu" data-close>' + e(t('take.browse')) + '</a></div>'; }
    else if (st.step === 'list') {
      h = '<ul class="cart">' + cart.map(function (c) { var n = nm(c); return '<li><div><b>' + e(n) + '</b><span>' + R.price(L.dish(c.id).price, L.lang) + '</span></div><div class="step" role="group" aria-label="' + e(t('take.qty', { x: n })) + '"><button type="button" data-q="-1" data-id="' + c.id + '" aria-label="' + e(t('take.less', { x: n })) + '">' + R.icon('minus') + '</button><output>' + c.n + '</output><button type="button" data-q="1" data-id="' + c.id + '" aria-label="' + e(t('take.more', { x: n })) + '"' + (c.n >= X.maxQuantity ? ' disabled' : '') + '>' + R.icon('plus') + '</button></div><button class="rm" type="button" data-rm="' + c.id + '" aria-label="' + e(t('take.remove', { x: n })) + '">' + R.icon('x') + '</button></li>'; }).join('') + '</ul>' + total() +
        '<form id="take-f" novalidate><div class="two"><div class="f"><label for="t-day">' + e(t('take.day')) + '</label><select id="t-day">' + days().map(function (d) { return '<option value="' + d + '">' + L.fdate(d, { weekday: 'short', day: 'numeric', month: 'long' }) + '</option>'; }).join('') + '</select></div><div class="f' + (st.err ? ' bad' : '') + '"><label for="t-time">' + e(t('take.time')) + '</label><select id="t-time" required aria-invalid="' + !!st.err + '"' + (st.err ? ' aria-describedby="t-err"' : '') + '></select><p class="err" id="t-err" role="alert"' + (st.err ? '' : ' hidden') + '>' + (st.err ? e(t(st.err)) : '') + '</p></div></div><p class="hint">' + e(t('take.time.hint')) + '</p><div class="f"><label for="t-note"><span>' + e(t('take.note')) + '</span> <em>' + e(t('res.optional')) + '</em></label><textarea id="t-note" rows="2" maxlength="300"></textarea></div><p class="draft">' + e(t('menu.allergy')) + '</p><button class="btn red wide" type="submit">' + e(t('take.next')) + '</button></form>';
    } else {
      var rows = '<ul class="cart ro">' + cart.map(function (c) { return '<li><b>' + c.n + ' ×</b> <span>' + e(nm(c)) + '</span></li>'; }).join('') + '</ul><dl><div><dt>' + e(t('take.day')) + '</dt><dd>' + L.fdate(st.day) + '</dd></div><div><dt>' + e(t('take.time')) + '</dt><dd>' + e(t('res.clock', { t: st.time })) + '</dd></div>' + (st.note ? '<div><dt>' + e(t('take.note')) + '</dt><dd>' + e(st.note) + '</dd></div>' : '') + '</dl>';
      h = st.step === 'sum' ? '<div class="sum"><h3 tabindex="-1">' + e(t('take.sum')) + '</h3>' + rows + total() + '<p class="draft">' + e(t('menu.allergy')) + '</p><div class="cta"><button class="btn red" type="button" data-t="send">' + e(t('res.send')) + '</button><button class="btn line" type="button" data-t="edit">' + e(t('res.edit')) + '</button></div></div>'
        : '<div class="sum"><span class="ok">' + R.icon('check') + '</span><h3 tabindex="-1">' + e(t('take.done.title')) + '</h3><p class="final" role="status">' + e(t('take.done')) + '</p>' + rows + '<div class="cta"><button class="btn line" type="button" data-t="new">' + e(t('res.again')) + '</button></div></div>';
    }
    box.innerHTML = h;
    var d = $('#t-day'); if (d) { if (st.day && days().indexOf(st.day) >= 0) d.value = st.day; else st.day = d.value; var ti = $('#t-time'); L.fillTimes(ti, st.day, X.stepMinutes); ti.value = st.time; if (ti.selectedIndex < 0) { ti.value = ''; st.time = ''; } $('#t-note').value = st.note; }
  }
  L.addToCart = function (id) { var d = L.dish(id); if (!d || d.status !== 'card') return; var c = cart.find(function (c) { return c.id === id; }); if (c) c.n = Math.min(X.maxQuantity, c.n + 1); else cart.push({ id: id, n: 1 }); if (st.step === 'done') st.step = 'list'; badge(true); draw(); L.toast(L.t('menu.added', { x: d.name[L.lang] })); };
  document.addEventListener('click', function (ev) { var b = ev.target.closest('[data-add]'); if (b) L.addToCart(b.getAttribute('data-add')); });
  box.addEventListener('click', function (ev) {
    var q = ev.target.closest('[data-q]'), r = ev.target.closest('[data-rm]'), a = ev.target.closest('[data-t]'), id, k;
    if (q) { id = q.getAttribute('data-id'); k = q.getAttribute('data-q'); var c = cart.find(function (c) { return c.id === id; }); c.n = Math.min(X.maxQuantity, c.n + +k); if (c.n < 1) cart.splice(cart.indexOf(c), 1); badge(); draw(); var b = $('[data-q="' + k + '"][data-id="' + id + '"]', box); if (b && !b.disabled) b.focus(); else $('#d-take .x').focus(); }
    if (r) { cart = cart.filter(function (c) { return c.id !== r.getAttribute('data-rm'); }); badge(); draw(); $('#d-take .x').focus(); }
    if (a) { a = a.getAttribute('data-t'); if (a === 'edit') st.step = 'list'; if (a === 'send') st.step = 'done'; if (a === 'new') { cart = []; st = { step: 'list', day: '', time: '', note: '', err: '' }; badge(); } draw(); head(); }
  });
  function head() { $('#d-take').scrollTop = 0; var h = $('h3[tabindex]', box); if (h) h.focus(); else $('#d-take .x').focus(); }
  box.addEventListener('input', function (ev) { var i = ev.target; if (i.id === 't-note') st.note = i.value; if (i.id === 't-time') { st.time = i.value; if (st.err && st.time) { st.err = ''; i.closest('.f').classList.remove('bad'); $('#t-err').hidden = true; i.setAttribute('aria-invalid', 'false'); } } if (i.id === 't-day') { st.day = i.value; L.fillTimes($('#t-time'), st.day, X.stepMinutes); st.time = $('#t-time').value; } });
  box.addEventListener('submit', function (ev) { ev.preventDefault(); if (!st.time) { st.err = 'err.time'; draw(); $('#t-time').focus(); return; } st.err = ''; st.step = 'sum'; draw(); head(); });
  L.onLang(function () { badge(); draw(); });
})();
