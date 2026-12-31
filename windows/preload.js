'use strict';
/* Le seul lien entre la page du jeu et le programme Windows : la mise à jour. */
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('programme', {
  maj: () => ipcRenderer.invoke('maj:etat'),
  verifier: () => ipcRenderer.invoke('maj:verifier'),
  relancer: () => ipcRenderer.invoke('maj:relancer'),
  page: () => ipcRenderer.invoke('maj:page'),
  suivre: f => ipcRenderer.on('maj', (_, etat) => f(etat))
});
