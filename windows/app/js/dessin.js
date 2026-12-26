'use strict';
/* Petits outils de dessin SVG partagés par le décor, les scènes de la Chronique et les médaillons. */

const r1 = x => Math.round(x * 10) / 10;
const poly = (pts, attrs) => `<path d="M${pts.map(p => r1(p[0]) + ' ' + r1(p[1])).join('L')}Z" ${attrs}/>`;
const trace = (d, attrs) => `<path d="${d}" ${attrs}/>`;
const cercle = (x, y, r, attrs) => `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r1(r)}" ${attrs}/>`;
const rect = (x, y, w, h, attrs) => `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}" ${attrs}/>`;
const groupe = (contenu, attrs = '') => `<g ${attrs}>${contenu}</g>`;
const pose = (x, y, k = 1, angle = 0, miroir = false) => `transform="translate(${r1(x)} ${r1(y)})${angle ? ` rotate(${r1(angle)})` : ''} scale(${miroir ? -k : k} ${k})"`;

let numDegrade = 0;
/** Dégradé vertical (ou radial) ; renvoie [définition, référence]. */
function degrade(arrets, { radial, angle = 90 } = {}) {
  const id = 'dg' + (++numDegrade);
  const stops = arrets.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a === undefined ? '' : ` stop-opacity="${a}"`}/>`).join('');
  const t = angle * Math.PI / 180;
  const def = radial
    ? `<radialGradient id="${id}">${stops}</radialGradient>`
    : `<linearGradient id="${id}" x1="${r1(0.5 - Math.cos(t) / 2)}" y1="${r1(0.5 - Math.sin(t) / 2)}" x2="${r1(0.5 + Math.cos(t) / 2)}" y2="${r1(0.5 + Math.sin(t) / 2)}">${stops}</linearGradient>`;
  return [`<defs>${def}</defs>`, `url(#${id})`];
}

/** Étoile à n branches, une pointe en haut. */
function etoilePts(x, y, R, n = 5, creux = 0.4, tourne = 0) {
  return Array.from({ length: n * 2 }, (_, i) => {
    const r = i % 2 ? R * creux : R, a = -Math.PI / 2 + tourne + i * Math.PI / n;
    return [x + r * Math.cos(a), y + r * Math.sin(a)];
  });
}

/** Rosace à n pétales arrondis. */
function rosace(x, y, R, n, creux = 0.86) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = i * 2 * Math.PI / n - Math.PI / 2, b = a + Math.PI / n, c = a + 2 * Math.PI / n;
    if (!i) pts.push(`M${r1(x + R * creux * Math.cos(a))} ${r1(y + R * creux * Math.sin(a))}`);
    const k = R * (2 - creux) * 1.02;
    pts.push(`Q${r1(x + k * Math.cos(b))} ${r1(y + k * Math.sin(b))} ${r1(x + R * creux * Math.cos(c))} ${r1(y + R * creux * Math.sin(c))}`);
  }
  return pts.join('') + 'Z';
}

/** Ligne de crête par déplacement du point milieu, toujours la même pour une graine donnée. */
function crete(x0, x1, y, relief, graine, niveaux = 6, rudesse = 0.55) {
  let pts = [[x0, y + relief * (bruit(graine) - 0.5)], [x1, y + relief * (bruit(graine + 1) - 0.5)]], k = graine + 2, amp = relief;
  for (let n = 0; n < niveaux; n++) {
    const q = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const [a, b] = [pts[i], pts[i + 1]];
      q.push(a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + amp * (bruit(k++) - 0.5)]);
    }
    q.push(pts[pts.length - 1]); pts = q; amp *= rudesse;
  }
  return pts;
}

/** Montagne taillée au couteau : versant éclairé, versant d'ombre, neige au sommet. `cote` = -1 si la lumière vient de gauche. */
function pic(x, y, l, h, graine, { clair, sombre, neige, neigeOmbre, part = 0.45, cote = 1 }) {
  const n = 7, arete = [], g = [], d = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    arete.push([x + (bruit(graine + i) - 0.5) * l * 0.10 * Math.sin(t * Math.PI) + cote * l * 0.10 * t, y - h * (1 - t)]);
    g.push([x - l / 2 * Math.pow(t, 0.92) + (i && i < n ? (bruit(graine + 20 + i) - 0.5) * l * 0.09 : 0), y - h * (1 - t)]);
    d.push([x + l / 2 * Math.pow(t, 0.92) + (i && i < n ? (bruit(graine + 40 + i) - 0.5) * l * 0.09 : 0), y - h * (1 - t)]);
  }
  const versant = (bord, c) => poly([...bord, ...arete.slice().reverse()], `fill="${c}"`);
  const [eclaire, ombre] = cote > 0 ? [d, g] : [g, d];
  let s = versant(eclaire, clair) + versant(ombre, sombre);
  if (neige) {
    const dents = (bord, c, sens) => {
      const pts = [arete[0]], m = 5;
      const auBord = t => { const k = t * n, i = Math.min(n - 1, Math.floor(k)), f = k - i; return [bord[i][0] + (bord[i + 1][0] - bord[i][0]) * f, bord[i][1] + (bord[i + 1][1] - bord[i][1]) * f]; };
      const milieu = t => { const k = t * n, i = Math.min(n - 1, Math.floor(k)), f = k - i; return [arete[i][0] + (arete[i + 1][0] - arete[i][0]) * f, arete[i][1] + (arete[i + 1][1] - arete[i][1]) * f]; };
      for (let i = 1; i <= 3; i++) pts.push(auBord(part * i / 3));
      const A = auBord(part), B = milieu(part * 1.12);
      for (let i = 1; i < m * 2; i++) { const f = i / (m * 2); pts.push([A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f + (i % 2 ? -1 : 1) * h * 0.055 * (0.6 + bruit(graine + 60 + i))]); }
      pts.push(B); for (let i = 3; i > 0; i--) pts.push(milieu(part * 1.12 * i / 3.4));
      return poly(pts, `fill="${c}"`);
    };
    s += dents(eclaire, neige, 1) + dents(ombre, neigeOmbre, -1);
  }
  return s;
}

const COULEURS = { vermillon: '#E4431F', souci: '#F5B21B', vert: '#0E8A4C', turquoise: '#17A8A6', rani: '#E0206E', cobalt: '#2F62C4', ivoire: '#F6F2E4', nuit: '#012612' };
const TEINTES = [COULEURS.vermillon, COULEURS.souci, COULEURS.vert, COULEURS.turquoise, COULEURS.rani];
const TEINTES_RARETE = ['#C9D6C3', '#35C9BF', '#8FB4FF', '#FF6FAE', '#FFC63B'];

/** Médaillon de truck art : la rosace s'enrichit avec la rareté, le pictogramme vient de la police. */
function medaillon(ic, teinte, rarete = 0, acquis = true) {
  const petales = [0, 8, 12, 12, 16][rarete], bord = TEINTES_RARETE[rarete], fond = acquis ? TEINTES[teinte] : '#0d3f25';
  let s = '';
  if (rarete === 4) s += `<path d="${rosace(50, 50, 47, 16, 0.84)}" fill="${bord}"/><path d="${rosace(50, 50, 40, 16, 0.86)}" fill="${COULEURS.rani}"/>`;
  else if (rarete === 3) s += `<path d="${rosace(50, 50, 47, 12, 0.8)}" fill="${bord}"/><path d="${rosace(50, 50, 40, 12, 0.84)}" fill="${COULEURS.souci}"/>`;
  else if (petales) s += `<path d="${rosace(50, 50, 46, petales, 0.86)}" fill="${bord}"/>`;
  else s += cercle(50, 50, 43, `fill="${bord}"`);
  s += cercle(50, 50, 36, `fill="${fond}"`) + cercle(50, 50, 32.5, `fill="none" stroke="#fff" stroke-opacity="${acquis ? 0.45 : 0.15}" stroke-width="1.4" stroke-dasharray="1.5 4.2" stroke-linecap="round"`);
  s += `<text x="50" y="63.5" text-anchor="middle" font-size="37" fill="${acquis ? (teinte === 1 ? '#3a2300' : '#fffaf0') : '#6d9a7e'}">${ic}</text>`;
  return `<svg class="medaillon" viewBox="0 0 100 100" aria-hidden="true">${s}</svg>`;
}
