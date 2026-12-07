/* =====================================================================
   Serveur Linux simulé — 2/6 : comptes, groupes, mots de passe, sudo.
   /etc/passwd, /etc/group, /etc/shadow générés ; sudoers et sudoers.d
   réellement analysés (règles, NOPASSWD, Cmnd_Alias, droits du fichier) ;
   su et sessions empilées ; chmod (setuid, setgid, sticky, -R), chown -R,
   umask ; journaux /var/log/auth.log et journal systemd.
   ===================================================================== */
(function (root, f) {
  if (typeof module === 'object' && module.exports) module.exports = f(require('../term.js'));
  else f(root.TermCore);
})(typeof window !== 'undefined' ? window : globalThis, function (TC) {
  'use strict';
  const P = TC.TermSim.prototype; const B = TC.BUILTIN; const opts = TC.opts;
  const CMD_PATH = TC.CMD_PATH = Object.assign(TC.CMD_PATH || {}, {
    useradd: '/usr/sbin/useradd', usermod: '/usr/sbin/usermod', userdel: '/usr/sbin/userdel', groupadd: '/usr/sbin/groupadd', groupdel: '/usr/sbin/groupdel',
    chpasswd: '/usr/sbin/chpasswd', visudo: '/usr/sbin/visudo', iptables: '/usr/sbin/iptables', 'iptables-save': '/usr/sbin/iptables-save', 'iptables-restore': '/usr/sbin/iptables-restore',
    nft: '/usr/sbin/nft', ufw: '/usr/sbin/ufw', reboot: '/usr/sbin/reboot', shutdown: '/usr/sbin/shutdown', dhcpd: '/usr/sbin/dhcpd', 'named-checkconf': '/usr/bin/named-checkconf',
    'named-checkzone': '/usr/bin/named-checkzone', rndc: '/usr/sbin/rndc', apache2ctl: '/usr/sbin/apache2ctl', apachectl: '/usr/sbin/apachectl', a2ensite: '/usr/sbin/a2ensite', a2dissite: '/usr/sbin/a2dissite',
    a2enmod: '/usr/sbin/a2enmod', a2dismod: '/usr/sbin/a2dismod', nginx: '/usr/sbin/nginx', sshd: '/usr/sbin/sshd', service: '/usr/sbin/service', ip: '/usr/sbin/ip', bash: '/usr/bin/bash', sh: '/usr/bin/sh',
    gpasswd: '/usr/bin/gpasswd', passwd: '/usr/bin/passwd', su: '/usr/bin/su', sudo: '/usr/bin/sudo', cron: '/usr/sbin/cron', 'dhcp-lease-list': '/usr/sbin/dhcp-lease-list',
  });
  const LOGIN_ROOT = 'ciel';                       // mot de passe root de la machine du labo (secours)
  const LOGIN_ETU = 'etudiant';
  const GIDS = { root: 0, daemon: 1, bin: 2, sys: 3, adm: 4, tty: 5, disk: 6, lp: 7, mail: 8, sudo: 27, 'www-data': 33, shadow: 42, users: 100, crontab: 105, 'ssl-cert': 106, bind: 111, etudiant: 1000 };

  /* ---------------- empreintes de mots de passe (simulées) ---------------- */
  function h32(s) { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  const B64 = './0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
  function enc(n, len) { let s = ''; for (let i = 0; i < len; i++) { s += B64[n % 64]; n = Math.floor(n / 64) || h32(s + n); } return s; }
  function pwHash(pw, salt) { return '$y$j9T$' + salt + '$' + enc(h32(salt + ':' + pw), 22) + enc(h32(pw + ':' + salt), 21); }
  P.setPassword = function (u, pw) { const salt = enc(h32(u + pw + this.now()), 16); this.sys.shadow[u] = { h: pwHash(pw, salt), salt, locked: false, last: Math.floor(this.now() / 86400) }; this.syncEtc(); };
  P.checkPassword = function (u, pw) { const s = this.sys.shadow[u]; if (!s || !s.h || s.locked) return false; return s.h === pwHash(pw, s.salt); };

  /* ---------------- journaux ---------------- */
  P.log = function (ident, msg, o) {
    o = o || {}; const sys = this.sys; const ts = this.now();
    const pid = o.pid === false ? null : (o.pid || (sys.pids && sys.pids[ident]) || 1000 + (TC.h32 ? 0 : 0) + (h32(ident) % 900));
    const line = TC.fmt.log(ts) + ' srv-ciel ' + ident + (pid ? '[' + pid + ']' : '') + ': ' + msg;
    sys.journal.push({ ts, unit: o.unit || ident, prio: o.prio == null ? 6 : o.prio, line });
    if (sys.journal.length > 700) sys.journal.splice(0, sys.journal.length - 700);
    const files = [].concat(o.file || 'syslog');
    for (const f of files) {
      if (!f) continue;
      const p = f.startsWith('/') ? f : '/var/log/' + f; let n = this.node(p);
      if (!n) { if (!this.node(p.slice(0, p.lastIndexOf('/')))) continue; n = this.put(p, '', 0o640, f === 'auth.log' || f === 'syslog' ? 'root' : 'root', 'adm'); }
      n.c += line + '\n'; n.mt = ts;
      const lines = n.c.split('\n'); if (lines.length > 500) n.c = lines.slice(-450).join('\n');
    }
  };
  TC.h32 = h32;

  /* ---------------- fichiers de comptes ---------------- */
  P.gid = function (g) { const s = this.sys; if (s.gids[g] == null) { let n = 1001; const used = new Set(Object.values(s.gids)); while (used.has(n)) n++; s.gids[g] = n; } return s.gids[g]; };
  P.syncEtc = function () {
    const e = this.fs.ch.etc.ch; const sys = this._sys;
    const users = this.users;
    for (const u in users) { if (!users[u].shell) users[u].shell = u === 'www-data' ? '/usr/sbin/nologin' : '/bin/bash'; }
    if (!sys) { // appel depuis le constructeur d'origine (avant l'état étendu)
      e.passwd.c = Object.keys(users).map((u) => u + ':x:' + users[u].uid + ':' + users[u].uid + '::' + users[u].home + ':' + users[u].shell).join('\n') + '\n';
      return;
    }
    e.passwd.c = Object.keys(users).map((u) => { const x = users[u]; return u + ':x:' + x.uid + ':' + this.gid(x.groups[0]) + ':' + (x.gecos || (u === 'root' ? 'root' : u === 'www-data' ? 'www-data' : '')) + ':' + x.home + ':' + x.shell; }).join('\n') + '\n';
    e.group.c = Object.keys(this.groups).sort((a, b) => this.gid(a) - this.gid(b)).map((g) => g + ':x:' + this.gid(g) + ':' + this.groups[g].join(',')).join('\n') + '\n';
    const sh = this.node('/etc/shadow');
    if (sh) sh.c = Object.keys(users).map((u) => { const s = sys.shadow[u]; const hash = !s || !s.h ? (u === 'www-data' ? '*' : '!') : (s.locked ? '!' : '') + s.h; return u + ':' + hash + ':' + ((s && s.last) || 20420) + ':0:99999:7:::'; }).join('\n') + '\n';
  };
  P.userGroups = function (u) { const x = this.users[u]; if (!x) return []; const gs = [x.groups[0]]; for (const g in this.groups) if (this.groups[g].indexOf(u) >= 0 && gs.indexOf(g) < 0) gs.push(g); return gs; };
  P.refreshGroups = function (u) { const x = this.users[u]; if (x) x.groups = this.userGroups(u); };

  /* ---------------- sessions (su, ssh, sudo -i) ---------------- */
  P.pushSession = function (user, login, kind) {
    const sys = this.sys;
    sys.sess.push({ user: this.user, cwd: this.cwd, kind: kind || 'su', umask: sys.umask[user] });
    this.user = user;
    if (login) {
      this.cwd = (this.users[user] || {}).home || '/';
      if (!this.node(this.cwd)) this.cwd = '/';
      // umask des fichiers de connexion (~/.profile, ~/.bashrc, /etc/profile)
      let um = 0o022;
      for (const f of ['/etc/profile', this.cwd + '/.profile', this.cwd + '/.bashrc']) { const n = this.node(f); if (!n || n.t !== 'f') continue; const m = n.c.split('\n').filter((l) => !/^\s*#/.test(l)).map((l) => l.match(/^\s*umask\s+([0-7]{3,4})\s*$/)).filter(Boolean).pop(); if (m) um = parseInt(m[1], 8); }
      sys.umask[user] = um;
    }
  };
  P.logout = function () {
    const s = this.sys.sess.pop();
    if (!s) return '(dernière session : rien à fermer)';
    const was = this.user; this.user = s.user; this.cwd = s.cwd;
    return s.kind === 'ssh' ? 'déconnexion\nConnection to ' + (s.host || 'localhost') + ' closed.' : 'déconnexion' + (was === 'root' && s.kind === 'sudo' ? '' : '');
  };
  P.c_exit = function () { return { out: this.logout() }; };
  P.c_whoami = function () { return { out: this.user }; };

  /* ---------------- sudoers ---------------- */
  function parseSudoers(text, file) {
    const rules = []; const aliases = { Cmnd: {}, User: {}, Runas: {}, Host: {} }; const includes = [];
    const lines = text.split('\n');
    for (let i = 0; i < lines.length; i++) {
      let l = lines[i];
      while (/\\$/.test(l) && i + 1 < lines.length) l = l.slice(0, -1) + ' ' + lines[++i];
      const s = l.replace(/^\s+|\s+$/g, '');
      if (!s) continue;
      let m;
      if ((m = s.match(/^[@#]includedir\s+(\S+)$/))) { includes.push({ dir: m[1] }); continue; }
      if ((m = s.match(/^[@#]include\s+(\S+)$/))) { includes.push({ file: m[1] }); continue; }
      if (s[0] === '#') continue;
      if (/^Defaults\b/.test(s)) continue;
      if ((m = s.match(/^(Cmnd|User|Runas|Host)_Alias\s+([A-Z][A-Z0-9_]*)\s*=\s*(.+)$/))) { aliases[m[1]][m[2]] = m[3].split(/\s*,\s*/); continue; }
      m = s.match(/^(\S+(?:\s*,\s*\S+)*)\s+([A-Za-z0-9_.-]+|ALL)\s*=\s*(?:\(([^)]*)\)\s*)?((?:(?:NOPASSWD|PASSWD|NOEXEC|EXEC|SETENV):\s*)*)(.+)$/);
      if (!m) return { err: { file, line: i + 1 } };
      const cmds = m[5].split(/\s*,\s*/).map((c) => c.trim());
      for (const c of cmds) { const cc = c.replace(/^!\s*/, ''); if (cc === 'ALL' || /^[A-Z][A-Z0-9_]*$/.test(cc)) continue; if (!/^\//.test(cc)) return { err: { file, line: i + 1, why: 'chemin complet attendu pour « ' + cc + ' »' } }; }
      const runas = m[3] != null ? m[3].split(':') : ['root'];
      rules.push({ who: m[1].split(/\s*,\s*/), host: m[2], runasU: (runas[0] || 'root').split(/\s*,\s*/), runasG: runas[1] ? runas[1].split(/\s*,\s*/) : [], nopasswd: /NOPASSWD/.test(m[4]), cmds, file, line: i + 1 });
    }
    return { rules, aliases, includes };
  }
  // lit toutes les sources sudoers ; renvoie { rules, aliases, errors, warnings }
  P.sudoers = function () {
    const out = { rules: [], aliases: { Cmnd: {}, User: {}, Runas: {}, Host: {} }, errors: [], warnings: [] };
    const load = (path, depth) => {
      const n = this.node(path); if (!n || n.t !== 'f' || depth > 3) return;
      if (n.owner !== 'root') { out.warnings.push(path + ' appartient à l’uid ' + ((this.users[n.owner] || {}).uid || '?') + ', devrait être 0'); return; }
      if (n.mode & 0o002) { out.warnings.push(path + ' est accessible en écriture à tous'); return; }
      if (n.mode & 0o020) { out.warnings.push(path + ' est accessible en écriture au groupe'); return; }
      const r = parseSudoers(n.c, path);
      if (r.err) { out.errors.push(r.err); return; }
      out.rules.push(...r.rules);
      for (const k in r.aliases) Object.assign(out.aliases[k], r.aliases[k]);
      for (const inc of r.includes) {
        if (inc.file) load(inc.file, depth + 1);
        else { const d = this.node(inc.dir); if (d && d.t === 'd') for (const k of Object.keys(d.ch).sort()) { if (/[.~]/.test(k)) continue; load(inc.dir + '/' + k, depth + 1); } }
      }
    };
    load('/etc/sudoers', 0);
    return out;
  };
  P.cmdPath = function (name) { if (name.includes('/')) return name; const w = this.which(name); return w || CMD_PATH[name] || '/usr/bin/' + name; };
  // l'utilisateur u peut-il lancer argv en tant que runas ?
  P.sudoAllowed = function (u, runas, argv) {
    const S = this.sudoers();
    if (S.errors.length) return { parseErr: S.errors[0], ok: false };
    const groups = this.userGroups(u);
    const path = this.cmdPath(argv[0]); const args = argv.slice(1).join(' ');
    const whoOk = (w) => w === 'ALL' || w === u || (w[0] === '%' && groups.indexOf(w.slice(1)) >= 0) || (S.aliases.User[w] || []).some(whoOk);
    const cmdMatch = (spec) => {
      if (spec === 'ALL') return true;
      if (S.aliases.Cmnd[spec]) return S.aliases.Cmnd[spec].some(cmdMatch);
      const m = spec.match(/^(\S+)(?:\s+([\s\S]*))?$/); if (!m) return false;
      if (m[1] !== path && !(m[1].endsWith('/') && path.startsWith(m[1]))) return false;
      if (m[2] == null) return true;
      if (m[2] === '""') return args === '';
      return TC.globRe(m[2].trim()).test(args);
    };
    let ok = false, nopw = false, why = '';
    for (const r of S.rules) {
      if (!r.who.some(whoOk)) continue;
      if (!(r.host === 'ALL' || r.host === 'srv-ciel' || r.host === 'localhost')) continue;
      if (!(r.runasU.indexOf('ALL') >= 0 || r.runasU.indexOf(runas) >= 0)) { why = 'runas'; continue; }
      let allowed = null;
      for (const c of r.cmds) { const neg = c[0] === '!'; if (cmdMatch(c.replace(/^!\s*/, ''))) allowed = !neg; }
      if (allowed !== null) { ok = allowed; nopw = r.nopasswd; }
    }
    const listed = S.rules.some((r) => r.who.some(whoOk));
    return { ok, nopw, listed, path, warnings: S.warnings };
  };
  B.sudo = function (a, ctx) {
    let runas = 'root'; let i = 0; let login = false, shell = false, list = false;
    for (; i < a.length && a[i][0] === '-'; i++) {
      const x = a[i];
      if (x === '-u') { runas = a[++i]; continue; } if (x === '-i') { login = true; continue; } if (x === '-s') { shell = true; continue; }
      if (x === '-l' || x === '-ll') { list = true; continue; } if (x === '-k' || x === '-K' || x === '-v' || x === '-E' || x === '-H') continue;
      if (x === '--') { i++; break; }
      ctx.err('sudo: option invalide -- \'' + x.replace(/^-+/, '') + '\'\n'); return 1;
    }
    const argv = a.slice(i); const u = this.user;
    if (!this.users[runas]) { ctx.err('sudo: utilisateur inconnu : ' + runas + '\n'); return 1; }
    const S = this.sudoers();
    if (S.errors.length && u !== 'root') {
      const e = S.errors[0];
      ctx.err('>>> ' + e.file + ' : erreur de syntaxe près de la ligne ' + e.line + ' <<<\nsudo: erreur d\'analyse dans ' + e.file + ' près de la ligne ' + e.line + '\nsudo: aucune source sudoers valide trouvée, abandon\n↳ Labo : le fichier sudoers est cassé. Sur un vrai serveur il faudrait le mode secours ; ici : « su - » (mot de passe root : ' + LOGIN_ROOT + ') puis corrige le fichier, ou bouton « Machine neuve ».\n');
      return 1;
    }
    for (const w of S.warnings) ctx.err('sudo: ' + w + '\n');
    if (list) {
      if (u !== 'root' && !S.rules.some((r) => r.who.some((w) => w === u || w === 'ALL' || (w[0] === '%' && this.userGroups(u).indexOf(w.slice(1)) >= 0)))) { ctx.err('Désolé, l\'utilisateur ' + u + ' ne peut utiliser sudo sur srv-ciel.\n'); return 1; }
      const mine = S.rules.filter((r) => r.who.some((w) => w === u || w === 'ALL' || (w[0] === '%' && this.userGroups(u).indexOf(w.slice(1)) >= 0)));
      ctx.out('Entrées Defaults correspondant pour ' + u + ' sur srv-ciel :\n    env_reset, mail_badpass, secure_path=/usr/local/sbin\\:/usr/local/bin\\:/usr/sbin\\:/usr/bin\\:/sbin\\:/bin, use_pty\n\nL\'utilisateur ' + u + ' peut utiliser les commandes suivantes sur srv-ciel :\n' + mine.map((r) => '    (' + r.runasU.join(', ') + (r.runasG.length ? ' : ' + r.runasG.join(', ') : '') + ') ' + (r.nopasswd ? 'NOPASSWD: ' : '') + r.cmds.join(', ')).join('\n') + '\n');
      return 0;
    }
    let cmdv = argv.slice();
    if (login || shell) cmdv = ['bash'];
    if (!cmdv.length) { ctx.err('utilisation : sudo [-u utilisateur] [-i | -s | -l] commande\n'); return 1; }
    if (u !== 'root') {
      const r = this.sudoAllowed(u, runas, cmdv);
      if (!r.ok) {
        const shown = r.path + (cmdv.length > 1 ? ' ' + cmdv.slice(1).join(' ') : '');
        if (!r.listed) { ctx.err(u + ' n\'apparaît pas dans le fichier sudoers. Cet incident sera signalé.\n'); this.log('sudo', '  ' + u + ' : user NOT in sudoers ; TTY=pts/0 ; PWD=' + this.cwd + ' ; USER=' + runas + ' ; COMMAND=' + shown, { file: 'auth.log', pid: false, unit: 'sudo', prio: 3 }); }
        else { ctx.err('Désolé, l\'utilisateur ' + u + ' n\'est pas autorisé à exécuter « ' + shown + ' » en tant que ' + runas + ' sur srv-ciel.\n'); this.log('sudo', '  ' + u + ' : command not allowed ; TTY=pts/0 ; PWD=' + this.cwd + ' ; USER=' + runas + ' ; COMMAND=' + shown, { file: 'auth.log', pid: false, unit: 'sudo', prio: 3 }); }
        return 1;
      }
    }
    this.log('sudo', '  ' + u + ' : TTY=pts/0 ; PWD=' + this.cwd + ' ; USER=' + runas + ' ; COMMAND=' + this.cmdPath(cmdv[0]) + (cmdv.length > 1 ? ' ' + cmdv.slice(1).join(' ') : ''), { file: 'auth.log', pid: false, unit: 'sudo' });
    // shells interactifs : nouvelle session
    const sh0 = cmdv[0].replace(/^.*\//, '');
    if ((login || shell || ((sh0 === 'bash' || sh0 === 'sh') && cmdv.length === 1) || (sh0 === 'su' && cmdv.slice(1).filter((x) => x !== '-' && x !== '-l').length === 0)) && ctx.interactive) {
      this.pushSession(runas, login || cmdv.indexOf('-') >= 0 || cmdv.indexOf('-l') >= 0, 'sudo');
      return 0;
    }
    if (sh0 === 'su' && ctx.interactive) { const prev = this.user; this.user = 'root'; try { return B.su.call(this, cmdv.slice(1), ctx); } finally { if (this.sys.sess.length === 0 || this.sys.sess[this.sys.sess.length - 1].user !== 'root') this.user = this.user === 'root' ? prev : this.user; } }
    const prev = this.user; const prevUm = this.sys.umask[runas];
    this.user = runas;
    try { return this.execArgv(cmdv, ctx); }
    finally { if (this.user === runas) this.user = prev; this.sys.umask[runas] = prevUm; }
  };
  B.su = function (a, ctx) {
    let login = false; let target = null; let cmd = null;
    for (let i = 0; i < a.length; i++) { const x = a[i]; if (x === '-' || x === '-l' || x === '--login') login = true; else if (x === '-c') cmd = a[++i]; else if (x[0] !== '-') target = x; }
    target = target || 'root';
    if (!this.users[target]) { ctx.err('su : l\'utilisateur ' + target + ' n\'existe pas ou l\'entrée utilisateur ne contient pas tous les champs requis\n'); return 1; }
    if ((this.users[target].shell || '').includes('nologin') && !cmd) { ctx.out('This account is currently not available.\n'); return 1; }
    if (this.user === 'root') return this.suDo(target, login, cmd, ctx);
    if (!ctx.interactive) { ctx.err('su : impossible de demander le mot de passe dans un script\n'); return 1; }
    this.ask('Mot de passe : ', 'su', { target, login, cmd, from: this.user }, true);
    return 0;
  };
  P.suDo = function (target, login, cmd, ctx) {
    if (cmd) { const r = this.sh(cmd, { user: target, cwd: login ? undefined : this.cwd }); if (r.out) ctx.out(r.out); if (r.err) ctx.err(r.err); return r.code; }
    this.pushSession(target, login, 'su'); return 0;
  };
  P.ask_su = function (pw, d) {
    this.tick(2);
    if (!this.checkPassword(d.target, pw)) { this.log('su', 'FAILED SU (to ' + d.target + ') ' + d.from + ' on pts/0', { file: 'auth.log', unit: 'su', prio: 5 }); return 'su : Échec de l\'authentification' + (this.sys.shadow[d.target] && this.sys.shadow[d.target].locked ? '\n↳ Labo : ce compte est verrouillé (passwd -S ' + d.target + ' → L)' : ''); }
    this.log('su', '(to ' + d.target + ') ' + d.from + ' on pts/0', { file: 'auth.log', unit: 'su' });
    const tty = []; const ctx = this.ctxTop(tty);
    this.suDo(d.target, d.login, d.cmd, ctx);
    return tty.join('').replace(/\n$/, '');
  };
  B.visudo = function (a, ctx) {
    if (this.user !== 'root') { ctx.err('visudo : /etc/sudoers : Permission non accordée\n↳ Labo : sudo visudo\n'); return 1; }
    const { o, rest } = opts(a, ['f']);
    const file = o.f || rest[0] || '/etc/sudoers';
    if (o.c) {
      const files = o.f || rest[0] ? [file] : ['/etc/sudoers'].concat(Object.keys((this.node('/etc/sudoers.d') || { ch: {} }).ch).filter((k) => !/[.~]/.test(k)).sort().map((k) => '/etc/sudoers.d/' + k));
      let code = 0;
      for (const f of files) {
        const n = this.node(f); if (!n) { ctx.err('visudo: impossible d\'ouvrir ' + f + ' : Aucun fichier ou dossier de ce type\n'); code = 1; continue; }
        const r = parseSudoers(n.c, f);
        if (r.err) { ctx.err('>>> ' + f + ' : erreur de syntaxe près de la ligne ' + r.err.line + ' <<<\n' + (r.err.why ? '    (' + r.err.why + ')\n' : '') + f + ' : erreur d\'analyse\n'); code = 1; continue; }
        const bad = n.owner !== 'root' ? 'mauvais propriétaire (' + n.owner + '), devrait être root' : (n.mode & 0o022) ? 'mauvais droits (' + (n.mode & 0o777).toString(8) + '), devrait être 0440' : '';
        if (bad) { ctx.err(f + ' : ' + bad + '\n'); code = 1; continue; }
        ctx.out(f + ' : analysé avec succès\n');
      }
      return code;
    }
    return this.emit(this.openEditor(file, 'visudo'), ctx);
  };
  P.hook_visudo = function (ed, text) {
    const r = parseSudoers(text, ed.path);
    if (r.err) return { ok: false, msg: '>>> ' + ed.path + ' : erreur de syntaxe près de la ligne ' + r.err.line + ' <<<' + (r.err.why ? ' (' + r.err.why + ')' : '') + ' — visudo refuse d’enregistrer : corrige la ligne' };
    const n = this.put(ed.path, text, 0o440, 'root', 'root');
    ed.text = text; ed.isNew = false;
    return { ok: true, msg: '[ ' + ed.path + ' vérifié par visudo et enregistré (0440 root:root) ]', node: n };
  };
  TC.parseSudoers = parseSudoers;

  /* ---------------- comptes ---------------- */
  const needRoot = (t, c) => t.user === 'root' ? null : { err: c + ' : Permission non accordée.\n' + c + ' : impossible de verrouiller /etc/passwd ; réessayez plus tard.\n↳ Labo : commande d’administration → sudo ' + c + ' …', code: 1 };
  P.c_useradd = function (a) {
    const nr = needRoot(this, 'useradd'); if (nr) return nr;
    const { o, rest } = opts(a, ['G', 'g', 's', 'd', 'c', 'u', 'p', 'e', 'k']);
    const name = rest[rest.length - 1];
    if (!name) return { err: 'Utilisation : useradd [-m] [-s /bin/bash] [-G groupe1,groupe2] [-g groupe] [-c commentaire] NOM', code: 2 };
    if (!/^[a-z_][a-z0-9_-]*\$?$/.test(name)) return { err: 'useradd : « ' + name + ' » n’est pas un nom d’utilisateur valable', code: 3 };
    if (this.users[name]) return { err: 'useradd : l\'utilisateur « ' + name + ' » existe déjà', code: 9 };
    const extra = o.G ? String(o.G).split(',') : [];
    for (const g of extra) if (!this.groups[g]) return { err: 'useradd : le groupe « ' + g + ' » n\'existe pas', code: 6 };
    if (o.g && !this.groups[o.g]) return { err: 'useradd : le groupe « ' + o.g + ' » n\'existe pas', code: 6 };
    let uid = o.u ? +o.u : 1001; const used = new Set(Object.values(this.users).map((x) => x.uid)); while (used.has(uid)) uid++;
    const prim = o.g || name;
    if (!o.g) { if (this.groups[name]) return { err: 'useradd : le groupe ' + name + ' existe. Si vous voulez ajouter cet utilisateur à ce groupe, utilisez -g.', code: 9 }; this.groups[name] = []; this.sys.gids[name] = uid; }
    const home = o.d || '/home/' + name;
    this.users[name] = { uid, home, groups: [prim], shell: o.s || '/bin/sh', gecos: o.c || '' };
    for (const g of extra) if (this.groups[g].indexOf(name) < 0) this.groups[g].push(name);
    this.refreshGroups(name);
    this.sys.shadow[name] = { h: null, locked: false, last: Math.floor(this.now() / 86400) };
    if (o.m) {
      if (!this.node(home)) {
        const parent = this.parent(home); if (!parent.dir) this.mkdirs(home.slice(0, home.lastIndexOf('/')));
        const d = this.mkdirs(home, 0o755, name, prim);
        const skel = this.node('/etc/skel');
        if (skel) for (const k in skel.ch) { const c = JSON.parse(JSON.stringify(skel.ch[k])); const fix = (x) => { x.owner = name; x.group = prim; if (x.ch) for (const j in x.ch) fix(x.ch[j]); }; fix(c); d.ch[k] = c; }
      } else return this.syncEtc(), { err: 'useradd : avertissement : le répertoire personnel existe déjà.\nAucun fichier du répertoire skel n\'y sera copié.' , code: 0 };
    }
    this.syncEtc();
    this.log('useradd', 'new user: name=' + name + ', UID=' + uid + ', GID=' + this.gid(prim) + ', home=' + home + ', shell=' + (o.s || '/bin/sh') + ', from=/dev/pts/0', { file: 'auth.log', unit: 'useradd' });
    return { out: '' };
  };
  P.c_adduser = function (a) {
    const nr = needRoot(this, 'adduser'); if (nr) return nr;
    const rest = a.filter((x) => x[0] !== '-');
    if (rest.length === 2 && this.users[rest[0]] && this.groups[rest[1]]) { const r = this.c_usermod(['-aG', rest[1], rest[0]]); return r.err ? r : { out: 'Ajout de l\'utilisateur « ' + rest[0] + ' » au groupe « ' + rest[1] + ' »...\nFait.' }; }
    const name = rest[0];
    const r = this.c_useradd(['-m', '-s', '/bin/bash', name]); if (r.err && r.code) return r;
    return { out: 'Ajout de l\'utilisateur « ' + name + ' » ...\nAjout du nouveau groupe « ' + name + ' » (' + this.gid(name) + ') ...\nCréation du répertoire personnel « /home/' + name + ' » ...\nCopie des fichiers depuis « /etc/skel » ...\n↳ Labo : définis ensuite son mot de passe avec « sudo passwd ' + name + ' » (adduser le demanderait ici).' };
  };
  P.c_userdel = function (a) {
    const nr = needRoot(this, 'userdel'); if (nr) return nr;
    const { o, rest } = opts(a); const u = rest[0];
    if (!this.users[u]) return { err: 'userdel : l\'utilisateur « ' + u + ' » n\'existe pas', code: 6 };
    if (u === 'root' || this.sys.sess.some((s) => s.user === u) || this.user === u) return { err: 'userdel : l\'utilisateur ' + u + ' est actuellement utilisé par un processus', code: 8 };
    const x = this.users[u]; delete this.users[u]; delete this.sys.shadow[u];
    for (const g in this.groups) this.groups[g] = this.groups[g].filter((y) => y !== u);
    if (this.groups[u] && !Object.values(this.users).some((y) => y.groups[0] === u)) { delete this.groups[u]; delete this.sys.gids[u]; }
    if (o.r && x.home && x.home !== '/') this.c_rm(['-rf', x.home]);
    this.syncEtc();
    this.log('userdel', 'delete user \'' + u + '\'', { file: 'auth.log', unit: 'userdel' });
    return { out: '' };
  };
  P.c_deluser = function (a) { return this.c_userdel(a.map((x) => x === '--remove-home' ? '-r' : x)); };
  P.c_usermod = function (a) {
    const nr = needRoot(this, 'usermod'); if (nr) return nr;
    const { o, rest } = opts(a, ['G', 'g', 's', 'd', 'c', 'l', 'e']);
    const u = rest[rest.length - 1];
    if (!u || !this.users[u]) return { err: 'usermod : l\'utilisateur « ' + (u || '') + ' » n\'existe pas', code: 6 };
    if (!Object.keys(o).length) return { err: 'Utilisation : usermod [-aG groupe] [-g groupe] [-s shell] [-L | -U] [-c commentaire] UTILISATEUR', code: 2 };
    const x = this.users[u];
    if (o.a && !o.G) return { err: 'usermod : l\'option -a ne peut être utilisée qu\'avec l\'option -G', code: 2 };
    if (o.G) {
      const gs = String(o.G).split(',').filter(Boolean);
      for (const g of gs) if (!this.groups[g]) return { err: 'usermod : le groupe « ' + g + ' » n\'existe pas', code: 6 };
      if (!o.a) for (const g in this.groups) this.groups[g] = this.groups[g].filter((y) => y !== u);
      for (const g of gs) if (this.groups[g].indexOf(u) < 0) this.groups[g].push(u);
    }
    if (o.g) { if (!this.groups[o.g]) return { err: 'usermod : le groupe « ' + o.g + ' » n\'existe pas', code: 6 }; x.groups[0] = o.g; }
    if (o.s) x.shell = o.s; if (o.c) x.gecos = o.c; if (o.d) x.home = o.d;
    if (o.L) { const s = this.sys.shadow[u] || (this.sys.shadow[u] = { h: null }); s.locked = true; }
    if (o.U) { const s = this.sys.shadow[u]; if (s) s.locked = false; }
    this.refreshGroups(u); this.syncEtc();
    return { out: '' };
  };
  P.c_groupadd = function (a) {
    const nr = needRoot(this, 'groupadd'); if (nr) return nr;
    const { o, rest } = opts(a, ['g']); const g = rest[0];
    if (!g) return { err: 'Utilisation : groupadd [-g GID] GROUPE', code: 2 };
    if (this.groups[g]) return { err: 'groupadd : le groupe « ' + g + ' » existe déjà', code: 9 };
    this.groups[g] = []; if (o.g) this.sys.gids[g] = +o.g; else this.gid(g);
    this.syncEtc(); this.log('groupadd', 'group added to /etc/group: name=' + g + ', GID=' + this.gid(g), { file: 'auth.log', unit: 'groupadd' });
    return { out: '' };
  };
  P.c_addgroup = function (a) { return this.c_groupadd(a.filter((x) => x[0] !== '-')); };
  P.c_groupdel = function (a) {
    const nr = needRoot(this, 'groupdel'); if (nr) return nr;
    const g = a[0]; if (!this.groups[g]) return { err: 'groupdel : le groupe « ' + g + ' » n\'existe pas', code: 6 };
    const u = Object.keys(this.users).find((k) => this.users[k].groups[0] === g);
    if (u) return { err: 'groupdel : impossible de supprimer le groupe primaire de l\'utilisateur « ' + u + ' »', code: 8 };
    delete this.groups[g]; delete this.sys.gids[g]; for (const k in this.users) this.refreshGroups(k); this.syncEtc(); return { out: '' };
  };
  P.c_gpasswd = function (a) {
    const nr = needRoot(this, 'gpasswd'); if (nr) return nr;
    const { o, rest } = opts(a, ['a', 'd']); const g = rest[0];
    if (!this.groups[g]) return { err: 'gpasswd : le groupe « ' + g + ' » n\'existe pas', code: 3 };
    if (o.a) { if (!this.users[o.a]) return { err: 'gpasswd : l\'utilisateur « ' + o.a + ' » n\'existe pas', code: 3 }; if (this.groups[g].indexOf(o.a) < 0) this.groups[g].push(o.a); this.refreshGroups(o.a); this.syncEtc(); return { out: 'Ajout de l\'utilisateur ' + o.a + ' au groupe ' + g }; }
    if (o.d) { this.groups[g] = this.groups[g].filter((y) => y !== o.d); this.refreshGroups(o.d); this.syncEtc(); return { out: 'Suppression de l\'utilisateur ' + o.d + ' du groupe ' + g }; }
    return { err: 'Utilisation : gpasswd -a UTILISATEUR GROUPE | gpasswd -d UTILISATEUR GROUPE', code: 2 };
  };
  P.c_id = function (a) {
    const { o, rest } = opts(a); const u = rest[0] || this.user; const x = this.users[u];
    if (!x) return { err: 'id: « ' + u + ' » : utilisateur inexistant', code: 1 };
    const gs = this.userGroups(u);
    if (o.u) return { out: o.n ? u : String(x.uid) }; if (o.g) return { out: o.n ? gs[0] : String(this.gid(gs[0])) };
    if (o.G) return { out: o.n ? gs.join(' ') : gs.map((g) => this.gid(g)).join(' ') };
    return { out: 'uid=' + x.uid + '(' + u + ') gid=' + this.gid(gs[0]) + '(' + gs[0] + ') groupes=' + gs.map((g) => this.gid(g) + '(' + g + ')').join(',') };
  };
  P.c_groups = function (a) { const u = a[0] || this.user; return this.users[u] ? { out: (a[0] ? u + ' : ' : '') + this.userGroups(u).join(' ') } : { err: 'groups: « ' + u + ' » : utilisateur inexistant' }; };
  P.c_getent = function (a) {
    const [db, key] = a; const src = { passwd: '/etc/passwd', group: '/etc/group', shadow: '/etc/shadow', hosts: '/etc/hosts' }[db];
    if (!src) return { err: 'Base de données inconnue : ' + (db || ''), code: 1 };
    if (db === 'shadow' && this.user !== 'root') return { out: '', code: 2 };
    let lines = (this.read(src) || '').split('\n').filter(Boolean);
    if (key) lines = lines.filter((l) => db === 'hosts' ? l.split(/\s+/).slice(1).indexOf(key) >= 0 : l.split(':')[0] === key);
    return { out: lines.join('\n'), code: lines.length ? 0 : 2 };
  };
  P.c_who = function () { return { out: 'etudiant pts/0        ' + TC.strftime('%F %R', this.now() - 1800) + ' (192.168.1.10)' + this.sys.sess.filter((s) => s.kind === 'ssh').map((s) => '\n' + this.user + ' pts/1        ' + TC.strftime('%F %R', this.now()) + ' (127.0.0.1)').join('') }; };
  P.c_w = function () { return { out: ' ' + TC.strftime('%T', this.now()) + ' up  1:02,  1 user,  load average: 0,00, 0,01, 0,00\nUTIL.    TTY      DE               LOGIN@   IDLE   JCPU   PCPU QUOI\netudiant pts/0    192.168.1.10     ' + TC.strftime('%R', this.now() - 1800) + '    0.00s  0.04s  0.00s w' }; };
  P.c_last = function () { return { out: 'etudiant pts/0        192.168.1.10     ' + TC.strftime('%a %b %e %R', this.now() - 1800) + '   still logged in\nreboot   system boot  6.1.0-28-amd64   ' + TC.strftime('%a %b %e %R', this.now() - 3600) + '   still running\n\nwtmp begins ' + TC.strftime('%a %b %e %T %Y', this.now() - 864000) }; };
  P.c_lastlog = function () { return { out: 'Utilisateur     Port     Venant de        Dernière connexion\nroot                                       **Jamais connecté**\netudiant         pts/0    192.168.1.10     ' + TC.strftime('%a %b %e %T +0100 %Y', this.now() - 1800) }; };

  /* ---------------- mots de passe ---------------- */
  B.passwd = function (a, ctx) {
    const { o, rest } = opts(a);
    const target = rest[0] || this.user;
    if (!this.users[target]) { ctx.err('passwd : l\'utilisateur « ' + target + ' » n\'existe pas\n'); return 1; }
    if (target !== this.user && this.user !== 'root') { ctx.err('passwd : Vous ne pouvez pas afficher ou modifier les informations de mot de passe pour ' + target + '.\n'); return 1; }
    const s = this.sys.shadow[target] || (this.sys.shadow[target] = { h: null });
    if (o.S) { ctx.out(target + ' ' + (s.locked ? 'L' : s.h ? 'P' : 'NP') + ' ' + TC.strftime('%m/%d/%Y', (s.last || 20420) * 86400) + ' 0 99999 7 -1\n'); return 0; }
    if (o.l || o.u || o.d) {
      if (this.user !== 'root') { ctx.err('passwd : Permission non accordée.\n'); return 1; }
      if (o.l) s.locked = true; if (o.u) { if (!s.h) { ctx.err('passwd : mot de passe vide : déverrouillage refusé\n'); return 3; } s.locked = false; } if (o.d) { s.h = null; s.locked = false; }
      this.syncEtc(); ctx.out('passwd : informations d\'expiration du mot de passe modifiées.\n'); return 0;
    }
    if (!ctx.interactive) { ctx.err('passwd : impossible de lire le mot de passe dans un script (utilise chpasswd)\n'); return 1; }
    const byRoot = this.user === 'root';
    if (!byRoot) { ctx.out('Changement du mot de passe pour ' + target + '.\n'); this.ask('Mot de passe actuel : ', 'passwd', { target, step: 'cur', byRoot }, true); }
    else this.ask('Nouveau mot de passe : ', 'passwd', { target, step: 'new', byRoot }, true);
    return 0;
  };
  P.ask_passwd = function (pw, d) {
    const fail = (m) => (m ? m + '\n' : '') + 'passwd : Erreur de manipulation du jeton d\'authentification\npasswd : mot de passe inchangé';
    if (d.step === 'cur') { if (!this.checkPassword(d.target, pw)) return fail('passwd : Échec de l\'authentification'.replace('passwd : Échec', 'Échec')); this.ask('Nouveau mot de passe : ', 'passwd', Object.assign({}, d, { step: 'new', cur: pw }), true); return ''; }
    if (d.step === 'new') {
      if (pw.length < 6) return 'MOT DE PASSE INCORRECT : Le mot de passe comporte moins de 6 caractères\n' + fail('');
      if (d.cur && pw === d.cur) return 'MOT DE PASSE INCORRECT : identique à l\'ancien\n' + fail('');
      this.ask('Retapez le nouveau mot de passe : ', 'passwd', Object.assign({}, d, { step: 'again', first: pw }), true); return '';
    }
    if (pw !== d.first) return 'Les mots de passe ne correspondent pas.\n' + fail('');
    this.setPassword(d.target, pw);
    this.log('passwd', 'pam_unix(passwd:chauthtok): password changed for ' + d.target, { file: 'auth.log', unit: 'passwd' });
    return 'passwd : le mot de passe a été mis à jour avec succès';
  };
  P.c_chpasswd = function (a, input) {
    if (this.user !== 'root') return { err: 'chpasswd : Permission non accordée.', code: 1 };
    const errs = [];
    (input || '').split('\n').filter((l) => l.trim()).forEach((l, i) => { const k = l.indexOf(':'); const u = l.slice(0, k), pw = l.slice(k + 1); if (k < 0 || !this.users[u]) errs.push('chpasswd : ligne ' + (i + 1) + ' : utilisateur « ' + u + ' » inexistant'); else this.setPassword(u, pw); });
    return { out: '', err: errs.join('\n') || undefined, code: errs.length ? 1 : 0 };
  };
  P.c_chage = function (a) {
    const { o, rest } = opts(a, ['M', 'm', 'W', 'E']); const u = rest[0];
    if (!this.users[u]) return { err: 'chage : l\'utilisateur « ' + u + ' » n\'existe pas' };
    if (o.l) { const s = this.sys.shadow[u] || {}; return { out: 'Dernière modification du mot de passe\t\t\t\t\t: ' + TC.strftime('%b %d, %Y', (s.last || 20420) * 86400) + '\nExpiration du mot de passe\t\t\t\t\t: jamais\nMot de passe inactif\t\t\t\t\t: jamais\nExpiration du compte\t\t\t\t\t\t: jamais\nNombre minimum de jours entre les changements de mot de passe\t\t: 0\nNombre maximum de jours entre les changements de mot de passe\t\t: ' + (s.max || 99999) + '\nNombre de jours d\'avertissement avant l\'expiration du mot de passe\t: 7' }; }
    if (this.user !== 'root') return { err: 'chage : Permission non accordée.' };
    if (o.M) (this.sys.shadow[u] || (this.sys.shadow[u] = {})).max = +o.M;
    return { out: '' };
  };

  /* ---------------- droits ---------------- */
  P.walk = function (n, fn) { fn(n); if (n.t === 'd') for (const k in n.ch) if (n.ch[k].t !== 'l') this.walk(n.ch[k], fn); };
  P.c_chmod = function (a) {
    const R = a.indexOf('-R') >= 0 || a.indexOf('--recursive') >= 0;
    const args = a.filter((x) => x !== '-R' && x !== '--recursive' && x !== '-v');
    const [m, ...paths] = args;
    if (!m || !paths.length) return { err: 'Utilisation : chmod [-R] MODE FICHIER (ex : chmod 750 script.sh, chmod u+x script.sh, chmod 2770 /srv/partage)' };
    const errs = [];
    const apply = (n) => {
      if (/^[0-7]{1,4}$/.test(m)) { const v = parseInt(m, 8); n.mode = m.length === 4 ? v : (v & 0o777) | (n.t === 'd' ? n.mode & 0o6000 : 0); return true; }
      for (const part of m.split(',')) {
        const mm = part.match(/^([ugoa]*)([+\-=])([rwxXst]*)$/); if (!mm) return false;
        const who = mm[1] || 'a'; const op = mm[2]; const ps = mm[3];
        for (const w of (who === 'a' ? 'ugo' : who)) {
          const sh = w === 'u' ? 6 : w === 'g' ? 3 : 0;
          let bits = ((ps.includes('r') ? 4 : 0) | (ps.includes('w') ? 2 : 0) | (ps.includes('x') || (ps.includes('X') && (n.t === 'd' || n.mode & 0o111)) ? 1 : 0)) << sh;
          if (ps.includes('s') && w === 'u') bits |= 0o4000; if (ps.includes('s') && w === 'g') bits |= 0o2000;
          if (ps.includes('t') && (w === 'o' || who === 'a' || !mm[1])) bits |= 0o1000;
          if (op === '+') n.mode |= bits; else if (op === '-') n.mode &= ~bits; else n.mode = (n.mode & ~((7 << sh) | (w === 'u' ? 0o4000 : w === 'g' ? 0o2000 : 0o1000))) | bits;
        }
      }
      return true;
    };
    for (const p of paths) {
      const n = this.node(p); if (!n) { errs.push('chmod: impossible d’accéder à \'' + p + '\': Aucun fichier ou dossier de ce type'); continue; }
      const targets = []; if (R) this.walk(n, (x) => targets.push(x)); else targets.push(n);
      for (const x of targets) {
        if (this.user !== 'root' && x.owner !== this.user) { errs.push('chmod: modification des droits de \'' + p + '\': Opération non permise'); break; }
        if (!apply(x)) return { err: 'chmod: mode incorrect : « ' + m + ' »' };
        if (this.user !== 'root' && x.mode & 0o2000 && x.t === 'f' && this.userGroups(this.user).indexOf(x.group) < 0) x.mode &= ~0o2000;
      }
    }
    return { out: '', err: errs.join('\n') || undefined, code: errs.length ? 1 : 0 };
  };
  P.c_chown = function (a) {
    const R = a.indexOf('-R') >= 0; const args = a.filter((x) => x !== '-R' && x !== '-v' && x !== '-h');
    const [spec, ...paths] = args; if (!spec || !paths.length) return { err: 'Utilisation : chown [-R] UTILISATEUR[:GROUPE] FICHIER' };
    let [u, g] = spec.split(/[:.]/);
    if (spec.endsWith(':') && u) g = this.primaryGroup(u);
    if (u && !this.users[u]) return { err: 'chown: utilisateur incorrect: « ' + spec + ' »' };
    if (g && !this.groups[g]) return { err: 'chown: groupe incorrect: « ' + spec + ' »' };
    const errs = [];
    for (const p of paths) {
      const n = this.node(p); if (!n) { errs.push('chown: impossible d’accéder à \'' + p + '\': Aucun fichier ou dossier de ce type'); continue; }
      const targets = []; if (R) this.walk(n, (x) => targets.push(x)); else targets.push(n);
      for (const x of targets) {
        if (this.user !== 'root' && (u && u !== x.owner || x.owner !== this.user || (g && this.userGroups(this.user).indexOf(g) < 0))) { errs.push('chown: modification du propriétaire de \'' + p + '\': Opération non permise' + (this.user !== 'root' ? ' (utilisez sudo)' : '')); break; }
        if (u) x.owner = u; if (g) x.group = g;
        if (x.t === 'f' && u) x.mode &= ~0o6000;
      }
    }
    return { out: '', err: errs.join('\n') || undefined, code: errs.length ? 1 : 0 };
  };
  P.c_chgrp = function (a) { const R = a.filter((x) => x === '-R'); const rest = a.filter((x) => x !== '-R'); return this.c_chown(R.concat([':' + rest[0]], rest.slice(1))); };
  B.umask = function (a, ctx) {
    const cur = this.umaskOf();
    if (!a.length) { ctx.out(cur.toString(8).padStart(4, '0') + '\n'); return 0; }
    if (a[0] === '-S') { const r = (b) => (b & 4 ? '' : 'r') + (b & 2 ? '' : 'w') + (b & 1 ? '' : 'x'); ctx.out('u=' + r((cur >> 6) & 7) + ',g=' + r((cur >> 3) & 7) + ',o=' + r(cur & 7) + '\n'); return 0; }
    if (!/^[0-7]{1,4}$/.test(a[0])) { ctx.err('bash: umask: ' + a[0] + ' : nombre octal hors plage\n'); return 1; }
    this.sys.umask[this.user] = parseInt(a[0], 8) & 0o777; return 0;
  };

  /* ---------------- aide et initialisation ---------------- */
  TC.HELP.push('Droits   : chmod (750, u+x, g+s, +t, -R) chown -R user:groupe chgrp umask stat id groups getent',
    'Comptes  : useradd -m -s /bin/bash -G grp · usermod -aG/-L/-U · userdel -r · groupadd · gpasswd -a · passwd [-l|-u|-S] · chpasswd',
    'Sudo     : sudo CMD · sudo -l · sudo -i · sudo -u USER · visudo [-c] [-f /etc/sudoers.d/FICHIER] · su - USER');
  TC.INIT.push((t, sys) => {
    sys.gids = Object.assign({}, GIDS);
    for (const g of Object.keys(GIDS)) if (!t.groups[g]) t.groups[g] = [];
    for (const u in t.users) { const x = t.users[u]; if (!x.shell) x.shell = u === 'www-data' ? '/usr/sbin/nologin' : '/bin/bash'; if (x.uid >= 1000 && sys.gids[u] == null) sys.gids[u] = x.uid; }
    sys.shadow = {};
    for (const u in t.users) sys.shadow[u] = { h: null, locked: false, last: 20420 };
    const pw = (u, p) => { const salt = enc(h32(u + 'sel'), 16); sys.shadow[u] = { h: pwHash(p, salt), salt, locked: false, last: 20420 }; };
    pw('root', LOGIN_ROOT); if (t.users.etudiant) pw('etudiant', LOGIN_ETU);
    if (t.users.etudiant) t.users.etudiant.gecos = 'Étudiant BTS CIEL,,,';
    if (!t.node('/etc/shadow')) t.put('/etc/shadow', '', 0o640, 'root', 'shadow');
    if (!t.node('/etc/sudoers')) t.put('/etc/sudoers', '#\n# Ce fichier DOIT être modifié avec la commande « visudo » en root.\n#\n# Préférez ajouter vos règles dans /etc/sudoers.d/ plutôt que de modifier ce fichier.\n#\nDefaults\tenv_reset\nDefaults\tmail_badpass\nDefaults\tsecure_path="/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"\nDefaults\tuse_pty\n\n# Privilèges de l\'utilisateur root\nroot\tALL=(ALL:ALL) ALL\n\n# Les membres du groupe sudo peuvent exécuter n\'importe quelle commande\n%sudo\tALL=(ALL:ALL) ALL\n\n# Voir sudoers(5) pour plus d\'informations sur la directive @include :\n@includedir /etc/sudoers.d\n', 0o440, 'root', 'root');
    if (!t.node('/etc/sudoers.d')) { t.mkdirs('/etc/sudoers.d', 0o750); t.put('/etc/sudoers.d/README', '#\n# Les fichiers de ce dossier sont lus par sudo (règle @includedir de /etc/sudoers).\n# Créez-les avec : sudo visudo -f /etc/sudoers.d/NOM   (droits 0440, root:root)\n# Les noms contenant un point ou finissant par ~ sont ignorés.\n#\n', 0o440, 'root', 'root'); }
    if (!t.node('/etc/profile')) t.put('/etc/profile', '# /etc/profile : configuration commune des shells de connexion\nif [ -d /etc/profile.d ]; then\n  for i in /etc/profile.d/*.sh; do\n    [ -r $i ] && . $i\n  done\nfi\n');
    if (!t.node('/var/log/auth.log')) t.put('/var/log/auth.log', '', 0o640, 'root', 'adm');
    t.syncEtc();
  });
  return TC;
});
