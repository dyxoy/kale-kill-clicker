'use strict';
/* Les illustrations de la Chronique : une par chapitre, 800 × 450, dessinées avec les mêmes pièces que le décor. */

/* ═══ La boîte de pièces ═══ */
const ciel = arrets => { const [d, u] = degrade(arrets); return d + rect(0, 0, 800, 450, `fill="${u}"`); };
const lueur = (x, y, r, c = '#ffd27a', a = 0.9) => { const [d, u] = degrade([[0, c, a], [0.35, c, a * 0.4], [1, c, 0]], { radial: true }); return d + cercle(x, y, r, `fill="${u}"`); };
const terrain = (y, relief, graine, c, rudesse = 0.5) => poly([...crete(-20, 820, y, relief, graine, 6, rudesse), [820, 460], [-20, 460]], `fill="${c}"`);
const astres = (n, h, graine, c = '#fff') => Array.from({ length: n }, (_, i) => cercle(bruit(graine + i) * 800, bruit(graine + 200 + i) * h, 0.7 + bruit(graine + 400 + i) * 1.4, `fill="${c}" opacity="${r1(0.3 + bruit(graine + 600 + i) * 0.7)}"`)).join('');
const flocons = (n, graine, t = 2) => Array.from({ length: n }, (_, i) => cercle(bruit(graine + i) * 800, bruit(graine + 300 + i) * 450, t * (0.4 + bruit(graine + 500 + i)), `fill="#fff" opacity="${r1(0.4 + bruit(graine + 700 + i) * 0.6)}"`)).join('');
const croissant = (x, y, r, c = '#fff6d8', a = -30) => `<path ${pose(x, y, r / 10, a)} d="M6.4 -7.7A10 10 0 1 0 6.4 7.7A8.2 8.2 0 1 1 6.4 -7.7Z" fill="${c}"/>`;
const trait = (d, c, w, plus = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${plus}/>`;
const ell = (x, y, a, b, attrs) => `<ellipse cx="${r1(x)}" cy="${r1(y)}" rx="${r1(a)}" ry="${r1(b)}" ${attrs}/>`;
const repete = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const etoileCol = (x, y, r) => lueur(x, y, r * 7, '#fff0b8', 0.85) + trace(`M${x} ${y - r * 3.2}L${x + r * 0.17} ${y}L${x} ${y + r * 3.2}L${x - r * 0.17} ${y}ZM${x - r * 3.2} ${y}L${x} ${y + r * 0.17}L${x + r * 3.2} ${y}L${x} ${y - r * 0.17}Z`, 'fill="#fff6d0"') + poly(etoilePts(x, y, r, 5, 0.42), 'fill="#fff"');

const sapin = (x, y, h, c1, c2) => rect(x - h * 0.03, y - h * 0.12, h * 0.06, h * 0.14, 'fill="#2a1a10"') + repete(4, i => {
  const b = y - h * (0.08 + i * 0.21), l = h * (0.27 - i * 0.052), t = b - h * 0.34;
  return trace(`M${r1(x)} ${r1(t)}Q${r1(x - l * 0.3)} ${r1(b - h * 0.12)} ${r1(x - l)} ${r1(b)}Q${r1(x)} ${r1(b + h * 0.03)} ${r1(x + l)} ${r1(b)}Q${r1(x + l * 0.3)} ${r1(b - h * 0.12)} ${r1(x)} ${r1(t)}Z`, `fill="${c1}"`) + trace(`M${r1(x)} ${r1(t)}Q${r1(x + l * 0.3)} ${r1(b - h * 0.12)} ${r1(x + l)} ${r1(b)}Q${r1(x + l * 0.4)} ${r1(b + h * 0.02)} ${r1(x)} ${r1(b)}Z`, `fill="${c2}"`);
});
const nuage = (x, y, k, c, a = 1) => `<g ${pose(x, y, k)} fill="${c}" opacity="${a}"><path d="M-70 12C-92 12 -92 -12 -70 -12C-68 -34 -36 -38 -26 -22C-14 -46 30 -42 32 -14C54 -24 76 -8 68 12Z"/></g>`;
const fumee = (x, y, k, c, a = 0.8) => `<g ${pose(x, y, k)} fill="${c}" opacity="${a}"><path d="M-6 0C-22 -26 8 -40 -8 -70C-26 -104 14 -118 2 -156C40 -140 26 -104 34 -84C46 -56 14 -40 18 -22C20 -10 12 -4 6 0Z"/></g>`;
const tente = (x, y, l, h, c1, c2, ouverte = '#1a1208') => poly([[x - l / 2, y], [x - l * 0.12, y - h], [x + l * 0.3, y - h], [x + l / 2, y]], `fill="${c2}"`) + poly([[x - l / 2, y], [x - l * 0.12, y - h], [x + l * 0.22, y]], `fill="${c1}"`) + poly([[x - l * 0.2, y], [x - l * 0.12, y - h * 0.72], [x + l * 0.02, y]], `fill="${ouverte}"`);
const lanterne = (x, y, k = 1, feu = '#ffd873', halo = 60) => lueur(x, y, halo * k, '#ffcf6b', 0.8) + `<g ${pose(x, y, k)}>${trait('M-5 -11C-7 -22 7 -22 5 -11', '#1a1208', 1.8)}${rect(-6, -12, 12, 3.4, 'rx="1" fill="#1a1208"')}${trace('M-6 -9L6 -9L8 7L-8 7Z', `fill="${feu}"`)}${trace('M0 5C-4 1 -2 -2 0 -6C2 -2 4 1 0 5Z', 'fill="#fff7d8"')}${rect(-9, 7, 18, 4, 'rx="1.500" fill="#1a1208"')}</g>`;
const theierePiece = (x, y, k = 1, angle = 0) => `<g ${pose(x, y, k, angle)}>${trace('M-13 -22C-17 -9 -11 0 0 0C11 0 17 -9 13 -22Z', `fill="${COULEURS.cobalt}"`)}${trace('M4 -22C8 -10 6 -2 1 0C11 0 17 -9 13 -22Z', 'fill="#86a9ee"')}${trace('M12 -17C20 -17 20 -26 27 -28L27 -24C24 -22 22 -9 11 -9Z', `fill="${COULEURS.cobalt}"`)}${trait('M-13 -19C-25 -23 -25 -5 -12 -7', COULEURS.cobalt, 3)}${trace('M-14 -22L14 -22C10 -29 -10 -29 -14 -22Z', 'fill="#1b3f8a"')}${cercle(0, -30, 2.8, `fill="${COULEURS.souci}"`)}${cercle(-3, -12, 3.2, 'fill="#fff" opacity=".9"')}${cercle(-3, -12, 1.4, `fill="${COULEURS.rani}"`)}</g>`;
const tasse = (x, y, k = 1, c = '#f6f2e4') => `<g ${pose(x, y, k)}>${trace('M-7 -9L7 -9C7 -2 4 0 0 0C-4 0 -7 -2 -7 -9Z', `fill="${c}"`)}${ell(0, -9, 7, 2, 'fill="#8a4b1f"')}</g>`;
const cloche = (x, y, k = 1, ruban = COULEURS.vermillon) => `<g ${pose(x, y, k)}>${trait('M0 -34C-16 -52 -34 -46 -40 -62M0 -34C14 -54 30 -44 38 -58', ruban, 6)}${trace('M-20 14C-14 6 -15 -22 -8 -30C-4 -35 4 -35 8 -30C15 -22 14 6 20 14Z', `fill="${COULEURS.souci}"`)}${trace('M4 -33C14 -28 12 4 20 14L6 14C8 -4 8 -22 4 -33Z', 'fill="#fff0b0"')}${trace('M-20 14C-14 6 -15 -22 -8 -30C-10 -10 -10 4 -12 14Z', 'fill="#b87a12"')}${ell(0, 14, 20, 4.4, 'fill="#8a5a0c"')}${cercle(0, 20, 5, 'fill="#5a3a08"')}</g>`;
const sabre = (x, y, k = 1, angle = 0) => `<g ${pose(x, y, k, angle)}>${trace('M-5 0L6 0C9 -40 6 -86 -4 -126C-6 -84 -7 -40 -5 0Z', `fill="${A.acier}"`)}${trace('M1 0L6 0C9 -40 6 -86 -4 -126C2 -84 3 -40 1 0Z', `fill="${A.acierC}"`)}${trace('M-15 -2C-6 2 6 2 15 -2L15 5C6 9 -6 9 -15 5Z', `fill="${A.or}"`)}${rect(-4, 5, 8, 24, `rx="2.500" fill="${A.cuir}"`)}${cercle(0, 32, 5.5, `fill="${A.or}"`)}</g>`;

/** Drapeau au vent ; `quoi` = 'pk' ou 'in'. x, y = coin haut du côté de la hampe. */
function drapeauVent(x, y, l, { phase = 0, amp = 0.06, quoi = 'pk', sens = 1, tombe = 0 } = {}) {
  const h = l / 1.5, onde = u => amp * l * Math.sin(u * 7 + phase) * Math.min(1, u * 2.2) + tombe * l * u * u;
  const f = (u, v) => [x + sens * u * l * (1 - 0.03), y + v * h + onde(u)];
  const N = 26, bande = (u0, u1, v0, v1) => { const a = [], b = []; for (let i = 0; i <= N; i++) { const u = u0 + (u1 - u0) * i / N; a.push(f(u, v0)); b.unshift(f(u, v1)); } return [...a, ...b]; };
  let s = '';
  if (quoi === 'pk') {
    s += poly(bande(0, 0.26, 0, 1), 'fill="#fff"') + poly(bande(0.25, 1, 0, 1), 'fill="#02522a"');
    const champ = 1.125, d = Math.hypot(champ, 1), ux = -champ / d, uy = 1 / d, sur = t => [1.5 + ux * t, uy * t], [px, py] = sur(d / 2), [ox, oy] = sur(0.65), [sx, sy] = sur(0.515);
    /* croissant : arc extérieur, puis arc intérieur en sens inverse */
    const dd = Math.hypot(ox - px, oy - py), dir = Math.atan2(oy - py, ox - px), al = Math.acos((0.09 + dd * dd - 0.275 ** 2) / (0.6 * dd)), be = Math.acos((0.275 ** 2 + dd * dd - 0.09) / (0.55 * dd)), pts = [];
    for (let i = 0; i <= 30; i++) { const t = dir + al + (2 * Math.PI - 2 * al) * i / 30; pts.push([px + 0.3 * Math.cos(t), py + 0.3 * Math.sin(t)]); }
    for (let i = 0; i <= 24; i++) { const t = dir + Math.PI + be - 2 * be * i / 24; pts.push([ox + 0.275 * Math.cos(t), oy + 0.275 * Math.sin(t)]); }
    const vers = p => f(p[0] / 1.5, p[1]);
    s += poly(pts.map(vers), 'fill="#fff"') + poly(etoilePts(sx, sy, 0.1, 5, 0.382, Math.atan2(-uy, -ux) + Math.PI / 2).map(vers), 'fill="#fff"');
  } else {
    s += poly(bande(0, 1, 0, 1 / 3), 'fill="#FF9933"') + poly(bande(0, 1, 1 / 3, 2 / 3), 'fill="#fff"') + poly(bande(0, 1, 2 / 3, 1), 'fill="#138808"');
    const [cx, cy] = f(0.5, 0.5), r = h * 0.135;
    s += cercle(cx, cy, r, `fill="none" stroke="#000080" stroke-width="${r1(r * 0.16)}"`) + repete(12, i => { const a = i * Math.PI / 12; return trait(`M${r1(cx - r * Math.cos(a))} ${r1(cy - r * Math.sin(a))}L${r1(cx + r * Math.cos(a))} ${r1(cy + r * Math.sin(a))}`, '#000080', r1(r * 0.07)); }) + cercle(cx, cy, r * 0.16, 'fill="#000080"');
  }
  /* les plis : un seul dégradé, sinon les bandes se voient */
  const plis = Array.from({ length: 15 }, (_, i) => { const u = i / 14, p = Math.cos(u * 7 + phase) * Math.min(1, u * 3); return [r1(u * 1000) / 1000, p > 0 ? '#000' : '#fff', r1(Math.abs(p) * (p > 0 ? 260 : 130)) / 1000]; });
  const [dp, up] = degrade(sens > 0 ? plis : plis.map(([o, c, v]) => [r1((1 - o) * 1000) / 1000, c, v]).reverse(), { angle: 0 });
  s += dp + poly(bande(0, 1, 0, 1), `fill="${up}"`);
  return s;
}
const hampe = (x, y0, y1, k = 1) => rect(x - 3.4 * k, y0, 6.8 * k, y1 - y0, 'fill="#4a2f1d"') + rect(x + 0.6 * k, y0, 2.8 * k, y1 - y0, 'fill="#8a5c36"') + cercle(x, y0 - 3 * k, 5 * k, 'fill="#c99427"');

/** Petit personnage, 100 unités de haut, les pieds en (0, 0). */
function perso({ x, y, k = 1, c = '#e8dcc0', bas = '#cbbd96', peau = '#a8673e', coiffe = '', cc = '#f8f2df', barbe = '', bg, bd, assis, dos, ombre = 1, chale, fusil, angle = 0, miroir, crete: aigrette, langot, plus = '' }) {
  let s = '';
  if (langot) { c = peau; bas = peau; }
  const membre = (e, m, sens) => { const q = coude(e, m, 17, 17, sens); return trait(`M${e[0]} ${e[1]}L${r1(q[0])} ${r1(q[1])}L${m[0]} ${m[1]}`, c, 8.5) + cercle(m[0], m[1], 4.2, `fill="${peau}"`); };
  const h = assis ? 34 : 0;
  s += assis ? trace('M-26 -6C-30 -20 -14 -26 0 -26C14 -26 30 -20 26 -6C20 2 -20 2 -26 -6Z', `fill="${bas}"`) + trace('M0 -26C14 -26 30 -20 26 -6C22 0 10 1 0 1Z', 'fill="#000" opacity=".16"')
    : rect(-13, -26, 10.5, 25, `fill="${bas}"`) + rect(2.5, -26, 10.5, 25, `fill="${bas}"`) + rect(-15, -4, 13, 5, 'rx="2" fill="#2b190f"') + rect(2, -4, 13, 5, 'rx="2" fill="#2b190f"');
  if (dos === undefined && bg && bg[2]) s += membre([-15, -72 + h], bg, bg[2]);
  s += `<g transform="translate(0 ${h})">` + (langot ? trace('M-10 -80C-24 -79 -24 -66 -18 -54L-15 -36L-14 -18L14 -18L15 -36L18 -54C24 -66 24 -79 10 -80Z', `fill="${c}"`) + trace('M3 -80L10 -80C24 -79 24 -66 18 -54L15 -36L14 -18L5 -18C8 -40 8 -60 3 -80Z', 'fill="#000" opacity=".17"') + trait('M-13 -62Q-6 -58 0 -62Q6 -58 13 -62M0 -60V-44', 'rgba(60,25,10,.35)', 1.6) + trace('M-16 -38L16 -38L15 -26L6 -18L-6 -18L-15 -26Z', `fill="${langot}"`) : trace('M-10 -80C-20 -78 -21 -66 -20 -54L-23 -20L23 -20L20 -54C21 -66 20 -78 10 -80Z', `fill="${c}"`) + trace('M2 -80L10 -80C20 -78 21 -66 20 -54L23 -20L4 -20C8 -40 8 -60 2 -80Z', `fill="#000" opacity="${r1(0.17 * ombre * 100) / 100}"`));
  if (assis) s = s.replace('L-23 -20L23 -20L', 'L-21 -34L21 -34L').replace('L23 -20L4 -20C8 -40', 'L21 -34L5 -34C8 -46');
  if (chale) s += trace('M-20 -76C-8 -84 12 -84 20 -74L23 -44C12 -54 -4 -62 -20 -62Z', `fill="${chale}"`) + trait('M-20 -62C-4 -62 12 -54 23 -44', COULEURS.vermillon, 1.8);
  s += rect(-4, -84, 8, 7, `fill="${peau}"`) + ell(0, -91, 8.4, 9.6, `fill="${dos ? '#1c110b' : peau}"`);
  if (!dos) s += trace('M2 -100C10 -99 10 -84 2 -81Z', 'fill="#000" opacity=".14"');
  if (barbe && !dos) s += trace('M-8.400 -92C-8 -78 -3 -75 0 -75C3 -75 8 -78 8.400 -92C6 -87 3 -88 0 -88C-3 -88 -6 -87 -8.400 -92Z', `fill="${barbe}"`);
  if (coiffe === 'turban') s += trace('M-11 -92C-16 -110 16 -110 11 -92C4 -97 -4 -97 -11 -92Z', `fill="${cc}"`) + trace('M2 -105C14 -105 14 -97 11 -92C8 -94 5 -95 2 -96Z', 'fill="#000" opacity=".15"') + trait('M-11 -95C-3 -98 5 -101 9 -103', 'rgba(0,0,0,.22)', 1.2);
  if (coiffe === 'dastar') s += trace('M-12 -91C-17 -108 -4 -113 0 -113C4 -113 17 -108 12 -91C8 -98 4 -102 0 -103C-4 -102 -8 -98 -12 -91Z', `fill="${cc}"`) + trait('M-11 -97C-6 -103 -2 -106 0 -108M11 -97C6 -103 2 -106 0 -108', 'rgba(0,0,0,.25)', 1.2);
  if (coiffe === 'casque') s += trace('M-15 -94C-10 -97 -10 -105 0 -105C10 -105 10 -97 15 -94C8 -92 -8 -92 -15 -94Z', `fill="${cc}"`) + trace('M0 -105C10 -105 10 -97 15 -94C10 -93 5 -92.500 0 -92.500Z', 'fill="#000" opacity=".2"');
  if (coiffe === 'pakol') s += ell(0, -97, 11, 4, `fill="${cc}"`) + ell(0, -101, 8, 3.6, `fill="${cc}"`) + ell(0, -97.5, 11, 2, 'fill="#000" opacity=".18"');
  if (coiffe === 'topi') s += trace('M-8 -96C-8 -103 8 -103 8 -96Z', `fill="${cc}"`);
  if (coiffe === 'cheveux') s += trace('M-9 -90C-11 -104 11 -104 9 -90C6 -96 -4 -98 -9 -90Z', 'fill="#1c110b"');
  if (coiffe === 'dupatta') s += trace('M0 -104C-14 -104 -13 -90 -15 -78C-20 -70 -21 -60 -20 -50L-6 -78C-9 -88 -8 -97 0 -98C8 -97 9 -88 6 -78L20 -50C21 -60 20 -70 15 -78C13 -90 14 -104 0 -104Z', `fill="${cc}"`) + trace('M0 -104C14 -104 13 -90 15 -78C20 -70 21 -60 20 -50L10 -69C12 -86 10 -100 0 -104Z', 'fill="#000" opacity=".15"');
  if (aigrette) s += trace('M-3 -106L-8 -118L-3 -115L0 -120L3 -115L8 -118L4 -106Z', `fill="${cc}"`) + trace('M10 -100C18 -100 20 -92 28 -94C24 -88 26 -84 22 -80C18 -88 12 -88 10 -94Z', `fill="${cc}"`) + trace('M0 -88.500C-4 -91 -9 -87 -13 -90C-10 -84 -4 -85 0 -86C4 -85 10 -84 13 -90C9 -87 4 -91 0 -88.500Z', 'fill="#1c110b"');
  s += '</g>';
  if (bd) s += membre([15, -72 + h], bd, bd[2] || 1);
  if (bg && !bg[2]) s += membre([-15, -72 + h], bg, -1);
  if (fusil) s += trait(`M${fusil}`, '#3a2315', 4) + trait(`M${fusil}`, '#6d7f7c', 1.4);
  return `<g ${pose(x, y, k, angle, miroir)}>${s}${plus}</g>`;
}
const arhamP = o => perso({ c: A.tissu, bas: A.pant, coiffe: 'turban', barbe: A.poil, crete: o.coiffe !== 'casque', chale: A.chale, ...o });
const harnam = o => perso({ c: '#8d8a5c', bas: '#6f6d46', peau: '#9c6238', coiffe: 'dastar', cc: '#D9541E', barbe: '#241509', ...o });
const yusuf = o => perso({ c: '#e9e4d2', bas: '#d5ccb0', coiffe: 'topi', cc: '#0E8A4C', k: 0.62, ...o });
const soldat = o => perso({ c: '#8f8455', bas: '#756b43', coiffe: 'casque', cc: '#5d6339', ...o });
/** Rangs de têtes vues de dos. */
const foule = (x0, x1, y, n, k, graine, teintes = ['#f8f2df', '#E4431F', '#F5B21B', '#17A8A6', '#E0206E', '#d8c493', '#0E8A4C']) => Array.from({ length: n }, (_, i) => {
  const x = x0 + (x1 - x0) * (i + 0.5 * bruit(graine + i)) / n, c = teintes[Math.floor(bruit(graine + 50 + i) * teintes.length)], h = y + (bruit(graine + 90 + i) - 0.5) * 9 * k;
  return `<g ${pose(x, h, k)}>${trace('M-19 40C-20 14 -13 6 0 6C13 6 20 14 19 40Z', `fill="${['#d8c493', '#e8dcc0', '#8fb3a0', '#b9a06a', '#7b94a8'][Math.floor(bruit(graine + 130 + i) * 5)]}"`)}${cercle(0, -4, 10, 'fill="#5a3420"')}${trace('M-11 -4C-15 -20 15 -20 11 -4C5 1 -5 1 -11 -4Z', `fill="${c}"`)}${trace('M2 -16C15 -16 14 -8 11 -4C8 -1 5 0 2 0Z', 'fill="#000" opacity=".16"')}</g>`;
}).join('');
/** La silhouette du col : les deux épaules et l'entaille. */
const colEtoile = (nx, ny, pied, c = ROCHE_MI) => pic(nx, pied, 520, (pied - ny) * 0.86, 31, { clair: '#5d8ea3', sombre: '#38647a', neige: '#cfe3ea', neigeOmbre: '#7fa8ba', part: 0.4 }) + etoileCol(nx, ny, 9) + pic(nx - 230, pied + 10, 520, (pied - ny) * 1.5, 5, { ...c, part: 0.4 }) + pic(nx + 250, pied + 10, 560, (pied - ny) * 1.62, 52, { ...c, part: 0.42 });
const NEIGE_NUIT = { clair: '#4a7b92', sombre: '#1f4459', neige: '#e4f1f4', neigeOmbre: '#8fb4c4' };
const casqueBaton = (x, y, k = 1) => trait(`M${x} ${y}L${x} ${y - 34 * k}`, '#3a2315', 3 * k) + `<g ${pose(x, y - 34 * k, k)}>${trace('M-15 2C-10 -1 -10 -10 0 -10C10 -10 10 -1 15 2C8 4 -8 4 -15 2Z', 'fill="#5d6339"')}${trace('M0 -10C10 -10 10 -1 15 2C10 3 5 3.500 0 3.500Z', 'fill="#8c9458"')}</g>`;

const SCENES = {};
