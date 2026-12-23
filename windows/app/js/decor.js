'use strict';
/* Le Sitara La, le col de l'Étoile : le décor principal. Tout est calculé d'après la taille du panneau,
   pour tenir aussi bien dans une fenêtre haute que dans une moitié de téléphone. */

const CIEL = [[0, '#052e27'], [0.24, '#0a5c4b'], [0.48, '#2f927a'], [0.68, '#8cc4a0'], [0.82, '#f0dca0'], [0.92, '#f8c878'], [1, '#f0a065']];
const ROCHE_LOIN = { clair: '#a3cdb2', sombre: '#74ab98', neige: '#fbf4de', neigeOmbre: '#c4e0cf' };
const ROCHE_MI = { clair: '#4d917a', sombre: '#226353', neige: '#fdf6e2', neigeOmbre: '#a3cbbb' };

/** Peuplier de la vallée. */
const peuplier = (x, y, h, c1, c2) =>
  trace(`M${r1(x)} ${r1(y)}C${r1(x - h * 0.13)} ${r1(y - h * 0.35)} ${r1(x - h * 0.08)} ${r1(y - h * 0.8)} ${r1(x)} ${r1(y - h)}C${r1(x + h * 0.08)} ${r1(y - h * 0.8)} ${r1(x + h * 0.13)} ${r1(y - h * 0.35)} ${r1(x)} ${r1(y)}Z`, `fill="${c1}"`) +
  trace(`M${r1(x)} ${r1(y)}C${r1(x + h * 0.13)} ${r1(y - h * 0.35)} ${r1(x + h * 0.08)} ${r1(y - h * 0.8)} ${r1(x)} ${r1(y - h)}C${r1(x + h * 0.02)} ${r1(y - h * 0.6)} ${r1(x + h * 0.02)} ${r1(y - h * 0.3)} ${r1(x)} ${r1(y)}Z`, `fill="${c2}"`);

/** Maison de terre à toit plat ; la fenêtre porte la classe qu'on allume. */
function maisonnette(x, y, l, h, classe, fenetres = 1) {
  const p = l * 0.62;
  let s = rect(x, y - h, p, h, 'fill="#5a4a34"') + rect(x + p, y - h, l - p, h, 'fill="#8c6f48"') + rect(x - 1, y - h - l * 0.07, l + 2, l * 0.1, 'fill="#3d3324"');
  for (let i = 0; i < fenetres; i++) s += rect(x + p * (0.22 + i * 0.4), y - h * 0.68, l * 0.17, h * 0.34, `class="${classe}"`);
  return s;
}

function dessinerFond(W, H, g) {
  const s = [], [defCiel, ciel] = degrade(CIEL);
  const [defL, lueur] = degrade([[0, '#ffe08a', 0.75], [0.35, '#ffcf6b', 0.28], [1, '#ffc24d', 0]], { radial: true });
  s.push(defCiel, defL, rect(0, 0, W, H, `fill="${ciel}"`));
  /* premières étoiles */
  for (let i = 0; i < 34; i++) s.push(cercle(bruit(700 + i) * W, bruit(800 + i) * H * 0.34, 0.5 + bruit(900 + i) * 1.1, `fill="#fff" opacity="${r1(0.25 + bruit(950 + i) * 0.6)}"`));
  /* chaîne lointaine : le K2 et ses voisins */
  const loin = g.val, e = Math.min(W, H * 0.9);
  s.push(pic(W * 0.02, loin, e * 0.62, (loin - g.notch) * 1.30, 11, { ...ROCHE_LOIN, part: 0.5 }));
  s.push(pic(W * 0.97, loin, e * 0.7, (loin - g.notch) * 1.42, 77, { ...ROCHE_LOIN, part: 0.52 }));
  s.push(pic(g.nx, loin, e * 0.95, (loin - g.notch) * 0.74, 31, { ...ROCHE_LOIN, part: 0.42 }));
  /* halo et étoile du col */
  const [defH, halo] = degrade([[0, '#fffbe0', 0.95], [0.25, '#ffe9a6', 0.5], [1, '#ffd97a', 0]], { radial: true });
  const R = g.etoile;
  s.push(defH, `<g class="etoile-col" data-secret="etoile" transform="translate(${r1(g.nx)} ${r1(g.notch)})">
    ${cercle(0, 0, R * 5.4, `fill="${halo}" class="halo"`)}${cercle(0, 0, Math.max(R * 2.2, 20), 'fill="transparent"')}
    <g class="scintille">${trace(`M0 ${r1(-R * 3)}L${r1(R * 0.16)} 0L0 ${r1(R * 3)}L${r1(-R * 0.16)} 0Z`, 'fill="#fff6d0" opacity=".8"')}${trace(`M${r1(-R * 3)} 0L0 ${r1(R * 0.16)}L${r1(R * 3)} 0L0 ${r1(-R * 0.16)}Z`, 'fill="#fff6d0" opacity=".8"')}
    ${poly(etoilePts(0, 0, R, 5, 0.42), 'fill="#fff"')}</g></g>`);
  /* les deux épaules du col */
  const ep = (g.val - g.notch);
  s.push(pic(g.nx - e * 0.40, g.val + 8, e * 0.92, ep * 1.36, 5, { ...ROCHE_MI, part: 0.36 }));
  s.push(pic(g.nx + e * 0.44, g.val + 8, e * 0.98, ep * 1.52, 52, { ...ROCHE_MI, part: 0.40 }));
  /* brume */
  const [defB, brume] = degrade([[0, '#f7e2ae', 0], [0.6, '#f4dba4', 0.55], [1, '#e9c98a', 0.15]]);
  s.push(defB, rect(0, g.val - ep * 0.34, W, ep * 0.42, `fill="${brume}"`));
  /* collines et terrasses */
  const col = (y, relief, graine, c) => { const p = crete(-10, W + 10, y, relief, graine, 6, 0.5); s.push(poly([...p, [W + 10, H + 5], [-10, H + 5]], `fill="${c}"`)); };
  const hv = H - g.val;
  col(g.val - hv * 0.02, hv * 0.16, 120, '#2f7a5e'); col(g.val + hv * 0.12, hv * 0.14, 130, '#1c6049');
  /* terrasses */
  for (let i = 0; i < 9; i++) {
    const y = g.val + hv * (0.16 + i * 0.095), x0 = (bruit(500 + i) * 0.5 - 0.05) * W, l = (0.35 + bruit(520 + i) * 0.5) * W;
    s.push(trace(`M${r1(x0)} ${r1(y)}q${r1(l * 0.5)} ${r1(hv * 0.07)} ${r1(l)} 0q${r1(-l * 0.5)} ${r1(hv * 0.035)} ${r1(-l)} 0Z`, 'fill="#2f7f58" opacity=".6"'));
  }
  /* la rivière */
  const [defR, riviere] = degrade([[0, '#fbe3a4'], [0.5, '#7fc7ad'], [1, '#2c8a76']]);
  const rx = g.nx, v = (a, b) => `${r1(rx + a * W)} ${r1(g.val + b * hv)}`;
  s.push(defR, trace(`M${v(0.012, 0.10)}C${v(0.10, 0.2)} ${v(-0.10, 0.26)} ${v(-0.05, 0.38)}C${v(0.02, 0.52)} ${v(0.22, 0.52)} ${v(0.15, 0.74)}C${v(0.11, 0.86)} ${v(0.0, 0.92)} ${v(-0.04, 1.05)}L${v(0.22, 1.05)}C${v(0.24, 0.9)} ${v(0.31, 0.8)} ${v(0.28, 0.66)}C${v(0.24, 0.48)} ${v(0.03, 0.46)} ${v(0.01, 0.37)}C${v(-0.01, 0.28)} ${v(0.14, 0.2)} ${v(0.02, 0.10)}Z`, `fill="${riviere}"`));
  /* le village : trente maisons, une par atelier */
  const maisons = [];
  for (let i = 0; i < NB_ATELIERS; i++) {
    const rang = i % 6, t = (rang + 0.5) / 6, y = g.val + hv * (0.16 + 0.74 * Math.pow(t, 1.15));
    const x0 = y > g.sol - 4 ? g.bord(y) + 8 : g.ax + 52 * g.k, k = Math.floor(i / 6);
    const large = (W * 0.028 + 7) * (0.62 + 0.62 * t);
    let x = x0 + (W - 14 - large - x0) * ((k + 0.15 + 0.7 * bruit(400 + i)) / 5);
    maisons.push({ x, y, l: large, i });
  }
  maisons.sort((a, b) => a.y - b.y);
  for (const m of maisons) {
    if (bruit(m.i + 40) > 0.35) s.push(peuplier(m.x - m.l * 0.45, m.y + 1, m.l * (1.7 + bruit(m.i + 60)), '#0d4634', '#2d7a55'));
    s.push(`<g class="maison" data-i="${m.i}">${cercle(m.x + m.l * 0.3, m.y - m.l * 0.4, m.l * 1.9, `class="lueur" fill="${lueur}"`)}${maisonnette(m.x, m.y, m.l, m.l * (0.62 + 0.3 * bruit(m.i + 9)), 'fenetre', m.l > 17 ? 2 : 1)}</g>`);
  }
  /* la mosquée du village */
  { const mx = Math.min(W - 40, g.nx + (W - g.nx) * 0.52), my = g.val + hv * 0.20, t = (W * 0.02 + 9);
    s.push(rect(mx - t, my - t * 0.8, t * 2, t * 0.8, 'fill="#e9dfc2"') + rect(mx - t, my - t * 0.8, t, t * 0.8, 'fill="#b9b592"') + trace(`M${r1(mx - t * 0.62)} ${r1(my - t * 0.8)}C${r1(mx - t * 0.9)} ${r1(my - t * 1.5)} ${r1(mx - t * 0.2)} ${r1(my - t * 1.6)} ${r1(mx)} ${r1(my - t * 1.95)}C${r1(mx + t * 0.2)} ${r1(my - t * 1.6)} ${r1(mx + t * 0.9)} ${r1(my - t * 1.5)} ${r1(mx + t * 0.62)} ${r1(my - t * 0.8)}Z`, 'fill="#fff8e6"') + trace(`M${r1(mx - t * 0.2)} ${r1(my)}v${r1(-t * 0.36)}q${r1(t * 0.2)} ${r1(-t * 0.26)} ${r1(t * 0.4)} 0v${r1(t * 0.36)}Z`, 'fill="#1c6049"'));
    s.push(rect(mx + t * 1.15, my - t * 2.6, t * 0.26, t * 2.6, 'fill="#fff8e6"') + rect(mx + t * 1.05, my - t * 2.1, t * 0.46, t * 0.12, 'fill="#b9b592"') + trace(`M${r1(mx + t * 1.12)} ${r1(my - t * 2.6)}q${r1(t * 0.16)} ${r1(-t * 0.36)} ${r1(t * 0.32)} 0Z`, 'fill="#fff8e6"')); }
  /* cerfs-volants de la vallée */
  [[0.80, 0.30, COULEURS.rani, 1], [0.93, 0.16, COULEURS.souci, 0.8], [0.70, 0.12, COULEURS.vermillon, 0.65]].forEach(([fx, fy, c, k], i) => {
    const x = g.ax + 60 * g.k + (W - g.ax - 60 * g.k) * fx, y = g.fb + (g.val - g.fb) * fy + 6, t = (W * 0.012 + 7) * k;
    s.push(`<g class="petit-cerf c${i}">${trace(`M${r1(x)} ${r1(y + t)}Q${r1(x - W * 0.06)} ${r1(g.val - 6)} ${r1(x - W * 0.02)} ${r1(g.val + hv * 0.3)}`, 'fill="none" stroke="#fff8dc" stroke-width=".7" opacity=".7"')}${poly([[x, y - t], [x + t * 0.8, y], [x, y + t], [x - t * 0.8, y]], `fill="${c}"`)}${poly([[x, y - t], [x + t * 0.8, y], [x, y + t]], 'fill="#fff" opacity=".28"')}</g>`);
  });
  return s.join('');
}

/** Le promontoire, le mât, le cairn, le feu et Arham. */
function dessinerAvant(W, H, g) {
  const s = [], k = g.k, sol = g.sol, x = g.px;
  /* rocher */
  const haut = [], N = 16, fin = g.bord(sol);
  for (let i = 0; i <= N; i++) haut.push([-10 + (fin + 10) * i / N, sol + (i === 0 || i === N ? 0 : (bruit(300 + i) - 0.45) * 7 * k)]);
  const flanc = []; for (let i = 1; i <= 7; i++) { const y = sol + (H + 6 - sol) * i / 7; flanc.push([g.bord(y) + (bruit(330 + i) - 0.5) * 12 * k, y]); }
  s.push(poly([...haut, ...flanc, [-10, H + 6]], 'fill="#0a2a20"'));
  s.push(poly([...haut.map(([a, b]) => [a, b]), ...haut.slice().reverse().map(([a, b], i) => [a, b + (5 + 5 * bruit(350 + i)) * k])], 'fill="#3f7a4e"'));
  s.push(poly([haut[N], ...flanc, ...flanc.slice().reverse().map(([a, b], i) => [a - (20 + 26 * bruit(370 + i)) * k, b]), [haut[N][0] - 14 * k, haut[N][1] + 4 * k]], 'fill="#1b4a37"'));
  for (let i = 0; i < 7; i++) { const a = bruit(380 + i) * fin, b = sol + (14 + bruit(390 + i) * 60) * k; if (b < H) s.push(poly([[a, b], [a + 26 * k, b - 5 * k], [a + 44 * k, b + 4 * k], [a + 20 * k, b + 9 * k]], 'fill="#123a2b"')); }
  for (let i = 0; i < 26; i++) { const a = bruit(420 + i) * fin, t = (6 + 9 * bruit(440 + i)) * k; s.push(trace(`M${r1(a)} ${r1(sol + 3)}q${r1(-t * 0.3)} ${r1(-t * 0.7)} ${r1(-t * 0.5)} ${r1(-t)}M${r1(a)} ${r1(sol + 3)}q${r1(t * 0.1)} ${r1(-t * 0.8)} ${r1(t * 0.5)} ${r1(-t * 1.1)}`, `fill="none" stroke="${i % 3 ? '#3f7a4e' : '#9db45c'}" stroke-width="${r1(1.4 * k)}"`)); }
  /* le mât : un tronc de genévrier */
  const top = g.ft - 12 * k, w = 4.4 * k;
  s.push(poly([[x - w * 1.25, sol + 4], [x - w * 0.75, top], [x + w * 0.75, top], [x + w * 1.25, sol + 4]], 'fill="#4a2f1d"'));
  s.push(poly([[x + w * 0.2, sol + 4], [x + w * 0.1, top], [x + w * 0.75, top], [x + w * 1.25, sol + 4]], 'fill="#8a5c36"'));
  for (let i = 0; i < 5; i++) { const y = g.fb + (sol - g.fb) * (i + 0.6) / 5.4; s.push(`<ellipse cx="${r1(x - w * 0.3)}" cy="${r1(y)}" rx="${r1(w * 0.42)}" ry="${r1(w * 0.72)}" fill="#33200f"/>`); }
  s.push(cercle(x, top - 5 * k, 6.5 * k, 'fill="#c99427"') + cercle(x + 1.8 * k, top - 6.8 * k, 2.4 * k, 'fill="#ffe9a8"'));
  s.push(trace(`M${r1(x + w)} ${r1(top + 6)}L${r1(x + w)} ${r1(sol - 26 * k)}`, `stroke="#efe3c4" stroke-width="${r1(Math.max(0.9, 1.5 * k))}" fill="none"`));
  /* le cairn */
  s.push(`<g class="cairn" data-secret="cairn">${cairn(x, sol, k)}<g class="pierre-plus"></g></g>`);
  /* le feu et la théière */
  s.push(`<g class="feu" data-secret="theiere" ${pose(g.fx, sol + 2 * k, k)}>${FEU}</g>`);
  /* Arham */
  s.push(`<g class="arham" ${pose(g.ax, sol + 3 * k, k)}>${dessinerArham({ main: [-75, -262] })}</g>`);
  return s.join('');
}

function cairn(x, y, k) {
  const pierres = [[-30, 0, 30, 17, 0], [2, 1, 34, 18, 1], [28, 0, 20, 13, 0], [-46, 1, 18, 11, 1], [-20, -14, 26, 15, 1], [8, -15, 26, 15, 0], [-8, -28, 24, 13, 0], [10, -28, 14, 10, 1]];
  return pierres.map(([a, b, l, h, t]) => {
    const X = x + a * k, Y = y + (b + 4) * k, L = l * k, h1 = h * k;
    return trace(`M${r1(X - L / 2)} ${r1(Y)}C${r1(X - L * 0.62)} ${r1(Y - h1)} ${r1(X - L * 0.2)} ${r1(Y - h1 * 1.1)} ${r1(X + L * 0.1)} ${r1(Y - h1)}C${r1(X + L * 0.6)} ${r1(Y - h1 * 0.9)} ${r1(X + L * 0.62)} ${r1(Y - h1 * 0.2)} ${r1(X + L / 2)} ${r1(Y)}Z`, `fill="${t ? '#5f6f62' : '#4b5a50'}"`) +
      trace(`M${r1(X)} ${r1(Y - h1 * 1.02)}C${r1(X + L * 0.55)} ${r1(Y - h1)} ${r1(X + L * 0.62)} ${r1(Y - h1 * 0.3)} ${r1(X + L * 0.5)} ${r1(Y - h1 * 0.1)}C${r1(X + L * 0.4)} ${r1(Y - h1 * 0.6)} ${r1(X + L * 0.2)} ${r1(Y - h1 * 0.8)} ${r1(X)} ${r1(Y - h1 * 1.02)}Z`, 'fill="#a5ad8c"');
  }).join('');
}

/* Un feu de camp et sa théière, en unités d'Arham. */
const FEU = `
<ellipse cx="0" cy="0" rx="34" ry="6" fill="#06180f"/>
<g class="flammes">${trace('M-15 -2C-20 -16 -8 -20 -9 -34C2 -28 4 -20 5 -14C9 -18 10 -22 9 -27C18 -18 18 -6 13 -1Z', `fill="${COULEURS.vermillon}"`)}${trace('M-8 -1C-11 -11 -3 -14 -3 -22C5 -17 7 -8 6 -1Z', `fill="${COULEURS.souci}"`)}</g>
${trace('M-22 2L18 -8L20 -4L-19 6ZM22 2L-18 -8L-20 -4L19 6Z', 'fill="#3a2315"')}
${trace('M-30 3L-24 -44M30 3L24 -44M-27 -42L27 -42', 'stroke="#2a1a10" stroke-width="3" fill="none" stroke-linecap="round"')}
<g class="theiere">${trace('M0 -42L0 -50', 'stroke="#2a1a10" stroke-width="2"')}${trace('M-13 -60C-16 -48 -10 -37 0 -37C10 -37 16 -48 13 -60Z', `fill="${COULEURS.cobalt}"`)}${trace('M4 -60C8 -48 5 -40 1 -37C10 -37 16 -48 13 -60Z', 'fill="#86a9ee"')}${trace('M12 -55C19 -55 19 -63 25 -64L25 -61C22 -60 21 -48 11 -47Z', `fill="${COULEURS.cobalt}"`)}${trace('M-13 -57C-24 -60 -24 -44 -12 -45', `fill="none" stroke="${COULEURS.cobalt}" stroke-width="3"`)}${trace('M-14 -60L14 -60C10 -66 -10 -66 -14 -60Z', 'fill="#1b3f8a"')}${cercle(0, -67, 2.6, `fill="${COULEURS.souci}"`)}${cercle(-3, -50, 3, 'fill="#fff" opacity=".85"')}${cercle(-3, -50, 1.3, `fill="${COULEURS.rani}"`)}</g>
<g class="vapeur">${trace('M24 -68C20 -76 30 -80 25 -90M29 -70C26 -78 35 -84 31 -94', 'fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".5"')}</g>`;

/* La chèvre du puits, 100 unités de long, tournée vers la gauche. */
const CHEVRE = `
<g class="pattes p1">${trace('M24 -30L22 0L27 0L31 -30Z', 'fill="#5e4430"')}</g><g class="pattes p2">${trace('M66 -30L68 0L73 0L74 -30Z', 'fill="#5e4430"')}</g>
<g class="pattes p2">${trace('M31 -30L33 0L38 0L39 -30Z', 'fill="#8f6a4a"')}</g><g class="pattes p1">${trace('M73 -30L79 0L84 0L83 -30Z', 'fill="#8f6a4a"')}</g>
${trace('M20 -46C26 -62 60 -60 82 -56C92 -54 92 -34 84 -26C64 -18 36 -20 24 -26C18 -32 17 -38 20 -46Z', 'fill="#b88a5e"')}
${trace('M36 -57C52 -61 70 -58 82 -56C90 -52 90 -44 88 -38C74 -46 54 -48 36 -57Z', 'fill="#e2bd8e"')}
${trace('M86 -54C94 -60 98 -56 96 -50L88 -48Z', 'fill="#e2bd8e"')}
${trace('M34 -50C26 -60 22 -70 14 -72C6 -72 -4 -66 -6 -60C0 -56 8 -58 12 -54C14 -44 20 -36 26 -34Z', 'fill="#b88a5e"')}
${trace('M10 -71C12 -86 22 -88 28 -84C20 -82 18 -76 16 -70Z', 'fill="#3a2a1c"')}${trace('M14 -70C22 -76 28 -72 28 -66C22 -68 18 -66 15 -64Z', 'fill="#8f6a4a"')}
${trace('M0 -58C0 -52 -1 -48 -3 -46C3 -46 6 -52 6 -57Z', 'fill="#3a2a1c"')}${cercle(5, -65, 1.8, 'fill="#1c110b"')}
${trace('M15 -52C19 -46 24 -43 30 -44', `fill="none" stroke="${COULEURS.vermillon}" stroke-width="3.6"`)}
<g class="clochette">${trace('M17 -44L25 -44L27 -34L15 -34Z', `fill="${COULEURS.souci}"`)}${cercle(21, -32.5, 2.2, 'fill="#a97a1d"')}</g>`;

/** Cerf-volant (guddi) de 100 unités, aux couleurs demandées. */
const guddi = (a, b, c = '#fff') => `
${poly([[0, -52], [46, 0], [0, 52], [-46, 0]], `fill="${a}"`)}${poly([[0, -52], [46, 0], [0, 52]], `fill="${b}"`)}
${poly([[0, -24], [20, 0], [0, 24], [-20, 0]], `fill="${c}"`)}${poly([[0, 52], [13, 74], [-13, 74]], `fill="${b}"`)}
${trace('M0 -52L0 52M-46 0Q0 -44 46 0', 'fill="none" stroke="#3a2315" stroke-width="2.4"')}`;

class Col {
  constructor(racine) {
    this.racine = racine;
    this.fond = racine.querySelector('.scene-fond'); this.avant = racine.querySelector('.scene-avant');
    this.bouton = racine.querySelector('.drapeau-bouton');
    this.drapeau = new Drapeau(racine.querySelector('.drapeau-toile'));
    this.tire = 0; this.pierres = 0; this.allumees = 0;
  }

  /** Toutes les positions découlent de la largeur, de la hauteur et de la place prise par le compteur. */
  mesurer(W, H, hud, bas) {
    const g = { W, H };
    g.sol = H - bas;                                                  // là où se tient Arham
    const libre = g.sol - hud;
    g.px = Math.max(26, W * 0.085);                                   // le mât
    let fl = W - g.px - Math.max(14, W * 0.045);
    let fh = Math.min(fl / 1.5, libre * 0.61); fl = Math.min(fl, fh * 1.5); fh = fl / 1.5;
    const jeu = W - g.px - fl; if (jeu > W * 0.12) g.px += (jeu - W * 0.12) * 0.42;
    g.fl = fl; g.fh = fh;
    const hA = Math.min(libre - fh * 0.97, 330, W * 0.62);
    g.ft = hud + Math.max(4, fh * 0.03) + Math.max(0, (libre - fh - hA * 1.02) * 0.45); g.fb = g.ft + fh;
    g.k = hA / 352;
    g.ax = g.px + 79 * g.k;
    g.val = g.sol - (g.sol - g.fb) * 0.30;                            // horizon de la vallée
    g.nx = g.ax + (W - g.ax) * 0.60; g.notch = g.fb + (g.val - g.fb) * 0.30;
    g.etoile = Math.max(5.5, Math.min(15, (g.val - g.fb) * 0.085));
    const fin = Math.max(g.ax + 150 * g.k, W * 0.52);
    g.bord = y => fin + Math.max(0, y - g.sol) * 0.35;
    g.fx = Math.min(g.ax + 116 * g.k, fin - 30 * g.k);
    return g;
  }

  dimensionner(W, H, hud, bas) {
    const g = this.g = this.mesurer(W, H, hud, bas);
    for (const svg of [this.fond, this.avant]) svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    this.fond.innerHTML = dessinerFond(W, H, g);
    this.avant.innerHTML = dessinerAvant(W, H, g);
    const d = this.drapeau, x = g.px + 3.5 * g.k;
    d.dimensionner(g.fl, g.fh);
    d.toile.style.left = x - d.marge.x + 'px'; d.toile.style.top = g.ft - d.marge.y + 'px';
    Object.assign(this.bouton.style, { left: g.px - 8 + 'px', top: g.ft - 10 + 'px', width: g.fl + 20 + 'px', height: g.fh + 26 + 'px' });
    this.arham = this.avant.querySelector('.arham');
    this.allumer(this.allumees); this.poserPierres();
  }

  allumer(ouverts) {
    this.allumees = ouverts;
    if (Array.isArray(ouverts)) this.fond.querySelectorAll('.maison').forEach(m => m.classList.toggle('allumee', !!ouverts[m.dataset.i]));
  }

  /** Une pierre de plus sur le cairn, jusqu'à sept. */
  poserPierres(n = this.pierres) {
    this.pierres = Math.min(n, 7);
    const c = this.avant.querySelector('.pierre-plus'); if (!c) return;
    const { px, sol, k } = this.g;
    c.innerHTML = Array.from({ length: this.pierres }, (_, i) => { const y = sol - (33 + i * 8) * k, l = (19 - i * 1.7) * k, x = px + (i % 2 ? 2 : -2) * k; return `<ellipse cx="${r1(x)}" cy="${r1(y)}" rx="${r1(l * 0.6)}" ry="${r1(4.6 * k)}" fill="${i % 2 ? '#5f6f62' : '#4b5a50'}"/><ellipse cx="${r1(x + l * 0.18)}" cy="${r1(y - 1.4 * k)}" rx="${r1(l * 0.38)}" ry="${r1(2.4 * k)}" fill="#a5ad8c"/>`; }).join('');
  }

  lever() { this.tire = 1; }

  dessiner(t, dt, anime = true) {
    this.drapeau.dessiner(anime ? t : 1.7);
    if (this.tire > 0 && this.arham) {
      this.tire = Math.max(0, this.tire - dt * 5);
      const a = Math.sin(this.tire * Math.PI) * 26;
      bougerBras(this.arham, [-75, -262 + a]);
    }
  }

  nuit(oui) { this.racine.classList.toggle('nuit', oui); this.cibleNuit = oui ? 1 : 0; this.drapeau.nuit = this.cibleNuit; }
}
