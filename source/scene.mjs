// Illustrazioni originali generate: Vesuvio inciso, acqua, maiolica.
const rnd = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const K = [[0,0],[80,8],[170,30],[240,72],[292,114],[338,138],[378,133],[414,138],[448,190],[484,246],[508,259],[530,249],[552,260],[572,255],[610,214],[668,150],[745,90],[840,42],[930,13],[1000,0]];
const h = x => { let i = K.findIndex(k => k[0] >= x); if (i <= 0) return K[0][1]; const [x0,y0] = K[i-1], [x1,y1] = K[i], a = K[i-2] || K[i-1], b = K[i+1] || K[i], t = (x-x0)/(x1-x0), m0 = (y1-a[1])/(x1-a[0])*(x1-x0), m1 = (b[1]-y0)/(b[0]-x0)*(x1-x0), t2=t*t, t3=t2*t; return (2*t3-3*t2+1)*y0+(t3-2*t2+t)*m0+(-2*t3+3*t2)*y1+(t3-t2)*m1; };
const H = 270, f = n => n.toFixed(1);
export function vesuvio() {
  let ridge = 'M0 270'; for (let x = 4; x <= 1000; x += 6) ridge += `L${x} ${f(H-h(x))}`;
  const r = rnd(77); let hat = '', dark = '';
  for (let i = 0; i < 150; i++) {
    const x = 60 + i * 5.9 + r() * 3, top = H - h(x); if (h(x) < 14) continue;
    const cx = x < 395 ? 345 : 530, out = (x - cx) * .16, a = r() * .22, z = .45 + r() * .55, L = H - top;
    const sx = x + out * a, sy = top + 4 + L * a, ex = x + out * z, ey = top + L * z;
    const d = `M${f(sx)} ${f(sy)}Q${f((sx+ex)/2 + (x > cx ? -3 : 3))} ${f((sy+ey)/2)} ${f(ex)} ${f(Math.min(H, ey))}`;
    if (x > cx) dark += d; else if (i % 2) hat += d;
  }
  return `<svg class="vesuv" viewBox="0 0 1000 270" aria-hidden="true" focusable="false"><path class="v-f" d="${ridge}L1000 270Z"/><path class="v-h" d="${hat}"/><path class="v-h d" d="${dark}"/><path class="v-r" d="${ridge}"/></svg>`;
}
export function acqua() {
  const r = rnd(41); let s = '', y = 7, g = 9;
  for (let i = 0; i < 15; i++) { let x = -40 - r() * 80; const w = 46 + i * 7, a = 1.6 + i * .42; let d = '';
    while (x < 1640) { const seg = 2 + Math.floor(r() * 5); d += `M${f(x)} ${f(y)}`; for (let k = 0; k < seg; k++) { d += `q${f(w/4)} ${f(k % 2 ? a : -a)} ${f(w/2)} 0`; x += w/2; } x += 24 + r() * 90; }
    s += `<path d="${d}" opacity="${(.62 - i * .028).toFixed(2)}"/>`; y += g; g += 1.7; }
  return `<svg class="waves" viewBox="0 0 1600 320" preserveAspectRatio="xMidYMin slice" aria-hidden="true" focusable="false">${s}</svg>`;
}
// Piastrella 80x80: quarti d'arco, foglia e onda. Motivo originale.
export const maiolica = (a, b, bg) => `<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="0 0 80 80">${bg ? `<rect width="80" height="80" fill="${bg}"/>` : ''}<g fill="none" stroke="${a}" stroke-width="1.6"><circle cx="0" cy="0" r="30"/><circle cx="80" cy="0" r="30"/><circle cx="0" cy="80" r="30"/><circle cx="80" cy="80" r="30"/><circle cx="0" cy="0" r="22"/><circle cx="80" cy="0" r="22"/><circle cx="0" cy="80" r="22"/><circle cx="80" cy="80" r="22"/></g><g fill="${a}"><path d="M40 12C47 22 47 30 40 38C33 30 33 22 40 12Z"/><path d="M40 68C33 58 33 50 40 42C47 50 47 58 40 68Z"/><path d="M12 40C22 33 30 33 38 40C30 47 22 47 12 40Z"/><path d="M68 40C58 47 50 47 42 40C50 33 58 33 68 40Z"/></g><g fill="${b}"><circle cx="40" cy="40" r="3.600"/><circle cx="0" cy="0" r="9"/><circle cx="80" cy="0" r="9"/><circle cx="0" cy="80" r="9"/><circle cx="80" cy="80" r="9"/></g></svg>`;
