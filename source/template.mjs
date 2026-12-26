import { vesuvio, acqua } from './scene.mjs';
export const GALLERY = [
  ['margherita', 'gal.margherita', 'food', 'w'], ['bruschetta', 'gal.bruschetta', 'food', 't'], ['suppe', 'gal.suppe', 'food', 't'],
  ['frutti-mare', 'gal.frutti', 'food', 's'], ['panuozzo-karte', 'gal.karte', 'place', 't'], ['panuozzo-primavera', 'gal.panuozzo', 'food', 'w'], ['calamari', 'gal.calamari', 'food', 't'],
  ['tartufo', 'gal.tartufo', 'food', 't'], ['fassade', 'terrace.fassade', 'place', 't'],
  ['fritto-mare', 'gal.mare', 'food', 's'], ['calzone', 'gal.calzone', 'food', 't'], ['funghi', 'gal.funghi', 'food', 't'], ['lasagne', 'gal.lasagna', 'food', 's'],
  ['antipasto-chef', 'gal.chef', 'food', 'w'], ['vesuv', 'about.naples', 'land', 'w'],
  ['tonno', 'gal.tonno', 'food', 's'], ['prosciutto', 'gal.prosciutto', 'food', 't'], ['pizza-fritta-innen', 'gal.innen', 'food', 't'], ['pollo', 'gal.pollo', 'food', 't'], ['tiramisu', 'gal.tiramisu', 'food', 's'], ['bolognese', 'gal.bolognese', 'food', 's'],
  ['see', 'about.lake', 'land', 'w'], ['pane', 'gal.pane', 'place', 't'], ['pizza-fritta', 'gal.fritta', 'food', 't']];
export function page({ lang, t, C, M, IMG, CR, R, head, scripts, logo }) {
  const e = R.esc, k = key => `data-i18n="${key}">${e(t[key])}`, ic = R.icon, tel = 'tel:' + C.contact.phone;
  const cap = (id, key) => `<figcaption><span ${k(key)}</span> <small ${k('photo.' + (IMG[id].tipo === 'landschaft' ? 'landscape' : IMG[id].tipo === 'haus' ? 'house' : IMG[id].tipo === 'symbol' ? 'symbol' : 'guest'))}</small></figcaption>`;
  const dish = id => M.dishes.find(d => d.id === id), eur = id => `<span class="pr" data-price="${id}">${R.price(dish(id).price, lang)}</span>`;
  const nav = [['#top', 'nav.home'], ['#menu', 'nav.menu'], ['#about', 'nav.about'], ['#gallery', 'nav.gallery'], ['#contact', 'nav.contact']];
  const x = `<button class="x" type="button" data-close data-i18n-label="close" aria-label="${e(t.close)}">${ic('x')}</button>`;
  const langs = name => C.languages.map(l => `<label class="opt"><input type="radio" name="${name}" value="${l}"${l === lang ? ' checked' : ''} data-lang><span lang="${l}">${{ de: 'Deutsch', it: 'Italiano', en: 'English' }[l]}</span></label>`).join('');
  const field = (id, key, type, auto, req, extra = '') => `<div class="f" data-f="${id}"><label for="r-${id}"><span ${k(key)}</span>${req ? '' : ` <em ${k('res.optional')}</em>`}</label><input id="r-${id}" name="${id}" type="${type}" autocomplete="${auto}"${req ? ' required' : ''} ${extra}><p class="err" id="e-${id}" hidden></p></div>`;
  return `<!DOCTYPE html>
<html lang="${lang}" class="no-js">
<head>
${head}
</head>
<body>
<a class="skip" href="#main" ${k('skip')}</a>
${C.demo ? `<aside class="demo" data-i18n-label="demo.label" aria-label="${e(t['demo.label'])}"><span ${k('demo.bar')}</span></aside>` : ''}
<header class="hd" id="hd">
  <div class="hd__in">
    <a class="logo" href="#top" data-i18n-label="nav.logo" aria-label="${e(t['nav.logo'])}"><span class="lg l">${logo('orizzontale-chiaro')}</span><span class="lg d">${logo('orizzontale-scuro')}</span><span class="sm l">${logo('compatto-chiaro')}</span><span class="sm d">${logo('compatto-scuro')}</span></a>
    <nav class="nav" data-i18n-label="nav.label" aria-label="${e(t['nav.label'])}">${nav.map(([h, key]) => `<a href="${h}" ${k(key)}</a>`).join('')}</nav>
    <div class="hd__r">
      <button class="set-b" type="button" id="set-b" aria-haspopup="dialog">${ic('globe')}<span class="vh" ${k('set.open')}</span> <b data-langcode>${lang.toUpperCase()}</b></button>
      <a class="btn red hd__cta" href="#table" ${k('nav.table')}</a>
      <button class="burger" type="button" id="burger" aria-haspopup="dialog" data-i18n-label="nav.open" aria-label="${e(t['nav.open'])}">${ic('menu')}</button>
    </div>
  </div>
</header>

<main id="main" tabindex="-1">
<section class="hero" id="top">
  <div class="hero__sky" aria-hidden="true"><i class="ring r1"></i><i class="ring r2"></i><i class="ring r3"></i></div>
  <div class="hero__sun"><div class="rise"><div class="spin">${R.img(IMG, 'disco', '(min-width:900px) min(74vh,50vw), min(86vw,46vh)', t['hero.alt'], { eager: 1, i18n: 'hero.alt', big: 1 })}</div></div></div>
  ${vesuvio()}
  <div class="hero__sea" aria-hidden="true"><div class="refl"><div class="rise"><div class="spin">${R.img(IMG, 'disco', '(min-width:900px) min(74vh,50vw), min(86vw,46vh)', '').replace(' loading="lazy"', '')}</div></div></div>${acqua()}</div>
  <div class="wrap hero__copy">
    <p class="kick" ${k('hero.kicker')}</p>
    <h1><span ${k('hero.t1')}</span> <em ${k('hero.t2')}</em></h1>
    <p class="hero__p" ${k('hero.text')}</p>
    <div class="cta"><a class="btn red" href="#menu"><span ${k('hero.cta')}</span>${ic('arrow')}</a><a class="btn ghost" href="#table" ${k('nav.table')}</a></div>
  </div>
  <a class="scroll" href="#about"><span ${k('hero.scroll')}</span>${ic('down')}</a>
</section>

<section class="about" id="about" aria-labelledby="about-h">
  <div class="shores">
    <figure class="rv">${R.img(IMG, 'vesuv', '50vw', t['about.naples'], { i18n: 'about.naples' })}<figcaption ${k('about.naples')}</figcaption></figure>
    <figure class="rv">${R.img(IMG, 'see', '50vw', t['about.lake'], { i18n: 'about.lake' })}<figcaption ${k('about.lake')}</figcaption></figure>
  </div>
  <div class="wrap about__g">
    <div><p class="kick" ${k('about.kicker')}</p><h2 id="about-h" ${k('about.title')}</h2><span class="seal" aria-hidden="true">${logo('sigillo-scuro')}</span></div>
    <figure class="about__f rv">${R.img(IMG, 'panuozzo-karte', '(min-width:900px) 38vw, 92vw', t['gal.karte'], { i18n: 'gal.karte' })}</figure>
    <div class="prose"><p class="lead" ${k('about.p1')}</p><p ${k('about.p2')}</p><p class="tiny" ${k('about.landnote')}</p></div>
  </div>
</section>

<section class="crust" aria-labelledby="crust-h">
  <div class="crust__m">${R.img(IMG, 'margherita', '100vw', t['crust.alt'], { i18n: 'crust.alt', big: 1 })}</div>
  <div class="wrap crust__c"><h2 id="crust-h" ${k('crust.title')}</h2><p ${k('crust.text')}</p><small ${k('photo.guest')}</small></div>
</section>

<section class="spec" id="specialities" aria-labelledby="spec-h">
  <div class="wrap">
    <header class="spec__h"><p class="kick" ${k('spec.kicker')}</p><h2 id="spec-h" ${k('spec.title')}</h2></header>
    <article class="s-main">
      <figure class="s-main__f rv">${R.img(IMG, 'pizza-fritta', '(min-width:900px) 62vw, 100vw', t['gal.fritta'], { i18n: 'gal.fritta', big: 1 })}</figure>
      <figure class="s-main__i rv">${R.img(IMG, 'pizza-fritta-innen', '(min-width:900px) 24vw, 46vw', t['gal.innen'], { i18n: 'gal.innen' })}<figcaption ${k('spec.inside')}</figcaption></figure>
      <div class="s-main__t"><h3>Pizza Fritta</h3><p ${k('spec.fritta')}</p>${eur('pizza-fritta')}</div>
    </article>
    <div class="s-two">
      <article class="s-a"><figure class="rv">${R.img(IMG, 'panuozzo-primavera', '(min-width:900px) 46vw, 92vw', t['gal.panuozzo'], { i18n: 'gal.panuozzo' })}</figure><div><h3>Panuozzo Primavera</h3><p ${k('spec.panuozzo')}</p>${eur('panuozzo-primavera')}</div></article>
      <article class="s-b"><div><h3>Calzone</h3><p ${k('spec.calzone')}</p>${eur('calzone')}</div><figure class="rv">${R.img(IMG, 'calzone', '(min-width:900px) 26vw, 70vw', t['gal.calzone'], { i18n: 'gal.calzone' })}</figure></article>
      <article class="s-b s-c"><div><p class="new" ${k('spec.new')}</p><h3>Fritto di Mare</h3><p ${k('spec.mare')}</p></div><figure class="rv">${R.img(IMG, 'fritto-mare', '(min-width:900px) 26vw, 92vw', t['gal.mare'], { i18n: 'gal.mare' })}</figure></article>
    </div>
  </div>
  <div class="tale"><figure class="tale__f">${R.img(IMG, 'frutti-mare', '(min-width:900px) 46vw, 100vw', t['gal.frutti'], { i18n: 'gal.frutti' })}</figure><div class="wrap"><p class="tale__p" ${k('spec.pasta.pre')}</p><h3>Spaghetti Frutti di Mare</h3><p ${k('spec.pasta')}</p>${eur('frutti-di-mare')}<a class="btn line-l" href="#menu"><span ${k('spec.cta')}</span>${ic('arrow')}</a></div></div>
</section>

<section class="menu" id="menu" aria-labelledby="menu-h">
  <div class="wrap">
    <header class="menu__h"><div><p class="kick" ${k('menu.kicker')}</p><h2 id="menu-h" ${k('menu.title')}</h2></div>
      <fieldset class="seg"><legend class="vh" ${k('menu.view')}</legend>${['card', 'photos'].map(v => `<label><input type="radio" name="view" value="${v}"${C.menu.defaultView === v ? ' checked' : ''}><span ${k('menu.view.' + v)}</span></label>`).join('')}</fieldset></header>
    <p class="note" ${k('menu.notice')}</p>
  </div>
  <div class="tools" id="tools"><div class="wrap">
    <div class="catnav" role="group" data-i18n-label="menu.cats" aria-label="${e(t['menu.cats'])}" id="catnav"><button type="button" data-cat="" aria-pressed="true" ${k('menu.all')}</button>${M.categories.filter(c => c.active).map(c => `<button type="button" data-cat="${c.id}" aria-pressed="false">${e(c.name[lang])}</button>`).join('')}</div>
    <div class="filters">
      <div class="search">${ic('search')}<label class="vh" for="q" ${k('menu.search')}</label><input id="q" type="search" autocomplete="off" enterkeyhint="search" data-i18n-ph="menu.search" placeholder="${e(t['menu.search'])}"></div>
      <div class="sel"><label class="vh" for="ing" ${k('menu.ingredient')}</label><select id="ing"></select></div>
      <p class="count" id="count" role="status"></p>
    </div>
  </div></div>
  <div class="wrap"><div class="paper" id="menu-list">${R.menu(M, C, IMG, { view: C.menu.defaultView, q: '', cat: '', ing: '' }, lang, t).html}</div>
    <div class="menu__f"><p ${k('menu.allergy')}</p><button class="link" type="button" data-open="d-allergens" ${k('menu.legend')}</button></div>
    ${C.takeaway.enabled ? `<aside class="tk"><div><h3 ${k('take.teaser')}</h3><p ${k('take.teaser.text')}</p></div><button class="btn blue" type="button" data-open="d-take">${ic('bag')}<span ${k('take.teaser.cta')}</span></button></aside>` : ''}
  </div>
</section>

${C.terrace.enabled ? `<section class="terr" aria-labelledby="terr-h"><div class="wrap terr__g">
  <div class="terr__t"><p class="kick" ${k('terrace.kicker')}</p><h2 id="terr-h" ${k('terrace.title')}</h2><p ${k('terrace.text')}</p></div>
  <figure class="terr__a rv">${R.img(IMG, 'fassade', '(min-width:900px) 48vw, 92vw', t['terrace.fassade.alt'], { i18n: 'terrace.fassade.alt', big: 1 })}<figcaption ${k('terrace.fassade')}</figcaption></figure>
  <figure class="terr__b rv">${R.img(IMG, 'bruschetta', '(min-width:900px) 26vw, 60vw', t['gal.bruschetta'], { i18n: 'gal.bruschetta' })}<figcaption ${k('terrace.bruschetta')}</figcaption></figure>
</div></section>` : ''}

<section class="gal" id="gallery" aria-labelledby="gal-h"><div class="wrap">
  <header class="gal__h"><div><p class="kick" ${k('gal.kicker')}</p><h2 id="gal-h" ${k('gal.title')}</h2></div><p ${k('gal.text')}</p></header>
  <div class="chips" role="group" data-i18n-label="gal.filter" aria-label="${e(t['gal.filter'])}">${['all', 'food', 'place', 'land'].map((g, i) => `<button type="button" data-gal="${g}" aria-pressed="${!i}" ${k('gal.' + g)}</button>`).join('')}</div>
  <ul class="mas" id="mas">${GALLERY.map(([id, key, g, s], i) => `<li class="g-${s}" data-g="${g}"><button type="button" data-shot="${i}" data-i18n-label="gal.open" data-x="${key}" aria-label="${e(R.fmt(t['gal.open'], { x: t[key] }))}">${R.img(IMG, id, s === 'w' || s === 'b' ? '(min-width:900px) 50vw, 92vw' : '(min-width:900px) 25vw, 46vw', '')}<span ${k(key)}</span></button></li>`).join('')}</ul>
</div></section>

<section class="res" id="table" aria-labelledby="res-h"><div class="wrap res__g">
  <div class="res__t"><p class="kick" ${k('res.kicker')}</p><h2 id="res-h" ${k('res.title')}</h2><p ${k('res.text')}</p><p class="res__demo" ${k('res.live.hint')}</p><p class="res__tel"><span ${k('res.phone')}</span> <a href="${tel}">${C.contact.phoneDisplay}</a></p></div>
  <div class="card" id="res-card">
    <form id="res-form" novalidate>
      <p class="sumerr" id="res-err" role="alert" tabindex="-1" hidden></p>
      <div class="f cal" data-f="date"><p class="lab" id="cal-l" ${k('res.date')}</p><div id="cal"></div><p class="hint" id="cal-h" ${k('res.tuesday')}</p><p class="err" id="e-date" hidden></p></div>
      <div class="two">
        <div class="f" data-f="time"><label for="r-time" ${k('res.time')}</label><select id="r-time" name="time" required disabled></select><p class="err" id="e-time" hidden></p></div>
        <div class="f" data-f="guests"><span class="lab" id="g-l" ${k('res.guests')}</span><div class="step" role="group" aria-labelledby="g-l"><button type="button" data-g="-1" data-i18n-label="res.less" aria-label="${e(t['res.less'])}">${ic('minus')}</button><output id="r-guests" aria-live="polite">2</output><button type="button" data-g="1" data-i18n-label="res.more" aria-label="${e(t['res.more'])}">${ic('plus')}</button></div></div>
      </div>
      <p class="hint" id="time-h" hidden></p>
      ${C.terrace.enabled ? `<fieldset class="f seat"><legend class="lab" ${k('res.seat')}</legend><div class="pills">${C.reservation.seating.map((s, i) => `<label><input type="radio" name="seat" value="${s}"${i ? '' : ' checked'}><span ${k('res.seat.' + s)}</span></label>`).join('')}</div><p class="hint" ${k('res.seat.hint')}</p></fieldset>` : ''}
      <div class="two">${field('name', 'res.name', 'text', 'name', 1)}${field('tel', 'res.tel', 'tel', 'tel', 1, 'inputmode="tel"')}</div>
      ${field('email', 'res.email', 'email', 'email', 0, 'inputmode="email"')}
      <div class="f" data-f="notes"><label for="r-notes"><span ${k('res.notes')}</span> <em ${k('res.optional')}</em></label><textarea id="r-notes" name="notes" rows="2" maxlength="400" data-i18n-ph="res.notes.ph" placeholder="${e(t['res.notes.ph'])}"></textarea></div>
      <button class="btn red wide" type="submit"><span ${k('res.next')}</span>${ic('arrow')}</button>
    </form>
    <div class="sum" id="res-sum" tabindex="-1" hidden></div>
  </div>
</div></section>

<section class="rev" aria-labelledby="rev-h"><div class="wrap rev__g"><div><h2 id="rev-h" ${k('rev.title')}</h2><p ${k('rev.text')}</p></div>${C.googleRating ? `<div class="rate" id="rate">${R.rating(C.googleRating, lang, t)}</div>` : ''}<ul>${C.reviews.map(r => `<li><a href="${e(r.url)}" target="_blank" rel="noopener noreferrer">${e(r.name)}<span class="vh"> (<span ${k('rev.new')}</span>)</span>${ic('ext')}</a></li>`).join('')}</ul></div></section>

<section class="con" id="contact" aria-labelledby="con-h"><div class="wrap con__g">
  <div class="con__t"><p class="kick" ${k('con.kicker')}</p><h2 id="con-h" ${k('con.title')}</h2>
    <address><strong>${e(C.contact.name)}</strong><br>${e(C.contact.street)}<br>${C.contact.postalCode} ${e(C.contact.city)}-${e(C.contact.district)}<br><a class="big" href="${tel}">${C.contact.phoneDisplay}</a>${C.contact.mobile ? `<br><a class="mob" href="tel:${C.contact.mobile}"><span ${k('con.mobile')}</span> ${C.contact.mobileDisplay}</a>` : ''}${C.contact.email ? `<br><a class="mail" href="mailto:${e(C.contact.email)}">${e(C.contact.email)}</a>` : ''}</address>
    <div class="cta"><a class="btn red" href="${e(C.contact.mapsUrl)}" target="_blank" rel="noopener noreferrer"><span ${k('con.route')}</span>${ic('ext')}</a><a class="btn line" href="${tel}">${ic('phone')}<span ${k('con.call')}</span></a><a class="btn line" href="#table" ${k('nav.table')}</a></div></div>
  <div class="con__h"><h3 ${k('con.hours')}</h3><table><caption class="vh" ${k('con.hours')}</caption><tbody id="hours">${R.hours(C, lang, t, null)}</tbody></table><div id="exceptions"></div><p class="hint" ${k('con.hoursnote')}</p></div>
</div></section>
</main>

<footer class="ft"><i class="ft__b" aria-hidden="true"></i><div class="wrap ft__g">
  <div class="ft__l">${logo('principale-chiaro')}</div>
  <p class="ft__s" ${k('foot.slogan')}</p>
  <nav data-i18n-label="foot.nav" aria-label="${e(t['foot.nav'])}">${nav.map(([h, key]) => `<a href="${h}" ${k(key)}</a>`).join('')}</nav>
  <div class="ft__c">${e(C.contact.street)}, ${C.contact.postalCode} ${e(C.contact.city)}<br><a href="${tel}">${C.contact.phoneDisplay}</a>${C.contact.mobile ? `<br><a class="mob" href="tel:${C.contact.mobile}"><span ${k('con.mobile')}</span> ${C.contact.mobileDisplay}</a>` : ''}${C.contact.email ? `<br><a href="mailto:${e(C.contact.email)}">${e(C.contact.email)}</a>` : ''}</div>
  <div class="ft__x">${[['d-imprint', 'foot.imprint'], ['d-privacy', 'foot.privacy'], ['d-allergens', 'menu.legend'], ['d-credits', 'foot.credits']].map(([d, key]) => `<button type="button" data-open="${d}" ${k(key)}</button>`).join('')}</div>
  <p class="ft__d" ${k('foot.demo')}</p>
</div></footer>

<nav class="bar" id="bar" data-i18n-label="bar.label" aria-label="${e(t['bar.label'])}"><a href="#menu">${ic('list')}<span ${k('nav.menu')}</span></a><a href="${tel}">${ic('phone')}<span ${k('con.call')}</span></a><a href="#table">${ic('table')}<span ${k('nav.table')}</span></a></nav>
${C.takeaway.enabled ? `<button class="fab" id="fab" type="button" data-open="d-take" hidden>${ic('bag')}<b id="fab-n">0</b></button>` : ''}
<div class="toast" id="toast" role="status"></div>

<dialog class="dlg pop" id="d-set" aria-labelledby="set-h"><div class="dlg__in">${x}<h2 id="set-h" ${k('set.title')}</h2><fieldset><legend class="lab" ${k('set.lang')}</legend><div class="opts">${langs('lang-a')}</div></fieldset><label class="sw"><span><b ${k('set.motion')}</b><small ${k('set.motion.hint')}</small></span><input type="checkbox" role="switch" id="motion" checked></label></div></dialog>
<dialog class="dlg full" id="d-nav" data-i18n-label="nav.label" aria-label="${e(t['nav.label'])}"><div class="dlg__in">${x}<nav>${nav.map(([h, key]) => `<a href="${h}" data-close ${k(key)}</a>`).join('')}<a class="btn red" href="#table" data-close ${k('nav.table')}</a></nav><div class="full__f"><fieldset><legend class="vh" ${k('set.lang')}</legend><div class="opts">${langs('lang-b')}</div></fieldset><a class="big" href="${tel}">${ic('phone')}${C.contact.phoneDisplay}</a><p>${e(C.contact.street)}, ${C.contact.postalCode} ${e(C.contact.city)}</p></div></div></dialog>
<dialog class="dlg dish" id="d-dish" aria-labelledby="dish-h"><div class="dlg__in" id="dish"></div></dialog>
<dialog class="dlg light" id="d-shot" data-i18n-label="gal.dialog" aria-label="${e(t['gal.dialog'])}"><div class="light__in">${x}<button class="ar prev" type="button" data-i18n-label="gal.prev" aria-label="${e(t['gal.prev'])}">${ic('left')}</button><figure id="shot"></figure><button class="ar next" type="button" data-i18n-label="gal.next" aria-label="${e(t['gal.next'])}">${ic('right')}</button></div></dialog>
${C.takeaway.enabled ? `<dialog class="dlg side" id="d-take" aria-labelledby="take-h"><div class="dlg__in">${x}<h2 id="take-h" ${k('take.title')}</h2><div id="take"></div></div></dialog>` : ''}
<dialog class="dlg text" id="d-imprint" aria-labelledby="imp-h"><div class="dlg__in">${x}<h2 id="imp-h" ${k('foot.imprint')}</h2><p class="draft" ${k('leg.draft')}</p><h3 ${k('leg.imp.h1')}</h3><dl>${['name', 'rep'].map(f => `<dt ${k('leg.imp.' + f)}</dt><dd class="todo" ${k('leg.todo')}</dd>`).join('')}<dt ${k('con.address')}</dt><dd>${e(C.contact.legalName || C.contact.name)}, ${e(C.contact.street)}, ${C.contact.postalCode} ${e(C.contact.city)}</dd><dt ${k('con.phone')}</dt><dd>${C.contact.phoneDisplay}</dd>${C.contact.email ? `<dt ${k('leg.imp.mail')}</dt><dd>${e(C.contact.email)}</dd>` : ''}${[...(C.contact.email ? [] : ['mail']), 'vat', 'reg', 'auth'].map(f => `<dt ${k('leg.imp.' + f)}</dt><dd class="todo" ${k('leg.todo')}</dd>`).join('')}</dl></div></dialog>
<dialog class="dlg text" id="d-privacy" aria-labelledby="pri-h"><div class="dlg__in">${x}<h2 id="pri-h" ${k('foot.privacy')}</h2><p class="draft" ${k('leg.draft')}</p><h3 ${k('leg.pri.h1')}</h3><p ${k('leg.pri.p1')}</p><p ${k('leg.pri.p2')}</p><h3 ${k('leg.pri.h2')}</h3><p ${k('leg.pri.p3')}</p><h3 ${k('leg.pri.h3')}</h3><p ${k('leg.pri.p4')}</p></div></dialog>
<dialog class="dlg text" id="d-allergens" aria-labelledby="all-h"><div class="dlg__in">${x}<h2 id="all-h" ${k('menu.legend')}</h2><p class="draft" ${k('menu.allergy')}</p><p ${k('leg.all.p')}</p><ol class="alg" id="alg">${t._allergens.map(a => `<li>${e(a)}</li>`).join('')}</ol><p ${k('leg.all.cross')}</p><h3 ${k('leg.add.h')}</h3><p ${k('leg.add.p')}</p><ul class="alg" id="adt">${t._additives.map(a => `<li>${e(a)}</li>`).join('')}</ul></div></dialog>
<dialog class="dlg text" id="d-credits" aria-labelledby="cre-h"><div class="dlg__in">${x}<h2 id="cre-h" ${k('foot.credits')}</h2><p ${k('leg.cred.p')}</p><dl><dt ${k('about.naples')}</dt><dd><a href="https://commons.wikimedia.org/wiki/File:Boat_and_Mount_Vesuvius_in_the_gulf_of_Naples.jpg" target="_blank" rel="noopener noreferrer">Boat and Mount Vesuvius in the gulf of Naples</a>, PaestumPaestum, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>, <span ${k('leg.cred.changed')}</span></dd><dt ${k('about.lake')}</dt><dd><a href="https://commons.wikimedia.org/wiki/File:Swiss_Alps_remote_view_from_%C3%9Cberlingen.jpg" target="_blank" rel="noopener noreferrer">Swiss Alps remote view from Überlingen</a>, Alexander Reuss, <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noopener noreferrer">CC BY 3.0</a>, <span ${k('leg.cred.changed')}</span></dd>${Object.entries(CR).map(([id, c]) => `<dt>${e(M.dishes.find(d => d.image === id).name[lang])} (<span ${k('photo.symbol')}</span>)</dt><dd><a href="${e(c.pagina)}" target="_blank" rel="noopener noreferrer">${e(c.titolo)}</a>, ${e(c.autore)}, <a href="${e(c.lurl)}" target="_blank" rel="noopener noreferrer">${e(c.licenza)}</a>, <span ${k('leg.cred.changed')}</span></dd>`).join('')}<dt ${k('leg.cred.fonts')}</dt><dd>Bodoni Moda, Hanken Grotesk, SIL Open Font License 1.1</dd></dl></div></dialog>
${scripts}
</body>
</html>`;
}
