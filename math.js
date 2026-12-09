/* =====================================================================
   Formules mathématiques hors ligne : mini-convertisseur TeX → MathML.
   Les navigateurs récents (et l'appli Windows) affichent le MathML
   nativement : pas de bibliothèque ni de police à télécharger.
   Sous-ensemble pris en charge : \frac \dfrac \sqrt[n]{} ^ _ \sum \prod
   \int \lim \left( \right) matrices (pmatrix, bmatrix, vmatrix, matrix),
   cases, \mathbb, \text, \overline, \vec, \hat, \binom, lettres grecques,
   relations et flèches usuelles, fonctions (ln, exp, sin, cos, arg…).
   ===================================================================== */
(function (root) {
  'use strict';
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const GREEK = { alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', epsilon: 'ε', varepsilon: 'ε', zeta: 'ζ', eta: 'η', theta: 'θ', vartheta: 'ϑ', iota: 'ι', kappa: 'κ', lambda: 'λ', mu: 'μ', nu: 'ν', xi: 'ξ', pi: 'π', rho: 'ρ', sigma: 'σ', tau: 'τ', upsilon: 'υ', phi: 'φ', varphi: 'φ', chi: 'χ', psi: 'ψ', omega: 'ω', Gamma: 'Γ', Delta: 'Δ', Theta: 'Θ', Lambda: 'Λ', Xi: 'Ξ', Pi: 'Π', Sigma: 'Σ', Phi: 'Φ', Psi: 'Ψ', Omega: 'Ω' };
  const OPS = { times: '×', cdot: '·', div: '÷', pm: '±', mp: '∓', le: '≤', leq: '≤', ge: '≥', geq: '≥', ne: '≠', neq: '≠', approx: '≈', equiv: '≡', sim: '∼', to: '→', rightarrow: '→', leftarrow: '←', Rightarrow: '⇒', Leftarrow: '⇐', Leftrightarrow: '⇔', iff: '⇔', mapsto: '↦', in: '∈', notin: '∉', subset: '⊂', subseteq: '⊆', cup: '∪', cap: '∩', forall: '∀', exists: '∃', infty: '∞', partial: '∂', nabla: '∇', circ: '∘', oplus: '⊕', otimes: '⊗', land: '∧', wedge: '∧', lor: '∨', vee: '∨', neg: '¬', lnot: '¬', ldots: '…', cdots: '⋯', dots: '…', vdots: '⋮', ddots: '⋱', mid: '∣', parallel: '∥', perp: '⊥', angle: '∠', degree: '°', prime: '′', emptyset: '∅', varnothing: '∅', setminus: '∖', star: '⋆', ast: '∗', bullet: '∙', triangle: '△', '%': '%', '{': '{', '}': '}', lbrace: '{', rbrace: '}', langle: '⟨', rangle: '⟩', lfloor: '⌊', rfloor: '⌋', lceil: '⌈', rceil: '⌉', '|': '‖', '#': '#', '&': '&', '_': '_', '$': '$' };
  const FUNCS = ['ln', 'log', 'exp', 'sin', 'cos', 'tan', 'arg', 'det', 'dim', 'max', 'min', 'sup', 'inf', 'lim', 'deg', 'Re', 'Im', 'mod', 'gcd', 'pgcd', 'card', 'Var', 'ch', 'sh', 'th', 'arctan', 'arcsin', 'arccos'];
  const BIG = { sum: '∑', prod: '∏', int: '∫', iint: '∬', oint: '∮', bigcup: '⋃', bigcap: '⋂' };
  const SPACE = { ',': '0.17em', ':': '0.22em', ';': '0.28em', ' ': '0.25em', quad: '1em', qquad: '2em', '!': '-0.17em' };
  const BB = { R: 'ℝ', N: 'ℕ', Z: 'ℤ', Q: 'ℚ', C: 'ℂ', D: '𝔻', K: '𝕂', P: 'ℙ', E: '𝔼' };

  function tokenize(s) {
    const t = []; let i = 0;
    while (i < s.length) {
      const c = s[i];
      if (/\s/.test(c)) { i++; continue; }
      if (c === '\\') {
        const m = s.slice(i + 1).match(/^([A-Za-z]+|.)/);
        if (!m) { i++; continue; }
        t.push({ k: 'cmd', v: m[1], p: i }); i += 1 + m[1].length; continue;
      }
      let m = s.slice(i).match(/^\d+(?:\{,\}\d+|\.\d+)?/);
      if (m) { t.push({ k: 'num', v: m[0].replace('{,}', ','), p: i }); i += m[0].length; continue; }
      if (/[A-Za-z]/.test(c)) { t.push({ k: 'id', v: c, p: i }); i++; continue; }
      t.push({ k: 'sym', v: c, p: i }); i++;
    }
    return t;
  }
  class P {
    constructor(s) { this.src = s; this.t = tokenize(s); this.i = 0; }
    peek() { return this.t[this.i]; }
    next() { return this.t[this.i++]; }
    isSym(v) { const x = this.peek(); return x && x.k === 'sym' && x.v === v; }
    isCmd(v) { const x = this.peek(); return x && x.k === 'cmd' && x.v === v; }
    // suite d'éléments jusqu'à un terminateur (}, \right, &, \\, \end)
    list(stop) {
      const out = [];
      for (;;) {
        const x = this.peek(); if (!x) break;
        if (stop && stop(x)) break;
        out.push(this.scripted());
      }
      return out.join('');
    }
    group() {                                           // {…} ou un seul atome
      if (this.isSym('{')) { this.i++; const r = this.list((x) => x.k === 'sym' && x.v === '}'); this.i++; return '<mrow>' + r + '</mrow>'; }
      return this.atom();
    }
    rawGroup() {                                        // texte brut entre accolades
      if (!this.isSym('{')) { const x = this.next(); return x ? x.v : ''; }
      this.i++; let depth = 1, s = '';
      while (this.peek()) { const x = this.next(); if (x.k === 'sym' && x.v === '{') depth++; if (x.k === 'sym' && x.v === '}' && --depth === 0) break; s += x.k === 'cmd' ? (x.v.length === 1 ? x.v : '\\' + x.v) : x.v; }
      return s;
    }
    rawText() {                                         // \text{…} : on garde les espaces de la source
      if (!this.isSym('{')) return this.rawGroup();
      const start = this.peek().p + 1; let depth = 1, j = start;
      for (; j < this.src.length; j++) { if (this.src[j] === '{') depth++; else if (this.src[j] === '}' && --depth === 0) break; }
      while (this.peek() && this.peek().p < j) this.i++;
      if (this.peek() && this.peek().p === j) this.i++;
      return this.src.slice(start, j).replace(/\s/g, ' ');
    }
    scripted() {
      let base = this.atom(); let sub = null, sup = null; const big = this._big; this._big = false;
      for (;;) {
        if (this.isSym('^')) { this.i++; sup = this.group(); continue; }
        if (this.isSym('_')) { this.i++; sub = this.group(); continue; }
        if (this.isSym("'")) { this.i++; base = '<msup>' + base + '<mo>′</mo></msup>'; continue; }
        break;
      }
      if (big && (sub || sup)) return sub && sup ? '<munderover>' + base + sub + sup + '</munderover>' : sub ? '<munder>' + base + sub + '</munder>' : '<mover>' + base + sup + '</mover>';
      if (sub && sup) return '<msubsup>' + base + sub + sup + '</msubsup>';
      if (sub) return '<msub>' + base + sub + '</msub>';
      if (sup) return '<msup>' + base + sup + '</msup>';
      return base;
    }
    env(name) {
      const rows = []; let cur = []; let cell = '';
      for (;;) {
        const x = this.peek(); if (!x) break;
        if (x.k === 'cmd' && x.v === 'end') { this.i++; this.rawGroup(); break; }
        if (x.k === 'sym' && x.v === '&') { this.i++; cur.push(cell); cell = ''; continue; }
        if (x.k === 'cmd' && x.v === '\\') { this.i++; cur.push(cell); rows.push(cur); cur = []; cell = ''; continue; }
        cell += this.scripted();
      }
      if (cell || cur.length) { cur.push(cell); rows.push(cur); }
      const tbl = '<mtable' + (name === 'cases' ? ' columnalign="left left"' : name === 'aligned' ? ' columnalign="right left"' : '') + '>' + rows.map((r) => '<mtr>' + r.map((c) => '<mtd><mrow>' + c + '</mrow></mtd>').join('') + '</mtr>').join('') + '</mtable>';
      const F = { pmatrix: ['(', ')'], bmatrix: ['[', ']'], vmatrix: ['|', '|'], Vmatrix: ['‖', '‖'], cases: ['{', ''], matrix: ['', ''], array: ['', ''], aligned: ['', ''] }[name] || ['', ''];
      return '<mrow>' + (F[0] ? '<mo stretchy="true">' + esc(F[0]) + '</mo>' : '') + tbl + (F[1] ? '<mo stretchy="true">' + esc(F[1]) + '</mo>' : '') + '</mrow>';
    }
    atom() {
      const x = this.next(); if (!x) return '';
      if (x.k === 'num') return '<mn>' + esc(x.v) + '</mn>';
      if (x.k === 'id') return '<mi>' + esc(x.v) + '</mi>';
      if (x.k === 'sym') {
        if (x.v === '{') { const r = this.list((y) => y.k === 'sym' && y.v === '}'); this.i++; return '<mrow>' + r + '</mrow>'; }
        if (x.v === '}') return '';
        if (x.v === '|') return '<mo stretchy="false" lspace="0.05em" rspace="0.05em">|</mo>';
        if ('()[]'.includes(x.v)) return '<mo stretchy="false">' + esc(x.v) + '</mo>';
        if (x.v === '-') return '<mo>−</mo>';
        if (x.v === '*') return '<mo>×</mo>';
        if (x.v === '~') return '<mspace width="0.25em"/>';
        return '<mo>' + esc(x.v) + '</mo>';
      }
      const v = x.v;
      if (v === 'frac' || v === 'dfrac' || v === 'tfrac') { const a = this.group(), b = this.group(); return '<mfrac>' + a + b + '</mfrac>'; }
      if (v === 'binom') { const a = this.group(), b = this.group(); return '<mrow><mo>(</mo><mfrac linethickness="0">' + a + b + '</mfrac><mo>)</mo></mrow>'; }
      if (v === 'sqrt') {
        if (this.isSym('[')) { this.i++; const n = this.list((y) => y.k === 'sym' && y.v === ']'); this.i++; return '<mroot>' + this.group() + '<mrow>' + n + '</mrow></mroot>'; }
        return '<msqrt>' + this.group() + '</msqrt>';
      }
      if (v === 'left' || v === 'right' || v === 'big' || v === 'Big' || v === 'bigl' || v === 'bigr') { const d = this.next(); const s = !d ? '' : d.k === 'cmd' ? (OPS[d.v] || (d.v === '.' ? '' : d.v)) : d.v === '.' ? '' : d.v; return s ? '<mo stretchy="true">' + esc(s) + '</mo>' : ''; }
      if (v === 'begin') { const name = this.rawGroup(); if (name === 'array') this.rawGroup(); return this.env(name); }
      if (v === 'text' || v === 'textrm' || v === 'mbox' || v === 'textbf') return '<mtext>' + esc(this.rawText()) + '</mtext>';
      if (v === 'mathrm' || v === 'operatorname') return '<mi mathvariant="normal">' + esc(this.rawGroup()) + '</mi><mspace width="0.17em"/>';
      if (v === 'mathbf' || v === 'boldsymbol') return '<mi mathvariant="bold">' + esc(this.rawGroup()) + '</mi>';
      if (v === 'mathbb') { const s = this.rawGroup(); return '<mi mathvariant="normal">' + esc(s.split('').map((c) => BB[c] || c).join('')) + '</mi>'; }
      if (v === 'mathcal') return '<mi mathvariant="script">' + esc(this.rawGroup()) + '</mi>';
      if (v === 'overline' || v === 'bar') return '<mover accent="true">' + this.group() + '<mo stretchy="true">‾</mo></mover>';
      if (v === 'vec' || v === 'overrightarrow') return '<mover accent="true">' + this.group() + '<mo stretchy="true">→</mo></mover>';
      if (v === 'hat' || v === 'widehat') return '<mover accent="true">' + this.group() + '<mo>^</mo></mover>';
      if (v === 'underline') return '<munder>' + this.group() + '<mo>_</mo></munder>';
      if (v === 'boxed') return '<menclose notation="box">' + this.group() + '</menclose>';
      if (v === 'displaystyle' || v === 'limits' || v === 'nolimits') return '';
      if (BIG[v]) { this._big = v !== 'int' && v !== 'iint' && v !== 'oint'; return '<mo largeop="true">' + BIG[v] + '</mo>'; }
      if (v === 'lim') { this._big = true; return '<mo movablelimits="true">lim</mo>'; }
      if (FUNCS.indexOf(v) >= 0) return '<mi mathvariant="normal">' + v + '</mi><mspace width="0.17em"/>';
      if (GREEK[v]) return '<mi>' + GREEK[v] + '</mi>';
      if (SPACE[v]) return '<mspace width="' + SPACE[v] + '"/>';
      if (v === '\\') return '<mspace linebreak="newline"/>';
      if (OPS[v]) return '<mo>' + esc(OPS[v]) + '</mo>';
      return '<mtext>\\' + esc(v) + '</mtext>';
    }
  }
  // tex → chaîne MathML ; display : formule centrée
  function mml(tex, display) {
    let body;
    try { body = new P(String(tex)).list(null); } catch (e) { body = '<mtext>' + esc(tex) + '</mtext>'; }
    return '<math xmlns="http://www.w3.org/1998/Math/MathML"' + (display ? ' display="block"' : '') + ' alttext="' + esc(tex) + '"><mrow>' + body + '</mrow></math>';
  }
  // texte brut lisible d'une formule (recherche, synthèse vocale…)
  function plain(tex) { return String(tex).replace(/\\(?:frac|dfrac)\{([^}]*)\}\{([^}]*)\}/g, '($1)/($2)').replace(/\\([A-Za-z]+)/g, (m, c) => GREEK[c] || OPS[c] || BIG[c] || (FUNCS.indexOf(c) >= 0 ? c : '')).replace(/[{}]/g, ''); }
  const API = { mml, plain };
  if (typeof module === 'object' && module.exports) module.exports = API; else root.TeX = API;
})(typeof window !== 'undefined' ? window : globalThis);
