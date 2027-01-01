/* Petit serveur pour essayer l'appli avant de la publier (aucune dépendance).
   node scripts/serveur-local.js [port] [--reseau] [--essai]
   Sans --reseau : visible seulement sur ce PC. Avec --reseau : aussi sur le réseau local (téléphone en Wi-Fi).
   Avec --essai : rien n'est gardé hors ligne, on voit toujours la dernière version du code.
   Il ne donne accès qu'aux fichiers de l'appli : ni cours/, ni .git, ni node_modules. */
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os');
const racine = path.join(__dirname, '..'), port = Number(process.argv[2]) || 8770, reseau = process.argv.includes('--reseau'), essai = process.argv.includes('--essai');
const PERMIS = /^(?:[\w.-]+\.(?:html|css|js|json|webmanifest)|(?:data|lab|reseau|vendor|icons|fonts)\/[\w./-]+)$/;
const TYPES = { html: 'text/html; charset=utf-8', css: 'text/css; charset=utf-8', js: 'text/javascript; charset=utf-8', mjs: 'text/javascript; charset=utf-8', json: 'application/json; charset=utf-8', webmanifest: 'application/manifest+json', svg: 'image/svg+xml', png: 'image/png', webp: 'image/webp', jpg: 'image/jpeg', woff2: 'font/woff2', wasm: 'application/wasm' };
http.createServer((q, r) => {
  let f; try { f = decodeURIComponent(new URL(q.url, 'http://x').pathname).slice(1) || 'index.html'; } catch (e) { f = ''; }
  if (!/^(GET|HEAD)$/.test(q.method) || f.includes('..') || !PERMIS.test(f) || (essai && f === 'sw.js') || /^(?:package|package-lock)\.json$/.test(f)) { r.writeHead(404); return r.end('Introuvable'); }
  fs.readFile(path.join(racine, f), (e, d) => {
    if (e) { r.writeHead(404); return r.end('Introuvable'); }
    r.writeHead(200, { 'Content-Type': TYPES[f.split('.').pop()] || 'application/octet-stream', 'Cache-Control': essai ? 'no-store' : 'no-cache', 'X-Content-Type-Options': 'nosniff' });
    r.end(q.method === 'HEAD' ? undefined : d);
  });
}).listen(port, reseau ? '0.0.0.0' : '127.0.0.1', () => {
  console.log('Sur ce PC : http://localhost:' + port + '/');
  if (reseau) for (const l of Object.values(os.networkInterfaces()).flat()) if (l.family === 'IPv4' && !l.internal) console.log('Sur le téléphone (même Wi-Fi) : http://' + l.address + ':' + port + '/');
});
