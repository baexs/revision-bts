/* Recopie le numéro de version de package.json (source unique) vers :
   - version.js        → affiché dans l'appli (PWA et Windows)
   - sw.js (VERSION)   → renouvelle le cache hors ligne de la PWA
   et vérifie que changelog.json contient une entrée pour cette version.
   Lancé automatiquement par « npm version », « npm start » et les compilations. */
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const version = require(path.join(root, 'package.json')).version;

fs.writeFileSync(path.join(root, 'version.js'),
  '/* Généré par scripts/sync-version.js — ne pas modifier à la main */\nwindow.APP_VERSION = \'' + version + '\';\n');

const swPath = path.join(root, 'sw.js');
const sw = fs.readFileSync(swPath, 'utf8');
const swNew = sw.replace(/const VERSION = '[^']*';/, "const VERSION = 'e4-v" + version + "';");
if (swNew === sw && !sw.includes("'e4-v" + version + "'")) {
  console.error('sync-version : ligne « const VERSION = ... » introuvable dans sw.js');
  process.exit(1);
}
fs.writeFileSync(swPath, swNew);

const changelog = JSON.parse(fs.readFileSync(path.join(root, 'changelog.json'), 'utf8'));
if (!changelog.some((e) => e.version === version)) {
  console.warn('⚠ changelog.json ne contient pas encore d’entrée pour la version ' + version +
    ' : ajoute ce qui a changé pour l’écran « Quoi de neuf ».');
}
console.log('Version ' + version + ' synchronisée (version.js, sw.js).');
