'use strict';
/* Le moteur : état de la partie, production, achats, événements. Aucune dépendance au DOM,
   pour pouvoir jouer des centaines d'heures sous Node (outils/calibrer.js, tests). */

const CROISSANCE = 1.15;
const FENETRE_COMBO = 0.8, CLICS_COMBO = 40;
const TAUX_ABSENCE = 0.5;
const SEUIL_RELEVE = 1e9;

/* Chaque soirée de la Chronique s'ouvre quand le musée atteint cette taille. */
const SOIREES = LIVRES.flatMap((l, i) => l.chapitres.map(c => ({ ...c, livre: i })));
const SEUILS_SOIREES = [0, 5, 12, 22, 35, 50, 70, 95, 125, 160, 200, 245, 295, 350, 410, 475, 545, 620, 700, 785, 875, 970, 1070, 1175, 1285, 1400, 1520, 1645, 1775, 1947];

/* Les cerfs-volants d'or. `poids` règle leur fréquence. */
const CERFS = [
  { id: 'basant', ic: '🪁', nom: 'Basant !', poids: 30, duree: 45, t: 'Production ×5' },
  { id: 'over', ic: '🏏', nom: 'Dernier over', poids: 17, duree: 15, t: 'Clics ×10' },
  { id: 'dawat', ic: '🍛', nom: 'Dawat', poids: 20, duree: 0, t: 'Quatre minutes de production d’un coup' },
  { id: 'eidi', ic: '✉️', nom: 'Eidi', poids: 10, duree: 0, t: 'Un dixième de votre trésor, en billets neufs' },
  { id: 'convoi', ic: '@truck', nom: 'Convoi', poids: 8, duree: 0, t: 'Huit camions passent, tout est pour vous' },
  { id: 'qawwali', ic: '@tabla', nom: 'Qawwali', poids: 8, duree: 60, t: 'La production monte jusqu’à ×8' },
  { id: 'soldes', ic: '🧵', nom: 'Soldes d’Anarkali', poids: 8, duree: 45, t: 'Tout à −25 %' },
  { id: 'delestage', ic: '🕯️', nom: 'Délestage', poids: 6, duree: 20, t: 'Plus de courant : clics ×20' },
  { id: 'etoile', ic: '⭐', nom: 'L’étoile du col', poids: 1.5, duree: 20, t: 'Production ×20' }
];

/* Les élans : gratuits, à relancer quand ils sont prêts. */
const ELANS = [
  { id: 'chai', ic: '🫖', nom: 'Tournée de chai', duree: 60, repos: 420, t: 'Production ×2 pendant une minute', ouvre: 10 },
  { id: 'dhol', ic: '@dhol', nom: 'Coup de dhol', duree: 20, repos: 300, t: 'Clics ×5 pendant vingt secondes', ouvre: 30 },
  { id: 'caravane', ic: '🐪', nom: 'Caravane de nuit', duree: 0, repos: 1200, t: 'Dix minutes de production d’un coup', ouvre: 75 },
  { id: 'toit', ic: '🪁', nom: 'Appel du toit', duree: 0, repos: 900, t: 'Fait venir un cerf-volant d’or', ouvre: 150 }
];

const arrondi3 = x => { if (x < 1000) return Math.max(1, Math.round(x)); const p = Math.pow(10, Math.floor(Math.log10(x)) - 2); return Math.round(x / p) * p; };

/** Prix de catalogue d'un objet, avant remises. */
function prixCatalogue(id) {
  const rang = RANG[id];
  let k = 0;
  while (k < RANGS_COURBE.length - 2 && RANGS_COURBE[k + 1] <= rang) k++;
  const log = COURBE_PRIX[k] + (COURBE_PRIX[k + 1] - COURBE_PRIX[k]) * (rang - RANGS_COURBE[k]) / (RANGS_COURBE[k + 1] - RANGS_COURBE[k]);
  return arrondi3(Math.pow(10, log) * RARETES[rareteDe(id)].prix * (0.92 + 0.16 * bruit(id + 90000)));
}
const PRIX = new Float64Array(NB_OBJETS);
let ORDRE_PRIX = [];
function etablirPrix() {
  for (let id = 0; id < NB_OBJETS; id++) PRIX[id] = prixCatalogue(id);
  ORDRE_PRIX = Array.from({ length: NB_OBJETS }, (_, i) => i).sort((a, b) => PRIX[a] - PRIX[b] || a - b);
}
etablirPrix();

/* 1,15^n, calculé une fois pour toutes : on s'en sert des centaines de fois par seconde. */
const CROIT = (() => { const t = new Float64Array(5001); t[0] = 1; for (let n = 1; n < t.length; n++) t[n] = t[n - 1] * CROISSANCE; return t; })();

/** Nombre de doublements obtenus à n ateliers : à 10, à 25, puis tous les 25. */
const doublements = n => (n < 10 ? 0 : 1 + Math.floor(n / 25));
const prochainPalier = n => (n < 10 ? 10 : (Math.floor(n / 25) + 1) * 25);

function nouvelEtat(maintenant = Date.now()) {
  const zeros = n => new Array(n).fill(0);
  return {
    v: 1, debut: maintenant, vu: maintenant,
    r: 0, total: 0, parMain: 0, depense: 0, absent: 0, temps: 0,
    clics: 0, maitres: 0, comboMax: 0, meilleurClic: 0, meilleurDebit: 0,
    nb: zeros(NB_ATELIERS), record: zeros(NB_ATELIERS), prod: zeros(NB_ATELIERS), dep: zeros(NB_ATELIERS),
    objets: new Uint8Array(NB_OBJETS),
    lus: zeros(SOIREES.length), toutLire: false,
    etoiles: 0, libres: 0, releves: 0, arbre: zeros(NOEUDS.length),
    cerfs: zeros(CERFS.length), manques: 0,
    elans: zeros(ELANS.length), pret: zeros(ELANS.length),
    paliers: [], secrets: {}, marques: {},
    options: { son: true, volume: 0.6, effets: true, notation: 'court', autoObjets: true, autoAteliers: true }
  };
}

class Partie {
  constructor(etat = nouvelEtat()) {
    this.e = etat;
    this.t = 0;                 // horloge interne, en secondes
    this.effets = [];           // effets temporaires : { id, fin, duree, prod?, clic?, prix?, rampe? }
    this.combo = 0; this.comboT = -9; this.comboDebut = 0;
    this.prochainCerf = 40;
    this.ecouteurs = {};
    this.multAtelier = new Float64Array(NB_ATELIERS);
    this.debit = new Float64Array(NB_ATELIERS);
    this.parBase = new Uint8Array(NB_ATELIERS * NB_BASES);
    this.parProv = new Uint8Array(NB_ATELIERS * NB_PROV);
    this.parAtelier = new Uint16Array(NB_ATELIERS);
    this.parRareteAtelier = new Uint8Array(NB_ATELIERS * 5);
    this.parRarete = new Uint16Array(5);
    this.parRegion = { P: 0, S: 0, K: 0, B: 0, G: 0, C: 0, N: 0 };
    this.nbObjets = 0; this.nbSucces = 0;
    this.h = {};
    this._debut = 0;            // tout ce qui précède, dans l'ordre des prix, est déjà au musée
    this.recalculer();
    this._ouvertes = this.soireesOuvertes;
  }

  /* ── abonnements ── */
  sur(type, f) { (this.ecouteurs[type] ||= []).push(f); return this; }
  dire(type, donnees) { for (const f of this.ecouteurs[type] || []) f(donnees); }

  /* ── multiplicateurs ── */
  recalculer() {
    const e = this.e;
    this.multAtelier.fill(1); this.parBase.fill(0); this.parProv.fill(0); this.parAtelier.fill(0);
    this.parRareteAtelier.fill(0); this.parRarete.fill(0);
    for (const k in this.parRegion) this.parRegion[k] = 0;
    this.multPays = 1; this.bonusMain = 0; this.nbObjets = 0;
    for (let id = 0; id < NB_OBJETS; id++) if (e.objets[id]) this._compter(id);
    this.nbSucces = e.paliers.reduce((s, n) => s + n, 0);
    this._heritage();
    this._total();
  }

  _compter(id) {
    const a = atelierDe(id), b = baseDe(id), p = provDe(id), r = RARETE_PROV[p], v = bonusDe(id);
    const effet = effetDe(id);
    if (effet === 0) this.multAtelier[a] *= 1 + v; else if (effet === 1) this.multPays *= 1 + v; else this.bonusMain += v;
    this.parBase[a * NB_BASES + b]++; this.parProv[a * NB_PROV + p]++; this.parAtelier[a]++;
    this.parRarete[r]++; this.parRareteAtelier[a * 5 + r]++; this.parRegion[ATELIERS[a].bases[b].region]++;
    this.nbObjets++;
  }

  _heritage() {
    const h = { clic: 1, chance: 0, part: 0.015, force: 10, prod: 1, prixAteliers: 1, prixObjets: 1, autoObjets: 0, autoAteliers: 0,
      depart: 0, absence: TAUX_ABSENCE, garde: 0, vent: 1, dureeEffets: 1, cadeaux: 1, etoile: 1, combo: 2, repos: 1, fenetre: 1, dureeElans: 1, socle: 0 };
    const plus = { chance: 1, part: 1, absence: 1, garde: 1, combo: 1, depart: 1, autoObjets: 1, autoAteliers: 1, socle: 1 };
    this.e.arbre.forEach((ok, i) => {
      if (!ok) return;
      for (const [k, v] of Object.entries(NOEUDS[i].e)) {
        if (k === 'force') h.force = v; else if (plus[k]) h[k] += v; else h[k] *= v;
      }
    });
    this.h = h;
  }

  /** Bonus communs à toute la production, hors effets temporaires. */
  _global() {
    const lus = this.e.lus.reduce((s, x) => s + x, 0);
    return this.multPays * (1 + 0.01 * this.nbSucces) * (1 + 0.02 * this.e.etoiles) * (1 + 0.05 * lus) * this.h.prod;
  }

  _total() {
    const g = this.global = this._global();
    let s = 0;
    for (let i = 0; i < NB_ATELIERS; i++) {
      const n = this.e.nb[i];
      const d = n ? n * RENDEMENT_ATELIERS[i] * 2 ** doublements(n) * this.multAtelier[i] * g : 0;
      this.debit[i] = d; s += d;
    }
    this.base = s;
    if (s > this.e.meilleurDebit) this.e.meilleurDebit = s;
  }

  _effet(cle) {
    let m = 1;
    for (const f of this.effets) {
      if (f[cle]) m *= f.rampe ? 1 + (f[cle] - 1) * Math.min(1, 1 - (f.fin - this.t) / f.duree) : f[cle];
    }
    return m;
  }

  get rps() { return this.base * this._effet('prod'); }
  /** Valeur d'un clic ordinaire, combo compris : 1 Rs, plus 1 Rs par objet au musée, plus une part de la production. */
  get parClic() {
    return (1 + this.nbObjets + this.h.part * this.rps) * (1 + this.bonusMain) * this.h.clic * this._effet('clic') * this.multCombo;
  }
  get multCombo() {
    const part = Math.min(this.combo / CLICS_COMBO, 1);
    return 1 + part * (this.h.combo - 1);
  }
  get remise() { return this._effet('prix'); }

  /* ── argent ── */
  gagner(x, atelierPar = true) {
    const e = this.e;
    e.r += x; e.total += x;
    if (atelierPar && this.base > 0) for (let i = 0; i < NB_ATELIERS; i++) e.prod[i] += x * this.debit[i] / this.base;
  }

  /* ── ateliers ── */
  ouvert(i) { return i === 0 || this.e.record[i] > 0 || this.e.record[i - 1] > 0; }
  prixAtelier(i, n = 1) {
    return PRIX_ATELIERS[i] * CROIT[this.e.nb[i]] * (n === 1 ? 1 : (CROIT[n] - 1) / (CROISSANCE - 1)) * this.h.prixAteliers * this.remise;
  }
  maxAtelier(i, argent = this.e.r) {
    const p = this.prixAtelier(i);
    if (argent < p) return 0;
    return Math.floor(Math.log(argent * (CROISSANCE - 1) / p + 1) / Math.log(CROISSANCE) + 1e-9);
  }
  acheterAtelier(i, n = 1) {
    const e = this.e;
    if (n < 1 || !this.ouvert(i)) return false;
    const prix = this.prixAtelier(i, n);
    if (e.r < prix) return false;
    const premier = e.record[i] === 0, avant = doublements(e.nb[i]);
    e.r -= prix; e.depense += prix; e.nb[i] += n;
    if (e.nb[i] > e.record[i]) e.record[i] = e.nb[i];
    this._total();
    this.dire('atelier', { i, n, premier, palier: doublements(e.nb[i]) > avant });
    return true;
  }

  /* ── objets ── */
  prixObjet(id) { return PRIX[id] * this.h.prixObjets * this.remise; }
  disponible(id) { return this.e.record[atelierDe(id)] > 0 && !this.e.objets[id]; }
  acheterObjet(id, muet = false) {
    const e = this.e, prix = this.prixObjet(id);
    if (!this.disponible(id) || e.r < prix) return false;
    e.r -= prix; e.depense += prix; e.dep[atelierDe(id)] += prix;
    e.objets[id] = 1;
    this._compter(id);
    if (!muet) { this._total(); this.dire('objet', { id }); this._soirees(); }
    return true;
  }
  /** Achète du moins cher au plus cher tant que la bourse suit. Renvoie les objets achetés. */
  toutAcheter(filtre) {
    const pris = [], n = ORDRE_PRIX.length;
    while (this._debut < n && this.e.objets[ORDRE_PRIX[this._debut]]) this._debut++;
    for (let k = this._debut; k < n; k++) {
      const id = ORDRE_PRIX[k];
      if (this.e.objets[id]) continue;
      if (this.prixObjet(id) > this.e.r) break;
      if (this.disponible(id) && (!filtre || filtre(id)) && this.acheterObjet(id, true)) pris.push(id);
    }
    if (pris.length) { this._total(); this.dire('objets', { ids: pris }); this._soirees(); }
    return pris;
  }

  /* ── clics ── */
  cliquer(auto = false) {
    const e = this.e;
    if (!auto) {
      const attente = FENETRE_COMBO * this.h.fenetre;
      if (this.t - this.comboT > attente) this.combo = this.h.socle ? Math.max(Math.min(this.combo, CLICS_COMBO / 2), 1) : 0;
      this.combo++; this.comboT = this.t;
      if (this.combo > e.comboMax) e.comboMax = this.combo;
      e.clics++;
    }
    let gain = this.parClic, maitre = false;
    if (this.h.chance && Math.random() < this.h.chance) { gain *= this.h.force; maitre = true; if (!auto) e.maitres++; }
    this.gagner(gain, false);
    e.parMain += gain;
    if (gain > e.meilleurClic) e.meilleurClic = gain;
    return { gain, maitre, combo: this.multCombo };
  }

  /* ── le temps qui passe ── */
  avancer(dt) {
    const e = this.e;
    this.t += dt; e.temps += dt;
    this.gagner(this.rps * dt);
    if (this.effets.length) {
      const finis = this.effets.filter(f => f.fin <= this.t);
      if (finis.length) { this.effets = this.effets.filter(f => f.fin > this.t); finis.forEach(f => this.dire('fin', f)); }
    }
    if (this.combo && this.t - this.comboT > FENETRE_COMBO * this.h.fenetre * 1.5) {
      this.combo = this.h.socle ? Math.min(this.combo, CLICS_COMBO / 2) : 0;
    }
    if (this.h.garde && this.base > 0) {
      this._garde = (this._garde || 0) + this.h.garde * dt;
      const n = Math.floor(this._garde);
      if (n) { this._garde -= n; const x = this.parClic * n; this.gagner(x, false); e.parMain += x; }
    }
    this._auto = (this._auto || 0) + dt;
    if (this._auto >= 4) {
      this._auto = 0;
      if (this.h.autoObjets && e.options.autoObjets) this.toutAcheter();
      if (this.h.autoAteliers && e.options.autoAteliers) this._contremaitre();
    }
    this.prochainCerf -= dt;
    if (this.prochainCerf <= 0) { this.prochainCerf = this._attenteCerf(); this.dire('cerf', { type: this.tirerCerf() }); }
  }

  /** Le contremaître n'engage que le dixième de la bourse, pour laisser vivre le bazar. */
  _contremaitre() {
    for (let i = NB_ATELIERS - 1; i >= 0; i--) {
      if (!this.e.nb[i]) continue;
      const n = this.maxAtelier(i, this.e.r * 0.1);
      if (n > 0) this.acheterAtelier(i, n);
    }
  }

  /** Production d'une absence de `s` secondes. Un jeu resté ouvert en arrière-plan produit à plein. */
  absence(s, ouvert = false) {
    const gain = this.base * s * (ouvert ? Math.max(1, this.h.absence) : this.h.absence);
    if (gain > 0) this.gagner(gain);
    if (ouvert) this.e.temps += s; else this.e.absent += s;
    return gain;
  }

  /* ── cerfs-volants d'or ── */
  _attenteCerf() { return (60 + 120 * Math.random()) / this.h.vent; }
  tirerCerf() {
    const poids = CERFS.map(c => (c.id === 'etoile' ? c.poids * this.h.etoile : c.poids));
    let x = Math.random() * poids.reduce((a, b) => a + b, 0);
    return poids.findIndex(p => (x -= p) < 0);
  }
  ajouterEffet(f) {
    this.effets = this.effets.filter(g => g.id !== f.id);
    this.effets.push({ ...f, fin: this.t + f.duree });
  }
  attraper(type) {
    const c = CERFS[type], k = this.h.cadeaux, duree = c.duree * this.h.dureeEffets;
    this.e.cerfs[type]++;
    const minutes = m => Math.max(this.base * 60 * m * k, 13 * this.parClic);
    let gain = 0;
    if (c.id === 'basant') this.ajouterEffet({ id: c.id, duree, prod: 5 });
    if (c.id === 'over') this.ajouterEffet({ id: c.id, duree, clic: 10 });
    if (c.id === 'qawwali') this.ajouterEffet({ id: c.id, duree, prod: 8, rampe: true });
    if (c.id === 'soldes') this.ajouterEffet({ id: c.id, duree, prix: 0.75 });
    if (c.id === 'delestage') this.ajouterEffet({ id: c.id, duree, clic: 20 });
    if (c.id === 'etoile') this.ajouterEffet({ id: c.id, duree, prod: 20 });
    if (c.id === 'dawat') gain = minutes(4);
    if (c.id === 'convoi') gain = minutes(5);
    if (c.id === 'eidi') gain = Math.min(this.e.r * 0.1 * k, minutes(8)) + minutes(1);
    if (gain) this.gagner(gain);
    this.dire('attrape', { type, gain, duree });
    return gain;
  }
  manquer() { this.e.manques++; }

  /* ── élans ── */
  elanOuvert(i) { return this.e.elans[i] > 0 || this.e.record.reduce((s, n) => s + n, 0) >= ELANS[i].ouvre; }
  attenteElan(i, maintenant = Date.now()) { return Math.max(0, (this.e.pret[i] - maintenant) / 1000); }
  elancer(i, maintenant = Date.now()) {
    if (!this.elanOuvert(i) || this.attenteElan(i, maintenant) > 0) return false;
    const c = ELANS[i], duree = c.duree * this.h.dureeElans;
    this.e.pret[i] = maintenant + c.repos * this.h.repos * 1000;
    this.e.elans[i]++;
    let gain = 0;
    if (c.id === 'chai') this.ajouterEffet({ id: c.id, duree, prod: 2 });
    if (c.id === 'dhol') this.ajouterEffet({ id: c.id, duree, clic: 5 });
    if (c.id === 'caravane') { gain = Math.max(this.base * 600, 50); this.gagner(gain); }
    if (c.id === 'toit') this.dire('cerf', { type: this.tirerCerf() });
    this.dire('elan', { i, gain, duree });
    return true;
  }

  /* ── la chronique ── */
  soireeOuverte(i) { return this.e.toutLire || this.nbObjets >= SEUILS_SOIREES[i]; }
  get soireesOuvertes() { return SEUILS_SOIREES.filter((_, i) => this.soireeOuverte(i)).length; }
  _soirees() {
    const n = this.soireesOuvertes;
    if (n > this._ouvertes) this.dire('soiree', { i: n - 1 });
    this._ouvertes = n;
  }
  lire(i) {
    if (this.e.lus[i] || !this.soireeOuverte(i)) return false;
    this.e.lus[i] = 1; this._total(); this.dire('lu', { i });
    return true;
  }

  /* ── la relève ── */
  static etoilesPour(total) { return total < SEUIL_RELEVE ? 0 : Math.floor(Math.pow(Math.log10(total) - 8, 2) + 1e-9); }
  /** Total à atteindre pour posséder n étoiles. */
  static totalPour(n) { return Math.pow(10, 8 + Math.sqrt(n)); }
  get etoilesEnAttente() { return Math.max(0, Partie.etoilesPour(this.e.total) - this.e.etoiles); }
  relever() {
    const gain = this.etoilesEnAttente, e = this.e;
    if (gain < 1) return 0;
    e.etoiles += gain; e.libres += gain; e.releves++;
    e.r = 0; e.nb.fill(0);
    this.effets = []; this.combo = 0;
    if (this.h.depart) e.nb = e.record.map(n => (n > 0 ? this.h.depart : 0));
    this._total();
    this.dire('releve', { gain });
    return gain;
  }
  get grade() { return [...GRADES].reverse().find(([n]) => this.e.releves >= n)[1]; }

  noeudOuvert(i) { return i % 6 === 0 || !!this.e.arbre[i - 1]; }
  acheterNoeud(i) {
    const e = this.e, n = NOEUDS[i];
    if (e.arbre[i] || !this.noeudOuvert(i) || e.libres < n.prix) return false;
    e.libres -= n.prix; e.arbre[i] = 1;
    this._heritage(); this._total();
    this.dire('noeud', { i });
    return true;
  }

  /* ── succès ── */
  verifierSucces() {
    const p = this.e.paliers, nouveaux = [];
    for (let s = 0; s < SERIES.length; s++) {
      const serie = SERIES[s];
      let n = p[s] || 0;
      if (n >= serie.seuils.length) { p[s] = n; continue; }
      const v = serie.val(this);
      while (n < serie.seuils.length && v >= serie.seuils[n]) nouveaux.push([s, n++]);
      p[s] = n;
    }
    if (nouveaux.length) {
      this.nbSucces += nouveaux.length;
      this._total();
      this.dire('succes', nouveaux);
    }
    return nouveaux;
  }
}
