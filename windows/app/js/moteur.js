'use strict';
/* Le moteur : état de la partie, production, achats, événements. Aucune dépendance au DOM,
   pour pouvoir jouer des centaines d'heures sous Node (outils/calibrer.js, tests). */

const CROISSANCE = 1.15;
const FENETRE_COMBO = 0.8, CLICS_COMBO = 40;
const TAUX_ABSENCE = 0.5;
const SEUIL_RELEVE = 1e9;

/* Chaque scène de l'histoire se lance toute seule quand le musée atteint cette taille. Les trois nuits du col se suivent de près. */
const SOIREES = LIVRES.flatMap((l, i) => l.chapitres.map(c => ({ ...c, livre: i })));
const SEUILS_SOIREES = [10, 35, 60, 90, 125, 160, 200, 245, 295, 350, 410, 475, 545, 620, 700, 785, 875, 970, 1070, 1175, 1285, 1400, 1520, 1610, 1690, 1760, 1825, 1875, 1915, 1947];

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

/* Une fois le musée complet, il reste à tenir le col, nuit après nuit. Chaque nuit coûte une minute de
   production et de levers, et multiplie le tout, de plus en plus fort : c'est ce qui mène la bourse à son plafond. */
const SECONDES_NUIT = 60, LEVERS_NUIT = 200;
const puissanceNuits = n => 0.5 * (Math.pow(1.02, n) - 1) / 0.02;
/** Multiplicateur de n nuits, comptées à partir de `depuis`. */
const forceNuits = (n, depuis = 0) => (n ? Grand.dix(puissanceNuits(depuis + n) - puissanceNuits(depuis)) : UN);
const UN = new Grand(1);

const arrondi3 = x => { if (x < 1000) return Math.max(1, Math.round(x)); const p = Math.pow(10, Math.floor(Math.log10(x)) - 2); return Math.round(x / p) * p; };

/** Puissance de dix du prix, à tel rang d'arrivée. */
function courbe(rang) {
  let k = 0;
  while (k < RANGS_COURBE.length - 2 && RANGS_COURBE[k + 1] <= rang) k++;
  return COURBE_PRIX[k] + (COURBE_PRIX[k + 1] - COURBE_PRIX[k]) * (rang - RANGS_COURBE[k]) / (RANGS_COURBE[k + 1] - RANGS_COURBE[k]);
}
/** Prix de catalogue d'un objet, avant remises. */
const prixCatalogue = id => arrondi3(Math.pow(10, courbe(RANG[id])) * RARETES[rareteDe(id)].prix * (0.92 + 0.16 * bruit(id + 90000)));
/** Un niveau d'amélioration coûte environ la moitié d'un objet de la même époque. */
const FACTEUR_NIVEAU = 0.6;
const PRIX = new Float64Array(NB_OBJETS), PRIX_NIVEAU = new Float64Array(NB_AMELIORATIONS);
let ORDRE_PRIX = [], ORDRE_NIVEAUX = [];
function etablirPrix() {
  for (let id = 0; id < NB_OBJETS; id++) PRIX[id] = prixCatalogue(id);
  ORDRE_PRIX = Array.from({ length: NB_OBJETS }, (_, i) => i).sort((a, b) => PRIX[a] - PRIX[b] || a - b);
  for (let x = 0; x < NB_AMELIORATIONS; x++) PRIX_NIVEAU[x] = arrondi3(Math.pow(10, courbe(RANG_NIVEAU[x])) * FACTEUR_NIVEAU);
  ORDRE_NIVEAUX = Array.from({ length: NB_AMELIORATIONS }, (_, i) => i).sort((a, b) => PRIX_NIVEAU[a] - PRIX_NIVEAU[b] || a - b);
}
etablirPrix();

/* 1,15^n, calculé une fois pour toutes : on s'en sert des centaines de fois par seconde. */
const CROIT = (() => { const t = new Float64Array(2401); t[0] = 1; for (let n = 1; n < t.length; n++) t[n] = t[n - 1] * CROISSANCE; return t; })();
const croit = n => (n < CROIT.length ? new Grand(CROIT[n]) : Grand.puissance(CROISSANCE, n));
/** Prix de n exemplaires de suite, le premier valant 1. */
const lotDe = n => (n === 1 ? 1 : croit(n).moins(1).fois(1 / (CROISSANCE - 1)));

/** Nombre de doublements obtenus à n ateliers : à 10, à 25, puis tous les 25. */
const doublements = n => (n < 10 ? 0 : 1 + Math.floor(n / 25));
const prochainPalier = n => (n < 10 ? 10 : (Math.floor(n / 25) + 1) * 25);

function nouvelEtat(maintenant = Date.now()) {
  const zeros = n => new Array(n).fill(0);
  return {
    v: 1, debut: maintenant, vu: maintenant,
    r: Grand.ZERO, total: Grand.ZERO, parMain: Grand.ZERO, depense: Grand.ZERO, absent: 0, temps: 0,
    clics: 0, maitres: 0, comboMax: 0, meilleurClic: Grand.ZERO, meilleurDebit: Grand.ZERO,
    nb: zeros(NB_ATELIERS), record: zeros(NB_ATELIERS), prod: new Array(NB_ATELIERS).fill(Grand.ZERO), dep: new Array(NB_ATELIERS).fill(Grand.ZERO),
    objets: new Uint8Array(NB_OBJETS),
    niveaux: zeros(NB_ATELIERS * NB_CHANTIERS),   // les améliorations : le niveau de chaque chantier
    lus: zeros(SOIREES.length),
    etoiles: 0, libres: 0, releves: 0, arbre: zeros(NOEUDS.length),
    nuits: 0,                              // les nuits du col
    cerfs: zeros(CERFS.length), manques: 0,
    elans: zeros(ELANS.length), pret: zeros(ELANS.length),
    paliers: [], secrets: {}, marques: {},
    options: { son: true, volume: 0.6, effets: true, notation: 'court', autoObjets: true, autoAteliers: true, sousTitres: true, musique: true, majAuto: true }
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
    this.debit = new Array(NB_ATELIERS).fill(Grand.ZERO);
    this.part = new Float64Array(NB_ATELIERS);   // part de chaque atelier dans la production
    this.parBase = new Uint8Array(NB_ATELIERS * NB_BASES);
    this.parProv = new Uint8Array(NB_ATELIERS * NB_PROV);
    this.parAtelier = new Uint16Array(NB_ATELIERS);
    this.parRareteAtelier = new Uint8Array(NB_ATELIERS * 5);
    this.parRarete = new Uint16Array(5);
    this.parRegion = { P: 0, S: 0, K: 0, B: 0, G: 0, C: 0, N: 0 };
    this.nbObjets = 0; this.nbSucces = 0; this.nbNiveaux = 0;
    this.niveauxAtelier = new Uint16Array(NB_ATELIERS); this.niveauxChantier = new Uint16Array(NB_CHANTIERS);
    this.h = {};
    this._debut = 0;            // tout ce qui précède, dans l'ordre des prix, est déjà au musée
    this._debutNiveaux = 0;     // de même pour les améliorations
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
    this.nbNiveaux = 0; this.niveauxAtelier.fill(0); this.niveauxChantier.fill(0);
    e.niveaux.forEach((n, c) => { for (let k = 0; k < n; k++) this._compterNiveau(c, k); });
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

  _compterNiveau(c, n) {
    const a = atelierChantier(c), v = bonusNiveau(c, n), effet = chantierDe(c).effet;
    if (effet === 0) this.multAtelier[a] *= 1 + v; else if (effet === 1) this.multPays *= 1 + v; else this.bonusMain += v;
    this.nbNiveaux++; this.niveauxAtelier[a]++; this.niveauxChantier[c % NB_CHANTIERS]++;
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
    return forceNuits(this.e.nuits).fois(this.multPays * (1 + 0.01 * this.nbSucces) * (1 + 0.02 * this.e.etoiles) * (1 + 0.05 * lus) * this.h.prod);
  }

  _total() {
    const g = this.global = this._global();
    let s = Grand.ZERO;
    for (let i = 0; i < NB_ATELIERS; i++) {
      const n = this.e.nb[i];
      const d = n ? Grand.puissance(2, doublements(n)).fois(n * RENDEMENT_ATELIERS[i]).fois(this.multAtelier[i]).fois(g).auPlus(Grand.PLAFOND) : Grand.ZERO;
      this.debit[i] = d; s = s.plus(d);
    }
    this.base = s = s.auPlus(Grand.PLAFOND);
    for (let i = 0; i < NB_ATELIERS; i++) this.part[i] = s.m ? this.debit[i].rapport(s) : 0;
    if (s.depasse(this.e.meilleurDebit)) this.e.meilleurDebit = s;
  }

  _effet(cle) {
    let m = 1;
    for (const f of this.effets) {
      if (f[cle]) m *= f.rampe ? 1 + (f[cle] - 1) * Math.min(1, 1 - (f.fin - this.t) / f.duree) : f[cle];
    }
    return m;
  }

  get rps() { return this.base.fois(this._effet('prod')).auPlus(Grand.PLAFOND); }
  /** Valeur d'un clic ordinaire, combo compris : 1 Rs, plus 1 Rs par objet au musée, plus une part de la production. */
  get parClic() {
    return this._clic(this.rps).fois(this._effet('clic') * this.multCombo).auPlus(Grand.PLAFOND);
  }
  _clic(production) { return production.fois(this.h.part).plus(1 + this.nbObjets).fois((1 + this.bonusMain) * this.h.clic); }
  get multCombo() {
    const part = Math.min(this.combo / CLICS_COMBO, 1);
    return 1 + part * (this.h.combo - 1);
  }
  get remise() { return this._effet('prix'); }

  /* ── argent ── */
  gagner(x, atelierPar = true) {
    const e = this.e;
    x = Grand.de(x);
    if (!x.m) return;
    const plein = e.r === Grand.PLAFOND;
    e.r = e.r.plus(x).auPlus(Grand.PLAFOND); e.total = e.total.plus(x).auPlus(Grand.PLAFOND);
    if (atelierPar) for (let i = 0; i < NB_ATELIERS; i++) if (this.part[i]) e.prod[i] = e.prod[i].plus(x.fois(this.part[i])).auPlus(Grand.PLAFOND);
    if (!plein && e.r === Grand.PLAFOND) this.dire('plein');
  }
  payer(prix) { const e = this.e; e.r = e.r.moins(prix); e.depense = e.depense.plus(prix).auPlus(Grand.PLAFOND); }

  /* ── ateliers ── */
  ouvert(i) { return i === 0 || this.e.record[i] > 0 || this.e.record[i - 1] > 0; }
  prixAtelier(i, n = 1) {
    return croit(this.e.nb[i]).fois(PRIX_ATELIERS[i] * this.h.prixAteliers * this.remise).fois(lotDe(n));
  }
  maxAtelier(i, argent = this.e.r) {
    const p = this.prixAtelier(i);
    argent = Grand.de(argent);
    if (!argent.atteint(p)) return 0;
    const q = argent.rapport(p) * (CROISSANCE - 1);
    let n = Math.floor((q < 1e300 ? Math.log(q + 1) / Math.log(CROISSANCE) : (argent.log - p.log + Math.log10(CROISSANCE - 1)) / Math.log10(CROISSANCE)) + 1e-9);
    /* aux très grandes tailles, l'arrondi du logarithme peut promettre un atelier de trop… */
    while (n > 1 && this.prixAtelier(i, n).depasse(argent)) n--;
    n = Math.max(1, n);
    while (argent.atteint(this.prixAtelier(i, n + 1))) n++;                     // … ou en oublier un
    return n;
  }
  acheterAtelier(i, n = 1) {
    const e = this.e;
    if (n < 1 || !this.ouvert(i)) return false;
    const prix = this.prixAtelier(i, n);
    if (!e.r.atteint(prix)) return false;
    const premier = e.record[i] === 0, avant = doublements(e.nb[i]);
    this.payer(prix); e.nb[i] += n;
    if (e.nb[i] > e.record[i]) e.record[i] = e.nb[i];
    this._total();
    this.dire('atelier', { i, n, premier, palier: doublements(e.nb[i]) > avant });
    return true;
  }

  /* ── objets ── */
  prixObjet(id) { return PRIX[id] * this.h.prixObjets * this.remise; }   // reste loin sous 10^308 : un nombre ordinaire suffit
  disponible(id) { return this.e.record[atelierDe(id)] > 0 && !this.e.objets[id]; }
  acheterObjet(id, muet = false) {
    const e = this.e, prix = this.prixObjet(id);
    if (!this.disponible(id) || !e.r.atteint(prix)) return false;
    this.payer(prix); e.dep[atelierDe(id)] = e.dep[atelierDe(id)].plus(prix);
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
      if (!this.e.r.atteint(this.prixObjet(id))) break;
      if (this.disponible(id) && (!filtre || filtre(id)) && this.acheterObjet(id, true)) pris.push(id);
    }
    if (pris.length) { this._total(); this.dire('objets', { ids: pris }); this._soirees(); }
    return pris;
  }

  /* ── améliorations ── */
  /** Prix du prochain niveau d'un chantier. */
  prixNiveau(c) { return PRIX_NIVEAU[c * NIVEAUX + Math.min(this.e.niveaux[c], NIVEAUX - 1)] * this.h.prixObjets * this.remise; }
  chantierOuvert(c) { return this.e.record[atelierChantier(c)] > 0 && this.e.niveaux[c] < NIVEAUX; }
  ameliorer(c, muet = false) {
    const e = this.e, prix = this.prixNiveau(c);
    if (!this.chantierOuvert(c) || !e.r.atteint(prix)) return false;
    this.payer(prix); this._compterNiveau(c, e.niveaux[c]++);
    if (!muet) { this._total(); this.dire('niveau', { c, n: e.niveaux[c] }); }
    return true;
  }
  /** Améliore du moins cher au plus cher tant que la bourse suit. Renvoie le nombre de niveaux gagnés. */
  toutAmeliorer(filtre) {
    const N = ORDRE_NIVEAUX, e = this.e, eu = x => e.niveaux[Math.floor(x / NIVEAUX)] > x % NIVEAUX; let pris = 0;
    while (this._debutNiveaux < N.length && eu(N[this._debutNiveaux])) this._debutNiveaux++;
    for (let k = this._debutNiveaux; k < N.length; k++) {
      const x = N[k], c = Math.floor(x / NIVEAUX);
      if (eu(x)) continue;
      if (!e.r.atteint(PRIX_NIVEAU[x] * this.h.prixObjets * this.remise)) break;
      if (e.niveaux[c] === x % NIVEAUX && (!filtre || filtre(c)) && this.ameliorer(c, true)) pris++;
    }
    if (pris) { this._total(); this.dire('niveaux', { n: pris }); }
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
    if (this.h.chance && Math.random() < this.h.chance) { gain = gain.fois(this.h.force); maitre = true; if (!auto) e.maitres++; }
    this.gagnerMain(gain);
    e.meilleurClic = e.meilleurClic.ou(gain).auPlus(Grand.PLAFOND);
    return { gain, maitre, combo: this.multCombo };
  }

  gagnerMain(x) { this.gagner(x, false); this.e.parMain = this.e.parMain.plus(x).auPlus(Grand.PLAFOND); }

  /* ── le temps qui passe ── */
  avancer(dt) {
    const e = this.e;
    this.t += dt; e.temps += dt;
    this.gagner(this.rps.fois(dt));
    if (this.effets.length) {
      const finis = this.effets.filter(f => f.fin <= this.t);
      if (finis.length) { this.effets = this.effets.filter(f => f.fin > this.t); finis.forEach(f => this.dire('fin', f)); }
    }
    if (this.combo && this.t - this.comboT > FENETRE_COMBO * this.h.fenetre * 1.5) {
      this.combo = this.h.socle ? Math.min(this.combo, CLICS_COMBO / 2) : 0;
    }
    if (this.h.garde && this.base.m) {
      this._garde = (this._garde || 0) + this.h.garde * dt;
      const n = Math.floor(this._garde);
      if (n) { this._garde -= n; this.gagnerMain(this.parClic.fois(n)); }
    }
    this._auto = (this._auto || 0) + dt;
    if (this._auto >= 4) {
      this._auto = 0;
      if (this.h.autoObjets && e.options.autoObjets) { this.toutAcheter(); this.toutAmeliorer(); }
      if (this.h.autoAteliers && e.options.autoAteliers) this._contremaitre();
    }
    this.prochainCerf -= dt;
    if (this.prochainCerf <= 0) { this.prochainCerf = this._attenteCerf(); this.dire('cerf', { type: this.tirerCerf() }); }
  }

  /** Le contremaître n'engage que le dixième de la bourse, pour laisser vivre le bazar. */
  _contremaitre() {
    for (let i = NB_ATELIERS - 1; i >= 0; i--) {
      if (!this.e.nb[i]) continue;
      const n = this.maxAtelier(i, this.e.r.fois(0.1));
      if (n > 0) this.acheterAtelier(i, n);
    }
  }

  /** Production d'une absence de `s` secondes. Un jeu resté ouvert en arrière-plan produit à plein. */
  absence(s, ouvert = false) {
    const gain = this.base.fois(s * (ouvert ? Math.max(1, this.h.absence) : this.h.absence));
    this.gagner(gain);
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
    const minutes = m => this.base.fois(60 * m * k).ou(this.parClic.fois(13));
    let gain = null;
    if (c.id === 'basant') this.ajouterEffet({ id: c.id, duree, prod: 5 });
    if (c.id === 'over') this.ajouterEffet({ id: c.id, duree, clic: 10 });
    if (c.id === 'qawwali') this.ajouterEffet({ id: c.id, duree, prod: 8, rampe: true });
    if (c.id === 'soldes') this.ajouterEffet({ id: c.id, duree, prix: 0.75 });
    if (c.id === 'delestage') this.ajouterEffet({ id: c.id, duree, clic: 20 });
    if (c.id === 'etoile') this.ajouterEffet({ id: c.id, duree, prod: 20 });
    if (c.id === 'dawat') gain = minutes(4);
    if (c.id === 'convoi') gain = minutes(5);
    if (c.id === 'eidi') gain = this.e.r.fois(0.1 * k).auPlus(minutes(8)).plus(minutes(1));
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
    let gain = null;
    if (c.id === 'chai') this.ajouterEffet({ id: c.id, duree, prod: 2 });
    if (c.id === 'dhol') this.ajouterEffet({ id: c.id, duree, clic: 5 });
    if (c.id === 'caravane') { gain = this.base.fois(600).ou(50); this.gagner(gain); }
    if (c.id === 'toit') this.dire('cerf', { type: this.tirerCerf() });
    this.dire('elan', { i, gain, duree });
    return true;
  }

  /* ── l'histoire ── */
  /* marques.scene1 à scene30 (et scene0, l'ouverture) : 1 si la scène a été vue, 2 si elle a été passée. */
  soireeOuverte(i) { return this.nbObjets >= SEUILS_SOIREES[i] || !!this.e.marques['scene' + (i + 1)]; }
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
  static etoilesPour(total) { total = Grand.de(total); return total.atteint(SEUIL_RELEVE) ? Math.floor(Math.pow(total.log - 8, 2) + 1e-9) : 0; }
  /* Au-delà de 10^94 900 000 roupies, les étoiles dépassent 2^53 : elles se comptent alors par petits paquets. On note donc le compte
     entier, jamais une somme d'arrondis, sinon des étoiles fantômes resteraient à prendre après chaque relève. */
  /** Total à atteindre pour posséder n étoiles. */
  static totalPour(n) { return Grand.dix(8 + Math.sqrt(n)); }
  get etoilesEnAttente() { return Math.max(0, Partie.etoilesPour(this.e.total) - this.e.etoiles); }
  relever() {
    const gain = this.etoilesEnAttente, e = this.e;
    if (gain < 1) return 0;
    e.etoiles = Partie.etoilesPour(e.total); e.libres += gain; e.releves++;
    e.r = Grand.ZERO; e.nb.fill(0);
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

  /* ── les nuits du col ── */
  /* celles et ceux qui gardaient déjà le col avant l'arrivée du second tome continuent d'y monter */
  get nuitsOuvertes() { return this.nbObjets === NB_OBJETS || this.e.nuits > 0; }
  /** Une minute de travail au rythme du moment : plus le pays est grand, plus la nuit est longue. */
  get prixNuit() { return this.base.fois(SECONDES_NUIT).plus(this._clic(this.base).fois(LEVERS_NUIT)); }
  get derniereNuit() { return this.prixNuit.depasse(Grand.PLAFOND); }
  tenirNuit() {
    const e = this.e;
    if (!this.nuitsOuvertes || !e.r.atteint(this.prixNuit)) return false;
    this.payer(this.prixNuit);
    e.nuits++;
    this._total();
    this.dire('nuit', { n: e.nuits });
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
