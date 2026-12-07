/* =====================================================================
   Serveur Linux simulé — 6/7 : SSH.
   sshd_config réellement lu (première valeur gagnante, Include, Match),
   sshd -t / -T, port, PermitRootLogin, PasswordAuthentication,
   AllowUsers ; authentification par clé (authorized_keys, StrictModes :
   droits de ~/.ssh), par mot de passe ; client ssh (empreinte d'hôte,
   session ouverte), ssh-keygen, ssh-copy-id ; « poste ssh » depuis le LAN.
   ===================================================================== */
(function (root, f) {
  if (typeof module === 'object' && module.exports) module.exports = f(require('../term.js'));
  else f(root.TermCore);
})(typeof window !== 'undefined' ? window : globalThis, function (TC) {
  'use strict';
  const P = TC.TermSim.prototype; const B = TC.BUILTIN; const opts = TC.opts;
  const UNITS = TC.UNITS;
  const { ip2n } = TC.ip;
  const KW = { port: 'Port', listenaddress: 'ListenAddress', addressfamily: 'AddressFamily', permitrootlogin: 'PermitRootLogin', passwordauthentication: 'PasswordAuthentication', pubkeyauthentication: 'PubkeyAuthentication', permitemptypasswords: 'PermitEmptyPasswords', kbdinteractiveauthentication: 'KbdInteractiveAuthentication', challengeresponseauthentication: 'ChallengeResponseAuthentication', usepam: 'UsePAM', x11forwarding: 'X11Forwarding', printmotd: 'PrintMotd', acceptenv: 'AcceptEnv', subsystem: 'Subsystem', include: 'Include', maxauthtries: 'MaxAuthTries', maxsessions: 'MaxSessions', logingracetime: 'LoginGraceTime', strictmodes: 'StrictModes', authorizedkeysfile: 'AuthorizedKeysFile', allowusers: 'AllowUsers', allowgroups: 'AllowGroups', denyusers: 'DenyUsers', denygroups: 'DenyGroups', banner: 'Banner', clientaliveinterval: 'ClientAliveInterval', clientalivecountmax: 'ClientAliveCountMax', hostkey: 'HostKey', syslogfacility: 'SyslogFacility', loglevel: 'LogLevel', match: 'Match', allowtcpforwarding: 'AllowTcpForwarding', permittunnel: 'PermitTunnel', usedns: 'UseDNS', protocol: 'Protocol', tcpkeepalive: 'TCPKeepAlive', compression: 'Compression', authenticationmethods: 'AuthenticationMethods', hostbasedauthentication: 'HostbasedAuthentication', ignorerhosts: 'IgnoreRhosts', permituserenvironment: 'PermitUserEnvironment', gatewayports: 'GatewayPorts', x11displayoffset: 'X11DisplayOffset', printlastlog: 'PrintLastLog' };
  const MULTI = { port: 1, listenaddress: 1, hostkey: 1, acceptenv: 1, allowusers: 1, allowgroups: 1, denyusers: 1, denygroups: 1 };
  const YESNO = { passwordauthentication: 1, pubkeyauthentication: 1, permitemptypasswords: 1, kbdinteractiveauthentication: 1, usepam: 1, x11forwarding: 1, printmotd: 1, strictmodes: 1, challengeresponseauthentication: 1, usedns: 1, tcpkeepalive: 1 };
  // configuration effective de sshd ; err : [messages]
  P.sshdConf = function (file) {
    const vals = {}; const matches = []; const errs = []; let cur = null;
    const read = (f, depth) => {
      const text = this.read(f); if (text == null) { if (depth === 0) errs.push(f + ': No such file or directory'); return; }
      text.split('\n').forEach((raw, i) => {
        const l = raw.trim(); if (!l || l[0] === '#') return;
        const m = l.match(/^(\S+)\s*(?:=\s*|\s+)([\s\S]*)$/) || [null, l, ''];
        const k = m[1].toLowerCase(); const v = m[2].trim();
        if (!KW[k]) { errs.push(f + ': line ' + (i + 1) + ': Bad configuration option: ' + m[1]); return; }
        if (k === 'include') { const pat = v.startsWith('/') ? v : '/etc/ssh/' + v; for (const g of /[*?]/.test(pat) ? this.glob(pat) : [pat]) read(g, depth + 1); return; }
        if (k === 'match') { cur = { cond: v, vals: {} }; matches.push(cur); return; }
        if (!v) { errs.push(f + ' line ' + (i + 1) + ': missing argument.'); return; }
        if (k === 'port' && !/^\d+$/.test(v)) { errs.push(f + ' line ' + (i + 1) + ': Badly formatted port number.'); return; }
        if (k === 'port' && (+v < 1 || +v > 65535)) { errs.push(f + ' line ' + (i + 1) + ': Badly formatted port number.'); return; }
        if (YESNO[k] && !/^(yes|no)$/i.test(v)) { errs.push(f + ' line ' + (i + 1) + ': unsupported option "' + v + '".'); return; }
        if (k === 'permitrootlogin' && !/^(yes|no|prohibit-password|without-password|forced-commands-only)$/i.test(v)) { errs.push(f + ' line ' + (i + 1) + ': unsupported option "' + v + '".'); return; }
        if (k === 'maxauthtries' && !/^\d+$/.test(v)) { errs.push(f + ' line ' + (i + 1) + ': invalid number.'); return; }
        const target = cur ? cur.vals : vals;
        if (MULTI[k]) { if (!target[k] || target[k + '_from'] === f + depth) { target[k] = (target[k] || []).concat(v.split(/\s+/)); target[k + '_from'] = f + depth; } else if (k === 'port' || k === 'listenaddress' || k === 'hostkey') target[k] = target[k].concat(v.split(/\s+/)); else target[k] = target[k].concat(v.split(/\s+/)); }
        else if (target[k] == null) target[k] = v;
      });
    };
    read(file || '/etc/ssh/sshd_config', 0);
    const yes = (k, d) => vals[k] == null ? d : /^yes$/i.test(vals[k]);
    const c = { ports: (vals.port || ['22']).map(Number), rootLogin: (vals.permitrootlogin || 'prohibit-password').toLowerCase().replace('without-password', 'prohibit-password'), password: yes('passwordauthentication', true), pubkey: yes('pubkeyauthentication', true), empty: yes('permitemptypasswords', false), strict: yes('strictmodes', true), maxTries: +(vals.maxauthtries || 6), akf: (vals.authorizedkeysfile || '.ssh/authorized_keys .ssh/authorized_keys2').split(/\s+/), allowUsers: vals.allowusers || null, allowGroups: vals.allowgroups || null, denyUsers: vals.denyusers || null, banner: vals.banner || null, matches, raw: vals };
    c.errs = errs;
    return c;
  };
  P.sshPort = function () { const c = this.unitCfg('ssh'); return c && c.ports ? c.ports[0] : 22; };
  // réglages applicables à un utilisateur précis (blocs Match User/Group/Address)
  function eff(t, c, user, addr) {
    const r = Object.assign({}, c);
    for (const m of c.matches) {
      const toks = m.cond.split(/\s+/); let ok = true;
      for (let i = 0; i < toks.length; i += 2) { const k = toks[i].toLowerCase(), v = (toks[i + 1] || '').split(','); if (k === 'user') ok = ok && v.some((x) => TC.globRe(x).test(user)); else if (k === 'group') ok = ok && v.some((g) => t.userGroups(user).indexOf(g) >= 0); else if (k === 'address') ok = ok && v.some((x) => x.includes('/') ? TC.cidrIn(x, addr) : TC.globRe(x).test(addr)); else if (k === 'all') ok = true; }
      if (!ok) continue;
      const v = m.vals; const y = (k) => v[k] != null ? /^yes$/i.test(v[k]) : undefined;
      if (v.permitrootlogin) r.rootLogin = v.permitrootlogin.toLowerCase(); if (y('passwordauthentication') !== undefined) r.password = y('passwordauthentication'); if (y('pubkeyauthentication') !== undefined) r.pubkey = y('pubkeyauthentication');
    }
    return r;
  }
  UNITS.ssh = {
    pkg: 'openssh-server', desc: 'OpenBSD Secure Shell server', docs: 'man:sshd(8) man:sshd_config(5)', proc: 'sshd', exec: 'sshd: /usr/sbin/sshd -D [listener] 0 of 10-100 startups', ident: 'sshd', order: 20,
    check(t) { const c = t.sshdConf(); if (c.errs.length) return { errors: c.errs.concat(['/etc/ssh/sshd_config: terminating, ' + c.errs.length + ' bad configuration options']) }; return { errors: [] }; },
    load: (t) => t.sshdConf(),
    ports: (t, cfg) => (cfg.ports || [22]).map((p) => ({ proto: 'tcp', port: p, addr: '0.0.0.0' })),
    startLogs: (t, cfg) => (cfg.ports || [22]).flatMap((p) => ['Server listening on 0.0.0.0 port ' + p + '.', 'Server listening on :: port ' + p + '.']),
    reloadLogs: (t, cfg) => ['Received SIGHUP; restarting.'].concat((cfg.ports || [22]).flatMap((p) => ['Server listening on 0.0.0.0 port ' + p + '.'])),
  };
  P.c_sshd = function (a) {
    if (this.user !== 'root') return { err: 'sshd re-exec requires execution with an absolute path\n↳ Labo : sudo sshd -t (tester la configuration) · sudo sshd -T (configuration effective)', code: 1 };
    const fIdx = a.indexOf('-f'); const c = this.sshdConf(fIdx >= 0 ? a[fIdx + 1] : null);
    if (a.indexOf('-t') >= 0) return c.errs.length ? { err: c.errs.join('\n') + '\n' + (fIdx >= 0 ? a[fIdx + 1] : '/etc/ssh/sshd_config') + ': terminating, ' + c.errs.length + ' bad configuration options', code: 255 } : { out: '' };
    if (a.indexOf('-T') >= 0) { if (c.errs.length) return { err: c.errs.join('\n'), code: 255 }; return { out: c.ports.map((p) => 'port ' + p).join('\n') + '\naddressfamily any\nlistenaddress [::]:' + c.ports[0] + '\nlistenaddress 0.0.0.0:' + c.ports[0] + '\npermitrootlogin ' + c.rootLogin + '\npubkeyauthentication ' + (c.pubkey ? 'yes' : 'no') + '\npasswordauthentication ' + (c.password ? 'yes' : 'no') + '\npermitemptypasswords ' + (c.empty ? 'yes' : 'no') + '\nstrictmodes ' + (c.strict ? 'yes' : 'no') + '\nmaxauthtries ' + c.maxTries + '\nauthorizedkeysfile ' + c.akf.join(' ') + (c.allowUsers ? '\nallowusers ' + c.allowUsers.join(' ') : '') + (c.allowGroups ? '\nallowgroups ' + c.allowGroups.join(' ') : '') + '\nusepam yes\nx11forwarding yes\nsubsystem sftp /usr/lib/openssh/sftp-server' }; }
    return { err: '↳ Labo : sshd se pilote avec systemctl (sudo systemctl restart ssh) · test : sudo sshd -t', code: 1 };
  };

  /* ---------------- clés ---------------- */
  const KT = { ed25519: 'ssh-ed25519', rsa: 'ssh-rsa', ecdsa: 'ecdsa-sha2-nistp256' };
  const fp = (s) => 'SHA256:' + (TC.h32(s).toString(36) + TC.h32(s + '1').toString(36) + TC.h32(s + '2').toString(36) + TC.h32(s + '3').toString(36)).slice(0, 43).padEnd(43, 'Q');
  function keyBlob(type, seed) { let s = ''; for (let i = 0; s.length < (type === 'rsa' ? 340 : 68); i++) s += TC.h32(seed + ':' + i).toString(36); const head = type === 'ed25519' ? 'AAAAC3NzaC1lZDI1NTE5AAAAI' : type === 'rsa' ? 'AAAAB3NzaC1yc2EAAAADAQABAAABgQ' : 'AAAAE2VjZHNhLXNoYTItbmlzdHAyNTYAAAAI'; return head + s.slice(0, type === 'rsa' ? 340 : 43).replace(/[^A-Za-z0-9]/g, 'x'); }
  P.makeKeyPair = function (type, comment, seed) {
    const blob = keyBlob(type, seed);
    const pub = KT[type] + ' ' + blob + ' ' + comment;
    const priv = '-----BEGIN OPENSSH PRIVATE KEY-----\n' + ('b3BlbnNzaC1rZXktdjEAAAAA' + blob + blob.split('').reverse().join('')).match(/.{1,70}/g).join('\n') + '\n-----END OPENSSH PRIVATE KEY-----\n';
    return { pub, priv, blob };
  };
  const blobOf = (line) => { const m = String(line).trim().match(/^(?:\S+=\S+\s+)?(ssh-ed25519|ssh-rsa|ecdsa-sha2-\S+)\s+(\S+)/); return m ? m[2] : null; };
  const privBlob = (text) => { const m = String(text).match(/-----BEGIN OPENSSH PRIVATE KEY-----\n([\s\S]*?)\n-----END/); if (!m) return null; const s = m[1].replace(/\s+/g, '').slice(24); return s.slice(0, s.length / 2); };
  TC.ssh = { blobOf, privBlob };
  B['ssh-keygen'] = function (a, ctx) {
    const { o, rest } = opts(a, ['t', 'b', 'f', 'N', 'C', 'R', 'F', 'l']);
    const home = (this.users[this.user] || {}).home || '/root';
    if (o.R) { const kh = home + '/.ssh/known_hosts'; const n = this.node(kh); if (!n) { ctx.err('Cannot stat ' + kh + ': No such file or directory\n'); return 255; } const before = n.c.split('\n').filter(Boolean); n.c = before.filter((l) => !l.startsWith(o.R + ' ') && !l.startsWith('[' + o.R.replace(/:/, ']:') )).join('\n') + '\n'; ctx.out('# Host ' + o.R + ' found: line 1\n' + kh + ' updated.\nOriginal contents retained as ' + kh + '.old\n'); return 0; }
    if (o.l) { const f = o.f || rest[0]; const n = this.node(f); if (!n) { ctx.err(f + ': No such file or directory\n'); return 255; } const b = blobOf(n.c) || privBlob(n.c); if (!b) { ctx.err(f + ' is not a public key file.\n'); return 255; } ctx.out((n.c.includes('ed25519') ? '256 ' : '3072 ') + fp(b) + ' ' + (n.c.trim().split(/\s+/)[2] || '') + ' (' + (n.c.includes('ed25519') ? 'ED25519' : 'RSA') + ')\n'); return 0; }
    const type = (o.t || 'rsa').toLowerCase(); if (!KT[type]) { ctx.err('unknown key type ' + o.t + '\n'); return 1; }
    const def = home + '/.ssh/id_' + type;
    const d = { type, bits: o.b || (type === 'rsa' ? 3072 : 256), comment: o.C != null ? o.C : this.user + '@srv-ciel', file: o.f || null, pass: o.N != null ? o.N : null };
    ctx.out('Generating public/private ' + type + ' key pair.\n');
    if (!d.file) { if (!ctx.interactive) d.file = def; else { this.ask('Enter file in which to save the key (' + def + '): ', 'kg', Object.assign(d, { step: 'file', def })); return 0; } }
    const r = this.keygenNext(d, 'exists'); if (r) ctx.out(r + '\n'); return 0;
  };
  P.ask_kg = function (ans, d) {
    if (d.step === 'file') { d.file = ans.trim() || d.def; if (d.file[0] === '~') d.file = ((this.users[this.user] || {}).home || '') + d.file.slice(1); return this.keygenNext(d, 'exists'); }
    if (d.step === 'overwrite') { if (!/^y/i.test(ans.trim())) return ''; return this.keygenNext(d, 'pass'); }
    if (d.step === 'pass1') { d.pass = ans; this.ask('Enter same passphrase again: ', 'kg', Object.assign(d, { step: 'pass2' }), true); return ''; }
    if (d.step === 'pass2') { if (ans !== d.pass) { this.ask('Enter passphrase (empty for no passphrase): ', 'kg', Object.assign(d, { step: 'pass1' }), true); return 'Passphrases do not match.  Try again.'; } return this.keygenNext(d, 'write'); }
    return '';
  };
  P.keygenNext = function (d, from) {
    if (from === 'exists') { const n = this.node(d.file); if (n) { this.ask(d.file + ' already exists.\nOverwrite (y/n)? ', 'kg', Object.assign(d, { step: 'overwrite' })); return ''; } from = 'pass'; }
    if (from === 'pass') { if (d.pass == null) { const dir = d.file.slice(0, d.file.lastIndexOf('/')); if (!this.node(dir)) { const e = this.c_mkdir([dir]); if (e.err) return 'Saving key "' + d.file + '" failed: No such file or directory'; this.node(dir).mode = 0o700; return 'Created directory \'' + dir + '\'.\n' + (this.ask('Enter passphrase (empty for no passphrase): ', 'kg', Object.assign(d, { step: 'pass1' }), true), ''); } this.ask('Enter passphrase (empty for no passphrase): ', 'kg', Object.assign(d, { step: 'pass1' }), true); return ''; } from = 'write'; }
    const dir = d.file.slice(0, d.file.lastIndexOf('/')) || '/'; let created = '';
    if (!this.node(dir)) { const e = this.c_mkdir(['-p', dir]); if (e.err) return 'Saving key "' + d.file + '" failed: No such file or directory'; this.node(dir).mode = 0o700; created = 'Created directory \'' + dir + '\'.\n'; }
    const kp = this.makeKeyPair(d.type, d.comment, d.file + this.now() + this.user);
    const um = this.sys.umask[this.user]; this.sys.umask[this.user] = 0o077;
    const e1 = this.writeFile(d.file, kp.priv.replace('-----BEGIN', d.pass ? '-----BEGIN' : '-----BEGIN'), false);
    this.sys.umask[this.user] = 0o022; const e2 = e1 ? null : this.writeFile(d.file + '.pub', kp.pub + '\n', false); this.sys.umask[this.user] = um;
    if (e1 || e2) return 'Saving key "' + d.file + '" failed: Permission denied';
    const pn = this.node(d.file); pn.mode = 0o600; if (d.pass) pn.enc = true; this.node(d.file + '.pub').mode = 0o644;
    const art = ['+--[' + (d.type === 'ed25519' ? 'ED25519 256' : 'RSA ' + d.bits) + ']--+', '|      .o+=*o.    |', '|     . oo*=+     |', '|      ..=*B .    |', '|       .+%.=     |', '|       .S.* .    |', '|      . +.o      |', '|       o..       |', '|      E..        |', '|                 |', '+----[SHA256]-----+'];
    return created + 'Your identification has been saved in ' + d.file + '\nYour public key has been saved in ' + d.file + '.pub\nThe key fingerprint is:\n' + fp(kp.blob) + ' ' + d.comment + '\nThe key\'s randomart image is:\n' + art.join('\n');
  };
  // droits exigés par StrictModes ; renvoie le message de refus ou null
  P.strictModes = function (user, file) {
    const home = (this.users[user] || {}).home; const chk = (p, kind) => { const n = this.node(p); if (!n) return null; if (n.owner !== user && n.owner !== 'root') return 'Authentication refused: bad ownership or modes for ' + kind + ' ' + p; if (n.mode & 0o022) return 'Authentication refused: bad ownership or modes for ' + kind + ' ' + p; return null; };
    return chk(home, 'directory') || chk(file.slice(0, file.lastIndexOf('/')), 'directory') || chk(file, 'file');
  };
  P.authorizedBlobs = function (user, c) {
    const home = (this.users[user] || {}).home; const out = []; const logs = [];
    for (const f0 of c.akf) {
      const f = f0.startsWith('/') ? f0.replace('%u', user).replace('%h', home) : home + '/' + f0;
      const n = this.node(f); if (!n) continue;
      if (c.strict) { const bad = this.strictModes(user, f); if (bad) { logs.push(bad); continue; } }
      const prev = this.user; this.user = user; const can = this.can(n, 4); this.user = prev; if (!can) { logs.push('Could not open user \'' + user + '\' authorized keys \'' + f + '\': Permission denied'); continue; }
      for (const l of n.c.split('\n')) { const b = blobOf(l); if (b) out.push(b); }
    }
    return { blobs: out, logs };
  };
  // tentative de connexion : o = { user, src, port, keys: [blob], password?, fromName }
  P.sshAttempt = function (o) {
    const sport = 40000 + (TC.h32(o.src + o.user + this.now()) % 20000);
    const svc = this.svc.ssh; const c = svc && svc.active ? this.unitCfg('ssh') : null;
    const conn = 'ssh: connect to host ' + o.host + ' port ' + o.port + ': ';
    if (!c || c.ports.indexOf(+o.port) < 0) return { ok: false, net: true, msg: conn + 'Connection refused', why: !c ? 'le service ssh est arrêté' : 'sshd n’écoute pas sur le port ' + o.port + ' (port(s) : ' + c.ports.join(', ') + ')' };
    const fw = this.allowIn({ proto: 'tcp', src: o.src, dport: +o.port });
    if (!fw.accept) return { ok: false, net: true, msg: fw.verdict === 'reject' ? conn + 'Connection refused' : conn + 'Connection timed out', why: 'pare-feu : ' + fw.why };
    const L = (m, prio) => this.log('sshd', m, { file: 'auth.log', unit: 'ssh', prio: prio == null ? 6 : prio, pid: 2000 + (sport % 900) });
    const u = this.users[o.user];
    if (!u) { L('Invalid user ' + o.user + ' from ' + o.src + ' port ' + sport, 5); if (o.password != null) L('Failed password for invalid user ' + o.user + ' from ' + o.src + ' port ' + sport + ' ssh2', 5); return { ok: false, msg: o.user + '@' + o.host + ': Permission denied (publickey' + (c.password ? ',password' : '') + ').', why: 'l’utilisateur ' + o.user + ' n’existe pas sur le serveur' }; }
    const e = eff(this, c, o.user, o.src);
    const allowedBy = () => {
      if (c.denyUsers && c.denyUsers.some((x) => TC.globRe(x).test(o.user))) return 'User ' + o.user + ' from ' + o.src + ' not allowed because listed in DenyUsers';
      if (c.allowUsers && !c.allowUsers.some((x) => TC.globRe(x.split('@')[0]).test(o.user))) return 'User ' + o.user + ' from ' + o.src + ' not allowed because not listed in AllowUsers';
      if (c.allowGroups && !this.userGroups(o.user).some((g) => c.allowGroups.indexOf(g) >= 0)) return 'User ' + o.user + ' from ' + o.src + ' not allowed because none of user\'s groups are listed in AllowGroups';
      return null;
    };
    const deny = allowedBy();
    const methods = [e.pubkey ? 'publickey' : null, e.password && !(o.user === 'root' && e.rootLogin !== 'yes') ? 'password' : null].filter(Boolean);
    const denied = (why) => ({ ok: false, msg: o.user + '@' + o.host + ': Permission denied (' + (methods.join(',') || 'publickey') + ').', why });
    if (deny) { L(deny, 5); return denied('refusé par sshd_config : ' + deny.replace(/^User \S+ from \S+ /, '')); }
    const rootBlocked = o.user === 'root' && e.rootLogin === 'no';
    // clé publique
    if (e.pubkey && o.keys && o.keys.length) {
      const ak = this.authorizedBlobs(o.user, e);
      for (const l of ak.logs) L(l, 5);
      const hit = o.keys.find((k) => ak.blobs.indexOf(k) >= 0);
      if (hit && !rootBlocked) { L('Accepted publickey for ' + o.user + ' from ' + o.src + ' port ' + sport + ' ssh2: ED25519 ' + fp(hit)); L('pam_unix(sshd:session): session opened for user ' + o.user + '(uid=' + u.uid + ') by (uid=0)'); return { ok: true, method: 'clé publique' }; }
      if (hit && rootBlocked) L('ROOT LOGIN REFUSED FROM ' + o.src + ' port ' + sport, 5);
      if (!hit && ak.logs.length) o.strictWhy = ak.logs[0];
    }
    // mot de passe
    if (e.password && !(o.user === 'root' && e.rootLogin !== 'yes')) {
      if (o.password == null) return { ok: false, needPassword: true };
      const s = this.sys.shadow[o.user];
      if ((u.shell || '').includes('nologin') && this.checkPassword(o.user, o.password)) { L('Accepted password for ' + o.user + ' from ' + o.src + ' port ' + sport + ' ssh2'); return { ok: true, method: 'mot de passe', nologin: true }; }
      if (this.checkPassword(o.user, o.password)) { L('Accepted password for ' + o.user + ' from ' + o.src + ' port ' + sport + ' ssh2'); L('pam_unix(sshd:session): session opened for user ' + o.user + '(uid=' + u.uid + ') by (uid=0)'); return { ok: true, method: 'mot de passe' }; }
      L('Failed password for ' + o.user + ' from ' + o.src + ' port ' + sport + ' ssh2', 5);
      return { ok: false, badPassword: true, msg: 'Permission denied, please try again.', why: s && s.locked ? 'compte verrouillé' : 'mot de passe incorrect' };
    }
    if (o.user === 'root' && e.rootLogin !== 'yes') L('ROOT LOGIN REFUSED FROM ' + o.src + ' port ' + sport, 5);
    return denied(rootBlocked ? 'PermitRootLogin ' + e.rootLogin + ' : connexion de root refusée' : o.user === 'root' && e.rootLogin === 'prohibit-password' ? 'PermitRootLogin prohibit-password : root ne peut se connecter qu’avec une clé' : o.strictWhy ? 'clé refusée : ' + o.strictWhy.replace('Authentication refused: ', '') + ' (StrictModes : ~/.ssh doit être en 700 et authorized_keys en 600, propriétaire = l’utilisateur)' : !e.password ? 'PasswordAuthentication no et aucune clé reconnue pour ' + o.user + ' (authorized_keys)' : 'aucune méthode d’authentification acceptée');
  };
  // clés privées utilisables par l'utilisateur courant
  P.clientKeys = function (identity, ctx) {
    const home = (this.users[this.user] || {}).home; const files = identity ? [identity] : ['id_rsa', 'id_ecdsa', 'id_ed25519'].map((k) => home + '/.ssh/' + k);
    const keys = [];
    for (const f of files) {
      const n = this.node(f); if (!n || !this.can(n, 4)) continue;
      if (n.mode & 0o077) { ctx.err('@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@\n@         WARNING: UNPROTECTED PRIVATE KEY FILE!          @\n@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@\nPermissions 0' + (n.mode & 0o777).toString(8) + ' for \'' + f + '\' are too open.\nIt is required that your private key files are NOT accessible by others.\nThis private key will be ignored.\nLoad key "' + f + '": bad permissions\n'); continue; }
      const b = privBlob(n.c) || blobOf(n.c); if (b) keys.push(b);
    }
    return keys;
  };
  function parseTarget(a) {
    let port = null, ident = null, user = null, host = null; const cmd = [];
    for (let i = 0; i < a.length; i++) {
      const x = a[i];
      if (x === '-p') { port = a[++i]; continue; } if (x === '-i') { ident = a[++i]; continue; } if (x === '-l') { user = a[++i]; continue; }
      if (x === '-o') { const v = a[++i] || ''; const m = v.match(/^Port=(\d+)/i); if (m) port = m[1]; continue; }
      if (x[0] === '-' && !host) continue;
      if (!host) { const m = x.match(/^(?:([^@]+)@)?(.+)$/); host = m[2]; if (m[1]) user = m[1]; continue; }
      cmd.push(x);
    }
    return { port: port ? +port : 22, ident, user, host, cmd };
  }
  B.ssh = function (a, ctx) {
    const p = parseTarget(a);
    if (!p.host) { ctx.err('usage: ssh [-p port] [-i identity_file] [user@]hostname [command]\n'); return 255; }
    const user = p.user || this.user;
    const r = this.resolveHost(p.host); if (!r.ip) { ctx.err('ssh: Could not resolve hostname ' + p.host + ': Name or service not known\n'); return 255; }
    if (!this.isMe(r.ip)) { ctx.err('ssh: connect to host ' + p.host + ' port ' + p.port + ': Connection ' + (this.sameLan(r.ip) ? 'refused' : 'timed out') + '\n↳ Labo : seul ce serveur (localhost / ' + this.myIp() + ') accepte des connexions SSH dans le simulateur.\n'); return 255; }
    if (!ctx.interactive && !p.cmd.length) { ctx.err('Pseudo-terminal will not be allocated because stdin is not a terminal.\n'); }
    const d = { user, host: p.host, port: p.port, keys: this.clientKeys(p.ident, ctx), cmd: p.cmd.join(' '), src: '127.0.0.1', from: this.user, tries: 0 };
    // empreinte de l'hôte
    const home = (this.users[this.user] || {}).home; const kh = home + '/.ssh/known_hosts';
    const hostId = p.port === 22 ? p.host : '[' + p.host + ']:' + p.port;
    const known = (this.read(kh) || '').split('\n').some((l) => l.split(' ')[0].split(',').indexOf(hostId) >= 0);
    const pre = this.sshAttempt(Object.assign({}, d, { keys: [], password: undefined, probe: true }));
    if (pre.net) { ctx.err(pre.msg + '\n' + (pre.why ? '↳ Labo : ' + pre.why + '\n' : '')); return 255; }
    if (!known && ctx.interactive) { this.ask('The authenticity of host \'' + hostId + ' (' + (p.port === 22 ? '127.0.0.1' : '[127.0.0.1]:' + p.port) + ')\' can\'t be established.\nED25519 key fingerprint is ' + fp('hostkey-srv-ciel') + '.\nThis key is not known by any other names.\nAre you sure you want to continue connecting (yes/no/[fingerprint])? ', 'sshhk', Object.assign(d, { kh, hostId })); return 0; }
    const out = this.sshContinue(d); if (out) ctx.out(out + '\n'); return this.sys.lastSsh || 0;
  };
  P.ask_sshhk = function (ans, d) {
    if (!/^yes$/i.test(ans.trim())) return 'Host key verification failed.' + (/^y$/i.test(ans.trim()) ? '\n↳ Labo : il faut taper yes en entier' : '');
    const n = this.node(d.kh); const line = d.hostId + ' ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIHostKeyOfSrvCiel';
    if (n) n.c += line + '\n'; else { const dir = d.kh.slice(0, d.kh.lastIndexOf('/')); if (!this.node(dir)) { this.c_mkdir([dir]); this.node(dir).mode = 0o700; } this.writeFile(d.kh, line + '\n', false); }
    return 'Warning: Permanently added \'' + d.hostId + '\' (ED25519) to the list of known hosts.' + (() => { const r = this.sshContinue(d); return r ? '\n' + r : ''; })();
  };
  P.sshContinue = function (d) {
    const r = this.sshAttempt(d);
    if (r.ok) return this.sshOpen(d, r);
    if (r.needPassword) { this.ask(d.user + '@' + d.host + '\'s password: ', 'sshpw', d, true); return ''; }
    this.sys.lastSsh = 255;
    return r.msg + (r.why ? '\n↳ Labo : ' + r.why : '');
  };
  P.ask_sshpw = function (pw, d) {
    const r = this.sshAttempt(Object.assign({}, d, { password: pw }));
    if (r.ok) return this.sshOpen(d, r);
    if (r.badPassword && ++d.tries < 3) { this.ask(d.user + '@' + d.host + '\'s password: ', 'sshpw', d, true); return 'Permission denied, please try again.'; }
    return (r.badPassword ? d.user + '@' + d.host + ': Permission denied (publickey,password).' : r.msg) + (r.why ? '\n↳ Labo : ' + r.why : '');
  };
  P.sshOpen = function (d, r) {
    this.sys.lastSsh = 0;
    if (r.nologin) return 'This account is currently not available.\nConnection to ' + d.host + ' closed.';
    if (d.cmd) { const x = this.sh(d.cmd, { user: d.user }); return (x.out + x.err).replace(/\n$/, ''); }
    if (d.copyId) return this.copyIdDo(d);
    const prevUser = this.user;
    this.pushSession(d.user, true, 'ssh'); this.sys.sess[this.sys.sess.length - 1].host = d.host;
    return 'Linux srv-ciel 6.1.0-28-amd64 #1 SMP PREEMPT_DYNAMIC Debian 6.1.119-1 (2024-11-22) x86_64\n\nThe programs included with the Debian GNU/Linux system are free software;\nthe exact distribution terms for each program are described in the\nindividual files in /usr/share/doc/*/copyright.\n\nDebian GNU/Linux comes with ABSOLUTELY NO WARRANTY, to the extent\npermitted by applicable law.\nLast login: ' + TC.strftimeEn('%a %b %e %T %Y', this.now() - 5400) + ' from 192.168.1.10\n↳ Labo : connecté en ' + d.user + ' (authentification : ' + r.method + ') depuis ' + prevUser + '. « exit » pour revenir.';
  };
  B['ssh-copy-id'] = function (a, ctx) {
    const iIdx = a.indexOf('-i'); let pubf = iIdx >= 0 ? a[iIdx + 1] : null;
    const p = parseTarget(iIdx >= 0 ? a.filter((x, i) => i !== iIdx && i !== iIdx + 1) : a);
    if (!p.host) { ctx.err('Usage: /usr/bin/ssh-copy-id [-h|-?|-f|-n|-s|-x] [-i [identity_file]] [-p port] [-F alternative ssh_config file] [-t target_path] [[-o <ssh -o options>] ...] [user@]hostname\n'); return 1; }
    const home = (this.users[this.user] || {}).home;
    if (!pubf) pubf = ['id_ed25519.pub', 'id_rsa.pub', 'id_ecdsa.pub'].map((k) => home + '/.ssh/' + k).find((f) => this.node(f));
    else if (!pubf.endsWith('.pub') && this.node(pubf + '.pub')) pubf += '.pub';
    const n = pubf && this.node(pubf);
    if (!n) { ctx.err('/usr/bin/ssh-copy-id: ERROR: No identities found\n↳ Labo : génère d’abord une paire de clés : ssh-keygen -t ed25519\n'); return 1; }
    const user = p.user || this.user;
    const r = this.resolveHost(p.host); if (!r.ip || !this.isMe(r.ip)) { ctx.err('ssh: connect to host ' + p.host + ' port ' + p.port + ': Connection refused\n'); return 1; }
    ctx.out('/usr/bin/ssh-copy-id: INFO: Source of key(s) to be installed: "' + pubf + '"\n/usr/bin/ssh-copy-id: INFO: attempting to log in with the new key(s), to filter out any that are already installed\n');
    const d = { user, host: p.host, port: p.port, keys: [], src: '127.0.0.1', copyId: true, pub: n.c.trim(), pubf, tries: 0 };
    const ak = this.authorizedBlobs(user, this.unitCfg('ssh') || this.sshdConf());
    if (ak.blobs.indexOf(blobOf(n.c)) >= 0) { ctx.out('\n/usr/bin/ssh-copy-id: WARNING: All keys were skipped because they already exist on the remote system.\n\t\t(if you think this is a mistake, you may want to use -f option)\n\n'); return 0; }
    ctx.out('/usr/bin/ssh-copy-id: INFO: 1 key(s) remain to be installed -- if you are prompted now it is to install the new keys\n');
    const pre = this.sshAttempt(Object.assign({}, d, { keys: [] }));
    if (pre.net) { ctx.err(pre.msg + '\n'); return 1; }
    if (pre.needPassword) { this.ask(user + '@' + p.host + '\'s password: ', 'sshpw', d, true); return 0; }
    ctx.err(pre.msg + (pre.why ? '\n↳ Labo : ' + pre.why + ' — ssh-copy-id a besoin d’un mot de passe pour déposer la clé (ou dépose-la à la main dans ~' + user + '/.ssh/authorized_keys)' : '') + '\n'); return 1;
  };
  P.copyIdDo = function (d) {
    const u = this.users[d.user]; const dir = u.home + '/.ssh'; const f = dir + '/authorized_keys';
    const prev = this.user; this.user = 'root';
    if (!this.node(dir)) { this.mkdirs(dir, 0o700, d.user, this.primaryGroup(d.user)); }
    const n = this.node(f);
    if (n) { n.c += (n.c && !n.c.endsWith('\n') ? '\n' : '') + d.pub + '\n'; } else this.put(f, d.pub + '\n', 0o600, d.user, this.primaryGroup(d.user));
    this.user = prev;
    return '\nNumber of key(s) added: 1\n\nNow try logging into the machine, with:   "ssh ' + (d.port !== 22 ? '-p \'' + d.port + '\' ' : '') + '\'' + d.user + '@' + d.host + '\'"\nand check to make sure that only the key(s) you wanted were added.';
  };
  P.c_scp = function () { return { err: '↳ Labo : scp n’est pas simulé (copie avec cp sur le serveur).', code: 1 }; };
  // « poste ssh » : le PC d'administration (sa clé : sys.posteKey, sa clé publique fournie dans le lab)
  P.posteSsh = function (o, args) {
    const p = parseTarget(args); const head = '[' + o.name + ' ' + o.ip + '] ';
    if (!p.host) return { err: 'poste ssh [-p PORT] UTILISATEUR@' + this.myIp() + ' [-pw MOTDEPASSE]', code: 1 };
    let pw = null; const pwi = args.indexOf('-pw'); if (pwi >= 0) pw = args[pwi + 1];
    const user = p.user || 'etudiant';
    const ip = ip2n(p.host) !== null ? p.host : (this.posteResolve(o, p.host).ip);
    if (!ip || (ip !== this.myIp() && !this.isMe(ip))) return { out: head + 'ssh: connect to host ' + p.host + ' port ' + p.port + ': Connection refused', code: 255 };
    const keys = this.sys.posteKey && o.ip === '192.168.1.10' ? [this.sys.posteKey] : [];
    const d = { user, host: p.host, port: p.port, keys, src: o.ip };
    const r = this.sshAttempt(Object.assign({}, d, { password: pw == null ? undefined : pw }));
    if (r.ok) return { out: head + 'ssh -p ' + p.port + ' ' + user + '@' + p.host + '\n✓ Connexion réussie (' + r.method + ')' + (r.nologin ? ' mais le compte n’a pas de shell (nologin)' : '') };
    if (r.needPassword) return { out: head + 'ssh -p ' + p.port + ' ' + user + '@' + p.host + '\n' + (keys.length ? '(la clé du poste n’est pas acceptée pour ' + user + ')\n' : '') + user + '@' + p.host + '\'s password: …\n✗ Le serveur accepte encore les MOTS DE PASSE pour ' + user + ' (PasswordAuthentication).\n  Pour tester avec un mot de passe : poste ssh -p ' + p.port + ' ' + user + '@' + p.host + ' -pw MOTDEPASSE', code: 255 };
    return { out: head + 'ssh -p ' + p.port + ' ' + user + '@' + p.host + '\n✗ ' + r.msg + (r.why ? '\n↳ Labo : ' + r.why : ''), code: 255 };
  };
  TC.HELP.push('SSH      : /etc/ssh/sshd_config · sudo sshd -t | -T · ssh [-p PORT] user@localhost · ssh-keygen -t ed25519 · ssh-copy-id [-p PORT] user@localhost · /var/log/auth.log');
  TC.INIT.push((t, sys) => {
    const kp = t.makeKeyPair('ed25519', 'admin@pc-admin', 'pc-admin-key');
    sys.posteKey = kp.blob; sys.postePub = kp.pub;
  });
  return TC;
});
