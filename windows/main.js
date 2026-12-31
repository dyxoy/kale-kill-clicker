'use strict';
const { app, BrowserWindow, screen, session, ipcMain, shell, net } = require('electron');
const path = require('path'), fs = require('fs'), os = require('os'), { spawn } = require('child_process');
const { Maj, prendreLaPlace, PAGE } = require('./maj');

const option = nom => app.commandLine.getSwitchValue(nom);
/* Ce programme est peut-être une mise à jour qui vient de se télécharger : elle attend la fin de l'ancien, puis prend sa place. */
const place = option('maj-place'), moi = process.env.PORTABLE_EXECUTABLE_FILE || '', aPoser = !!place && !!moi && path.resolve(place) !== path.resolve(moi) && path.dirname(path.resolve(place)) === path.dirname(path.resolve(moi));
const ancien = +option('maj-pid');
for (let k = 0; ancien > 0 && k < 80; k++) { try { process.kill(ancien, 0); } catch { break; } Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 250); }
const pose = aPoser ? prendreLaPlace(moi, path.resolve(place)) : null;

if (app.commandLine.hasSwitch('maj-muette')) {                   // le jeu est fermé : on se pose sans rien montrer
  app.setPath('userData', path.join(os.tmpdir(), 'arham-clicker-maj'));
  Promise.resolve(pose).finally(() => app.exit(0));
}
// Une seule fenêtre : deux instances écraseraient la sauvegarde l'une de l'autre.
else if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.setAppUserModelId('com.arham.clicker');
  let win, relancer = false;

  // La version est écrite par la chaîne de construction : 3.<numéro de la sortie>.0. Lancé depuis les sources, le numéro est 0 et rien ne se met à jour.
  const essai = /^http:\/\/127\.0\.0\.1:\d+\//.test(option('maj-essai')) ? option('maj-essai') : '';        // les tests servent leurs propres sorties, depuis la machine elle-même
  const maj = new Maj({
    numero: +app.getVersion().split('.')[1] || (essai ? 1 : 0), exe: aPoser ? path.resolve(place) : moi, dossier: app.getPath('userData'),
    fetch: (url, o) => net.fetch(url, o), dire: e => { if (win && !win.isDestroyed()) win.webContents.send('maj', e); },
    ...(essai ? { source: essai + 'releases', prefixe: essai } : {}),
  });
  const rangee = Promise.resolve(pose).then(() => maj.ranger(moi)).catch(() => {});
  ipcMain.handle('maj:etat', async () => { await rangee; return { ...maj.etat, programme: app.getVersion() }; });
  ipcMain.handle('maj:verifier', async () => { await rangee; return maj.verifier(); });
  ipcMain.handle('maj:relancer', () => { if (maj.etat.phase !== 'prete') return false; relancer = true; win.close(); return true; });
  ipcMain.handle('maj:page', () => shell.openExternal(PAGE));
  app.on('will-quit', () => {
    const p = maj.poser(relancer); if (!p) return;
    const env = { ...process.env }; for (const k of Object.keys(env)) if (k.startsWith('PORTABLE_EXECUTABLE')) delete env[k];
    try { spawn(p.fichier, p.arguments, { detached: true, stdio: 'ignore', env }).on('error', () => {}).unref(); } catch { /* la prochaine fermeture réessaiera */ }
  });

  // La fenêtre retrouve sa taille et sa place, si l'écran où elle était est toujours branché.
  const memoire = () => path.join(app.getPath('userData'), 'fenetre.json');
  function lirePlace() {
    try {
      const p = JSON.parse(fs.readFileSync(memoire(), 'utf8')), e = screen.getDisplayMatching(p).workArea;
      const visible = p.x < e.x + e.width - 120 && p.x + p.width > e.x + 120 && p.y >= e.y - 10 && p.y < e.y + e.height - 80;
      if (visible) return { ...p, width: Math.min(p.width, e.width), height: Math.min(p.height, e.height) };
    } catch { /* premier lancement, ou fichier illisible */ }
    const { width, height } = screen.getPrimaryDisplay().workAreaSize;
    return { width: Math.min(1440, Math.round(width * 0.94)), height: Math.min(900, Math.round(height * 0.94)) };
  }
  function noterPlace() {
    try { fs.writeFileSync(memoire(), JSON.stringify({ ...win.getNormalBounds(), max: win.isMaximized(), plein: win.isFullScreen() })); } catch { /* tant pis */ }
  }

  app.on('second-instance', () => { if (!win) return; if (win.isMinimized()) win.restore(); win.focus(); });
  app.whenReady().then(() => {
    session.defaultSession.setSpellCheckerLanguages([]);     // sinon Electron va chercher un dictionnaire chez Google
    const { max, plein, ...place } = lirePlace();
    win = new BrowserWindow({
      ...place, minWidth: 420, minHeight: 560, show: false,
      title: 'Arham Clicker', backgroundColor: '#012a14', icon: path.join(__dirname, 'icon.png'),
      webPreferences: { backgroundThrottling: false, spellcheck: false, preload: path.join(__dirname, 'preload.js') }, // réduit, le pays travaille
    });
    win.removeMenu();
    win.once('ready-to-show', () => { if (max) win.maximize(); win.show(); if (plein) win.setFullScreen(true); });
    win.webContents.on('before-input-event', (e, t) => {
      if (t.type === 'keyDown' && t.key === 'F11') { e.preventDefault(); win.setFullScreen(!win.isFullScreen()); }
    });
    // Le jeu n'ouvre rien d'autre que lui-même : un fichier glissé dans la fenêtre ne doit pas le remplacer.
    win.webContents.on('will-navigate', e => e.preventDefault());
    win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
    // Le jeu continue quand la fenêtre est réduite, mais pas une cinématique.
    // En plein écran, Windows rend la fenêtre par « enter-full-screen » et non par « restore ».
    for (const [quand, oui] of [['minimize', true], ['restore', false], ['enter-full-screen', false], ['show', false], ['focus', false]]) win.on(quand, () => win.webContents.executeJavaScript(`ranger(${oui})`).catch(() => {}));
    win.on('close', noterPlace);
    win.on('closed', () => { win = null; });
    win.loadFile(path.join(__dirname, 'app', 'index.html'));
  });
  app.on('window-all-closed', () => { session.defaultSession.flushStorageData(); app.quit(); });
}
