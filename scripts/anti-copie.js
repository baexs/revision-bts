/* Vérifie qu'aucun texte des supports de cours (dossier cours/, jamais publié) n'est
   recopié dans l'appli sur plus de 6 mots consécutifs.
   - Extraction du texte : pdftotext (PDF), unzip (docx, pptx). Sans ces outils ou sans
     le dossier cours/, la vérification est impossible et le script le signale.
   - Un « mot » est une suite d'au moins 2 lettres (les nombres, adresses IP, lettres
     isolées des tables de vérité et la ponctuation sont ignorés).
   - Les blocs de code (~~~ … ~~~), le code en ligne [[…]] et les formules \( … \) sont
     exclus : une commande Cisco ou Linux standard n'est pas un texte recopié.
   - TERMES : noms officiels et syntaxes imposées, qui ne se reformulent pas (le nom
     complet du SMSI, l'énoncé des lois de Kirchhoff, une commande IOS).
   Usage : node scripts/anti-copie.js [--max 6]  (code 1 si une recopie est trouvée) */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const root = path.join(__dirname, '..');
const MAX = +(process.argv[process.argv.indexOf('--max') + 1]) || 6;   // plus de MAX mots = recopie
const N = MAX + 1;

function has(cmd) { try { execFileSync(cmd, ['-v'], { stdio: 'ignore' }); return true; } catch (e) { return e.code !== 'ENOENT'; } }

function extract(file) {
  const ext = path.extname(file).toLowerCase();
  try {
    if (ext === '.pdf') return execFileSync('pdftotext', ['-enc', 'UTF-8', file, '-'], { encoding: 'utf8', maxBuffer: 64e6, stdio: ['ignore', 'pipe', 'ignore'] });
    if (ext === '.docx' || ext === '.pptx') {
      const part = ext === '.docx' ? 'word/document.xml' : 'ppt/slides/*.xml';
      const xml = execFileSync('unzip', ['-p', file, part], { encoding: 'utf8', maxBuffer: 64e6, stdio: ['ignore', 'pipe', 'ignore'] });
      return xml.replace(/<\/(w|a):p>/g, '\n').replace(/<[^>]+>/g, ' ').replace(/&apos;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&');
    }
    if (ext === '.txt' || ext === '.md') return fs.readFileSync(file, 'utf8');
  } catch (e) { /* fichier illisible (scanné, protégé) : ignoré */ }
  return '';
}

// termes officiels et syntaxes imposées (retirés avant comparaison)
const TERMES = [
  'système de management de la sécurité de l’information',
  'loi des nœuds et la loi des mailles',
  'ip nat inside source list',
  'agence nationale de la sécurité des systèmes d’information',
  'commission nationale de l’informatique et des libertés',
  'règlement général sur la protection des données',
  'expression des besoins et identification des objectifs de sécurité',
  'responsable de la sécurité des systèmes d’information',
];
// mots : au moins 2 lettres, minuscules, apostrophes unifiées, termes officiels retirés
function words(text) {
  let t = text.toLowerCase().replace(/[’‘`´]/g, "'");
  for (const x of TERMES) t = t.split(x.replace(/’/g, "'")).join(' ');
  return (t.match(/[a-zàâäéèêëîïôöùûüÿçœæ]+(?:'[a-zàâäéèêëîïôöùûüÿçœæ]+)*/g) || [])
    .map((w) => w.replace(/^(l|d|j|n|s|t|c|m|qu)'/, '$1 ').split(' ')).flat().filter((w) => w.length >= 2);
}
// texte d'un fichier de l'appli, sans le code
function appText(src) {
  return src.replace(/~~~[\s\S]*?~~~/g, ' ').replace(/\[\[[\s\S]*?\]\]/g, ' ').replace(/\\\(([\s\S]*?)\\\)|\\\[([\s\S]*?)\\\]/g, ' ');
}
function walk(dir, out) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out); else out.push(p);
  }
  return out;
}
function appFiles() {
  const keep = (f) => /\.(js|json|html|md|css)$/.test(f) && !/(^|\/)(node_modules|vendor|dist-desktop|cours|\.git)\//.test(f) && !/revision-un-fichier\.html|package-lock\.json|\.min\./.test(f);
  let list;
  try { list = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], { cwd: root, encoding: 'utf8' }).split('\n'); }
  catch (e) { list = walk(root, []).map((f) => path.relative(root, f).split(path.sep).join('/')); }
  return list.filter(Boolean).filter(keep);
}

function check(opts) {
  opts = opts || {};
  const coursDir = path.join(root, 'cours');
  if (!fs.existsSync(coursDir)) return { skipped: 'pas de dossier cours/ sur cette machine' };
  if (!has('pdftotext')) return { skipped: 'pdftotext absent (installer poppler)' };
  const sources = walk(coursDir, []).filter((f) => /\.(pdf|docx|pptx|txt|md)$/i.test(f));
  const grams = new Map();
  let empty = 0;
  for (const f of sources) {
    const w = words(extract(f));
    if (w.length < N) { empty++; continue; }
    for (let i = 0; i + N <= w.length; i++) { const k = w.slice(i, i + N).join(' '); if (!grams.has(k)) grams.set(k, path.relative(coursDir, f)); }
  }
  const hits = [];
  for (const f of appFiles()) {
    const w = words(appText(fs.readFileSync(path.join(root, f), 'utf8')));
    for (let i = 0; i + N <= w.length; i++) {
      const k = w.slice(i, i + N).join(' ');
      if (grams.has(k)) {
        let j = i + 1; while (j + N <= w.length && grams.has(w.slice(j, j + N).join(' '))) j++;
        hits.push({ file: f, source: grams.get(k), words: j - i + N - 1, text: w.slice(i, j + N - 1).join(' ') });
        i = j + N - 2;
      }
    }
  }
  return { sources: sources.length, unreadable: empty, grams: grams.size, hits };
}

module.exports = { check, words, appText, TERMES };

if (require.main === module) {
  const r = check();
  if (r.skipped) { console.log('Vérification anti-copie impossible : ' + r.skipped + '.'); process.exit(0); }
  for (const h of r.hits) console.log(h.words + ' mots | ' + h.file + ' ← ' + h.source + '\n   « ' + h.text + ' »');
  console.log(r.sources + ' supports lus (' + r.unreadable + ' sans texte exploitable), ' + r.grams + ' séquences de ' + N + ' mots, ' + r.hits.length + ' recopie(s) de plus de ' + MAX + ' mots.');
  process.exit(r.hits.length ? 1 : 0);
}
