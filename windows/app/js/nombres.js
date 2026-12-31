'use strict';
/* Écriture des nombres, des durées et typographie française. */

const NBSP = '\u00a0', FINE = NBSP;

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

/* ── Les très grands nombres ──
   Un nombre de JavaScript s'arrête à 1,8 × 10^308 : au-delà il devient « infini », et une partie enregistrée
   dans cet état se relit à zéro. Un Grand vaut m × 10^e. Sous 10^150, e vaut 0 et m est un nombre ordinaire,
   au centime près ; au-dessus, e avance de cent en cent et m reste entre 10^50 et 10^150. */
const ETAGE = 100, DIX_ETAGE = 1e100, BAS = 1e50, HAUT = 1e150;

class Grand {
  constructor(m, e = 0) { this.m = m; this.e = e; }
  /** Seule porte d'entrée des calculs : tout Grand a une écriture et une seule. */
  static norme(m, e) {
    if (!(m > 0)) { if (m !== m) Grand.fautes++; return Grand.ZERO; }
    if (m === Infinity || e < -400) { if (m === Infinity) Grand.fautes++; return m === Infinity ? Grand.PLAFOND : Grand.ZERO; }
    while (m >= HAUT || e < 0) { m /= DIX_ETAGE; e += ETAGE; }
    while (e > 0 && m < BAS) { m *= DIX_ETAGE; e -= ETAGE; }
    return new Grand(m, e);
  }
  static de(x) { return x instanceof Grand ? x : Grand.norme(x, 0); }
  /** 10^x, x aussi grand que l'on veut. */
  static dix(x) {
    if (x < 150) return Grand.norme(Math.pow(10, x), 0);
    const e = Math.floor((x - 50) / ETAGE) * ETAGE;
    return Grand.norme(Math.pow(10, x - e), e);
  }
  static puissance(base, n) { const x = Math.pow(base, n); return x < HAUT ? new Grand(x) : Grand.dix(n * Math.log10(base)); }

  plus(y) {
    y = Grand.de(y);
    if (this.e === y.e) return Grand.norme(this.m + y.m, this.e);
    const [a, b] = this.e > y.e ? [this, y] : [y, this];
    return a.e - b.e > ETAGE ? a : Grand.norme(a.m + b.m / DIX_ETAGE, a.e);
  }
  /** Jamais sous zéro : une bourse vide est vide. */
  moins(y) {
    y = Grand.de(y);
    if (this.e === y.e) return Grand.norme(this.m - y.m, this.e);
    if (this.e < y.e) return Grand.ZERO;
    return this.e - y.e > ETAGE ? this : Grand.norme(this.m - y.m / DIX_ETAGE, this.e);
  }
  fois(y) { y = Grand.de(y); return Grand.norme(this.m * y.m, this.e + y.e); }
  /** Quotient, en nombre ordinaire. */
  rapport(y) {
    y = Grand.de(y);
    const d = this.e - y.e;
    return !y.m ? (this.m ? Infinity : 0) : d > 400 ? Infinity : d < -400 ? 0 : d > 300 ? this.m / y.m * 1e200 * Math.pow(10, d - 200) : this.m / y.m * Math.pow(10, d);
  }
  compare(y) { y = Grand.de(y); return this.e - y.e || this.m - y.m; }
  atteint(y) { return this.compare(y) >= 0; }
  depasse(y) { return this.compare(y) > 0; }
  ou(y) { return this.compare(y) >= 0 ? this : Grand.de(y); }          // le plus grand des deux
  auPlus(y) { return this.compare(y) <= 0 ? this : Grand.de(y); }
  get log() { return Math.log10(this.m) + this.e; }
  /** Valeur ordinaire ; infinie si elle ne tient pas dans un nombre de JavaScript. */
  get nombre() { return this.e ? this.m * (this.e > 300 ? Infinity : Math.pow(10, this.e)) : this.m; }
  [Symbol.toPrimitive](type) { return type === 'string' ? fmt(this) : this.nombre; }
  toJSON() { return this.e ? [this.m, this.e] : this.m; }
  /** Relit ce que toJSON a écrit, et les nombres des anciennes parties. Un `null` est un ancien « infini ». */
  static lire(x) {
    if (x === null) return Grand.de(Number.MAX_VALUE);
    if (typeof x === 'number' && isFinite(x) && x >= 0) return Grand.de(x);
    if (Array.isArray(x) && x.length === 2 && x.every(n => typeof n === 'number' && isFinite(n) && n >= 0) && x[1] % ETAGE === 0) return Grand.norme(x[0], x[1]).auPlus(Grand.PLAFOND);
    return Grand.ZERO;
  }
}
Grand.fautes = 0;
Grand.ZERO = new Grand(0);
/* Le plafond du jeu. L'ancien était celui des nombres de JavaScript, un 1 suivi de 308 chiffres (10^308,2547…) ;
   celui-ci compte un million de fois plus de chiffres (cent mille d'abord, puis encore dix fois plus). On s'y arrête sans casse : la bourse est pleine. */
const CHIFFRES_ANCIEN = Math.log10(Number.MAX_VALUE), RELEVEMENT = 1000000;
Grand.PLAFOND = Grand.dix(Math.floor(CHIFFRES_ANCIEN * RELEVEMENT));

const virgule = (x, d) => x.toFixed(d).replace('.', ',');
/** Trois chiffres significatifs : 1,23 · 12,3 · 123 */
const troisChiffres = x => (x < 9.995 ? virgule(x, 2) : x < 99.95 ? virgule(x, 1) : virgule(x, 0));

function scientifique(x, plus = 0) {
  let e = Math.floor(Math.log10(x));
  let m = x / Math.pow(10, e);
  if (m >= 9.995) { m = 1; e++; }
  e += plus;
  return virgule(m, 2) + NBSP + 'e' + (e < 1e4 ? e : entier(e));
}

/** Nombre entier avec séparateurs de milliers. */
const entier = x => Math.round(x).toString().replace(/\B(?=(\d{3})+(?!\d))/g, FINE);

/** Nombre de roupies, toujours court et de largeur prévisible. */
function fmt(x) {
  if (x instanceof Grand) {
    if (x.e > ETAGE) return scientifique(x.m, x.e);
    x = x.nombre;
  }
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
