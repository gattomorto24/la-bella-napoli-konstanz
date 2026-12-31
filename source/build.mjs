// node source/build.mjs            -> index.html, standalone.html, assets/css, assets/js (demo, noindex)
// node source/build.mjs --prod DIR -> versione di produzione simulata in DIR, con /, /it/, /en/ e hreflang
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import crypto from 'node:crypto'; import { fileURLToPath } from 'node:url';
import { dict, LANGS } from './i18n.mjs'; import { page, GALLERY } from './template.mjs'; import { maiolica } from './scene.mjs';
const S = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(S, '..'), rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/\r\n/g, '\n');
const pi = process.argv.indexOf('--prod'), PROD = pi > 0, OUT = PROD ? path.resolve(process.argv[pi + 1]) : ROOT;
const w = {}; w.window = w; vm.createContext(w); w.Intl = Intl; for (const f of ['configuration/site.config.js', 'configuration/menu.js', 'source/js/render.js']) vm.runInContext(rd(f), w);
const C = w.LBN_CONFIG, M = w.LBN_MENU, R = w.LBN_R, IMG = JSON.parse(rd('source/immagini.json')), CR = JSON.parse(rd('source/crediti.json')), D = Object.fromEntries(LANGS.map(l => [l, dict(l)]));
const enc = s => 'data:image/svg+xml,' + encodeURIComponent(s).replace(/'/g, '%27').replace(/%20/g, ' ').replace(/%3D/g, '=').replace(/%3A/g, ':').replace(/%2F/g, '/').replace(/%22/g, "'");
const css = fs.readdirSync(path.join(S, 'css')).sort().map(f => rd('source/css/' + f)).join('\n').replace('/*TILE-LIGHT*/', `url("${enc(maiolica('#102D46', '#B49A65'))}")`).replace('/*TILE-DARK*/', `url("${enc(maiolica('#F5EFE2', '#B49A65'))}")`)
  .replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s*\n\s*/g, '\n').replace(/\n+/g, '\n').trim();
const IMGMIN = Object.fromEntries(Object.entries(IMG).map(([k, v]) => [k, { sizes: v.sizes, colore: v.colore, tipo: v.tipo }]));
const js = `window.LBN_IMG=${JSON.stringify(IMGMIN)};window.LBN_GAL=${JSON.stringify(GALLERY)};window.LBN_I18N=${JSON.stringify(D)};\n` + rd('services/api.js') + '\n' + ['render.js', 'core.js', 'menu.js', 'reserve.js', 'takeaway.js', 'gallery.js', 'main.js'].map(f => rd('source/js/' + f)).join('\n');
const sha = s => "'sha256-" + crypto.createHash('sha256').update(s, 'utf8').digest('base64') + "'";
const dom = C.production.domain || 'https://example.invalid';
function ld(l) { const days = { 1: 'Monday', 2: 'Tuesday', 3: 'Wednesday', 4: 'Thursday', 5: 'Friday', 6: 'Saturday', 0: 'Sunday' }, c = C.contact;
  return JSON.stringify({ '@context': 'https://schema.org', '@type': 'Restaurant', name: c.name, servesCuisine: ['Neapolitan', 'Italian', 'Pizza'], telephone: c.phone, ...(c.email ? { email: c.email } : {}), priceRange: '€€', address: { '@type': 'PostalAddress', streetAddress: c.street, postalCode: c.postalCode, addressLocality: c.city, addressRegion: 'Baden-Württemberg', addressCountry: c.country }, openingHoursSpecification: Object.entries(C.hours.week).filter(([, h]) => h).map(([d, h]) => ({ '@type': 'OpeningHoursSpecification', dayOfWeek: days[d], opens: h[0], closes: h[1] })), ...(PROD && C.production.domain ? { url: dom + (l === 'de' ? '/' : `/${l}/`) } : {}) }).replace(/</g, '\\u003c'); }
function head(l, o) { const t = D[l], e = R.esc, b = o.base, og = { de: 'de_DE', it: 'it_IT', en: 'en_GB' };
  const csp = `default-src 'none'; script-src ${o.scriptSrc}; style-src ${o.styleSrc}; img-src ${o.imgSrc}; font-src ${o.fontSrc}; connect-src ${C.api.MODE === 'production' && C.api.API_BASE_URL ? new URL(C.api.API_BASE_URL).origin : "'none'"}; form-action 'none'; base-uri 'none'`;
  return `<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="${csp}">
<title>${e(t['meta.title'])}</title>
<meta name="description" content="${e(t['meta.desc'])}">
${PROD && C.production.indexable && !C.demo ? LANGS.map(x => `<link rel="alternate" hreflang="${x}" href="${dom}${x === 'de' ? '/' : `/${x}/`}">`).join('\n') + `\n<link rel="alternate" hreflang="x-default" href="${dom}/">` : '<meta name="robots" content="noindex, nofollow">'}
<meta name="theme-color" content="#102D46">
<meta property="og:type" content="restaurant">
<meta property="og:site_name" content="La Bella Napoli">
<meta property="og:title" content="${e(t['meta.title'])}">
<meta property="og:description" content="${e(t['meta.desc'])}">
<meta property="og:locale" content="${og[l]}">
<meta property="og:image" content="${PROD ? dom + '/' : ''}assets/images/og.jpg">
${o.icon}
${o.preload}
${o.css}
<script type="application/ld+json">${ld(l)}</script>
<script>${BOOT}</script>`; }
const BOOT = `document.documentElement.className='js'`;
function html(l, o) {
  R.base = o.base + 'assets/images/'; R.inline = o.inline || null;
  const brand = (alt = '', compact = false, eager = false) => {
    const size = compact ? 180 : 512, file = `assets/images/logo-ristorante-${size}.png`;
    const src = o.brandInline ? o.brandInline[size] : o.base + file;
    return `<img class="brand-mark" src="${src}" width="${size}" height="${size}" alt="${R.esc(alt)}"${eager ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async">`;
  };
  return page({ lang: l, t: D[l], C, M, IMG, CR, R, brand, head: head(l, o), scripts: o.scripts });
}
const wr = (f, s) => { f = path.join(OUT, f); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, s); };
wr('assets/css/style.css', css); wr('assets/js/app.js', js);
const linked = b => ({ base: b, scriptSrc: `'self' file: ${sha(BOOT)}`, styleSrc: `'self' 'unsafe-inline' file:`, imgSrc: `'self' data: file:`, fontSrc: `'self' file:`,
  icon: `<link rel="icon" href="${b}assets/icons/favicon-32.png" type="image/png" sizes="32x32">\n<link rel="apple-touch-icon" href="${b}assets/icons/apple-touch-icon.png">`,
  preload: (PROD ? `<link rel="preload" href="${b}assets/fonts/bodoni-moda.woff2" as="font" type="font/woff2" crossorigin>\n` : '') + `<link rel="preload" as="image" imagesrcset="${IMG.disco.sizes.map(s => `${b}assets/images/${s[0]} ${s[1]}w`).join(', ')}" imagesizes="(min-width:900px) min(74vh,50vw), min(86vw,46vh)" fetchpriority="high">`,
  css: PROD ? `<style>${css.replaceAll('../fonts/', b + 'assets/fonts/')}</style>` : `<link rel="stylesheet" href="${b}assets/css/style.css?v=logo-20261231">`,
  scripts: `<script defer src="${b}configuration/site.config.js"></script>\n<script defer src="${b}configuration/menu.js"></script>\n<script>window.LBN_BASE=${JSON.stringify(b)};window.LBN_URLS=${JSON.stringify(PROD)}</script>\n<script defer src="${b}assets/js/app.js"></script>` });
if (PROD) {
  for (const dir of ['gestione', 'services']) fs.cpSync(path.join(ROOT, dir), path.join(OUT, dir), { recursive: true });
  fs.cpSync(path.join(ROOT, 'assets/logos'), path.join(OUT, 'assets/logos'), { recursive: true });
  wr('CNAME', rd('CNAME')); wr('.nojekyll', '');
  for (const f of ['configuration/site.config.js', 'configuration/menu.js']) wr(f, rd(f).replace(/demo:\s*true/, 'demo: true'));
  for (const d of ['images', 'fonts', 'icons']) fs.cpSync(path.join(ROOT, 'assets', d), path.join(OUT, 'assets', d), { recursive: true });
  for (const l of LANGS) { const o = linked(l === 'de' ? './' : '../'); const inl = o.scripts.match(/<script>(.*?)<\/script>/)[1]; o.scriptSrc = `'self' ${sha(BOOT)} ${sha(inl)}`; o.styleSrc = "'self' 'unsafe-inline'"; o.imgSrc = "'self' data:"; o.fontSrc = "'self'"; wr(l === 'de' ? 'index.html' : l + '/index.html', html(l, o)); }
  console.log('produzione simulata:', OUT);
} else {
  const DL = C.defaultLanguage, o = linked(''); const inl = o.scripts.match(/<script>(.*?)<\/script>/)[1]; o.scriptSrc += ' ' + sha(inl); wr('index.html', html(DL, o));
  // standalone: tutto in un file, una sola misura per immagine
  const b64 = (f, m) => `data:${m};base64,` + fs.readFileSync(path.join(ROOT, f)).toString('base64'), inline = {}, use = {};
  for (const [k, v] of Object.entries(IMG)) { const s = v.sizes, pick = k === 'disco' ? s[1] || s[0] : k === 'margherita' ? s[1] : s.find(x => x[1] <= 1000) || s[0]; const u = b64('assets/images/' + pick[0], 'image/webp'); use[k] = u; }
  const cssI = css.replace(/url\("?\.\.\/fonts\/([^")]+)"?\)/g, (_, f) => `url(${b64('assets/fonts/' + f, 'font/woff2')})`);
  const map = `window.LBN_INLINE=${JSON.stringify(use)};`, all = map + '\n' + rd('configuration/site.config.js') + '\n' + rd('configuration/menu.js') + '\n' + js;
  // nell'HTML le immagini restano segnaposto (data-img) e vengono assegnate dallo script, così ogni file compare una volta sola
  const safe = all.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');
  const so = { base: '', scriptSrc: `${sha(safe)} ${sha(BOOT)}`, styleSrc: "'unsafe-inline'", imgSrc: 'data:', fontSrc: 'data:', brandInline: { 180: b64('assets/images/logo-ristorante-180.png', 'image/png'), 512: b64('assets/images/logo-ristorante-512.png', 'image/png') }, icon: `<link rel="icon" href="${b64('assets/icons/favicon-32.png', 'image/png')}" type="image/png">`, preload: '', css: `<style>${cssI}</style>`, scripts: `<script>${safe}</script>` };
  for (const [k, v] of Object.entries(IMG)) for (const s of v.sizes) inline[s[0]] = 'data:image/gif;base64,R0lGODlhAQABAAAAACwAAAAAAQABAAA=#' + k;
  so.inline = inline; let h = html(DL, so).replace(/src="data:image\/gif;base64,R0lGODlhAQABAAAAACwAAAAAAQABAAA=#([\w-]+)"/g, 'src="data:image/gif;base64,R0lGODlhAQABAAAAACwAAAAAAQABAAA=" data-img="$1"').replace(/<meta property="og:image"[^>]*>\n/, '');
  wr('standalone.html', h); console.log('index.html', (fs.statSync(path.join(ROOT, 'index.html')).size / 1024 | 0) + ' KB', 'standalone', (h.length / 1048576).toFixed(1) + ' MB', 'css', (css.length / 1024 | 0), 'js', (js.length / 1024 | 0));
}
