/* Stato, lingua, date, finestre di dialogo */
(function () {
  var C = window.LBN_CONFIG, D = window.LBN_I18N, R = window.LBN_R, L = window.LBN = { hooks: [] };
  var langs = C.languages.filter(function (l) { return D[l]; });
  L.$ = function (s, r) { return (r || document).querySelector(s); };
  L.$$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  R.base = (window.LBN_BASE || '') + 'assets/images/';
  if (window.LBN_INLINE) { /* versione standalone: immagini incluse nello script */
    R.inline = {}; Object.keys(window.LBN_IMG).forEach(function (k) { window.LBN_IMG[k].sizes.forEach(function (s) { R.inline[s[0]] = window.LBN_INLINE[k]; }); });
    L.$$('img[data-img]').forEach(function (i) { i.src = window.LBN_INLINE[i.getAttribute('data-img')]; });
  }
  var store = { get: function (k) { try { return localStorage.getItem('lbn-' + k); } catch (e) { return null; } }, set: function (k, v) { try { localStorage.setItem('lbn-' + k, v); } catch (e) { } } };
  L.store = store;
  L.t = function (k, v) { var s = D[L.lang][k]; return v ? R.fmt(s, v) : s; };
  L.onLang = function (f) { L.hooks.push(f); };

  /* La lingua iniziale è sempre quella di configurazione (tedesco), salvo una scelta precedente del visitatore. */
  L.setLang = function (l, byUser) {
    if (langs.indexOf(l) < 0) l = langs[0];
    L.lang = l; var t = D[l], el = document.documentElement, same = !L.booted && el.lang === l; L.booted = true; L.fresh = same; el.lang = l; /* same: l'HTML è già in questa lingua */
    if (byUser && C.rememberLanguage) store.set('lang', l);
    if (!same) {
    L.$$('[data-i18n]').forEach(function (n) { n.textContent = t[n.getAttribute('data-i18n')]; });
    L.$$('[data-i18n-label]').forEach(function (n) { var x = n.getAttribute('data-x'); n.setAttribute('aria-label', R.fmt(t[n.getAttribute('data-i18n-label')], { x: x ? t[x] : '' })); });
    L.$$('[data-i18n-ph]').forEach(function (n) { n.placeholder = t[n.getAttribute('data-i18n-ph')]; });
    L.$$('[data-i18n-alt]').forEach(function (n) { n.alt = t[n.getAttribute('data-i18n-alt')]; });
    }
    L.$$('[data-lang]').forEach(function (n) { n.checked = n.value === l; });
    L.$$('[data-langcode]').forEach(function (n) { n.textContent = l.toUpperCase(); });
    L.$$('[data-price]').forEach(function (n) { n.textContent = R.price(L.dish(n.getAttribute('data-price')).price, l); });
    document.title = t['meta.title']; var m = L.$('meta[name=description]'); if (m) m.content = t['meta.desc'];
    [['#alg', '_allergens'], ['#adt', '_additives']].forEach(function (p) { L.$$(p[0] + ' li').forEach(function (n, i) { n.textContent = t[p[1]][i]; }); });
    if (same) L.hooks.forEach(function (f, i) { setTimeout(function () { if (L.lang === l && L.fresh) f(l); }, i * 12); }); /* avvio: un compito breve alla volta */
    else L.hooks.forEach(function (f) { f(l); });
    if (byUser) L.toast(t['set.changed']);
  };
  L.dish = function (id) { return window.LBN_MENU.dishes.find(function (d) { return d.id === id; }); };

  /* Date nel fuso del ristorante. Una data è una stringa AAAA-MM-GG. */
  var TZ = C.hours.timeZone, pad = function (n) { return (n < 10 ? '0' : '') + n; };
  var nc = null, nk = -1; L.now = function () { var k = Math.floor(Date.now() / 15000); if (k === nk) return nc; nk = k; var p = {}; R.dtf('en-GB', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).forEach(function (x) { p[x.type] = x.value; }); return nc = { date: p.year + '-' + p.month + '-' + p.day, min: +p.hour * 60 + +p.minute }; };
  L.utc = function (s) { var a = s.split('-'); return new Date(Date.UTC(+a[0], a[1] - 1, +a[2])); };
  L.iso = function (d) { return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()); };
  L.addDays = function (s, n) { var d = L.utc(s); d.setUTCDate(d.getUTCDate() + n); return L.iso(d); };
  L.locale = function () { return { de: 'de-DE', it: 'it-IT', en: 'en-GB' }[L.lang]; };
  L.fdate = function (s, o) { return R.dtf(L.locale(), Object.assign({ timeZone: 'UTC' }, o || { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })).format(L.utc(s)); };
  /* Fascia di apertura per una data, comprese le eccezioni. null = chiuso */
  L.open = function (s) { var x = C.hours.exceptions.find(function (e) { return e.date === s; }); if (x) return x.closed ? null : x.open; return C.hours.week[L.utc(s).getUTCDay()]; };
  L.times = function (s, step) {
    var h = L.open(s); if (!h) return []; var m = function (x) { var a = x.split(':'); return +a[0] * 60 + +a[1]; }, n = L.now(), o = [];
    for (var i = m(h[0]); i < m(h[1]); i += step) if (s > n.date || i > n.min) o.push(pad(Math.floor(i / 60)) + ':' + pad(i % 60));
    return o;
  };
  L.usable = function (s, step) { return s >= L.now().date && L.times(s, step).length > 0; };
  L.fillTimes = function (sel, date, step) {
    var v = sel.value, list = date ? L.times(date, step) : []; sel.disabled = !list.length;
    sel.innerHTML = '<option value="">' + R.esc(L.t(date ? 'res.time.pick' : 'res.time.first')) + '</option>' + list.map(function (x) { return '<option value="' + x + '">' + L.t('res.clock', { t: x }) + '</option>'; }).join('');
    sel.value = list.indexOf(v) >= 0 ? v : '';
  };

  /* Finestre: <dialog> nativo, con focus, Escape e ritorno al pulsante di origine */
  L.openDlg = function (id, from) { var d = document.getElementById(id); if (!d || d.open) return; d._from = from || document.activeElement; d.showModal(); document.documentElement.classList.add('locked'); };
  L.closeDlg = function (d) { if (d && d.open) d.close(); };
  L.$$('dialog').forEach(function (d) {
    d.addEventListener('close', function () { /* Safari non mette a fuoco i pulsanti cliccati: ritorno esplicito */ var f = d._from; if (f && f.isConnected && f !== document.body) f.focus({ preventScroll: true }); if (!L.$('dialog[open]')) document.documentElement.classList.remove('locked'); });
    d.addEventListener('click', function (e) { if (e.target === d) d.close(); });
  });
  document.addEventListener('click', function (e) {
    var o = e.target.closest('[data-open]'); if (o) { L.openDlg(o.getAttribute('data-open'), o); return; }
    var c = e.target.closest('[data-close]'); if (c) L.closeDlg(c.closest('dialog'));
  });
  var tt; L.toast = function (s) { var n = L.$('#toast'); n.textContent = s; n.classList.add('on'); clearTimeout(tt); tt = setTimeout(function () { n.classList.remove('on'); }, 2400); };
})();
