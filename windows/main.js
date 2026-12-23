const { app, BrowserWindow } = require('electron');
const path = require('path');

// Une seule fenêtre : deux instances écraseraient la sauvegarde l'une de l'autre.
if (!app.requestSingleInstanceLock()) app.quit();
else {
  let win;
  app.on('second-instance', () => { if (win.isMinimized()) win.restore(); win.focus(); });
  app.whenReady().then(() => {
    win = new BrowserWindow({
      width: 1200, height: 820, minWidth: 420, minHeight: 500,
      backgroundColor: '#0b1a10', autoHideMenuBar: true,
      icon: path.join(__dirname, 'icon.png'),
    });
    win.removeMenu();
    win.loadFile(path.join(__dirname, 'www', 'index.html'));
  });
  app.on('window-all-closed', () => app.quit());
}
