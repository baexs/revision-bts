/* =====================================================================
   Interpréteur C/C++ « Arduino » (sous-ensemble) pour le simulateur IoT.
   - types : int, long, short, byte, char, bool, float, double, unsigned…,
     uint8_t…int32_t, size_t, String ; tableaux à une dimension ;
   - instructions : if/else, for, while, do…while, switch, break, continue,
     return, fonctions (avec paramètres), variables globales/locales/static ;
   - #define simples, #include ignorés ;
   - division entière quand les deux opérandes sont entiers, débordements
     selon la taille du type (int = 32 bits comme sur ESP32).
   L'exécution est faite de générateurs : delay() rend la main au simulateur,
   qui fait avancer le temps virtuel (millis, interruptions, capteurs).
   ===================================================================== */
(function (root, f) {
  if (typeof module === 'object' && module.exports) module.exports = f();
  else root.IotCpp = f();
})(this, function () {
  'use strict';

  class CompileError extends Error { constructor(msg, line, col) { super(msg); this.line = line; this.col = col; } }
  class RunError extends Error { constructor(msg, line) { super(msg); this.line = line; } }

  /* ------------------------- types ------------------------- */
  const T = {
    int: { k: 'int', bits: 32, s: true }, long: { k: 'int', bits: 32, s: true }, short: { k: 'int', bits: 16, s: true },
    'long long': { k: 'int', bits: 53, s: true }, 'unsigned int': { k: 'int', bits: 32, s: false }, 'unsigned long': { k: 'int', bits: 32, s: false },
    'unsigned short': { k: 'int', bits: 16, s: false }, unsigned: { k: 'int', bits: 32, s: false }, 'unsigned char': { k: 'int', bits: 8, s: false },
    byte: { k: 'int', bits: 8, s: false }, uint8_t: { k: 'int', bits: 8, s: false }, uint16_t: { k: 'int', bits: 16, s: false }, uint32_t: { k: 'int', bits: 32, s: false },
    int8_t: { k: 'int', bits: 8, s: true }, int16_t: { k: 'int', bits: 16, s: true }, int32_t: { k: 'int', bits: 32, s: true }, size_t: { k: 'int', bits: 32, s: false },
    'signed char': { k: 'int', bits: 8, s: true }, word: { k: 'int', bits: 16, s: false },
    char: { k: 'char' }, bool: { k: 'bool' }, boolean: { k: 'bool' }, float: { k: 'float' }, double: { k: 'float' },
    String: { k: 'String' }, void: { k: 'void' }, auto: { k: 'auto' },
  };
  const TYPE_WORDS = new Set(['int', 'long', 'short', 'unsigned', 'signed', 'char', 'bool', 'boolean', 'float', 'double', 'void', 'byte', 'word', 'String', 'auto',
    'uint8_t', 'uint16_t', 'uint32_t', 'int8_t', 'int16_t', 'int32_t', 'size_t']);
  const QUAL = new Set(['const', 'volatile', 'static', 'unsigned', 'signed', 'long', 'short', 'inline', 'extern', 'constexpr', 'IRAM_ATTR', 'ICACHE_RAM_ATTR']);
  // classes connues du simulateur (déclarées comme des variables-objets)
  const CLASSES = new Set(['LiquidCrystal_I2C', 'LiquidCrystal', 'PubSubClient', 'WiFiClient', 'Servo', 'DHT']);
  function coerce(v, t) {
    if (!t) return v;
    switch (t.k) {
      case 'int': {
        let n = Number(v); if (!isFinite(n)) n = 0; n = Math.trunc(n);
        if (t.bits >= 53) return n;
        if (t.bits === 32) return t.s ? n | 0 : n >>> 0;
        const m = 2 ** t.bits; n = ((n % m) + m) % m; if (t.s && n >= m / 2) n -= m; return n;
      }
      case 'char': { let n = typeof v === 'string' ? (v.charCodeAt(0) || 0) : Math.trunc(Number(v) || 0); n = ((n % 256) + 256) % 256; return n > 127 ? n - 256 : n; }
      case 'bool': return v ? 1 : 0;
      case 'float': return Number(v);
      case 'String': return typeof v === 'string' ? v : fmtNum(v, null);
      default: return v;
    }
  }
  const isNumT = (t) => t && (t.k === 'int' || t.k === 'char' || t.k === 'bool' || t.k === 'float');
  const isIntT = (t) => t && (t.k === 'int' || t.k === 'char' || t.k === 'bool');
  function fmtNum(v, t, dec) {
    if (t && t.k === 'char') return String.fromCharCode(v & 255);
    if (t && t.k === 'float') return Number(v).toFixed(dec == null ? 2 : dec);
    if (typeof v === 'number' && !Number.isInteger(v)) return v.toFixed(dec == null ? 2 : dec);
    return String(v);
  }

  /* ------------------------- analyse lexicale ------------------------- */
  const PUNCT = ['<<=', '>>=', '...', '->', '++', '--', '<<', '>>', '<=', '>=', '==', '!=', '&&', '||', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '::',
    '{', '}', '(', ')', '[', ']', ';', ',', '.', '?', ':', '+', '-', '*', '/', '%', '<', '>', '=', '!', '~', '&', '|', '^', '#'];
  function lex(src) {
    const out = []; let i = 0, line = 1, col = 1;
    const defs = {};
    const push = (t, v, extra) => out.push(Object.assign({ t, v, line, col }, extra || {}));
    while (i < src.length) {
      const c = src[i];
      if (c === '\n') { line++; col = 1; i++; continue; }
      if (/\s/.test(c)) { i++; col++; continue; }
      if (src.startsWith('//', i)) { while (i < src.length && src[i] !== '\n') i++; continue; }
      if (src.startsWith('/*', i)) { const j = src.indexOf('*/', i + 2); if (j < 0) throw new CompileError('commentaire /* non fermé', line, col); for (let k = i; k < j; k++) if (src[k] === '\n') line++; i = j + 2; continue; }
      if (c === '#') {                              // directives du préprocesseur
        let j = src.indexOf('\n', i); if (j < 0) j = src.length;
        const d = src.slice(i, j).trim(); i = j;
        let m;
        if ((m = d.match(/^#\s*define\s+([A-Za-z_]\w*)\s*\(/))) throw new CompileError('les macros avec paramètres (#define ' + m[1] + '(…)) ne sont pas gérées : écris une fonction', line, 1);
        if ((m = d.match(/^#\s*define\s+([A-Za-z_]\w*)\s*(.*)$/))) { defs[m[1]] = lex(m[2].replace(/\/\/.*$/, '')).tokens; continue; }
        if (/^#\s*(include|pragma|ifndef|ifdef|endif|if|else|undef)\b/.test(d)) continue;
        throw new CompileError('directive inconnue : ' + d, line, 1);
      }
      if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(src[i + 1]))) {
        const m = src.slice(i).match(/^(0[xX][0-9a-fA-F]+|0[bB][01]+|(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)([uUlLfF]*)/);
        const txt = m[1], suf = m[2].toLowerCase();
        let v, fl = false;
        if (/^0[xX]/.test(txt)) v = parseInt(txt, 16); else if (/^0[bB]/.test(txt)) v = parseInt(txt.slice(2), 2);
        else { v = parseFloat(txt); fl = /[.eE]/.test(txt) || suf.indexOf('f') >= 0; }
        push('num', v, { float: fl }); i += m[0].length; col += m[0].length; continue;
      }
      if (/[A-Za-z_]/.test(c)) {
        const m = src.slice(i).match(/^[A-Za-z_]\w*/)[0];
        if (defs[m]) { for (const tk of defs[m]) out.push(Object.assign({}, tk, { line, col })); }
        else push('id', m);
        i += m.length; col += m.length; continue;
      }
      if (c === '"') {
        let j = i + 1, s = '';
        while (j < src.length && src[j] !== '"') { if (src[j] === '\n') throw new CompileError('chaîne de caractères non fermée (guillemet manquant)', line, col); if (src[j] === '\\') { s += unesc(src[j + 1]); j += 2; } else s += src[j++]; }
        if (j >= src.length) throw new CompileError('chaîne de caractères non fermée', line, col);
        // chaînes adjacentes "a" "b" → "ab"
        if (out.length && out[out.length - 1].t === 'str') out[out.length - 1].v += s; else push('str', s);
        col += j + 1 - i; i = j + 1; continue;
      }
      if (c === "'") {
        let s, j;
        if (src[i + 1] === '\\') { s = unesc(src[i + 2]); j = i + 3; } else { s = src[i + 1]; j = i + 2; }
        if (src[j] !== "'") throw new CompileError('caractère mal écrit : un seul caractère entre apostrophes, ex. \'A\'', line, col);
        push('chr', s.charCodeAt(0)); col += j + 1 - i; i = j + 1; continue;
      }
      const p = PUNCT.find((x) => src.startsWith(x, i));
      if (!p) throw new CompileError('caractère inattendu « ' + c + ' »', line, col);
      push('p', p); i += p.length; col += p.length;
    }
    return { tokens: out, defs };
  }
  function unesc(c) { return { n: '\n', t: '\t', r: '\r', 0: '\0', '\\': '\\', "'": "'", '"': '"' }[c] != null ? { n: '\n', t: '\t', r: '\r', 0: '\0', '\\': '\\', "'": "'", '"': '"' }[c] : c; }

  /* ------------------------- analyse syntaxique ------------------------- */
  function parse(src) {
    const { tokens } = lex(src);
    let i = 0;
    const peek = (k) => tokens[i + (k || 0)];
    const at = (v, k) => { const t = peek(k); return t && (t.t === 'p' || t.t === 'id') && t.v === v; };
    const err = (msg, t) => { t = t || peek() || tokens[tokens.length - 1] || { line: 1, col: 1 }; throw new CompileError(msg, t.line, t.col); };
    const expect = (v, what) => { if (!at(v)) err('« ' + v + ' » attendu' + (what ? ' ' + what : '') + (peek() ? ', trouvé « ' + peek().v + ' »' : ' (fin du programme)')); return tokens[i++]; };
    const ident = () => { const t = peek(); if (!t || t.t !== 'id') err('nom attendu' + (t ? ', trouvé « ' + t.v + ' »' : '')); i++; return t; };
    function isTypeStart(k) {
      const t = peek(k); if (!t || t.t !== 'id') return false;
      if (TYPE_WORDS.has(t.v) || (QUAL.has(t.v))) return true;
      return false;
    }
    function parseType() {
      const start = peek(); const words = []; let isConst = false, isStatic = false;
      while (peek() && peek().t === 'id' && (QUAL.has(peek().v) || TYPE_WORDS.has(peek().v))) {
        const w = tokens[i++].v;
        if (w === 'const' || w === 'constexpr') isConst = true; else if (w === 'static') isStatic = true; else if (w === 'volatile' || w === 'inline' || w === 'extern' || w === 'IRAM_ATTR' || w === 'ICACHE_RAM_ATTR') { /* ignoré */ } else words.push(w);
      }
      let name = words.join(' ');
      if (name === 'unsigned long int' || name === 'long unsigned int' || name === 'long unsigned') name = 'unsigned long';
      if (name === 'long int') name = 'long'; if (name === 'short int') name = 'short'; if (name === 'unsigned int' || name === 'unsigned') name = name;
      if (name === 'signed' || name === 'signed int') name = 'int';
      if (!name) name = 'int';
      const ty = T[name]; if (!ty) err('type inconnu : « ' + name + ' »', start);
      while (at('*')) { i++; if (ty.k === 'char') return { t: T.String, isConst, isStatic, ptr: true }; return { t: ty, isConst, isStatic, arrPtr: true }; }
      if (at('&')) { i++; return { t: ty, isConst, isStatic, ref: true }; }
      return { t: ty, isConst, isStatic, name };
    }
    function program() {
      const globals = [], funcs = {}, objects = [];
      while (i < tokens.length) {
        if (at(';')) { i++; continue; }
        const t = peek();
        if (t.t === 'id' && CLASSES.has(t.v)) { objects.push(objDecl()); continue; }
        if (t.t === 'id' && (t.v === 'struct' || t.v === 'class' || t.v === 'enum' || t.v === 'typedef' || t.v === 'template' || t.v === 'namespace')) err('« ' + t.v + ' » n’est pas géré par le simulateur');
        if (t.t === 'id' && t.v === 'using') { while (i < tokens.length && !at(';')) i++; i++; continue; }
        if (!isTypeStart()) err('déclaration attendue (type, fonction ou variable), trouvé « ' + t.v + ' »');
        const ty = parseType(); const nm = ident();
        if (at('(')) {
          const params = paramsList();
          if (at(';')) { i++; continue; }                 // prototype
          if (funcs[nm.v]) err('la fonction ' + nm.v + '() est définie deux fois', nm);
          funcs[nm.v] = { name: nm.v, ret: ty.t, params, body: block(), line: nm.line };
          continue;
        }
        i--; globals.push(...varDeclRest(ty)); expect(';', 'après la déclaration');
      }
      return { globals, funcs, objects };
    }
    function objDecl() {
      const cls = tokens[i++].v; const decls = [];
      do {
        const nm = ident(); let args = [];
        if (at('(')) { i++; if (!at(')')) { do { args.push(expr()); } while (at(',') && ++i); } expect(')'); }
        decls.push({ cls, name: nm.v, args, line: nm.line });
      } while (at(',') && ++i);
      expect(';', 'après la déclaration de l’objet');
      return decls;
    }
    function paramsList() {
      expect('('); const ps = [];
      if (at('void') && at(')', 1)) { i++; }
      while (!at(')')) {
        const ty = parseType(); let name = null, arr = false;
        if (peek() && peek().t === 'id') name = tokens[i++].v;
        if (at('[')) { i++; if (!at(']')) expr(); expect(']'); arr = true; }
        ps.push({ t: ty.t, name, arr: arr || !!ty.arrPtr, ref: ty.ref });
        if (at(',')) i++; else break;
      }
      expect(')', 'pour fermer la liste des paramètres');
      return ps;
    }
    function varDeclRest(ty) {
      if (ty.arrPtr) err('les pointeurs ne sont pas gérés par le simulateur : utilise un tableau ou une String');
      const out = [];
      do {
        const nm = ident(); const d = { k: 'var', name: nm.v, t: ty.t, isConst: ty.isConst, isStatic: ty.isStatic, line: nm.line, init: null, size: null, arr: false };
        if (at('[')) { i++; d.arr = true; if (!at(']')) d.size = expr(); expect(']', 'pour fermer la taille du tableau'); }
        if (at('=')) {
          i++;
          if (at('{')) { i++; d.list = []; while (!at('}')) { d.list.push(assign()); if (at(',')) i++; else break; } expect('}'); }
          else d.init = assign();
        } else if (at('(') && !d.arr) { i++; d.init = expr(); expect(')'); }
        if (d.arr && !d.size && !d.list && !(d.init && d.init.k === 'str')) err('taille du tableau ' + nm.v + '[] manquante', nm);
        out.push(d);
      } while (at(',') && ++i);
      return out;
    }
    function block() {
      expect('{', 'pour ouvrir le bloc'); const body = [];
      while (!at('}')) { if (i >= tokens.length) err('« } » manquant : un bloc n’est pas fermé'); body.push(stmt()); }
      i++; return { k: 'block', body };
    }
    function stmt() {
      const t = peek(); if (!t) err('instruction attendue');
      const line = t.line;
      if (at('{')) return block();
      if (at(';')) { i++; return { k: 'empty', line }; }
      if (t.t === 'id') {
        switch (t.v) {
          case 'if': { i++; expect('(', 'après if'); const c = expr(); expect(')', 'pour fermer la condition du if'); const th = stmt(); let el = null; if (at('else')) { i++; el = stmt(); } return { k: 'if', c, th, el, line }; }
          case 'while': { i++; expect('(', 'après while'); const c = expr(); expect(')', 'pour fermer la condition du while'); return { k: 'while', c, body: stmt(), line }; }
          case 'do': { i++; const body = stmt(); if (!at('while')) err('« while » attendu après le bloc do'); i++; expect('('); const c = expr(); expect(')'); expect(';', 'après do…while'); return { k: 'do', c, body, line }; }
          case 'for': {
            i++; expect('(', 'après for'); let init = null;
            if (!at(';')) { if (isTypeStart()) { const ty = parseType(); init = { k: 'decl', vars: varDeclRest(ty), line }; } else init = { k: 'expr', e: expr(), line }; }
            expect(';', 'dans for (… ; … ; …)'); const c = at(';') ? null : expr(); expect(';', 'dans for (… ; … ; …)');
            const step = at(')') ? null : expr(); expect(')', 'pour fermer le for'); return { k: 'for', init, c, step, body: stmt(), line };
          }
          case 'switch': {
            i++; expect('('); const e = expr(); expect(')'); expect('{'); const cases = [];
            while (!at('}')) {
              if (at('case')) { i++; const v = expr(); expect(':', 'après case'); cases.push({ v, body: [] }); }
              else if (at('default')) { i++; expect(':', 'après default'); cases.push({ v: null, body: [] }); }
              else { if (!cases.length) err('« case » attendu dans le switch'); cases[cases.length - 1].body.push(stmt()); }
            }
            i++; return { k: 'switch', e, cases, line };
          }
          case 'break': i++; expect(';', 'après break'); return { k: 'break', line };
          case 'continue': i++; expect(';', 'après continue'); return { k: 'continue', line };
          case 'return': { i++; const e = at(';') ? null : expr(); expect(';', 'après return'); return { k: 'return', e, line }; }
          case 'else': err('« else » sans « if » correspondant (accolade ou point-virgule mal placé ?)');
        }
        if (isTypeStart() && !(peek(1) && peek(1).t === 'p' && peek(1).v === '(' && !TYPE_WORDS.has(t.v))) {
          if (!(t.v === 'String' && at('(', 1))) { const ty = parseType(); const vars = varDeclRest(ty); expect(';', 'après la déclaration'); return { k: 'decl', vars, line }; }
        }
        if (CLASSES.has(t.v)) err('déclare les objets (' + t.v + ') en dehors des fonctions, en haut du programme');
      }
      const e = expr(); expect(';', 'à la fin de l’instruction'); return { k: 'expr', e, line };
    }
    // expressions (priorité croissante)
    function expr() { let e = assign(); while (at(',')) { i++; e = { k: 'seq', a: e, b: assign(), line: e.line }; } return e; }
    const ASG = ['=', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '<<=', '>>='];
    function assign() {
      const l = cond();
      if (peek() && peek().t === 'p' && ASG.indexOf(peek().v) >= 0) {
        const op = tokens[i++].v; const r = assign();
        if (!(l.k === 'id' || l.k === 'index')) err('on ne peut affecter qu’à une variable ou une case de tableau');
        return { k: 'asg', op, l, r, line: l.line };
      }
      return l;
    }
    function cond() { const c = bin(0); if (at('?')) { i++; const a = assign(); expect(':', 'dans l’opérateur ? :'); const b = assign(); return { k: 'tern', c, a, b, line: c.line }; } return c; }
    const LEVELS = [['||'], ['&&'], ['|'], ['^'], ['&'], ['==', '!='], ['<', '>', '<=', '>='], ['<<', '>>'], ['+', '-'], ['*', '/', '%']];
    function bin(lv) {
      if (lv >= LEVELS.length) return unary();
      let l = bin(lv + 1);
      while (peek() && peek().t === 'p' && LEVELS[lv].indexOf(peek().v) >= 0) { const op = tokens[i++].v; const r = bin(lv + 1); l = { k: 'bin', op, l, r, line: l.line }; }
      return l;
    }
    function unary() {
      const t = peek(); if (!t) err('expression attendue');
      if (t.t === 'p' && ['!', '-', '+', '~'].indexOf(t.v) >= 0) { i++; return { k: 'un', op: t.v, e: unary(), line: t.line }; }
      if (t.t === 'p' && (t.v === '++' || t.v === '--')) { i++; const e = unary(); return { k: 'pre', op: t.v, e, line: t.line }; }
      if (t.t === 'p' && t.v === '&') { i++; return unary(); }     // &variable : ignoré (passage par adresse simplifié)
      if (t.t === 'p' && t.v === '(' && isTypeStart(1)) {         // conversion (int) x
        let k = 1; while (peek(k) && peek(k).t === 'id') k++;
        if (at(')', k) || (at('*', k) && at(')', k + 1))) { i++; const ty = parseType(); expect(')'); return { k: 'cast', t: ty.t, e: unary(), line: t.line }; }
      }
      if (t.t === 'id' && t.v === 'sizeof') { i++; expect('('); let ty = null, e = null; if (isTypeStart()) ty = parseType().t; else e = expr(); expect(')'); return { k: 'sizeof', t: ty, e, line: t.line }; }
      return postfix(primary());
    }
    function primary() {
      const t = tokens[i++]; if (!t) err('expression attendue');
      if (t.t === 'num') return { k: 'num', v: t.v, float: t.float, line: t.line };
      if (t.t === 'str') return { k: 'str', v: t.v, line: t.line };
      if (t.t === 'chr') return { k: 'chr', v: t.v, line: t.line };
      if (t.t === 'p' && t.v === '(') { const e = expr(); expect(')', 'pour fermer la parenthèse'); return e; }
      if (t.t === 'id') {
        if (t.v === 'true' || t.v === 'false') return { k: 'bool', v: t.v === 'true' ? 1 : 0, line: t.line };
        if (t.v === 'String' && at('(')) { i++; const args = []; if (!at(')')) { do { args.push(assign()); } while (at(',') && ++i); } expect(')'); return { k: 'call', name: 'String', args, line: t.line }; }
        if (TYPE_WORDS.has(t.v) && at('(')) { i++; const e = expr(); expect(')'); return { k: 'cast', t: T[t.v], e, line: t.line }; }   // int(x), float(x)
        return { k: 'id', name: t.v, line: t.line };
      }
      err('expression attendue, trouvé « ' + t.v + ' »', t);
    }
    function postfix(e) {
      for (;;) {
        if (at('(')) {
          i++; const args = []; if (!at(')')) { do { args.push(assign()); } while (at(',') && ++i); } expect(')', 'pour fermer l’appel de fonction');
          if (e.k === 'id') e = { k: 'call', name: e.name, args, line: e.line };
          else if (e.k === 'member') e = { k: 'mcall', obj: e.obj, name: e.name, args, line: e.line };
          else err('appel de fonction invalide');
        } else if (at('[')) { i++; const ix = expr(); expect(']'); e = { k: 'index', a: e, i: ix, line: e.line }; }
        else if (at('.') || at('->')) { i++; const nm = ident(); e = { k: 'member', obj: e, name: nm.v, line: e.line }; }
        else if (at('++') || at('--')) { const op = tokens[i++].v; e = { k: 'post', op, e, line: e.line }; }
        else if (at('::')) { i++; const nm = ident(); e = { k: 'id', name: e.name + '::' + nm.v, line: e.line }; }
        else return e;
      }
    }
    const prog = program();
    if (!prog.funcs.setup) throw new CompileError('il manque la fonction « void setup() »', 1, 1);
    if (!prog.funcs.loop) throw new CompileError('il manque la fonction « void loop() »', 1, 1);
    return prog;
  }

  /* ------------------------- exécution ------------------------- */
  const BRK = { s: 'break' }, CNT = { s: 'continue' };
  class Env { constructor(parent) { this.p = parent; this.v = new Map(); } find(n) { let e = this; while (e) { if (e.v.has(n)) return e.v.get(n); e = e.p; } return null; } }
  /* host : {
       constants: {NAME: [value, type]},
       call(name, args, vm, line)  → valeur (ou générateur) ; args : [{v, t}] ; renvoie undefined si inconnue
       method(obj, name, args, vm, line), newObject(cls, name, args) , cost(µs) / sleep(µs) générateurs fournis par le VM */
  class VM {
    constructor(prog, host) {
      this.prog = prog; this.host = host; this.G = new Env(null); this.statics = new Map(); this.steps = 0; this.objs = {};
      this.depth = 0;
    }
    *start() {
      for (const objs of this.prog.objects) for (const o of objs) { const args = []; for (const a of o.args) args.push(yield* this.ev(a, this.G)); this.objs[o.name] = this.host.newObject(o.cls, o.name, args, this, o.line); }
      for (const d of this.prog.globals) yield* this.declare(d, this.G);
      yield* this.callUser('setup', [], 0);
      // l'appel de loop() lui-même prend du temps : même vide, la boucle fait avancer l'horloge
      for (;;) { yield* this.tick(this.prog.funcs.loop.line); yield* this.callUser('loop', [], 0); }
    }
    *declare(d, env) {
      if (d.isStatic && env !== this.G) { const key = d.line + ':' + d.name; if (this.statics.has(key)) { env.v.set(d.name, this.statics.get(key)); return; } }
      let slot;
      if (d.arr) {
        let n = d.size ? coerce(yield* this.val(d.size, env), T.int) : 0;
        if (d.t.k === 'char') {                       // tableau de caractères = texte
          let s = ''; if (d.init) s = String(yield* this.val(d.init, env)); slot = { t: T.String, v: s, char: n };
        } else {
          const vals = [];
          if (d.list) for (const e of d.list) vals.push(coerce(yield* this.val(e, env), d.t));
          if (!d.size) n = vals.length; if (n > 10000) throw new RunError('tableau trop grand (' + n + ' cases)', d.line);
          if (vals.length > n) throw new RunError('trop de valeurs pour le tableau ' + d.name + '[' + n + ']', d.line);
          while (vals.length < n) vals.push(d.t.k === 'String' ? '' : 0);
          slot = { t: d.t, v: vals, arr: true, isConst: d.isConst };
        }
      } else {
        const t = d.t.k === 'auto' ? null : d.t;
        let v = d.init ? yield* this.val(d.init, env) : (d.t.k === 'String' ? '' : 0);
        const ty = t || this.typeOf(d.init, env) || T.int;
        slot = { t: ty, v: coerce(v, ty), isConst: d.isConst };
      }
      env.v.set(d.name, slot);
      if (d.isStatic && env !== this.G) this.statics.set(d.line + ':' + d.name, slot);
    }
    *tick(line) { this.steps++; this.line = line; yield* this.host.cost(this, line); }
    *callUser(name, args, line) {
      const f = this.prog.funcs[name];
      if (++this.depth > 200) throw new RunError('récursion trop profonde dans ' + name + '() (pile pleine)', line);
      const env = new Env(this.G);
      if (args.length !== f.params.length) throw new RunError(name + '() attend ' + f.params.length + ' paramètre(s), ' + args.length + ' donné(s)', line);
      f.params.forEach((p, k) => { const a = args[k]; env.v.set(p.name || '_' + k, p.arr || p.ref ? a.slot || { t: p.t, v: a.v } : { t: p.t, v: coerce(a.v, p.t) }); });
      let r;
      try { r = yield* this.block(f.body, env); } finally { this.depth--; }
      if (r && r.ret !== undefined) return f.ret.k === 'void' ? undefined : coerce(r.ret, f.ret);
      return f.ret.k === 'void' ? undefined : 0;
    }
    *block(b, env) {
      const e = new Env(env);
      for (const s of b.body) { const r = yield* this.exec(s, e); if (r) return r; }
      return null;
    }
    *exec(s, env) {
      switch (s.k) {
        case 'block': return yield* this.block(s, env);
        case 'empty': return null;
        case 'decl': yield* this.tick(s.line); for (const d of s.vars) yield* this.declare(d, env); return null;
        case 'expr': yield* this.tick(s.line); yield* this.ev(s.e, env); return null;
        case 'if': yield* this.tick(s.line); if (truthy(yield* this.val(s.c, env))) return yield* this.exec(s.th, env); return s.el ? yield* this.exec(s.el, env) : null;
        case 'while': for (;;) { yield* this.tick(s.line); if (!truthy(yield* this.val(s.c, env))) return null; const r = yield* this.exec(s.body, env); if (r === BRK) return null; if (r && r !== CNT) return r; }
        case 'do': for (;;) { const r = yield* this.exec(s.body, env); if (r === BRK) return null; if (r && r !== CNT) return r; yield* this.tick(s.line); if (!truthy(yield* this.val(s.c, env))) return null; }
        case 'for': {
          const fe = new Env(env);
          if (s.init) yield* this.exec(s.init, fe);
          for (;;) {
            yield* this.tick(s.line);
            if (s.c && !truthy(yield* this.val(s.c, fe))) return null;
            const r = yield* this.exec(s.body, fe); if (r === BRK) return null; if (r && r !== CNT) return r;
            if (s.step) yield* this.ev(s.step, fe);
          }
        }
        case 'switch': {
          yield* this.tick(s.line); const v = yield* this.val(s.e, env); let on = false;
          for (let pass = 0; pass < 2 && !on; pass++) {
            for (const c of s.cases) {
              if (!on) { if (pass === 0 && c.v && (yield* this.val(c.v, env)) === v) on = true; else if (pass === 1 && !c.v) on = true; }
              if (!on) continue;
              for (const st of c.body) { const r = yield* this.exec(st, env); if (r === BRK) return null; if (r) return r; }
            }
          }
          return null;
        }
        case 'break': return BRK;
        case 'continue': return CNT;
        case 'return': yield* this.tick(s.line); return { ret: s.e ? yield* this.val(s.e, env) : 0 };
      }
      throw new RunError('instruction inconnue', s.line);
    }
    // type statique d'une expression (pour la division entière, l'affichage des char…)
    typeOf(e, env) {
      if (!e) return T.int;
      switch (e.k) {
        case 'num': return e.float ? T.double : (e.v > 2147483647 ? T['unsigned long'] : T.int);
        case 'chr': return T.char; case 'str': return T.String; case 'bool': return T.bool;
        case 'id': { const s = env.find(e.name); if (s) return s.t; const c = this.host.constants[e.name]; return c ? c[1] : T.int; }
        case 'index': { const t = this.typeOf(e.a, env); return t.k === 'String' && !this.isArr(e.a, env) ? T.char : t; }
        case 'cast': return e.t;
        case 'asg': return this.typeOf(e.l, env);
        case 'tern': { const a = this.typeOf(e.a, env), b = this.typeOf(e.b, env); return a.k === 'float' || b.k === 'float' ? T.double : a; }
        case 'un': return e.op === '!' ? T.bool : this.typeOf(e.e, env).k === 'float' ? T.double : T.int;
        case 'pre': case 'post': return this.typeOf(e.e, env);
        case 'seq': return this.typeOf(e.b, env);
        case 'sizeof': return T.int;
        case 'bin': {
          if (['==', '!=', '<', '>', '<=', '>=', '&&', '||'].indexOf(e.op) >= 0) return T.bool;
          const a = this.typeOf(e.l, env), b = this.typeOf(e.r, env);
          if (e.op === '+' && (a.k === 'String' || b.k === 'String')) return T.String;
          if (a.k === 'float' || b.k === 'float') return T.double;
          if ((a.k === 'int' && !a.s) || (b.k === 'int' && !b.s)) return a.bits >= 32 || b.bits >= 32 ? T['unsigned long'] : T.int;
          return T.int;
        }
        case 'call': {
          if (this.prog.funcs[e.name]) return this.prog.funcs[e.name].ret;
          return (this.host.types && this.host.types[e.name]) || T.int;
        }
        case 'mcall': return (this.host.mtypes && this.host.mtypes[e.name]) || T.int;
      }
      return T.int;
    }
    isArr(e, env) { if (e.k !== 'id') return false; const s = env.find(e.name); return !!(s && s.arr); }
    *val(e, env) { return yield* this.ev(e, env); }
    *ev(e, env) {
      switch (e.k) {
        case 'num': case 'chr': case 'bool': return e.v;
        case 'str': return e.v;
        case 'id': {
          const s = env.find(e.name);
          if (s) return s.arr ? s.v : s.v;
          if (this.objs[e.name]) return this.objs[e.name];
          const c = this.host.constants[e.name]; if (c) return c[0];
          if (this.prog.funcs[e.name]) return { fn: e.name };
          throw new RunError('« ' + e.name + ' » n’est pas déclaré (faute de frappe ? variable déclarée dans une autre fonction ?)', e.line);
        }
        case 'index': {
          const a = yield* this.ev(e.a, env); const ix = coerce(yield* this.val(e.i, env), T.int);
          if (typeof a === 'string') { if (ix < 0 || ix >= a.length + 1) return 0; return a.charCodeAt(ix) || 0; }
          if (!Array.isArray(a)) throw new RunError('ce n’est pas un tableau', e.line);
          if (ix < 0 || ix >= a.length) throw new RunError('indice ' + ix + ' hors du tableau (taille ' + a.length + ')', e.line);
          return a[ix];
        }
        case 'cast': { const v = yield* this.val(e.e, env); return e.t.k === 'String' ? coerce(v, e.t) : coerce(v, e.t); }
        case 'sizeof': { if (e.t) return e.t.k === 'int' ? Math.ceil(e.t.bits / 8) : e.t.k === 'float' ? 4 : 1; if (e.e.k === 'id') { const s = env.find(e.e.name); if (s && s.arr) return s.v.length * (s.t.k === 'int' ? Math.ceil(s.t.bits / 8) : 4); } return 4; }
        case 'seq': yield* this.ev(e.a, env); return yield* this.ev(e.b, env);
        case 'tern': return truthy(yield* this.val(e.c, env)) ? yield* this.val(e.a, env) : yield* this.val(e.b, env);
        case 'un': {
          const v = yield* this.val(e.e, env);
          if (e.op === '!') return truthy(v) ? 0 : 1;
          if (e.op === '-') return -v; if (e.op === '+') return +v; return coerce(~v, T.int);
        }
        case 'pre': case 'post': {
          const ref = yield* this.ref(e.e, env); const old = ref.get(); const nv = coerce(old + (e.op === '++' ? 1 : -1), ref.t);
          ref.set(nv); return e.k === 'pre' ? nv : old;
        }
        case 'asg': {
          const ref = yield* this.ref(e.l, env);
          if (ref.isConst) throw new RunError('« ' + (e.l.name || 'cette variable') + ' » est déclarée const : on ne peut pas la modifier', e.line);
          let v = yield* this.val(e.r, env);
          if (e.op !== '=') v = this.arith(e.op.slice(0, -1), ref.get(), v, ref.t, this.typeOf(e.r, env), e.line);
          if (ref.t.k === 'String' && typeof v !== 'string') v = this.typeOf(e.r, env).k === 'char' ? String.fromCharCode(v) : fmtNum(v, this.typeOf(e.r, env));
          v = coerce(v, ref.t); ref.set(v); return v;
        }
        case 'bin': {
          if (e.op === '&&') return truthy(yield* this.val(e.l, env)) && truthy(yield* this.val(e.r, env)) ? 1 : 0;
          if (e.op === '||') return truthy(yield* this.val(e.l, env)) || truthy(yield* this.val(e.r, env)) ? 1 : 0;
          const a = yield* this.val(e.l, env), b = yield* this.val(e.r, env);
          return this.arith(e.op, a, b, this.typeOf(e.l, env), this.typeOf(e.r, env), e.line);
        }
        case 'call': return yield* this.call(e, env);
        case 'mcall': {
          const obj = e.obj.k === 'id' && !env.find(e.obj.name) && !this.objs[e.obj.name] ? { builtin: e.obj.name } : yield* this.ev(e.obj, env);
          const args = []; for (const a of e.args) args.push({ v: yield* this.val(a, env), t: this.typeOf(a, env) });
          if (typeof obj === 'string') return this.strMethod(obj, e, args, env);
          const r = this.host.method(obj, e.name, args, this, e.line);
          if (r && typeof r.next === 'function') return yield* r;
          return r;
        }
        case 'member': throw new RunError('accès « .' + e.name + ' » sans appel de fonction : il manque des parenthèses ?', e.line);
      }
      throw new RunError('expression inconnue', e.line);
    }
    strMethod(s, e, args, env) {
      const a = args.map((x) => x.v);
      switch (e.name) {
        case 'length': return s.length;
        case 'toInt': return parseInt(s, 10) || 0;
        case 'toFloat': case 'toDouble': return parseFloat(s) || 0;
        case 'equals': return s === String(a[0]) ? 1 : 0;
        case 'equalsIgnoreCase': return s.toLowerCase() === String(a[0]).toLowerCase() ? 1 : 0;
        case 'indexOf': return s.indexOf(typeof a[0] === 'number' ? String.fromCharCode(a[0]) : a[0]);
        case 'substring': return s.substring(a[0], a[1] == null ? s.length : a[1]);
        case 'charAt': return s.charCodeAt(a[0]) || 0;
        case 'startsWith': return s.startsWith(a[0]) ? 1 : 0;
        case 'endsWith': return s.endsWith(a[0]) ? 1 : 0;
        case 'c_str': return s;
        case 'trim': case 'toUpperCase': case 'toLowerCase': {
          const ref = e.obj.k === 'id' && env.find(e.obj.name);
          const r = e.name === 'trim' ? s.trim() : e.name === 'toUpperCase' ? s.toUpperCase() : s.toLowerCase();
          if (ref) ref.v = r; return undefined;
        }
      }
      throw new RunError('méthode String inconnue : ' + e.name + '()', e.line);
    }
    arith(op, a, b, ta, tb, line) {
      if (op === '+' && (typeof a === 'string' || typeof b === 'string' || (ta && ta.k === 'String') || (tb && tb.k === 'String'))) {
        const sa = typeof a === 'string' ? a : fmtNum(a, ta), sb = typeof b === 'string' ? b : fmtNum(b, tb);
        return sa + sb;
      }
      if ((op === '==' || op === '!=') && (typeof a === 'string' || typeof b === 'string')) { const eq = String(a) === (typeof b === 'number' && tb && tb.k === 'char' ? String.fromCharCode(b) : String(b)); return (op === '==') === eq ? 1 : 0; }
      const intOp = isIntT(ta) && isIntT(tb);
      const uns = intOp && ((ta.k === 'int' && !ta.s && ta.bits >= 32) || (tb.k === 'int' && !tb.s && tb.bits >= 32));
      switch (op) {
        case '+': return intOp ? (uns ? (a + b) >>> 0 : coerce(a + b, T.int)) : a + b;
        case '-': return intOp ? (uns ? (a - b) >>> 0 : coerce(a - b, T.int)) : a - b;
        case '*': return intOp ? (uns ? Number((BigInt(a >>> 0) * BigInt(b >>> 0)) & 0xffffffffn) : Math.imul(a, b)) : a * b;
        case '/': if (intOp) { if (b === 0) throw new RunError('division entière par zéro', line); return uns ? Math.trunc((a >>> 0) / (b >>> 0)) : coerce(Math.trunc(a / b), T.int); } return a / b;
        case '%': if (b === 0) throw new RunError('modulo par zéro', line); if (!intOp) throw new RunError('l’opérateur % ne s’applique qu’à des entiers (utilise fmod pour des float)', line); return a % b;
        case '<<': return coerce(a << b, uns ? T['unsigned long'] : T.int);
        case '>>': return uns ? (a >>> 0) >>> b : a >> b;
        case '&': return uns ? (a & b) >>> 0 : a & b; case '|': return uns ? (a | b) >>> 0 : a | b; case '^': return uns ? (a ^ b) >>> 0 : a ^ b;
        case '==': return a === b ? 1 : 0; case '!=': return a !== b ? 1 : 0;
        case '<': return a < b ? 1 : 0; case '>': return a > b ? 1 : 0; case '<=': return a <= b ? 1 : 0; case '>=': return a >= b ? 1 : 0;
      }
      throw new RunError('opérateur inconnu ' + op, line);
    }
    *ref(e, env) {
      if (e.k === 'id') {
        const s = env.find(e.name);
        if (!s) { if (this.host.constants[e.name]) throw new RunError('« ' + e.name + ' » est une constante prédéfinie : on ne peut pas la modifier', e.line); throw new RunError('« ' + e.name + ' » n’est pas déclaré', e.line); }
        if (s.arr) throw new RunError('on ne peut pas affecter un tableau entier', e.line);
        return { t: s.t, isConst: s.isConst, get: () => s.v, set: (v) => { s.v = v; } };
      }
      if (e.k === 'index') {
        if (e.a.k !== 'id') throw new RunError('tableau attendu', e.line);
        const s = env.find(e.a.name); if (!s) throw new RunError('« ' + e.a.name + ' » n’est pas déclaré', e.line);
        const ix = coerce(yield* this.val(e.i, env), T.int);
        if (s.char != null || (!s.arr && s.t.k === 'String')) return { t: T.char, get: () => s.v.charCodeAt(ix) || 0, set: (v) => { const a = s.v.padEnd(ix, ' ').split(''); a[ix] = String.fromCharCode(v & 255); s.v = a.join('').replace(/\0.*$/, ''); } };
        if (ix < 0 || ix >= s.v.length) throw new RunError('indice ' + ix + ' hors du tableau ' + e.a.name + '[' + s.v.length + ']', e.line);
        return { t: s.t, isConst: s.isConst, get: () => s.v[ix], set: (v) => { s.v[ix] = v; } };
      }
      throw new RunError('affectation impossible', e.line);
    }
    *call(e, env) {
      if (this.prog.funcs[e.name]) {
        const f = this.prog.funcs[e.name]; const args = [];
        for (let k = 0; k < e.args.length; k++) {
          const a = e.args[k], p = f.params[k];
          if (p && (p.arr || p.ref) && a.k === 'id') { const s = env.find(a.name); if (s) { args.push({ v: s.v, slot: s }); continue; } }
          args.push({ v: yield* this.val(a, env) });
        }
        yield* this.tick(e.line);
        return yield* this.callUser(e.name, args, e.line);
      }
      const args = []; for (const a of e.args) {
        if (a.k === 'id' && this.prog.funcs[a.name] && !env.find(a.name)) { args.push({ v: { fn: a.name }, t: T.int }); continue; }
        args.push({ v: yield* this.val(a, env), t: this.typeOf(a, env), node: a });
      }
      if (e.name === 'String') return args.length ? strCtor(args) : '';
      const r = this.host.call(e.name, args, this, e.line, env);
      if (r === undefined && !(this.host.fns && this.host.fns.has(e.name))) throw new RunError('fonction inconnue : ' + e.name + '() — vérifie l’orthographe et les majuscules', e.line);
      if (r && typeof r.next === 'function') return yield* r;
      return r;
    }
  }
  function truthy(v) { return typeof v === 'string' ? true : !!v; }
  function strCtor(args) {
    const a = args[0];
    if (typeof a.v === 'string') return a.v;
    if (a.t && a.t.k === 'char') return String.fromCharCode(a.v);
    if (args[1]) { const b = args[1].v; if (a.t && a.t.k === 'float') return Number(a.v).toFixed(b); return Math.trunc(a.v).toString(b).toUpperCase(); }
    return fmtNum(a.v, a.t);
  }
  // printf / sprintf (sous-ensemble)
  function format(fmt, args) {
    let k = 0;
    return String(fmt).replace(/%([-+0 #]*)(\d*)(?:\.(\d+))?(l{0,2}|h)?([diuxXfcsFeg%])/g, (m, fl, w, p, len, c) => {
      if (c === '%') return '%';
      const a = args[k++]; if (!a) return '';
      let s;
      if (c === 'd' || c === 'i' || c === 'u') s = String(Math.trunc(a.v));
      else if (c === 'x' || c === 'X') { s = (Math.trunc(a.v) >>> 0).toString(16); if (c === 'X') s = s.toUpperCase(); }
      else if (c === 'f' || c === 'F' || c === 'e' || c === 'g') s = Number(a.v).toFixed(p == null ? 6 : +p);
      else if (c === 'c') s = typeof a.v === 'string' ? a.v[0] : String.fromCharCode(a.v);
      else s = typeof a.v === 'string' ? a.v : String(a.v);
      if (w) s = fl.indexOf('-') >= 0 ? s.padEnd(+w) : s.padStart(+w, fl.indexOf('0') >= 0 && c !== 's' ? '0' : ' ');
      return s;
    });
  }
  function compile(src) { return parse(String(src || '')); }
  return { compile, VM, T, CompileError, RunError, coerce, fmtNum, format, strCtor, truthy };
});
