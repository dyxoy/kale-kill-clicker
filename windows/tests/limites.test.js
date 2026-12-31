'use strict';
/* node --test tests/limites.test.js
   Pousse le jeu au bout de ses nombres. L'ancienne version s'arrêtait à 1,8 × 10^308 roupies : l'argent devenait
   infini et la sauvegarde suivante le remettait à zéro. Le plafond a été relevé deux fois : cent mille fois plus de
   chiffres, puis encore dix fois plus. La partie jouée jusqu'au plafond est dans limites-partie.test.js. */
const test = require('node:test'), assert = require('node:assert/strict');
const nouveauJeu = require('./contexte');
const run = nouveauJeu();

const ANCIEN = Number.MAX_VALUE, DEUXIEME = 30825471;           // la limite d'origine, et l'exposant de la suivante

test('le plafond : un million de fois les chiffres d’origine, dix fois ceux de la version d’avant', () => {
  const r = run(`({ log: Grand.PLAFOND.log, chiffres: entier(Grand.PLAFOND.log + 1), fois: Grand.PLAFOND.rapport(Grand.de(Number.MAX_VALUE).fois(100000)), texte: fmt(Grand.PLAFOND) })`);
  assert.equal(r.log, Math.floor(Math.log10(ANCIEN) * 1000000));
  assert.equal(r.log, 308254715); assert.equal(Math.floor(r.log / 10), DEUXIEME);
  assert.equal(r.fois, Infinity, 'le montant lui-même dépasse cent mille fois l’ancien');
  assert.equal(r.texte.replace(/\u00a0/g, ' '), '1,00 e308 254 715');
});

test('les Grands comptent juste : quarante mille opérations comparées à des entiers exacts', () => {
  const r = run(`(() => {
    const graine = hasard(4242), pire = { plus: 0, moins: 0, fois: 0 }; let ordre = 0, forme = 0, n = 0;
    const exact = () => { const m = BigInt(1 + Math.floor(graine() * 9e14)), e = Math.floor(graine() * graine() * 2400); return [m, e]; };
    const grand = ([m, e]) => Grand.dix(e).fois(Number(m));
    const ent = ([m, e]) => m * 10n ** BigInt(e);
    /* écart relatif entre un Grand et un entier exact, à 10^-17 près */
    const ecart = (g, x) => {
      if (x === 0n) return g.m ? 1 : 0;
      const s = x.toString(), log = s.length - 1, m = Number(s.slice(0, 17)) / 10 ** (Math.min(17, s.length) - 1);
      return Math.abs(g.rapport(Grand.dix(log).fois(m)) - 1);
    };
    for (let k = 0; k < 10000; k++) {
      const a = exact(), b = k % 3 ? exact() : [BigInt(1 + Math.floor(graine() * 9e14)), Math.max(0, a[1] + Math.floor(graine() * 30) - 15)], A = grand(a), B = grand(b), x = ent(a), y = ent(b);
      pire.plus = Math.max(pire.plus, ecart(A.plus(B), x + y));
      pire.fois = Math.max(pire.fois, ecart(A.fois(B), x * y));
      const d = x > y ? x - y : 0n;
      /* une différence perd les chiffres que les deux nombres ont en commun, comme partout en virgule flottante */
      const perte = d ? Number((x * 1000n) / d) / 1000 : 1;
      pire.moins = Math.max(pire.moins, d ? ecart(A.moins(B), d) / Math.max(1, perte) : 0);
      if (Math.abs(ecart(A, y)) > 1e-12 && Math.sign(A.compare(B)) !== (x > y ? 1 : x < y ? -1 : 0)) ordre++;
      for (const g of [A, B, A.plus(B), A.fois(B)]) { n++; if (g.e % 100 || g.e < 0 || (g.e ? g.m < 1e50 || g.m >= 1e150 : g.m >= 1e150)) forme++; }
    }
    return { pire, ordre, forme, n, fautes: Grand.fautes };
  })()`);
  assert.ok(r.pire.plus < 1e-12 && r.pire.fois < 1e-12 && r.pire.moins < 1e-12, JSON.stringify(r.pire));
  assert.equal(r.ordre, 0, 'comparaisons fausses'); assert.equal(r.forme, 0, 'écritures non normalisées'); assert.equal(r.fautes, 0);
});

test('sous 10^150, rien ne change : mêmes calculs qu’avec des nombres ordinaires, au bit près', () => {
  const r = run(`(() => { const g = hasard(7); let f = 0; for (let k = 0; k < 20000; k++) { const a = 10 ** (g() * 70) * g(), b = 10 ** (g() * 70) * g(), A = Grand.de(a), B = Grand.de(b);
    if (A.plus(B).m !== a + b || A.fois(B).m !== a * b || A.moins(B).m !== Math.max(0, a - b) || A.atteint(B) !== (a >= b)) f++; } return f; })()`);
  assert.equal(r, 0);
});

test('l’ancienne limite se franchit sans que rien ne casse', () => {
  const r = run(`(() => {
    const p = new Partie(nouvelEtat(0)), limite = Grand.de(Number.MAX_VALUE), pas = [];
    p.gagner(limite); p.gagner(limite);
    const deux = p.e.r.rapport(limite), garde = importer(exporter(p.e)).r.rapport(limite);
    /* cent mille fois l'ancienne limite, une limite à la fois */
    for (let k = 2; k < 100000; k++) p.gagner(limite);
    const cent = p.e.r.rapport(limite), texte = fmt(p.e.r), relu = importer(exporter(p.e));
    p.acheterAtelier(0, 1); const apres = p.e.r.rapport(limite), max = p.maxAtelier(0), prix = p.prixAtelier(0, max), trop = p.prixAtelier(0, max + 1);
    const juste = p.e.r.atteint(prix) && trop.depasse(p.e.r), achat = p.acheterAtelier(0, max);
    return { deux, garde, cent, texte, relu: relu.r.compare(limite.fois(100000)) / 1 , memeTotal: relu.total.rapport(limite), apres, max, juste, achat, base: p.base.m > 0, etoiles: p.etoilesEnAttente, fautes: Grand.fautes };
  })()`);
  assert.equal(r.deux, 2); assert.equal(r.garde, 2);
  assert.ok(Math.abs(r.cent - 100000) < 1e-4, String(r.cent));
  assert.equal(r.texte.replace(/\u00a0/g, ' '), '1,80 e313');
  assert.ok(Math.abs(r.memeTotal - 100000) < 1e-4);
  assert.ok(Math.abs(r.apres - 100000) < 1e-4);
  assert.ok(r.max > 5000, 'plus de cinq mille ateliers d’un coup : ' + r.max);
  assert.ok(r.juste, 'le plus grand lot est exactement le plus grand possible'); assert.ok(r.achat && r.base);
  assert.ok(Number.isSafeInteger(r.etoiles)); assert.equal(r.fautes, 0);
});

test('une ancienne partie cassée par l’infini est récupérée, les autres se chargent telles quelles', () => {
  const r = run(`(() => {
    const t = JSON.parse(serialiser(nouvelEtat(0))); delete t.nuits;   // comme l'ancienne version l'écrivait
    t.r = null; t.total = null; t.prod[3] = null; t.dep[2] = 4.5e88; t.parMain = 12345.75; t.meilleurClic = 9.25;
    const e = importer(btoa(JSON.stringify(t)));
    return { r: e.r.nombre, total: e.total.nombre, prod: e.prod[3].nombre, dep: e.dep[2].nombre, main: e.parMain.nombre, clic: e.meilleurClic.nombre, nuits: e.nuits, ordinaire: typeof JSON.parse(serialiser(e)).parMain };
  })()`);
  assert.ok(Math.abs(r.r / ANCIEN - 1) < 1e-12 && Math.abs(r.total / ANCIEN - 1) < 1e-12 && Math.abs(r.prod / ANCIEN - 1) < 1e-12);
  assert.equal(r.dep, 4.5e88); assert.equal(r.main, 12345.75); assert.equal(r.clic, 9.25); assert.equal(r.nuits, 0); assert.equal(r.ordinaire, 'number');
});

test('au plafond : tout s’arrête en douceur, tout reste achetable, tout se recharge', () => {
  const r = run(`(() => {
    const p = new Partie(nouvelEtat(0)), sorties = {}; let plein = 0; p.sur('plein', () => plein++);
    p.e.objets.fill(1); p.e.record.fill(1); p.e.nb.fill(1); p.e.nuits = 825; p.recalculer();
    p.gagner(Grand.PLAFOND); p.gagner(Grand.PLAFOND); p.gagner(Grand.PLAFOND.fois(Grand.PLAFOND));
    sorties.plafonne = p.e.r === Grand.PLAFOND && p.e.total === Grand.PLAFOND;
    for (let i = 0; i < NB_ATELIERS; i++) { const n = p.maxAtelier(i); if (!p.acheterAtelier(i, n)) sorties['refus' + i] = n; if (p.acheterAtelier(i, p.maxAtelier(i) + 1)) sorties['cadeau' + i] = 1; p.gagner(Grand.PLAFOND); }
    sorties.ateliers = p.e.nb[0]; sorties.debit = p.base === Grand.PLAFOND;
    for (let k = 0; k < 500; k++) { p.cliquer(); p.avancer(0.016); }
    for (let c = 0; c < CERFS.length; c++) p.attraper(c); for (let c = 0; c < ELANS.length; c++) { p.e.elans[c] = 1; p.elancer(c, c); }
    p.absence(1e9); p.verifierSucces();
    sorties.nuit = p.derniereNuit || p.tenirNuit();
    const q = new Partie(importer(exporter(p.e)));
    sorties.relu = q.e.r.compare(p.e.r) || q.e.total.compare(p.e.total) || q.e.prod.some((x, i) => x.compare(p.e.prod[i])) || q.base.compare(p.base);
    sorties.textes = [p.e.r, p.e.total, p.rps, p.parClic, p.prixAtelier(0), p.prixAtelier(29, 1e6), p.e.meilleurClic].map(fmt).join(' ; ');
    sorties.etoiles = p.etoilesEnAttente; p.relever(); sorties.apres = p.e.r.m === 0 && p.e.total === Grand.PLAFOND && p.base.m === 0;
    p.cliquer(); sorties.clic = fmt(p.e.r); sorties.plein = plein; sorties.fautes = Grand.fautes;
    return sorties;
  })()`);
  assert.deepEqual(Object.keys(r).filter(k => /refus|cadeau/.test(k)), []);
  assert.ok(r.plafonne && r.debit && r.nuit && r.apres); assert.ok(!r.relu, 'relecture identique');
  assert.ok(r.ateliers > 5e9, 'cinq milliards de dhabas : ' + r.ateliers);
  assert.ok(!/∞|NaN|undefined|Infinity/.test(r.textes), r.textes);
  assert.ok(Number.isInteger(r.etoiles) && r.etoiles > 9e16, 'étoiles entières : ' + r.etoiles);
  assert.ok(r.plein >= 1); assert.equal(r.fautes, 0);
});

test('deux cent mille gestes au hasard, à toutes les hauteurs de bourse : jamais un nombre cassé', () => {
  const r = run(`(() => {
    const h = hasard(99), pannes = []; let gestes = 0;
    const sain = g => g instanceof Grand && g.m >= 0 && g.m < Infinity && g.e >= 0 && !g.depasse(Grand.PLAFOND);
    for (let partie = 0; partie < 100; partie++) {
      const p = new Partie(nouvelEtat(0)), e = p.e; e.record.fill(1);
      if (partie % 2) { e.objets.fill(1); e.nuits = Math.floor(h() * 880); p.recalculer(); }
      p.gagner(Grand.dix(h() ** 3 * Grand.PLAFOND.log));
      let total = e.total;
      for (let k = 0; k < 2000; k++, gestes++) {
        const g = h(), i = Math.floor(h() * NB_ATELIERS), avant = e.r;
        if (g < .3) p.cliquer(h() < .2); else if (g < .5) p.avancer(h() * 30); else if (g < .65) p.acheterAtelier(i, 1 + Math.floor(h() * 40));
        else if (g < .75) p.acheterAtelier(i, p.maxAtelier(i)); else if (g < .8) p.attraper(Math.floor(h() * CERFS.length)); else if (g < .84) p.elancer(Math.floor(h() * 4), k * 1e6);
        else if (g < .88) p.toutAcheter(); else if (g < .92) p.tenirNuit(); else if (g < .94) p.absence(h() * 1e8); else if (g < .95) p.relever(); else p.gagner(e.r.fois(h() * 3));
        if (!sain(e.r) || !sain(e.total) || !sain(e.depense) || !sain(p.base) || !p.debit.every(sain) || !sain(p.rps.auPlus(Grand.PLAFOND)) || e.nb.some(n => !Number.isSafeInteger(n)) || total.depasse(e.total) || /∞|NaN/.test(fmt(e.r) + fmt(p.rps) + fmt(p.parClic) + fmt(p.prixAtelier(i)))) { pannes.push([partie, k, g, fmt(avant), fmt(e.r)]); break; }
        total = e.total;
      }
      const q = new Partie(importer(exporter(e)));
      if (q.e.r.compare(e.r) || q.e.total.compare(e.total) || Math.abs(q.base.rapport(p.base) - 1) > 1e-9 && p.base.m) pannes.push([partie, 'relecture', fmt(p.base), fmt(q.base)]);
    }
    return { gestes, pannes: pannes.slice(0, 5), fautes: Grand.fautes };
  })()`);
  assert.deepEqual(r.pannes.length, 0, JSON.stringify(r.pannes)); assert.equal(r.gestes, 200000); assert.equal(r.fautes, 0);
});

test('« max » achète exactement le plus grand lot, à toutes les hauteurs', () => {
  const r = run(`(() => {
    const h = hasard(5), faux = []; let essais = 0, plusGrand = 0;
    for (let k = 0; k < 6000; k++) {
      const p = new Partie(nouvelEtat(0)), i = Math.floor(h() * NB_ATELIERS), haut = h() ** 2 * Grand.PLAFOND.log; p.e.record.fill(1);
      p.e.nb[i] = Math.floor(h() * haut / Math.log10(CROISSANCE)); p.e.r = Grand.dix(haut).fois(1 + h()).auPlus(Grand.PLAFOND);
      const n = p.maxAtelier(i); essais++; plusGrand = Math.max(plusGrand, n);
      if (n ? !p.e.r.atteint(p.prixAtelier(i, n)) || p.e.r.atteint(p.prixAtelier(i, n + 1)) || !p.acheterAtelier(i, n) : p.e.r.atteint(p.prixAtelier(i))) faux.push([i, haut, n]);
    }
    return { faux: faux.length, exemple: faux[0], essais, plusGrand, fautes: Grand.fautes };
  })()`);
  assert.equal(r.faux, 0, JSON.stringify(r)); assert.ok(r.plusGrand > 4e9); assert.equal(r.fautes, 0);
});

test('les étoiles restent justes au-delà de 2^53 : aucune fantôme, aucune perdue, les relèves continuent', () => {
  const r = run(`(() => {
    const h = hasard(12), mal = []; let releves = 0;
    for (let k = 0; k < 400; k++) {
      const p = new Partie(nouvelEtat(0)); let l = 9 + h() ** 2 * Grand.PLAFOND.log * .9;
      for (let t = 0; t < 12; t++) {
        p.gagner(Grand.dix(l)); const attendu = Partie.etoilesPour(p.e.total), avant = p.e.etoiles, g = p.relever(); releves += g > 0;
        if (!(g >= 1) || !Number.isInteger(p.e.etoiles) || p.e.etoiles !== attendu || attendu <= avant || p.etoilesEnAttente !== 0 || p.relever() !== 0) mal.push([l, t, g]);
        l += 1 + h() * l / 100; if (l > Grand.PLAFOND.log) break;
      }
      const q = importer(exporter(p.e)); if (q.etoiles !== p.e.etoiles || q.libres !== p.e.libres) mal.push(['relecture', l]);
    }
    return { mal: mal.slice(0, 3), n: mal.length, releves };
  })()`);
  assert.equal(r.n, 0, JSON.stringify(r)); assert.ok(r.releves > 4000);
});

test('une partie pleine à la limite d’avant se recharge telle quelle et repart vers la nouvelle', () => {
  const r = run(`(() => {
    const p = new Partie(nouvelEtat(0)), vieux = Grand.dix(${DEUXIEME}); let plein = 0;
    p.e.objets.fill(1); p.e.record.fill(1); p.e.nb.fill(40); p.e.nuits = 698; p.recalculer(); p.e.r = p.e.total = vieux; p.e.etoiles = Partie.etoilesPour(vieux);
    const q = new Partie(importer(exporter(p.e))), pareil = q.e.r.compare(vieux) === 0 && q.e.total.compare(vieux) === 0 && q.e.nuits === 698;
    q.sur('plein', () => plein++); let k = 0;
    q.gagner(vieux); const bouge = Math.round(q.e.r.rapport(vieux)), tot = plein;
    /* sans un seul clic : on laisse tourner, on tient la nuit dès qu'elle est à portée, puis on rachète des ateliers */
    while (!plein && k < 20000) { q.avancer(20); k++; if (q.tenirNuit()) for (let i = NB_ATELIERS - 1; i >= 0; i--) { const n = q.maxAtelier(i, q.e.r.fois(.5)); if (n) q.acheterAtelier(i, n); } }
    const der = q.e.total === Grand.PLAFOND, w = new Partie(importer(exporter(q.e)));
    return { pareil, bouge, tot, plein, minutes: k / 3, der, relu: w.e.r.compare(q.e.r), nuits: q.e.nuits, fautes: Grand.fautes };
  })()`);
  assert.ok(r.pareil && r.der, JSON.stringify(r)); assert.equal(r.bouge, 2); assert.equal(r.tot, 0); assert.equal(r.relu, 0); assert.ok(r.minutes < 20 * 60, r.minutes + ' min'); assert.equal(r.fautes, 0);
  console.log(`# de l’ancienne limite pleine à la nouvelle : ${(r.minutes / 60).toFixed(1)} h (nuit ${r.nuits})`);
});
