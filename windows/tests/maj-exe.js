'use strict';
/* La mise à jour de bout en bout, avec le vrai exe portable : un faux GitHub local annonce une version 99 (le même programme, plus quelques octets).
   Le jeu doit la télécharger, se laisser remplacer à la fermeture, se rouvrir avec la partie intacte, puis se relancer par son bouton.
     npm install --no-save playwright-core
     node tests/maj-exe.js dist/ARHAM-CLICKER.exe        (sans argument, sous Linux : les sources, derrière un petit script qui joue le rôle de l'exe) */
const fs = require('fs'), os = require('os'), path = require('path'), http = require('http'), assert = require('assert'), { spawn, execFileSync } = require('child_process'), { empreinte } = require('../maj');
let chromium; try { ({ chromium } = require('playwright-core')); } catch { ({ chromium } = require('playwright')); }
process.env.LC_ALL ||= 'C.UTF-8';                                  // sans langue réglée, Linux ne sait pas ouvrir un dossier accentué
const WIN = process.platform === 'win32', RACINE = path.join(__dirname, '..'), dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'mon jeu été ')), exe = path.join(dossier, 'ARHAM-CLICKER.exe'), servi = path.join(dossier, 'servi.bin');
const attendre = ms => new Promise(r => setTimeout(r, ms)), dit = (k, v) => console.log(k.padEnd(30), v);
async function jusque(quoi, f, s) { for (const fin = Date.now() + s * 1000; Date.now() < fin; await attendre(400)) { const v = await f(); if (v) return v; } throw new Error('trop long : ' + quoi); }
const enCours = () => { try { return WIN ? /Arham Clicker\.exe/i.test(execFileSync('tasklist', ['/FI', 'IMAGENAME eq Arham Clicker.exe'], { encoding: 'utf8' })) : !!execFileSync('pgrep', ['-f', 'maj-jeu-essai'], { encoding: 'utf8' }).trim(); } catch { return false; } };

(async () => {
  if (process.argv[2]) fs.copyFileSync(path.resolve(process.argv[2]), exe);
  else fs.writeFileSync(exe, `#!/bin/sh\nexport PORTABLE_EXECUTABLE_FILE="$0"\nexec "${require('electron')}" --no-sandbox --disable-gpu --user-data-dir="${dossier}/donnees" --maj-jeu-essai "${RACINE}" "$@"\n`, { mode: 0o755 });
  fs.copyFileSync(exe, servi); fs.appendFileSync(servi, '\n#nouvelle version\n');
  const neuf = await empreinte(servi), taille = fs.statSync(servi).size;
  const s = http.createServer((q, r) => { if (q.url === '/releases') return r.end(JSON.stringify([{ tag_name: 'windows-99', draft: false, prerelease: false, assets: [{ name: 'ARHAM-CLICKER.exe', state: 'uploaded', size: taille, digest: 'sha256:' + neuf, browser_download_url: base + 'jeu.exe' }] }]));
    if (!dit.une) { dit.une = true; r.writeHead(200, { 'Content-Length': taille }); r.write(fs.readFileSync(servi).subarray(0, taille >> 1)); return setTimeout(() => r.destroy(), 1500); }       // coupure au milieu
    const de = +(/bytes=(\d+)-/.exec(q.headers.range || '')?.[1] || 0); dit('reprise à l’octet', de); assert(de > 0, 'le téléchargement repart de zéro'); r.writeHead(206, { 'Content-Length': taille - de }); fs.createReadStream(servi, { start: de }).pipe(r); });
  await new Promise(oui => s.listen(0, '127.0.0.1', oui)); const base = `http://127.0.0.1:${s.address().port}/`;
  const ouvrir = async port => {
    spawn(exe, [`--maj-essai=${base}`, `--remote-debugging-port=${port}`, ...(WIN ? [`--user-data-dir=${path.join(dossier, 'données')}`] : [])], { detached: true, stdio: 'ignore' }).unref();
    const nav = await jusque('ouverture', () => chromium.connectOverCDP(`http://127.0.0.1:${port}`).catch(() => null), 120), page = await jusque('page', () => nav.contexts()[0]?.pages()[0], 30);
    await page.waitForFunction(() => typeof MiseAJour !== 'undefined' && typeof jeu !== 'undefined' && jeu && MiseAJour.programme); return { nav, page };
  };
  const prete = page => page.waitForFunction(() => MiseAJour.etat.phase === 'prete', null, { timeout: 120000 });
  try {
    let { page } = await ouvrir(9377);
    dit('version', await page.evaluate(() => MiseAJour.programme)); await page.evaluate(() => { Cinema.renoncer(); jeu.e.marques.scene0 = 1; Cinema.plusTard = true; });
    await prete(page); dit('téléchargée', await page.evaluate(() => MiseAJour.etat.version)); assert(await empreinte(exe) !== neuf, 'remplacée pendant la partie');
    await page.evaluate(() => { jeu.e.clics = 1947; sauvegarder(true); aller('plus'); $('#maj-dit').scrollIntoView({ block: 'center' }); }); await attendre(700);
    fs.mkdirSync(path.join(RACINE, 'captures'), { recursive: true }); await page.screenshot({ path: path.join(RACINE, 'captures', '8-mise-a-jour.png') });
    if (!WIN) fs.chmodSync(exe.replace('.exe', '.nouveau.exe'), 0o755);
    const t = Date.now(); await page.evaluate(() => { close(); }).catch(() => {});
    await jusque('remplacement', async () => await empreinte(exe).catch(() => '') === neuf, 120); dit('remplacée après la fermeture', ((Date.now() - t) / 1000).toFixed(1) + ' s'); await jusque('fin', () => !enCours(), 60); await attendre(3000);
    assert(!fs.existsSync(exe + '.tmp'), 'une copie traîne');

    ({ page } = await ouvrir(9378)); assert.strictEqual(await page.evaluate(() => jeu.e.clics), 1947, 'la partie est perdue'); dit('rouverte, partie intacte', true);
    await prete(page); const avant = fs.statSync(exe).mtimeMs; fs.writeFileSync(path.join(dossier, 'temoin'), ''); if (!WIN) fs.chmodSync(exe, 0o755);
    await page.evaluate(() => { aller('plus'); $('#maj-faire').click(); }).catch(() => {});
    await jusque('fermeture', () => page.isClosed(), 30); await jusque('le jeu se rouvre', enCours, 90);
    await jusque('remplacement par le bouton', async () => fs.statSync(exe).ctimeMs > fs.statSync(path.join(dossier, 'temoin')).ctimeMs && await empreinte(exe).catch(() => '') === neuf, 120); dit('relancée par le bouton', avant > 0); await attendre(4000); assert(enCours(), 'le jeu relancé s’est refermé');
    console.log('Mise à jour : tout est bon.');
  } finally {
    try { if (WIN) execFileSync('taskkill', ['/F', '/T', '/IM', 'Arham Clicker.exe'], { stdio: 'ignore' }); else execFileSync('pkill', ['-f', 'maj-jeu-essai']); } catch { /* déjà fermé */ }
    s.closeAllConnections(); s.close(); await attendre(3000); try { fs.rmSync(dossier, { recursive: true, force: true }); } catch { /* encore verrouillé */ }
  }
})().then(() => process.exit(0), e => { console.error('ÉCHEC', e); process.exit(1); });
