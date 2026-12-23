'use strict';
/* Essaie le vrai programme : lance Electron (ou l'exe donné en argument), joue un peu, ferme, relance,
   et vérifie que la partie est toujours là. Les captures vont dans captures/.
     npm install --no-save playwright-core
     node tests/fenetre.js                                  → la version des sources
     node tests/fenetre.js "dist/win-unpacked/Arham Clicker.exe"  → le programme construit */
const fs = require('fs'), os = require('os'), path = require('path'), assert = require('assert');
let _electron; try { ({ _electron } = require('playwright-core')); } catch { ({ _electron } = require('playwright')); }

const RACINE = path.join(__dirname, '..'), exe = process.argv[2] && path.resolve(process.argv[2]);
const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'arham-')), captures = path.join(RACINE, 'captures');
fs.mkdirSync(captures, { recursive: true });

async function lancer() {
  const args = [...(exe ? [] : [RACINE]), '--user-data-dir=' + dossier, ...(process.platform === 'linux' ? ['--no-sandbox'] : [])];
  const app = await _electron.launch({ args, executablePath: exe || require('electron'), timeout: 60000 });
  const page = await app.firstWindow(), erreurs = [];
  page.on('pageerror', e => erreurs.push(e.message)); page.on('console', m => { if (m.type() === 'error') erreurs.push(m.text()); });
  await page.waitForFunction(() => typeof jeu !== 'undefined' && jeu && document.querySelector('#vue').children.length > 0);
  await page.waitForTimeout(900);
  return { app, page, erreurs };
}
const photo = (page, nom) => page.screenshot({ path: path.join(captures, nom + '.png') });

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
  await photo(page, '1-accueil');

  await page.click('#debuter'); await page.waitForTimeout(300);
  for (let i = 0; i < 40; i++) await page.click('#drapeau', { delay: 5 });
  await page.click('.atelier .payer'); await page.waitForTimeout(1500);
  const debut = await page.evaluate(() => ({ clics: jeu.e.clics, dhabas: jeu.e.nb[0], debit: jeu.base, succes: jeu.nbSucces }));
  dit('après 40 levers', JSON.stringify(debut));
  assert(debut.clics === 40 && debut.dhabas >= 1 && debut.debit > 0 && debut.succes > 0, 'le jeu ne réagit pas');
  await photo(page, '2-premier-dhaba');

  // une partie avancée, chargée comme le ferait le bouton « Charger ce code »
  await page.evaluate(() => { const e = nouvelEtat(); for (let i = 0; i < 18; i++) { e.nb[i] = e.record[i] = 60 - i * 3; } e.r = e.total = 1e13; for (let k = 0; k < 420; k++) e.objets[ORDRE_PRIX[k]] = 1; muet = true; remplacerPartie(e); jeu.verifierSucces(); muet = false; });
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
  assert(apres.objets === avant.objets && apres.dhabas === avant.dhabas && apres.succes >= avant.succes, 'la partie est perdue');
  await photo(page, '5-relance');
  assert.deepStrictEqual(erreurs, []);
  await app.close();
  fs.rmSync(dossier, { recursive: true, force: true });
  assert(plein && rendu, 'F11 ne bascule pas le plein écran');
  console.log('Tout est bon.');
})().catch(e => { console.error('ÉCHEC', e); process.exit(1); });
