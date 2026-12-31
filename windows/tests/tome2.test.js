'use strict';
/* node --test tests/tome2.test.js
   Le second tome (objets 10 501 à 21 000), les améliorations, et la promesse faite aux parties d'avant : rien ne bouge. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const MONTANTS = "['tresors', 'depenses', 'fortune', 'mains']";   // ces montants suivent les prix ; le nombre de succès gagnés, lui, est enregistré
const run = require('./contexte')(), empreinte = t => crypto.createHash('sha256').update(t).digest('hex').slice(0, 16);

/* partie-tome1.txt : trente heures jouées avec la version à 10 500 objets, exportées par elle. */
test('une partie de l’ancienne version se relit sans rien perdre', () => {
  run(`globalThis.p = new Partie(importer(${JSON.stringify(fs.readFileSync(path.join(__dirname, 'partie-tome1.txt'), 'utf8').trim())}))`);
  assert.deepEqual(run('[p.nbObjets, p.nbSucces, p.nbNiveaux]').join(), '4188,11163,0');
  assert.equal(empreinte(run('Array.from({ length: OBJETS_TOME }, (_, i) => objet(i).nom).join("§")')), '228bea02ce8041fb', 'les 10 500 premiers objets gardent leur numéro');
  assert.equal(empreinte(run(`SERIES.slice(0, 2505).map(s => s.fam + (${MONTANTS}.includes(s.fam) ? s.seuils.length : s.seuils)).join("§")`)), '15d8dcbc6317e5b4', 'les anciens succès gardent leur place et leurs seuils');
  assert.equal(run('p.verifierSucces().length'), 0, 'aucun succès donné par erreur');
  assert.ok(run('new Joueur(p, { graine: 2 }).jusqua(x => p.nbNiveaux > 50 && p.nbObjets > 4188 + 50, 3), p.nbObjets') > 4188, 'et elle continue');
});

test('10 500 améliorations : prix croissants, effets annoncés, sauvegarde fidèle', () => {
  const r = run(`(() => {
    let recule = 0; for (let c = 0; c < NB_ATELIERS * NB_CHANTIERS; c++) for (let n = 1; n < NIVEAUX; n++) if (!(PRIX_NIVEAU[c * NIVEAUX + n] > PRIX_NIVEAU[c * NIVEAUX + n - 1])) recule++;
    const p = new Partie(nouvelEtat(0)), refus = p.ameliorer(0); p.e.r = Grand.de(1e300); p.acheterAtelier(0, 10);
    const a = p.debit[0], main = p.bonusMain, un = p.ameliorer(0), b = p.debit[0]; for (let k = 0; k < 4; k++) p.ameliorer(0); const cinq = p.debit[0];
    p.ameliorer(12); const ferme = p.ameliorer(NB_CHANTIERS * 5), noms = Array.from({ length: NB_AMELIORATIONS }, (_, x) => ATELIERS[atelierChantier(Math.floor(x / NIVEAUX))].nom + nomNiveau(Math.floor(x / NIVEAUX), x % NIVEAUX) + texteNiveau(Math.floor(x / NIVEAUX), x % NIVEAUX));
    const plein = p.toutAmeliorer(c => atelierChantier(c) === 0), q = new Partie(importer(exporter(p.e)));
    return { recule, refus, un, ferme, plus: b.rapport ? b.rapport(a) : b / a, cinq: cinq.rapport ? cinq.rapport(a) : cinq / a, main: p.bonusMain > main, mal: noms.filter(x => /undefined|NaN|'| {2}/.test(x)).length,
      total: NB_AMELIORATIONS, plein, max: p.niveauxAtelier[0], ailleurs: p.nbNiveaux, relu: q.nbNiveaux, memeDebit: Math.abs((q.debit[0].rapport ? q.debit[0].rapport(p.debit[0]) : q.debit[0] / p.debit[0]) - 1) < 1e-9, encore: q.ameliorer(0) };
  })()`);
  assert.equal(r.total, 10500); assert.equal(r.recule, 0); assert.equal(r.mal, 0);
  assert.equal(r.refus, false, 'rien avant d’avoir ouvert l’atelier'); assert.equal(r.ferme, false); assert.equal(r.un, true);
  assert.ok(Math.abs(r.plus - 1.04) < 1e-9, 'un niveau : ' + r.plus); assert.ok(Math.abs(r.cinq - 1.04 ** 4 * 1.25) < 1e-9, 'cinq niveaux : ' + r.cinq); assert.ok(r.main);
  assert.equal(r.max, 350); assert.equal(r.ailleurs, 350); assert.equal(r.relu, 350); assert.ok(r.memeDebit); assert.equal(r.encore, false, 'pas de vingt-sixième niveau');
});

test('les améliorations restent après une relève', () => {
  const r = run(`(() => { const p = new Partie(nouvelEtat(0)); p.gagner(Grand.de(1e200)); p.acheterAtelier(0, 1); for (let k = 0; k < 7; k++) p.ameliorer(3); const ok = p.relever(); return [!!ok, p.e.releves, p.nbNiveaux, p.e.nb[0]]; })()`);
  assert.equal(r[1], 1); assert.equal(r[2], 7); assert.equal(r[3] <= 10, true);
});
