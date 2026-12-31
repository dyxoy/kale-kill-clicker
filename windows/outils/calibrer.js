'use strict';
/* Règle les prix à l'envers : on choisit d'abord le temps qui doit séparer deux objets, un joueur simulé
   joue la partie entière, et l'on corrige la courbe de prix jusqu'à retrouver ce temps.
   Écrit app/donnees/equilibrage.js.   Usage : node outils/calibrer.js [tours] [graine] */
const fs = require('fs'), path = require('path');
const charger = require('./charger');
let graine = Number(process.argv[3] || 14081947);
Math.random = () => { graine = (Math.imul(graine, 1103515245) + 12345) & 0x7fffffff; return graine / 0x7fffffff; };
const run = charger();
run(fs.readFileSync(path.join(__dirname, 'joueur.js'), 'utf8') + ';globalThis.Joueur = Joueur;');
const tours = Number(process.argv[2] || 8);

const resultat = run(`(() => {
  const TOURS = ${tours};
  /* Secondes visées entre deux objets, selon leur rang. */
  const ecart = k => 8 + 13 * (1 - Math.exp(-k / 2600));

  /* La courbe est plus fine au début, là où tout va vite. */
  RANGS_COURBE.length = 0;
  RANGS_COURBE.push(0, 4, 8, 13, 20, 30, 42, 56, 75, 100, 130, 165);
  for (let k = 200; k <= NB_OBJETS; k += 50) RANGS_COURBE.push(k);
  const M = RANGS_COURBE.length;
  COURBE_PRIX.length = M;
  const cible = RANGS_COURBE.map((a, i) => { let s = 0; for (let k = a; k < (RANGS_COURBE[i + 1] || a); k++) s += ecart(k); return s; });

  const arr2 = x => { const p = Math.pow(10, Math.floor(Math.log10(x)) - 1); return Math.round(x / p) * p; };
  const premierRang = ATELIERS.map((_, r) => ORDRE.findIndex(id => atelierDe(id) === r));

  function partie(pilote, g) {
    const p = new Partie(nouvelEtat(0));
    const j = new Joueur(p, { graine: g, avantPas: pilote });
    const temps = new Array(M).fill(0);
    let jalon = 1;
    p.sur('objets', () => { while (jalon < M && p.nbObjets >= RANGS_COURBE[jalon]) temps[jalon++] = j.t; });
    j.jusqua(() => p.nbObjets >= NB_OBJETS, 700);
    while (jalon < M) temps[jalon++] = j.t;
    return { p, j, temps };
  }

  /* Revenu habituel, sans effet temporaire. */
  const revenu = p => p.base.nombre * 1.35 + (1 + p.nbObjets + p.h.part * p.base.nombre) * (1 + p.bonusMain) * p.h.clic * 1.6 * 1.5;

  /* Ouverture d'un atelier : son premier exemplaire coûte une demi-minute de revenu et rapporte 8 % de plus. */
  function reglerAteliers(j) {
    const p = j.p;
    j.regles ||= {};
    for (let r = 1; r < NB_ATELIERS; r++) {
      if (j.regles[r]) continue;
      if (p.nbObjets < premierRang[r] - 1 || !p.e.record[r - 1]) break;
      const prix = Math.max(revenu(p) * 30, PRIX_ATELIERS[r - 1] * 4);
      const rendement = Math.max(p.base.nombre * 0.08 / p.global.nombre, RENDEMENT_ATELIERS[r - 1] * 2.5);
      const m = j.melange;
      PRIX_ATELIERS[r] = arr2(m ? Math.exp((1 - m) * Math.log(PRIX_ATELIERS[r]) + m * Math.log(prix)) : prix);
      RENDEMENT_ATELIERS[r] = arr2(m ? Math.exp((1 - m) * Math.log(RENDEMENT_ATELIERS[r]) + m * Math.log(rendement)) : rendement);
      j.regles[r] = true;
    }
  }

  /* Premier passage : chaque objet reçoit son prix au moment où le précédent est acheté. */
  for (let i = 1; i < NB_ATELIERS; i++) { PRIX_ATELIERS[i] = 1e300; RENDEMENT_ATELIERS[i] = 0; }
  PRIX_ATELIERS[0] = 15; RENDEMENT_ATELIERS[0] = 0.5;
  const facteur = id => RARETES[rareteDe(id)].prix * (0.92 + 0.16 * bruit(id + 90000));
  const trace = new Float64Array(NB_OBJETS);
  PRIX.fill(1e300); ORDRE_PRIX = ORDRE.slice();
  PRIX_NIVEAU.fill(1e300); ORDRE_NIVEAUX = Array.from({ length: NB_AMELIORATIONS }, (_, i) => i).sort((a, b) => RANG_NIVEAU[a] - RANG_NIVEAU[b] || a - b);
  let suivant = -1, niveau = 0;
  const premier = partie(j => {
    reglerAteliers(j);
    const p = j.p;
    while (suivant < p.nbObjets && suivant < NB_OBJETS - 1) {
      suivant++;
      const base = suivant === 0 ? 40 : Math.max(revenu(p) * ecart(suivant) * 0.45, suivant > 20 ? trace[suivant - 20] : 40);
      trace[suivant] = base; PRIX[ORDRE[suivant]] = base * facteur(ORDRE[suivant]);
      while (niveau < NB_AMELIORATIONS && RANG_NIVEAU[ORDRE_NIVEAUX[niveau]] <= suivant) PRIX_NIVEAU[ORDRE_NIVEAUX[niveau++]] = base * FACTEUR_NIVEAU;
    }
  }, 7);
  for (let i = 0; i < M; i++) {
    const c = RANGS_COURBE[i], l = Math.min(15, Math.ceil(c / 6));
    let s = 0, n = 0;
    for (let k = Math.max(0, c - l); k <= Math.min(NB_OBJETS - 1, c + l); k++) { s += Math.log10(trace[k]); n++; }
    COURBE_PRIX[i] = s / n;
  }
  const redresser = () => {
    COURBE_PRIX[0] = Math.log10(40);
    for (let i = 1; i < M; i++) COURBE_PRIX[i] = Math.max(COURBE_PRIX[i], COURBE_PRIX[i - 1] + 0.05);
    for (let i = 0; i < M; i++) COURBE_PRIX[i] = Math.round(COURBE_PRIX[i] * 1000) / 1000;
    etablirPrix();
  };
  redresser();
  console.log('premier passage : ' + (premier.j.t / 3600).toFixed(1) + ' h, dernier prix 10^' + COURBE_PRIX[M - 1].toFixed(1));

  let bilan;
  for (let tour = 1; tour <= TOURS; tour++) {
    bilan = partie(j => { j.melange = 0.5; if (tour < TOURS * 0.6) reglerAteliers(j); }, 7 + tour);
    const { temps, p, j } = bilan;
    /* L'écart se mesure sur une fenêtre glissante : les rafales après une relève sont voulues. */
    const corr = [];
    let pire = 0;
    for (let i = 0; i < M; i++) {
      const D = i < 12 ? 1 : 4, a = Math.max(0, i - D), b = Math.min(M - 1, i + D);
      let vise = 0; for (let q = a; q < b; q++) vise += cible[q];
      const d = Math.log10(vise / Math.max(3, temps[b] - temps[a]));
      corr.push(Math.max(-0.5, Math.min(0.5, d)));
      if (i >= 4 && i < M - 4) pire = Math.max(pire, Math.abs(d));
    }
    console.log('tour ' + tour + ' : ' + (j.t / 3600).toFixed(1) + ' h, écart maximal ×' + Math.pow(10, pire).toFixed(2) + ', dernier prix 10^' + COURBE_PRIX[M - 1].toFixed(1) + ', ' + p.nbSucces + ' succès, ' + p.nbNiveaux + ' améliorations, ' + p.e.releves + ' relèves');
    if (tour === TOURS) break;
    const amorti = tour < TOURS * 0.6 ? 0.6 : 0.35;
    for (let i = 0; i < M; i++) COURBE_PRIX[i] += amorti * corr[i];
    const c = Array.from(COURBE_PRIX);
    for (let i = 14; i < M - 1; i++) COURBE_PRIX[i] = (c[i - 1] + 2 * c[i] + c[i + 1]) / 4;
    redresser();
  }
  const { p, j, temps } = bilan;
  return {
    prix: Array.from(PRIX_ATELIERS), rendement: Array.from(RENDEMENT_ATELIERS), rangs: Array.from(RANGS_COURBE), courbe: Array.from(COURBE_PRIX),
    fortune: p.e.total.log, tresors: p.e.prod.map(x => x.log), record: Array.from(p.e.record),
    jalons: temps.filter((_, i) => RANGS_COURBE[i] % 1000 === 0).map(x => x / 3600), releves: j.releves.length, etoiles: p.e.etoiles,
    base: p.base.log, clic: p.e.meilleurClic.log, main: p.e.parMain.log
  };
})()`);

const r2 = x => Math.round(x * 100) / 100;
const lignes = (t, n = 8) => { const s = []; for (let i = 0; i < t.length; i += n) s.push('  ' + t.slice(i, i + n).join(', ')); return s.join(',\n'); };
const sci = x => (x < 1e6 ? String(+x.toPrecision(2)) : x.toExponential(1).replace('e+', 'e').replace('.0e', 'e'));
fs.writeFileSync(path.join(charger.APP, 'donnees', 'equilibrage.js'), `'use strict';
/* Écrit par outils/calibrer.js, qui joue la partie entière pour régler le rythme : ne pas modifier à la main. */

/* Prix du premier exemplaire et production d'un exemplaire (₨ par seconde), atelier par atelier. */
const PRIX_ATELIERS = [
${lignes(resultat.prix.map(sci))}
];
const RENDEMENT_ATELIERS = [
${lignes(resultat.rendement.map(sci))}
];

/* Prix des objets : à tel rang d'arrivée, telle puissance de dix. */
const RANGS_COURBE = [
${lignes(resultat.rangs, 16)}
];
const COURBE_PRIX = [
${lignes(resultat.courbe, 12)}
];

/* Mesures de fin de partie (puissances de dix), pour graduer les succès. */
const FORTUNE_FINALE = ${Math.floor((resultat.fortune - 0.5) * 10) / 10};
const TRESORS_FINALS = [${resultat.tresors.map(x => Math.floor((x - 0.5) * 10) / 10).join(', ')}];
`);
console.log('fortune 10^' + r2(resultat.fortune), '| débit 10^' + r2(resultat.base), '| meilleur clic 10^' + r2(resultat.clic), '| au clic 10^' + r2(resultat.main));
console.log('ateliers possédés :', resultat.record.join(' '));
console.log('heures aux 1000 objets :', resultat.jalons.map(x => x.toFixed(1)).join(' '));
console.log('relèves', resultat.releves, 'étoiles', resultat.etoiles);
