// Génère revision-un-fichier.html : toute l'application dans un seul fichier HTML
// (CSS, scripts, données et icônes intégrés). Usage : npm run build:single
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const dataUri = f => {
  const ext = path.extname(f).slice(1);
  const mime = ext === 'svg' ? 'image/svg+xml' : ext === 'woff2' ? 'font/woff2' : 'image/' + ext;
  return `data:${mime};base64,${fs.readFileSync(path.join(root, f)).toString('base64')}`;
};

let html = read('index.html');
html = html.replace(/<meta http-equiv="Content-Security-Policy"[^>]*>\n?/, '')
           .replace(/<script defer src="vendor\/supabase\/supabase\.js[^"]*"><\/script>\n?/, '')
           .replace(/<link rel="manifest"[^>]*>\n?/, '')
           .replace(/<link rel="apple-touch-icon"[^>]*>\n?/, '')
           .replace(/<link rel="icon" href="icons\/icon-192\.png"[^>]*>\n?/, '')
           .replace(/<link rel="stylesheet" href="app\.css(?:\?v=[^"]*)?">/, () => `<style>\n${read('app.css').replace(/url\((fonts\/[\w.-]+\.woff2)\)/g, (m, f) => 'url(' + dataUri(f) + ')')}\n</style>`)
           .replace(/<link rel="stylesheet" href="vendor\/katex\/katex\.min\.css(?:\?v=[^"]*)?">/, () => `<style>\n${read('vendor/katex/katex.min.css').replace(/url\((fonts\/[\w.-]+\.woff2)\)/g, (m, f) => 'url(' + dataUri('vendor/katex/' + f) + ')')}\n</style>`)
           .replace(/<script defer src="([^"?]+)(?:\?v=[^"]*)?"><\/script>/g, (_, src) =>
             `<script>\n${read(src).replace(/<\/script/gi, '<\\/script')}\n</script>`)
           .replace(/(src|href)="(icons\/[\w.-]+)"/g, (_, attr, f) => `${attr}="${dataUri(f)}"`);

// l'image fixe de l'accueil : les modules ne se chargent pas depuis un fichier, ils deviennent un script ordinaire
const module1 = (f) => read(f).replace(/^import [^\n]*\n/gm, '').replace(/^export \{[^\n]*\n?/gm, '').replace(/^export /gm, '');
html = html.replace('</head>', () => `<script>window.FIXE_IMG=${JSON.stringify({ large: dataUri('reseau/salle-large.webp'), haute: dataUri('reseau/salle-haute.webp') })};window.FIXE=(function(){\n${module1('reseau/plan.js')}\n${module1('reseau/fixe.js').replace(/const RAD/, 'const RAD').replace(/<\/script/gi, '<\\/script')}\nreturn {peindre};})();</script>\n</head>`);

const left = html.match(/(?:src|href)="(?!data:|#|https?:)[^"]+\.(js|css|png|svg|webmanifest)"/g);
if (left) { console.error('Ressources non intégrées :', left); process.exit(1); }
fs.writeFileSync(path.join(root, 'revision-un-fichier.html'), html);
console.log(`revision-un-fichier.html : ${(html.length / 1024).toFixed(0)} Ko`);
