/* Intestazione, animazioni, barra mobile, avvio */
(function () {
  var L = window.LBN, R = window.LBN_R, C = window.LBN_CONFIG, $ = L.$, $$ = L.$$, el = document.documentElement;
  $('#set-b').addEventListener('click', function () { L.openDlg('d-set', this); }); $('#burger').addEventListener('click', function () { L.openDlg('d-nav', this); });
  $$('[data-lang]').forEach(function (i) { i.addEventListener('change', function () { if (window.LBN_URLS) { L.store.set('lang', i.value); location.href = window.LBN_BASE + (i.value === 'de' ? '' : i.value + '/') + 'index.html'; } else L.setLang(i.value, true); }); });

  /* Animazioni: seguono il sistema operativo, il visitatore può spegnerle dalle impostazioni */
  var mq = window.matchMedia('(prefers-reduced-motion: reduce)'), sw = $('#motion');
  function motion() { var s = L.store.get('motion'); L.motion = !mq.matches && s !== 'off'; el.classList.toggle('still', !L.motion); sw.checked = L.motion; sw.disabled = mq.matches; }
  sw.addEventListener('change', function () { L.store.set('motion', sw.checked ? 'on' : 'off'); motion(); }); if (mq.addEventListener) mq.addEventListener('change', motion); motion();

  var hd = $('#hd'), hero = $('#top'), tick = false, crust = $('.crust'), cm = $('.crust__m');
  function scroll() {
    tick = false; var y = window.scrollY; hd.classList.toggle('solid', y > hero.offsetTop + hero.offsetHeight - hd.offsetHeight - 90); hd.classList.toggle('moved', y > 40);
    if (L.motion) { var r = crust.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight) cm.style.setProperty('--p', ((r.top + r.height / 2 - innerHeight / 2) / (innerHeight + r.height)).toFixed(4)); if (y < hero.offsetHeight) hero.style.setProperty('--s', (y / hero.offsetHeight).toFixed(4)); }
  }
  addEventListener('scroll', function () { if (!tick) { tick = true; requestAnimationFrame(scroll); } }, { passive: true }); addEventListener('resize', scroll); requestAnimationFrame(scroll);

  var wait = $$('main>section').slice(2), all = function () { wait.splice(0).forEach(function (s) { s.classList.add('v'); }); }, one = function () { var s = wait.shift(); if (s) { s.classList.add('v'); setTimeout(one, 90); } };
  if (location.hash || scrollY > 0) all(); else if (document.readyState === 'complete') setTimeout(one, 200); else addEventListener('load', function () { setTimeout(one, 200); });
  ['pointerdown', 'keydown', 'wheel', 'touchstart', 'focusin', 'click'].forEach(function (n) { addEventListener(n, all, { capture: true, passive: true, once: true }); });

  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('on'); io.unobserve(e.target); } }); }, { rootMargin: '0px 0px -8% 0px', threshold: .08 });
    $$('.rv,main h2,.lead,.s-c,.tale h3').forEach(function (n) { n.classList.add('rv0'); io.observe(n); });
    var secs = { menu: 1, about: 1, gallery: 1, contact: 1, top: 1 }, ns = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) $$('.nav a').forEach(function (a) { if (a.getAttribute('href') === '#' + e.target.id) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); }); }); }, { rootMargin: '-45% 0px -50% 0px' });
    Object.keys(secs).forEach(function (s) { ns.observe(document.getElementById(s)); });
    var bar = $('#bar'), hide = {}, bo = new IntersectionObserver(function (es) { es.forEach(function (e) { hide[e.target.id] = e.isIntersecting; }); el.classList.toggle('nobar', !!(hide['res-card'] || hide.top && false)); }, { rootMargin: '-10% 0px -20% 0px' });
    bo.observe($('#res-card'));
  }
  /* La barra sparisce mentre si scrive, così non si sovrappone alla tastiera */
  document.addEventListener('focusin', function (e) { el.classList.toggle('typing', /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && !/radio|checkbox/.test(e.target.type)); }); document.addEventListener('focusout', function () { el.classList.remove('typing'); });

  L.onLang(function (l) {
    var t = window.LBN_I18N[l]; $('#hours').innerHTML = R.hours(C, l, t, L.utc(L.now().date).getUTCDay());
    if (C.googleRating) $('#rate').innerHTML = R.rating(C.googleRating, l, t);
    var n = L.now().date, x = C.hours.exceptions.filter(function (e) { return e.date >= n; }).slice(0, 6);
    $('#exceptions').innerHTML = x.length ? '<h4>' + R.esc(t['con.exceptions']) + '</h4><ul>' + x.map(function (e) { return '<li>' + L.fdate(e.date) + ': ' + (e.closed ? R.esc(t['con.closed']) : e.open.join('–')) + '</li>'; }).join('') + '</ul>' : '';
  });
  var saved = C.rememberLanguage ? L.store.get('lang') : null;
  L.setLang(window.LBN_URLS ? el.lang : saved || C.defaultLanguage);
  var ready = function () { if (wait.length) setTimeout(ready, 60); else el.classList.add('ready'); }; setTimeout(ready, 150);
})();
