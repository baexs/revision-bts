/* =====================================================================
   Serveur Linux simulé — 4/6 : DHCP (isc-dhcp-server), DNS (bind9),
   résolution de noms (/etc/hosts, /etc/resolv.conf), dig / nslookup /
   host, et l'outil « poste » (un PC du réseau local qui teste le serveur).
   Les fichiers de configuration sont réellement analysés : erreurs de
   syntaxe avec numéro de ligne, zone non chargée, oubli du point final…
   ===================================================================== */
(function (root, f) {
  if (typeof module === 'object' && module.exports) module.exports = f(require('../term.js'));
  else f(root.TermCore);
})(typeof window !== 'undefined' ? window : globalThis, function (TC) {
  'use strict';
  const P = TC.TermSim.prototype; const B = TC.BUILTIN; const opts = TC.opts;
  const UNITS = TC.UNITS, PKGS = TC.PKGS, CMD_PKG = TC.CMD_PKG;
  const ip2n = (s) => { const p = String(s).split('.'); if (p.length !== 4 || p.some((x) => !/^\d{1,3}$/.test(x) || +x > 255)) return null; return p.reduce((a, x) => a * 256 + +x, 0) >>> 0; };
  const n2ip = (n) => [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.');
  const mask2len = (m) => { const n = ip2n(m); if (n === null) return -1; const b = n.toString(2).padStart(32, '0'); return /^1*0*$/.test(b) ? b.indexOf('0') < 0 ? 32 : b.indexOf('0') : -1; };
  const len2mask = (l) => n2ip(l === 0 ? 0 : (0xffffffff << (32 - l)) >>> 0);
  const netOf = (ip, len) => (ip & (len === 0 ? 0 : (0xffffffff << (32 - len)) >>> 0)) >>> 0;
  TC.ip = { ip2n, n2ip, mask2len, len2mask, netOf };

  /* ------------------------------------------------------------------
     Analyseur commun des configurations à accolades (dhcpd, bind, nginx)
     ------------------------------------------------------------------ */
  function braceTokens(text, style) {
    const toks = []; let i = 0, line = 1; const n = text.length;
    while (i < n) {
      const c = text[i];
      if (c === '\n') { line++; i++; continue; }
      if (/\s/.test(c)) { i++; continue; }
      if (c === '#' || (c === '/' && text[i + 1] === '/' && style === 'bind')) { while (i < n && text[i] !== '\n') i++; continue; }
      if (c === '/' && text[i + 1] === '*' && style === 'bind') { const j = text.indexOf('*/', i + 2); const end = j < 0 ? n : j + 2; line += (text.slice(i, end).match(/\n/g) || []).length; i = end; continue; }
      if (c === '{' || c === '}' || c === ';') { toks.push({ v: c, sym: true, line }); i++; continue; }
      if (c === '"' || (c === "'" && style === 'nginx')) { const j = text.indexOf(c, i + 1); const end = j < 0 ? n : j; toks.push({ v: text.slice(i + 1, end), q: true, line }); line += (text.slice(i, end).match(/\n/g) || []).length; i = end + 1; continue; }
      let j = i; while (j < n && !/[\s{};"]/.test(text[j]) && !(style === 'bind' && text.startsWith('//', j))) j++;
      toks.push({ v: text.slice(i, j), line }); i = j;
    }
    return toks;
  }
  // → { stmts: [{ words: [tok], block: [...] | null, line }], err: { line, msg } }
  function parseBrace(text, style, file) {
    const toks = braceTokens(text, style); let k = 0;
    const errAt = (line, msg) => { const e = new Error(msg); e.line = line; throw e; };
    function block(depth) {
      const out = []; let words = [];
      for (;;) {
        const t = toks[k];
        if (!t) {
          if (words.length) errAt(words[words.length - 1].line, style === 'nginx' ? 'unexpected end of file, expecting ";" or "}"' : style === 'bind' ? 'unexpected end of input' : 'semicolon expected.');
          if (depth > 0) errAt((toks[toks.length - 1] || { line: 1 }).line, style === 'nginx' ? 'unexpected end of file, expecting "}"' : style === 'bind' ? 'unexpected end of input' : 'unexpected end of file');
          return out;
        }
        k++;
        if (t.sym && t.v === ';') { if (words.length) out.push({ words, block: null, line: words[0].line }); words = []; continue; }
        if (t.sym && t.v === '{') {
          if (!words.length && style !== 'bind') errAt(t.line, style === 'nginx' ? 'unexpected "{"' : 'expecting a declaration');
          const line = words.length ? words[0].line : t.line; const b = block(depth + 1);
          const st = { words, block: b, line }; out.push(st); words = [];
          if (style === 'bind') { const nx = toks[k]; if (!nx || !(nx.sym && nx.v === ';')) errAt(nx ? nx.line : t.line, 'missing \';\' before \'' + (nx ? nx.v : 'end of file') + '\''); k++; }
          continue;
        }
        if (t.sym && t.v === '}') {
          if (words.length) errAt(words[words.length - 1].line, style === 'nginx' ? 'directive "' + words[0].v + '" is not terminated by ";"' : style === 'bind' ? 'missing \';\' before \'}\'' : 'semicolon expected.');
          if (depth === 0) errAt(t.line, style === 'nginx' ? 'unexpected "}"' : style === 'bind' ? 'unexpected token near \'}\'' : 'expecting a declaration');
          return out;
        }
        words.push(t);
      }
    }
    try { return { stmts: block(0) }; } catch (e) { return { stmts: [], err: { line: e.line, msg: e.message, file } }; }
  }
  TC.parseBrace = parseBrace;
  const W = (st, i) => (st.words[i] ? st.words[i].v : undefined);

  /* ------------------------------------------------------------------
     Réseau du serveur
     ------------------------------------------------------------------ */
  P.myIp = function () { const e = this.net.ifaces.find((i) => i.name === 'eth0') || this.net.ifaces[1] || {}; return e.ip || '192.168.1.20'; };
  P.myLen = function () { const e = this.net.ifaces.find((i) => i.name === 'eth0') || {}; return e.len || 24; };
  P.isMe = function (ip) { return /^127\./.test(ip) || ip === this.myIp() || ip === '::1'; };
  P.sameLan = function (ip) { const a = ip2n(ip), b = ip2n(this.myIp()); return a !== null && b !== null && netOf(a, this.myLen()) === netOf(b, this.myLen()); };
  // pare-feu en entrée (iptables + nftables + ufw si fw.js est chargé)
  P.allowIn = function (p) {
    p = Object.assign({ dst: this.myIp(), iif: this.isMe(p.src) ? 'lo' : 'eth0', state: 'NEW' }, p);
    if (this.inbound) return this.inbound(p);
    const r = this.filter('INPUT', p); return { accept: r.accept, why: r.why, layer: 'iptables', verdict: r.accept ? 'accept' : 'drop' };
  };
  const EXT_DNS = { 'www.exemple.com.': '93.184.216.34', 'exemple.com.': '93.184.216.34', 'dns.google.': '8.8.8.8', 'one.one.one.one.': '1.1.1.1', 'deb.debian.org.': '151.101.2.132', 'www.debian.org.': '151.101.2.132', 'www.google.com.': '142.250.179.100', 'passerelle.': '192.168.1.1', 'pc-admin.': '192.168.1.10' };
  P.extLookup = function (fq, type) {
    if (type === 'PTR') { const ip = fq.replace(/\.in-addr\.arpa\.$/, '').split('.').reverse().join('.'); const hit = Object.keys(EXT_DNS).find((k) => EXT_DNS[k] === ip && !/^(passerelle|pc-admin)/.test(k)); return hit ? [{ name: fq, type: 'PTR', data: hit, ttl: 3600 }] : null; }
    const ip = EXT_DNS[fq.toLowerCase()]; if (!ip || /^(passerelle|pc-admin)\.$/.test(fq)) return null;
    return type === 'A' || type === 'ANY' ? [{ name: fq, type: 'A', data: ip, ttl: 300 }] : [];
  };

  /* ------------------------------------------------------------------
     isc-dhcp-server
     ------------------------------------------------------------------ */
  const DHCPD_DEFAULT = '# dhcpd.conf\n#\n# Exemple de configuration du serveur DHCP ISC (fichier d\'origine, à adapter).\n#\n\n# options communes à tous les réseaux\noption domain-name "example.org";\noption domain-name-servers ns1.example.org, ns2.example.org;\n\ndefault-lease-time 600;\nmax-lease-time 7200;\n\n# pas de mise à jour dynamique du DNS\nddns-update-style none;\n\n# Si ce serveur est le serveur DHCP officiel du réseau local,\n# décommentez la directive authoritative.\n#authoritative;\n\n# Un réseau interne : à décommenter et adapter.\n#subnet 10.5.5.0 netmask 255.255.255.224 {\n#  range 10.5.5.26 10.5.5.30;\n#  option domain-name-servers ns1.internal.example.org;\n#  option domain-name "internal.example.org";\n#  option routers 10.5.5.1;\n#  option broadcast-address 10.5.5.31;\n#  default-lease-time 600;\n#  max-lease-time 7200;\n#}\n\n# Adresse fixe pour un équipement (réservation par adresse MAC) :\n#host fantasia {\n#  hardware ethernet 08:00:07:26:c0:a5;\n#  fixed-address 10.5.5.40;\n#}\n';
  const KEYWORDS = ['option', 'range', 'subnet', 'host', 'default-lease-time', 'max-lease-time', 'authoritative', 'not', 'ddns-update-style', 'fixed-address', 'hardware', 'log-facility', 'shared-network', 'group', 'pool', 'deny', 'allow', 'ignore', 'next-server', 'filename', 'min-lease-time'];
  P.dhcpdParse = function (file) {
    file = file || '/etc/dhcp/dhcpd.conf';
    const text = this.read(file);
    if (text == null) return { err: [file + ': Aucun fichier ou dossier de ce type', 'Can\'t open ' + file + ': No such file or directory'] };
    const lines = text.split('\n');
    const where = (line, msg, tok) => { const src = (lines[line - 1] || '').replace(/^\s+/, ''); const col = tok ? Math.max(0, src.indexOf(tok)) : src.length; return [file + ' line ' + line + ': ' + msg, src, ' '.repeat(col) + '^']; };
    const pr = parseBrace(text, 'dhcpd', file);
    if (pr.err) return { err: where(pr.err.line, pr.err.msg).concat(['Configuration file errors encountered -- exiting']) };
    const cfg = { global: { opts: {} }, subnets: [], hosts: [], authoritative: false, warn: [] };
    const errs = [];
    const isIp = (s) => ip2n(s) !== null;
    const doOpt = (st, scope) => {
      const ws = st.words.map((w) => w.v);
      // un mot-clé au milieu d'une instruction = point-virgule oublié à la ligne précédente
      for (let i = 1; i < st.words.length; i++) if (!st.words[i].q && KEYWORDS.indexOf(st.words[i].v) >= 0 && st.words[i].line !== st.words[0].line && !(ws[0] === 'option' && i === 1)) { errs.push(...where(st.words[i - 1].line, 'semicolon expected.')); return; }
      if (ws[0] === 'option') {
        const name = ws[1]; const vals = ws.slice(2).join(' ').split(/\s*,\s*/).filter(Boolean);
        if (['routers', 'domain-name-servers', 'subnet-mask', 'broadcast-address', 'ntp-servers'].indexOf(name) >= 0) {
          if (!vals.length) { errs.push(...where(st.line, 'too few arguments.')); return; }
          for (const v of vals) if (!isIp(v) && !/^[a-z0-9.-]+$/i.test(v)) { errs.push(...where(st.line, v + ': expecting IP address or hostname', v)); return; }
          for (const v of vals) if (/^\d+\.\d+\.\d+\.\d+$/.test(v) && !isIp(v)) { errs.push(...where(st.line, v + ': expecting IP address or hostname', v)); return; }
          scope.opts[name] = vals;
        } else if (name === 'domain-name' || name === 'host-name' || name === 'domain-search') {
          if (!st.words[2] || (!st.words[2].q && name !== 'domain-search')) { errs.push(...where(st.line, 'expecting string.', ws[2])); return; }
          scope.opts[name] = ws.slice(2).join(' ');
        } else if (/^[a-z0-9-]+$/.test(name || '')) scope.opts[name] = ws.slice(2);
        else errs.push(...where(st.line, 'unknown option dhcp.' + (name || '')));
        return;
      }
      if (ws[0] === 'default-lease-time' || ws[0] === 'max-lease-time' || ws[0] === 'min-lease-time') { if (!/^\d+$/.test(ws[1] || '')) { errs.push(...where(st.line, 'expecting number.', ws[1])); return; } scope[ws[0]] = +ws[1]; return; }
      if (ws[0] === 'authoritative') { cfg.authoritative = true; return; }
      if (ws[0] === 'not' && ws[1] === 'authoritative') return;
      if (ws[0] === 'ddns-update-style' || ws[0] === 'log-facility' || ws[0] === 'next-server' || ws[0] === 'filename' || ws[0] === 'allow' || ws[0] === 'deny' || ws[0] === 'ignore') return;
      return false;
    };
    const hostDecl = (st) => {
      const h = { name: W(st, 1), line: st.line, opts: {} };
      for (const s of st.block) {
        const ws = s.words.map((w) => w.v);
        if (ws[0] === 'hardware') { if (ws[1] !== 'ethernet' || !/^([0-9a-f]{1,2}:){5}[0-9a-f]{1,2}$/i.test(ws[2] || '')) { errs.push(...where(s.line, ws[1] !== 'ethernet' ? 'expecting hardware type.' : 'expecting hexadecimal number.', ws[2] || ws[1])); return; } h.mac = ws[2].toLowerCase().split(':').map((x) => x.padStart(2, '0')).join(':'); }
        else if (ws[0] === 'fixed-address') { if (!isIp(ws[1])) { errs.push(...where(s.line, (ws[1] || '') + ': expecting IP address or hostname', ws[1])); return; } h.ip = ws[1]; }
        else if (doOpt(s, h) === false) { errs.push(...where(s.line, 'expecting a parameter or declaration', ws[0])); return; }
      }
      if (!h.mac) cfg.warn.push('host ' + h.name + ': no hardware address');
      cfg.hosts.push(h);
    };
    for (const st of pr.stmts) {
      const ws = st.words.map((w) => w.v);
      if (ws[0] === 'subnet' && st.block) {
        if (ws[2] !== 'netmask' || !isIp(ws[1]) || !isIp(ws[3])) { errs.push(...where(st.line, 'expecting IP address or hostname', ws[1])); continue; }
        const len = mask2len(ws[3]); if (len < 0) { errs.push(...where(st.line, ws[3] + ': bad netmask', ws[3])); continue; }
        const net = ip2n(ws[1]);
        if (netOf(net, len) !== net) { errs.push('subnet ' + ws[1] + ' netmask ' + ws[3] + ': bad subnet number/mask combination.'); continue; }
        const sn = { net: ws[1], mask: ws[3], len, ranges: [], opts: {}, line: st.line };
        for (const s of st.block) {
          const w2 = s.words.map((w) => w.v);
          if (w2[0] === 'range') {
            const a = w2[1] === 'dynamic-bootp' ? w2[2] : w2[1]; const b = w2[1] === 'dynamic-bootp' ? w2[3] : (w2[2] || a);
            if (!isIp(a) || !isIp(b)) { errs.push(...where(s.line, (isIp(a) ? b : a) + ': expecting IP address or hostname', isIp(a) ? b : a)); continue; }
            if (netOf(ip2n(a), len) !== net || netOf(ip2n(b), len) !== net) { errs.push(...where(s.line, 'Address range ' + a + ' to ' + b + ' not on net ' + ws[1] + '/' + ws[3] + '!')); continue; }
            sn.ranges.push([ip2n(a) <= ip2n(b) ? a : b, ip2n(a) <= ip2n(b) ? b : a]);
          } else if (w2[0] === 'host' && s.block) hostDecl(s);
          else if (w2[0] === 'pool' && s.block) { for (const s2 of s.block) { const w3 = s2.words.map((w) => w.v); if (w3[0] === 'range' && isIp(w3[1]) && isIp(w3[2] || w3[1])) sn.ranges.push([w3[1], w3[2] || w3[1]]); } }
          else if (doOpt(s, sn) === false) errs.push(...where(s.line, 'expecting a parameter or declaration', w2[0]));
        }
        cfg.subnets.push(sn);
      } else if (ws[0] === 'host' && st.block) hostDecl(st);
      else if (ws[0] === 'shared-network' && st.block) { /* non simulé : ignoré */ }
      else if (st.block) errs.push(...where(st.line, 'expecting a declaration', ws[0]));
      else if (doOpt(st, cfg.global) === false) errs.push(...where(st.line, 'expecting a parameter or declaration', ws[0]));
    }
    // réservation dans une plage dynamique : conflit possible
    for (const h of cfg.hosts) for (const sn of cfg.subnets) for (const [a, b] of sn.ranges) if (h.ip && ip2n(h.ip) >= ip2n(a) && ip2n(h.ip) <= ip2n(b)) cfg.warn.push('Dynamic and static leases present for ' + h.ip + '.');
    if (errs.length) return { err: errs.concat(['Configuration file errors encountered -- exiting']) };
    return { cfg };
  };
  P.dhcpIfaces = function () {
    const d = this.read('/etc/default/isc-dhcp-server') || '';
    const m = d.match(/^\s*INTERFACESv4\s*=\s*"([^"]*)"/m); return m ? m[1].split(/\s+/).filter(Boolean) : [];
  };
  P.dhcpdCheck = function () {
    const r = this.dhcpdParse(); if (r.err) return { errors: r.err };
    const ifs = this.dhcpIfaces(); const errors = [];
    const myNet = netOf(ip2n(this.myIp()), this.myLen());
    const listen = (ifs.length ? ifs : ['eth0']).filter((i) => this.net.ifaces.some((x) => x.name === i && x.name !== 'lo'));
    const unknown = (ifs.length ? ifs : []).filter((i) => !this.net.ifaces.some((x) => x.name === i));
    for (const i of unknown) errors.push('Error getting hardware address for "' + i + '": No such device');
    if (unknown.length) return { errors };
    const served = listen.filter(() => r.cfg.subnets.some((s) => ip2n(s.net) === myNet && s.len === this.myLen()));
    if (!served.length) {
      return { errors: ['No subnet declaration for eth0 (' + this.myIp() + ').', '** Ignoring requests on eth0.  If this is not what', '   you want, please write a subnet declaration', '   in your dhcpd.conf file for the network segment', '   to which interface eth0 is attached. **', '', 'Not configured to listen on any interfaces!'] };
    }
    return { errors: [], warn: r.cfg.warn };
  };
  const DHCPD_HEAD = ['Internet Systems Consortium DHCP Server 4.4.3-P1', 'Copyright 2004-2022 Internet Systems Consortium.', 'All rights reserved.', 'For info, please visit https://www.isc.org/software/dhcp/'];
  UNITS['isc-dhcp-server'] = {
    pkg: 'isc-dhcp-server', desc: 'LSB: DHCP server', docs: 'man:systemd-sysv-generator(8)', proc: 'dhcpd', exec: '/usr/sbin/dhcpd -4 -q -cf /etc/dhcp/dhcpd.conf eth0', ident: 'dhcpd', noReload: true, order: 40,
    check: (t) => { const c = t.dhcpdCheck(); if (c.errors.length) return { errors: DHCPD_HEAD.concat(c.errors.filter((x) => x !== '')) }; return c; },
    load: (t) => { const r = t.dhcpdParse(); return r.cfg || { subnets: [], hosts: [], global: { opts: {} } }; },
    ports: () => [{ proto: 'udp', port: 67, addr: '0.0.0.0' }],
    startLogs: (t, cfg) => DHCPD_HEAD.concat(['Config file: /etc/dhcp/dhcpd.conf', 'Database file: /var/lib/dhcp/dhcpd.leases', 'PID file: /var/run/dhcpd.pid', 'Wrote ' + Object.keys(t.sys.leases || {}).length + ' leases to leases file.', 'Listening on LPF/eth0/' + (t.net.ifaces.find((i) => i.name === 'eth0') || {}).mac + '/' + n2ip(netOf(ip2n(t.myIp()), t.myLen())) + '/' + t.myLen(), 'Sending on   LPF/eth0/' + (t.net.ifaces.find((i) => i.name === 'eth0') || {}).mac + '/' + n2ip(netOf(ip2n(t.myIp()), t.myLen())) + '/' + t.myLen(), 'Sending on   Socket/fallback/fallback-net', 'Server starting service.']).concat(cfg.warn || []),
  };
  PKGS['isc-dhcp-server'] = { ver: '4.4.3-P1-2', units: ['isc-dhcp-server'], desc: 'serveur DHCP ISC', purge: ['/etc/dhcp/dhcpd.conf', '/etc/default/isc-dhcp-server'],
    files(t) {
      t.mkdirs('/etc/dhcp'); if (!t.node('/etc/dhcp/dhcpd.conf')) t.put('/etc/dhcp/dhcpd.conf', DHCPD_DEFAULT);
      if (!t.node('/etc/default/isc-dhcp-server')) t.put('/etc/default/isc-dhcp-server', '# Paramètres du serveur DHCP ISC (lus par /etc/init.d/isc-dhcp-server)\n\n# Chemin du fichier de configuration (dhcpd.conf)\n#DHCPDv4_CONF=/etc/dhcp/dhcpd.conf\n\n# Sur quelles interfaces le serveur DHCP doit-il répondre ?\n#\tSéparez plusieurs interfaces par des espaces, ex. "eth0 eth1".\nINTERFACESv4=""\nINTERFACESv6=""\n');
      t.mkdirs('/var/lib/dhcp'); if (!t.node('/var/lib/dhcp/dhcpd.leases')) t.put('/var/lib/dhcp/dhcpd.leases', '# The format of this file is documented in the dhcpd.leases(5) manual page.\n# This lease file was written by isc-dhcp-4.4.3-P1\n\n# authoring-byte-order entry is generated, DO NOT DELETE\nauthoring-byte-order little-endian;\n\n');
    } };
  CMD_PKG.dhcpd = 'isc-dhcp-server'; CMD_PKG['dhcp-lease-list'] = 'isc-dhcp-server';
  P.c_dhcpd = function (a) {
    const { o } = opts(a, ['cf', 'lf']);
    const cfIdx = a.indexOf('-cf'); const file = cfIdx >= 0 ? a[cfIdx + 1] : '/etc/dhcp/dhcpd.conf';
    if (!a.includes('-t') && !a.includes('-T')) return { err: 'dhcpd : ↳ Labo : le serveur se lance avec « sudo systemctl start isc-dhcp-server » ; pour tester la configuration : sudo dhcpd -t -cf /etc/dhcp/dhcpd.conf', code: 1 };
    if (this.user !== 'root') { const n = this.node(file); if (n && !this.can(n, 4)) return { err: DHCPD_HEAD.join('\n') + '\nCan\'t open ' + file + ': Permission denied', code: 1 }; }
    const r = this.dhcpdParse(file);
    const head = DHCPD_HEAD.concat(['ldap_gssapi_principal is not set,GSSAPI Authentication for LDAP will not be used', 'Not searching LDAP since ldap-server, ldap-port and ldap-base-dn were not specified in the config file']).join('\n');
    if (r.err) return { err: head + '\n' + r.err.join('\n') + '\n\nIf you think you have received this message due to a bug rather\nthan a configuration issue please read the section on submitting\nbugs on either our web page at www.isc.org or in the README file\nbefore submitting a bug.  These pages explain the proper\nprocess and the information we find helpful for debugging.\n\nexiting.', code: 1 };
    return { out: '', err: head + '\nConfig file: ' + file + '\nDatabase file: /var/lib/dhcp/dhcpd.leases\nPID file: /var/run/dhcpd.pid' + ((r.cfg.warn || []).length ? '\n' + r.cfg.warn.join('\n') : ''), code: 0 };
  };
  // attribution d'un bail (client du réseau local identifié par son adresse MAC)
  P.dhcpLease = function (mac, hostname, giaddr) {
    const s = this.svc['isc-dhcp-server'];
    mac = String(mac).toLowerCase();
    if (!s || !s.active) return { ok: false, why: 'le service isc-dhcp-server n’est pas démarré : aucun serveur ne répond (DHCPDISCOVER sans réponse)' };
    const cfg = this.unitCfg('isc-dhcp-server');
    const via = giaddr ? n2ip(giaddr) : 'eth0';
    const target = giaddr ? netOf(giaddr, 0) : netOf(ip2n(this.myIp()), this.myLen());
    let sn = giaddr ? cfg.subnets.find((x) => netOf(giaddr, x.len) === ip2n(x.net)) : cfg.subnets.find((x) => ip2n(x.net) === target);
    this.log('dhcpd', 'DHCPDISCOVER from ' + mac + (hostname ? ' (' + hostname + ')' : '') + ' via ' + via, { unit: 'isc-dhcp-server' });
    if (!sn) { this.log('dhcpd', 'DHCPDISCOVER from ' + mac + ' via ' + via + ': unknown network segment', { unit: 'isc-dhcp-server', prio: 4 }); return { ok: false, why: 'aucune déclaration subnet ne correspond au réseau du client' }; }
    const sys = this.sys; sys.leases = sys.leases || {};
    const host = cfg.hosts.find((h) => h.mac === mac && h.ip && netOf(ip2n(h.ip), sn.len) === ip2n(sn.net));
    let ip = null;
    if (host) ip = host.ip;
    else {
      const prev = sys.leases[mac]; if (prev && sn.ranges.some(([a, b]) => ip2n(prev.ip) >= ip2n(a) && ip2n(prev.ip) <= ip2n(b))) ip = prev.ip;
      const taken = new Set(Object.keys(sys.leases).filter((m) => m !== mac).map((m) => sys.leases[m].ip));
      for (const h of cfg.hosts) if (h.ip) taken.add(h.ip);
      taken.add(this.myIp());
      if (!ip) for (const [a, b] of sn.ranges) { for (let n = ip2n(a); n <= ip2n(b); n++) if (!taken.has(n2ip(n))) { ip = n2ip(n); break; } if (ip) break; }
    }
    if (!ip) { this.log('dhcpd', 'DHCPDISCOVER from ' + mac + ' via ' + via + ': network ' + sn.net + '/' + sn.len + ': no free leases', { unit: 'isc-dhcp-server', prio: 3 }); return { ok: false, why: sn.ranges.length ? 'plus aucune adresse libre dans la plage (no free leases)' : 'aucune plage « range » et pas de réservation pour ce client : rien à distribuer (no free leases)' }; }
    const o = Object.assign({}, cfg.global.opts, sn.opts, host ? host.opts : {});
    const leaseTime = (host && host['default-lease-time']) || sn['default-lease-time'] || cfg.global['default-lease-time'] || 43200;
    // les noms dans domain-name-servers doivent se résoudre
    const dns = []; let dnsErr = null;
    for (const v of o['domain-name-servers'] || []) { if (ip2n(v) !== null) dns.push(v); else { const r = this.resolveHost(v); if (r.ip) dns.push(r.ip); else dnsErr = v; } }
    if (dnsErr) { this.log('dhcpd', dnsErr + ': host unknown.', { unit: 'isc-dhcp-server', prio: 3 }); }
    this.log('dhcpd', 'DHCPOFFER on ' + ip + ' to ' + mac + (hostname ? ' (' + hostname + ')' : '') + ' via ' + via, { unit: 'isc-dhcp-server' });
    this.log('dhcpd', 'DHCPREQUEST for ' + ip + ' (' + this.myIp() + ') from ' + mac + (hostname ? ' (' + hostname + ')' : '') + ' via ' + via, { unit: 'isc-dhcp-server' });
    this.log('dhcpd', 'DHCPACK on ' + ip + ' to ' + mac + (hostname ? ' (' + hostname + ')' : '') + ' via ' + via, { unit: 'isc-dhcp-server' });
    if (!host) {
      sys.leases[mac] = { ip, start: this.now(), end: this.now() + leaseTime, hostname: hostname || '' };
      const n = this.node('/var/lib/dhcp/dhcpd.leases');
      if (n) n.c += 'lease ' + ip + ' {\n  starts 1 ' + TC.strftime('%Y/%m/%d %T', this.now() - 3600) + ';\n  ends 1 ' + TC.strftime('%Y/%m/%d %T', this.now() + leaseTime - 3600) + ';\n  binding state active;\n  hardware ethernet ' + mac + ';\n' + (hostname ? '  client-hostname "' + hostname + '";\n' : '') + '}\n';
    }
    return { ok: true, ip, mask: len2mask(sn.len), len: sn.len, routers: (o.routers || [])[0] || '', dns, domain: (o['domain-name'] || '').replace(/^"|"$/g, ''), lease: leaseTime, fixed: !!host, dnsErr };
  };
  P.c_dhcp_lease_list = function () {
    const L = this.sys.leases || {}; const keys = Object.keys(L);
    return { out: 'To get manufacturer names please download http://standards.ieee.org/regauth/oui/oui.txt to /usr/local/etc/oui.txt\nReading leases from /var/lib/dhcp/dhcpd.leases\nMAC                IP              hostname       valid until         manufacturer\n===============================================================================================\n' + keys.map((m) => m + '  ' + L[m].ip.padEnd(15) + ' ' + (L[m].hostname || '-NA-').padEnd(14) + ' ' + TC.strftime('%F %T', L[m].end) + '  -NA-').join('\n') };
  };

  /* ------------------------------------------------------------------
     bind9
     ------------------------------------------------------------------ */
  const DB_LOCAL = ';\n; BIND data file for local loopback interface\n;\n$TTL\t604800\n@\tIN\tSOA\tlocalhost. root.localhost. (\n\t\t\t      2\t\t; Serial\n\t\t\t 604800\t\t; Refresh\n\t\t\t  86400\t\t; Retry\n\t\t\t2419200\t\t; Expire\n\t\t\t 604800 )\t; Negative Cache TTL\n;\n@\tIN\tNS\tlocalhost.\n@\tIN\tA\t127.0.0.1\n@\tIN\tAAAA\t::1\n';
  const DB_127 = ';\n; BIND reverse data file for local loopback interface\n;\n$TTL\t604800\n@\tIN\tSOA\tlocalhost. root.localhost. (\n\t\t\t      1\t\t; Serial\n\t\t\t 604800\t\t; Refresh\n\t\t\t  86400\t\t; Retry\n\t\t\t2419200\t\t; Expire\n\t\t\t 604800 )\t; Negative Cache TTL\n;\n@\tIN\tNS\tlocalhost.\n1.0.0\tIN\tPTR\tlocalhost.\n';
  const DB_EMPTY = ';\n; BIND reverse data file for empty rfc1918 zone\n;\n$TTL\t86400\n@\tIN\tSOA\tlocalhost. root.localhost. (\n\t\t\t      1\t\t; Serial\n\t\t\t 604800\t\t; Refresh\n\t\t\t  86400\t\t; Retry\n\t\t\t2419200\t\t; Expire\n\t\t\t  86400 )\t; Negative Cache TTL\n;\n@\tIN\tNS\tlocalhost.\n';
  PKGS.bind9 = { ver: '1:9.18.28-1~deb12u2', deps: ['bind9-utils', 'bind9-dnsutils'], units: ['named'], desc: 'serveur DNS BIND 9', purge: ['/etc/bind'],
    files(t) {
      t.mkdirs('/etc/bind', 0o2755, 'root', 'bind'); t.mkdirs('/var/cache/bind', 0o775, 'root', 'bind');
      if (!t.users.bind) { t.users.bind = { uid: 106, home: '/var/cache/bind', groups: ['bind'], shell: '/usr/sbin/nologin' }; t.groups.bind = t.groups.bind || []; t.sys.shadow.bind = { h: null }; t.syncEtc(); }
      const put = (p, c, m) => { if (!t.node(p)) t.put(p, c, m || 0o644, 'root', 'bind'); };
      put('/etc/bind/named.conf', '// Fichier de configuration principal de BIND (named).\n//\n// Ne mettez PAS vos zones ici : utilisez /etc/bind/named.conf.local\n\ninclude "/etc/bind/named.conf.options";\ninclude "/etc/bind/named.conf.local";\ninclude "/etc/bind/named.conf.default-zones";\n');
      put('/etc/bind/named.conf.options', 'options {\n\tdirectory "/var/cache/bind";\n\n\t// Si un pare-feu est placé entre vous et les serveurs DNS à interroger,\n\t// il faut peut-être ouvrir des ports.\n\n\t// Serveurs du FAI à interroger pour les noms extérieurs :\n\t// forwarders {\n\t// \t0.0.0.0;\n\t// };\n\n\tdnssec-validation auto;\n\n\tlisten-on-v6 { any; };\n};\n');
      put('/etc/bind/named.conf.local', '//\n// Déclarez ici vos zones locales.\n//\n\n// Tenez compte de la RFC 1918 si vous n\'utilisez pas ces réseaux :\n//include "/etc/bind/zones.rfc1918";\n\n');
      put('/etc/bind/named.conf.default-zones', '// prime the server with knowledge of the root servers\nzone "." {\n\ttype hint;\n\tfile "/usr/share/dns/root.hints";\n};\n\n// be authoritative for the localhost forward and reverse zones, and for\n// broadcast zones as per RFC 1912\n\nzone "localhost" {\n\ttype master;\n\tfile "/etc/bind/db.local";\n};\n\nzone "127.in-addr.arpa" {\n\ttype master;\n\tfile "/etc/bind/db.127";\n};\n\nzone "0.in-addr.arpa" {\n\ttype master;\n\tfile "/etc/bind/db.0";\n};\n\nzone "255.in-addr.arpa" {\n\ttype master;\n\tfile "/etc/bind/db.255";\n};\n');
      put('/etc/bind/db.local', DB_LOCAL); put('/etc/bind/db.127', DB_127); put('/etc/bind/db.0', DB_EMPTY); put('/etc/bind/db.255', DB_EMPTY); put('/etc/bind/db.empty', DB_EMPTY);
      put('/etc/bind/rndc.key', 'key "rndc-key" {\n\talgorithm hmac-sha256;\n\tsecret "dGhpcy1pcy1hLWxhYi1rZXk=";\n};\n', 0o640);
      t.mkdirs('/usr/share/dns'); if (!t.node('/usr/share/dns/root.hints')) t.put('/usr/share/dns/root.hints', ';       This file holds the information on root name servers needed to\n;       initialize cache of Internet domain name servers\n.                        3600000      NS    A.ROOT-SERVERS.NET.\nA.ROOT-SERVERS.NET.      3600000      A     198.41.0.4\n');
    } };
  PKGS['bind9-utils'] = { ver: '1:9.18.28-1~deb12u2', units: [], desc: 'outils de BIND : named-checkconf, named-checkzone, rndc' };
  PKGS['bind9-dnsutils'].ver = '1:9.18.28-1~deb12u2';
  Object.assign(CMD_PKG, { dig: ['bind9-dnsutils', 'dnsutils'], nslookup: ['bind9-dnsutils', 'dnsutils'], host: ['bind9-dnsutils', 'dnsutils'], 'named-checkconf': 'bind9-utils', 'named-checkzone': 'bind9-utils', rndc: 'bind9-utils', named: 'bind9' });
  // lit named.conf et ses include ; renvoie { options, zones, err }
  P.namedConf = function (file) {
    file = file || '/etc/bind/named.conf';
    const out = { options: { recursion: true, forwarders: [], allowQuery: null, allowRecursion: null, listenOn: null }, zones: [] };
    const seen = new Set();
    const load = (f, depth) => {
      if (depth > 5 || seen.has(f)) return null; seen.add(f);
      const n = this.node(f);
      if (!n) return { file: f, line: 0, msg: 'open: ' + f + ': file not found' };
      const pr = parseBrace(n.c, 'bind', f);
      if (pr.err) return { file: f, line: pr.err.line, msg: pr.err.msg };
      for (const st of pr.stmts) {
        const k = W(st, 0);
        if (k === 'include') { const r = load(W(st, 1), depth + 1); if (r) return Object.assign(r, r.line ? {} : { line: st.line, file: f }); continue; }
        if (k === 'options' && st.block) {
          for (const s of st.block) {
            const kk = W(s, 0);
            if (kk === 'recursion') out.options.recursion = W(s, 1) !== 'no';
            else if (kk === 'forwarders') out.options.forwarders = (s.block || []).map((x) => W(x, 0));
            else if (kk === 'allow-query') out.options.allowQuery = (s.block || []).map((x) => W(x, 0));
            else if (kk === 'allow-recursion') out.options.allowRecursion = (s.block || []).map((x) => W(x, 0));
            else if (kk === 'listen-on') out.options.listenOn = (s.block || []).map((x) => W(x, 0));
            else if (['directory', 'dnssec-validation', 'listen-on-v6', 'auth-nxdomain', 'version', 'querylog', 'allow-transfer', 'notify', 'empty-zones-enable', 'forward', 'max-cache-size', 'pid-file'].indexOf(kk) < 0) return { file: f, line: s.line, msg: 'unknown option \'' + kk + '\'' };
          }
          continue;
        }
        if (k === 'zone') {
          if (!st.words[1] || !st.block) return { file: f, line: st.line, msg: 'expected quoted string near \'' + (W(st, 1) || ';') + '\'' };
          const z = { name: W(st, 1).replace(/\.$/, '').toLowerCase(), type: null, file: null, line: st.line, conf: f };
          for (const s of st.block) {
            const kk = W(s, 0);
            if (kk === 'type') z.type = W(s, 1); else if (kk === 'file') z.file = W(s, 1);
            else if (['allow-update', 'allow-transfer', 'notify', 'masters', 'primaries', 'also-notify', 'allow-query'].indexOf(kk) < 0) return { file: f, line: s.line, msg: 'unknown option \'' + kk + '\'' };
          }
          if (!z.type) return { file: f, line: st.line, msg: 'zone \'' + z.name + '\': type not present' };
          if (['master', 'primary', 'slave', 'secondary', 'hint', 'forward'].indexOf(z.type) < 0) return { file: f, line: st.line, msg: 'zone \'' + z.name + '\': unknown zone type \'' + z.type + '\'' };
          if ((z.type === 'master' || z.type === 'primary') && !z.file) return { file: f, line: st.line, msg: 'zone \'' + z.name + '\': missing \'file\' entry' };
          if (out.zones.some((x) => x.name === z.name)) return { file: f, line: st.line, msg: 'zone \'' + z.name + '\': already exists previous definition: ' + f + ':' + out.zones.find((x) => x.name === z.name).line };
          out.zones.push(z); continue;
        }
        if (k === 'logging' || k === 'key' || k === 'controls' || k === 'acl' || k === 'view') continue;
        return { file: f, line: st.line, msg: 'unknown option \'' + k + '\'' };
      }
      return null;
    };
    const e = load(file, 0); if (e) out.err = e;
    return out;
  };
  const TYPES = ['SOA', 'NS', 'A', 'AAAA', 'CNAME', 'MX', 'PTR', 'TXT', 'SRV', 'CAA'];
  // analyse d'un fichier de zone : { recs, serial, errors, warns }
  P.zoneParse = function (zone, file) {
    const origin0 = zone.replace(/\.$/, '') + '.';
    const n = this.node(file); const short = file.split('/').pop();
    if (!n) return { errors: ['zone ' + zone + '/IN: loading from master file ' + file + ' failed: file not found'], recs: [] };
    const recs = []; const errors = []; const warns = [];
    let origin = origin0, ttl = null, last = null;
    const raw = n.c.split('\n'); const lines = [];
    for (let i = 0; i < raw.length; i++) {
      let l = raw[i].replace(/;.*$/, ''); const start = i + 1;
      if (l.includes('(') && !l.includes(')')) { while (i + 1 < raw.length && !raw[i].replace(/;.*$/, '').includes(')')) { i++; l += ' ' + raw[i].replace(/;.*$/, ''); } }
      lines.push({ text: l.replace(/[()]/g, ' '), line: start, lead: /^\s/.test(raw[start - 1]) });
    }
    const fq = (nm) => { if (nm === '@') return origin; if (/\.$/.test(nm)) return nm.toLowerCase(); return (nm + '.' + origin).toLowerCase(); };
    const isTtl = (x) => /^\d+[smhdw]?$/i.test(x) || /^(\d+[smhdw])+$/i.test(x);
    const ttlSec = (x) => { if (/^\d+$/.test(x)) return +x; let s = 0; x.replace(/(\d+)([smhdw])/gi, (m, v, u) => { s += +v * { s: 1, m: 60, h: 3600, d: 86400, w: 604800 }[u.toLowerCase()]; }); return s; };
    for (const L of lines) {
      const toks = L.text.trim().split(/\s+/).filter(Boolean); if (!toks.length) continue;
      if (toks[0] === '$TTL') { if (!isTtl(toks[1] || '')) { errors.push(short + ':' + L.line + ': bad ttl'); continue; } ttl = ttlSec(toks[1]); continue; }
      if (toks[0] === '$ORIGIN') { origin = fq(toks[1] || '@'); continue; }
      if (toks[0] === '$INCLUDE') { warns.push(short + ':' + L.line + ': $INCLUDE ignoré dans le labo'); continue; }
      let i = 0; let owner;
      if (L.lead) owner = last; else { owner = fq(toks[0]); i = 1; }
      if (!owner) { errors.push(short + ':' + L.line + ': no current owner name'); continue; }
      let rttl = null;
      while (i < toks.length && TYPES.indexOf(toks[i].toUpperCase()) < 0) { const x = toks[i]; if (isTtl(x)) rttl = ttlSec(x); else if (/^(IN|CH|HS)$/i.test(x)) { /* classe */ } else { errors.push('dns_rdata_fromtext: ' + short + ':' + L.line + ': unknown RR type \'' + x + '\''); break; } i++; }
      if (i >= toks.length) { if (!errors.some((e) => e.includes(':' + L.line + ':'))) errors.push('dns_rdata_fromtext: ' + short + ':' + L.line + ': near eol: unexpected end of input'); continue; }
      if (errors.some((e) => e.includes(short + ':' + L.line + ':'))) continue;
      const type = toks[i].toUpperCase(); const rd = toks.slice(i + 1);
      last = owner;
      if (owner !== origin0 && !owner.endsWith('.' + origin0)) { warns.push(short + ':' + L.line + ': ignoring out-of-zone data (' + owner.replace(/\.$/, '') + ')'); continue; }
      const rec = { name: owner, type, ttl: rttl != null ? rttl : ttl, line: L.line };
      const bad = (m) => errors.push('dns_rdata_fromtext: ' + short + ':' + L.line + ': ' + m);
      if (type === 'A') { if (!rd[0]) { bad('near eol: unexpected end of input'); continue; } if (ip2n(rd[0]) === null) { bad('near \'' + rd[0] + '\': bad dotted quad'); continue; } rec.data = rd[0]; }
      else if (type === 'AAAA') { if (!/^[0-9a-f:]+$/i.test(rd[0] || '')) { bad('near \'' + rd[0] + '\': bad IPv6 address'); continue; } rec.data = rd[0]; }
      else if (type === 'NS' || type === 'CNAME' || type === 'PTR') { if (!rd[0]) { bad('near eol: unexpected end of input'); continue; } if (ip2n(rd[0]) !== null && type !== 'PTR') warns.push(short + ':' + L.line + ': ' + type + ' ' + rd[0] + ' : une adresse IP à la place d\'un nom ?'); rec.data = fq(rd[0]); }
      else if (type === 'MX') { if (!/^\d+$/.test(rd[0] || '')) { bad('near \'' + (rd[0] || 'eol') + '\': not a valid number'); continue; } if (!rd[1]) { bad('near eol: unexpected end of input'); continue; } rec.prio = +rd[0]; rec.data = fq(rd[1]); }
      else if (type === 'SOA') {
        if (rd.length < 7) { bad('near eol: unexpected end of input'); continue; }
        if (!/^\d+$/.test(rd[2])) { bad('near \'' + rd[2] + '\': not a valid number'); continue; }
        rec.mname = fq(rd[0]); rec.rname = fq(rd[1]); rec.serial = +rd[2]; rec.min = ttlSec(rd[6]); rec.data = rec.mname + ' ' + rec.rname + ' ' + rd[2] + ' ' + rd.slice(3, 7).map(ttlSec).join(' ');
        if (ttl == null) { ttl = rec.min; warns.push(short + ':' + L.line + ': no TTL specified; using SOA MINTTL instead'); rec.ttl = ttl; }
      }
      else if (type === 'TXT') rec.data = rd.join(' ');
      else rec.data = rd.join(' ');
      if (rec.ttl == null) rec.ttl = 86400;
      recs.push(rec);
    }
    const Z = 'zone ' + zone.replace(/\.$/, '') + '/IN: ';
    if (!errors.length) {
      const soa = recs.filter((r) => r.type === 'SOA' && r.name === origin0);
      if (soa.length !== 1) errors.push(Z + 'has ' + soa.length + ' SOA records');
      if (!recs.some((r) => r.type === 'NS' && r.name === origin0)) errors.push(Z + 'has no NS records');
      const byName = {}; for (const r of recs) (byName[r.name] = byName[r.name] || []).push(r);
      for (const nm in byName) if (byName[nm].some((r) => r.type === 'CNAME') && byName[nm].some((r) => r.type !== 'CNAME')) errors.push('dns_master_load: ' + short + ':' + byName[nm].find((r) => r.type === 'CNAME').line + ': ' + nm.replace(/\.$/, '') + ': CNAME and other data');
      const inZone = (x) => x === origin0 || x.endsWith('.' + origin0);
      const hasAddr = (x) => recs.some((r) => r.name === x && (r.type === 'A' || r.type === 'AAAA'));
      const isCname = (x) => recs.some((r) => r.name === x && r.type === 'CNAME');
      for (const r of recs) {
        if ((r.type === 'NS' || r.type === 'MX') && inZone(r.data)) {
          if (isCname(r.data)) errors.push(Z + r.name.replace(/\.$/, '') + '/' + r.type + ' \'' + r.data.replace(/\.$/, '') + '\' is a CNAME (illegal)');
          else if (!hasAddr(r.data)) errors.push(Z + (r.type === 'NS' ? 'NS' : r.name.replace(/\.$/, '') + '/MX') + ' \'' + r.data.replace(/\.$/, '') + '\' has no address records (A or AAAA)');
        }
      }
    }
    const soa = recs.find((r) => r.type === 'SOA');
    return { recs, errors, warns, serial: soa ? soa.serial : 0 };
  };
  P.namedLoad = function () {
    const conf = this.namedConf();
    if (conf.err) return { err: conf.err, zones: [] };
    const zones = [];
    for (const z of conf.zones) {
      if (z.type === 'hint' || z.type === 'forward') continue;
      if (z.type !== 'master' && z.type !== 'primary') { zones.push({ name: z.name, ok: false, errors: ['zone ' + z.name + '/IN: secondaire non simulé'] }); continue; }
      const r = this.zoneParse(z.name, z.file);
      const fn = this.node(z.file); const bindCan = !fn || fn.owner === 'bind' || fn.mode & 0o004 || (fn.group === 'bind' && fn.mode & 0o040);
      if (fn && !bindCan) r.errors.unshift('zone ' + z.name + '/IN: loading from master file ' + z.file + ' failed: permission denied');
      zones.push({ name: z.name, file: z.file, ok: !r.errors.length, recs: r.errors.length ? [] : r.recs, errors: r.errors, warns: r.warns, serial: r.serial });
    }
    return { options: conf.options, zones };
  };
  UNITS.named = {
    pkg: 'bind9', desc: 'BIND Domain Name Server', docs: 'man:named(8)', proc: 'named', exec: '/usr/sbin/named -f -u bind', ident: 'named', user: 'bind', order: 30,
    check(t) { const c = t.namedConf(); if (c.err) return { errors: [c.err.file + ':' + c.err.line + ': ' + c.err.msg, 'loading configuration: failure', 'exiting (due to fatal error)'] }; return { errors: [] }; },
    load(t) { return t.namedLoad(); },
    ports(t) { return [{ proto: 'udp', port: 53, addr: t.myIp() }, { proto: 'udp', port: 53, addr: '127.0.0.1' }, { proto: 'tcp', port: 53, addr: t.myIp() }, { proto: 'tcp', port: 53, addr: '127.0.0.1' }, { proto: 'tcp', port: 953, addr: '127.0.0.1' }]; },
    startLogs(t, cfg) {
      const l = ['starting BIND 9.18.28-1~deb12u2-Debian (Extended Support Version) <id:>', 'running on Linux x86_64 6.1.0-28-amd64', 'loading configuration from \'/etc/bind/named.conf\'', 'listening on IPv4 interface lo, 127.0.0.1#53', 'listening on IPv4 interface eth0, ' + t.myIp() + '#53'];
      for (const z of cfg.zones) { for (const w of z.warns || []) l.push(w); if (z.ok) l.push('zone ' + z.name + '/IN: loaded serial ' + z.serial); else { for (const e of z.errors) l.push(e); l.push('zone ' + z.name + '/IN: not loaded due to errors.'); } }
      l.push('all zones loaded', 'running');
      return l;
    },
    reloadLogs(t, cfg) { const l = ['received control channel command \'reload\'', 'loading configuration from \'/etc/bind/named.conf\'', 'reloading configuration succeeded', 'reloading zones succeeded']; for (const z of cfg.zones) { if (z.ok) l.push('zone ' + z.name + '/IN: loaded serial ' + z.serial); else { for (const e of z.errors) l.push(e); l.push('zone ' + z.name + '/IN: not loaded due to errors.'); } } l.push('all zones loaded'); return l; },
  };
  P.c_named_checkconf = function (a) {
    const { o, rest } = opts(a);
    const c = this.namedConf(rest[0]);
    if (c.err) return { err: c.err.file + ':' + c.err.line + ': ' + c.err.msg, code: 1 };
    if (o.z) { const out = []; let code = 0; for (const z of c.zones) { if (z.type !== 'master' && z.type !== 'primary') continue; const r = this.zoneParse(z.name, z.file); if (r.errors.length) { out.push(...r.errors, 'zone ' + z.name + '/IN: not loaded due to errors.'); code = 1; } else out.push('zone ' + z.name + '/IN: loaded serial ' + r.serial); } return { out: out.join('\n'), code }; }
    return { out: '' };
  };
  P.c_named_checkzone = function (a) {
    const rest = a.filter((x) => x[0] !== '-');
    if (rest.length < 2) return { err: 'usage: named-checkzone [-djqvD] [-c class] [-f format] [-F format] zonename filename', code: 1 };
    const n = this.node(rest[1]); if (n && !this.can(n, 4)) return { err: 'zone ' + rest[0] + '/IN: loading from master file ' + rest[1] + ' failed: permission denied\nzone ' + rest[0] + '/IN: not loaded due to errors.', code: 1 };
    const r = this.zoneParse(rest[0], rest[1]);
    const out = r.warns.map((w) => w).concat(r.errors);
    if (r.errors.length) return { out: out.concat(['zone ' + rest[0].replace(/\.$/, '') + '/IN: not loaded due to errors.']).join('\n'), code: 1 };
    return { out: out.concat(['zone ' + rest[0].replace(/\.$/, '') + '/IN: loaded serial ' + r.serial, 'OK']).join('\n') };
  };
  P.c_rndc = function (a) {
    if (this.user !== 'root') return { err: 'rndc: neither /etc/bind/rndc.conf nor /etc/bind/rndc.key was found', code: 1 };
    const s = this.svc.named; if (!s || !s.active) return { err: 'rndc: connect failed: 127.0.0.1#953: connection refused', code: 1 };
    if (a[0] === 'reload') { const r = this.unitReload('named'); if (!r.ok) return { err: 'rndc: \'reload\' failed: failure', code: 1 }; const z = this.unitCfg('named').zones.find((x) => a[1] && x.name === a[1].replace(/\.$/, '')); return { out: a[1] ? (z && z.ok ? 'zone reload up-to-date' : 'rndc: \'reload\' failed: not found') : 'server reload successful' }; }
    if (a[0] === 'status') { const cfg = this.unitCfg('named'); return { out: 'version: BIND 9.18.28-1~deb12u2-Debian (Extended Support Version) <id:>\nrunning on localhost: Linux x86_64 6.1.0-28-amd64\nnumber of zones: ' + (cfg.zones.length + 100) + ' (99 automatic)\nserver is up and running' }; }
    if (a[0] === 'flush') return { out: '' };
    return { err: 'rndc: \'' + (a[0] || '') + '\' : commande non simulée (reload, status, flush)', code: 1 };
  };
  // réponse du serveur DNS local : { status, answer[], authority[], aa, ra }
  P.dnsAnswer = function (qname, qtype, src) {
    const s = this.svc.named; const cfg = this.unitCfg('named');
    if (!s || !s.active || !cfg) return null;
    const fq = qname.toLowerCase().replace(/\.?$/, '.');
    const zones = cfg.zones.filter((z) => fq === z.name + '.' || fq.endsWith('.' + z.name + '.')).sort((x, y) => y.name.length - x.name.length);
    const local = this.isMe(src) || this.sameLan(src);
    const opt = cfg.options || {};
    const aclOk = (list) => !list || list.some((x) => x === 'any' || (x === 'localhost' && this.isMe(src)) || (x === 'localnets' && local) || (/\//.test(x) && TC.cidrIn(x, src)) || x === src);
    if (!aclOk(opt.allowQuery)) return { status: 'REFUSED', answer: [], authority: [], aa: false, ra: false };
    const res = { status: 'NOERROR', answer: [], authority: [], aa: false, ra: opt.recursion !== false };
    let name = fq, guard = 0;
    for (;;) {
      if (++guard > 8) break;
      const zs = cfg.zones.filter((z) => name === z.name + '.' || name.endsWith('.' + z.name + '.')).sort((x, y) => y.name.length - x.name.length);
      const z = zs[0];
      if (z) {
        if (!z.ok) { res.status = 'SERVFAIL'; return res; }
        res.aa = true;
        const at = z.recs.filter((r) => r.name === name);
        const want = at.filter((r) => r.type === qtype || qtype === 'ANY');
        if (want.length) { res.answer.push(...want); return res; }
        const cn = at.find((r) => r.type === 'CNAME');
        if (cn && qtype !== 'CNAME') { res.answer.push(cn); name = cn.data; continue; }
        const soa = z.recs.find((r) => r.type === 'SOA'); if (soa) res.authority.push(soa);
        if (!at.length && !z.recs.some((r) => r.name.endsWith('.' + name))) res.status = res.answer.length ? 'NOERROR' : 'NXDOMAIN';
        return res;
      }
      // hors de nos zones : récursion
      if (opt.recursion === false || !aclOk(opt.allowRecursion || ['localnets', 'localhost'])) { if (!res.answer.length) { res.status = 'REFUSED'; res.ra = false; } return res; }
      const ext = this.extLookup(name, qtype === 'ANY' ? 'A' : qtype);
      if (ext == null) { if (!res.answer.length) res.status = 'NXDOMAIN'; return res; }
      res.answer.push(...ext); res.aa = false; return res;
    }
    return res;
  };
  // une requête DNS envoyée depuis « src » vers « server » ; renvoie la réponse ou { err }
  P.dnsQuery = function (server, qname, qtype, src) {
    src = src || (this.isMe(server) ? '127.0.0.1' : this.myIp());
    if (this.isMe(server) || server === this.myIp()) {
      if (!this.unitPorts('named').length) return { err: 'refused' };
      const fw = this.allowIn({ proto: 'udp', src: this.isMe(src) && this.isMe(server) ? '127.0.0.1' : src, dport: 53, iif: this.isMe(src) ? 'lo' : 'eth0' });
      if (!fw.accept) return { err: fw.verdict === 'reject' ? 'refused' : 'timeout', fw };
      if (!this.isMe(src)) this.log('named', 'client @0x7f' + (TC.h32(qname) % 99999).toString(16) + ' ' + src + '#5' + (TC.h32(qname) % 9999) + ' (' + qname + '): query: ' + qname + ' IN ' + qtype + ' +E(0) (' + this.myIp() + ')', { unit: 'named', prio: 7, file: null });
      return this.dnsAnswer(qname, qtype, src) || { err: 'refused' };
    }
    // serveur externe (passerelle, FAI, résolveur public) : ne connaît que l'extérieur
    if (['192.168.1.1', '8.8.8.8', '1.1.1.1', '9.9.9.9'].indexOf(server) < 0) return { err: 'timeout' };
    const fq = qname.toLowerCase().replace(/\.?$/, '.');
    const ext = this.extLookup(fq, qtype === 'ANY' ? 'A' : qtype);
    return { status: ext == null ? 'NXDOMAIN' : 'NOERROR', answer: ext || [], authority: [], aa: false, ra: true };
  };
  P.nameservers = function () { return (this.read('/etc/resolv.conf') || '').split('\n').map((l) => l.match(/^\s*nameserver\s+(\S+)/)).filter(Boolean).map((m) => m[1]).slice(0, 3); };
  P.searchDomain = function () { const m = (this.read('/etc/resolv.conf') || '').match(/^\s*(?:search|domain)\s+(\S+)/m); return m ? m[1] : null; };
  // résolution complète d'un nom par le serveur lui-même (hosts puis DNS)
  P.resolveHost = function (h) {
    if (ip2n(h) !== null) return { ip: h };
    const lname = String(h).toLowerCase().replace(/\.$/, '');
    if (lname === 'localhost') return { ip: '127.0.0.1', via: 'hosts' };
    const hosts = (this.read('/etc/hosts') || '').split('\n').map((l) => l.replace(/#.*/, '').trim().split(/\s+/)).filter((x) => x.length > 1);
    const hit = hosts.find((x) => x.slice(1).some((y) => y.toLowerCase() === lname)); if (hit) return { ip: hit[0], via: 'hosts' };
    const names = [lname]; const sd = this.searchDomain(); if (sd && !lname.includes('.')) names.unshift(lname + '.' + sd);
    let lastErr = 'Nom ou service inconnu';
    for (const ns of this.nameservers()) {
      for (const nm of names) {
        const r = this.dnsQuery(ns, nm, 'A');
        if (r.err) { lastErr = 'Échec temporaire dans la résolution du nom'; continue; }
        const a = r.answer.filter((x) => x.type === 'A'); if (a.length) return { ip: a[a.length - 1].data, via: 'dns', ns, chain: r.answer };
      }
      return { ip: null, err: lastErr };
    }
    return { ip: null, err: lastErr };
  };
  P.resolve = function (h) { const r = this.resolveHost(h); return r.ip || null; };

  /* ---------------- dig / nslookup / host ---------------- */
  const rrText = (r) => r.name.padEnd(24) + String(r.ttl).padEnd(8) + 'IN\t' + r.type + '\t' + (r.type === 'MX' ? r.prio + ' ' : '') + r.data;
  P.c_dig = function (a) {
    let server = null, name = null, type = null, short = false, rev = null, noall = false, answer = false;
    for (let i = 0; i < a.length; i++) {
      const x = a[i];
      if (x[0] === '@') server = x.slice(1);
      else if (x === '-x') rev = a[++i];
      else if (x === '-t') type = (a[++i] || '').toUpperCase();
      else if (x === '+short') short = true; else if (x === '+noall') noall = true; else if (x === '+answer') answer = true;
      else if (x[0] === '+' || x[0] === '-') continue;
      else if (!name) name = x; else if (TYPES.concat(['ANY']).indexOf(x.toUpperCase()) >= 0) type = x.toUpperCase(); else name = x;
    }
    if (rev) { if (ip2n(rev) === null) return { err: 'Invalid IP address ' + rev, code: 1 }; name = rev.split('.').reverse().join('.') + '.in-addr.arpa'; type = 'PTR'; }
    if (!name) name = '.'; type = type || 'A';
    const servers = server ? [server] : this.nameservers();
    const srvShown = servers[0] || '127.0.0.1';
    const head = '\n; <<>> DiG 9.18.28-1~deb12u2-Debian <<>> ' + a.join(' ') + '\n;; global options: +cmd\n';
    let r = null; let used = null; const errs = [];
    for (const s of servers) {
      let ip = s; if (ip2n(s) === null) { const rr = this.resolveHost(s); ip = rr.ip; if (!ip) return { err: 'dig: couldn\'t get address for \'' + s + '\': not found', code: 10 }; }
      r = this.dnsQuery(ip, name, type);
      if (r.err) { errs.push(r.err === 'refused' ? ';; communications error to ' + ip + '#53: connection refused' : ';; communications error to ' + ip + '#53: timed out'); r = null; continue; }
      used = ip; break;
    }
    if (!r) return { out: errs.join('\n') + (short ? '' : head) + '\n;; no servers could be reached' + (errs.some((e) => e.includes('refused')) && servers.some((s) => this.isMe(s)) ? '\n↳ Labo : rien n’écoute sur le port 53 de ce serveur (named est-il démarré ? → systemctl status named)' : ''), code: 9 };
    if (short) return { out: r.answer.map((x) => (x.type === 'MX' ? x.prio + ' ' : '') + x.data).join('\n') };
    const id = TC.h32(name + type) % 65536;
    let out = head + ';; Got answer:\n;; ->>HEADER<<- opcode: QUERY, status: ' + r.status + ', id: ' + id + '\n;; flags: qr' + (r.aa ? ' aa' : '') + ' rd' + (r.ra ? ' ra' : '') + '; QUERY: 1, ANSWER: ' + r.answer.length + ', AUTHORITY: ' + r.authority.length + ', ADDITIONAL: 1\n';
    if (r.status === 'REFUSED' || (!r.ra && r.status !== 'NOERROR')) out += ';; WARNING: recursion requested but not available\n';
    out += '\n;; OPT PSEUDOSECTION:\n; EDNS: version: 0, flags:; udp: 1232\n;; QUESTION SECTION:\n;' + name.replace(/\.?$/, '.') + '\t\t\tIN\t' + type + '\n';
    if (r.answer.length) out += '\n;; ANSWER SECTION:\n' + r.answer.map(rrText).join('\n') + '\n';
    if (r.authority.length) out += '\n;; AUTHORITY SECTION:\n' + r.authority.map(rrText).join('\n') + '\n';
    out += '\n;; Query time: 0 msec\n;; SERVER: ' + used + '#53(' + used + ') (UDP)\n;; WHEN: ' + TC.strftimeEn('%a %b %d %T CET %Y', this.now()) + '\n;; MSG SIZE  rcvd: ' + (40 + r.answer.length * 28);
    if (noall && answer) return { out: r.answer.map(rrText).join('\n') };
    return { out: (errs.length ? errs.join('\n') + '\n' : '') + out + '\n' };
  };
  P.c_nslookup = function (a) {
    const args = a.filter((x) => x[0] !== '-'); let type = 'A'; const t = a.find((x) => /^-(type|query|q)=/.test(x)); if (t) type = t.split('=')[1].toUpperCase();
    let [name, server] = args; if (!name) return { err: '↳ Labo : le mode interactif de nslookup n’est pas simulé → nslookup NOM [SERVEUR]', code: 1 };
    let qn = name; if (ip2n(name) !== null) { qn = name.split('.').reverse().join('.') + '.in-addr.arpa'; type = 'PTR'; }
    const servers = server ? [server] : this.nameservers();
    let r = null, used = null;
    for (const s of servers) { r = this.dnsQuery(s, qn, type); if (!r.err) { used = s; break; } r = null; }
    if (!r) return { out: ';; connection timed out; no servers could be reached\n', code: 1 };
    let out = 'Server:\t\t' + used + '\nAddress:\t' + used + '#53\n\n';
    if (r.status !== 'NOERROR' || !r.answer.length) return { out: out + (r.status === 'NOERROR' ? '*** Can\'t find ' + name + ': No answer' : '** server can\'t find ' + name + ': ' + r.status), code: 1 };
    if (!r.aa) out += 'Non-authoritative answer:\n';
    for (const x of r.answer) {
      if (x.type === 'CNAME') out += x.name.replace(/\.$/, '') + '\tcanonical name = ' + x.data + '\n';
      else if (x.type === 'A') out += 'Name:\t' + x.name.replace(/\.$/, '') + '\nAddress: ' + x.data + '\n';
      else if (x.type === 'PTR') out += x.name.replace(/\.$/, '') + '\tname = ' + x.data + '\n';
      else if (x.type === 'MX') out += x.name.replace(/\.$/, '') + '\tmail exchanger = ' + x.prio + ' ' + x.data + '\n';
      else out += x.name.replace(/\.$/, '') + '\t' + x.type.toLowerCase() + ' = ' + x.data + '\n';
    }
    return { out };
  };
  P.c_host = function (a) {
    const args = a.filter((x) => x[0] !== '-'); const t = a.indexOf('-t'); let type = t >= 0 ? a[t + 1].toUpperCase() : null;
    const [name, server] = args.filter((x, i) => !(t >= 0 && a.indexOf(x) === t + 1));
    if (!name) return { err: 'Usage: host [-t type] {name} [server]', code: 1 };
    const servers = server ? [server] : this.nameservers();
    let qn = name; if (ip2n(name) !== null) { qn = name.split('.').reverse().join('.') + '.in-addr.arpa'; type = 'PTR'; }
    const out = []; let any = false;
    for (const ty of type ? [type] : ['A', 'MX']) {
      let r = null; for (const s of servers) { r = this.dnsQuery(s, qn, ty); if (!r.err) break; r = null; }
      if (!r) return { out: ';; connection timed out; no servers could be reached', code: 1 };
      if (r.status === 'NXDOMAIN') return { out: 'Host ' + name + ' not found: 3(NXDOMAIN)', code: 1 };
      if (r.status !== 'NOERROR') return { out: 'Host ' + name + ' not found: ' + (r.status === 'SERVFAIL' ? 2 : 5) + '(' + r.status + ')', code: 1 };
      for (const x of r.answer) {
        any = true;
        if (x.type === 'CNAME') { if (out.indexOf(x.name.replace(/\.$/, '') + ' is an alias for ' + x.data) < 0) out.push(x.name.replace(/\.$/, '') + ' is an alias for ' + x.data); }
        else if (x.type === 'A') out.push(x.name.replace(/\.$/, '') + ' has address ' + x.data);
        else if (x.type === 'MX') out.push(x.name.replace(/\.$/, '') + ' mail is handled by ' + x.prio + ' ' + x.data);
        else if (x.type === 'PTR') out.push(qn + ' domain name pointer ' + x.data);
        else out.push(x.name.replace(/\.$/, '') + ' ' + x.type + ' ' + x.data);
      }
    }
    if (!any && type) out.push(name + ' has no ' + type + ' record');
    return { out: out.join('\n') };
  };
  // ping : résolution par le nouveau résolveur
  const ping0 = P.c_ping;
  P.c_ping = function (a) {
    const host = a.filter((x, i) => x[0] !== '-' && a[i - 1] !== '-c' && a[i - 1] !== '-W' && a[i - 1] !== '-i').pop();
    if (host && ip2n(host) === null) { const r = this.resolveHost(host); if (!r.ip) return { err: 'ping: ' + host + ': ' + (r.err || 'Nom ou service inconnu'), code: 2 }; if (r.ip !== host && this.net.reachable.indexOf(r.ip) < 0 && !this.isMe(r.ip) && /^192\.168\.1\.(1|10|50)$/.test(r.ip) === false) this.net.reachable = this.net.reachable.concat(this.sameLan(r.ip) ? [] : []); }
    return ping0.call(this, a);
  };

  /* ------------------------------------------------------------------
     « poste » : un PC du réseau local (pc-admin) qui teste le serveur
     ------------------------------------------------------------------ */
  P.posteCtx = function (a) {
    const o = { ip: '192.168.1.10', mac: '52:54:00:aa:01:10', name: 'pc-admin', dns: this.myIp() };
    const rest = [];
    for (let i = 0; i < a.length; i++) {
      if (a[i] === '--ip') { o.ip = a[++i]; o.name = this.sameLan(o.ip) ? 'pc-lan' : 'internet'; continue; }
      if (a[i] === '--mac') { o.mac = (a[++i] || '').toLowerCase(); continue; }
      if (a[i] === '--dns') { o.dns = a[++i]; continue; }
      rest.push(a[i]);
    }
    o.lan = this.sameLan(o.ip);
    return { o, rest };
  };
  P.posteResolve = function (o, h) {
    if (ip2n(h) !== null) return { ip: h };
    const ph = (this.sys.posteHosts || {})[h.toLowerCase()]; if (ph) return { ip: ph };
    if (!o.lan) { const e = this.extLookup(h.toLowerCase().replace(/\.?$/, '.'), 'A'); if (e && e.length) return { ip: e[0].data }; }
    const r = this.dnsQuery(o.dns, h, 'A', o.ip);
    if (r.err) return { ip: null, err: 'le serveur DNS ' + o.dns + ' ne répond pas' + (r.err === 'refused' ? ' (port 53 fermé : named arrêté ?)' : ' (bloqué par le pare-feu ?)') };
    const A = r.answer.filter((x) => x.type === 'A');
    if (!A.length) return { ip: null, err: 'le DNS ' + o.dns + ' répond ' + r.status + ' pour « ' + h + ' »' };
    return { ip: A[A.length - 1].data };
  };
  P.c_poste = function (a) {
    const { o, rest } = this.posteCtx(a);
    const [sub, ...args] = rest;
    const head = '[' + o.name + ' ' + o.ip + ']';
    switch (sub) {
      case 'dhcp': {
        if (!o.lan) return { err: head + ' DHCP : un client DHCP doit être sur le même réseau local (diffusion)', code: 1 };
        const mac = (args[0] || o.mac).toLowerCase();
        if (!/^([0-9a-f]{2}:){5}[0-9a-f]{2}$/.test(mac)) return { err: 'poste dhcp : adresse MAC invalide (format aa:bb:cc:dd:ee:ff)', code: 1 };
        const r = this.dhcpLease(mac, args[1] || 'pc-lan');
        if (!r.ok) return { out: head + ' DHCPDISCOVER envoyé en diffusion (client ' + mac + ')…\n✗ Pas de réponse : ' + r.why, code: 1 };
        return { out: head + ' client ' + mac + '\n  → DHCPDISCOVER (diffusion)\n  ← DHCPOFFER  ' + r.ip + ' par ' + this.myIp() + '\n  → DHCPREQUEST ' + r.ip + '\n  ← DHCPACK\n✓ Bail obtenu' + (r.fixed ? ' (réservation)' : '') + ' :\n  adresse    ' + r.ip + '/' + r.len + ' (' + r.mask + ')\n  passerelle ' + (r.routers || '(aucune : option routers absente)') + '\n  DNS        ' + (r.dns.join(', ') || '(aucun : option domain-name-servers absente)') + (r.dnsErr ? '  ⚠ « ' + r.dnsErr + ' » ne se résout pas' : '') + '\n  domaine    ' + (r.domain || '(aucun)') + '\n  durée      ' + r.lease + ' s' };
      }
      case 'nslookup': case 'dig': case 'host': {
        const name = args.filter((x) => x[0] !== '-' && x[0] !== '+')[0]; const server = args.filter((x) => x[0] !== '-' && x[0] !== '+')[1] || o.dns;
        if (!name) return { err: 'poste ' + sub + ' NOM [SERVEUR]', code: 1 };
        const rev = ip2n(name) !== null; const qn = rev ? name.split('.').reverse().join('.') + '.in-addr.arpa' : name;
        const ty = rev ? 'PTR' : (args.find((x) => /^(MX|NS|CNAME|TXT|SOA|AAAA)$/i.test(x)) || 'A').toUpperCase();
        const r = this.dnsQuery(server, qn, ty, o.ip);
        if (r.err) return { out: head + ' ' + sub + ' ' + name + '\n;; connection timed out; no servers could be reached' + (r.fw ? '\n↳ Labo : la requête vers ' + server + ':53/udp est bloquée (' + r.fw.why + ')' : r.err === 'refused' ? '\n↳ Labo : rien n’écoute sur ' + server + ':53 (named démarré ?)' : ''), code: 1 };
        let out = head + ' ' + sub + ' ' + name + ' → serveur ' + server + '\nStatut : ' + r.status + (r.aa ? ' (réponse faisant autorité)' : '') + '\n';
        out += r.answer.length ? r.answer.map((x) => '  ' + x.name.replace(/\.$/, '') + '  ' + x.type + '  ' + (x.type === 'MX' ? x.prio + ' ' : '') + x.data).join('\n') : '  (aucune réponse)';
        return { out, code: r.status === 'NOERROR' && r.answer.length ? 0 : 1 };
      }
      case 'ping': {
        const h = args.filter((x) => x[0] !== '-')[0]; if (!h) return { err: 'poste ping HÔTE', code: 1 };
        const r = this.posteResolve(o, h); if (!r.ip) return { out: head + ' ping ' + h + ' : ' + r.err, code: 1 };
        if (!this.isMe(r.ip) && r.ip !== this.myIp()) return { out: head + ' ping ' + r.ip + ' : ↳ Labo : seul le serveur ' + this.myIp() + ' est simulé côté réponse.', code: 1 };
        const fw = this.allowIn({ proto: 'icmp', src: o.ip, icmp: 'echo-request' });
        return fw.accept ? { out: head + ' PING ' + h + ' (' + r.ip + ') : 4 paquets transmis, 4 reçus, 0 % de perte' } : { out: head + ' PING ' + h + ' (' + r.ip + ') : 4 paquets transmis, 0 reçu, 100 % de perte\n↳ Labo : bloqué par le pare-feu du serveur (' + fw.why + ')', code: 1 };
      }
      case 'curl': case 'wget': if (this.posteCurl) return this.posteCurl(o, args); break;
      case 'ssh': if (this.posteSsh) return this.posteSsh(o, args); break;
      case 'tcp': case 'nc': {
        const port = +args.filter((x) => /^\d+$/.test(x))[0]; if (!port) return { err: 'poste tcp PORT', code: 1 };
        const open = Object.keys(this.svc).some((u) => this.unitPorts(u).some((p) => p.proto === 'tcp' && +p.port === port && p.addr !== '127.0.0.1'));
        const fw = this.allowIn({ proto: 'tcp', src: o.ip, dport: port });
        if (!fw.accept) return { out: head + ' connexion à ' + this.myIp() + ':' + port + '/tcp : ' + (fw.verdict === 'reject' ? 'refusée' : 'délai dépassé (aucune réponse)') + '\n↳ Labo : ' + fw.why, code: 1 };
        return open ? { out: head + ' connexion à ' + this.myIp() + ':' + port + '/tcp : ouverte ✓' } : { out: head + ' connexion à ' + this.myIp() + ':' + port + '/tcp : refusée (aucun service n’écoute sur ce port)', code: 1 };
      }
    }
    return { out: 'poste — outil du labo : un PC du réseau local (pc-admin, 192.168.1.10) pour tester ton serveur ' + this.myIp() + '.\n  poste dhcp [MAC]              demande un bail DHCP\n  poste nslookup NOM [SERVEUR]  interroge le DNS (par défaut : ' + this.myIp() + ')\n  poste dig NOM [MX|NS|…]\n  poste curl [-k] [-I] URL      ouvre une page web (http ou https)\n  poste ssh [-p PORT] USER@IP   se connecte en SSH (clé du PC si installée, sinon mot de passe)\n  poste ping HÔTE · poste tcp PORT\nOption : --ip 203.0.113.9 pour tester depuis Internet (pare-feu), --mac pour un autre client DHCP.' };
  };

  TC.HELP.push('DHCP     : /etc/dhcp/dhcpd.conf · /etc/default/isc-dhcp-server · dhcpd -t -cf FICHIER · dhcp-lease-list',
    'DNS      : /etc/bind/named.conf.local · named-checkconf [-z] · named-checkzone ZONE FICHIER · rndc reload · dig [@srv] NOM [MX] · dig -x IP · nslookup · host',
    'Tests    : poste dhcp · poste nslookup NOM · poste curl URL · poste ssh -p PORT user@' + '192.168.1.20 · poste tcp PORT   (outil du labo : un PC du LAN)');
  TC.INIT.push((t, sys) => {
    sys.leases = {};
    if (t.read('/etc/resolv.conf') === 'nameserver 192.168.1.1\n') t.put('/etc/resolv.conf', '# Généré pour le labo : serveur DNS utilisé par CE serveur\ndomain ciel.lan\nsearch ciel.lan\nnameserver 192.168.1.1\n');
    if (!t.node('/etc/nsswitch.conf')) t.put('/etc/nsswitch.conf', 'passwd:         files\ngroup:          files\nshadow:         files\nhosts:          files dns\nnetworks:       files\n');
    if (!t.node('/etc/network/interfaces')) t.put('/etc/network/interfaces', '# Interfaces réseau (Debian)\nsource /etc/network/interfaces.d/*\n\nauto lo\niface lo inet loopback\n\n# carte du réseau local\nauto eth0\niface eth0 inet static\n    address 192.168.1.20/24\n    gateway 192.168.1.1\n');
  });
  return TC;
});
