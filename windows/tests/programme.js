'use strict';
/* Ouvre le vrai programme pour les essais : la version des sources, ou l'exe donné en argument, avec un dossier de sauvegarde neuf. */
const fs = require('fs'), os = require('os'), path = require('path');
let _electron; try { ({ _electron } = require('playwright-core')); } catch { ({ _electron } = require('playwright')); }

const RACINE = path.join(__dirname, '..'), exe = process.argv[2] && path.resolve(process.argv[2]);
const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'arham-')), captures = path.join(RACINE, 'captures');
fs.mkdirSync(captures, { recursive: true });

async function lancer() {
  const args = [...(exe ? [] : [RACINE]), '--user-data-dir=' + dossier, ...(process.platform === 'linux' ? ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] : [])];   // sous Linux, pas de carte graphique : tout est calculé
  const app = await _electron.launch({ args, executablePath: exe || require('electron'), timeout: 60000 });
  const page = await app.firstWindow(), erreurs = [];
  page.on('pageerror', e => erreurs.push(e.message)); page.on('console', m => { if (m.type() === 'error') erreurs.push(m.text()); });
  await page.waitForFunction(() => typeof jeu !== 'undefined' && jeu && document.querySelector('#vue').children.length > 0);
  await page.waitForTimeout(900);
  return { app, page, erreurs };
}
const photo = (page, nom) => page.screenshot({ path: path.join(captures, nom + '.png'), timeout: 180000 });            // sans carte graphique, une image de film peut se faire attendre
module.exports = { lancer, photo, dossier };
