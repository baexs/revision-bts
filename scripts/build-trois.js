/* Construit vendor/three/ à partir du paquet officiel « three » (MIT), avec esbuild déjà présent dans le projet.
   Le nom du fichier porte le numéro de version : le cache hors ligne ne peut jamais servir une ancienne copie.
   Usage : npm run build:trois */
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib'), esbuild = require('esbuild');
const root = path.join(__dirname, '..'), src = path.join(root, 'node_modules', 'three'), dst = path.join(root, 'vendor', 'three');
const v = JSON.parse(fs.readFileSync(path.join(src, 'package.json'), 'utf8')).version, nom = 'three-' + v.split('.')[1] + '.js';
(async () => {
  fs.mkdirSync(dst, { recursive: true });
  for (const f of fs.readdirSync(dst)) if (/^three-\d+\.js$/.test(f) && f !== nom) fs.unlinkSync(path.join(dst, f));
  await esbuild.build({ entryPoints: [path.join(__dirname, 'reseau', 'trois-entree.mjs')], bundle: true, minify: true, format: 'esm', target: ['es2020'], legalComments: 'none', outfile: path.join(dst, nom),
    banner: { js: '/* three.js ' + v + ' (MIT, https://threejs.org), copyright 2010-2026 three.js authors. Allégé par scripts/build-trois.js */' } });
  fs.copyFileSync(path.join(src, 'LICENSE'), path.join(dst, 'LICENSE.txt'));
  const b = fs.readFileSync(path.join(dst, nom));
  console.log('vendor/three/' + nom, Math.round(b.length / 1024) + ' Ko,', Math.round(zlib.gzipSync(b, { level: 9 }).length / 1024) + ' Ko compressés');
})();
