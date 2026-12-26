/* Richiesta tavolo: invio al backend, ricevuta solo dopo il salvataggio confermato dal server */
(function () {
  var L = window.LBN, R = window.LBN_R, C = window.LBN_CONFIG, $ = L.$, $$ = L.$$, X = C.reservation, e = R.esc;
  if (!X.enabled) { $('#table').hidden = true; return; }
  var form = $('#res-form'), sum = $('#res-sum'), cal = $('#cal'), st = { date: '', guests: 2, month: L.now().date.slice(0, 7), focus: '', step: 'form' }, errs = {};
  var api = new window.LBN_API.Api(C.api), sending = false, requestKey = '', requestFingerprint = '', receipt = null, availabilityEpoch = 0;
  var live = function () { return C.api.MODE === 'production' && C.api.PUBLIC_BOOKING_ENABLED && !C.demo; };
  var off = function (sel, n) { sel.disabled = true; sel.value = ''; n.hidden = false; n.textContent = L.t('res.live.off'); };
  var last = function () { return L.addDays(L.now().date, X.maxDaysAhead); };
  var ok = function (d) { return d <= last() && L.usable(d, X.stepMinutes); };
  function shift(m, n) { var a = m.split('-'), d = new Date(Date.UTC(+a[0], a[1] - 1 + n, 1)); return L.iso(d).slice(0, 7); }
  function drawCal(focus) {
    var y = +st.month.slice(0, 4), m = +st.month.slice(5) - 1, first = new Date(Date.UTC(y, m, 1)), days = new Date(Date.UTC(y, m + 1, 0)).getUTCDate(), off = (first.getUTCDay() + 6) % 7, now = L.now().date, h = '', i;
    var wd = [0, 1, 2, 3, 4, 5, 6].map(function (i) { var d = new Date(Date.UTC(2026, 1, 2 + i)); return '<th scope="col"><span aria-hidden="true">' + R.dtf(L.locale(), { weekday: 'short', timeZone: 'UTC' }).format(d).replace('.', '').slice(0, 2) + '</span><span class="vh">' + R.dtf(L.locale(), { weekday: 'long', timeZone: 'UTC' }).format(d) + '</span></th>'; }).join('');
    var inM = st.focus && st.focus.slice(0, 7) === st.month && ok(st.focus) ? st.focus : st.date && st.date.slice(0, 7) === st.month ? st.date : '';
    if (!inM) for (i = 1; i <= days; i++) { var c = st.month + '-' + (i < 10 ? '0' : '') + i; if (ok(c)) { inM = c; break; } }
    for (i = 0; i < off; i++) h += '<td></td>';
    for (i = 1; i <= days; i++) {
      var d = st.month + '-' + (i < 10 ? '0' : '') + i, can = ok(d), shut = !L.open(d);
      h += '<td><button type="button" data-d="' + d + '"' + (can ? '' : ' aria-disabled="true"') + ' tabindex="' + (d === inM ? 0 : -1) + '"' + (d === st.date ? ' aria-pressed="true"' : ' aria-pressed="false"') + (d === now ? ' aria-current="date"' : '') + ' class="' + (shut ? 'shut' : '') + '" aria-label="' + L.fdate(d) + (shut ? ', ' + e(L.t('res.closedday')) : '') + '">' + i + '</button></td>';
      if ((off + i) % 7 === 0) h += '</tr><tr>';
    }
    cal.innerHTML = '<div class="cal__h"><button type="button" data-m="-1" aria-label="' + e(L.t('res.prevm')) + '"' + (st.month <= now.slice(0, 7) ? ' disabled' : '') + '>' + R.icon('left') + '</button><p id="cal-m" aria-live="polite">' + R.dtf(L.locale(), { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(first) + '</p><button type="button" data-m="1" aria-label="' + e(L.t('res.nextm')) + '"' + (st.month >= last().slice(0, 7) ? ' disabled' : '') + '>' + R.icon('right') + '</button></div><table aria-labelledby="cal-l cal-m" aria-describedby="cal-h"><thead><tr>' + wd + '</tr></thead><tbody><tr>' + h + '</tr></tbody></table>';
    if (focus) { var b = $('[data-d="' + focus + '"]', cal); if (b) b.focus(); }
  }
  async function times() {
    L.fillTimes($('#r-time'), st.date, X.stepMinutes); var h = st.date && L.open(st.date), n = $('#time-h'); n.hidden = !h; if (h) n.textContent = L.t('res.time.hint', { a: h[0], b: h[1] });
    var epoch = ++availabilityEpoch;
    var sel = $('#r-time'), previous = sel.value;
    if (!st.date) return;
    if (!live()) { off(sel, n); return; }
    sel.disabled = true;
    try {
      var response = await api.availability(st.date, st.guests);
      if (epoch !== availabilityEpoch) return;
      if (response.publicBookingEnabled === false) { off(sel, n); return; }
      if (!Array.isArray(response.slots)) throw new window.LBN_API.ApiError('response');
      var allowed = response.slots.filter(function (slot) { return slot.available === true; }).map(function (slot) { return slot.time; });
      Array.from(sel.options).forEach(function (option) { if (option.value && allowed.indexOf(option.value) < 0) option.remove(); });
      sel.disabled = sel.options.length <= 1; sel.value = allowed.indexOf(previous) >= 0 ? previous : '';
      n.hidden = false; n.textContent = sel.disabled ? L.t('res.api.conflict') : L.t('res.live.hint');
    } catch (error) { if (epoch !== availabilityEpoch) return; sel.disabled = true; n.hidden = false; n.textContent = L.t('res.live.error') + ' ' + L.t('res.api.server'); }

  }
  function pick(d) { if (!ok(d)) return; st.date = st.focus = d; drawCal(d); times(); clear('date'); }
  cal.addEventListener('click', function (ev) {
    var m = ev.target.closest('[data-m]'), d = ev.target.closest('[data-d]');
    if (m) { var k = m.getAttribute('data-m'); st.month = shift(st.month, +k); st.focus = ''; drawCal(); var b = $('[data-m="' + k + '"]', cal); (b.disabled ? $('[tabindex="0"]', cal) : b).focus(); }
    if (d) pick(d.getAttribute('data-d'));
  });
  cal.addEventListener('keydown', function (ev) {
    var b = ev.target.closest('[data-d]'); if (!b) return; var n = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[ev.key], d = b.getAttribute('data-d');
    if (ev.key === 'Home') n = -((L.utc(d).getUTCDay() + 6) % 7); if (ev.key === 'End') n = 6 - (L.utc(d).getUTCDay() + 6) % 7;
    if (ev.key === 'PageUp' || ev.key === 'PageDown') n = ev.key === 'PageUp' ? -28 : 28;
    if (n == null) return; ev.preventDefault(); var t = L.addDays(d, n), s = n < 0 ? -1 : 1, g = 0;
    while (!ok(t) && g++ < 14 && t >= L.now().date && t <= last()) t = L.addDays(t, s);
    if (!ok(t)) return; st.focus = t; st.month = t.slice(0, 7); drawCal(t);
  });
  $$('[data-g]', form).forEach(function (b) { b.addEventListener('click', function () { st.guests = Math.min(X.maxGuests, Math.max(1, st.guests + +b.getAttribute('data-g'))); guests(); if (live()) times(); }); });
  function guests() { $('#r-guests').textContent = st.guests; var b = $$('[data-g]', form); b[0].disabled = st.guests <= 1; b[1].disabled = st.guests >= X.maxGuests; }

  var val = function (n) { return (form.elements[n] && form.elements[n].value || '').trim(); };
  var rules = {
    date: function () { return st.date && ok(st.date) ? '' : 'err.date'; }, time: function () { return val('time') ? '' : 'err.time'; },
    name: function () { return val('name').length >= 2 ? '' : 'err.name'; },
    tel: function () { var v = val('tel'); return /^\+?[\d\s()\/.-]+$/.test(v) && v.replace(/\D/g, '').length >= 6 ? '' : 'err.tel'; },
    email: function () { var v = val('email'); return !v || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? '' : 'err.email'; }
  };
  function show(k) { var f = $('[data-f="' + k + '"]', form), m = $('#e-' + k), i = f.querySelector('input,select'); f.classList.toggle('bad', !!errs[k]); m.hidden = !errs[k]; m.textContent = errs[k] ? L.t(errs[k]) : ''; if (i) { i.setAttribute('aria-invalid', String(!!errs[k])); if (errs[k]) i.setAttribute('aria-describedby', m.id); else i.removeAttribute('aria-describedby'); } }
  function clear(k) { if (errs[k] && !rules[k]()) { delete errs[k]; show(k); if (!Object.keys(errs).length) $('#res-err').hidden = true; } }
  form.addEventListener('input', function (ev) { if (rules[ev.target.name]) clear(ev.target.name); });
  form.addEventListener('submit', function (ev) {
    ev.preventDefault(); errs = {}; Object.keys(rules).forEach(function (k) { var m = rules[k](); if (m) errs[k] = m; show(k); });
    var bad = Object.keys(errs), box = $('#res-err'); box.hidden = !bad.length;
    if (bad.length) { box.textContent = L.t('err.summary'); var f = bad[0] === 'date' ? $('[tabindex="0"]', cal) : form.elements[bad[0]]; f.focus({ preventScroll: true }); $('[data-f="' + bad[0] + '"]', form).scrollIntoView({ block: 'center', behavior: L.motion ? 'smooth' : 'auto' }); return; }
    st.step = 'sum'; render(true);
  });
  function seat() { var s = form.querySelector('input[name=seat]:checked'); return s ? L.t('res.seat.' + s.value) : ''; }
  function rows() {
    var r = [['res.date', L.fdate(st.date)], ['res.time', L.t('res.clock', { t: val('time') })], ['res.guests', L.t(st.guests === 1 ? 'res.guests1' : 'res.guestsn', { n: st.guests })]];
    if (seat()) r.push(['res.seat', seat()]); r.push(['res.name', val('name')], ['res.tel', val('tel')]); if (val('email')) r.push(['res.email', val('email')]); if (val('notes')) r.push(['res.notes', val('notes')]);
    return '<dl>' + r.map(function (x) { return '<div><dt>' + e(L.t(x[0])) + '</dt><dd>' + e(x[1]) + '</dd></div>'; }).join('') + '</dl>';
  }
  function render(focus) {
    form.hidden = st.step !== 'form'; sum.hidden = st.step === 'form';
    if (st.step === 'sum') sum.innerHTML = '<h3>' + e(L.t('res.sum')) + '</h3>' + rows() + '<p class="hint">' + e(L.t('res.live.hint')) + '</p><div class="cta"><button class="btn red" type="button" data-r="send">' + e(L.t('res.live.send')) + '</button><button class="btn line" type="button" data-r="edit">' + e(L.t('res.edit')) + '</button></div>';
    if (st.step === 'done' && receipt) sum.innerHTML = '<span class="ok">' + R.icon('check') + '</span><h3>' + e(L.t('res.live.title')) + '</h3><p class="final" role="status">' + e(L.t(receipt.status === 'confirmed' ? 'res.live.confirmed' : 'res.live.pending')) + ' · ' + e(receipt.reference) + '</p>' + rows() + '<div class="cta"><button class="btn line" type="button" data-r="new">' + e(L.t('res.again')) + '</button></div>';
    if (focus) { (st.step === 'form' ? $('#r-time') : sum).focus({ preventScroll: true }); $('#res-card').scrollIntoView({ block: 'start', behavior: L.motion ? 'smooth' : 'auto' }); }
  }
  sum.addEventListener('click', async function (ev) {
    var b = ev.target.closest('[data-r]'); if (!b) return; var a = b.getAttribute('data-r');
    if (sending) return;
    if (a === 'edit') st.step = 'form';
    if (a === 'send') {
      if (!live()) return;
      var seatValue = form.querySelector('input[name=seat]:checked');
      var payload = { customer: { name: val('name'), phone: val('tel'), email: val('email') || null }, date: st.date, time: val('time'), partySize: st.guests, seatingPreference: !seatValue ? 'any' : seatValue.value === 'inside' ? 'indoor' : seatValue.value, notes: val('notes'), locale: L.lang, source: 'website' };
      var fingerprint = JSON.stringify(payload);
      if (fingerprint !== requestFingerprint) { requestFingerprint = fingerprint; requestKey = crypto.randomUUID(); }
      sending = true; sum.setAttribute('aria-busy', 'true'); sum.querySelectorAll('button').forEach(function (x) { x.disabled = true; });
      var oldError = sum.querySelector('[data-api-error]'); if (oldError) oldError.remove();
      try {
        var result = await api.createReservation(payload, requestKey);
        if (!result.reservation || !result.reservation.id || !result.reservation.reference || ['pending', 'confirmed'].indexOf(result.reservation.status) < 0) throw new window.LBN_API.ApiError('response');
        receipt = result.reservation; st.step = 'done';
      } catch (error) {
        var message = document.createElement('p'); message.className = 'err'; message.dataset.apiError = ''; message.setAttribute('role', 'alert');
        message.textContent = L.t('res.live.error') + ' ' + L.t('res.api.' + (['validation','conflict','rate','timeout','network'].indexOf(error.code) >= 0 ? error.code : 'server')); sum.appendChild(message);
        return;
      } finally { sending = false; sum.removeAttribute('aria-busy'); sum.querySelectorAll('button').forEach(function (x) { x.disabled = false; }); }
    }
    if (a === 'new') { receipt = null; requestKey = ''; requestFingerprint = ''; form.reset(); st.date = st.focus = ''; st.guests = 2; st.month = L.now().date.slice(0, 7); st.step = 'form'; errs = {}; drawCal(); times(); guests(); }
    render(true);
  });
  L.onLang(function () { if (sending) return; drawCal(); times(); guests(); Object.keys(errs).forEach(show); if (!$('#res-err').hidden) $('#res-err').textContent = L.t('err.summary'); render(); });
})();
