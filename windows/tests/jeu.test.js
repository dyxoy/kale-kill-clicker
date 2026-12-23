'use strict';
/* node --test tests/jeu.test.js   (aucune dépendance) */
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('fs'), path = require('path');
const charger = require('../outils/charger');

/** Un hasard répétable, pour que la même partie donne toujours le même résultat. */
function nouveauJeu(graine = 1947) {
  const M = Object.create(Math, {
    random: { value: () => { graine = (Math.imul(graine, 1103515245) + 12345) & 0x7fffffff; return graine / 0x7fffffff; } }
  });
  const run = charger({ Math: M });
  run(fs.readFileSync(path.join(__dirname, '../outils/joueur.js'), 'utf8') + ';globalThis.Joueur = Joueur;');
  return run;
}
const run = nouveauJeu();

test('plus de 10 000 objets, tous différents', () => {
  const o = run('Array.from({ length: NB_OBJETS }, (_, id) => { const x = objet(id); return [x.nom, x.desc, x.ic, x.region]; })');
  assert.equal(o.length, 10500);
  assert.equal(new Set(o.map(x => x[0])).size, 10500, 'noms uniques');
  assert.equal(new Set(o.map(x => x[1])).size, 10500, 'descriptions uniques');
  for (const [nom, desc, ic, region] of o) {
    assert.ok(nom.length > 5 && desc.length > 20 && ic && region, nom);
    assert.ok(!/undefined|\|| {2}|'/.test(nom + desc), nom + ' / ' + desc);
  }
});

test('plus de 20 000 succès, tous différents et accessibles dans l’ordre', () => {
  const s = run('Array.from({ length: NB_SUCCES }, (_, n) => { const [a, k] = succesNumero(n); return [nomSucces(a, k), texteSucces(a, k)]; })');
  assert.equal(s.length, 21947);
  assert.equal(new Set(s.map(x => x[0])).size, s.length, 'noms uniques');
  for (const [nom, cond] of s) assert.ok(!/undefined|NaN|∞| {2}|'/.test(nom + cond), nom + ' / ' + cond);
  assert.equal(run('SERIES.filter(s => s.seuils.some((x, k) => k && !(x > s.seuils[k - 1])) || s.seuils.length > 255).length'), 0, 'seuils croissants');
  assert.equal(run('SERIES.filter(s => !FAMILLES.some(f => f.id === s.fam)).length'), 0, 'familles connues');
});

test('la Chronique compte trente chapitres et plus de 14 000 mots', () => {
  const mots = run('SOIREES.map(c => c.texte.trim().split(/\\s+/).length)');
  assert.equal(mots.length, 30);
  assert.equal(run('SEUILS_SOIREES.length'), 30);
  assert.ok(Math.min(...mots) > 400);
  assert.ok(mots.reduce((a, b) => a + b, 0) > 14000);
});

test('les prix : croissants, cohérents à l’unité et par lots', () => {
  assert.ok(run('PRIX_ATELIERS.every((x, i) => !i || x > PRIX_ATELIERS[i - 1] * 2)'));
  assert.ok(run('RENDEMENT_ATELIERS.every((x, i) => !i || x > RENDEMENT_ATELIERS[i - 1])'));
  assert.ok(run('PRIX.every(x => x > 0 && isFinite(x))'));
  const r = run(`(() => {
    const p = new Partie(nouvelEtat(0)); p.e.r = 1e6;
    const lot = p.prixAtelier(0, 10); let somme = 0;
    const q = new Partie(nouvelEtat(0)); q.e.r = 1e6;
    for (let k = 0; k < 10; k++) { somme += q.prixAtelier(0); q.acheterAtelier(0); }
    const max = p.maxAtelier(0, 1000);
    return { lot, somme, tient: p.prixAtelier(0, max) <= 1000, deborde: p.prixAtelier(0, max + 1) > 1000 };
  })()`);
  assert.ok(Math.abs(r.lot - r.somme) < 1e-6 * r.lot);
  assert.ok(r.tient && r.deborde);
});

test('on ne peut ni acheter sans argent, ni acheter deux fois, ni acheter dans un rayon fermé', () => {
  const r = run(`(() => {
    const p = new Partie(nouvelEtat(0));
    const pauvre = p.acheterAtelier(0) || p.acheterObjet(0);
    p.e.r = 1e9;
    const ferme = p.acheterObjet(0);
    p.acheterAtelier(0);
    const premier = p.acheterObjet(0), second = p.acheterObjet(0), loin = p.acheterAtelier(5);
    return { pauvre, ferme, premier, second, loin, r: p.e.r };
  })()`);
  assert.deepEqual({ ...r, r: 0 }, { pauvre: false, ferme: false, premier: true, second: false, loin: false, r: 0 });
  assert.ok(r.r >= 0);
});

test('sauvegarder puis charger rend exactement la même partie', () => {
  const r = run(`(() => {
    const p = new Partie(nouvelEtat(0)); const j = new Joueur(p, { graine: 3 });
    j.jusqua(x => x.t > 7200); p.verifierSucces(); p.e.marques.titre = 7; p.e.options.son = false;
    const q = new Partie(importer(exporter(p.e)));
    const texte = exporter(p.e);
    return { a: [p.base, p.e.r, p.nbObjets, p.nbSucces, p.e.releves, p.parClic > 0], b: [q.base, q.e.r, q.nbObjets, q.nbSucces, q.e.releves, q.parClic > 0], marque: q.e.marques.titre, son: q.e.options.son, taille: texte.length };
  })()`);
  r.a.forEach((x, i) => (typeof x === 'number' ? assert.ok(Math.abs(x - r.b[i]) <= 1e-9 * Math.abs(x), 'valeur ' + i) : assert.equal(x, r.b[i])));
  assert.equal(r.marque, 7);
  assert.equal(r.son, false);
  assert.ok(r.taille < 20000, 'sauvegarde légère : ' + r.taille);
});

test('une sauvegarde abîmée est refusée, une sauvegarde trafiquée est nettoyée', () => {
  for (const t of ['', 'bonjour', 'ARHAM1:%%%', btoa('{}'), btoa('{"v":1}')]) assert.throws(() => run(`importer(${JSON.stringify(t)})`), undefined, t);
  const e = run(`(() => { const t = JSON.parse(serialiser(nouvelEtat(0))); t.r = -5; t.nb = ['x', 3]; t.total = 'beaucoup'; t.options = { son: 'oui', volume: 0.2 }; return importer(btoa(JSON.stringify(t))); })()`);
  assert.equal(e.r, 0); assert.equal(e.total, 0); assert.equal(e.nb[0], 0); assert.equal(e.nb[1], 3); assert.equal(e.nb.length, 30);
  assert.equal(e.options.son, true); assert.equal(e.options.volume, 0.2);
});

test('la relève remet la bourse et les ateliers à zéro, et rien d’autre', () => {
  const r = run(`(() => {
    const p = new Partie(nouvelEtat(0)); const j = new Joueur(p, { graine: 2 }); j.jusqua(() => p.e.total > 1e11 || p.e.releves);
    const avant = { objets: p.nbObjets, succes: p.nbSucces, total: p.e.total, attente: p.etoilesEnAttente + p.e.etoiles };
    if (!p.e.releves) p.relever();
    return { avant, objets: p.nbObjets, succes: p.nbSucces, total: p.e.total, etoiles: p.e.etoiles, releves: p.e.releves, grade: p.grade, encore: p.relever() };
  })()`);
  assert.equal(r.objets, r.avant.objets); assert.equal(r.succes, r.avant.succes); assert.equal(r.total, r.avant.total);
  assert.ok(r.etoiles >= 1); assert.equal(r.releves, 1); assert.equal(r.grade, 'Sipahi'); assert.equal(r.encore, 0);
});

test('absence, cerfs-volants et élans rapportent ce qu’ils annoncent', () => {
  const r = run(`(() => {
    const p = new Partie(nouvelEtat(0)); p.e.r = 1e5; p.acheterAtelier(0, 20);
    const base = p.base, absence = p.absence(3600);
    const sans = p.rps; p.attraper(0); const basant = p.rps / sans; p.effets = [];
    p.e.elans[0] = 1; const lance = p.elancer(0, 1000), deux = p.rps / sans, relance = p.elancer(0, 2000);
    p.avancer(61); const fini = p.rps / sans;
    return { ratio: absence / (base * 3600), basant, lance, deux, relance, fini };
  })()`);
  assert.ok(Math.abs(r.ratio - 0.5) < 1e-9); assert.ok(Math.abs(r.basant - 5) < 1e-9);
  assert.equal(r.lance, true); assert.ok(Math.abs(r.deux - 2) < 1e-9); assert.equal(r.relance, false); assert.ok(Math.abs(r.fini - 1) < 1e-9);
});

test('le rythme : vite au début, une centaine d’heures en tout, tout est accessible', () => {
  const r = run(`(() => {
    const p = new Partie(nouvelEtat(0)); const j = new Joueur(p, { graine: 11 }); const t = {};
    p.sur('atelier', ({ i, premier }) => { if (premier) t['atelier' + i] = j.t; });
    p.sur('objets', () => { for (const n of [1, 100, 1000, 5000]) if (p.nbObjets >= n) t['objets' + n] ||= j.t; });
    p.sur('soiree', ({ i }) => { t['soir' + (i + 1)] ||= j.t; });
    j.jusqua(() => p.nbObjets >= NB_OBJETS, 400); t.fin = j.t;
    j.jusqua(() => false, j.t / 3600 + 8); p.verifierSucces();
    const reste = SERIES.reduce((s, x, i) => s + (x.fam === 'secrets' ? 0 : x.seuils.length - p.e.paliers[i]), 0);
    return { t, objets: p.nbObjets, succes: p.nbSucces, reste };
  })()`);
  const h = r.t.fin / 3600;
  assert.equal(r.objets, 10500);
  assert.ok(r.t.objets1 < 60, 'premier objet en moins d’une minute');
  assert.ok(r.t.atelier4 < 1500, 'cinquième atelier en moins de 25 min');
  assert.ok(r.t.objets100 < 2400, 'cent objets en moins de 40 min');
  assert.ok(r.t.atelier29 < 25 * 3600, 'dernier atelier en moins de 25 h');
  assert.ok(r.t.soir30 < 20 * 3600, 'dernier chapitre en moins de 20 h');
  assert.ok(h > 60 && h < 200, 'durée totale : ' + h.toFixed(0) + ' h');
  /* il ne reste que l'adresse (combos, coups de maître) et les relèves, que le joueur simulé ne cherche pas */
  assert.ok(r.reste <= 80, 'succès hors de portée : ' + r.reste);
  console.log('# partie simulée : ' + h.toFixed(0) + ' h, ' + r.succes + ' succès, dernier atelier ' + (r.t.atelier29 / 3600).toFixed(1) + ' h, dernier chapitre ' + (r.t.soir30 / 3600).toFixed(1) + ' h');
});
