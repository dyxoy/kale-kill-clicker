'use strict';
/* Essaie le vrai programme : lance Electron (ou l'exe donné en argument), joue un peu, ferme, relance,
   et vérifie que la partie est toujours là. Les captures vont dans captures/.
     npm install --no-save playwright-core
     node tests/fenetre.js                                  → la version des sources
     node tests/fenetre.js "dist/win-unpacked/Arham Clicker.exe"  → le programme construit */
const fs = require('fs'), assert = require('assert'), { lancer, photo, dossier } = require('./programme');

(async () => {
  let { app, page, erreurs } = await lancer();
  const dit = (k, v) => console.log(k.padEnd(26), v);
  dit('titre', await page.title());
  dit('version', await app.evaluate(({ app }) => `${app.getName()} ${app.getVersion()}, Electron ${process.versions.electron}, ${process.platform} ${process.getSystemVersion()}`));
  const dictionnaires = await app.evaluate(({ session }) => session.defaultSession.getSpellCheckerLanguages());
  dit('dictionnaires demandés', dictionnaires.length); assert.strictEqual(dictionnaires.length, 0, 'le programme irait chercher un dictionnaire sur Internet');
  dit('fenêtre', JSON.stringify(await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].getBounds())));
  dit('drapeau', await page.evaluate(() => (col.drapeau.gl ? 'WebGL : ' + col.drapeau.gl.getParameter(col.drapeau.gl.VERSION) : 'sans WebGL')));
  dit('polices', await page.evaluate(() => [...document.fonts].filter(f => f.status === 'loaded').map(f => f.family).filter((f, i, t) => t.indexOf(f) === i).join(', ')));

  // le premier lancement : l'avertissement, le film d'ouverture, le noir, puis le jeu
  assert(await page.evaluate(() => Cinema.ouvert && $('#cinema .avis').checkVisibility() && /purement fortuite/.test($('#cinema .avis').textContent)), 'pas d’avertissement au premier lancement'); await photo(page, '0-avertissement');
  await page.mouse.click(400, 300); await page.waitForFunction(() => !!Cinema.film, null, { timeout: 90000 }); dit('son de l’ouverture', await page.evaluate(() => Son.ctx?.state));
  await page.evaluate(() => { Object.defineProperty(window, 'devicePixelRatio', { value: .5, configurable: true }); const f = Cinema.film; while (!f.finie) f.avancer(1 / 30, false); });
  await page.waitForFunction(() => !Cinema.ouvert, null, { timeout: 60000 }); assert.strictEqual(await page.evaluate(() => jeu.e.marques.scene0), 1, 'l’ouverture n’est pas comptée'); await page.waitForTimeout(900);
  await photo(page, '1-accueil');

  for (let i = 0; i < 40; i++) await page.click('#drapeau', { delay: 5 });
  await page.click('.atelier .payer'); await page.waitForTimeout(1500);
  const debut = await page.evaluate(() => ({ clics: jeu.e.clics, dhabas: jeu.e.nb[0], debit: jeu.base.nombre, succes: jeu.nbSucces }));
  dit('après 40 levers', JSON.stringify(debut));
  assert(debut.clics === 40 && debut.dhabas >= 1 && debut.debit > 0 && debut.succes > 0, 'le jeu ne réagit pas');
  await photo(page, '2-premier-dhaba');

  // une partie avancée, chargée comme le ferait le bouton « Charger ce code »
  await page.evaluate(() => { const e = nouvelEtat(); for (let i = 0; i < 18; i++) { e.nb[i] = e.record[i] = 60 - i * 3; } e.r = e.total = Grand.de(1e13); for (let k = 0; k < 420; k++) e.objets[ORDRE_PRIX[k]] = 1; muet = true; Cinema.plusTard = true; remplacerPartie(e); Cinema.plusTard = true; jeu.verifierSucces(); muet = false; });       // les scènes gagnées attendront : c'est tests/cinema.js qui les joue
  for (const v of ['watan', 'bazar', 'musee', 'succes', 'recit', 'releve', 'plus']) {
    await page.evaluate(x => aller(x), v); await page.waitForTimeout(500);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), v + ' déborde');
    await photo(page, '3-' + v);
  }
  const f11 = () => app.evaluate(({ BrowserWindow }) => { for (const type of ['keyDown', 'keyUp']) BrowserWindow.getAllWindows()[0].webContents.sendInputEvent({ type, keyCode: 'F11' }); });
  await f11(); await page.waitForTimeout(1200);
  const plein = await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].isFullScreen());
  dit('F11, plein écran', plein); await page.evaluate(() => aller('watan')); await page.waitForTimeout(400); await photo(page, '4-plein-ecran');
  await f11(); await page.waitForTimeout(800);
  const rendu = !await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].isFullScreen());
  const avant = await page.evaluate(() => ({ objets: jeu.nbObjets, succes: jeu.nbSucces, dhabas: jeu.e.nb[0] }));
  assert.deepStrictEqual(erreurs, []);
  await app.close();

  ({ app, page, erreurs } = await lancer());
  const apres = await page.evaluate(() => ({ objets: jeu.nbObjets, succes: jeu.nbSucces, dhabas: jeu.e.nb[0] }));
  dit('avant la fermeture', JSON.stringify(avant)); dit('après la relance', JSON.stringify(apres));
  assert(!await page.evaluate(() => Cinema.ouvert && Cinema.i < 0), 'l’ouverture se rejoue à chaque lancement');
  assert(apres.objets === avant.objets && apres.dhabas === avant.dhabas && apres.succes >= avant.succes, 'la partie est perdue');
  await photo(page, '5-relance');
  assert.deepStrictEqual(erreurs, []);
  await app.close();
  fs.rmSync(dossier, { recursive: true, force: true });
  assert(plein && rendu, 'F11 ne bascule pas le plein écran');
  console.log('Tout est bon.');
})().catch(e => { console.error('ÉCHEC', e); process.exit(1); });
