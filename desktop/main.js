/* =====================================================================
   Révision E4 — application Windows (Electron)
   - charge l'appli web locale via le protocole sécurisé app://revision/
     (aucun accès Internet nécessaire pour l'utiliser)
   - fenêtre sans menu, taille mémorisée, écran de démarrage
   - mises à jour automatiques via GitHub Releases (electron-updater)
   ===================================================================== */
'use strict';
const { app, BrowserWindow, protocol, ipcMain, shell, Menu, session } = require('electron');
const path = require('path');
const fs = require('fs');
const { autoUpdater } = require('electron-updater');

const ROOT = path.join(__dirname, '..');          // dossier de l'appli web (index.html, data/…)
const HOST = 'revision';
const START_URL = 'app://' + HOST + '/index.html';
const TITLE = 'Révision E4';

// Le protocole app:// est déclaré « sécurisé » et « standard » : localStorage, fetch et
// l'origine (app://revision) restent identiques d'une version à l'autre → la progression
// est conservée après chaque mise à jour.
protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true } }
]);

// Une seule instance de l'application à la fois
if (!app.requestSingleInstanceLock()) {
  app.quit();
}

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json',
  '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.woff2': 'font/woff2',
  '.mjs': 'text/javascript; charset=utf-8', '.wasm': 'application/wasm', '.tar': 'application/x-tar', '.zip': 'application/zip'
};
// Fichiers que la page a le droit de charger (rien d'autre du disque n'est accessible)
const ALLOWED = /^\/(index\.html|app\.css|app\.js|version\.js|math\.js|manifest\.webmanifest|changelog\.json|sw\.js|data\/[\w.-]+\.js|icons\/[\w.-]+\.(png|svg)|fonts\/[\w.-]+\.woff2|lab\/(?:[\w-]+\/)?[\w.-]+\.(js|css)|vendor\/[\w-]+\/[\w.-]+\.(js|mjs|wasm|tar|zip|json)|vendor\/katex\/(?:fonts\/)?[\w.-]+\.(css|woff2))$/;

function serveApp(request) {
  const url = new URL(request.url);
  let p = decodeURIComponent(url.pathname);
  if (p === '/' || p === '') p = '/index.html';
  if (url.host !== HOST || !ALLOWED.test(p) || p.includes('..')) {
    return new Response('Introuvable', { status: 404 });
  }
  const file = path.join(ROOT, p);
  try {
    const data = fs.readFileSync(file);            // fonctionne aussi dans l'archive app.asar
    const headers = {
      'Content-Type': MIME[path.extname(file)] || 'application/octet-stream',
      'Cache-Control': 'no-cache',
      // isolation « cross-origin » : saisie interactive (input(), cin) dans le Labo via SharedArrayBuffer
      'Cross-Origin-Opener-Policy': 'same-origin',
      'Cross-Origin-Embedder-Policy': 'require-corp',
      'Cross-Origin-Resource-Policy': 'same-origin'
    };
    // CSP : 'wasm-unsafe-eval' autorise seulement la compilation WebAssembly (Python, SQLite, Clang
    // du Labo), pas eval() en JavaScript. Workers et modules restent limités aux fichiers de l'appli.
    const CSP = "default-src 'self'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'; worker-src 'self'; " +
      "style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'; object-src 'none'; " +
      "base-uri 'none'; frame-ancestors 'none'";
    if (p === '/index.html' || /.(js|mjs)$/.test(p)) headers['Content-Security-Policy'] = CSP;
    return new Response(data, { status: 200, headers });
  } catch (e) {
    return new Response('Introuvable', { status: 404 });
  }
}

/* ---------- taille de fenêtre mémorisée ---------- */
const STATE_FILE = () => path.join(app.getPath('userData'), 'fenetre.json');
function loadWindowState() {
  try { return JSON.parse(fs.readFileSync(STATE_FILE(), 'utf8')); } catch (e) { return null; }
}
function saveWindowState(win) {
  try {
    const b = win.getNormalBounds();
    fs.writeFileSync(STATE_FILE(), JSON.stringify({ ...b, maximized: win.isMaximized() }));
  } catch (e) { /* sans importance */ }
}

let mainWin = null;
let splash = null;

function createSplash() {
  splash = new BrowserWindow({
    width: 420, height: 300, frame: false, resizable: false, movable: true, show: true,
    center: true, skipTaskbar: true, backgroundColor: '#1d2125', title: TITLE,
    icon: path.join(ROOT, 'icons', 'icon-192.png'),
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true }
  });
  splash.loadFile(path.join(__dirname, 'splash.html'), { query: { v: app.getVersion() } });
}

function createMainWindow() {
  const st = loadWindowState() || { width: 1280, height: 860 };
  mainWin = new BrowserWindow({
    x: st.x, y: st.y, width: st.width || 1280, height: st.height || 860,
    minWidth: 380, minHeight: 560,
    show: false, title: TITLE, backgroundColor: '#1d2125',
    autoHideMenuBar: true,
    icon: path.join(ROOT, 'icons', 'icon-192.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,      // la page ne voit pas Node ni Electron
      nodeIntegration: false,      // pas de require() dans la page
      sandbox: true,               // pas d'accès au système de fichiers
      webSecurity: true,
      spellcheck: false
    }
  });
  if (st.maximized) mainWin.maximize();
  mainWin.setMenu(null);

  // Le titre reste « Révision E4 » (la page change son titre à chaque écran)
  mainWin.on('page-title-updated', (e) => { e.preventDefault(); });

  // Liens externes → navigateur par défaut ; aucune autre navigation autorisée
  mainWin.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https:\/\//.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  mainWin.webContents.on('will-navigate', (e, url) => {
    if (!url.startsWith('app://' + HOST + '/')) e.preventDefault();
  });

  mainWin.once('ready-to-show', () => {
    setTimeout(() => {
      if (splash && !splash.isDestroyed()) splash.destroy();
      mainWin.show();
      mainWin.focus();
    }, 700);
  });
  mainWin.on('close', () => saveWindowState(mainWin));
  mainWin.on('closed', () => { mainWin = null; });

  mainWin.loadURL(START_URL);
}

/* ---------- mises à jour automatiques (GitHub Releases) ---------- */
let lastStatus = { state: 'idle' };
function sendStatus(status) {
  lastStatus = status;
  if (mainWin && !mainWin.isDestroyed()) mainWin.webContents.send('updater:status', status);
}
autoUpdater.autoDownload = true;              // téléchargement en arrière-plan
autoUpdater.autoInstallOnAppQuit = true;      // si « Plus tard » : installée à la fermeture
autoUpdater.on('checking-for-update', () => sendStatus({ state: 'checking' }));
autoUpdater.on('update-available', (info) => sendStatus({ state: 'downloading', version: info.version, percent: 0 }));
autoUpdater.on('update-not-available', () => sendStatus({ state: 'uptodate', version: app.getVersion() }));
autoUpdater.on('download-progress', (p) => sendStatus({ state: 'downloading', version: lastStatus.version, percent: Math.round(p.percent) }));
autoUpdater.on('update-downloaded', (info) => sendStatus({ state: 'ready', version: info.version }));
autoUpdater.on('error', (err) => sendStatus({ state: 'error', message: String((err && err.message) || err).split('\n')[0] }));

function checkForUpdates() {
  if (!app.isPackaged) {
    sendStatus({ state: 'dev' });
    return Promise.resolve();
  }
  return autoUpdater.checkForUpdates().catch((err) => {
    sendStatus({ state: 'error', message: String((err && err.message) || err).split('\n')[0] });
  });
}

ipcMain.handle('app:info', () => ({ version: app.getVersion(), packaged: app.isPackaged, platform: process.platform }));
ipcMain.handle('updater:status', () => lastStatus);
ipcMain.handle('updater:check', () => checkForUpdates().then(() => lastStatus));
ipcMain.handle('updater:install', () => {
  if (lastStatus.state !== 'ready') return false;
  if (mainWin) saveWindowState(mainWin);
  // installation silencieuse puis redémarrage automatique de la nouvelle version
  setImmediate(() => autoUpdater.quitAndInstall(true, true));
  return true;
});

app.on('second-instance', () => {
  if (mainWin) { if (mainWin.isMinimized()) mainWin.restore(); mainWin.focus(); }
});

/* ---------- nouvelle version : purge des caches ----------
   À chaque changement de version, on vide le stockage des service workers, le Cache Storage
   et le cache HTTP, pour qu'aucun fichier d'une ancienne version ne puisse être servi.
   Le localStorage (progression de l'élève, labos) n'est PAS touché. */
const VERSION_FILE = () => path.join(app.getPath('userData'), 'version-precedente.json');
async function purgeOldCachesIfNewVersion() {
  const current = app.getVersion();
  let previous = null;
  try { previous = JSON.parse(fs.readFileSync(VERSION_FILE(), 'utf8')).version; } catch (e) { /* premier lancement */ }
  if (previous === current) return false;
  try {
    await session.defaultSession.clearStorageData({ storages: ['serviceworkers', 'cachestorage'] });
    await session.defaultSession.clearCache();
  } catch (e) { /* une purge ratée ne doit pas empêcher l'appli de démarrer */ }
  try { fs.writeFileSync(VERSION_FILE(), JSON.stringify({ version: current, previous, date: new Date().toISOString() })); } catch (e) { /* sans importance */ }
  return true;
}

app.whenReady().then(async () => {
  Menu.setApplicationMenu(null);
  protocol.handle('app', serveApp);
  await purgeOldCachesIfNewVersion();
  createSplash();
  createMainWindow();
  mainWin.webContents.once('did-finish-load', () => {
    setTimeout(checkForUpdates, 3000);         // vérification au lancement
  });
});

app.on('window-all-closed', () => app.quit());
