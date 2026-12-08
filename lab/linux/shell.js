/* =====================================================================
   Serveur Linux simulé — 1/6 : le shell Bash.
   Analyse d'une ligne ou d'un script (; && || | redirections, guillemets,
   variables, $( ), $(( )), globs, here-documents), interpréteur (if, for,
   while, until, case, fonctions), horloge simulée, liens symboliques,
   umask et bit setgid, invites interactives (mots de passe), éditeur nano,
   commandes texte (sed, tee, find, tar, date, awk, tr…).
   Étend TermSim (lab/term.js) : les exercices d'origine restent valides.
   ===================================================================== */
(function (root, f) {
  if (typeof module === 'object' && module.exports) module.exports = f(require('../term.js'));
  else f(root.TermCore);
})(typeof window !== 'undefined' ? window : globalThis, function (TC) {
  'use strict';
  const P = TC.TermSim.prototype;
  const INIT = TC.INIT = TC.INIT || [];
  const T0 = Date.UTC(2026, 11, 7, 8, 30, 0) / 1000;          // lundi 7 décembre 2026, 08:30 (heure locale simulée)
  const MOIS = ['janv.', 'févr.', 'mars', 'avril', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const JOURS = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'];
  const PATH_DIRS = ['/usr/local/sbin', '/usr/local/bin', '/usr/sbin', '/usr/bin', '/sbin', '/bin'];
  const p2 = (n) => String(n).padStart(2, '0');
  const clone = (o) => JSON.parse(JSON.stringify(o));

  /* ------------------------------------------------------------------
     État étendu (créé à la première utilisation, sauvegardé avec la machine)
     ------------------------------------------------------------------ */
  Object.defineProperty(P, 'sys', {
    configurable: true,
    get() {
      if (!this._sys) {
        const sys = this._sys = { v: 1, clock: T0, env: {}, funcs: {}, umask: {}, sess: [], ask: null, edit: null, cont: null, journal: [], pid: 1200, lastCode: 0, oldpwd: null };
        for (const fn of INIT) fn(this, sys);
      }
      return this._sys;
    },
    set(v) { this._sys = v; },
  });
  const snap0 = P.snapshot, rest0 = P.restore;
  P.snapshot = function () {
    const s = snap0.call(this);
    s.users = clone(this.users); s.groups = clone(this.groups);
    s._sys = clone(Object.assign({}, this.sys, { ask: null, cont: null, edit: null, sess: [] }));
    return s;
  };
  P.restore = function (s) {
    if (!s) return;
    this._sys = null;
    rest0.call(this, s);
    if (!s._sys) this._sys = null;
  };
  // copie indépendante (pour vérifier sans toucher à la machine de l'élève)
  P.clone = function () { const t = new TC.TermSim(); t.restore(this.snapshot()); t.net = clone(this.net); return t; };

  /* ---------------- horloge ---------------- */
  P.now = function () { return this.sys.clock; };
  P.tick = function (s) { this.sys.clock += s; };
  const D = (ts) => new Date(ts * 1000);
  TC.fmt = {
    log: (ts) => { const d = D(ts); return MON[d.getUTCMonth()] + ' ' + String(d.getUTCDate()).padStart(2, ' ') + ' ' + p2(d.getUTCHours()) + ':' + p2(d.getUTCMinutes()) + ':' + p2(d.getUTCSeconds()); },
    ls: (ts) => { const d = D(ts); return MOIS[d.getUTCMonth()].padEnd(5) + ' ' + String(d.getUTCDate()).padStart(2, ' ') + ' ' + p2(d.getUTCHours()) + ':' + p2(d.getUTCMinutes()); },
    date: (ts) => { const d = D(ts); return JOURS[d.getUTCDay()] + ' ' + p2(d.getUTCDate()) + ' ' + MOIS[d.getUTCMonth()] + ' ' + d.getUTCFullYear() + ' ' + p2(d.getUTCHours()) + ':' + p2(d.getUTCMinutes()) + ':' + p2(d.getUTCSeconds()) + ' CET'; },
    ymd: (ts) => { const d = D(ts); return d.getUTCFullYear() + p2(d.getUTCMonth() + 1) + p2(d.getUTCDate()); },
    iso: (ts) => { const d = D(ts); return d.getUTCFullYear() + '-' + p2(d.getUTCMonth() + 1) + '-' + p2(d.getUTCDate()) + ' ' + p2(d.getUTCHours()) + ':' + p2(d.getUTCMinutes()) + ':' + p2(d.getUTCSeconds()); },
  };
  function strftime(fmt, ts) {
    const d = D(ts);
    return fmt.replace(/%([a-zA-Z%])/g, (m, c) => {
      switch (c) {
        case 'Y': return String(d.getUTCFullYear()); case 'y': return p2(d.getUTCFullYear() % 100);
        case 'm': return p2(d.getUTCMonth() + 1); case 'd': return p2(d.getUTCDate()); case 'e': return String(d.getUTCDate()).padStart(2, ' ');
        case 'H': return p2(d.getUTCHours()); case 'M': return p2(d.getUTCMinutes()); case 'S': return p2(d.getUTCSeconds());
        case 'F': return d.getUTCFullYear() + '-' + p2(d.getUTCMonth() + 1) + '-' + p2(d.getUTCDate());
        case 'T': return p2(d.getUTCHours()) + ':' + p2(d.getUTCMinutes()) + ':' + p2(d.getUTCSeconds());
        case 'R': return p2(d.getUTCHours()) + ':' + p2(d.getUTCMinutes());
        case 'A': return ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'][d.getUTCDay()];
        case 'a': return JOURS[d.getUTCDay()]; case 'u': return String(d.getUTCDay() || 7); case 'w': return String(d.getUTCDay());
        case 'B': return ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'][d.getUTCMonth()];
        case 'b': return MOIS[d.getUTCMonth()]; case 's': return String(ts); case 'Z': return 'CET'; case 'z': return '+0100'; case '%': return '%';
        default: return m;
      }
    });
  }
  TC.strftime = strftime;
  // dates en anglais (journaux, dig, ssh…)
  TC.strftimeEn = (fmt, ts) => { const d = D(ts); return strftime(fmt.replace(/%a/g, ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getUTCDay()]).replace(/%b/g, MON[d.getUTCMonth()]), ts); };

  /* ------------------------------------------------------------------
     Système de fichiers : liens symboliques, umask, setgid, sticky, mtime
     ------------------------------------------------------------------ */
  function norm(p) { const out = []; for (const x of p.split('/')) { if (!x || x === '.') continue; if (x === '..') out.pop(); else out.push(x); } return '/' + out.join('/'); }
  TC.norm = norm;
  P.lookup = function (p, nofollowLast) {
    this.sys;                                              // initialisation paresseuse
    let parts = this.abs(p).split('/').filter(Boolean);
    let n = this.fs; let cur = []; let hops = 0;
    for (let i = 0; i < parts.length; i++) {
      if (!n || n.t !== 'd') return null;
      const c = n.ch[parts[i]]; if (!c) return null;
      const last = i === parts.length - 1;
      if (c.t === 'l' && !(last && nofollowLast)) {
        if (++hops > 20) return null;
        const tgt = c.target.startsWith('/') ? c.target : '/' + cur.join('/') + '/' + c.target;
        parts = norm(tgt).split('/').filter(Boolean).concat(parts.slice(i + 1)); i = -1; n = this.fs; cur = []; continue;
      }
      cur.push(parts[i]); n = c;
    }
    return { n, path: '/' + cur.join('/') };
  };
  P.node = function (p) { const r = this.lookup(p); return r ? r.n : null; };
  P.lnode = function (p) { const r = this.lookup(p, true); return r ? r.n : null; };
  P.parent = function (p) {
    const a = this.abs(p); const i = a.lastIndexOf('/');
    return { dir: this.node(a.slice(0, i) || '/'), name: a.slice(i + 1), path: a };
  };
  P.realpath = function (p) { const r = this.lookup(p); return r ? r.path : null; };
  P.primaryGroup = function (u) { const x = this.users[u || this.user]; return (x && x.groups && x.groups[0]) || u || this.user; };
  P.umaskOf = function () { const m = this.sys.umask[this.user]; return m == null ? 0o022 : m; };
  // nouvel objet du système de fichiers (droits issus de l'umask, groupe hérité si le dossier a le bit setgid)
  P.mkNode = function (dir, t, extra) {
    const base = t === 'd' ? 0o777 : 0o666;
    let mode = base & ~this.umaskOf();
    let group = this.user === 'root' ? 'root' : this.primaryGroup();
    if (dir && dir.mode & 0o2000) { group = dir.group; if (t === 'd') mode |= 0o2000; }
    const n = Object.assign({ t, mode, owner: this.user, group, mt: this.now() }, t === 'd' ? { ch: {} } : t === 'f' ? { c: '' } : {}, extra || {});
    return n;
  };
  P.can = function (n, what) {
    if (!n) return false;
    if (this.user === 'root') return !(what & 1) || n.t === 'd' || (n.mode & 0o111) !== 0;
    const u = this.user; const inGroup = (this.users[u] && this.users[u].groups || []).indexOf(n.group) >= 0;
    const bits = n.owner === u ? (n.mode >> 6) & 7 : inGroup ? (n.mode >> 3) & 7 : n.mode & 7;
    return (bits & what) === what;
  };
  P.writeFile = function (path, text, append) {
    const a = this.abs(path);
    if (a === '/dev/null') return null;
    let pr = this.parent(a);
    let ex = pr.dir && pr.dir.t === 'd' ? pr.dir.ch[pr.name] : null;
    if (ex && ex.t === 'l') {                                 // écrire à travers un lien
      const tgt = ex.target.startsWith('/') ? ex.target : this.realpath(a.slice(0, a.lastIndexOf('/')) || '/') + '/' + ex.target;
      return this.writeFile(norm(tgt), text, append);
    }
    if (!pr.dir || pr.dir.t !== 'd') return 'bash: ' + path + ': Aucun fichier ou dossier de ce type';
    if (ex) {
      if (ex.t === 'd') return 'bash: ' + path + ': est un dossier';
      if (!this.can(ex, 2)) return 'bash: ' + path + ': Permission non accordée';
      ex.c = append ? ex.c + text : text; ex.mt = this.now(); return null;
    }
    if (!this.can(pr.dir, 3)) return 'bash: ' + path + ': Permission non accordée';
    pr.dir.ch[pr.name] = this.mkNode(pr.dir, 'f', { c: text });
    return null;
  };
  // écriture directe (installation, mise en place d'un lab) : pas de contrôle de droits
  P.put = function (path, content, mode, owner, group) {
    const a = norm(path); this.mkdirs(a.slice(0, a.lastIndexOf('/')) || '/');
    const pr = this.parent(a);
    const old = pr.dir.ch[pr.name];
    pr.dir.ch[pr.name] = { t: 'f', mode: mode != null ? mode : (old && old.t === 'f' ? old.mode : 0o644), owner: owner || (old ? old.owner : 'root'), group: group || owner || (old ? old.group : 'root'), c: content, mt: this.now() };
    return pr.dir.ch[pr.name];
  };
  P.mkdirs = function (path, mode, owner, group) {
    let n = this.fs; let cur = '';
    for (const x of norm(path).split('/').filter(Boolean)) {
      cur += '/' + x;
      let c = n.ch[x];
      if (c && c.t === 'l') { c = this.node(cur); }
      if (!c) { c = n.ch[x] = { t: 'd', mode: 0o755, owner: 'root', group: 'root', ch: {}, mt: this.now() }; }
      n = c;
    }
    if (mode != null) n.mode = mode; if (owner) n.owner = owner; if (group || owner) n.group = group || owner;
    return n;
  };
  P.symlink = function (target, path, owner) {
    const a = norm(path); const pr = this.parent(a); if (!pr.dir) this.mkdirs(a.slice(0, a.lastIndexOf('/')));
    this.parent(a).dir.ch[this.parent(a).name] = { t: 'l', mode: 0o777, owner: owner || 'root', group: owner || 'root', target, mt: this.now() };
  };
  P.read = function (p) { const n = this.node(p); return n && n.t === 'f' ? n.c : null; };

  /* ------------------------------------------------------------------
     Analyse lexicale et syntaxique du shell
     ------------------------------------------------------------------ */
  function incomplete(what) { const e = new Error('fin de fichier inattendue (' + what + ')'); e.incomplete = true; return e; }
  function matchClose(src, i, open, close) {          // i : juste après l'ouvrant ; renvoie l'index du fermant
    let depth = 1, q = null;
    for (; i < src.length; i++) {
      const c = src[i];
      if (q) { if (c === '\\' && q === '"') { i++; continue; } if (c === q) q = null; continue; }
      if (c === '\\') { i++; continue; }
      if (c === '"' || c === "'") { q = c; continue; }
      if (src.startsWith(open, i)) { depth++; i += open.length - 1; continue; }
      if (src.startsWith(close, i)) { if (--depth === 0) return i; i += close.length - 1; }
    }
    return -1;
  }
  function dollar(src, i, q) {                          // src[i] === '$'
    const c = src[i + 1];
    if (src.startsWith('$((', i)) { const j = matchClose(src, i + 3, '((', '))'); if (j < 0) throw incomplete('$(( … ))'); return [{ k: 'arith', src: src.slice(i + 3, j), q }, j + 2]; }
    if (c === '(') { const j = matchClose(src, i + 2, '(', ')'); if (j < 0) throw incomplete('$( … )'); return [{ k: 'cmd', src: src.slice(i + 2, j), q }, j + 1]; }
    if (c === '{') {
      const j = src.indexOf('}', i + 2); if (j < 0) throw incomplete('${ … }');
      const body = src.slice(i + 2, j); let m;
      if ((m = body.match(/^#([A-Za-z_]\w*|[@*])$/))) return [{ k: 'var', name: m[1], op: 'len', q }, j + 1];
      if ((m = body.match(/^([A-Za-z_]\w*|\d+|[@*#?$!])(?:(:-|:=|:\+|:\?|-|=|\+|##|#|%%|%|\/)([\s\S]*))?$/))) return [{ k: 'var', name: m[1], op: m[2] || null, arg: m[3] || '', q }, j + 1];
      throw new Error('${' + body + '} : mauvaise substitution');
    }
    const m = src.slice(i + 1).match(/^([A-Za-z_]\w*|[0-9?#@*$!-])/);
    if (m) return [{ k: 'var', name: m[1], q }, i + 1 + m[1].length];
    return [{ k: 'lit', s: '$', q }, i + 1];
  }
  const OPS = ['&&', '||', ';;', '|', '&', ';', '(', ')'];
  function lex(src) {
    const toks = []; let i = 0; const n = src.length; const pending = []; let wantDelim = null; let dbl = false;
    const atCmdStart = () => { const p = toks[toks.length - 1]; return !p || p.t === 'nl' || (p.t === 'op' && p.v !== ')') || (p.t === 'w' && ['then', 'do', 'else', 'elif', '{', '!', 'if', 'while', 'until'].indexOf(p.word) >= 0); };
    while (i < n) {
      const c = src[i];
      if (c === ' ' || c === '\t' || c === '\r') { i++; continue; }
      if (c === '\\' && src[i + 1] === '\n') { i += 2; continue; }
      if (c === '\n') {
        toks.push({ t: 'nl' }); i++;
        while (pending.length) {
          const h = pending.shift(); const lines = []; let found = false;
          while (i < n) {
            let j = src.indexOf('\n', i); if (j < 0) j = n;
            const line = src.slice(i, j); i = j + 1;
            const cmp = h.strip ? line.replace(/^\t+/, '') : line;
            if (cmp === h.delim) { found = true; break; }
            lines.push(cmp);
          }
          if (!found) throw incomplete('here-document délimité par « ' + h.delim + ' »');
          h.tok.body = lines.join('\n') + (lines.length ? '\n' : '');
        }
        continue;
      }
      if (c === '#') { while (i < n && src[i] !== '\n') i++; continue; }
      // redirections
      const rm = !dbl && src.slice(i).match(/^(&>>|&>|(\d?)(>>|>&|>\||>|<<-|<<<|<<|<&|<))/);
      if (rm) {
        const op = rm[1].startsWith('&') ? rm[1] : rm[3]; const fd = rm[1].startsWith('&') ? '' : rm[2];
        const tok = { t: 'redir', fd, op: op === '>|' ? '>' : op };
        toks.push(tok); i += rm[0].length;
        if (op === '<<' || op === '<<-') wantDelim = { tok, strip: op === '<<-' };
        continue;
      }
      const op = !dbl && OPS.find((o) => src.startsWith(o, i));
      if (op) { toks.push({ t: 'op', v: op }); i += op.length; continue; }
      // mot
      const segs = []; let lit = ''; let quoted = false;
      const flush = () => { if (lit) { segs.push({ k: 'lit', s: lit, q: false }); lit = ''; } };
      while (i < n) {
        const ch = src[i];
        if (' \t\r\n'.includes(ch)) break;
        if (!dbl && '|&;()<>'.includes(ch)) break;
        if (dbl && (ch === ';' || ch === '\n')) break;
        if (ch === '\\') { flush(); if (i + 1 < n) segs.push({ k: 'lit', s: src[i + 1], q: true }); i += 2; quoted = true; continue; }
        if (ch === "'") { flush(); const j = src.indexOf("'", i + 1); if (j < 0) throw incomplete('guillemet simple'); segs.push({ k: 'lit', s: src.slice(i + 1, j), q: true }); i = j + 1; quoted = true; continue; }
        if (ch === '"') {
          flush(); quoted = true; i++; let s = '';
          const fl = () => { if (s) { segs.push({ k: 'lit', s, q: true }); s = ''; } };
          let closed = false;
          while (i < n) {
            const d = src[i];
            if (d === '"') { closed = true; i++; break; }
            if (d === '\\' && i + 1 < n && '$`"\\\n'.includes(src[i + 1])) { if (src[i + 1] !== '\n') s += src[i + 1]; i += 2; continue; }
            if (d === '$') { fl(); const [seg, j] = dollar(src, i, true); segs.push(seg); i = j; continue; }
            if (d === '`') { fl(); const j = src.indexOf('`', i + 1); if (j < 0) throw incomplete('apostrophe inverse'); segs.push({ k: 'cmd', src: src.slice(i + 1, j), q: true }); i = j + 1; continue; }
            s += d; i++;
          }
          if (!closed) throw incomplete('guillemet double');
          if (!s && !segs.length) segs.push({ k: 'lit', s: '', q: true });
          fl(); continue;
        }
        if (ch === '$') { flush(); const [seg, j] = dollar(src, i, false); segs.push(seg); i = j; continue; }
        if (ch === '`') { flush(); const j = src.indexOf('`', i + 1); if (j < 0) throw incomplete('apostrophe inverse'); segs.push({ k: 'cmd', src: src.slice(i + 1, j), q: false }); i = j + 1; continue; }
        lit += ch; i++;
      }
      flush();
      const word = !quoted && segs.length === 1 && segs[0].k === 'lit' ? segs[0].s : (!segs.length ? '' : null);
      const tok = { t: 'w', segs, word, quoted };
      if (wantDelim) { pending.push({ tok: wantDelim.tok, delim: segs.map((s) => s.s || '').join(''), strip: wantDelim.strip }); wantDelim.tok.quoted = quoted; wantDelim.tok.delimTok = true; wantDelim = null; continue; }
      if (word === '[[' && atCmdStart()) dbl = true; else if (word === ']]') dbl = false;
      toks.push(tok);
    }
    if (pending.length) throw incomplete('here-document délimité par « ' + pending[0].delim + ' »');
    return toks;
  }
  const RESERVED = ['if', 'then', 'elif', 'else', 'fi', 'for', 'in', 'do', 'done', 'while', 'until', 'case', 'esac', '{', '}', 'function', '!'];
  class Parser {
    constructor(toks) { this.t = toks; this.i = 0; }
    peek(k) { return this.t[this.i + (k || 0)]; }
    eof() { return this.i >= this.t.length; }
    isW(w) { const x = this.peek(); return !!x && x.t === 'w' && x.word === w; }
    isOp(v) { const x = this.peek(); return !!x && x.t === 'op' && x.v === v; }
    fail(x) {
      if (!x) throw incomplete('commande incomplète');
      const s = x.t === 'w' ? (x.word != null ? x.word : x.segs.map((g) => g.s || '…').join('')) : x.t === 'nl' ? 'newline' : x.t === 'op' ? x.v : x.op;
      throw new Error('erreur de syntaxe près du symbole inattendu « ' + s + ' »');
    }
    expect(w) { if (this.isW(w)) { this.i++; return; } this.fail(this.peek()); }
    skipNl() { while (this.peek() && this.peek().t === 'nl') this.i++; }
    skipSep() { while (this.peek() && (this.peek().t === 'nl' || (this.peek().t === 'op' && (this.peek().v === ';' || this.peek().v === '&')))) this.i++; }
    list(stops) {
      const items = [];
      for (;;) {
        this.skipSep();
        const x = this.peek();
        if (!x) break;
        if (x.t === 'w' && x.word && stops.indexOf(x.word) >= 0) break;
        if (x.t === 'op' && (x.v === ')' || x.v === ';;')) break;
        items.push(this.andOr());
        const y = this.peek();
        if (y && !(y.t === 'nl' || (y.t === 'op' && [';', '&', ')', ';;'].indexOf(y.v) >= 0))) this.fail(y);
      }
      return { t: 'list', items };
    }
    andOr() {
      const first = this.pipeline(); const rest = [];
      while (this.isOp('&&') || this.isOp('||')) { const op = this.peek().v; this.i++; this.skipNl(); rest.push({ op, p: this.pipeline() }); }
      return { first, rest };
    }
    pipeline() {
      let neg = false; if (this.isW('!')) { neg = true; this.i++; }
      const cmds = [this.command()];
      while (this.isOp('|')) { this.i++; this.skipNl(); cmds.push(this.command()); }
      return { cmds, neg };
    }
    redirs(node) {
      while (this.peek() && this.peek().t === 'redir') node.redirs.push(this.redir());
      return node;
    }
    redir() {
      const r = this.peek(); this.i++;
      if (r.op === '<<' || r.op === '<<-') return { fd: r.fd, op: r.op, tok: r };
      const w = this.peek(); if (!w || w.t !== 'w') this.fail(w);
      this.i++; return { fd: r.fd, op: r.op, target: w };
    }
    command() {
      const x = this.peek();
      if (!x) this.fail(x);
      if (x.t === 'op' && x.v === '(') { this.i++; const body = this.list([]); if (!this.isOp(')')) this.fail(this.peek()); this.i++; return this.redirs({ t: 'sub', body, redirs: [] }); }
      if (x.t === 'w' && x.word) {
        switch (x.word) {
          case 'if': return this.redirs(this.ifCmd());
          case 'for': return this.redirs(this.forCmd());
          case 'while': case 'until': return this.redirs(this.whileCmd());
          case 'case': return this.redirs(this.caseCmd());
          case '{': { this.i++; const body = this.list(['}']); this.expect('}'); return this.redirs({ t: 'group', body, redirs: [] }); }
          case 'function': { this.i++; const nm = this.peek(); if (!nm || nm.t !== 'w') this.fail(nm); this.i++; if (this.isOp('(')) { this.i++; if (!this.isOp(')')) this.fail(this.peek()); this.i++; } this.skipNl(); return { t: 'func', name: nm.word, body: this.command() }; }
          case 'then': case 'elif': case 'else': case 'fi': case 'do': case 'done': case 'esac': case '}': case 'in': this.fail(x);
        }
        const y = this.peek(1), z = this.peek(2);
        if (y && y.t === 'op' && y.v === '(' && z && z.t === 'op' && z.v === ')') { this.i += 3; this.skipNl(); return { t: 'func', name: x.word, body: this.command() }; }
      }
      return this.simple();
    }
    simple() {
      const node = { t: 'simple', assigns: [], words: [], redirs: [] };
      for (;;) {
        const x = this.peek(); if (!x) break;
        if (x.t === 'redir') { node.redirs.push(this.redir()); continue; }
        if (x.t !== 'w') break;
        if (!node.words.length && x.segs.length && x.segs[0].k === 'lit' && !x.segs[0].q && /^[A-Za-z_]\w*\+?=/.test(x.segs[0].s)) node.assigns.push(x);
        else node.words.push(x);
        this.i++;
      }
      if (!node.words.length && !node.assigns.length && !node.redirs.length) this.fail(this.peek());
      return node;
    }
    ifCmd() {
      this.i++; const clauses = [];
      const cond = this.list(['then']); this.expect('then'); const body = this.list(['elif', 'else', 'fi']); clauses.push({ cond, body });
      let els = null;
      for (;;) {
        if (this.isW('elif')) { this.i++; const c = this.list(['then']); this.expect('then'); clauses.push({ cond: c, body: this.list(['elif', 'else', 'fi']) }); continue; }
        if (this.isW('else')) { this.i++; els = this.list(['fi']); }
        break;
      }
      this.expect('fi');
      return { t: 'if', clauses, els, redirs: [] };
    }
    forCmd() {
      this.i++; const v = this.peek(); if (!v || v.t !== 'w' || !/^[A-Za-z_]\w*$/.test(v.word || '')) this.fail(v); this.i++;
      let words = null;
      this.skipNl();
      if (this.isW('in')) { this.i++; words = []; while (this.peek() && this.peek().t === 'w') { words.push(this.peek()); this.i++; } }
      this.skipSep(); this.expect('do'); const body = this.list(['done']); this.expect('done');
      return { t: 'for', name: v.word, words, body, redirs: [] };
    }
    whileCmd() {
      const until = this.isW('until'); this.i++;
      const cond = this.list(['do']); this.expect('do'); const body = this.list(['done']); this.expect('done');
      return { t: 'while', until, cond, body, redirs: [] };
    }
    caseCmd() {
      this.i++; const w = this.peek(); if (!w || w.t !== 'w') this.fail(w); this.i++;
      this.skipNl(); this.expect('in'); const items = [];
      for (;;) {
        this.skipNl();
        if (this.isW('esac')) break;
        if (!this.peek()) this.fail();
        if (this.isOp('(')) this.i++;
        const pats = [];
        for (;;) { const p = this.peek(); if (!p || p.t !== 'w') this.fail(p); pats.push(p); this.i++; if (this.isOp('|')) { this.i++; continue; } break; }
        if (!this.isOp(')')) this.fail(this.peek()); this.i++;
        const body = this.list(['esac']);
        items.push({ pats, body });
        if (this.isOp(';;')) { this.i++; continue; }
        this.skipNl(); if (!this.isW('esac')) this.fail(this.peek());
      }
      this.expect('esac');
      return { t: 'case', word: w, items, redirs: [] };
    }
  }
  function parse(src) { const p = new Parser(lex(src)); const l = p.list([]); if (!p.eof()) p.fail(p.peek()); return l; }
  TC.parseShell = parse;

  /* ------------------------------------------------------------------
     Expansion des mots
     ------------------------------------------------------------------ */
  class Ctl { constructor(kind, code) { this.kind = kind; this.code = code; } }
  TC.Ctl = Ctl;
  function globRe(p) {
    let r = '^';
    for (let i = 0; i < p.length; i++) {
      const c = p[i];
      if (c === '*') r += '.*'; else if (c === '?') r += '.';
      else if (c === '[') { const j = p.indexOf(']', i + 1); if (j > i) { let cls = p.slice(i + 1, j); if (cls[0] === '!') cls = '^' + cls.slice(1); r += '[' + cls.replace(/\\/g, '\\\\') + ']'; i = j; } else r += '\\['; }
      else if (c === '\u0001') { r += '\\' + p[++i]; }
      else r += c.replace(/[.+^${}()|\\\/]/g, '\\$&');
    }
    return new RegExp(r + '$');
  }
  TC.globRe = globRe;
  P.glob = function (pat) {
    const abs = pat.startsWith('/');
    const parts = pat.split('/').filter((x, i) => x || i === 0);
    let paths = [abs ? '/' : ''];
    for (const part of parts.filter(Boolean)) {
      const next = [];
      const has = /[*?[]/.test(part.replace(/\u0001./g, ''));
      for (const base of paths) {
        const dirPath = base || '.';
        if (!has) { const cand = (base && base !== '/' ? base + '/' : base) + part.replace(/\u0001/g, ''); if (this.lnode(cand)) next.push(cand); continue; }
        const d = this.node(dirPath); if (!d || d.t !== 'd' || !this.can(d, 4)) continue;
        const re = globRe(part);
        for (const k of Object.keys(d.ch).sort()) { if (k[0] === '.' && part[0] !== '.') continue; if (re.test(k)) next.push((base && base !== '/' ? base + '/' : base) + k); }
      }
      paths = next;
    }
    return paths;
  };
  P.var = function (name, ctx) {
    const sys = this.sys; const a = (ctx && ctx.args) || ['bash'];
    if (/^\d+$/.test(name)) return a[+name] != null ? a[+name] : null;
    switch (name) {
      case '#': return String(a.length - 1); case '@': case '*': return a.slice(1).join(' ');
      case '?': return String(sys.lastCode); case '$': return String((ctx && ctx.pid) || 1187); case '!': return '1342'; case '-': return 'hB';
    }
    for (let c = ctx; c; c = c.parent) if (c.local && Object.prototype.hasOwnProperty.call(c.local, name)) return c.local[name];
    const vars = (ctx && ctx.vars) || sys.env;
    if (Object.prototype.hasOwnProperty.call(vars, name)) return vars[name];
    const u = this.users[this.user] || {};
    switch (name) {
      case 'USER': case 'LOGNAME': return this.user;
      case 'HOME': return u.home || '/';
      case 'PWD': return this.cwd; case 'OLDPWD': return sys.oldpwd;
      case 'EUID': case 'UID': return String(u.uid != null ? u.uid : 0);
      case 'HOSTNAME': return 'srv-ciel'; case 'SHELL': return '/bin/bash'; case 'LANG': return 'fr_FR.UTF-8';
      case 'PATH': return this.user === 'root' ? PATH_DIRS.join(':') : '/usr/local/bin:/usr/bin:/bin:/usr/games';
      case 'RANDOM': sys.rnd = ((sys.rnd || 12345) * 1103515245 + 12345) & 0x7fffffff; return String(sys.rnd % 32768);
      case 'IFS': return ' \t\n';
    }
    return null;
  };
  P.setVar = function (name, val, ctx) {
    for (let c = ctx; c; c = c.parent) if (c.local && Object.prototype.hasOwnProperty.call(c.local, name)) { c.local[name] = val; return; }
    ((ctx && ctx.vars) || this.sys.env)[name] = val;
  };
  function trimPat(val, op, pat) {
    const re = globRe(pat).source.slice(1, -1);
    if (op === '#') { for (let i = 0; i <= val.length; i++) if (new RegExp('^' + re + '$').test(val.slice(0, i))) return val.slice(i); return val; }
    if (op === '##') { for (let i = val.length; i >= 0; i--) if (new RegExp('^' + re + '$').test(val.slice(0, i))) return val.slice(i); return val; }
    if (op === '%') { for (let i = val.length; i >= 0; i--) if (new RegExp('^' + re + '$').test(val.slice(i))) return val.slice(0, i); return val; }
    if (op === '%%') { for (let i = 0; i <= val.length; i++) if (new RegExp('^' + re + '$').test(val.slice(i))) return val.slice(0, i); return val; }
    return val;
  }
  P.expandSeg = function (g, ctx) {
    if (g.k === 'lit') return g.s;
    if (g.k === 'cmd') return this.capture(g.src, ctx).replace(/\n+$/, '');
    if (g.k === 'arith') return String(this.arith(this.expandStr(g.src, ctx), ctx));
    let v = this.var(g.name, ctx);
    switch (g.op) {
      case 'len': return String((v || '').length);
      case ':-': return v ? v : this.expandStr(g.arg, ctx);
      case '-': return v != null ? v : this.expandStr(g.arg, ctx);
      case ':=': case '=': if (g.op === ':=' ? !v : v == null) { v = this.expandStr(g.arg, ctx); this.setVar(g.name, v, ctx); } return v;
      case ':+': return v ? this.expandStr(g.arg, ctx) : '';
      case '+': return v != null ? this.expandStr(g.arg, ctx) : '';
      case ':?': if (!v) throw new Error(g.name + ' : ' + (g.arg || 'paramètre vide ou non défini')); return v;
      case '#': case '##': case '%': case '%%': return trimPat(v || '', g.op, this.expandStr(g.arg, ctx));
      case '/': { const [a, b] = g.arg.split('/'); return (v || '').split(this.expandStr(a, ctx)).join(this.expandStr(b || '', ctx)); }
    }
    if (v == null && ctx && ctx.nounset) throw new Error(g.name + ' : variable sans liaison');
    return v == null ? '' : v;
  };
  // développe une chaîne comme entre guillemets doubles (corps de here-document, valeur ${x:-…})
  P.expandStr = function (s, ctx) {
    if (!/[$`]/.test(s)) return s;
    let out = ''; let i = 0;
    while (i < s.length) {
      const c = s[i];
      if (c === '\\' && '$`\\'.includes(s[i + 1])) { out += s[i + 1]; i += 2; continue; }
      if (c === '$') { const [g, j] = dollar(s, i, true); out += this.expandSeg(g, ctx); i = j; continue; }
      if (c === '`') { const j = s.indexOf('`', i + 1); if (j < 0) { out += c; i++; continue; } out += this.capture(s.slice(i + 1, j), ctx).replace(/\n+$/, ''); i = j + 1; continue; }
      out += c; i++;
    }
    return out;
  };
  P.expandWord = function (w, ctx, noGlob) {
    const fields = []; let cur = null;
    const add = (s, q) => { if (!cur) cur = { pieces: [], q: false }; cur.pieces.push({ s, q }); if (q) cur.q = true; };
    const end = () => { if (cur) fields.push(cur); cur = null; };
    let first = true;
    for (const g of w.segs) {
      if (g.k === 'lit') {
        let s = g.s;
        if (first && !g.q && s[0] === '~') { const m = s.match(/^~([a-z_][\w-]*)?(?=\/|$)/); if (m) { const u = m[1] ? this.users[m[1]] : this.users[this.user]; if (u) s = u.home + s.slice(m[0].length); } }
        add(s, g.q);
      } else if (g.k === 'var' && g.name === '@' && g.q && !g.op) {
        const a = ((ctx && ctx.args) || []).slice(1);
        a.forEach((x, k) => { if (k) end(); add(x, true); });
        if (!a.length && !cur) cur = null;
      } else {
        const v = this.expandSeg(g, ctx);
        if (g.q) add(v, true);
        else {
          const parts = v.split(/[ \t\n]+/);
          parts.forEach((x, k) => { if (k) end(); if (x !== '') add(x, false); else if (!cur && k === 0 && parts.length === 1) { /* vide */ } });
        }
      }
      first = false;
    }
    end();
    const out = [];
    for (const f of fields) {
      const s = f.pieces.map((p) => p.s).join('');
      if (!f.q && s === '' ) continue;
      const pat = f.pieces.map((p) => p.q ? p.s.replace(/[*?[]/g, (c) => '\u0001' + c) : p.s).join('');
      if (!noGlob && /[*?[]/.test(pat.replace(/\u0001./g, ''))) { const g = this.glob(pat); if (g.length) { out.push(...g); continue; } }
      out.push(s);
    }
    if (!out.length && w.segs.length && w.segs.every((g) => g.q)) out.push('');
    return out;
  };
  P.expandWords = function (words, ctx) { const out = []; for (const w of words) out.push(...this.expandWord(w, ctx)); return out; };

  /* ---------------- arithmétique $(( )) ---------------- */
  P.arith = function (expr, ctx) {
    const toks = expr.match(/\d+|[A-Za-z_]\w*|\*\*|\+\+|--|[<>=!]=|&&|\|\||[-+*/%()<>!?:=]/g) || [];
    let i = 0;
    const self = this;
    const val = (name) => +(self.var(name, ctx) || 0) || 0;
    function prim() {
      const t = toks[i++];
      if (t === '(') { const v = ternary(); i++; return v; }
      if (t === '-') return -prim(); if (t === '+') return prim(); if (t === '!') return prim() ? 0 : 1;
      if (t === '++' || t === '--') { const n = toks[i++]; const v = val(n) + (t === '++' ? 1 : -1); self.setVar(n, String(v), ctx); return v; }
      if (/^\d+$/.test(t)) return parseInt(t, 10);
      if (/^[A-Za-z_]/.test(t)) {
        if (toks[i] === '++' || toks[i] === '--') { const v = val(t); self.setVar(t, String(v + (toks[i] === '++' ? 1 : -1)), ctx); i++; return v; }
        if (toks[i] === '=' ) { i++; const v = ternary(); self.setVar(t, String(v), ctx); return v; }
        return val(t);
      }
      throw new Error('erreur de syntaxe dans l’expression « ' + expr + ' »');
    }
    function pow() { const b = prim(); if (toks[i] === '**') { i++; return Math.pow(b, pow()); } return b; }
    function mul() { let v = pow(); while (['*', '/', '%'].includes(toks[i])) { const o = toks[i++]; const r = pow(); if ((o === '/' || o === '%') && r === 0) throw new Error('division par 0'); v = o === '*' ? v * r : o === '/' ? Math.trunc(v / r) : v % r; } return v; }
    function add() { let v = mul(); while (toks[i] === '+' || toks[i] === '-') { const o = toks[i++]; const r = mul(); v = o === '+' ? v + r : v - r; } return v; }
    function cmp() { let v = add(); while (['<', '>', '<=', '>='].includes(toks[i])) { const o = toks[i++]; const r = add(); v = (o === '<' ? v < r : o === '>' ? v > r : o === '<=' ? v <= r : v >= r) ? 1 : 0; } return v; }
    function eq() { let v = cmp(); while (toks[i] === '==' || toks[i] === '!=') { const o = toks[i++]; const r = cmp(); v = ((o === '==') === (v === r)) ? 1 : 0; } return v; }
    function and() { let v = eq(); while (toks[i] === '&&') { i++; const r = eq(); v = v && r ? 1 : 0; } return v; }
    function or() { let v = and(); while (toks[i] === '||') { i++; const r = and(); v = v || r ? 1 : 0; } return v; }
    function ternary() { const c = or(); if (toks[i] === '?') { i++; const a = ternary(); i++; const b = ternary(); return c ? a : b; } return c; }
    if (!toks.length) return 0;
    return ternary();
  };

  /* ------------------------------------------------------------------
     Interpréteur
     ------------------------------------------------------------------ */
  P.ctxTop = function (tty) {
    const sys = this.sys;
    return { out: (s) => tty.push(s), err: (s) => tty.push(s), args: ['-bash'], vars: sys.env, funcs: sys.funcs, local: null, parent: null, budget: { n: 20000 }, interactive: true, stdin: null };
  };
  function child(ctx, o) { const c = Object.create(ctx); Object.assign(c, o); return c; }
  P.runList = function (node, ctx) {
    let code = 0;
    for (const it of node.items) {
      code = this.runAndOr(it, ctx);
      if (ctx.errexit && code !== 0 && !it.rest.length && !ctx.inCond) throw new Ctl('exit', code);
    }
    return code;
  };
  P.runAndOr = function (n, ctx) {
    let code = this.runPipe(n.first, n.rest.length ? child(ctx, { inCond: true }) : ctx);
    n.rest.forEach((r, k) => { if ((r.op === '&&') === (code === 0)) code = this.runPipe(r.p, k < n.rest.length - 1 ? child(ctx, { inCond: true }) : ctx); });
    return code;
  };
  P.runPipe = function (p, ctx) {
    let input = ctx.stdin; let code = 0;
    if (p.cmds.length === 1) code = this.runCmd(p.cmds[0], ctx);
    else {
      for (let i = 0; i < p.cmds.length; i++) {
        const last = i === p.cmds.length - 1; let buf = '';
        const c = child(ctx, { stdin: input, rd: input != null ? { s: input, pos: 0 } : ctx.rd });
        if (i > 0) c.rd = { s: input || '', pos: 0 };
        if (!last) c.out = (s) => { buf += s; };
        code = this.runCmd(p.cmds[i], c);
        input = buf;
      }
    }
    if (p.neg) code = code ? 0 : 1;
    this.sys.lastCode = code;
    return code;
  };
  P.runCmd = function (cmd, ctx) {
    if (--ctx.budget.n < 0) throw new Error('exécution interrompue : plus de 20 000 commandes (boucle infinie ?)');
    switch (cmd.t) {
      case 'simple': return this.runSimple(cmd, ctx);
      case 'func': ctx.funcs[cmd.name] = cmd.body; return 0;
    }
    return this.withRedirs(cmd.redirs, ctx, (c) => {
      switch (cmd.t) {
        case 'group': return this.runList(cmd.body, c);
        case 'sub': { const cwd = this.cwd; const vars = Object.assign({}, c.vars); try { return this.runList(cmd.body, child(c, { vars })); } catch (e) { if (e instanceof Ctl && e.kind === 'exit') return e.code; throw e; } finally { this.cwd = cwd; } }
        case 'if': {
          for (const cl of cmd.clauses) { if (this.runList(cl.cond, child(c, { inCond: true })) === 0) return this.runList(cl.body, c); }
          return cmd.els ? this.runList(cmd.els, c) : 0;
        }
        case 'for': {
          const items = cmd.words ? this.expandWords(cmd.words, c) : (c.args || []).slice(1);
          let code = 0;
          for (const v of items) {
            this.setVar(cmd.name, v, c);
            try { code = this.runList(cmd.body, c); } catch (e) { if (e instanceof Ctl && e.kind === 'break') break; if (e instanceof Ctl && e.kind === 'continue') continue; throw e; }
          }
          return code;
        }
        case 'while': {
          let code = 0; let guard = 0;
          for (;;) {
            if (++guard > 5000) throw new Error('boucle interrompue après 5000 tours (condition toujours vraie ?)');
            const r = this.runList(cmd.cond, child(c, { inCond: true }));
            if ((r === 0) === cmd.until) break;
            try { code = this.runList(cmd.body, c); } catch (e) { if (e instanceof Ctl && e.kind === 'break') break; if (e instanceof Ctl && e.kind === 'continue') continue; throw e; }
          }
          return code;
        }
        case 'case': {
          const v = this.expandWord(cmd.word, c, true).join(' ');
          for (const it of cmd.items) {
            for (const p of it.pats) {
              const pat = p.segs.map((g) => g.k === 'lit' ? (g.q ? g.s.replace(/[*?[]/g, (x) => '\u0001' + x) : g.s) : this.expandSeg(g, c)).join('');
              if (globRe(pat).test(v)) return this.runList(it.body, c);
            }
          }
          return 0;
        }
      }
      return 0;
    });
  };
  // redirections : appliquées de gauche à droite (cmd > f 2>&1 ≠ cmd 2>&1 > f)
  P.withRedirs = function (redirs, ctx, body) {
    if (!redirs || !redirs.length) return body(ctx);
    const c = child(ctx, {});
    for (const r of redirs) {
      if (r.op === '<<' || r.op === '<<-' || r.op === '<<<') {
        const text = r.op === '<<<' ? this.expandWord(r.target, ctx, true).join(' ') + '\n' : (r.tok.quoted ? r.tok.body : this.expandStr(r.tok.body || '', ctx));
        c.stdin = text; c.rd = { s: text, pos: 0 }; continue;
      }
      const tgt = this.expandWord(r.target, ctx, true).join(' ');
      if (r.op === '<') {
        const n = this.node(tgt);
        if (!n) { ctx.err('bash: ' + tgt + ': Aucun fichier ou dossier de ce type\n'); return 1; }
        if (n.t === 'd') { ctx.err('bash: ' + tgt + ': est un dossier\n'); return 1; }
        if (!this.can(n, 4)) { ctx.err('bash: ' + tgt + ': Permission non accordée\n'); return 1; }
        c.stdin = n.c; c.rd = { s: n.c, pos: 0 }; continue;
      }
      if (r.op === '>&' || r.op === '<&') {
        const fd = r.fd === '' ? 1 : +r.fd;
        if (tgt === '1' && fd === 2) c.err = c.out; else if (tgt === '2' && fd === 1) c.out = c.err;
        else if (tgt === '-') { if (fd === 2) c.err = () => {}; else c.out = () => {}; }
        else if (!/^\d$/.test(tgt)) { const s = this.openOut(tgt, false, ctx); if (s === null) return 1; c.out = s; c.err = s; }
        continue;
      }
      const append = r.op === '>>' || r.op === '&>>';
      const sink = this.openOut(tgt, append, ctx);
      if (sink === null) return 1;
      if (r.op === '&>' || r.op === '&>>') { c.out = sink; c.err = sink; }
      else if (r.fd === '2') c.err = sink; else c.out = sink;
    }
    return body(c);
  };
  P.openOut = function (path, append, ctx) {
    if (path === '/dev/null') return () => {};
    if (path === '/dev/stdout' || path === '/dev/tty') return ctx.out;
    if (path === '/dev/stderr') return ctx.err;
    const e = this.writeFile(path, '', true);
    if (e) { ctx.err(e + '\n'); return null; }
    if (!append) { const n = this.node(path); if (n) { n.c = ''; n.mt = this.now(); } }
    const user = this.user;
    return (s) => { const prev = this.user; this.user = user; const n = this.node(path); if (n && n.t === 'f') { n.c += s; n.mt = this.now(); } this.user = prev; };
  };
  P.runSimple = function (cmd, ctx) {
    const argv = this.expandWords(cmd.words, ctx);
    if (!argv.length) {
      for (const a of cmd.assigns) this.assign(a, ctx);
      return this.withRedirs(cmd.redirs, ctx, () => 0);
    }
    if (ctx.xtrace) ctx.err('+ ' + argv.join(' ') + '\n');
    return this.withRedirs(cmd.redirs, ctx, (c) => this.execArgv(argv, c));
  };
  P.assign = function (w, ctx) {
    const s0 = w.segs[0].s; const m = s0.match(/^([A-Za-z_]\w*)(\+?)=/);
    const rest = { t: 'w', segs: [{ k: 'lit', s: s0.slice(m[0].length), q: w.segs[0].q }].concat(w.segs.slice(1)) };
    const v = this.expandWord(rest, ctx, true).join(' ');
    this.setVar(m[1], m[2] ? (this.var(m[1], ctx) || '') + v : v, ctx);
  };
  // exécute une commande déjà développée ; renvoie le code de retour
  P.execArgv = function (argv, ctx) {
    const name = argv[0];
    if (ctx.funcs && ctx.funcs[name]) {
      const fctx = child(ctx, { args: [name].concat(argv.slice(1)), local: {}, parent: ctx });
      try { return this.runCmd(ctx.funcs[name], fctx); } catch (e) { if (e instanceof Ctl && e.kind === 'return') return e.code; throw e; }
    }
    const b = BUILTIN[name];
    if (b) return b.call(this, argv.slice(1), ctx);
    if (name.includes('/')) return this.runFile(name, argv.slice(1), ctx, true);
    if (!this['c_' + name.replace(/-/g, '_')] || TC.HIDE_CMD && TC.HIDE_CMD(this, name)) {
      for (const d of PATH_DIRS) { const p = d + '/' + name; const n = this.node(p); if (n && n.t === 'f') return this.runFile(p, argv.slice(1), ctx, true); }
      ctx.err(name + ' : commande introuvable' + (TC.HINT_CMD ? TC.HINT_CMD(this, name) : ' (tapez « help »)') + '\n'); return 127;
    }
    const r = this.run(argv, ctx.stdin, ctx);
    return this.emit(r, ctx);
  };
  P.emit = function (r, ctx) {
    if (!r) return 0;
    if (r.out != null && r.out !== '') ctx.out(r.raw ? r.out : r.out + '\n');
    if (r.err) ctx.err(r.err + '\n');
    return r.code != null ? r.code : (r.err ? 1 : 0);
  };
  P.run = function (a, input, ctx) {
    if (!a.length) return { out: '' };
    const fn = this['c_' + a[0].replace(/-/g, '_')];
    if (!fn) return { err: a[0] + ' : commande introuvable (tapez « help »)', code: 127 };
    try { return fn.call(this, a.slice(1), input, ctx || this.ctxTop([])); } catch (e) { if (e instanceof Ctl) throw e; return { err: a[0] + ' : ' + e.message }; }
  };
  // exécute un fichier (script Bash) ; exec : vérifie le droit x
  P.runFile = function (path, args, ctx, exec) {
    const n = this.node(path);
    if (!n) { ctx.err('bash: ' + path + ': Aucun fichier ou dossier de ce type\n'); return 127; }
    if (n.t === 'd') { ctx.err('bash: ' + path + ': est un dossier\n'); return 126; }
    if (exec && !this.can(n, 1)) { ctx.err('bash: ' + path + ': Permission non accordée' + (this.can(n, 4) && !(n.mode & 0o111) ? '\n↳ Labo : le fichier n’est pas exécutable → chmod +x ' + path : '') + '\n'); return 126; }
    if (!this.can(n, 4)) { ctx.err('bash: ' + path + ': Permission non accordée\n'); return 126; }
    return this.runScript(n.c, [path].concat(args), ctx);
  };
  P.runScript = function (text, args, ctx) {
    let ast;
    try { ast = parse(text); } catch (e) { ctx.err(args[0] + ': ' + (e.incomplete ? 'ligne ' + (text.split('\n').length) + ': erreur de syntaxe : ' + e.message : e.message) + '\n'); return 2; }
    const c = child(ctx, { args, vars: Object.assign({}, this.sys.env, ctx.exported || {}), funcs: {}, local: null, parent: null, interactive: false, errexit: false, xtrace: false });
    const cwd = this.cwd;
    try { return this.runList(ast, c); }
    catch (e) { if (e instanceof Ctl && (e.kind === 'exit' || e.kind === 'return')) return e.code; if (e instanceof Ctl) return 0; ctx.err(args[0] + ': ' + e.message + '\n'); return 1; }
    finally { this.cwd = cwd; }
  };
  // exécute du shell et renvoie la sortie standard (pour $( ), cron, vérifications)
  P.capture = function (src, ctx) {
    let buf = '';
    const c = ctx ? child(ctx, { out: (s) => { buf += s; } }) : Object.assign(this.ctxTop([]), { out: (s) => { buf += s; }, err: () => {} });
    let ast; try { ast = parse(src); } catch (e) { (ctx ? ctx.err : () => {})('bash: ' + e.message + '\n'); return ''; }
    try { this.sys.lastCode = this.runList(ast, c); } catch (e) { if (e instanceof Ctl) this.sys.lastCode = e.code || 0; else throw e; }
    return buf;
  };
  // exécute une commande complète, sans affichage interactif : { out, err, code }
  P.sh = function (src, opts) {
    opts = opts || {};
    let out = '', err = '';
    const prev = this.user, cwd = this.cwd;
    if (opts.user) { this.user = opts.user; this.cwd = opts.cwd || (this.users[opts.user] || {}).home || '/'; }
    const c = Object.assign(this.ctxTop([]), { out: (s) => { out += s; }, err: (s) => { err += s; }, interactive: false, vars: Object.assign({}, this.sys.env), funcs: {} });
    let code = 0;
    try { code = this.runList(parse(src), c); } catch (e) { if (e instanceof Ctl) code = e.code || 0; else { err += e.message + '\n'; code = 2; } }
    finally { if (opts.user) { this.user = prev; this.cwd = cwd; } }
    return { out, err, code };
  };

  /* ---------------- commandes internes ---------------- */
  function testExpr(t, a) {
    if (!a.length) return false;
    const io = a.lastIndexOf('-o'); if (io > 0) return testExpr(t, a.slice(0, io)) || testExpr(t, a.slice(io + 1));
    const ia = a.lastIndexOf('-a'); if (ia > 0 && a.length > 3) return testExpr(t, a.slice(0, ia)) && testExpr(t, a.slice(ia + 1));
    const oo = a.lastIndexOf('||'); if (oo > 0) return testExpr(t, a.slice(0, oo)) || testExpr(t, a.slice(oo + 1));
    const aa = a.lastIndexOf('&&'); if (aa > 0) return testExpr(t, a.slice(0, aa)) && testExpr(t, a.slice(aa + 1));
    if (a[0] === '!') return !testExpr(t, a.slice(1));
    if (a[0] === '(' && a[a.length - 1] === ')') return testExpr(t, a.slice(1, -1));
    if (a.length === 1) return a[0] !== '';
    if (a.length === 2) {
      const [op, x] = a; const n = t.node(x);
      switch (op) {
        case '-z': return x === ''; case '-n': return x !== '';
        case '-e': case '-a': return !!n; case '-f': return !!n && n.t === 'f'; case '-d': return !!n && n.t === 'd';
        case '-L': case '-h': { const l = t.lnode(x); return !!l && l.t === 'l'; }
        case '-r': return t.can(n, 4); case '-w': return t.can(n, 2); case '-x': return t.can(n, 1);
        case '-s': return !!n && n.t === 'f' && n.c.length > 0;
        case '-u': return !!n && !!(n.mode & 0o4000); case '-g': return !!n && !!(n.mode & 0o2000); case '-k': return !!n && !!(n.mode & 0o1000);
      }
      throw new Error(op + ' : opérateur unaire attendu');
    }
    if (a.length === 3) {
      const [x, op, y] = a; const nx = +x, ny = +y;
      const num = () => { if (!/^-?\d+$/.test(x.trim()) || !/^-?\d+$/.test(y.trim())) throw new Error((/^-?\d+$/.test(x.trim()) ? y : x) + ' : nombre entier attendu comme expression'); };
      switch (op) {
        case '=': case '==': return globRe(y).test(x); case '!=': return !globRe(y).test(x);
        case '=~': try { return new RegExp(y).test(x); } catch (e) { return false; }
        case '<': return x < y; case '>': return x > y;
        case '-eq': num(); return nx === ny; case '-ne': num(); return nx !== ny; case '-lt': num(); return nx < ny;
        case '-le': num(); return nx <= ny; case '-gt': num(); return nx > ny; case '-ge': num(); return nx >= ny;
        case '-nt': { const a1 = t.node(x), b1 = t.node(y); return !!a1 && (!b1 || a1.mt > b1.mt); }
        case '-ot': { const a1 = t.node(x), b1 = t.node(y); return !!b1 && (!a1 || a1.mt < b1.mt); }
      }
      throw new Error(op + ' : opérateur binaire attendu');
    }
    throw new Error('trop d’arguments');
  }
  TC.testExpr = testExpr;
  function echoEsc(s) { return s.replace(/\\(n|t|\\|e|r|a|0[0-7]{0,3}|c)/g, (m, c) => c === 'n' ? '\n' : c === 't' ? '\t' : c === '\\' ? '\\' : c === 'e' ? '\x1b' : c === 'r' ? '' : c === 'c' ? '\u0000STOP' : ''); }
  function printf(fmt, args) {
    let out = ''; let k = 0; let guard = 0;
    do {
      out += echoEsc(fmt).replace(/%(-?\d*)(?:\.(\d+))?([sdifxX%])/g, (m, w, pr, c) => {
        if (c === '%') return '%';
        const a = args[k++]; let s;
        if (c === 's') s = a == null ? '' : String(a);
        else if (c === 'd' || c === 'i') s = String(Math.trunc(+a || 0));
        else if (c === 'f') s = (+a || 0).toFixed(pr != null ? +pr : 6);
        else s = (Math.trunc(+a || 0)).toString(16)[c === 'X' ? 'toUpperCase' : 'toLowerCase']();
        const width = Math.abs(+w || 0);
        return w && w[0] === '-' ? s.padEnd(width) : s.padStart(width);
      });
    } while (k && k < args.length && ++guard < 100);
    return out;
  }
  const BUILTIN = {
    echo(a, ctx) {
      let nl = true, esc = false; let i = 0;
      while (i < a.length && /^-[neE]+$/.test(a[i])) { if (a[i].includes('n')) nl = false; if (a[i].includes('e')) esc = true; if (a[i].includes('E')) esc = false; i++; }
      let s = a.slice(i).join(' ');
      if (esc) { s = echoEsc(s); const k = s.indexOf('\u0000STOP'); if (k >= 0) { s = s.slice(0, k); nl = false; } }
      ctx.out(s + (nl ? '\n' : '')); return 0;
    },
    printf(a, ctx) { if (!a.length) { ctx.err('printf: utilisation : printf FORMAT [ARGUMENTS]\n'); return 2; } ctx.out(printf(a[0], a.slice(1))); return 0; },
    cd(a, ctx) {
      const target = a[0] === '-' ? (this.sys.oldpwd || this.cwd) : a[0];
      const prev = this.cwd; const r = this.c_cd(target ? [target] : []);
      if (r.err) { ctx.err('bash: ' + r.err + '\n'); return 1; }
      this.sys.oldpwd = prev; this.cwd = this.realpath(this.cwd) || this.cwd;
      if (a[0] === '-') ctx.out(this.cwd + '\n');
      return 0;
    },
    pwd(a, ctx) { ctx.out(this.cwd + '\n'); return 0; },
    export(a, ctx) {
      for (const x of a) { if (x === '-p') { ctx.out(Object.keys(this.sys.env).map((k) => 'declare -x ' + k + '="' + this.sys.env[k] + '"').join('\n') + '\n'); continue; } const m = x.match(/^([A-Za-z_]\w*)(?:=([\s\S]*))?$/); if (!m) { ctx.err('bash: export: « ' + x + ' » : identifiant non valable\n'); return 1; } const v = m[2] != null ? m[2] : this.var(m[1], ctx); this.setVar(m[1], v || '', ctx); (ctx.exported || (ctx.exported = {}))[m[1]] = v || ''; }
      return 0;
    },
    unset(a, ctx) { for (const x of a.filter((y) => y[0] !== '-')) { delete ctx.vars[x]; if (ctx.local) delete ctx.local[x]; delete ctx.funcs[x]; } return 0; },
    local(a, ctx) { if (!ctx.local) { ctx.err('bash: local : utilisable seulement dans une fonction\n'); return 1; } for (const x of a) { const m = x.match(/^([A-Za-z_]\w*)(?:=([\s\S]*))?$/); if (m) ctx.local[m[1]] = m[2] || ''; } return 0; },
    readonly(a, ctx) { return BUILTIN.export.call(this, a.filter((x) => x[0] !== '-'), ctx); },
    declare(a, ctx) { return BUILTIN.export.call(this, a.filter((x) => x[0] !== '-'), ctx); },
    set(a, ctx) {
      if (!a.length) { ctx.out(Object.keys(ctx.vars).sort().map((k) => k + '=' + ctx.vars[k]).join('\n') + '\n'); return 0; }
      for (const x of a) { const on = x[0] === '-'; if (/e/.test(x)) ctx.errexit = on; if (/x/.test(x)) ctx.xtrace = on; if (/u/.test(x)) ctx.nounset = on; }
      if (a[0] === '--') ctx.args = [ctx.args[0]].concat(a.slice(1));
      return 0;
    },
    shift(a, ctx) { const n = +(a[0] || 1); ctx.args = [ctx.args[0]].concat(ctx.args.slice(1 + n)); return 0; },
    exit(a, ctx) {
      const code = a.length ? (+a[0] & 255) : this.sys.lastCode;
      if (ctx.interactive) { const r = this.logout(); if (r) ctx.out(r + '\n'); return code; }
      throw new Ctl('exit', code);
    },
    logout(a, ctx) { return BUILTIN.exit.call(this, a, ctx); },
    return(a, ctx) { throw new Ctl('return', a.length ? +a[0] & 255 : this.sys.lastCode); },
    break() { throw new Ctl('break', 0); },
    continue() { throw new Ctl('continue', 0); },
    true() { return 0; }, false() { return 1; }, ':'() { return 0; },
    test(a, ctx) { try { return testExpr(this, a) ? 0 : 1; } catch (e) { ctx.err('bash: test: ' + e.message + '\n'); return 2; } },
    '['(a, ctx) { if (a[a.length - 1] !== ']') { ctx.err('bash: [: « ] » manquant\n'); return 2; } try { return testExpr(this, a.slice(0, -1)) ? 0 : 1; } catch (e) { ctx.err('bash: [: ' + e.message + '\n'); return 2; } },
    '[['(a, ctx) { if (a[a.length - 1] !== ']]') { ctx.err('bash: erreur de syntaxe : « ]] » manquant\n'); return 2; } try { return testExpr(this, a.slice(0, -1)) ? 0 : 1; } catch (e) { ctx.err('bash: [[: ' + e.message + '\n'); return 2; } },
    source(a, ctx) {
      const n = this.node(a[0] || ''); if (!n || n.t !== 'f') { ctx.err('bash: ' + (a[0] || 'source') + ': Aucun fichier ou dossier de ce type\n'); return 1; }
      if (!this.can(n, 4)) { ctx.err('bash: ' + a[0] + ': Permission non accordée\n'); return 1; }
      let ast; try { ast = parse(n.c); } catch (e) { ctx.err(a[0] + ': ' + e.message + '\n'); return 2; }
      try { return this.runList(ast, ctx); } catch (e) { if (e instanceof Ctl && e.kind === 'return') return e.code; throw e; }
    },
    '.'(a, ctx) { return BUILTIN.source.call(this, a, ctx); },
    eval(a, ctx) { let ast; try { ast = parse(a.join(' ')); } catch (e) { ctx.err('bash: eval: ' + e.message + '\n'); return 2; } return this.runList(ast, ctx); },
    read(a, ctx) {
      let names = []; let prompt = '';
      for (let i = 0; i < a.length; i++) { if (a[i] === '-p') { prompt = a[++i]; continue; } if (a[i][0] === '-') continue; names.push(a[i]); }
      if (!names.length) names = ['REPLY'];
      let rd = ctx.rd;
      if (!rd) { if (ctx.stdin == null) { if (prompt) ctx.err(prompt); ctx.err('\n↳ Labo : « read » ne lit que depuis un fichier ou un tube ici (ex : while read ligne; do …; done < fichier)\n'); return 1; } rd = ctx.rd = { s: ctx.stdin, pos: 0 }; }
      if (rd.pos >= rd.s.length) return 1;
      let j = rd.s.indexOf('\n', rd.pos); if (j < 0) j = rd.s.length;
      const line = rd.s.slice(rd.pos, j); rd.pos = j + 1;
      const ifs = this.var('IFS', ctx); const sep = ifs === ' \t\n' ? /[ \t]+/ : new RegExp('[' + ifs.replace(/[\]\\^-]/g, '\\$&') + ']');
      const parts = names.length === 1 ? [line.trim()] : line.trim().split(sep);
      names.forEach((nm, k) => this.setVar(nm, k === names.length - 1 ? parts.slice(k).join(' ') : (parts[k] || ''), ctx));
      return 0;
    },
    type(a, ctx) {
      let code = 0;
      for (const x of a.filter((y) => y[0] !== '-')) {
        if (BUILTIN[x]) ctx.out(x + ' est une primitive du shell\n');
        else if (ctx.funcs[x]) ctx.out(x + ' est une fonction\n');
        else { const p = this.which(x); if (p) ctx.out(x + ' est ' + p + '\n'); else { ctx.err('bash: type: ' + x + ' : non trouvé\n'); code = 1; } }
      }
      return code;
    },
    command(a, ctx) {
      if (a[0] === '-v') { const p = BUILTIN[a[1]] ? a[1] : this.which(a[1]); if (p) { ctx.out(p + '\n'); return 0; } return 1; }
      return this.execArgv(a, ctx);
    },
    wait() { return 0; },
    trap() { return 0; },
    alias(a, ctx) { if (!a.length) ctx.out("alias ll='ls -l'\nalias la='ls -A'\n"); return 0; },
    history(a, ctx) { return this.emit(this.c_history(a), ctx); },
    let(a, ctx) { let v = 0; for (const x of a) v = this.arith(x, ctx); return v ? 0 : 1; },
  };
  TC.BUILTIN = BUILTIN;
  P.which = function (x) {
    if (x.includes('/')) return this.node(x) ? x : null;
    for (const d of PATH_DIRS) { const n = this.node(d + '/' + x); if (n && n.t === 'f') return d + '/' + x; }
    if (this['c_' + x.replace(/-/g, '_')] && !(TC.HIDE_CMD && TC.HIDE_CMD(this, x))) return (TC.CMD_PATH && TC.CMD_PATH[x]) || '/usr/bin/' + x;
    return null;
  };

  /* ------------------------------------------------------------------
     Ligne de commande interactive
     ------------------------------------------------------------------ */
  P.exec = function (line) {
    const sys = this.sys;
    line = String(line == null ? '' : line).replace(/\r/g, '');
    if (sys.ask) return this.answer(line);
    if (sys.cont != null) { line = sys.cont + '\n' + line; sys.cont = null; }
    else if (!line.trim()) return '';
    else this.history.push(line.trim());
    let ast;
    try { ast = parse(line); }
    catch (e) {
      if (e.incomplete) { sys.cont = line; return ''; }
      return 'bash: ' + e.message;
    }
    this.tick(3);
    const tty = []; const ctx = this.ctxTop(tty);
    try { sys.lastCode = this.runList(ast, ctx); }
    catch (e) {
      if (e instanceof Ctl) sys.lastCode = e.code || 0;
      else tty.push('bash: ' + e.message + '\n');
    }
    return tty.join('').replace(/\n$/, '');
  };
  // invites interactives : { prompt, hidden, fn, data } → méthode ask_<fn>(réponse, data)
  P.ask = function (prompt, fn, data, hidden) { this.sys.ask = { prompt, fn, data: data || {}, hidden: !!hidden }; };
  P.answer = function (line) {
    const a = this.sys.ask; this.sys.ask = null;
    const prev = this.user; if (a.data && a.data.asUser) this.user = a.data.asUser;
    try { return this['ask_' + a.fn](line, a.data) || ''; } finally { if (a.data && a.data.asUser && !this.sys.ask) this.user = prev; else if (a.data && a.data.asUser) this.user = prev; }
  };
  P.hiddenInput = function () { return !!(this.sys.ask && this.sys.ask.hidden); };
  const prompt0 = P.prompt;
  P.prompt = function () {
    const sys = this.sys;
    if (sys.ask) return sys.ask.prompt;
    if (sys.cont != null) return '> ';
    return prompt0.call(this);
  };
  P.cancelInput = function () { this.sys.ask = null; this.sys.cont = null; };

  /* ------------------------------------------------------------------
     Éditeur nano (l'interface ouvre l'éditeur, le cœur gère droits et enregistrement)
     ------------------------------------------------------------------ */
  P.c_nano = function (a) {
    const path = a.filter((x) => x[0] !== '-' && x[0] !== '+')[0];
    if (!path) return { err: 'nano : précisez le fichier à éditer (ex : nano /etc/dhcp/dhcpd.conf)' };
    return this.openEditor(path, null);
  };
  P.c_vi = function (a) { const r = this.c_nano(a); if (!r.err) r.out = '↳ Labo : vi/vim n’est pas simulé, ouverture dans nano.'; return r; };
  P.c_vim = P.c_vi;
  P.c_editor = P.c_nano;
  P.openEditor = function (path, hook, extra) {
    const abs = this.abs(path); const n = this.node(abs);
    if (n && n.t === 'd') return { err: 'nano : « ' + path + ' » est un dossier' };
    if (n && !this.can(n, 4)) return { err: 'nano : impossible d’ouvrir « ' + path + ' » : Permission non accordée' + (this.user !== 'root' ? '\n↳ Labo : fichier système → sudo nano ' + path : '') };
    const pr = this.parent(abs);
    if (!n && (!pr.dir || pr.dir.t !== 'd')) return { err: 'nano : le dossier de « ' + path + ' » n’existe pas' };
    const ro = n ? !this.can(n, 2) : !this.can(pr.dir, 3);
    this.sys.edit = Object.assign({ path: abs, user: this.user, text: n ? n.c : '', isNew: !n, ro, hook: hook || null }, extra || {});
    return { out: '' };
  };
  P.takeEdit = function () { const e = this.sys.edit; this.sys.edit = null; return e; };
  // enregistrement depuis l'éditeur ; renvoie { ok, msg }
  P.saveEdit = function (ed, text) {
    if (!/\n$/.test(text) && text) text += '\n';
    const prev = this.user; this.user = ed.user;
    try {
      if (ed.hook && this['hook_' + ed.hook]) { const r = this['hook_' + ed.hook](ed, text); if (r) return r; }
      const e = this.writeFile(ed.path, text, false);
      if (e) return { ok: false, msg: '[ Erreur d’écriture de ' + ed.path + ' : Permission non accordée ]' + (ed.user !== 'root' ? ' — ouvre le fichier avec sudo nano' : '') };
      ed.text = text; ed.isNew = false;
      return { ok: true, msg: '[ ' + (text.split('\n').length - (text.endsWith('\n') ? 1 : 0)) + ' lignes écrites ]' };
    } finally { this.user = prev; }
  };
  // aide pour les solutions et les tests : édite un fichier comme le ferait l'élève
  P.edit = function (path, fn, asRoot) {
    const prev = this.user; if (asRoot) this.user = 'root';
    try {
      const r = this.openEditor(path, null); if (r.err) return r.err;
      const ed = this.takeEdit(); const text = typeof fn === 'function' ? fn(ed.text) : fn;
      const s = this.saveEdit(ed, text); return s.ok ? null : s.msg;
    } finally { this.user = prev; }
  };

  /* ------------------------------------------------------------------
     Commandes fichiers et texte (remplacent ou complètent term.js)
     ------------------------------------------------------------------ */
  const ERR_NF = (c, p) => c + ': impossible d’accéder à \'' + p + '\': Aucun fichier ou dossier de ce type';
  function opts(a, withArg) {                         // sépare options et opérandes ; withArg : options suivies d'une valeur
    const o = {}; const rest = [];
    for (let i = 0; i < a.length; i++) {
      const x = a[i];
      if (x === '--') { rest.push(...a.slice(i + 1)); break; }
      if (/^--[\w-]+(=.*)?$/.test(x)) { const [k, v] = x.slice(2).split('='); o[k] = v != null ? v : (withArg && withArg.indexOf('--' + k) >= 0 ? a[++i] : true); continue; }
      if (/^-[A-Za-z0-9]+$/.test(x) && !/^-\d+$/.test(x)) {
        for (let k = 1; k < x.length; k++) { const c = x[k]; if (withArg && withArg.indexOf(c) >= 0) { o[c] = x.slice(k + 1) || a[++i]; break; } o[c] = true; }
        continue;
      }
      rest.push(x);
    }
    return { o, rest };
  }
  TC.opts = opts;
  P.modeStr = function (n) {
    const t = n.t === 'd' ? 'd' : n.t === 'l' ? 'l' : '-';
    if (n.t === 'l') return 'lrwxrwxrwx';
    const m = n.mode; let s = t;
    const tri = (b, sp, ch) => (b & 4 ? 'r' : '-') + (b & 2 ? 'w' : '-') + (sp ? (b & 1 ? ch : ch.toUpperCase()) : (b & 1 ? 'x' : '-'));
    s += tri((m >> 6) & 7, m & 0o4000, 's') + tri((m >> 3) & 7, m & 0o2000, 's') + tri(m & 7, m & 0o1000, 't');
    return s;
  };
  P.c_ls = function (a) {
    const { o, rest } = opts(a);
    const long = o.l, all = o.a, almost = o.A, dirOnly = o.d, hum = o.h;
    const out = []; const paths = rest.length ? rest : ['.'];
    let code = 0;
    const size = (x) => { const s = x.t === 'd' ? 4096 : x.t === 'l' ? x.target.length : x.c.length; return hum && s >= 1024 ? (s / 1024).toFixed(1).replace('.0', '') + 'K' : String(s); };
    const line = (k, x) => this.modeStr(x) + ' ' + (x.t === 'd' ? 2 + Object.values(x.ch).filter((y) => y.t === 'd').length : 1) + ' ' + x.owner.padEnd(8) + ' ' + x.group.padEnd(8) + ' ' + size(x).padStart(5) + ' ' + TC.fmt.ls(x.mt || T0) + ' ' + k + (x.t === 'l' ? ' -> ' + x.target : '');
    const errs = [];
    for (const p of paths) {
      const l = this.lnode(p); const n = l && l.t === 'l' && !(long && !p.endsWith('/')) ? this.node(p) : l;
      if (!l) { errs.push('ls: impossible d’accéder à \'' + p + '\': Aucun fichier ou dossier de ce type'); code = 2; continue; }
      if (!n) { out.push(long ? line(p, l) : p); continue; }
      if (n.t !== 'd' || dirOnly || (l.t === 'l' && long && !p.endsWith('/'))) { out.push(long ? line(p, l.t === 'l' && long ? l : n) : p); continue; }
      if (!this.can(n, 4)) { errs.push('ls: impossible d’ouvrir le répertoire \'' + p + '\': Permission non accordée'); code = 2; continue; }
      let entries = Object.keys(n.ch).sort((x, y) => x.replace(/^\./, '').localeCompare(y.replace(/^\./, ''))).filter((k) => all || almost || k[0] !== '.').map((k) => [k, n.ch[k]]);
      if (all) entries.unshift(['.', n], ['..', this.node(p + '/..') || n]);
      if (paths.length > 1) out.push((out.length ? '\n' : '') + p + ':');
      if (long) { out.push('total ' + entries.length * 4); for (const [k, x] of entries) out.push(line(k, x)); }
      else if (entries.length) out.push(entries.map(([k, x]) => k + (x.t === 'd' ? '/' : '')).join('  '));
    }
    return { out: out.join('\n'), err: errs.join('\n') || undefined, code };
  };
  P.c_ll = function (a) { return this.c_ls(['-la'].concat(a)); };
  P.c_cat = function (a, input) {
    const { o, rest } = opts(a);
    if (!rest.length) return { out: (input || '').replace(/\n$/, '') };
    let t = ''; const errs = [];
    for (const f of rest) {
      if (f === '-') { t += input || ''; continue; }
      const n = this.node(f);
      if (!n) { errs.push('cat: ' + f + ': Aucun fichier ou dossier de ce type'); continue; }
      if (n.t === 'd') { errs.push('cat: ' + f + ': est un dossier'); continue; }
      if (!this.can(n, 4)) { errs.push('cat: ' + f + ': Permission non accordée'); continue; }
      t += n.c;
    }
    if (o.n) t = t.replace(/\n$/, '').split('\n').map((l, i) => String(i + 1).padStart(6) + '\t' + l).join('\n') + '\n';
    return { out: t, raw: true, err: errs.join('\n') || undefined, code: errs.length ? 1 : 0 };
  };
  P.c_mkdir = function (a) {
    const { o, rest } = opts(a, ['m']);
    const mode = o.m && /^[0-7]{3,4}$/.test(o.m) ? parseInt(o.m, 8) : null;
    for (const path of rest) {
      if (o.p) { let cur = ''; for (const part of this.abs(path).split('/').filter(Boolean)) { cur += '/' + part; if (!this.node(cur)) { const r = this.c_mkdir([cur]); if (r.err) return r; } } if (mode != null) this.node(path).mode = mode; continue; }
      const { dir, name } = this.parent(path);
      if (!dir) return { err: 'mkdir: impossible de créer le répertoire « ' + path + ' »: Aucun fichier ou dossier de ce type' };
      if (dir.ch[name]) return { err: 'mkdir: impossible de créer le répertoire « ' + path + ' »: Le fichier existe' };
      if (!this.can(dir, 3)) return { err: 'mkdir: impossible de créer le répertoire « ' + path + ' »: Permission non accordée' };
      dir.ch[name] = this.mkNode(dir, 'd'); if (mode != null) dir.ch[name].mode = mode | (dir.ch[name].mode & 0o2000);
    }
    return { out: '' };
  };
  P.c_touch = function (a) {
    const { rest } = opts(a, ['d', 't']);
    for (const p of rest) { const n = this.node(p); if (n) { if (!this.can(n, 2) && n.owner !== this.user) return { err: 'touch: impossible de faire un touch \'' + p + '\': Permission non accordée' }; n.mt = this.now(); continue; } const w = this.writeFile(p, '', false); if (w) return { err: w.replace('bash: ', 'touch: impossible de faire un touch \'').replace(/: (Permission|Aucun)/, '\': $1') }; }
    return { out: '' };
  };
  P.c_rm = function (a) {
    const { o, rest } = opts(a); const rec = o.r || o.R; const force = o.f;
    for (const p of rest) {
      const { dir, name } = this.parent(p); const n = dir && dir.ch && dir.ch[name];
      if (!n) { if (force) continue; return { err: 'rm: impossible de supprimer \'' + p + '\': Aucun fichier ou dossier de ce type' }; }
      if (n.t === 'd' && !rec) return { err: 'rm: impossible de supprimer \'' + p + '\': est un dossier (utilisez rm -r)' };
      if (!this.can(dir, 3)) return { err: 'rm: impossible de supprimer \'' + p + '\': Permission non accordée' };
      if (dir.mode & 0o1000 && this.user !== 'root' && n.owner !== this.user && dir.owner !== this.user) return { err: 'rm: impossible de supprimer \'' + p + '\': Opération non permise' + '\n↳ Labo : le dossier a le sticky bit (t) : seul le propriétaire du fichier peut le supprimer' };
      delete dir.ch[name];
    }
    return { out: '' };
  };
  P.c_rmdir = function (a) { for (const p of a) { const n = this.node(p); if (!n || n.t !== 'd') return { err: 'rmdir: impossible de supprimer \'' + p + '\'' }; if (Object.keys(n.ch).length) return { err: 'rmdir: impossible de supprimer \'' + p + '\': Le dossier n\'est pas vide' }; const r = this.c_rm(['-r', p]); if (r.err) return r; } return { out: '' }; };
  P.copyNode = function (n, dir, preserve) {
    const c = clone(n);
    const fix = (x) => { if (!preserve) { x.owner = this.user; x.group = this.user === 'root' ? 'root' : (dir.mode & 0o2000 ? dir.group : this.primaryGroup()); x.mt = this.now(); x.mode = x.mode & ~(this.user === 'root' ? 0 : 0o6000); } if (x.ch) for (const k in x.ch) fix(x.ch[k]); };
    fix(c); return c;
  };
  P.c_cp = function (a) {
    const { o, rest } = opts(a); const rec = o.r || o.R || o.a; const keep = o.p || o.a;
    if (rest.length < 2) return { err: 'cp: opérande de fichier cible manquant après \'' + (rest[0] || '') + '\'' };
    const dest = rest[rest.length - 1]; const srcs = rest.slice(0, -1);
    const dn = this.node(dest);
    for (const s of srcs) {
      const n = this.node(s); if (!n) return { err: 'cp: impossible d’évaluer \'' + s + '\': Aucun fichier ou dossier de ce type' };
      if (!this.can(n, 4)) return { err: 'cp: impossible d’ouvrir \'' + s + '\' en lecture: Permission non accordée' };
      if (n.t === 'd' && !rec) return { err: 'cp: -r non spécifié ; omission du répertoire \'' + s + '\'' };
      const target = dn && dn.t === 'd' ? dest.replace(/\/$/, '') + '/' + s.replace(/\/$/, '').split('/').pop() : dest;
      if (n.t === 'f') {
        const ex = this.node(target);
        if (ex && ex.t === 'f') { if (!this.can(ex, 2)) return { err: 'cp: impossible de créer le fichier standard \'' + target + '\': Permission non accordée' }; ex.c = n.c; ex.mt = this.now(); if (keep) { ex.mode = n.mode; ex.owner = n.owner; ex.group = n.group; } continue; }
        const pr = this.parent(target); if (!pr.dir) return { err: 'cp: impossible de créer le fichier standard \'' + target + '\': Aucun fichier ou dossier de ce type' };
        if (!this.can(pr.dir, 3)) return { err: 'cp: impossible de créer le fichier standard \'' + target + '\': Permission non accordée' };
        const c = this.copyNode(n, pr.dir, keep); if (!keep) c.mode = n.mode & ~this.umaskOf() & 0o777; pr.dir.ch[pr.name] = c;
      } else {
        const pr = this.parent(target); if (!pr.dir || !this.can(pr.dir, 3)) return { err: 'cp: impossible de créer le répertoire \'' + target + '\': Permission non accordée' };
        pr.dir.ch[pr.name] = this.copyNode(n, pr.dir, keep);
      }
    }
    return { out: '' };
  };
  P.c_mv = function (a) {
    const { rest } = opts(a);
    if (rest.length < 2) return { err: 'mv: opérande de fichier cible manquant' };
    const dest = rest[rest.length - 1]; const dn = this.node(dest);
    for (const s of rest.slice(0, -1)) {
      const sp = this.parent(s); const n = sp.dir && sp.dir.ch[sp.name];
      if (!n) return { err: 'mv: impossible d’évaluer \'' + s + '\': Aucun fichier ou dossier de ce type' };
      if (!this.can(sp.dir, 3)) return { err: 'mv: impossible de déplacer \'' + s + '\': Permission non accordée' };
      const target = dn && dn.t === 'd' ? dest.replace(/\/$/, '') + '/' + sp.name : dest;
      const tp = this.parent(target); if (!tp.dir) return { err: 'mv: impossible de déplacer \'' + s + '\' vers \'' + target + '\': Aucun fichier ou dossier de ce type' };
      if (!this.can(tp.dir, 3)) return { err: 'mv: impossible de déplacer \'' + s + '\' vers \'' + target + '\': Permission non accordée' };
      delete sp.dir.ch[sp.name]; tp.dir.ch[tp.name] = n;
    }
    return { out: '' };
  };
  P.c_ln = function (a) {
    const { o, rest } = opts(a);
    if (!o.s) return { err: 'ln : seuls les liens symboliques sont simulés (ln -s CIBLE LIEN)' };
    const [target, link0] = rest; if (!target) return { err: 'ln: opérande de fichier manquant' };
    let link = link0 || target.split('/').pop();
    const ln = this.node(link); if (ln && ln.t === 'd') link = link.replace(/\/$/, '') + '/' + target.split('/').pop();
    const pr = this.parent(link);
    if (!pr.dir) return { err: 'ln: impossible de créer le lien symbolique \'' + link + '\': Aucun fichier ou dossier de ce type' };
    if (pr.dir.ch[pr.name] && !o.f) return { err: 'ln: impossible de créer le lien symbolique \'' + link + '\': Le fichier existe' };
    if (!this.can(pr.dir, 3)) return { err: 'ln: impossible de créer le lien symbolique \'' + link + '\': Permission non accordée' };
    pr.dir.ch[pr.name] = { t: 'l', mode: 0o777, owner: this.user, group: this.primaryGroup(), target, mt: this.now() };
    return { out: '' };
  };
  P.c_readlink = function (a) { const { o, rest } = opts(a); const p = rest[0]; if (o.f) return { out: this.realpath(p) || '' }; const l = this.lnode(p); return l && l.t === 'l' ? { out: l.target } : { code: 1, out: '' }; };
  P.c_realpath = function (a) { return { out: this.realpath(a[0] || '.') || '' }; };
  P.c_basename = function (a) { let b = (a[0] || '').replace(/\/+$/, '').split('/').pop(); if (a[1] && b.endsWith(a[1])) b = b.slice(0, -a[1].length); return { out: b }; };
  P.c_dirname = function (a) { const s = (a[0] || '').replace(/\/+$/, ''); const i = s.lastIndexOf('/'); return { out: i < 0 ? '.' : i === 0 ? '/' : s.slice(0, i) }; };
  P.c_stat = function (a) {
    const { o, rest } = opts(a, ['c']);
    const out = [];
    for (const p of rest) {
      const n = this.lnode(p); if (!n) return { err: 'stat: impossible d’évaluer \'' + p + '\': Aucun fichier ou dossier de ce type' };
      const oct = (n.mode & 0o7777).toString(8);
      if (o.c) out.push(o.c.replace(/%a/g, oct).replace(/%A/g, this.modeStr(n)).replace(/%U/g, n.owner).replace(/%G/g, n.group).replace(/%n/g, p).replace(/%s/g, String(n.t === 'f' ? n.c.length : 4096)).replace(/%F/g, n.t === 'd' ? 'répertoire' : n.t === 'l' ? 'lien symbolique' : 'fichier régulier').replace(/%y/g, TC.fmt.iso(n.mt || T0)));
      else out.push('  Fichier : ' + p + (n.t === 'l' ? ' -> ' + n.target : '') + '\n   Taille : ' + (n.t === 'f' ? n.c.length : 4096) + '\t\t' + (n.t === 'd' ? 'répertoire' : n.t === 'l' ? 'lien symbolique' : 'fichier régulier') + '\nAccès : (' + oct.padStart(4, '0') + '/' + this.modeStr(n) + ')  UID : (' + ((this.users[n.owner] || {}).uid || 0) + '/' + n.owner.padStart(8) + ')   GID : (' + n.group + ')\nModif. : ' + TC.fmt.iso(n.mt || T0) + ' +0100');
    }
    return { out: out.join('\n') };
  };
  P.c_echo = function (a) { const r = []; BUILTIN.echo.call(this, a, { out: (s) => r.push(s) }); return { out: r.join(''), raw: true }; };
  P.c_tee = function (a, input) {
    const { o, rest } = opts(a); const text = input || '';
    for (const f of rest) { const e = this.writeFile(f, text, !!o.a); if (e) return { out: text, raw: true, err: e.replace('bash: ', 'tee: ') }; }
    return { out: text, raw: true };
  };
  P.c_true = () => ({ out: '' }); P.c_false = () => ({ out: '', code: 1 });
  P.c_sleep = function (a) { const s = parseFloat(a[0]) || 0; this.tick(Math.round(s)); return { out: '' }; };
  P.c_date = function (a) {
    const f = a.find((x) => x[0] === '+');
    if (a.indexOf('-s') >= 0 || a.indexOf('--set') >= 0) return { err: 'date : l’horloge du labo ne se règle pas (utilise « avance » pour faire passer le temps)' };
    if (a.indexOf('-I') >= 0) return { out: strftime('%F', this.now()) };
    return { out: f ? strftime(f.slice(1), this.now()) : TC.fmt.date(this.now()) };
  };
  P.c_seq = function (a) { const n = a.map(Number); const [s, st, e] = n.length === 1 ? [1, 1, n[0]] : n.length === 2 ? [n[0], 1, n[1]] : n; const out = []; for (let i = s; st > 0 ? i <= e : i >= e; i += st) { out.push(i); if (out.length > 10000) break; } return { out: out.join('\n') }; };
  P.c_head = function (a, input) {
    const { o, rest } = opts(a, ['n', 'c']); let n = o.n != null ? +o.n : 10;
    const num = a.find((x) => /^-\d+$/.test(x)); if (num) n = +num.slice(1);
    const files = rest.filter((x) => !/^-\d+$/.test(x));
    const r = this.readArg(files, input, 'head'); if (r.err) return { err: r.err };
    return { out: r.text.replace(/\n$/, '').split('\n').slice(0, n).join('\n') };
  };
  P.c_tail = function (a, input) {
    const { o, rest } = opts(a, ['n']); let n = o.n != null ? +String(o.n).replace('+', '') : 10;
    const num = a.find((x) => /^-\d+$/.test(x)); if (num) n = +num.slice(1);
    const r = this.readArg(rest.filter((x) => !/^-\d+$/.test(x)), input, 'tail'); if (r.err) return { err: r.err };
    const l = r.text.replace(/\n$/, '').split('\n');
    return { out: (o.f ? '' : '') + l.slice(-n).join('\n') + (o.f ? '\n↳ Labo : le suivi en temps réel (-f) n’est pas simulé ; relance la commande pour voir les nouvelles lignes.' : '') };
  };
  P.c_sort = function (a, input) {
    const { o, rest } = opts(a, ['k', 't']);
    const r = this.readArg(rest, input, 'sort'); if (r.err) return { err: r.err };
    let l = r.text.replace(/\n$/, '').split('\n'); if (l.length === 1 && l[0] === '') return { out: '' };
    const key = (s) => { if (!o.k) return s; const k = parseInt(o.k, 10); const parts = o.t ? s.split(o.t) : s.trim().split(/\s+/); return parts.slice(k - 1).join(o.t || ' '); };
    l.sort((x, y) => { const a1 = key(x), b1 = key(y); if (o.n || o.h) { const d = (parseFloat(a1) || 0) - (parseFloat(b1) || 0); if (d) return d; } return a1 < b1 ? -1 : a1 > b1 ? 1 : 0; });
    if (o.r) l.reverse();
    if (o.u) l = l.filter((x, i) => i === 0 || x !== l[i - 1]);
    return { out: l.join('\n') };
  };
  P.c_uniq = function (a, input) {
    const { o, rest } = opts(a);
    const r = this.readArg(rest, input, 'uniq'); if (r.err) return { err: r.err };
    const l = r.text.replace(/\n$/, '').split('\n'); const out = []; let prev = null, n = 0;
    for (const x of l.concat([null])) { if (x === prev) { n++; continue; } if (prev !== null && (!o.d || n > 1)) out.push(o.c ? String(n).padStart(7) + ' ' + prev : prev); prev = x; n = 1; }
    return { out: out.join('\n') };
  };
  P.c_wc = function (a, input) {
    const { o, rest } = opts(a);
    const r = this.readArg(rest, input, 'wc'); if (r.err) return { err: r.err };
    const t = r.text; const lines = (t.match(/\n/g) || []).length; const words = t.split(/\s+/).filter(Boolean).length;
    const f = rest.length === 1 ? ' ' + rest[0] : '';
    if (o.l) return { out: lines + f }; if (o.w) return { out: words + f }; if (o.c || o.m) return { out: t.length + f };
    return { out: lines + ' ' + words + ' ' + t.length + f };
  };
  P.c_cut = function (a, input) {
    const { o, rest } = opts(a, ['d', 'f', 'c']);
    const d = o.d != null ? String(o.d) : '\t';
    const r = this.readArg(rest, input, 'cut'); if (r.err) return { err: r.err };
    const sel = (spec, n) => { const out = []; for (const part of String(spec).split(',')) { const m = part.match(/^(\d*)-(\d*)$/); if (m) { const a1 = +(m[1] || 1), b1 = m[2] ? +m[2] : n; for (let i = a1; i <= b1; i++) out.push(i); } else out.push(+part); } return out; };
    return { out: r.text.replace(/\n$/, '').split('\n').map((l) => {
      if (o.c) return sel(o.c, l.length).map((i) => l[i - 1] || '').join('');
      if (!l.includes(d)) return l;
      const p = l.split(d); return sel(o.f || '1', p.length).map((i) => p[i - 1]).filter((x) => x != null).join(d);
    }).join('\n') };
  };
  P.c_tr = function (a, input) {
    const { o, rest } = opts(a);
    const exp = (s) => (s || '').replace(/\[:upper:\]/g, 'A-Z').replace(/\[:lower:\]/g, 'a-z').replace(/\[:digit:\]/g, '0-9').replace(/\[:space:\]/g, ' \t\n').replace(/(.)-(.)/g, (m, x, y) => { let r = ''; for (let c = x.charCodeAt(0); c <= y.charCodeAt(0); c++) r += String.fromCharCode(c); return r; }).replace(/\\n/g, '\n').replace(/\\t/g, '\t');
    let t = input || '';
    const s1 = exp(rest[0]), s2 = exp(rest[1]);
    if (o.d) t = [...t].filter((c) => !s1.includes(c)).join('');
    else if (o.s && !s2) t = t.replace(new RegExp('([' + s1.replace(/[\]\\^-]/g, '\\$&') + '])\\1+', 'g'), '$1');
    else t = [...t].map((c) => { const i = s1.indexOf(c); return i < 0 ? c : s2[Math.min(i, s2.length - 1)] || ''; }).join('');
    return { out: t, raw: true };
  };
  P.c_rev = function (a, input) { const r = this.readArg(a, input, 'rev'); return r.err ? { err: r.err } : { out: r.text.replace(/\n$/, '').split('\n').map((l) => [...l].reverse().join('')).join('\n') }; };
  P.c_nl = function (a, input) { const r = this.readArg(a, input, 'nl'); return r.err ? { err: r.err } : { out: r.text.replace(/\n$/, '').split('\n').map((l, i) => String(i + 1).padStart(6) + '\t' + l).join('\n') }; };
  P.c_grep = function (a, input) {
    const { o, rest } = opts(a, ['e', 'A', 'B', 'C', 'm']);
    let pats = o.e ? [o.e] : []; let files = rest;
    if (!pats.length) { if (!rest.length) return { err: 'Utilisation : grep [-i -n -v -c -E -r -o -w] MOTIF [FICHIER…]', code: 2 }; pats = [rest[0]]; files = rest.slice(1); }
    const flags = o.i ? 'i' : '';
    let re;
    const conv = (p) => o.F ? p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') : o.E ? p : p.replace(/\\\|/g, '|').replace(/\\\(/g, '(').replace(/\\\)/g, ')').replace(/\\\+/g, '+').replace(/\\\?/g, '?').replace(/\\\{/g, '{').replace(/\\\}/g, '}').replace(/(^|[^\\])\|/g, '$1\\|').replace(/(^|[^\\])\+/g, '$1\\+').replace(/(^|[^\\])\?/g, '$1\\?');
    try { re = new RegExp(pats.map((p) => (o.w ? '\\b(?:' + conv(p) + ')\\b' : conv(p))).join('|'), flags); } catch (e) { re = new RegExp(pats[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), flags); }
    const sources = [];
    if (!files.length) sources.push(['', input || '']);
    const errs = [];
    const walk = (p) => { const n = this.node(p); if (!n) { errs.push('grep: ' + p + ': Aucun fichier ou dossier de ce type'); return; } if (n.t === 'd') { if (o.r || o.R) { if (!this.can(n, 4)) { errs.push('grep: ' + p + ': Permission non accordée'); return; } for (const k of Object.keys(n.ch).sort()) walk(p.replace(/\/$/, '') + '/' + k); } else errs.push('grep: ' + p + ': est un dossier'); return; } if (!this.can(n, 4)) { errs.push('grep: ' + p + ': Permission non accordée'); return; } sources.push([p, n.c]); };
    files.forEach(walk);
    const multi = sources.length > 1 || o.r || o.R; const out = []; let total = 0;
    for (const [name, text] of sources) {
      const lines = text.replace(/\n$/, '').split('\n'); let c = 0;
      lines.forEach((l, i) => {
        if (text === '' ) return;
        if (re.test(l) === !!o.v) return;
        c++; if (o.m && c > +o.m) return;
        if (o.c || o.l || o.q) return;
        const pre = (multi && !o.h ? name + ':' : '') + (o.n ? (i + 1) + ':' : '');
        if (o.o) { const g = new RegExp(re.source, flags + 'g'); let m; while ((m = g.exec(l))) { out.push(pre + m[0]); if (!m[0]) g.lastIndex++; } }
        else out.push(pre + l);
      });
      total += c;
      if (o.c) out.push((multi ? name + ':' : '') + c);
      if (o.l && c) out.push(name);
    }
    if (o.q) return { out: '', code: total ? 0 : 1 };
    return { out: out.join('\n'), err: o.s ? undefined : errs.join('\n') || undefined, code: errs.length && !total ? 2 : total ? 0 : 1 };
  };
  P.c_egrep = function (a, input) { return this.c_grep(['-E'].concat(a), input); };
  // sed : s///, d, p, -n, -i, -E, adresses (numéro, $, /motif/, intervalle)
  P.c_sed = function (a, input) {
    const { o, rest } = opts(a, ['e']);
    const scripts = o.e ? [o.e] : [rest.shift()];
    if (!scripts[0]) return { err: 'Utilisation : sed [-i] [-n] [-E] \'s/motif/remplacement/g\' [FICHIER]' };
    const files = rest;
    const ere = o.E || o.r;
    const toRe = (p) => ere ? p : p.replace(/\\\(/g, '\u0002').replace(/\\\)/g, '\u0003').replace(/\(/g, '\\(').replace(/\)/g, '\\)').replace(/\u0002/g, '(').replace(/\u0003/g, ')').replace(/\\\+/g, '+').replace(/\\\?/g, '?').replace(/\\\|/g, '|').replace(/\\\{/g, '{').replace(/\\\}/g, '}');
    const cmds = [];
    for (const sc of scripts) for (const part of sc.split(/;(?![^/]*\/[^/]*\/)/)) {
      let s = part.trim(); if (!s) continue;
      let addr = null, m;
      if ((m = s.match(/^(\d+|\$|\/(?:[^/\\]|\\.)*\/)(?:,(\d+|\$|\/(?:[^/\\]|\\.)*\/))?/))) { addr = [m[1], m[2] || null]; s = s.slice(m[0].length).trim(); }
      const A1 = (x) => x == null ? null : /^\d+$/.test(x) ? +x : x === '$' ? '$' : new RegExp(toRe(x.slice(1, -1)));
      const ad = addr ? [A1(addr[0]), A1(addr[1])] : null;
      if (s[0] === 's') {
        const dl = s[1]; const pp = []; let cur = ''; for (let i = 2; i < s.length; i++) { if (s[i] === '\\' && s[i + 1] === dl) { cur += dl; i++; continue; } if (s[i] === dl) { pp.push(cur); cur = ''; continue; } cur += s[i]; } pp.push(cur);
        if (pp.length < 3) return { err: 'sed: -e expression n°1, caractère ' + s.length + ': commande « s » inachevée' };
        const fl = pp[2]; let re;
        try { re = new RegExp(toRe(pp[0]), (fl.includes('g') ? 'g' : '') + (fl.includes('I') || fl.includes('i') ? 'i' : '')); } catch (e) { return { err: 'sed: expression rationnelle incorrecte' }; }
        cmds.push({ ad, k: 's', re, rep: pp[1].replace(/\\(\d)/g, '$$$1').replace(/(^|[^\\])&/g, '$1$$&').replace(/\\&/g, '&').replace(/\\n/g, '\n'), p: fl.includes('p') });
      } else if (s === 'd') cmds.push({ ad, k: 'd' });
      else if (s === 'p') cmds.push({ ad, k: 'p' });
      else if (s[0] === 'a' || s[0] === 'i' || s[0] === 'c') cmds.push({ ad, k: s[0], text: s.slice(1).replace(/^\\?\s*/, '') });
      else if (s === 'q') cmds.push({ ad, k: 'q' });
      else return { err: 'sed: -e expression n°1, caractère 1: commande inconnue: « ' + s[0] + ' »' };
    }
    const apply = (text) => {
      const lines = text.replace(/\n$/, '').split('\n'); if (text === '') return '';
      const out = []; const inRange = cmds.map(() => false);
      for (let i = 0; i < lines.length; i++) {
        let l = lines[i]; let del = false; let quit = false; const before = []; const after = [];
        const isLast = i === lines.length - 1;
        const hit = (x, li) => x == null ? false : typeof x === 'number' ? li + 1 === x : x === '$' ? isLast : x.test(lines[li]);
        for (let k = 0; k < cmds.length && !del; k++) {
          const c = cmds[k]; let ok = true;
          if (c.ad) {
            if (!c.ad[1]) ok = hit(c.ad[0], i);
            else { if (!inRange[k] && hit(c.ad[0], i)) { inRange[k] = true; ok = true; } else if (inRange[k]) { ok = true; if (typeof c.ad[1] === 'number' ? i + 1 >= c.ad[1] : hit(c.ad[1], i)) inRange[k] = false; } else ok = false; }
          }
          if (!ok) continue;
          if (c.k === 's') { const n2 = l.replace(c.re, c.rep); if (n2 !== l && c.p) after.push(n2); l = n2; }
          else if (c.k === 'd') del = true;
          else if (c.k === 'p') after.push(l);
          else if (c.k === 'a') after.push(c.text); else if (c.k === 'i') before.push(c.text); else if (c.k === 'c') { before.push(c.text); del = true; }
          else if (c.k === 'q') quit = true;
        }
        out.push(...before); if (!del && !o.n) out.push(l); out.push(...after);
        if (quit) break;
      }
      return out.join('\n') + (out.length ? '\n' : '');
    };
    if (o.i) {
      if (!files.length) return { err: 'sed: aucun fichier en entrée' };
      for (const f of files) {
        const n = this.node(f); if (!n) return { err: 'sed: impossible de lire ' + f + ': Aucun fichier ou dossier de ce type' };
        if (!this.can(n, 4)) return { err: 'sed: impossible de lire ' + f + ': Permission non accordée' };
        const pr = this.parent(this.realpath(f));
        if (!this.can(pr.dir, 3)) return { err: 'sed: impossible de créer le fichier temporaire ' + pr.path.replace(/[^/]+$/, '') + 'sedXXXXXX: Permission non accordée' };
        n.c = apply(n.c); n.mt = this.now();
      }
      return { out: '' };
    }
    const r = this.readArg(files, input, 'sed'); if (r.err) return { err: r.err.replace('sed: ', 'sed: impossible de lire ') };
    return { out: apply(r.text), raw: true };
  };
  // awk minimal : [-F sep] '[/motif/ | $N==x] { print … }' et END { print NR }
  P.c_awk = function (a, input) {
    const { o, rest } = opts(a, ['F', 'v']);
    const prog = rest[0]; if (!prog) return { err: 'Utilisation : awk [-F séparateur] \'{print $1}\' [FICHIER]' };
    const r = this.readArg(rest.slice(1), input, 'awk'); if (r.err) return { err: r.err };
    const fs = o.F ? (o.F === '\\t' ? '\t' : o.F) : null;
    const blocks = []; const re = /\s*(BEGIN|END|\/(?:[^/\\]|\\.)*\/|\$\d+\s*[=!~<>]=?\s*"?[^{"]*"?|NR\s*[=<>!]=?\s*\d+)?\s*\{([^}]*)\}/g; let m;
    while ((m = re.exec(prog))) blocks.push({ cond: (m[1] || '').trim(), body: m[2] });
    if (!blocks.length) { if (/^\s*\/.*\/\s*$/.test(prog)) blocks.push({ cond: prog.trim(), body: 'print' }); else return { err: 'awk : programme non pris en charge par la simulation (utilise {print $N}, /motif/ {print}, -F)' }; }
    const lines = r.text.replace(/\n$/, '').split('\n').filter((x, i, arr) => !(r.text === '' && i === 0));
    const out = []; const vars = { NR: 0 };
    const fieldsOf = (l) => fs ? l.split(fs) : l.trim().split(/\s+/);
    const val = (expr, l, f) => {
      expr = expr.trim();
      if (/^"/.test(expr)) return expr.slice(1, -1).replace(/\\t/g, '\t').replace(/\\n/g, '\n');
      if (expr === '$0') return l; if (/^\$\d+$/.test(expr)) return f[+expr.slice(1) - 1] || '';
      if (expr === '$NF') return f[f.length - 1] || ''; if (expr === 'NF') return String(f.length); if (expr === 'NR') return String(vars.NR);
      if (/^[A-Za-z_]\w*$/.test(expr)) return String(vars[expr] != null ? vars[expr] : '');
      return expr;
    };
    const run = (body, l, f) => {
      for (const st of body.split(';').map((x) => x.trim()).filter(Boolean)) {
        let mm;
        if ((mm = st.match(/^print\s*(.*)$/))) { const args = mm[1] ? mm[1].split(/\s*,\s*/) : ['$0']; out.push(args.map((x) => x.split(/\s+(?=(?:[^"]*"[^"]*")*[^"]*$)/).map((y) => val(y, l, f)).join('')).join(' ')); }
        else if ((mm = st.match(/^([A-Za-z_]\w*)\s*\+=\s*(.+)$/))) vars[mm[1]] = (+vars[mm[1]] || 0) + (+val(mm[2], l, f) || 0);
        else if ((mm = st.match(/^([A-Za-z_]\w*)\+\+$/))) vars[mm[1]] = (+vars[mm[1]] || 0) + 1;
        else if ((mm = st.match(/^([A-Za-z_]\w*)\s*=\s*(.+)$/))) vars[mm[1]] = val(mm[2], l, f);
      }
    };
    const test = (cond, l, f) => {
      if (!cond) return true;
      if (cond[0] === '/') return new RegExp(cond.slice(1, -1)).test(l);
      let mm;
      if ((mm = cond.match(/^\$(\d+)\s*(==|!=|~|>=|<=|>|<)\s*"?([^"]*)"?$/))) { const x = f[+mm[1] - 1] || ''; const y = mm[3]; switch (mm[2]) { case '==': return x === y; case '!=': return x !== y; case '~': return new RegExp(y).test(x); case '>': return +x > +y; case '<': return +x < +y; case '>=': return +x >= +y; case '<=': return +x <= +y; } }
      if ((mm = cond.match(/^NR\s*(==|>|<|>=|<=|!=)\s*(\d+)$/))) { const x = vars.NR, y = +mm[2]; return mm[1] === '==' ? x === y : mm[1] === '>' ? x > y : mm[1] === '<' ? x < y : mm[1] === '>=' ? x >= y : mm[1] === '<=' ? x <= y : x !== y; }
      return true;
    };
    for (const b of blocks) if (b.cond === 'BEGIN') run(b.body, '', []);
    for (const l of lines) { vars.NR++; const f = fieldsOf(l); for (const b of blocks) if (b.cond !== 'BEGIN' && b.cond !== 'END' && test(b.cond, l, f)) run(b.body, l, f); }
    for (const b of blocks) if (b.cond === 'END') run(b.body, '', []);
    return { out: out.join('\n') };
  };
  P.c_find = function (a, input, ctx) {
    let i = 0; const starts = [];
    while (i < a.length && a[i][0] !== '-' && a[i] !== '!' && a[i] !== '(') starts.push(a[i++]);
    if (!starts.length) starts.push('.');
    const tests = []; let action = null; let neg = false; let maxd = Infinity, mind = 0;
    for (; i < a.length; i++) {
      const k = a[i], v = a[i + 1];
      if (k === '!' || k === '-not') { neg = true; continue; }
      const add = (fn) => { const ng = neg; tests.push((p, n, d) => ng ? !fn(p, n, d) : fn(p, n, d)); neg = false; };
      if (k === '-name' || k === '-iname') { const re = globRe(v); const re2 = new RegExp(re.source, k === '-iname' ? 'i' : ''); add((p) => re2.test(p.split('/').pop())); i++; }
      else if (k === '-type') { add((p, n) => v === 'f' ? n.t === 'f' : v === 'd' ? n.t === 'd' : v === 'l' ? n.t === 'l' : false); i++; }
      else if (k === '-user') { add((p, n) => n.owner === v); i++; }
      else if (k === '-group') { add((p, n) => n.group === v); i++; }
      else if (k === '-mtime' || k === '-mmin') { const unit = k === '-mtime' ? 86400 : 60; const num = parseInt(v, 10); const sign = v[0]; add((p, n) => { const age = Math.floor((this.now() - (n.mt || T0)) / unit); return sign === '+' ? age > Math.abs(num) : sign === '-' ? age < Math.abs(num) : age === num; }); i++; }
      else if (k === '-perm') { const want = parseInt(v.replace(/^[-/]/, ''), 8); add((p, n) => v[0] === '-' ? (n.mode & want) === want : v[0] === '/' ? (n.mode & want) !== 0 : (n.mode & 0o7777) === want); i++; }
      else if (k === '-size') { const num = parseInt(v.replace(/[+-]/, ''), 10) * (/k$/.test(v) ? 1024 : /M$/.test(v) ? 1048576 : /c$/.test(v) ? 1 : 512); add((p, n) => { const s = n.t === 'f' ? n.c.length : 0; return v[0] === '+' ? s > num : v[0] === '-' ? s < num : s === num; }); i++; }
      else if (k === '-empty') add((p, n) => n.t === 'f' ? n.c === '' : n.t === 'd' && !Object.keys(n.ch).length);
      else if (k === '-maxdepth') { maxd = +v; i++; } else if (k === '-mindepth') { mind = +v; i++; }
      else if (k === '-delete' || k === '-print' || k === '-ls') action = { k: k.slice(1) };
      else if (k === '-exec') { const j = a.indexOf(';', i); const j2 = a.indexOf('+', i); const end = j >= 0 ? j : j2; if (end < 0) return { err: 'find: paramètre manquant pour « -exec »' }; action = { k: 'exec', cmd: a.slice(i + 1, end), plus: end === j2 && j < 0 }; i = end; }
      else if (k === '-o' || k === '-a' || k === '(' || k === ')') { /* simplifié */ }
      else return { err: 'find: prédicat inconnu « ' + k + ' »' };
    }
    const hits = []; const errs = [];
    const walk = (p, n, d) => {
      if (d >= mind && tests.every((t) => t(p, n, d))) hits.push([p, n]);
      if (n.t === 'd' && d < maxd) {
        if (!this.can(n, 5)) { errs.push('find: \'' + p + '\': Permission non accordée'); return; }
        for (const k of Object.keys(n.ch).sort()) walk((p === '/' ? '' : p.replace(/\/$/, '')) + '/' + k, n.ch[k], d + 1);
      }
    };
    for (const s of starts) { const n = this.lnode(s); if (!n) { errs.push('find: \'' + s + '\': Aucun fichier ou dossier de ce type'); continue; } walk(s, n.t === 'l' ? (this.node(s) || n) : n, 0); }
    const out = [];
    if (!action || action.k === 'print') hits.forEach(([p]) => out.push(p));
    else if (action.k === 'ls') hits.forEach(([p, n]) => out.push(this.modeStr(n) + ' ' + n.owner + ' ' + n.group + ' ' + p));
    else if (action.k === 'delete') { for (const [p] of hits.reverse()) { const r = this.c_rm(['-rf', p]); if (r.err) errs.push(r.err.replace('rm:', 'find:')); } }
    else if (action.k === 'exec') {
      const c = ctx || this.ctxTop([]); let buf = ''; const sub = Object.create(c); sub.out = (s) => { buf += s; }; sub.err = (s) => { errs.push(s.replace(/\n$/, '')); };
      if (action.plus) this.execArgv(action.cmd.map((x) => x === '{}' ? null : x).flatMap((x) => x === null ? hits.map(([p]) => p) : [x]), sub);
      else for (const [p] of hits) this.execArgv(action.cmd.map((x) => x.split('{}').join(p)), sub);
      if (buf) out.push(buf.replace(/\n$/, ''));
    }
    return { out: out.join('\n'), err: errs.join('\n') || undefined, code: errs.length ? 1 : 0 };
  };
  // tar : archives simulées (contenu sérialisé), c/x/t, z
  P.c_tar = function (a) {
    let mode = null, file = null; const rest = []; let dir = null; let verbose = false;
    for (let i = 0; i < a.length; i++) {
      const x = a[i];
      if (x === '-C') { dir = a[++i]; continue; }
      if ((/^-?[cxtzvfjpP]+$/.test(x) && i === 0) || /^-[cxtzvfjpP]+$/.test(x)) { for (const c of x.replace('-', '')) { if ('cxt'.includes(c)) mode = c; if (c === 'v') verbose = true; if (c === 'f') file = a[++i]; } continue; }
      if (x === '--create') mode = 'c'; else if (x === '--extract') mode = 'x'; else if (x === '--list') mode = 't'; else if (x.startsWith('--file=')) file = x.slice(7); else if (x[0] !== '-') rest.push(x);
    }
    if (!mode || !file) return { err: 'tar : utilisation : tar czf ARCHIVE.tar.gz FICHIERS…  |  tar tzf ARCHIVE  |  tar xzf ARCHIVE [-C DOSSIER]' };
    if (mode === 'c') {
      if (!rest.length) return { err: 'tar: Refus lâche de créer une archive vide' };
      const items = []; const names = []; const errs = [];
      for (const p of rest) { const n = this.node(p); if (!n) { errs.push('tar: ' + p + ' : stat impossible: Aucun fichier ou dossier de ce type'); continue; } if (!this.can(n, 4)) { errs.push('tar: ' + p + ' : open impossible: Permission non accordée'); continue; } const rel = p.replace(/^\/+/, ''); items.push([rel, n]); const lst = (q, x) => { names.push(q + (x.t === 'd' ? '/' : '')); if (x.t === 'd') for (const k of Object.keys(x.ch).sort()) lst(q + '/' + k, x.ch[k]); }; lst(rel, n); }
      const e = this.writeFile(file, 'TAR-SIM\n' + JSON.stringify(items) + '\n', false);
      if (e) return { err: e.replace('bash: ', 'tar: ') };
      const msg = []; if (rest.some((p) => p.startsWith('/'))) msg.push('tar: Suppression de « / » au début des noms des membres');
      return { out: verbose ? names.join('\n') : '', err: msg.concat(errs).join('\n') || undefined, code: errs.length ? 2 : 0 };
    }
    const n = this.node(file); if (!n) return { err: 'tar: ' + file + ' : open impossible: Aucun fichier ou dossier de ce type\ntar: Error is not recoverable: exiting now' };
    if (!this.can(n, 4)) return { err: 'tar: ' + file + ' : open impossible: Permission non accordée' };
    if (!/^TAR-SIM\n/.test(n.c)) return { err: 'tar: Ceci ne ressemble pas à une archive de type « tar »' };
    const items = JSON.parse(n.c.slice(8));
    if (mode === 't') { const names = []; for (const [rel, x] of items) { const lst = (q, y) => { names.push(q + (y.t === 'd' ? '/' : '')); if (y.t === 'd') for (const k of Object.keys(y.ch).sort()) lst(q + '/' + k, y.ch[k]); }; lst(rel, x); } return { out: names.join('\n') }; }
    const base = dir || '.';
    for (const [rel, x] of items) { const target = base.replace(/\/$/, '') + '/' + rel; const pr = this.parent(target); if (!pr.dir) this.c_mkdir(['-p', target.slice(0, target.lastIndexOf('/'))]); const p2r = this.parent(target); if (!p2r.dir || !this.can(p2r.dir, 3)) return { err: 'tar: ' + rel + ' : open impossible: Permission non accordée' }; p2r.dir.ch[p2r.name] = this.copyNode(x, p2r.dir, this.user === 'root'); }
    return { out: '' };
  };
  P.c_gzip = function (a) { const f = a.filter((x) => x[0] !== '-')[0]; const n = f && this.node(f); if (!n) return { err: 'gzip: ' + f + ': Aucun fichier ou dossier de ce type' }; const r = this.c_mv([f, f + '.gz']); return r; };
  P.c_gunzip = function (a) { const f = a.filter((x) => x[0] !== '-')[0]; if (!f || !this.node(f)) return { err: 'gzip: ' + f + ': Aucun fichier ou dossier de ce type' }; return this.c_mv([f, f.replace(/\.gz$/, '')]); };
  P.c_zcat = function (a) { return this.c_cat(a); };
  P.c_diff = function (a) {
    const [x, y] = a.filter((z) => z[0] !== '-'); const nx = this.node(x || ''), ny = this.node(y || '');
    if (!nx || !ny) return { err: 'diff: ' + (!nx ? x : y) + ': Aucun fichier ou dossier de ce type', code: 2 };
    if (nx.c === ny.c) return { out: '' };
    const l1 = nx.c.replace(/\n$/, '').split('\n'), l2 = ny.c.replace(/\n$/, '').split('\n'); const out = [];
    const n = Math.max(l1.length, l2.length);
    for (let i = 0; i < n; i++) if (l1[i] !== l2[i]) { out.push((i + 1) + 'c' + (i + 1)); if (l1[i] != null) out.push('< ' + l1[i]); out.push('---'); if (l2[i] != null) out.push('> ' + l2[i]); }
    return { out: out.join('\n'), code: 1 };
  };
  P.c_xargs = function (a, input, ctx) {
    const items = (input || '').split(/\s+/).filter(Boolean); const cmd = a.length ? a : ['echo'];
    let buf = ''; const sub = Object.create(ctx || this.ctxTop([])); sub.out = (s) => { buf += s; };
    const code = this.execArgv(cmd.concat(items), sub);
    return { out: buf, raw: true, code };
  };
  P.c_which = function (a) { const out = []; let code = 0; for (const x of a) { const p = this.which(x); if (p) out.push(p); else code = 1; } return { out: out.join('\n'), code }; };
  P.c_env = function () { const v = Object.assign({ USER: this.user, HOME: (this.users[this.user] || {}).home, PATH: this.var('PATH'), SHELL: '/bin/bash', LANG: 'fr_FR.UTF-8', PWD: this.cwd }, this.sys.env); return { out: Object.keys(v).map((k) => k + '=' + v[k]).join('\n') }; };
  P.c_printenv = function (a) { if (a[0]) { const v = this.var(a[0]); return v == null ? { out: '', code: 1 } : { out: v }; } return this.c_env(); };
  P.c_uname = function (a) { return { out: a.some((x) => /a/.test(x)) ? 'Linux srv-ciel 6.1.0-28-amd64 #1 SMP PREEMPT_DYNAMIC Debian 6.1.119-1 x86_64 GNU/Linux' : a.some((x) => /r/.test(x)) ? '6.1.0-28-amd64' : 'Linux' }; };
  P.c_hostnamectl = function () { return { out: ' Static hostname: srv-ciel\n Operating System: Debian GNU/Linux 12 (bookworm)\n          Kernel: Linux 6.1.0-28-amd64\n    Architecture: x86-64' }; };
  P.c_lsb_release = function () { return { out: 'Distributor ID:\tDebian\nDescription:\tDebian GNU/Linux 12 (bookworm)\nRelease:\t12\nCodename:\tbookworm' }; };
  P.c_uptime = function () { const up = Math.floor((this.now() - T0) / 60) + 47; return { out: ' ' + strftime('%T', this.now()) + ' up ' + Math.floor(up / 60) + ':' + p2(up % 60) + ',  1 user,  load average: 0,08, 0,03, 0,01' }; };
  P.c_df = function () { return { out: 'Sys. de fichiers Taille Utilisé Dispo Uti% Monté sur\nudev               977M       0  977M   0% /dev\n/dev/sda1           19G    2,1G   16G  12% /\ntmpfs              197M    1,1M  196M   1% /run' }; };
  P.c_free = function () { return { out: '               total       utilisé      libre     partagé tamp/cache   disponible\nMem:         2014060      318420     1203348        1204      492292     1535724\nÉchange:      998396           0      998396' }; };
  P.c_du = function (a) { const { rest } = opts(a); const p = rest[0] || '.'; const n = this.node(p); if (!n) return { err: 'du: impossible d’accéder à \'' + p + '\'' }; let s = 0; const w = (x) => { s += x.t === 'f' ? x.c.length : 4096; if (x.ch) for (const k in x.ch) w(x.ch[k]); }; w(n); return { out: Math.max(4, Math.ceil(s / 1024)) + 'K\t' + p }; };
  P.c_clear = function () { return { out: '\f', raw: true }; };
  P.c_reset = P.c_clear;
  P.c_history = function (a) { if (a[0] === '-c') { this.history = []; return { out: '' }; } return { out: this.history.map((h, i) => String(i + 1).padStart(5) + '  ' + h).join('\n') }; };
  P.c_file = function (a) { const p = a[0]; const n = this.node(p || ''); if (!n) return { err: p + ': cannot open' }; const c = n.t === 'd' ? 'directory' : /^#!.*bash/.test(n.c) ? 'Bourne-Again shell script, UTF-8 Unicode text executable' : /^#!/.test(n.c) ? 'script, ASCII text executable' : /^TAR-SIM/.test(n.c) ? 'gzip compressed data' : /-----BEGIN CERTIFICATE/.test(n.c) ? 'PEM certificate' : n.c ? 'ASCII text' : 'empty'; return { out: p + ': ' + c }; };
  P.c_md5sum = function (a) { const n = this.node(a[0] || ''); if (!n) return { err: 'md5sum: ' + a[0] + ': Aucun fichier ou dossier de ce type' }; let h = 0; for (const c of n.c) h = (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0; return { out: (h.toString(16).padStart(8, '0').repeat(4)) + '  ' + a[0] }; };
  P.c_sha256sum = P.c_md5sum;

  /* ---------------- aide ---------------- */
  P.c_help = function (a) {
    const sections = TC.HELP || [];
    return { out: 'Terminal Linux SIMULÉ du labo (Debian 12), utilisateur « etudiant ».\nShell : variables, $( ), tubes |, redirections > >> 2> 2>&1 <, ; && ||, scripts (if, for, while, case, fonctions).\n' +
      'Fichiers : ls [-la] cd pwd cat mkdir [-p] touch rm [-r] cp [-r] mv ln -s find stat tar\n' +
      'Texte    : grep sed awk cut sort uniq wc head tail tr tee diff · éditeur : nano FICHIER\n' + sections.join('\n') };
  };
  TC.HELP = TC.HELP || [];

  /* ---------------- initialisation du système ---------------- */
  INIT.push((t, sys) => {
    sys.umask = { root: 0o022, etudiant: 0o022 };
    for (const d of ['/usr/local/bin', '/usr/local/sbin', '/srv', '/opt', '/etc/skel', '/var/lib', '/var/backups', '/etc/profile.d']) if (!t.node(d)) t.mkdirs(d);
    const home = t.node('/home/etudiant');
    if (home && !home.ch['.bashrc']) home.ch['.bashrc'] = { t: 'f', mode: 0o644, owner: 'etudiant', group: 'etudiant', c: '# ~/.bashrc : lu par les shells interactifs\nalias ll=\'ls -l\'\n', mt: T0 };
    if (home && !home.ch['.profile']) home.ch['.profile'] = { t: 'f', mode: 0o644, owner: 'etudiant', group: 'etudiant', c: '# ~/.profile : lu à la connexion\nif [ -f "$HOME/.bashrc" ]; then\n  . "$HOME/.bashrc"\nfi\n', mt: T0 };
    if (!t.node('/etc/skel/.bashrc')) { t.put('/etc/skel/.bashrc', '# ~/.bashrc : lu par les shells interactifs\nalias ll=\'ls -l\'\n'); t.put('/etc/skel/.profile', '# ~/.profile : lu à la connexion\nif [ -f "$HOME/.bashrc" ]; then\n  . "$HOME/.bashrc"\nfi\n'); }
    // dates de modification de départ
    const stamp = (n) => { if (n.mt == null) n.mt = T0 - 86400 * 5; if (n.ch) for (const k in n.ch) stamp(n.ch[k]); };
    stamp(t.fs);
  });
  return TC;
});
