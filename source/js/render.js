/* Funzioni di rendering pure: usate sia dal generatore (HTML iniziale in tedesco) sia dal browser. */
(function (root) {
  var R = root.LBN_R = {};
  R.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  /* I formattatori Intl costano molto da creare: uno solo per lingua e opzioni */
  var FC = {}; R.dtf = function (loc, o) { var k = loc + JSON.stringify(o); return FC[k] || (FC[k] = new Intl.DateTimeFormat(loc, o)); };
  R.nf = function (loc, o) { var k = 'n' + loc + JSON.stringify(o); return FC[k] || (FC[k] = new Intl.NumberFormat(loc, o)); };
  R.fmt = function (s, v) { return String(s).replace(/\{(\w+)\}/g, function (_, k) { return v && v[k] != null ? v[k] : ''; }); };
  R.price = function (p, lang) { return R.nf({ de: 'de-DE', it: 'it-IT', en: 'en-IE' }[lang], { style: 'currency', currency: 'EUR' }).format(p); };
  R.fold = function (s) { return String(s || '').toLowerCase().replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f]/g, ''); };
  R.icon = function (n) {
    var p = { plus: 'M12 5v14M5 12h14', minus: 'M5 12h14', x: 'M6 6l12 12M18 6L6 18', left: 'M15 5l-7 7 7 7', right: 'M9 5l7 7-7 7', arrow: 'M4 12h15M13 6l6 6-6 6', down: 'M12 4v15M6 13l6 6 6-6', phone: 'M6 3h3.500l1.500 5-2 1.500a13 13 0 0 0 5.500 5.500l1.500-2 5 1.500V18a3 3 0 0 1-3 3A17 17 0 0 1 3 6a3 3 0 0 1 3-3z', search: 'M11 4a7 7 0 1 1 0 14 7 7 0 0 1 0-14zM16 16l4.500 4.500', bag: 'M5 8h14l-1 12H6zM9 8V6.500a3 3 0 0 1 6 0V8', globe: 'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18', list: 'M4 7h16M4 12h16M4 17h10', ext: 'M8 6h10v10M18 6L6 18', table: 'M4 9h16M6 9v10M18 9v10M9 5h6', check: 'M5 12.500l4.500 4.500L19 7.500', menu: 'M4 8h16M4 16h16' }[n];
    return '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="' + p + '"/></svg>';
  };
  /* <img> responsive. IMG: { id: { sizes: [[file,w,h],...], colore } } */
  R.img = function (IMG, id, sizes, alt, o) {
    o = o || {}; var im = IMG[id], s = im.sizes, big = s[0], base = R.base || 'assets/images/', src = function (f) { return (R.inline && R.inline[f]) || base + f; };
    var set = R.inline ? '' : ' srcset="' + s.map(function (x) { return src(x[0]) + ' ' + x[1] + 'w'; }).join(', ') + '" sizes="' + sizes + '"';
    var mid = s[Math.min(1, s.length - 1)];
    return '<img src="' + src(R.inline ? (o.big ? big[0] : mid[0]) : mid[0]) + '"' + set + ' width="' + big[1] + '" height="' + big[2] + '" alt="' + R.esc(alt || '') + '"' + (o.i18n ? ' data-i18n-alt="' + o.i18n + '"' : '') + (o.eager ? ' fetchpriority="high"' : ' loading="lazy"') + ' decoding="async"' + (o.cls ? ' class="' + o.cls + '"' : '') + ' style="background-color:' + im.colore + '">';
  };
  /* Nome non ambiguo: "Parma" esiste come pizza e come panuozzo */
  R.label = function (M, d, lang) { var n = d.name[lang]; return M.dishes.some(function (x) { return x !== d && x.name[lang] === n; }) ? ({ pizza: 'Pizza ', panuozzi: 'Panuozzo ' }[d.category] || '') + n : n; };
  R.filter = function (M, st, lang, ING) {
    var li = { de: 0, it: 1, en: 2 }[lang], q = R.fold(st.q).trim().split(/\s+/).filter(Boolean);
    return M.dishes.filter(function (d) {
      var c = M.categories.find(function (c) { return c.id === d.category; }); if (!c || !c.active) return false;
      if (st.cat && d.category !== st.cat) return false;
      if (st.ing && d.ingredients.indexOf(st.ing) < 0) return false;
      if (st.view === 'photos' && !d.image) return false;
      if (q.length) {
        var hay = R.fold([d.name.de, d.name.it, d.name.en, d.description.de, d.description.it, d.description.en, c.name[lang]].concat(d.ingredients.map(function (i) { return (ING[i] || []).join(' '); })).join(' '));
        return q.every(function (w) { return hay.indexOf(w) >= 0; });
      }
      return true;
    });
  };
  R.menu = function (M, C, IMG, st, lang, t) {
    var list = R.filter(M, st, lang, M.ingredients), e = R.esc;
    var add = function (d) { return C.takeaway.enabled && d.status === 'card' && d.price !== null ? '<button class="add" type="button" data-add="' + d.id + '" aria-label="' + e(R.fmt(t['menu.add'], { x: R.label(M, d, lang) })) + '">' + R.icon('plus') + '</button>' : ''; };
    var price = function (d) { return d.price != null ? '<span class="pr">' + R.price(d.price, lang) + '</span>' : '<span class="pr none">' + e(t['menu.noprice']) + '</span>'; };
    if (!list.length) return { n: 0, html: '<div class="empty"><p class="empty__t">' + e(t['menu.none']) + '</p><p>' + e(t['menu.none.hint']) + '</p><button class="btn line" type="button" data-reset>' + e(t['menu.reset']) + '</button></div>' };
    if (st.view === 'photos') return {
      n: list.length, html: '<ul class="pics">' + list.map(function (d, i) {
        return '<li class="pic p' + (i % 7) + '"><button type="button" class="pic__b" data-dish="' + d.id + '" aria-label="' + e(R.fmt(t['menu.details'], { x: R.label(M, d, lang) + (d.imageType === 'symbol' ? ' ' + t['photo.symbol'] : '') })) + '"><span class="pic__f">' + R.img(IMG, d.image, '(min-width:1000px) 40vw, 92vw', '') + '</span><span class="pic__n">' + e(d.name[lang]) + (d.imageType === 'symbol' ? ' <small>' + e(t['photo.symbol']) + '</small>' : '') + '</span></button><div class="pic__m">' + price(d) + add(d) + '</div></li>';
      }).join('') + '</ul>'
    };
    var html = M.categories.filter(function (c) { return c.active && list.some(function (d) { return d.category === c.id; }); }).map(function (c) {
      return '<section class="cat" id="cat-' + c.id + '" aria-labelledby="h-' + c.id + '"><header><h3 id="h-' + c.id + '">' + e(c.name[lang]) + '</h3><p>' + e(c.note[lang]) + '</p></header><ul>' + list.filter(function (d) { return d.category === c.id; }).map(function (d) {
        return '<li class="row' + (d.image ? ' has' : '') + '">' + (d.image ? '<span class="th" aria-hidden="true">' + R.img(IMG, d.image, '72px', '') + '</span>' : '') + '<button type="button" class="row__b" data-dish="' + d.id + '"><span class="row__l"><span class="nm">' + e(d.name[lang]) + '</span><i></i>' + price(d) + '</span>' + (d.description[lang] ? '<span class="ds">' + e(d.description[lang]) + '</span>' : '') + '</button>' + add(d) + '</li>';
      }).join('') + '</ul></section>';
    }).join('');
    return { n: list.length, html: '<div class="cats' + (list.every(function (d) { return d.category === list[0].category; }) ? ' one' : '') + '">' + html + '</div>' };
  };
  R.month = function (s, lang) { return R.dtf({ de: 'de-DE', it: 'it-IT', en: 'en-GB' }[lang], { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(s + '-01T00:00:00Z')); };
  R.rating = function (g, lang, t) {
    var v = R.nf({ de: 'de-DE', it: 'it-IT', en: 'en-GB' }[lang], { minimumFractionDigits: 1 }).format(g.value), p = 'M12 2.500l2.900 6.200 6.800.8-5 4.600 1.300 6.700-6-3.300-6 3.300 1.300-6.700-5-4.600 6.800-.8z', st = '';
    for (var i = 0; i < 5; i++) st += '<path transform="translate(' + i * 25 + ')" d="' + p + '"/>';
    return '<p class="rate__n"><b>' + v + '</b> <span>' + R.esc(t['rev.of']) + '</span></p><span class="rate__s" aria-hidden="true"><svg viewBox="0 0 124 24">' + st + '</svg><span style="width:' + (g.value * 20).toFixed(1) + '%"><svg viewBox="0 0 124 24">' + st + '</svg></span></span><p class="rate__c">' + R.esc(R.fmt(t['rev.count'], { n: g.count })) + '</p><p class="hint">' + R.esc(R.fmt(t['rev.asof'], { d: R.month(g.asOf, lang) })) + '</p>';
  };
  R.hours = function (C, lang, t, today) {
    var loc = { de: 'de-DE', it: 'it-IT', en: 'en-GB' }[lang], H = C.hours.week;
    return [1, 2, 3, 4, 5, 6, 0].map(function (d) {
      var n = R.dtf(loc, { weekday: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(2026, 1, 1 + d)));
      return '<tr' + (today === d ? ' class="today"' : '') + '><th scope="row">' + n.charAt(0).toUpperCase() + n.slice(1) + (today === d ? ' <span>' + R.esc(t['con.today']) + '</span>' : '') + '</th><td' + (H[d] ? '' : ' class="shut"') + '>' + (H[d] ? H[d][0] + '–' + H[d][1] : R.esc(t['con.closed'])) + '</td></tr>';
    }).join('');
  };
})(typeof window !== 'undefined' ? window : globalThis);
