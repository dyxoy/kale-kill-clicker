'use strict';
/* Écriture des nombres, des durées et typographie française. */

const NBSP = '\u00a0', FINE = '\u202f';

/** Apostrophes et espaces insécables : les données sont tapées au clavier, l'écran mérite mieux. */
function typo(s) {
  return s
    .replace(/'/g, '’')
    .replace(/« /g, '«' + NBSP).replace(/ »/g, NBSP + '»')
    .replace(/ ([;:!?])/g, NBSP + '$1')
    .replace(/(\d) (?=\d{3}\b)/g, '$1' + FINE);
}

/** Minuscules sans accents, pour la recherche. */
const sansAccents = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, ' ').replace(/œ/g, 'oe');

const UNITES = ['', 'U', 'D', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No'];
const DIZAINES = ['', 'Dc', 'Vg', 'Tg', 'Qg', 'Qq', 'Sg', 'St', 'Og', 'Ng'];
const PETITS = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No'];

function suffixe(rang) {
  if (rang < PETITS.length) return PETITS[rang];
  const n = rang - 1;
  return n < 100 ? UNITES[n % 10] + DIZAINES[Math.floor(n / 10)] : null;
}

/* La façon de compter du sous-continent : par deux zéros après le premier millier. */
const DESI = [[1e17, 'shankh'], [1e15, 'padma'], [1e13, 'neel'], [1e11, 'kharab'], [1e9, 'arab'], [1e7, 'crore'], [1e5, 'lakh']];

const NOTATIONS = { court: 'K, M, B, T', desi: 'Lakh, crore, arab', sci: 'Scientifique' };
let notation = 'court';
function choisirNotation(n) { notation = NOTATIONS[n] ? n : 'court'; }

const virgule = (x, d) => x.toFixed(d).replace('.', ',');
/** Trois chiffres significatifs : 1,23 · 12,3 · 123 */
const troisChiffres = x => (x < 9.995 ? virgule(x, 2) : x < 99.95 ? virgule(x, 1) : virgule(x, 0));

function scientifique(x) {
  let e = Math.floor(Math.log10(x));
  let m = x / Math.pow(10, e);
  if (m >= 9.995) { m = 1; e++; }
  return virgule(m, 2) + ' × 10' + String(e).replace(/\d/g, c => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c]);
}

/** Nombre entier avec séparateurs de milliers. */
const entier = x => Math.round(x).toString().replace(/\B(?=(\d{3})+(?!\d))/g, FINE);

/** Nombre de roupies, toujours court et de largeur prévisible. */
function fmt(x) {
  if (!isFinite(x)) return '∞';
  if (x < 0) return '−' + fmt(-x);
  if (x < 100) return x < 10 && x % 1 > 0.049 ? virgule(Math.floor(x * 10) / 10, 1) : String(Math.floor(x + 1e-9));
  if (x < 1e5) return entier(Math.floor(x));
  if (notation === 'sci') return scientifique(x);
  if (notation === 'desi') {
    if (x >= 1e20) return scientifique(x);
    for (const [v, nom] of DESI) if (x >= v) return troisChiffres(x / v) + NBSP + nom;
  }
  let rang = Math.floor(Math.log10(x) / 3 + 1e-12);
  let m = x / Math.pow(1000, rang);
  if (m >= 999.5) { m /= 1000; rang++; }
  const s = suffixe(rang);
  return s === null ? scientifique(x) : troisChiffres(m) + NBSP + s;
}

/** Pourcentage de bonus, sans décimale inutile. */
const pct = x => {
  const v = x * 100;
  return (Math.abs(v - Math.round(v)) < 0.05 ? entier(v) : virgule(v, 1)) + NBSP + '%';
};

function duree(s) {
  s = Math.max(0, Math.round(s));
  if (s < 60) return s + NBSP + 's';
  const m = Math.floor(s / 60);
  if (m < 60) return m + NBSP + 'min' + (s % 60 && m < 10 ? NBSP + (s % 60) + NBSP + 's' : '');
  const h = Math.floor(m / 60);
  if (h < 48) return h + NBSP + 'h' + (m % 60 ? NBSP + String(m % 60).padStart(2, '0') : '');
  const j = Math.floor(h / 24);
  return j < 1000 ? j + NBSP + 'j' + (h % 24 ? NBSP + (h % 24) + NBSP + 'h' : '') : 'très longtemps';
}

const pluriel = (n, un, plusieurs) => entier(n) + NBSP + (n < 2 ? un : (plusieurs || un + 's'));

/** Bruit déterministe dans [0, 1[ : le même objet a le même prix sur toutes les machines. */
function bruit(n) {
  let t = (n + 0x6D2B79F5) | 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
