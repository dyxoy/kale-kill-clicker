'use strict';
const { app, BrowserWindow, screen, session } = require('electron');
const path = require('path'), fs = require('fs');

// Une seule fenêtre : deux instances écraseraient la sauvegarde l'une de l'autre.
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.setAppUserModelId('com.arham.clicker');
  let win;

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
      webPreferences: { backgroundThrottling: false, spellcheck: false }, // réduit, le pays travaille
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
