'use strict';
/* Les trois vignettes des fiches : le retour, la relève et le générique. 800 × 450, dessinées avec les mêmes pièces que le décor.
   L'histoire, elle, se regarde : ses films sont dans cine/. */

/* ═══ La boîte de pièces ═══ */
const ciel = arrets => { const [d, u] = degrade(arrets); return d + rect(0, 0, 800, 450, `fill="${u}"`); };
const lueur = (x, y, r, c = '#ffd27a', a = 0.9) => { const [d, u] = degrade([[0, c, a], [0.35, c, a * 0.4], [1, c, 0]], { radial: true }); return d + cercle(x, y, r, `fill="${u}"`); };
const astres = (n, h, graine, c = '#fff') => Array.from({ length: n }, (_, i) => cercle(bruit(graine + i) * 800, bruit(graine + 200 + i) * h, 0.7 + bruit(graine + 400 + i) * 1.4, `fill="${c}" opacity="${r1(0.3 + bruit(graine + 600 + i) * 0.7)}"`)).join('');
const trait = (d, c, w, plus = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${plus}/>`;
const ell = (x, y, a, b, attrs) => `<ellipse cx="${r1(x)}" cy="${r1(y)}" rx="${r1(a)}" ry="${r1(b)}" ${attrs}/>`;
const repete = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const etoileCol = (x, y, r) => lueur(x, y, r * 7, '#fff0b8', 0.85) + trace(`M${x} ${y - r * 3.2}L${x + r * 0.17} ${y}L${x} ${y + r * 3.2}L${x - r * 0.17} ${y}ZM${x - r * 3.2} ${y}L${x} ${y + r * 0.17}L${x + r * 3.2} ${y}L${x} ${y - r * 0.17}Z`, 'fill="#fff6d0"') + poly(etoilePts(x, y, r, 5, 0.42), 'fill="#fff"');
const tasse = (x, y, k = 1, c = '#f6f2e4') => `<g ${pose(x, y, k)}>${trace('M-7 -9L7 -9C7 -2 4 0 0 0C-4 0 -7 -2 -7 -9Z', `fill="${c}"`)}${ell(0, -9, 7, 2, 'fill="#8a4b1f"')}</g>`;

/** Drapeau au vent ; x, y = coin haut du côté de la hampe. */
function drapeauVent(x, y, l, { phase = 0, amp = 0.06 } = {}) {
  const h = l / 1.5, onde = u => amp * l * Math.sin(u * 7 + phase) * Math.min(1, u * 2.2);
  const f = (u, v) => [x + u * l * 0.97, y + v * h + onde(u)];
  const N = 26, bande = (u0, u1, v0, v1) => { const a = [], b = []; for (let i = 0; i <= N; i++) { const u = u0 + (u1 - u0) * i / N; a.push(f(u, v0)); b.unshift(f(u, v1)); } return [...a, ...b]; };
  let s = poly(bande(0, 0.26, 0, 1), 'fill="#fff"') + poly(bande(0.25, 1, 0, 1), 'fill="#02522a"');
  const champ = 1.125, d = Math.hypot(champ, 1), ux = -champ / d, uy = 1 / d, sur = t => [1.5 + ux * t, uy * t], [px, py] = sur(d / 2), [ox, oy] = sur(0.65), [sx, sy] = sur(0.515);
  /* croissant : arc extérieur, puis arc intérieur en sens inverse */
  const dd = Math.hypot(ox - px, oy - py), dir = Math.atan2(oy - py, ox - px), al = Math.acos((0.09 + dd * dd - 0.275 ** 2) / (0.6 * dd)), be = Math.acos((0.275 ** 2 + dd * dd - 0.09) / (0.55 * dd)), pts = [];
  for (let i = 0; i <= 30; i++) { const t = dir + al + (2 * Math.PI - 2 * al) * i / 30; pts.push([px + 0.3 * Math.cos(t), py + 0.3 * Math.sin(t)]); }
  for (let i = 0; i <= 24; i++) { const t = dir + Math.PI + be - 2 * be * i / 24; pts.push([ox + 0.275 * Math.cos(t), oy + 0.275 * Math.sin(t)]); }
  const vers = p => f(p[0] / 1.5, p[1]);
  s += poly(pts.map(vers), 'fill="#fff"') + poly(etoilePts(sx, sy, 0.1, 5, 0.382, Math.atan2(-uy, -ux) + Math.PI / 2).map(vers), 'fill="#fff"');
  /* les plis : un seul dégradé, sinon les bandes se voient */
  const plis = Array.from({ length: 15 }, (_, i) => { const u = i / 14, p = Math.cos(u * 7 + phase) * Math.min(1, u * 3); return [r1(u * 1000) / 1000, p > 0 ? '#000' : '#fff', r1(Math.abs(p) * (p > 0 ? 260 : 130)) / 1000]; });
  const [dp, up] = degrade(plis, { angle: 0 });
  s += dp + poly(bande(0, 1, 0, 1), `fill="${up}"`);
  return s;
}
const hampe = (x, y0, y1, k = 1) => rect(x - 3.4 * k, y0, 6.8 * k, y1 - y0, 'fill="#4a2f1d"') + rect(x + 0.6 * k, y0, 2.8 * k, y1 - y0, 'fill="#8a5c36"') + cercle(x, y0 - 3 * k, 5 * k, 'fill="#c99427"');

/** Petit personnage, 100 unités de haut, les pieds en (0, 0). */
function perso({ x, y, k = 1, c = '#e8dcc0', bas = '#cbbd96', peau = '#a8673e', coiffe = '', cc = '#f8f2df', barbe = '', bg, bd, assis, fusil, echarpe, plus = '' }) {
  const membre = (e, m, sens) => { const q = coude(e, m, 17, 17, sens); return trait(`M${e[0]} ${e[1]}L${r1(q[0])} ${r1(q[1])}L${m[0]} ${m[1]}`, c, 8.5) + cercle(m[0], m[1], 4.2, `fill="${peau}"`); };
  const h = assis ? 34 : 0;
  let s = assis ? trace('M-26 -6C-30 -20 -14 -26 0 -26C14 -26 30 -20 26 -6C20 2 -20 2 -26 -6Z', `fill="${bas}"`) + trace('M0 -26C14 -26 30 -20 26 -6C22 0 10 1 0 1Z', 'fill="#000" opacity=".16"')
    : rect(-13, -26, 10.5, 25, `fill="${bas}"`) + rect(2.5, -26, 10.5, 25, `fill="${bas}"`) + rect(-15, -4, 13, 5, 'rx="2" fill="#2b190f"') + rect(2, -4, 13, 5, 'rx="2" fill="#2b190f"');
  if (echarpe) s += `<g class="a-chale" style="transform-origin:8px ${h - 76}px"><g transform="translate(0 ${h - 34})">${trace('M8 -46C18 -53 26 -42 38 -49L41 -36C31 -31 20 -40 9 -35Z', `fill="${A.vert}"`)}${trace('M9 -39C19 -44 29 -36 39.500 -42L41 -36C31 -31 20 -40 9 -35Z', `fill="${A.vertO}"`)}${trace('M31 -47.500L34 -48L37 -35L34 -34.500Z', `fill="${A.or}"`)}</g></g>`;
  s += `<g transform="translate(0 ${h})">` + trace(assis ? 'M-10 -80C-20 -78 -21 -66 -20 -54L-21 -34L21 -34L20 -54C21 -66 20 -78 10 -80Z' : 'M-10 -80C-20 -78 -21 -66 -20 -54L-23 -20L23 -20L20 -54C21 -66 20 -78 10 -80Z', `fill="${c}"`) + trace(assis ? 'M2 -80L10 -80C20 -78 21 -66 20 -54L21 -34L5 -34C8 -46 8 -60 2 -80Z' : 'M2 -80L10 -80C20 -78 21 -66 20 -54L23 -20L4 -20C8 -40 8 -60 2 -80Z', 'fill="#000" opacity=".17"')
    + rect(-4, -84, 8, 7, `fill="${peau}"`) + ell(0, -91, 8.4, 9.6, `fill="${peau}"`) + trace('M2 -100C10 -99 10 -84 2 -81Z', 'fill="#000" opacity=".14"');
  if (barbe) s += trace('M-8.400 -92C-8 -78 -3 -75 0 -75C3 -75 8 -78 8.400 -92C6 -87 3 -88 0 -88C-3 -88 -6 -87 -8.400 -92Z', `fill="${barbe}"`);
  if (echarpe) s += trace('M-13 -78C-14 -86 -8 -83 0 -80C8 -83 15 -86 13 -78C11 -70 5 -68 0 -68C-6 -68 -12 -70 -13 -78Z', `fill="${A.vert}"`) + trait('M-11 -79C-4 -74 5 -74 11 -79', A.vertO, 1.4) + trace('M2 -72L11 -73L13 -48L5 -47Z', `fill="${A.vert}"`) + trace('M4.300 -53L12.600 -54L12.900 -50.500L4.600 -49.500Z', `fill="${A.or}"`);
  if (coiffe === 'boucles') s += trace('M-8.600 -97C-9.600 -93 -9 -91 -8.500 -89L-7 -93L-6 -98ZM8.600 -97C9.600 -93 9 -91 8.500 -89L7 -93L6 -98Z', `fill="${A.poil}" opacity=".6"`) + trace('M-9 -96C-12 -99 -11 -104 -8 -104C-8 -108 -4 -109 -2 -107C1 -110 5 -108 5 -106C9 -107 11 -103 9.500 -101C11.500 -99 11 -97 9 -96C7 -98 5 -97 4 -98.500C2 -97 0 -97 -1 -98.500C-3 -97 -5 -98 -6 -97C-7 -96.500 -8 -97 -9 -96Z', `fill="${A.poil}"`);
  if (coiffe === 'turban') s += trace('M-11 -92C-16 -110 16 -110 11 -92C4 -97 -4 -97 -11 -92Z', `fill="${cc}"`) + trace('M2 -105C14 -105 14 -97 11 -92C8 -94 5 -95 2 -96Z', 'fill="#000" opacity=".15"') + trait('M-11 -95C-3 -98 5 -101 9 -103', 'rgba(0,0,0,.22)', 1.2);
  if (coiffe === 'dastar') s += trace('M-12 -91C-17 -108 -4 -113 0 -113C4 -113 17 -108 12 -91C8 -98 4 -102 0 -103C-4 -102 -8 -98 -12 -91Z', `fill="${cc}"`) + trait('M-11 -97C-6 -103 -2 -106 0 -108M11 -97C6 -103 2 -106 0 -108', 'rgba(0,0,0,.25)', 1.2);
  if (coiffe === 'casque') s += trace('M-15 -94C-10 -97 -10 -105 0 -105C10 -105 10 -97 15 -94C8 -92 -8 -92 -15 -94Z', `fill="${cc}"`) + trace('M0 -105C10 -105 10 -97 15 -94C10 -93 5 -92.500 0 -92.500Z', 'fill="#000" opacity=".2"');
  if (coiffe === 'pakol') s += ell(0, -97, 11, 4, `fill="${cc}"`) + ell(0, -101, 8, 3.6, `fill="${cc}"`) + ell(0, -97.5, 11, 2, 'fill="#000" opacity=".18"');
  if (coiffe === 'topi') s += trace('M-8 -96C-8 -103 8 -103 8 -96Z', `fill="${cc}"`);
  if (coiffe === 'cheveux') s += trace('M-9 -90C-11 -104 11 -104 9 -90C6 -96 -4 -98 -9 -90Z', 'fill="#1c110b"');
  s += '</g>';
  if (bd) s += membre([15, -72 + h], bd, bd[2] || 1);
  if (bg) s += membre([-15, -72 + h], bg, -1);
  if (fusil) s += trait(`M${fusil}`, '#3a2315', 4) + trait(`M${fusil}`, '#6d7f7c', 1.4);
  return `<g ${pose(x, y, k)}>${s}${plus}</g>`;
}
const arhamP = o => perso({ c: A.noir, bas: A.pant, coiffe: 'boucles', barbe: A.poil, echarpe: true, ...o });
const harnam = o => perso({ c: '#8d8a5c', bas: '#6f6d46', peau: '#9c6238', coiffe: 'dastar', cc: '#D9541E', barbe: '#241509', ...o });
const yusuf = o => perso({ c: '#e9e4d2', bas: '#d5ccb0', coiffe: 'topi', cc: '#0E8A4C', k: 0.62, ...o });
const soldat = o => perso({ c: '#8f8455', bas: '#756b43', coiffe: 'casque', cc: '#5d6339', ...o });
/** La silhouette du col : les deux épaules et l'entaille. */
const colEtoile = (nx, ny, pied, c = ROCHE_MI) => pic(nx, pied, 520, (pied - ny) * 0.86, 31, { clair: '#5d8ea3', sombre: '#38647a', neige: '#cfe3ea', neigeOmbre: '#7fa8ba', part: 0.4 }) + etoileCol(nx, ny, 9) + pic(nx - 230, pied + 10, 520, (pied - ny) * 1.5, 5, { ...c, part: 0.4 }) + pic(nx + 250, pied + 10, 560, (pied - ny) * 1.62, 52, { ...c, part: 0.42 });

/* ═══ Les vignettes ═══ */
const SCENES = {};

/* La relève : la ligne de cessez-le-feu, et le même salut des deux côtés. */
SCENES.ligne = () => ciel([[0, '#3f8ea6'], [0.5, '#a9dcd4'], [0.85, '#fdf0c0'], [1, '#fbe0a0']]) + lueur(400, 180, 300, '#fff6d8', 0.9) + pic(90, 356, 520, 280, 257, { clair: '#8fb6c0', sombre: '#5f8f9e', neige: '#fff', neigeOmbre: '#cfe6ea', part: 0.4 }) + pic(720, 356, 560, 310, 267, { clair: '#8fb6c0', sombre: '#5f8f9e', neige: '#fff', neigeOmbre: '#cfe6ea', part: 0.4 })
  + poly([...crete(-20, 820, 330, 22, 261, 6), [820, 460], [-20, 460]], 'fill="#6d9a5a"') + poly([...crete(-20, 820, 352, 16, 263, 6), [820, 460], [-20, 460]], 'fill="#86ad62"') + repete(6, i => ell(60 + bruit(i + 3) * 700, 366 + bruit(i + 33) * 60, 40 + bruit(i + 63) * 30, 8, 'fill="#f4fafa"')) + repete(40, i => cercle(bruit(i + 11) * 800, 360 + bruit(i + 51) * 86, 2.6, `fill="${['#fff', '#F5B21B', '#E0206E'][i % 3]}"`))
  /* la ligne, et son petit coude */
  + trait('M-20 440C120 420 200 392 268 398C318 404 330 452 402 452C474 452 484 404 536 396C620 384 700 372 820 330', '#E4431F', 9, 'opacity=".25"') + trait('M-20 440C120 420 200 392 268 398C318 404 330 452 402 452C474 452 484 404 536 396C620 384 700 372 820 330', '#E4431F', 5, 'stroke-dasharray="18 11"')
  + hampe(400, 66, 392, 1.3) + drapeauVent(404, 78, 200, { phase: 3.6, amp: 0.055 }) + cairn(400, 416, 1.1)
  /* deux armées, un même salut */
  + repete(4, i => perso({ x: 286 - i * 62, y: 402 + i * 5, k: 1.16 + i * 0.05, c: ['#b9a06a', '#7d8a5a', '#c9b288', '#8a7a5a'][i], coiffe: i % 2 ? 'pakol' : 'turban', cc: ['#f8f2df', '#8a7a5a', '#d8c493', '#7b6a4a'][i], barbe: '#2a1a10', bg: [6, -62], bd: [12, -50], fusil: '9 -30L9 -118' })) + repete(3, i => soldat({ x: 586 + i * 62, y: 398 - i * 3, k: 1.16, bg: [-6, -62], bd: [0, -50], fusil: '-3 -30L-3 -118' })) + harnam({ x: 520, y: 408, k: 1.3, c: '#8f8455', bas: '#756b43', bd: [14, -92], bg: [-20, -44] })
  /* l'officier et son trépied */
  + perso({ x: 756, y: 442, k: 1.4, c: '#dfe6ea', bas: '#b9c4cc', peau: '#e6b48c', coiffe: 'cheveux', bg: [-26, -62], bd: [10, -58], plus: trace('M-10 -96C-10 -108 10 -108 10 -96Z', 'fill="#5b92d6"') + rect(-11, -98, 22, 5, 'fill="#4478b8"') }) + trait('M690 350L668 446M690 350L692 446M690 350L716 446', '#8a5c36', 5) + rect(676, 330, 28, 18, 'rx="3" fill="#2a3a40"') + rect(662, 334, 14, 9, 'fill="#c99427"');

/* La ligne vue de l'espace : elle brille depuis la mer, s'éteint dans la neige, et là-haut quelqu'un tient. */
SCENES.ouverture = () => {
  const [d, u] = degrade([[0, '#0b2a3e'], [0.7, '#071c2c'], [0.93, '#0d3a52'], [1, '#3f93b4']], { radial: true });
  const P = [[70, 440], [112, 414], [148, 396], [176, 362], [226, 350], [262, 318], [300, 312], [330, 280], [374, 268], [398, 236], [436, 224], [452, 196], [486, 184]], ch = P[0].join(' ') + P.slice(1, -1).map((p, i) => { const q = P[i + 2]; return `Q${p.join(' ')} ${(p[0] + q[0]) / 2} ${(p[1] + q[1]) / 2}`; }).join('') + `L${P.at(-1).join(' ')}`;
  return rect(0, 0, 800, 450, 'fill="#01040b"') + astres(150, 260, 900) + lueur(400, 860, 860, '#2f86aa', 0.7) + d + cercle(400, 960, 860, `fill="${u}"`)
    + `<g fill="#0f3a34" opacity=".85">${trace('M-20 460L-20 330C40 290 90 260 150 236C240 200 340 160 430 146C560 130 700 150 820 200V460Z', '')}</g>` + trace('M-20 460V398C20 404 48 420 74 440L96 460Z', 'fill="#04121e"')
    /* les villes */
    + repete(130, i => { const x = bruit(i + 5) * 800, y = 250 + bruit(i + 205) * 200, r = 0.8 + bruit(i + 405) * 1.7; return y > 200 + Math.abs(x - 430) * 0.12 && !(x < 110 && y > 400) ? cercle(x, y, r, `fill="${i % 4 ? '#ffce7a' : '#fff0c8'}" opacity="${r1(0.35 + bruit(i + 605) * 0.6)}"`) : ''; }) + [[336, 330, 26], [214, 290, 18], [150, 430, 24], [560, 392, 26], [470, 300, 18]].map(([x, y, r]) => lueur(x, y, r, '#ffd88a', 0.75)).join('')
    /* les montagnes, dans le noir */
    + repete(15, i => { const x = 470 + i * 26 - (i % 3) * 8, y = 196 - Math.sin(i / 14 * Math.PI) * 30 + (i % 2) * 14; return poly([[x - 24, y + 18], [x, y - 18], [x + 24, y + 18]], 'fill="#1f5268"') + poly([[x, y - 18], [x + 24, y + 18], [x + 6, y + 18]], 'fill="#a9d0de"') + poly([[x, y - 18], [x + 9, y - 5], [x, y + 1], [x - 8, y - 6]], 'fill="#e9f5f8"'); })
    + trait(`M${ch}`, '#ff8a1e', 13, 'opacity=".16"') + trait(`M${ch}`, '#ff9a2e', 5, 'opacity=".6"') + trait(`M${ch}`, '#ffe9b0', 1.8)
    + etoileCol(560, 134, 7);
};

/* Le retour : le thé est encore chaud. */
SCENES.retour = () => ciel([[0, '#0b1c3a'], [0.45, '#3f4a78'], [0.72, '#c9727a'], [0.9, '#fbb878'], [1, '#ffe2a4']]) + astres(60, 170, 500) + colEtoile(400, 96, 380, { clair: '#6a6d92', sombre: '#3a4068', neige: '#ffeadc', neigeOmbre: '#bfa9c4' }) + poly([...crete(-20, 820, 366, 14, 271, 6), [820, 460], [-20, 460]], 'fill="#e3c4c4"') + poly([...crete(-20, 820, 396, 10, 273, 6), [820, 460], [-20, 460]], 'fill="#f8e6de"')
  + hampe(520, 74, 396, 1.3) + cairn(520, 402, 0.8) + drapeauVent(525, 84, 190, { phase: 1.2, amp: 0.055 })
  + lueur(330, 404, 200, '#ffb04a', 0.95) + `<g ${pose(330, 434, 1.3)}>${FEU}</g>` + arhamP({ x: 216, y: 440, k: 1.9, assis: true, bd: [32, -50], bg: [-22, -40] }) + tasse(278, 344, 1.05) + `<g ${pose(640, 436, 1.02)}>${CHEVRE}</g>` + yusuf({ x: 436, y: 440, k: 1.15, assis: true, bg: [-28, -46] });

/** Illustration complète, prête à insérer. */
const scene = id => `<svg viewBox="0 0 800 450" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${(SCENES[id] || SCENES.ouverture)()}</svg>`;
