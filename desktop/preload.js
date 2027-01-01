/* Pont minimal et sûr entre la page et l'application Windows.
   La page n'a accès qu'à ces quelques fonctions (pas de Node, pas de fichiers). */
'use strict';
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('desktop', {
  isDesktop: true,
  // couleur des boutons de la fenêtre : claire ou sombre, rien d'autre
  setTitleBar: (theme) => ipcRenderer.send('window:theme', theme === 'light' ? 'light' : 'dark'),
  // connexion facultative : ouvrir la page d'autorisation dans le navigateur du système, recevoir le code
  auth: {
    open: (url) => ipcRenderer.invoke('auth:open', String(url)),
    onCallback: (callback) => {
      const handler = (_event, r) => callback({ code: r && typeof r.code === 'string' ? r.code : null, error: !!(r && r.error) });
      ipcRenderer.on('auth:callback', handler);
      return () => ipcRenderer.removeListener('auth:callback', handler);
    }
  },
  info: () => ipcRenderer.invoke('app:info'),
  checkForUpdates: () => ipcRenderer.invoke('updater:check'),
  updateStatus: () => ipcRenderer.invoke('updater:status'),
  installUpdate: () => ipcRenderer.invoke('updater:install'),
  onUpdateStatus: (callback) => {
    const handler = (_event, status) => callback(status);
    ipcRenderer.on('updater:status', handler);
    return () => ipcRenderer.removeListener('updater:status', handler);
  }
});
