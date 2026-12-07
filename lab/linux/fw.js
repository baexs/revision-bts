/* =====================================================================
   Serveur Linux simulé — 7/7 : pare-feu nftables et ufw.
   nft (tables, chaînes de base, règles, handles, nft -f, nft -c -f,
   /etc/nftables.conf chargé au démarrage si nftables.service est
   « enabled ») et ufw (default, allow/deny/limit, from/to/port/proto,
   profils d'applications, status numbered/verbose, delete).
   Un paquet entrant traverse iptables, puis nftables, puis ufw :
   inbound() donne le verdict et la couche qui bloque.
   ===================================================================== */
(function (root, f) {
  if (typeof module === 'object' && module.exports) module.exports = f(require('../term.js'));
  else f(root.TermCore);
})(typeof window !== 'undefined' ? window : globalThis, function (TC) {
  'use strict';
  const P = TC.TermSim.prototype; const UNITS = TC.UNITS, PKGS = TC.PKGS, CMD_PKG = TC.CMD_PKG;
  const SVC = { ssh: 22, http: 80, https: 443, domain: 53, dns: 53, ftp: 21, smtp: 25, mqtt: 1883, bootps: 67, ntp: 123, telnet: 23, mysql: 3306, 'microsoft-ds': 445 };
  const portOf = (x) => /^\d+$/.test(x) ? +x : SVC[x];

  /* ------------------------------------------------------------------
     nftables
     ------------------------------------------------------------------ */
  function nftTokens(text) {
    const out = []; let i = 0, line = 1;
    while (i < text.length) {
      const c = text[i];
      if (c === '\n') { out.push({ v: '\n', line }); line++; i++; continue; }
      if (/\s/.test(c)) { i++; continue; }
      if (c === '#') { while (i < text.length && text[i] !== '\n') i++; continue; }
      if (c === '\\' && text[i + 1] === '\n') { i += 2; line++; continue; }
      if ('{};,'.includes(c)) { out.push({ v: c, line }); i++; continue; }
      if (c === '"') { const j = text.indexOf('"', i + 1); out.push({ v: text.slice(i + 1, j < 0 ? text.length : j), q: true, line }); i = (j < 0 ? text.length : j) + 1; continue; }
      let j = i; while (j < text.length && !/[\s{};,"#]/.test(text[j])) j++;
      out.push({ v: text.slice(i, j), line }); i = j;
    }
    return out;
  }
  const PRIO = { raw: -300, mangle: -150, dstnat: -100, filter: 0, security: 50, srcnat: 100 };
  // une règle (liste de mots) → { m: [critères], verdict, counter, text }
  function nftRule(words) {
    // « a , b » hors accolades → « a,b » (ex : ct state established,related)
    const ww = []; let depth = 0;
    for (let i = 0; i < words.length; i++) { const x = words[i]; if (x === '{') depth++; if (x === '}') depth--; if (x === ',' && depth === 0 && ww.length && words[i + 1]) { ww[ww.length - 1] += ',' + words[++i]; continue; } ww.push(x); }
    words = ww;
    const r = { m: [], verdict: null, text: words.join(' ').replace(/ , /g, ', ').replace(/\{ /g, '{ ').replace(/ \}/g, ' }') };
    const set = (i) => { if (words[i] !== '{') return [[words[i]], i + 1]; const v = []; let j = i + 1; while (j < words.length && words[j] !== '}') { if (words[j] !== ',') v.push(words[j]); j++; } return [v, j + 1]; };
    for (let i = 0; i < words.length;) {
      const w = words[i];
      if (w === 'counter') { r.counter = true; i++; continue; }
      if (w === 'accept' || w === 'drop' || w === 'reject') { r.verdict = w; i++; if (words[i] === 'with') i += 3; continue; }
      if (w === 'log') { i++; if (words[i] === 'prefix') i += 2; continue; }
      if (w === 'limit') { i += 3; if (words[i] === 'burst') i += 3; continue; }
      if (w === 'iif' || w === 'iifname' || w === 'oif' || w === 'oifname') { const neg = words[i + 1] === '!='; const [v, j] = set(i + (neg ? 2 : 1)); r.m.push({ k: w.startsWith('i') ? 'iif' : 'oif', v, neg }); i = j; continue; }
      if (w === 'ip' && (words[i + 1] === 'saddr' || words[i + 1] === 'daddr')) { const neg = words[i + 2] === '!='; const [v, j] = set(i + (neg ? 3 : 2)); for (const x of v) if (!/^\d+\.\d+\.\d+\.\d+(\/\d+)?$/.test(x)) return { err: 'Error: Could not resolve hostname: ' + x }; r.m.push({ k: words[i + 1] === 'saddr' ? 'src' : 'dst', v, neg }); i = j; continue; }
      if (w === 'ip' && words[i + 1] === 'protocol') { const [v, j] = set(i + 2); r.m.push({ k: 'proto', v }); i = j; continue; }
      if ((w === 'tcp' || w === 'udp' || w === 'th') && (words[i + 1] === 'dport' || words[i + 1] === 'sport')) { const neg = words[i + 2] === '!='; const [v, j] = set(i + (neg ? 3 : 2)); const ports = []; for (const x of v) { const mm = String(x).match(/^(\d+)-(\d+)$/); if (mm) ports.push([+mm[1], +mm[2]]); else { const p = portOf(x); if (!p) return { err: 'Error: Could not resolve service: Servname not supported for ai_socktype\n' + words.join(' ') }; ports.push([p, p]); } } if (w !== 'th') r.m.push({ k: 'proto', v: [w] }); r.m.push({ k: words[i + 1], v: ports, neg }); i = j; continue; }
      if (w === 'ct' && words[i + 1] === 'state') { const [v, j] = set(i + 2); const vv = v.flatMap((x) => x.split(',')).map((x) => x.trim().toUpperCase()).filter(Boolean); for (const x of vv) if (['NEW', 'ESTABLISHED', 'RELATED', 'INVALID', 'UNTRACKED'].indexOf(x) < 0) return { err: 'Error: syntax error, unexpected string, expecting ct state value\n' + words.join(' ') }; r.m.push({ k: 'state', v: vv }); i = j; continue; }
      if ((w === 'icmp' || w === 'icmpv6') && words[i + 1] === 'type') { const [v, j] = set(i + 2); r.m.push({ k: 'proto', v: ['icmp'] }); r.m.push({ k: 'icmp', v }); i = j; continue; }
      if (w === 'meta' && words[i + 1] === 'l4proto') { const [v, j] = set(i + 2); r.m.push({ k: 'proto', v: v.map((x) => x === 'ipv6-icmp' ? 'icmp' : x) }); i = j; continue; }
      if (w === 'tcp' || w === 'udp' || w === 'icmp') { r.m.push({ k: 'proto', v: [w] }); i++; continue; }
      return { err: 'Error: syntax error, unexpected ' + (w === '{' || w === '}' ? '\'' + w + '\'' : 'string') + (w ? ' (« ' + w + ' »)' : '') + '\n' + words.join(' ') };
    }
    return r;
  }
  function nftMatch(r, p) {
    for (const c of r.m) {
      let ok;
      switch (c.k) {
        case 'iif': ok = c.v.indexOf(p.iif) >= 0; break; case 'oif': ok = c.v.indexOf(p.oif) >= 0; break;
        case 'src': ok = c.v.some((x) => TC.cidrIn(x, p.src)); break; case 'dst': ok = c.v.some((x) => TC.cidrIn(x, p.dst)); break;
        case 'proto': ok = c.v.indexOf(p.proto) >= 0; break;
        case 'dport': ok = p.dport != null && c.v.some(([a, b]) => +p.dport >= a && +p.dport <= b); break;
        case 'sport': ok = p.sport != null && c.v.some(([a, b]) => +p.sport >= a && +p.sport <= b); break;
        case 'state': ok = c.v.indexOf(p.state || 'NEW') >= 0; break;
        case 'icmp': ok = p.proto === 'icmp' && c.v.indexOf(p.icmp || 'echo-request') >= 0; break;
        default: ok = true;
      }
      if (c.neg) ok = !ok;
      if (!ok) return false;
    }
    return true;
  }
  P.nft = function () { return this.sys.nft || (this.sys.nft = { tables: [], handle: 1 }); };
  P.nftTable = function (fam, name, create) { const N = this.nft(); let t = N.tables.find((x) => x.fam === fam && x.name === name); if (!t && create) { t = { fam, name, chains: [], handle: N.handle++ }; N.tables.push(t); } return t; };
  // applique un script nft (contenu d'un fichier ou commande) ; renvoie null ou un message d'erreur
  P.nftApply = function (text, file, check) {
    const save = JSON.stringify(this.nft());
    const toks = nftTokens(text); let k = 0; const fname = file || '/dev/stdin';
    const err = (line, msg) => { throw new Error(fname + ':' + line + ':1-' + (msg.length > 1 ? 3 : 1) + ': Error: ' + msg); };
    const line = () => (toks[k] || toks[toks.length - 1] || { line: 1 }).line;
    const skipNl = () => { while (toks[k] && (toks[k].v === '\n' || toks[k].v === ';')) k++; };
    const famOf = () => { const x = toks[k] && toks[k].v; if (['ip', 'ip6', 'inet', 'arp', 'bridge', 'netdev'].indexOf(x) >= 0) { k++; return x; } return 'ip'; };
    const words = () => { const w = []; let depth = 0; while (toks[k] && !(depth === 0 && (toks[k].v === '\n' || toks[k].v === ';' || toks[k].v === '}'))) { if (toks[k].v === '{') depth++; if (toks[k].v === '}') depth--; w.push(toks[k].v); k++; } return w; };
    const N = this.nft();
    const chainBody = (ch) => {
      for (;;) {
        skipNl(); const t = toks[k]; if (!t) err(line(), 'syntax error, unexpected end of file, expecting \'}\'');
        if (t.v === '}') { k++; return; }
        if (t.v === 'type') {
          const w = words(); // type filter hook input priority 0
          if (w[1] !== 'filter' && w[1] !== 'nat') err(t.line, 'syntax error, unexpected ' + w[1]);
          if (w[2] !== 'hook' || ['input', 'output', 'forward', 'prerouting', 'postrouting'].indexOf(w[3]) < 0) err(t.line, 'syntax error, unexpected newline, expecting hook');
          if (w[4] !== 'priority' || w[5] == null) err(t.line, 'syntax error, unexpected newline, expecting priority');
          ch.type = w[1]; ch.hook = w[3]; ch.prio = PRIO[w[5]] != null ? PRIO[w[5]] : +w[5]; ch.prioText = w[5];
          continue;
        }
        if (t.v === 'policy') { const w = words(); if (['accept', 'drop'].indexOf(w[1]) < 0) err(t.line, 'syntax error, unexpected ' + (w[1] || 'newline') + ', expecting accept or drop'); ch.policy = w[1]; continue; }
        const w = words(); if (!w.length) continue;
        const r = nftRule(w); if (r.err) err(t.line, r.err.replace(/^Error: /, ''));
        r.handle = N.handle++; ch.rules.push(r);
      }
    };
    try {
      for (;;) {
        skipNl(); const t = toks[k]; if (!t) break;
        const v = t.v;
        if (v === 'flush' && toks[k + 1] && toks[k + 1].v === 'ruleset') { k += 2; N.tables = []; continue; }
        if (v === 'table') {
          k++; const fam = famOf(); const name = toks[k] && toks[k].v; if (!name || name === '{') err(t.line, 'syntax error, unexpected \'{\', expecting string'); k++;
          const tb = this.nftTable(fam, name, true);
          if (!toks[k] || toks[k].v !== '{') err(t.line, 'syntax error, unexpected newline, expecting \'{\''); k++;
          for (;;) {
            skipNl(); const x = toks[k]; if (!x) err(line(), 'syntax error, unexpected end of file, expecting \'}\'');
            if (x.v === '}') { k++; break; }
            if (x.v !== 'chain') err(x.line, 'syntax error, unexpected ' + x.v + ', expecting chain');
            k++; const cn = toks[k] && toks[k].v; k++;
            let ch = tb.chains.find((c) => c.name === cn); if (!ch) { ch = { name: cn, rules: [], policy: 'accept', handle: N.handle++ }; tb.chains.push(ch); }
            if (!toks[k] || toks[k].v !== '{') err(x.line, 'syntax error, unexpected newline, expecting \'{\''); k++;
            chainBody(ch);
          }
          continue;
        }
        if (v === '#!/usr/sbin/nft' || /^#!/.test(v)) { while (toks[k] && toks[k].v !== '\n') k++; continue; }
        if (v === 'include') { k += 2; continue; }
        err(t.line, 'syntax error, unexpected ' + v);
      }
    } catch (e) { this.sys.nft = JSON.parse(save); return e.message; }
    if (check) { this.sys.nft = JSON.parse(save); }
    return null;
  };
  P.nftList = function (filter, handles) {
    const out = []; const N = this.nft();
    for (const tb of N.tables) {
      if (filter && filter.table && !(tb.name === filter.table && tb.fam === filter.fam)) continue;
      const chs = tb.chains.filter((c) => !filter || !filter.chain || c.name === filter.chain);
      out.push('table ' + tb.fam + ' ' + tb.name + ' {' + (handles ? ' # handle ' + tb.handle : ''));
      chs.forEach((c, i) => {
        out.push('\tchain ' + c.name + ' {' + (handles ? ' # handle ' + c.handle : ''));
        if (c.hook) out.push('\t\ttype ' + c.type + ' hook ' + c.hook + ' priority ' + (c.prioText && isNaN(+c.prioText) ? c.prioText : c.prio === 0 ? 'filter' : c.prio) + '; policy ' + c.policy + ';');
        for (const r of c.rules) out.push('\t\t' + r.text.replace(/\bcounter\b/, 'counter packets ' + (r.hits || 0) + ' bytes ' + (r.hits || 0) * 60) + (handles ? ' # handle ' + r.handle : ''));
        out.push('\t}'); if (i < chs.length - 1) out.push('');
      });
      out.push('}');
    }
    return out.join('\n');
  };
  P.c_nft = function (a) {
    if (this.user !== 'root') return { err: 'Error: Operation not permitted\n↳ Labo : sudo nft …', code: 1 };
    const fl = a.filter((x) => /^-[a-z]+$/.test(x));
    const handles = fl.some((x) => x.includes('a')); const check = fl.some((x) => x.includes('c'));
    const fi = a.findIndex((x) => /^-\w*f$/.test(x));
    if (fi >= 0) { const file = a[fi + 1]; const n = this.node(file || ''); if (!n) return { err: 'Error: Could not process rule: No such file or directory\ninclude "' + file + '"', code: 1 }; const e = this.nftApply(n.c, file, check); return e ? { err: e, code: 1 } : { out: '' }; }
    const w = a.filter((x) => !/^-[a-z]+$/.test(x));
    const N = this.nft();
    const [verb, obj] = w;
    if (verb === 'list') {
      if (obj === 'ruleset') return { out: this.nftList(null, handles) };
      if (obj === 'tables') return { out: N.tables.map((t) => 'table ' + t.fam + ' ' + t.name).join('\n') };
      if (obj === 'table' || obj === 'chain') { let i = 2; const fam = ['ip', 'ip6', 'inet'].indexOf(w[i]) >= 0 ? w[i++] : 'ip'; const tn = w[i++]; const tb = this.nftTable(fam, tn); if (!tb) return { err: 'Error: No such file or directory\nlist ' + obj + ' ' + fam + ' ' + tn, code: 1 }; if (obj === 'chain' && !tb.chains.find((c) => c.name === w[i])) return { err: 'Error: No such file or directory\nlist chain ' + fam + ' ' + tn + ' ' + w[i], code: 1 }; return { out: this.nftList({ fam, table: tn, chain: obj === 'chain' ? w[i] : null }, handles) }; }
      return { err: 'Error: syntax error, unexpected newline, expecting ruleset or tables or table or chain', code: 1 };
    }
    if (verb === 'flush') {
      if (obj === 'ruleset') { N.tables = []; return { out: '' }; }
      let i = 2; const fam = ['ip', 'ip6', 'inet'].indexOf(w[i]) >= 0 ? w[i++] : 'ip'; const tb = this.nftTable(fam, w[i++]); if (!tb) return { err: 'Error: No such file or directory', code: 1 };
      if (obj === 'table') tb.chains.forEach((c) => { c.rules = []; }); else { const c = tb.chains.find((x) => x.name === w[i]); if (!c) return { err: 'Error: No such file or directory', code: 1 }; c.rules = []; }
      return { out: '' };
    }
    if (verb === 'add' || verb === 'create' || verb === 'insert' || verb === 'delete') {
      let i = 2; const fam = ['ip', 'ip6', 'inet', 'arp', 'bridge', 'netdev'].indexOf(w[i]) >= 0 ? w[i++] : 'ip';
      if (obj === 'table') { if (verb === 'delete') { N.tables = N.tables.filter((t) => !(t.fam === fam && t.name === w[i])); return { out: '' }; } this.nftTable(fam, w[i], true); return { out: '' }; }
      const tb = this.nftTable(fam, w[i++]); if (!tb) return { err: 'Error: Could not process rule: No such file or directory\n' + w.join(' ') + '\n↳ Labo : crée d’abord la table : nft add table ' + fam + ' ' + w[i - 1], code: 1 };
      if (obj === 'chain') {
        const cn = w[i++]; if (verb === 'delete') { tb.chains = tb.chains.filter((c) => c.name !== cn); return { out: '' }; }
        let ch = tb.chains.find((c) => c.name === cn); if (!ch) { ch = { name: cn, rules: [], policy: 'accept', handle: N.handle++ }; tb.chains.push(ch); }
        const spec = w.slice(i).join(' ');
        if (spec) { const e = this.nftApply('table ' + fam + ' ' + tb.name + ' {\nchain ' + cn + ' ' + spec.replace(/;/g, '\n') + '\n}', '/dev/stdin'); if (e) return { err: e.replace(/^\/dev\/stdin:\d+:[\d-]+: /, ''), code: 1 }; }
        return { out: '' };
      }
      if (obj === 'rule') {
        const cn = w[i++]; const ch = tb.chains.find((c) => c.name === cn);
        if (!ch) return { err: 'Error: Could not process rule: No such file or directory\n' + w.join(' ') + '\n↳ Labo : la chaîne ' + cn + ' n’existe pas dans ' + fam + ' ' + tb.name, code: 1 };
        if (verb === 'delete') { if (w[i] !== 'handle') return { err: 'Error: syntax error, unexpected newline, expecting handle\n↳ Labo : nft -a list ruleset pour voir les numéros (handle)', code: 1 }; const h = +w[i + 1]; const k = ch.rules.findIndex((r) => r.handle === h); if (k < 0) return { err: 'Error: Could not process rule: No such file or directory\ndelete rule ' + fam + ' ' + tb.name + ' ' + cn + ' handle ' + h, code: 1 }; ch.rules.splice(k, 1); return { out: '' }; }
        let pos = null; if (w[i] === 'position' || w[i] === 'handle') { pos = +w[i + 1]; i += 2; }
        const r = nftRule(w.slice(i)); if (r.err) return { err: r.err, code: 1 };
        r.handle = N.handle++;
        if (pos != null) { const k = ch.rules.findIndex((x) => x.handle === pos); if (k < 0) return { err: 'Error: Could not process rule: No such file or directory', code: 1 }; ch.rules.splice(verb === 'insert' ? k : k + 1, 0, r); }
        else if (verb === 'insert') ch.rules.unshift(r); else ch.rules.push(r);
        return { out: '' };
      }
    }
    return { err: 'Error: syntax error, unexpected ' + (verb || 'newline') + '\n↳ Labo : nft list ruleset · nft add table inet filter · nft add chain inet filter input \'{ type filter hook input priority 0 ; policy drop ; }\' · nft add rule inet filter input tcp dport 22 accept · nft -f /etc/nftables.conf', code: 1 };
  };
  P.nftVerdict = function (hook, p) {
    const chains = []; for (const tb of this.nft().tables) { if (tb.fam !== 'inet' && tb.fam !== 'ip') continue; for (const c of tb.chains) if (c.hook === hook && c.type === 'filter') chains.push({ tb, c }); }
    chains.sort((x, y) => x.c.prio - y.c.prio);
    for (const { tb, c } of chains) {
      let v = null, why = null;
      for (const r of c.rules) { if (!r.verdict) { if (nftMatch(r, p)) r.hits = (r.hits || 0) + 1; continue; } if (nftMatch(r, p)) { v = r.verdict; why = 'nftables ' + tb.fam + ' ' + tb.name + ' ' + c.name + ' : « ' + r.text + ' »'; r.hits = (r.hits || 0) + 1; break; } }
      if (!v) { v = c.policy; why = 'nftables ' + tb.fam + ' ' + tb.name + ' ' + c.name + ' : aucune règle ne correspond → policy ' + c.policy; }
      if (v !== 'accept') return { accept: false, verdict: v, why, layer: 'nftables' };
    }
    return { accept: true, why: chains.length ? 'accepté par nftables' : '', layer: 'nftables' };
  };
  const NFT_DEFAULT = '#!/usr/sbin/nft -f\n\nflush ruleset\n\ntable inet filter {\n\tchain input {\n\t\ttype filter hook input priority filter;\n\t}\n\tchain forward {\n\t\ttype filter hook forward priority filter;\n\t}\n\tchain output {\n\t\ttype filter hook output priority filter;\n\t}\n}\n';
  UNITS.nftables = { pkg: 'nftables', desc: 'nftables', docs: 'man:nft(8)', type: 'oneshot', proc: 'nft', exec: '/usr/sbin/nft -f /etc/nftables.conf', ident: 'nft', order: 5,
    check(t) { const n = t.node('/etc/nftables.conf'); if (!n) return { errors: ['Error: Could not process rule: No such file or directory', 'include "/etc/nftables.conf"'] }; const e = t.nftApply(n.c, '/etc/nftables.conf', true); return e ? { errors: e.split('\n') } : { errors: [] }; },
    load(t) { t.nftApply(t.read('/etc/nftables.conf') || '', '/etc/nftables.conf'); return {}; },
    onStop(t) { t.sys.nft = { tables: [], handle: 1 }; },
    ports: () => [] };
  (TC.onReboot = TC.onReboot || []).push((t) => { t.sys.nft = { tables: [], handle: 1 }; });

  /* ------------------------------------------------------------------
     ufw
     ------------------------------------------------------------------ */
  const APPS = { OpenSSH: { ports: [[22, 'tcp']], title: 'Secure shell server, an rshd replacement' }, 'Apache': { ports: [[80, 'tcp']], title: 'Web Server' }, 'Apache Secure': { ports: [[443, 'tcp']], title: 'Web Server (HTTPS)' }, 'Apache Full': { ports: [[80, 'tcp'], [443, 'tcp']], title: 'Web Server (HTTP,HTTPS)' }, 'Nginx HTTP': { ports: [[80, 'tcp']], title: 'Small, but very powerful and efficient web server' }, 'Nginx HTTPS': { ports: [[443, 'tcp']], title: 'Small, but very powerful and efficient web server' }, 'Nginx Full': { ports: [[80, 'tcp'], [443, 'tcp']], title: 'Small, but very powerful and efficient web server' }, Bind9: { ports: [[53, 'tcp'], [53, 'udp']], title: 'Internet Domain Name Server' } };
  PKGS.ufw = { ver: '0.36.2-1', units: ['ufw'], desc: 'pare-feu simplifié (Uncomplicated Firewall)', noStart: true, files(t) { t.mkdirs('/etc/ufw/applications.d'); if (!t.node('/etc/default/ufw')) t.put('/etc/default/ufw', '# /etc/default/ufw\nIPV6=yes\nDEFAULT_INPUT_POLICY="DROP"\nDEFAULT_OUTPUT_POLICY="ACCEPT"\nDEFAULT_FORWARD_POLICY="DROP"\n'); } };
  CMD_PKG.ufw = 'ufw';
  UNITS.ufw = { pkg: 'ufw', desc: 'Uncomplicated firewall', type: 'oneshot', proc: 'ufw', exec: '/lib/ufw/ufw-init start quiet', order: 6, ports: () => [] };
  P.ufw = function () { return this.sys.ufw || (this.sys.ufw = { enabled: false, in: 'deny', out: 'allow', rules: [], logging: 'low' }); };
  // une règle ufw lisible ← arguments
  function ufwParse(args, apps) {
    const r = { action: 'allow', dir: 'in', from: 'any', to: 'any', port: null, proto: null, app: null };
    let i = 0;
    if (['allow', 'deny', 'reject', 'limit'].indexOf(args[i]) >= 0) r.action = args[i++]; else return { err: 'ERROR: Invalid syntax' };
    if (args[i] === 'in' || args[i] === 'out') r.dir = args[i++];
    if (args[i] === 'on') { r.iface = args[i + 1]; i += 2; }
    if (args[i] === 'log' || args[i] === 'log-all') i++;
    if (i < args.length && args[i] !== 'from' && args[i] !== 'to' && args[i] !== 'proto') {
      const x = args.slice(i).join(' ');
      if (apps[x] || apps[args[i]]) { r.app = apps[x] ? x : args[i]; return r; }
      const m = args[i].match(/^(\d+(?::\d+)?|[a-z-]+)(?:\/(tcp|udp))?$/);
      if (!m) return { err: 'ERROR: Could not find a profile matching \'' + x + '\'' };
      if (!/^\d/.test(m[1]) && !SVC[m[1]]) return { err: 'ERROR: Could not find a profile matching \'' + m[1] + '\'' };
      r.port = /^\d/.test(m[1]) ? m[1] : String(SVC[m[1]]); r.proto = m[2] || null; r.svcName = /^\d/.test(m[1]) ? null : m[1]; i++;
      if (i < args.length) return { err: 'ERROR: Invalid syntax' };
      return r;
    }
    for (; i < args.length; i++) {
      const k = args[i], v = args[i + 1];
      if (k === 'from') { if (v !== 'any' && !/^\d+\.\d+\.\d+\.\d+(\/\d+)?$/.test(v || '')) return { err: 'ERROR: Bad source address' }; r.from = v; i++; }
      else if (k === 'to') { if (v !== 'any' && !/^\d+\.\d+\.\d+\.\d+(\/\d+)?$/.test(v || '')) return { err: 'ERROR: Bad destination address' }; r.to = v; i++; }
      else if (k === 'port') { if (!/^\d+(:\d+)?(,\d+)*$/.test(v || '') && !SVC[v]) return { err: 'ERROR: Bad port' }; r.port = /^\d/.test(v) ? v : String(SVC[v]); i++; }
      else if (k === 'proto') { if (['tcp', 'udp', 'any'].indexOf(v) < 0) return { err: 'ERROR: Unsupported protocol \'' + v + '\'' }; r.proto = v === 'any' ? null : v; i++; }
      else if (k === 'app') { if (!apps[v]) return { err: 'ERROR: Could not find a profile matching \'' + v + '\'' }; r.app = v; i++; }
      else return { err: 'ERROR: Invalid syntax' };
    }
    if (r.port && r.port.includes(':') && !r.proto) return { err: 'ERROR: Must specify \'tcp\' or \'udp\' with multiple ports' };
    return r;
  }
  const ufwTo = (r) => r.app ? r.app : (r.port ? r.port + (r.proto ? '/' + r.proto : '') : 'Anywhere') + (r.to !== 'any' && r.to ? (r.port ? ' on ' : '') + r.to : '');
  const ufwText = (r, v6) => { const to = r.app ? r.app + (v6 ? ' (v6)' : '') : (r.to !== 'any' ? r.to + (r.port ? ' ' + r.port + (r.proto ? '/' + r.proto : '') : '') : (r.port ? r.port + (r.proto ? '/' + r.proto : '') : 'Anywhere') + (v6 ? ' (v6)' : '')); const from = r.from === 'any' ? 'Anywhere' + (v6 ? ' (v6)' : '') : r.from; return [to, (r.action.toUpperCase() + ' ' + r.dir.toUpperCase()), from]; };
  P.c_ufw = function (a) {
    if (this.user !== 'root') return { err: 'ERROR: You need to be root to run this script\n↳ Labo : sudo ufw …', code: 1 };
    const U = this.ufw(); const apps = APPS;
    const [cmd, ...rest] = a;
    switch (cmd) {
      case 'enable': {
        const sshOk = this.svc.ssh && this.svc.ssh.active ? this.ufwVerdict({ proto: 'tcp', src: '192.168.1.10', dport: this.sshPort ? this.sshPort() : 22, state: 'NEW' }, true).accept : true;
        this.ask('Command may disrupt existing ssh connections. Proceed with operation (y|n)? ', 'ufwen', { sshOk }); return { out: '' };
      }
      case 'disable': U.enabled = false; if (this.svc.ufw) this.svc.ufw.enabled = false; if (this.svc.ufw) this.svc.ufw.active = false; return { out: 'Firewall stopped and disabled on system startup' };
      case 'reload': return { out: U.enabled ? 'Firewall reloaded' : 'Firewall not enabled (skipping reload)' };
      case 'reset': this.ask('Resetting all rules to installed defaults. This may disrupt existing ssh\nconnections. Proceed with operation (y|n)? ', 'ufwreset', {}); return { out: '' };
      case 'default': {
        const [pol, dir] = rest; if (['allow', 'deny', 'reject'].indexOf(pol) < 0 || ['incoming', 'outgoing', 'routed'].indexOf(dir) < 0) return { err: 'ERROR: Invalid syntax\n↳ Labo : ufw default deny incoming · ufw default allow outgoing', code: 1 };
        if (dir === 'incoming') U.in = pol; else if (dir === 'outgoing') U.out = pol;
        return { out: 'Default ' + dir + ' policy changed to \'' + pol + '\'\n(be sure to update your rules accordingly)' };
      }
      case 'logging': U.logging = rest[0]; return { out: 'Logging ' + (rest[0] === 'off' ? 'disabled' : 'enabled') };
      case 'app': {
        if (rest[0] === 'list') return { out: 'Available applications:\n' + Object.keys(apps).filter((k) => /OpenSSH/.test(k) || (/Apache/.test(k) && this.installed('apache2')) || (/Nginx/.test(k) && this.installed('nginx')) || (/Bind/.test(k) && this.installed('bind9'))).sort().map((k) => '  ' + k).join('\n') };
        if (rest[0] === 'info') { const x = apps[rest.slice(1).join(' ')]; if (!x) return { err: 'ERROR: Could not find a profile matching \'' + rest.slice(1).join(' ') + '\'', code: 1 }; return { out: 'Profile: ' + rest.slice(1).join(' ') + '\nTitle: ' + x.title + '\n\nPorts:\n' + x.ports.map(([p, pr]) => '  ' + p + '/' + pr).join('\n') }; }
        return { err: 'ERROR: Invalid syntax', code: 1 };
      }
      case 'status': {
        if (!U.enabled) return { out: 'Status: inactive' };
        const verbose = rest[0] === 'verbose', numbered = rest[0] === 'numbered';
        const rows = []; U.rules.forEach((r) => { rows.push(ufwText(r, false)); if (!/\./.test(r.from) && !/\./.test(r.to)) rows.push(ufwText(r, true)); });
        const head = 'Status: active' + (verbose ? '\nLogging: on (' + U.logging + ')\nDefault: ' + U.in + ' (incoming), ' + U.out + ' (outgoing), disabled (routed)\nNew profiles: skip' : '');
        if (!rows.length) return { out: head };
        const w0 = Math.max(27, ...rows.map((r) => r[0].length + (numbered ? 6 : 0) + 1));
        return { out: head + '\n\n' + (numbered ? '     To'.padEnd(w0) : 'To'.padEnd(w0)) + 'Action      From\n' + (numbered ? '     --'.padEnd(w0) : '--'.padEnd(w0)) + '------      ----\n' + rows.map((r, i) => ((numbered ? '[' + String(i + 1).padStart(2) + '] ' : '') + r[0]).padEnd(w0) + (verbose ? r[1] : r[1].replace(' IN', '')).padEnd(12) + r[2]).join('\n') };
      }
      case 'show': if (rest[0] === 'added') return { out: 'Added user rules (see \'ufw status\' for running firewall):\n' + U.rules.map((r) => 'ufw ' + r.action + (r.dir === 'out' ? ' out' : '') + ' ' + (r.app ? r.app : r.from === 'any' && r.to === 'any' ? (r.port || '') + (r.proto ? '/' + r.proto : '') : 'from ' + r.from + ' to ' + r.to + (r.port ? ' port ' + r.port : '') + (r.proto ? ' proto ' + r.proto : ''))).join('\n') }; return { err: 'ERROR: Invalid syntax', code: 1 };
      case 'delete': {
        if (/^\d+$/.test(rest[0] || '')) {
          const rows = []; U.rules.forEach((r, k) => { rows.push(k); if (!/\./.test(r.from) && !/\./.test(r.to)) rows.push(k); });
          const k = rows[+rest[0] - 1]; if (k == null) return { err: 'ERROR: Could not find rule \'' + rest[0] + '\'', code: 1 };
          U.rules.splice(k, 1); return { out: 'Rule deleted' + (rows.filter((x) => x === k).length > 1 ? '\nRule deleted (v6)' : '') };
        }
        const r = ufwParse(rest, apps); if (r.err) return { err: r.err, code: 1 };
        const k = U.rules.findIndex((x) => JSON.stringify(x) === JSON.stringify(r)); if (k < 0) return { err: 'Could not delete non-existent rule', code: 1 };
        U.rules.splice(k, 1); return { out: 'Rule deleted\nRule deleted (v6)' };
      }
      case 'insert': { const pos = +rest[0]; const r = ufwParse(rest.slice(1), apps); if (r.err) return { err: r.err, code: 1 }; U.rules.splice(Math.max(0, pos - 1), 0, r); return { out: 'Rule inserted' }; }
      case 'allow': case 'deny': case 'reject': case 'limit': {
        const r = ufwParse(a, apps); if (r.err) return { err: r.err, code: 1 };
        if (U.rules.some((x) => JSON.stringify(x) === JSON.stringify(r))) return { out: 'Skipping adding existing rule\nSkipping adding existing rule (v6)' };
        U.rules.push(r); const v4only = /\./.test(r.from) || /\./.test(r.to);
        return { out: 'Rules updated' + (v4only ? '' : '\nRules updated (v6)') };
      }
    }
    return { err: 'ERROR: Invalid syntax\n\nUsage: ufw COMMAND\n\nCommands:\n enable | disable | reload | reset\n default ARG                     set default policy\n allow | deny | reject | limit ARGS\n delete RULE|NUM                 delete RULE\n insert NUM RULE                 insert RULE at NUM\n status [verbose | numbered]     show firewall status\n app list | app info PROFILE', code: 1 };
  };
  P.ask_ufwen = function (ans, d) {
    if (!/^y/i.test(ans.trim())) return 'Aborted';
    const U = this.ufw(); U.enabled = true; const s = this.svc.ufw || (this.svc.ufw = { active: false, enabled: false }); s.enabled = true; s.active = true; s.since = this.now();
    return 'Firewall is active and enabled on system startup' + (d.sshOk ? '' : '\n↳ Labo : ⚠ aucune règle n’autorise SSH : sur un vrai serveur distant, tu viens de te couper l’accès !');
  };
  P.ask_ufwreset = function (ans) {
    if (!/^y/i.test(ans.trim())) return 'Aborted';
    this.sys.ufw = { enabled: false, in: 'deny', out: 'allow', rules: [], logging: 'low' }; if (this.svc.ufw) { this.svc.ufw.enabled = false; this.svc.ufw.active = false; }
    return 'Backing up \'user.rules\' to \'/etc/ufw/user.rules.' + TC.strftime('%Y%m%d_%H%M%S', this.now()) + '\'\nBacking up \'before.rules\' to \'/etc/ufw/before.rules.' + TC.strftime('%Y%m%d_%H%M%S', this.now()) + '\'';
  };
  P.ufwVerdict = function (p, force) {
    const U = this.ufw(); if (!U.enabled && !force) return { accept: true, layer: 'ufw' };
    if (p.iif === 'lo' || p.state === 'ESTABLISHED' || p.state === 'RELATED') return { accept: true, why: 'ufw : trafic local ou réponse à une connexion établie', layer: 'ufw' };
    if (p.proto === 'icmp' && (p.icmp || 'echo-request') === 'echo-request') return { accept: true, why: 'ufw : ping autorisé par défaut (before.rules)', layer: 'ufw' };
    if (p.proto === 'udp' && +p.dport === 68) return { accept: true, layer: 'ufw' };
    for (const r of U.rules) {
      if (r.dir !== 'in') continue;
      if (r.iface && r.iface !== p.iif) continue;
      if (r.from !== 'any' && !TC.cidrIn(r.from, p.src)) continue;
      if (r.to !== 'any' && !TC.cidrIn(r.to, p.dst)) continue;
      let portOk;
      if (r.app) portOk = APPS[r.app].ports.some(([pp, pr]) => +p.dport === pp && pr === p.proto);
      else if (r.port) portOk = (r.proto == null || r.proto === p.proto) && (p.proto === 'tcp' || p.proto === 'udp') && r.port.split(',').some((x) => { const [lo, hi] = x.split(':').map(Number); return +p.dport >= lo && +p.dport <= (hi || lo); });
      else portOk = r.proto == null || r.proto === p.proto;
      if (!portOk) continue;
      const txt = 'ufw ' + r.action + ' ' + ufwTo(r) + (r.from !== 'any' ? ' from ' + r.from : '');
      if (r.action === 'allow' || r.action === 'limit') return { accept: true, why: 'règle « ' + txt + ' »', layer: 'ufw' };
      return { accept: false, verdict: r.action === 'reject' ? 'reject' : 'drop', why: 'ufw : règle « ' + txt + ' »', layer: 'ufw' };
    }
    if (U.in === 'allow') return { accept: true, why: 'ufw : politique par défaut allow (incoming)', layer: 'ufw' };
    return { accept: false, verdict: U.in === 'reject' ? 'reject' : 'drop', why: 'ufw : aucune règle n’autorise ce port → politique par défaut « ' + U.in + ' (incoming) »', layer: 'ufw' };
  };
  // verdict complet pour un paquet entrant
  P.inbound = function (p) {
    const ipt = this.filter('INPUT', p);
    if (!ipt.accept) return { accept: false, verdict: ipt.rule && /REJECT/.test(JSON.stringify(this.ipt.filter.INPUT.rules[ipt.rule - 1] || {})) ? 'reject' : 'drop', why: 'iptables : ' + ipt.why, layer: 'iptables' };
    const nf = this.nftVerdict('input', p); if (!nf.accept) return nf;
    const uf = this.ufwVerdict(p); if (!uf.accept) return uf;
    return { accept: true, verdict: 'accept', why: [ipt.rule ? 'iptables ' + ipt.why : null, nf.why, uf.why].filter(Boolean).join(' ; ') || 'aucun filtrage', layer: 'all' };
  };
  // « paquet » teste désormais les trois couches pour INPUT
  const paquet0 = P.c_paquet;
  P.c_paquet = function (a) {
    const [chain, proto, src, dst, port, state] = a;
    if (chain !== 'INPUT' || (!this.nft().tables.length && !this.ufw().enabled)) return paquet0.call(this, a);
    const r = this.inbound({ proto, src, dst, dport: port, iif: (src || '').startsWith('127.') ? 'lo' : 'eth0', state: state || 'NEW', icmp: proto === 'icmp' ? 'echo-request' : undefined });
    return { out: (r.accept ? 'ACCEPTÉ' : 'REFUSÉ') + ' par INPUT — ' + r.why };
  };
  // les règles ufw survivent au redémarrage (état « enabled ») ; nftables : rechargé depuis /etc/nftables.conf si le service est enabled
  TC.HELP.push('Pare-feu : iptables -L -n -v · iptables-save > /etc/iptables/rules.v4 · nft list ruleset · nft -f /etc/nftables.conf · ufw status verbose · ufw allow 22/tcp · ufw default deny incoming · ufw enable',
    '           paquet CHAÎNE PROTO SOURCE DESTINATION [PORT] [ÉTAT]   → tester (ex : paquet INPUT tcp 203.0.113.9 192.168.1.20 22 NEW)');
  TC.INIT.push((t, sys) => {
    sys.nft = { tables: [], handle: 1 };
    if (!t.node('/etc/nftables.conf')) t.put('/etc/nftables.conf', NFT_DEFAULT, 0o755);
    if (!t.svc.nftables) t.svc.nftables = { active: false, enabled: false };
  });
  // aide : l'ancienne aide de term.js est remplacée par la liste complète
  return TC;
});
