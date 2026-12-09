/* Contrôle des formules de toutes les données de l'appli :
   1. chaque formule \( … \) ou \[ … \] est rendue par KaTeX sans erreur (mode strict) ;
   2. aucune formule n'est restée écrite en texte brut (U = R × I, 10 log(…), 2^n − 2…).
   Usage : node scripts/formules.js  (code 1 en cas de problème) ; utilisé par les tests. */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const MATH = /\\\(([\s\S]+?)\\\)|\\\[([\s\S]+?)\\\]/g;
const MACROS = { '\\degree': '^{\\circ}' };

function katex() { const m = { exports: {} }; new Function('module', 'exports', read('vendor/katex/katex.min.js'))(m, m.exports); return m.exports; }

function loadData() {
  const html = read('index.html');
  const ctx = { console, Math, Date, JSON, String, Number, Object, Array, RegExp, Error, isFinite, parseFloat, parseInt };
  ctx.window = ctx; vm.createContext(ctx);
  vm.runInContext(html.match(/<script>\s*(window\.REV=[\s\S]*?)<\/script>/)[1], ctx);
  for (const f of [...html.matchAll(/<script defer src="(data\/[\w.-]+\.js)/g)].map((m) => m[1])) vm.runInContext(read(f), ctx, { filename: f });
  return ctx.REV;
}

// tous les textes affichés : thèmes, sujets blancs, quiz, flashcards, priorités, générateurs (échantillon de graines)
function texts(REV) {
  const out = [];
  const walk = (v, where) => {
    if (typeof v === 'string') out.push([where, v]);
    else if (Array.isArray(v)) v.forEach((x, i) => walk(x, where));
    else if (v && typeof v === 'object') for (const k of Object.keys(v)) if (typeof v[k] !== 'function') walk(v[k], where);
  };
  for (const id of Object.keys(REV.themes)) walk(REV.themes[id], 'thème ' + id);
  walk(REV.blancs, 'sujets blancs'); walk(REV.quiz, 'quiz'); walk(REV.flash, 'flashcards'); walk(REV.prio, 'priorités');
  if (REV.moral) walk(REV.moral, 'oral de maths'); if (REV.cge) walk(REV.cge, 'CGE'); if (REV.oral) walk(REV.oral, 'oraux');
  const G = REV.gen;
  if (G) for (const g of G.types) for (let s = 1; s <= 40; s++) { const o = g.make(G.tools.rng(s * 7919), G.tools); walk([o.q, o.simple, o.sol], 'générateur ' + g.id); }
  if (REV.msujet) for (let s = 1; s <= 80; s++) { const o = REV.msujet.make(s * 104729); walk([o.intro, o.simple, o.oral, o.steps, o.parts.map((p) => p.text), o.options.map((x) => x.label)], 'sujet d’oral'); }
  return out;
}

// ce qui ressemble à une formule écrite en texte brut (hors formules, code et blocs ~~~)
const RAW = [
  ['opération sur des grandeurs', /(?:^|[\s(«:;,])[A-Za-zÀ-ÿ][\wₐ-ₜ]{0,5}\s*=\s*[^.;:!?\n|]{0,40}?[A-Za-z0-9)]\s*[×÷·∙*/^]\s*[A-Za-z0-9(√]/],
  ['puissance écrite avec ^', /[A-Za-z0-9)]\s*\^\s*[\w(−-]/],
  ['logarithme en texte', /\b\d*\s*(?:log|ln)\s*[(₁₀]|\blog10\b/],
  ['racine en texte', /√\s*[(\dA-Za-z]/],
  ['exposant Unicode dans un calcul', /\d\s*[×·]\s*10[⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+|[A-Za-z0-9)][²³ⁿ⁻¹⁰⁴⁵⁶⁷⁸⁹]+\s*[−+=-]/],
];
function strip(s) {
  return s.replace(/~~~[\s\S]*?~~~/g, ' ').replace(/\[\[[\s\S]*?\]\]/g, ' ').replace(MATH, ' ⟨formule⟩ ').replace(/`[^`]*`/g, ' ')
    // unités composées et notations qui ne sont pas des calculs
    .replace(/\b(?:k|M|G)?(?:bit|octet|caractère|message|requête|mA|mV|V|L|km|m|ko|Mo|Go)s?\s?\/\s?(?:s|h|min|jour|bar|°C|an|mois|heure|m)\b/g, 'UNITÉ')
    .replace(/\bS\/N\b|\bR\/W\b|\bN\/A\b|TCP\/IP|E\/S|I\/O|\bentrée\/sortie\b/g, 'SIGLE');
}

function check() {
  const K = katex(), REV = loadData(), all = texts(REV);
  const errors = [], raw = [];
  let n = 0;
  for (const [where, s] of all) {
    for (const m of s.matchAll(MATH)) {
      n++;
      const tex = m[1] != null ? m[1] : m[2];
      try { K.renderToString(tex, { displayMode: m[2] != null, throwOnError: true, strict: 'error', trust: false, macros: Object.assign({}, MACROS) }); }
      catch (e) { errors.push({ where, tex, msg: String(e.message).replace(/^KaTeX parse error: /, '').slice(0, 140) }); }
    }
    const rest = strip(s);
    for (const [kind, re] of RAW) { const m = rest.match(re); if (m) { raw.push({ where, kind, text: rest.slice(Math.max(0, m.index - 30), m.index + m[0].length + 30).replace(/\s+/g, ' ') }); break; } }
  }
  return { formulas: n, texts: all.length, errors, raw };
}
module.exports = { check, RAW, strip };

if (require.main === module) {
  const r = check();
  const uniq = (a, k) => [...new Map(a.map((x) => [k(x), x])).values()];
  for (const e of uniq(r.errors, (x) => x.tex)) console.log('KATEX  | ' + e.where + ' | ' + e.msg + '\n        ' + e.tex.slice(0, 120));
  for (const x of uniq(r.raw, (x) => x.text)) console.log('BRUT   | ' + x.where + ' | ' + x.kind + ' | ' + x.text);
  console.log(r.texts + ' textes, ' + r.formulas + ' formules, ' + r.errors.length + ' erreur(s) KaTeX, ' + r.raw.length + ' formule(s) en texte brut');
  process.exit(r.errors.length || r.raw.length ? 1 : 0);
}
