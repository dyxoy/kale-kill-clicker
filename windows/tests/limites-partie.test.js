'use strict';
/* node --test tests/limites-partie.test.js : une partie entière, du premier clic au plafond. Dans son propre fichier pour tourner en même temps que les autres. */
const test = require('node:test'), assert = require('node:assert/strict');
const run = require('./contexte')();

test('jouée du premier clic au plafond : l’ancienne limite est franchie, la nouvelle atteinte', () => {
  const r = run(`(() => {
    const p = new Partie(nouvelEtat(0)), j = new Joueur(p, { graine: 11 }), t = {};
    j.jusqua(() => p.nbObjets >= NB_OBJETS, 400); t.musee = j.t; t.bourse = p.e.total.log;
    p.sur('plein', () => { t.plafond ||= j.t; });
    let nuit = j.t, plusLongue = 0;
    p.sur('nuit', () => { plusLongue = Math.max(plusLongue, j.t - nuit); nuit = j.t; });
    while (!t.plafond && j.t < t.musee + 40 * 3600) {
      /* trois clics par seconde : le combo tient donc d'un pas à l'autre, et les étoiles qui restent se dépensent */
      const dt = 20; p.avancer(dt); j.t += dt; p.combo = 25; p.comboT = p.t; p.gagnerMain(p.parClic.fois(3 * dt));
      if (p.etoilesEnAttente > p.e.etoiles) p.relever();
      for (let i = 0; i < NOEUDS.length; i++) p.acheterNoeud(i);
      for (let i = NB_ATELIERS - 1; i >= 0; i--) { const n = p.maxAtelier(i, p.e.r.fois(0.02)); if (n) p.acheterAtelier(i, n); }
      p.tenirNuit();
      if (!t.ancienne && p.e.total.depasse(Number.MAX_VALUE)) { t.ancienne = j.t; t.nuitsAncienne = p.e.nuits; }
    }
    return { t, nuits: p.e.nuits, plusLongue, r: fmt(p.e.r), total: p.e.total === Grand.PLAFOND, fautes: Grand.fautes, relu: importer(exporter(p.e)).r.compare(p.e.r) };
  })()`);
  const h = s => (s / 3600).toFixed(1) + ' h';
  assert.ok(r.t.ancienne && r.t.ancienne - r.t.musee < 4 * 3600, 'ancienne limite franchie en jouant');
  assert.ok(r.t.plafond && r.t.plafond - r.t.musee < 30 * 3600, 'plafond atteint en jouant');
  assert.ok(r.total); assert.equal(r.relu, 0); assert.equal(r.fautes, 0); assert.ok(r.plusLongue <= 300, 'aucune nuit ne traîne : ' + r.plusLongue + ' s');
  console.log(`# musée complet à ${h(r.t.musee)} avec 10^${r.t.bourse.toFixed(0)} roupies, ancienne limite franchie à ${h(r.t.ancienne)} (nuit ${r.t.nuitsAncienne}), plafond à ${h(r.t.plafond)} (nuit ${r.nuits})`);
});
