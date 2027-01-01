// Garde-fous des mises à jour : une nouvelle version ne doit jamais pouvoir mélanger
// des fichiers anciens et nouveaux (bug de la v1.2.0 : nouveau version.js, ancien app.js).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const version = require('../package.json').version;

test('version identique partout (package.json, version.js, sw.js, index.html, changelog)', () => {
  assert.match(read('version.js'), new RegExp("APP_VERSION = '" + version.replace(/\./g, '\\.') + "'"));
  assert.match(read('sw.js'), new RegExp("const VERSION = 'e4-v" + version.replace(/\./g, '\\.') + "'"));
  const refs = [...read('index.html').matchAll(/(?:src|href)="((?:data\/[\w.-]+|app|version)\.(?:js|css))(\?v=[^"]*)?"/g)];
  assert.ok(refs.length >= 20);
  for (const [, file, q] of refs) assert.equal(q, '?v=' + version, file + ' sans ?v=' + version);
  assert.ok(JSON.parse(read('changelog.json')).some((e) => e.version === version), 'entrée de changelog manquante');
});

test('le cache hors ligne contient tous les fichiers chargés par index.html', () => {
  const sw = read('sw.js');
  const assets = [...sw.match(/const ASSETS = \[([\s\S]*?)\];/)[1].matchAll(/'\.\/([^']*)'/g)].map((m) => m[1]);
  const used = [...read('index.html').matchAll(/(?:src|href)="((?:data\/[\w.-]+|app|version)\.(?:js|css))/g)].map((m) => m[1]);
  for (const u of used) assert.ok(assets.includes(u), u + ' absent de ASSETS dans sw.js');
  for (const a of assets) if (a) assert.ok(fs.existsSync(path.join(root, a)), a + ' introuvable');
});

test('service worker : mise à jour atomique', () => {
  const sw = read('sw.js');
  assert.match(sw, /cache: 'reload'/, 'le pré-cache doit contourner le cache HTTP');
  assert.match(sw, /self\.skipWaiting\(\)/);
  assert.match(sw, /self\.clients\.claim\(\)/);
  assert.doesNotMatch(sw, /caches\.match\(/, 'jamais de caches.match global : il peut trouver un ancien cache');
  assert.doesNotMatch(sw, /function update\(/, 'plus de mise à jour fichier par fichier en arrière-plan');
  assert.match(sw, /KEEP = \[VERSION, LAB, VENDOR\]/, 'les anciens caches sont supprimés, sauf les moteurs');
});

test('page : sw.js vérifié hors cache HTTP, rechargement automatique après sauvegarde', () => {
  const app = read('app.js');
  assert.match(app, /register\('\.\/sw\.js',\{updateViaCache:'none'\}\)/);
  assert.match(app, /addEventListener\('controllerchange'[\s\S]{0,300}saveNow\(\);location\.reload\(\)/);
});

test('appli Windows : purge des caches au changement de version, sans le localStorage', () => {
  const m = read('desktop/main.js');
  assert.match(m, /clearStorageData\(\{ storages: \['serviceworkers', 'cachestorage'\] \}\)/);
  const call = m.match(/clearStorageData\([^)]*\)/)[0];
  assert.doesNotMatch(call, /localstorage/i, 'le localStorage (progression) ne doit jamais être effacé');
  assert.match(m, /await purgeOldCachesIfNewVersion\(\);\s*\n\s*createMainWindow\(\);/, 'la purge doit avoir lieu avant d’ouvrir la fenêtre');
});
