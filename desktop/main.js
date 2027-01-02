/* =====================================================================
   Révision E4 — application Windows (Electron)
   - charge l'appli web locale via le protocole sécurisé app://revision/
     (aucun accès Internet nécessaire pour l'utiliser)
   - fenêtre sans barre de titre séparée : les boutons Windows sont posés dans la barre de l'appli
     et suivent son apparence (claire ou sombre) ; taille mémorisée
   - mises à jour automatiques via GitHub Releases (electron-updater)
   ===================================================================== */
'use strict';
const { app, BrowserWindow, protocol, ipcMain, shell, Menu, session, nativeTheme } = require('electron');
const path = require('path');
const fs = require('fs');
const { autoUpdater } = require('electron-updater');

const ROOT = path.join(__dirname, '..');          // dossier de l'appli web (index.html, data/…)
const HOST = 'revision';
const START_URL = 'app://' + HOST + '/index.html';
const TITLE = 'Révision E4';

// En-têtes HTTP en ASCII uniquement. Par défaut, Electron met le nom de l'appli (« Révision E4 »)
// dans le User-Agent, et le « é » part en Latin-1 (octet 0xE9) : Supabase enregistre ce User-Agent
// dans sa base (UTF-8) à la création de la session, qui échoue (« Database error granting user »).
// Réglé avant tout usage du réseau, ce User-Agent vaut pour toutes les sessions (page, mises à jour).
function asciiHeader(v) { return String(v).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\x20-\x7e]/g, ''); }
app.userAgentFallback = asciiHeader(app.userAgentFallback);

// Le protocole app:// est déclaré « sécurisé » et « standard » : localStorage, fetch et
// l'origine (app://revision) restent identiques d'une version à l'autre → la progression
// est conservée après chaque mise à jour.
protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true } }
]);

// Une seule instance de l'application à la fois. La copie que Windows lance pour transmettre un lien
// revision-e4:// s'arrête aussitôt, sans créer de fenêtre : le lien part vers la première instance.
const GOT_LOCK = app.requestSingleInstanceLock();
if (!GOT_LOCK) {
  app.quit();
}

/* ---------- connexion facultative (Supabase) : navigateur du système + protocole revision-e4:// ----------
   La page ne s'ouvre JAMAIS dans une fenêtre Electron (règles de Google) : on ouvre le navigateur
   habituel ; Supabase y renvoie vers la page connexion-appli.html (GitHub Pages), qui transmet le code
   par revision-e4://auth/callback?code=… puis affiche « Connexion réussie » (l'onglet ne charge plus
   sans fin) ; Windows relance l'appli, qui transmet uniquement le code (PKCE : inutilisable sans le
   secret gardé par la page). */
const AUTH_SCHEME = 'revision-e4';
const AUTH_CALLBACK = AUTH_SCHEME + '://auth/callback';
const AUTH_RETURN = 'https://baexs.github.io/revision-bts/connexion-appli.html';
if (process.defaultApp && process.argv.length >= 2) app.setAsDefaultProtocolClient(AUTH_SCHEME, process.execPath, [path.resolve(process.argv[1])]);
else app.setAsDefaultProtocolClient(AUTH_SCHEME);
function syncOrigin() {
  try {
    const m = /SYNC_CONFIG\s*=\s*(\{[\s\S]*?\});/.exec(fs.readFileSync(path.join(ROOT, 'sync-config.js'), 'utf8'));
    const u = new URL(JSON.parse(m[1]).url);
    return u.protocol === 'https:' ? u.origin : null;
  } catch (e) { return null; }
}
let authPendingUntil = 0;
// N'ouvre que la page d'autorisation du projet Supabase configuré, pour Google ou GitHub, en PKCE,
// avec retour vers la page connexion-appli.html : aucune autre adresse ne peut être ouverte par ce biais.
function isAllowedAuthUrl(raw) {
  const origin = syncOrigin();
  if (!origin) return false;
  let u; try { u = new URL(raw); } catch (e) { return false; }
  const q = u.searchParams;
  return u.origin === origin && u.pathname === '/auth/v1/authorize' && !u.username && !u.password &&
    ['google', 'github'].includes(q.get('provider')) && q.get('redirect_to') === AUTH_RETURN &&
    !!q.get('code_challenge') && /^s256$/i.test(q.get('code_challenge_method') || '');
}
function handleAuthUrl(raw) {
  if (typeof raw !== 'string' || !raw.startsWith(AUTH_SCHEME + '://')) return;
  let u; try { u = new URL(raw); } catch (e) { return; }
  if (u.host !== 'auth' || u.pathname !== '/callback') return;
  if (Date.now() > authPendingUntil) return;                // aucune connexion en cours : ignoré
  authPendingUntil = 0;
  const code = u.searchParams.get('code') || '';
  const payload = /^[A-Za-z0-9._~-]{8,512}$/.test(code) ? { code } : { error: true };
  if (mainWin && !mainWin.isDestroyed()) {
    mainWin.webContents.send('auth:callback', payload);
    if (mainWin.isMinimized()) mainWin.restore();
    mainWin.focus();
  }
}

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json',
  '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.woff2': 'font/woff2',
  '.mjs': 'text/javascript; charset=utf-8', '.wasm': 'application/wasm', '.tar': 'application/x-tar', '.zip': 'application/zip'
};
// Fichiers que la page a le droit de charger (rien d'autre du disque n'est accessible)
const ALLOWED = /^\/(index\.html|app\.css|app\.js|version\.js|math\.js|sync-config\.js|sync-core\.js|sync-cloud\.js|welcome\.js|ui\.js|manifest\.webmanifest|changelog\.json|sw\.js|data\/[\w.-]+\.js|icons\/[\w.-]+\.(png|svg)|fonts\/[\w.-]+\.woff2|lab\/(?:[\w-]+\/)?[\w.-]+\.(js|css)|reseau\/[\w.-]+\.(js|webp)|vendor\/[\w-]+\/[\w.-]+\.(js|mjs|wasm|tar|zip|json)|vendor\/katex\/(?:fonts\/)?[\w.-]+\.(css|woff2))$/;

// CSP : la même que celle écrite dans index.html par scripts/sync-version.js (source unique),
// plus frame-ancestors (sans effet dans une balise meta). 'wasm-unsafe-eval' autorise seulement la
// compilation WebAssembly des moteurs du Labo, pas eval() en JavaScript.
let CSP_CACHE = null;
function pageCSP() {
  if (CSP_CACHE) return CSP_CACHE;
  let c = "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'; object-src 'none'; base-uri 'none'";
  try { const m = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)">/); if (m) c = m[1]; } catch (e) { /* valeur par défaut, stricte */ }
  CSP_CACHE = c + "; frame-ancestors 'none'";
  return CSP_CACHE;
}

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
    if (p === '/index.html' || /.(js|mjs)$/.test(p)) headers['Content-Security-Policy'] = pageCSP();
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
    fs.writeFileSync(STATE_FILE(), JSON.stringify({ ...b, maximized: win.isMaximized(), theme }));
  } catch (e) { /* sans importance */ }
}

/* ---------- apparence de la fenêtre ----------
   La page prévient quand elle passe en clair ou en sombre (seules ces deux valeurs sont acceptées).
   La dernière est mémorisée : au lancement suivant, la fenêtre a tout de suite la bonne couleur. */
const FOND = { dark: '#071814', light: '#f2f8f5' }, ENCRE = { dark: '#e8f2ef', light: '#0c211b' };
const BARRE_H = 44;
let theme = 'dark';
// fond transparent : la page passe derrière les boutons, voile des panneaux compris
const controles = () => ({ color: 'rgba(0,0,0,0)', symbolColor: ENCRE[theme], height: BARRE_H });

let mainWin = null;

function createMainWindow() {
  const st = loadWindowState() || { width: 1280, height: 860 };
  theme = st.theme === 'light' || st.theme === 'dark' ? st.theme : (nativeTheme.shouldUseDarkColors ? 'dark' : 'light');
  mainWin = new BrowserWindow({
    x: st.x, y: st.y, width: st.width || 1280, height: st.height || 860,
    minWidth: 380, minHeight: 560,
    show: false, title: TITLE, backgroundColor: FOND[theme],
    titleBarStyle: 'hidden', titleBarOverlay: controles(),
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

  // La page dessine elle-même son écran de lancement (#splash) : la fenêtre s'ouvre dès qu'il est prêt,
  // à sa place définitive, sans petite fenêtre intermédiaire.
  let montree = false;
  const montre = () => { if (montree || !mainWin || mainWin.isDestroyed()) return; montree = true; mainWin.show(); mainWin.focus(); };
  mainWin.once('ready-to-show', montre);
  setTimeout(montre, 2500);                  // filet de sécurité : jamais d'appli invisible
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

ipcMain.handle('auth:open', (e, url) => {
  if (!mainWin || e.sender !== mainWin.webContents || !isAllowedAuthUrl(url)) return false;
  authPendingUntil = Date.now() + 10 * 60 * 1000;           // 10 minutes pour se connecter
  shell.openExternal(url);
  return true;
});
ipcMain.on('window:theme', (e, t) => {
  if (!mainWin || mainWin.isDestroyed() || e.sender !== mainWin.webContents || (t !== 'light' && t !== 'dark')) return;
  theme = t;
  mainWin.setBackgroundColor(FOND[theme]);
  try { mainWin.setTitleBarOverlay(controles()); } catch (err) { /* système sans boutons intégrés */ }
});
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

app.on('second-instance', (_event, argv) => {
  const url = (argv || []).find((a) => typeof a === 'string' && a.startsWith(AUTH_SCHEME + '://'));
  if (url) { handleAuthUrl(url); return; }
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
  if (!GOT_LOCK) return;                          // copie lancée pour transmettre un lien : aucune fenêtre
  Menu.setApplicationMenu(null);
  protocol.handle('app', serveApp);
  await purgeOldCachesIfNewVersion();
  createMainWindow();
  mainWin.webContents.once('did-finish-load', () => {
    setTimeout(checkForUpdates, 3000);         // vérification au lancement
  });
});

app.on('window-all-closed', () => app.quit());
