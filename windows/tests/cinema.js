'use strict';
/* Les trente scènes dans le vrai programme : la première due part toute seule, « Scène suivante » mène aux autres, chacune va jusqu'au bout.
   Le temps du film est accéléré et presque rien n'est dessiné, sauf trois instants gardés dans captures/.
     npm install --no-save playwright-core
     node tests/cinema.js [programme construit] [premier film] [dernier film] */
const fs = require('fs'), assert = require('assert'), { lancer, photo, dossier } = require('./programme');
const PHOTOS = { 1: 36.1, 18: 79.38, 30: 18.88 }, A = +process.argv[3] || 1;

(async () => {
  const { app, page, erreurs } = await lancer(), ennuis = [], T0 = Date.now(); let total = 0;
  await page.evaluate(A => {                                                      // un musée assez grand pour que toutes les scènes soient dues : la première part d'elle-même
    muet = true; Cinema.renoncer(); const e = nouvelEtat(); for (let k = 0; k < SEUILS_SOIREES[NB_FILMS - 1]; k++) e.objets[ORDRE_PRIX[k]] = 1; for (let k = 0; k < A; k++) e.marques['scene' + k] = 1; e.options.son = true; remplacerPartie(e); Cinema.plusTard = false; muet = false; dernierGeste = performance.now();
  }, A);
  const n = await page.evaluate(() => (Cinema.peut ? NB_FILMS : 0)), Z = Math.min(n, +process.argv[4] || n); assert(n > 0, 'cet ordinateur ne sait pas projeter');
  const jusque = t => page.evaluate(t => {                                    // cadence irrégulière, comme sur une machine occupée ; un geste sur deux est fait à temps
    const f = Cinema.film; let x = 11 + Cinema.i, k = 0, g = 0; const h = () => (x = (x * 16807) % 2147483647) / 2147483647, faux = [];
    while (!f.finie && f.t < t && k++ < 40000) { if (f.attente && !f.attente.manque && f.attente.t > f.attente.delai * .5) { if (g++ % 2) f.attente.manque = true; else f.toucher(); } f.avancer(1 / 120 + h() * .025, false); if (!isFinite(f.camera.position.x + f.camera.quaternion.w + f.camera.fov)) faux.push('caméra perdue à ' + f.t.toFixed(1) + ' s'); }
    return [...(f.casses || []), ...faux.slice(0, 1), ...[...Mix.absents].map(s => 'son absent : ' + s), ...(k >= 40000 ? ['le film ne finit pas'] : [])];
  }, t);
  const ferme = async (quoi, dites) => { for (let k = 0; await page.evaluate(() => !!Cinema.film); k++) {          // la dernière image est dessinée pour de vrai : sans carte graphique, elle peut prendre une minute
    if (k > 360) throw new Error(quoi + ' ne se ferme pas : ' + JSON.stringify(await page.evaluate(() => { const f = Cinema.film; return f && { finie: f.finie, t: f.t, tr: f.tr, parleFin: f.parleFin, arret: Cinema.arret, cache: document.hidden }; })) + ' ' + erreurs.slice(dites).join(' ; ')); if (erreurs.length > dites) k += 30; await page.waitForTimeout(500); } };
  for (let ch = A; ch <= Z; ch++) { const dites = erreurs.length;
    await page.evaluate(r => Object.defineProperty(window, 'devicePixelRatio', { value: r, configurable: true }), PHOTOS[ch] ? 1 : .35);   // les machines d'essai n'ont pas de carte graphique
    const t0 = Date.now(); if (ch > A) await page.click('#cinema .suite'); else { await page.waitForFunction(() => Cinema.ouvert, null, { timeout: 8000 }); await page.waitForTimeout(300); if (await page.evaluate(() => $('#cinema').classList.contains('verrou'))) await page.mouse.click(400, 300); }
    await page.waitForFunction(ch => !!Cinema.film && Cinema.i === ch - 1, ch, { timeout: 90000 }); const pret = Date.now() - t0;
    if (PHOTOS[ch]) { await jusque(PHOTOS[ch] - .02); await page.evaluate(() => { Cinema.pause(true); Cinema.film.avancer(1 / 60); }); await page.waitForTimeout(400); await photo(page, '7-film-' + ch); await page.evaluate(() => Cinema.pause(false)); }
    const mal = await jusque(1e9), t1 = Date.now(); await ferme('le film ' + ch, dites); const clos = Date.now() - t1; assert.strictEqual(await page.evaluate(() => $('#cinema').className), ch < n ? 'entracte' : '', 'après le film ' + ch);
    const f = await page.evaluate(ch => ({ vu: jeu.e.marques['scene' + ch] === 1 && !!jeu.e.lus[ch - 1], duree: FILMS[ch] }), ch); total += f.duree;
    const mo = await app.evaluate(({ app }) => Object.fromEntries(app.getAppMetrics().map(p => [p.type, Math.round(p.memory.workingSetSize / 1024)])));
    if (!f.vu) mal.push('film non compté'); mal.push(...erreurs.slice(dites)); if (mal.length) ennuis.push(`film ${ch} : ${mal.join(' ; ')}`);
    console.log(`film ${String(ch).padStart(2)}  ${String(f.duree).padStart(4)} s  ouvert en ${(pret / 1000).toFixed(1)} s, fermé en ${(clos / 1000).toFixed(1)} s  mémoire ${mo.Tab} Mo, carte graphique ${mo.GPU} Mo  ${mal.join(' ; ') || 'bon'}`);
  }
  if (Z < n) { assert.deepStrictEqual(ennuis, []); await app.close(); fs.rmSync(dossier, { recursive: true, force: true }); console.log(`Films ${A} à ${Z} : tout est bon.`); return; }
  await page.waitForTimeout(700); await photo(page, '8-apres-les-films');
  /* ouverts, puis fermés en plein chargement : rien ne traîne, et le film suivant se joue jusqu'au bout */
  for (const [ch, ms] of [[24, 500], [7, 120], [19, 900], [12, 40], [29, 1500], [3, 250], [24, 700]]) { await page.evaluate(ch => { Cinema.jouer(ch - 1, { revoir: true }); Cinema._appui?.(); }, ch); await page.waitForTimeout(ms); assert.strictEqual(await page.evaluate(() => { Cinema.fermer(); return Cinema.ouvert || $('#cinema').open; }), false, 'le film ' + ch + ' ne se ferme pas'); }
  await page.evaluate(() => { Cinema.jouer(1, { revoir: true }); Cinema._appui?.(); }); await page.waitForFunction(() => !!Cinema.film, null, { timeout: 90000 }); const reste = await jusque(1e9); if (reste.length) ennuis.push('après les fermetures : ' + reste.join(' ; ')); await page.waitForFunction(() => !Cinema.ouvert, null, { timeout: 60000 }); console.log('ouvertures et fermetures en plein chargement : ' + (reste.length ? reste.join(' ; ') : 'bon'));
  assert.deepStrictEqual(erreurs, []); assert.deepStrictEqual(ennuis, []);
  await app.close(); fs.rmSync(dossier, { recursive: true, force: true });
  console.log(`${n} films, ${Math.floor(total / 60)} min ${total % 60} s de cinéma, vus en ${Math.round((Date.now() - T0) / 1000)} s. Tout est bon.`);
})().catch(e => { console.error('ÉCHEC', e); process.exit(1); });
