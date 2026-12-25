/* Galleria: filtri e visore con frecce, swipe, Escape */
(function () {
  var L = window.LBN, R = window.LBN_R, G = window.LBN_GAL, IMG = window.LBN_IMG, $ = L.$, $$ = L.$$, cur = 0, set = G.map(function (_, i) { return i; }), dlg = $('#d-shot'), box = $('#shot');
  $$('[data-gal]').forEach(function (b) { b.addEventListener('click', function () {
    var g = b.getAttribute('data-gal'); $$('[data-gal]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
    set = []; $$('#mas li').forEach(function (li, i) { var on = g === 'all' || li.getAttribute('data-g') === g; li.hidden = !on; if (on) set.push(i); }); $('#mas').classList.toggle('few', g !== 'all');
  }); });
  function show(dir) {
    var g = G[cur], im = IMG[g[0]], ty = { landschaft: 'landscape', haus: 'house', gast: 'guest', symbol: 'symbol' }[im.tipo], cr = { vesuv: 'PaestumPaestum, CC BY 4.0', see: 'Alexander Reuss, CC BY 3.0' }[g[0]];
    box.innerHTML = R.img(IMG, g[0], '94vw', L.t(g[1]), { big: 1 }).replace('loading="lazy"', '') + '<figcaption aria-live="polite"><b>' + R.esc(L.t(g[1])) + '</b><span>' + R.esc(L.t('photo.' + ty)) + (cr ? ' · ' + cr : '') + '</span><i>' + (set.indexOf(cur) + 1) + ' / ' + set.length + '</i></figcaption>';
    box.className = dir ? (dir > 0 ? 'from-r' : 'from-l') : '';
  }
  function go(n) { cur = set[(set.indexOf(cur) + n + set.length) % set.length]; show(n); }
  $('#mas').addEventListener('click', function (e) { var b = e.target.closest('[data-shot]'); if (b) { cur = +b.getAttribute('data-shot'); show(); L.openDlg('d-shot', b); } });
  $('.prev', dlg).addEventListener('click', function () { go(-1); }); $('.next', dlg).addEventListener('click', function () { go(1); });
  dlg.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); } if (e.key === 'ArrowRight') { e.preventDefault(); go(1); } });
  var x0 = null, y0 = 0; dlg.addEventListener('pointerdown', function (e) { if (!e.target.closest('button')) { x0 = e.clientX; y0 = e.clientY; } });
  dlg.addEventListener('pointerup', function (e) { if (x0 === null) return; var dx = e.clientX - x0, dy = e.clientY - y0; x0 = null; if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.4) go(dx < 0 ? 1 : -1); });
  dlg.addEventListener('pointercancel', function () { x0 = null; });
  L.onLang(function () { if (dlg.open) show(); });
})();
