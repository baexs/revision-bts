/* =====================================================================
   Terminal Linux SIMULÉ (pas une vraie machine) : système de fichiers en
   mémoire, droits, utilisateurs, réseau, services, journaux, iptables.
   Le cœur (TermSim) est testable sous Node ; l'interface ne s'active que
   dans l'appli (window.LAB).
   ===================================================================== */
(function (root) {
  'use strict';
  /* ============================== cœur ============================== */
  function ip2n(s) { const p = String(s).split('.'); if (p.length !== 4 || p.some((x) => !/^\d{1,3}$/.test(x) || +x > 255)) return null; return p.reduce((a, x) => a * 256 + +x, 0) >>> 0; }
  function cidrIn(spec, ip) {
    if (!spec) return true;
    let neg = false; if (spec[0] === '!') { neg = true; spec = spec.slice(1); }
    const [a, l] = spec.split('/'); const len = l == null ? 32 : +l; const n = ip2n(a), x = ip2n(ip);
    if (n === null || x === null) return false;
    const m = len === 0 ? 0 : (0xffffffff << (32 - len)) >>> 0;
    const r = ((n & m) >>> 0) === ((x & m) >>> 0);
    return neg ? !r : r;
  }
  const SERVICES_PORTS = { ssh: 22, http: 80, https: 443, domain: 53, ftp: 21, smtp: 25, mqtt: 1883, 'secure-mqtt': 8883, mysql: 3306, ntp: 123 };

  const SSHD_DEFAULT = '# Configuration du serveur SSH (Debian 12). Voir sshd_config(5).\n' +
    '# Pour chaque option, c\'est la PREMIÈRE valeur trouvée qui s\'applique.\n\n' +
    'Include /etc/ssh/sshd_config.d/*.conf\n\n' +
    '#Port 22\n#AddressFamily any\n#ListenAddress 0.0.0.0\n\n' +
    '# Authentification :\n#LoginGraceTime 2m\n#PermitRootLogin prohibit-password\n#StrictModes yes\n#MaxAuthTries 6\n#MaxSessions 10\n\n' +
    '#PubkeyAuthentication yes\n#AuthorizedKeysFile\t.ssh/authorized_keys .ssh/authorized_keys2\n\n' +
    '# Mots de passe autorisés (passer à no une fois les clés installées)\n#PasswordAuthentication yes\n#PermitEmptyPasswords no\n\n' +
    'KbdInteractiveAuthentication no\nUsePAM yes\nX11Forwarding yes\nPrintMotd no\n\n' +
    'AcceptEnv LANG LC_*\nSubsystem\tsftp\t/usr/lib/openssh/sftp-server\n';
  function initialFS() {
    const f = (content, mode, owner, group) => ({ t: 'f', mode: mode || 0o644, owner: owner || 'root', group: group || owner || 'root', c: content || '' });
    const d = (children, mode, owner, group) => ({ t: 'd', mode: mode || 0o755, owner: owner || 'root', group: group || owner || 'root', ch: children || {} });
    const auth = [];
    const ips = ['203.0.113.45', '198.51.100.7', '203.0.113.45', '192.168.1.50', '203.0.113.45', '45.33.12.9', '198.51.100.7'];
    ips.forEach((ip, i) => {
      if (ip === '192.168.1.50') auth.push('Dec  2 08:1' + i + ':02 srv-ciel sshd[12' + i + ']: Accepted publickey for etudiant from ' + ip + ' port 5122' + i + ' ssh2');
      else auth.push('Dec  2 0' + (i + 1) + ':0' + i + ':4' + i + ' srv-ciel sshd[13' + i + ']: Failed password for root from ' + ip + ' port 4' + (4000 + i) + ' ssh2');
    });
    auth.push('Dec  2 09:30:11 srv-ciel sudo:  etudiant : TTY=pts/0 ; PWD=/home/etudiant ; USER=root ; COMMAND=/usr/bin/apt update');
    auth.push('Dec  2 10:02:59 srv-ciel sshd[1402]: Failed password for invalid user admin from 45.33.12.9 port 50110 ssh2');
    return d({
      home: d({ etudiant: d({
        'notes.txt': f('Penser à sauvegarder la config du switch.\nVLAN 10 = ADMIN, VLAN 20 = INFO\n', 0o644, 'etudiant'),
        'mesures.csv': f('date;capteur;valeur\n2026-12-01 08:00;T1;21.5\n2026-12-01 09:00;T1;23.1\n2026-12-01 08:00;T2;19.0\n2026-12-01 10:00;T1;24.8\n', 0o644, 'etudiant'),
        'script.sh': f('#!/bin/bash\necho "Sauvegarde de /etc"\ntar czf /tmp/etc.tgz /etc\n', 0o644, 'etudiant'),
      }, 0o755, 'etudiant') }),
      etc: d({
        hostname: f('srv-ciel\n'), hosts: f('127.0.0.1\tlocalhost\n192.168.1.20\tsrv-ciel\n192.168.1.1\tpasserelle\n192.168.1.10\tpc-admin\n'),
        passwd: f(''), group: f(''), 'resolv.conf': f('nameserver 192.168.1.1\n'),
        ssh: d({ sshd_config: f(SSHD_DEFAULT), 'sshd_config.d': d({}), ssh_config: f('Host *\n    SendEnv LANG LC_*\n    HashKnownHosts yes\n') }),
        apache2: d({ 'apache2.conf': f('ServerRoot "/etc/apache2"\nListen 80\n') }),
      }),
      var: d({ log: d({ 'auth.log': f(auth.join('\n') + '\n', 0o640, 'root', 'adm'), syslog: f('Dec  2 08:00:01 srv-ciel systemd[1]: Started Daily apt download activities.\nDec  2 08:05:12 srv-ciel kernel: [UFW BLOCK] IN=eth0 SRC=203.0.113.45 DST=192.168.1.20 PROTO=TCP DPT=23\n', 0o640, 'root', 'adm') }),
        www: d({ html: d({ 'index.html': f('<h1>Serveur du labo</h1>\n', 0o644, 'root') }) }) }),
      tmp: d({}, 0o1777), root: d({}, 0o700),
    });
  }

  class TermSim {
    constructor() {
      this.fs = initialFS();
      this.users = { root: { uid: 0, home: '/root', groups: ['root'] }, etudiant: { uid: 1000, home: '/home/etudiant', groups: ['etudiant', 'sudo', 'adm'] }, 'www-data': { uid: 33, home: '/var/www', groups: ['www-data'] } };
      this.groups = { root: [], sudo: ['etudiant'], adm: ['etudiant'], etudiant: [], 'www-data': [] };
      this.user = 'etudiant'; this.cwd = '/home/etudiant'; this.history = [];
      this.net = { ifaces: [{ name: 'lo', ip: '127.0.0.1', len: 8, mac: '00:00:00:00:00:00' }, { name: 'eth0', ip: '192.168.1.20', len: 24, mac: '52:54:00:12:34:56' }], gw: '192.168.1.1',
        reachable: ['192.168.1.1', '192.168.1.10', '192.168.1.50', '8.8.8.8', '1.1.1.1'], dns: { 'www.exemple.com': '93.184.216.34', 'passerelle': '192.168.1.1', 'pc-admin': '192.168.1.10' } };
      this.net.reachable.push('93.184.216.34');
      this.svc = { ssh: { active: true, enabled: true, port: 22 }, apache2: { active: false, enabled: false, port: 80 }, mosquitto: { active: false, enabled: false, port: 1883 }, cron: { active: true, enabled: true } };
      this.ipt = { filter: { INPUT: { policy: 'ACCEPT', rules: [] }, FORWARD: { policy: 'ACCEPT', rules: [] }, OUTPUT: { policy: 'ACCEPT', rules: [] } } };
      this.syncEtc();
    }
    /* ---------- chemins ---------- */
    abs(p) {
      if (!p) return this.cwd;
      if (p === '~' || p.startsWith('~/')) p = this.users[this.user].home + p.slice(1);
      const parts = (p.startsWith('/') ? p : this.cwd + '/' + p).split('/');
      const out = [];
      for (const x of parts) { if (!x || x === '.') continue; if (x === '..') out.pop(); else out.push(x); }
      return '/' + out.join('/');
    }
    node(p) { let n = this.fs; for (const x of this.abs(p).split('/').filter(Boolean)) { if (!n || n.t !== 'd' || !n.ch[x]) return null; n = n.ch[x]; } return n; }
    parent(p) { const a = this.abs(p); const i = a.lastIndexOf('/'); return { dir: this.node(a.slice(0, i) || '/'), name: a.slice(i + 1), path: a }; }
    can(n, what) {                                // what : 4 = r, 2 = w, 1 = x
      if (this.user === 'root') return true;
      const u = this.user; const inGroup = (this.users[u].groups || []).indexOf(n.group) >= 0;
      const bits = n.owner === u ? (n.mode >> 6) & 7 : inGroup ? (n.mode >> 3) & 7 : n.mode & 7;
      return (bits & what) === what;
    }
    syncEtc() {
      const e = this.fs.ch.etc.ch;
      e.passwd.c = Object.keys(this.users).map((u) => u + ':x:' + this.users[u].uid + ':' + this.users[u].uid + '::' + this.users[u].home + ':/bin/bash').join('\n') + '\n';
      e.group.c = Object.keys(this.groups).map((g) => g + ':x:' + (g === 'root' ? 0 : g === 'sudo' ? 27 : g === 'adm' ? 4 : 1000) + ':' + this.groups[g].join(',')).join('\n') + '\n';
    }
    prompt() { const home = this.users[this.user].home; const p = this.cwd === home ? '~' : this.cwd.startsWith(home + '/') ? '~' + this.cwd.slice(home.length) : this.cwd; return this.user + '@srv-ciel:' + p + (this.user === 'root' ? '# ' : '$ '); }

    /* ---------- exécution d'une ligne (tubes et redirections) ---------- */
    exec(line) {
      line = String(line || '').trim(); if (!line) return '';
      this.history.push(line);
      let redirect = null;
      const rm = line.match(/^(.*?)\s*(>>?)\s*(\S+)\s*$/);
      if (rm && !/^echo\s+".*>.*"$/.test(line)) { line = rm[1]; redirect = { append: rm[2] === '>>', file: rm[3] }; }
      const stages = splitPipes(line);
      let input = null, out = '';
      for (const st of stages) {
        const r = this.run(tokenize(st), input);
        if (r.err) return r.err + (r.out ? '\n' + r.out : '');
        out = r.out; input = out;
      }
      if (redirect) {
        const w = this.writeFile(redirect.file, out ? out + '\n' : '', redirect.append);
        return w || '';
      }
      return out;
    }
    writeFile(path, text, append) {
      const { dir, name } = this.parent(path);
      if (!dir || dir.t !== 'd') return 'bash: ' + path + ': Aucun fichier ou dossier de ce type';
      const ex = dir.ch[name];
      if (ex) { if (ex.t === 'd') return 'bash: ' + path + ': est un dossier'; if (!this.can(ex, 2)) return 'bash: ' + path + ': Permission non accordée'; ex.c = append ? ex.c + text : text; return null; }
      if (!this.can(dir, 2)) return 'bash: ' + path + ': Permission non accordée';
      dir.ch[name] = { t: 'f', mode: 0o644, owner: this.user, group: this.user === 'root' ? 'root' : this.user, c: text }; return null;
    }
    run(a, input) {
      if (!a.length) return { out: '' };
      let cmd = a[0];
      if (cmd === 'sudo') {
        if (this.user !== 'root' && (this.users[this.user].groups || []).indexOf('sudo') < 0) return { err: this.user + " n'appartient pas au fichier sudoers." };
        const prev = this.user; this.user = 'root';
        try { return this.run(a.slice(1), input); } finally { this.user = prev; }
      }
      const fn = this['c_' + cmd.replace(/-/g, '_')];
      if (!fn) return { err: cmd + ' : commande introuvable (tapez « help »)' };
      try { return fn.call(this, a.slice(1), input); } catch (e) { return { err: cmd + ' : ' + e.message }; }
    }
    readArg(files, input, cmd) {
      if (!files.length) return { text: input || '' };
      let t = '';
      for (const f of files) {
        const n = this.node(f);
        if (!n) return { err: cmd + ': ' + f + ': Aucun fichier ou dossier de ce type' };
        if (n.t === 'd') return { err: cmd + ': ' + f + ': est un dossier' };
        if (!this.can(n, 4)) return { err: cmd + ': ' + f + ': Permission non accordée' };
        t += n.c;
      }
      return { text: t };
    }
    /* ---------- fichiers ---------- */
    c_pwd() { return { out: this.cwd }; }
    c_cd(a) { const p = this.abs(a[0] || '~'); const n = this.node(p); if (!n) return { err: 'cd: ' + a[0] + ': Aucun fichier ou dossier de ce type' }; if (n.t !== 'd') return { err: 'cd: ' + a[0] + ': N’est pas un dossier' }; if (!this.can(n, 1)) return { err: 'cd: ' + a[0] + ': Permission non accordée' }; this.cwd = p; return { out: '' }; }
    c_ls(a) {
      const flags = a.filter((x) => x[0] === '-').join(''); const paths = a.filter((x) => x[0] !== '-');
      const long = /l/.test(flags), all = /a/.test(flags);
      const out = [];
      for (const p of (paths.length ? paths : ['.'])) {
        const n = this.node(p); if (!n) return { err: 'ls: impossible d’accéder à \'' + p + '\': Aucun fichier ou dossier de ce type' };
        if (n.t === 'd' && !this.can(n, 4)) return { err: 'ls: impossible d’ouvrir le répertoire \'' + p + '\': Permission non accordée' };
        const entries = n.t === 'd' ? Object.keys(n.ch).sort().map((k) => [k, n.ch[k]]) : [[p.split('/').pop(), n]];
        if (all && n.t === 'd') entries.unshift(['..', n], ['.', n]);
        if (paths.length > 1) out.push(p + ':');
        if (long) { out.push('total ' + entries.length * 4); for (const [k, x] of entries) out.push(modeStr(x) + ' 1 ' + x.owner.padEnd(8) + ' ' + x.group.padEnd(8) + ' ' + String(x.t === 'd' ? 4096 : x.c.length).padStart(5) + ' déc.  2 09:12 ' + k); }
        else out.push(entries.map(([k, x]) => k + (x.t === 'd' ? '/' : '')).join('  '));
      }
      return { out: out.join('\n') };
    }
    c_cat(a, input) { const r = this.readArg(a.filter((x) => x[0] !== '-'), input, 'cat'); return r.err ? { err: r.err } : { out: r.text.replace(/\n$/, '') }; }
    c_echo(a) { return { out: a.join(' ').replace(/^["']|["']$/g, '') }; }
    c_mkdir(a) {
      const p = a.indexOf('-p') >= 0; const paths = a.filter((x) => x !== '-p');
      for (const path of paths) {
        if (p) { let cur = ''; for (const part of this.abs(path).split('/').filter(Boolean)) { cur += '/' + part; if (!this.node(cur)) { const r = this.c_mkdir([cur]); if (r.err) return r; } } continue; }
        const { dir, name } = this.parent(path);
        if (!dir) return { err: 'mkdir: impossible de créer le répertoire « ' + path + ' »: Aucun fichier ou dossier de ce type' };
        if (dir.ch[name]) return { err: 'mkdir: impossible de créer le répertoire « ' + path + ' »: Le fichier existe' };
        if (!this.can(dir, 2)) return { err: 'mkdir: impossible de créer le répertoire « ' + path + ' »: Permission non accordée' };
        dir.ch[name] = { t: 'd', mode: 0o755, owner: this.user, group: this.user === 'root' ? 'root' : this.user, ch: {} };
      }
      return { out: '' };
    }
    c_touch(a) { for (const p of a) { if (!this.node(p)) { const w = this.writeFile(p, '', false); if (w) return { err: w.replace('bash', 'touch') }; } } return { out: '' }; }
    c_rm(a) {
      const rec = a.some((x) => /^-\w*r/.test(x)); const paths = a.filter((x) => x[0] !== '-');
      for (const p of paths) {
        const { dir, name } = this.parent(p); const n = dir && dir.ch[name];
        if (!n) return { err: 'rm: impossible de supprimer \'' + p + '\': Aucun fichier ou dossier de ce type' };
        if (n.t === 'd' && !rec) return { err: 'rm: impossible de supprimer \'' + p + '\': est un dossier (utilisez rm -r)' };
        if (!this.can(dir, 2)) return { err: 'rm: impossible de supprimer \'' + p + '\': Permission non accordée' };
        delete dir.ch[name];
      }
      return { out: '' };
    }
    c_cp(a) { const [s, d] = a.filter((x) => x[0] !== '-'); const n = this.node(s); if (!n || n.t !== 'f') return { err: 'cp: impossible d’évaluer \'' + s + '\'' }; const dn = this.node(d); const target = dn && dn.t === 'd' ? d + '/' + s.split('/').pop() : d; const w = this.writeFile(target, n.c, false); return w ? { err: w } : { out: '' }; }
    c_mv(a) { const r = this.c_cp(a); if (r.err) return r; return this.c_rm([a.filter((x) => x[0] !== '-')[0]]); }
    c_grep(a, input) {
      const fl = a.filter((x) => /^-[a-zA-Z]+$/.test(x)).join(''); const rest = a.filter((x) => !/^-[a-zA-Z]+$/.test(x));
      const pat = rest[0]; if (pat == null) return { err: 'Utilisation : grep [-i -n -v -c] MOTIF [FICHIER]' };
      const r = this.readArg(rest.slice(1), input, 'grep'); if (r.err) return { err: r.err };
      let re; try { re = new RegExp(pat, /i/.test(fl) ? 'i' : ''); } catch (e) { re = new RegExp(pat.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), /i/.test(fl) ? 'i' : ''); }
      const lines = r.text.split('\n').filter((l, i, arr) => !(i === arr.length - 1 && l === ''));
      const hits = []; lines.forEach((l, i) => { if (re.test(l) !== /v/.test(fl)) hits.push(/n/.test(fl) ? (i + 1) + ':' + l : l); });
      return { out: /c/.test(fl) ? String(hits.length) : hits.join('\n') };
    }
    c_head(a, input) { const n = a[0] === '-n' ? +a[1] : 10; const r = this.readArg(a.filter((x, i) => x[0] !== '-' && !(a[i - 1] === '-n')), input, 'head'); return r.err ? { err: r.err } : { out: r.text.split('\n').slice(0, n).join('\n').replace(/\n$/, '') }; }
    c_tail(a, input) { const n = a[0] === '-n' ? +a[1] : 10; const r = this.readArg(a.filter((x, i) => x[0] !== '-' && !(a[i - 1] === '-n')), input, 'tail'); if (r.err) return { err: r.err }; const l = r.text.replace(/\n$/, '').split('\n'); return { out: l.slice(-n).join('\n') }; }
    c_wc(a, input) { const r = this.readArg(a.filter((x) => x[0] !== '-'), input, 'wc'); if (r.err) return { err: r.err }; const t = r.text; const lines = (t.match(/\n/g) || []).length + (t && !/\n$/.test(t) ? 1 : 0); return { out: a.indexOf('-l') >= 0 ? String(lines) : lines + ' ' + t.split(/\s+/).filter(Boolean).length + ' ' + t.length }; }
    c_sort(a, input) { const r = this.readArg(a.filter((x) => x[0] !== '-'), input, 'sort'); return r.err ? { err: r.err } : { out: r.text.replace(/\n$/, '').split('\n').sort().join('\n') }; }
    c_uniq(a, input) { const r = this.readArg(a.filter((x) => x[0] !== '-'), input, 'uniq'); if (r.err) return { err: r.err }; const l = r.text.replace(/\n$/, '').split('\n'); const out = []; const c = a.indexOf('-c') >= 0; let prev = null, n = 0; for (const x of l.concat([null])) { if (x === prev) { n++; continue; } if (prev !== null) out.push(c ? String(n).padStart(7) + ' ' + prev : prev); prev = x; n = 1; } return { out: out.join('\n') }; }
    c_cut(a, input) { const d = (a.find((x) => x.startsWith('-d')) || '-d\t').slice(2).replace(/^["']|["']$/g, '') || ' '; const f = +((a.find((x) => x.startsWith('-f')) || '-f1').slice(2)); const r = this.readArg(a.filter((x) => x[0] !== '-'), input, 'cut'); return r.err ? { err: r.err } : { out: r.text.replace(/\n$/, '').split('\n').map((l) => l.split(d)[f - 1] || '').join('\n') }; }
    c_awk() { return { err: 'awk n’est pas simulé : utilisez grep, cut, sort, uniq, wc.' }; }
    /* ---------- droits et comptes ---------- */
    c_chmod(a) {
      const [m, ...paths] = a.filter((x) => x !== '-R'); if (!m || !paths.length) return { err: 'Utilisation : chmod MODE FICHIER (ex : chmod 750 script.sh, chmod u+x script.sh)' };
      for (const p of paths) {
        const n = this.node(p); if (!n) return { err: 'chmod: impossible d’accéder à \'' + p + '\': Aucun fichier ou dossier de ce type' };
        if (this.user !== 'root' && n.owner !== this.user) return { err: 'chmod: modification des droits de \'' + p + '\': Opération non permise' };
        if (/^[0-7]{3,4}$/.test(m)) n.mode = parseInt(m, 8) & 0o7777;
        else {
          for (const part of m.split(',')) {
            const mm = part.match(/^([ugoa]*)([+\-=])([rwx]*)$/); if (!mm) return { err: 'chmod: mode incorrect : « ' + m + ' »' };
            const who = mm[1] || 'a'; const bits = (mm[3].includes('r') ? 4 : 0) | (mm[3].includes('w') ? 2 : 0) | (mm[3].includes('x') ? 1 : 0);
            for (const w of (who === 'a' ? 'ugo' : who)) {
              const sh = w === 'u' ? 6 : w === 'g' ? 3 : 0;
              if (mm[2] === '+') n.mode |= bits << sh; else if (mm[2] === '-') n.mode &= ~(bits << sh); else n.mode = (n.mode & ~(7 << sh)) | (bits << sh);
            }
          }
        }
      }
      return { out: '' };
    }
    c_chown(a) {
      const [spec, ...paths] = a.filter((x) => x !== '-R'); if (!spec || !paths.length) return { err: 'Utilisation : chown UTILISATEUR[:GROUPE] FICHIER' };
      if (this.user !== 'root') return { err: 'chown: modification du propriétaire de \'' + paths[0] + '\': Opération non permise (utilisez sudo)' };
      const [u, g] = spec.split(':');
      if (u && !this.users[u]) return { err: 'chown: utilisateur incorrect: « ' + u + ' »' };
      if (g && !this.groups[g]) return { err: 'chown: groupe incorrect: « ' + g + ' »' };
      for (const p of paths) { const n = this.node(p); if (!n) return { err: 'chown: impossible d’accéder à \'' + p + '\'' }; if (u) n.owner = u; if (g) n.group = g; }
      return { out: '' };
    }
    c_chgrp(a) { return this.c_chown([':' + a[0]].concat(a.slice(1))); }
    c_whoami() { return { out: this.user }; }
    c_id(a) { const u = a[0] || this.user; const x = this.users[u]; if (!x) return { err: 'id: « ' + u + ' » : utilisateur inexistant' }; return { out: 'uid=' + x.uid + '(' + u + ') gid=' + x.uid + '(' + x.groups[0] + ') groupes=' + x.groups.map((g) => g + '').join(',') }; }
    c_groups(a) { const u = a[0] || this.user; return this.users[u] ? { out: u + ' : ' + this.users[u].groups.join(' ') } : { err: 'groups: utilisateur inexistant' }; }
    c_useradd(a) {
      if (this.user !== 'root') return { err: 'useradd : Permission non accordée (utilisez sudo).' };
      const name = a[a.length - 1]; if (!name || name[0] === '-') return { err: 'Utilisation : useradd [-m] [-G groupe] NOM' };
      if (this.users[name]) return { err: 'useradd : l’utilisateur « ' + name + ' » existe déjà' };
      const gi = a.indexOf('-G'); const extra = gi >= 0 ? a[gi + 1].split(',') : [];
      for (const g of extra) if (!this.groups[g]) return { err: 'useradd : le groupe « ' + g + ' » n’existe pas' };
      const uid = 1000 + Object.keys(this.users).length;
      this.users[name] = { uid, home: '/home/' + name, groups: [name].concat(extra) }; this.groups[name] = [];
      for (const g of extra) this.groups[g].push(name);
      if (a.indexOf('-m') >= 0) this.fs.ch.home.ch[name] = { t: 'd', mode: 0o755, owner: name, group: name, ch: {} };
      this.syncEtc(); return { out: '' };
    }
    c_adduser(a) { return this.c_useradd(['-m', a[0]]); }
    c_groupadd(a) { if (this.user !== 'root') return { err: 'groupadd : Permission non accordée (utilisez sudo).' }; if (this.groups[a[0]]) return { err: 'groupadd : le groupe « ' + a[0] + ' » existe déjà' }; this.groups[a[0]] = []; this.syncEtc(); return { out: '' }; }
    c_usermod(a) {
      if (this.user !== 'root') return { err: 'usermod : Permission non accordée (utilisez sudo).' };
      const u = a[a.length - 1]; if (!this.users[u]) return { err: 'usermod : l’utilisateur « ' + u + ' » n’existe pas' };
      const gi = a.findIndex((x) => /^-a?G$/.test(x) || x === '-aG'); if (gi < 0) return { err: 'Utilisation : usermod -aG GROUPE UTILISATEUR' };
      const append = a[gi] === '-aG' || a.indexOf('-a') >= 0;
      const gs = a[gi + 1].split(',');
      for (const g of gs) if (!this.groups[g]) return { err: 'usermod : le groupe « ' + g + ' » n’existe pas' };
      const x = this.users[u];
      if (!append) { for (const g of x.groups.slice(1)) this.groups[g] = (this.groups[g] || []).filter((y) => y !== u); x.groups = [x.groups[0]]; }
      for (const g of gs) { if (x.groups.indexOf(g) < 0) x.groups.push(g); if (this.groups[g].indexOf(u) < 0) this.groups[g].push(u); }
      this.syncEtc(); return { out: '' };
    }
    c_passwd() { return { out: 'passwd : mot de passe mis à jour avec succès (simulation)' }; }
    c_su(a) { const u = a.filter((x) => x !== '-')[0] || 'root'; if (!this.users[u]) return { err: 'su : l’utilisateur ' + u + ' n’existe pas' }; this.user = u; this.cwd = this.users[u].home; return { out: '' }; }
    c_exit() { if (this.user !== 'etudiant') { this.user = 'etudiant'; this.cwd = '/home/etudiant'; return { out: 'déconnexion' }; } return { out: '(dernière session : rien à fermer)' }; }
    /* ---------- réseau ---------- */
    c_ip(a) {
      const o = a[0] || '';
      if (/^a(d(dr?)?)?$/.test(o)) return { out: this.net.ifaces.map((i, k) => (k + 1) + ': ' + i.name + ': <' + (i.name === 'lo' ? 'LOOPBACK' : 'BROADCAST,MULTICAST') + ',UP,LOWER_UP> mtu ' + (i.name === 'lo' ? 65536 : 1500) + ' state UP\n    link/' + (i.name === 'lo' ? 'loopback' : 'ether') + ' ' + i.mac + '\n    inet ' + i.ip + '/' + i.len + (i.name === 'lo' ? ' scope host lo' : ' brd 192.168.1.255 scope global ' + i.name)).join('\n') };
      if (/^r(o(u(te?)?)?)?$/.test(o)) return { out: 'default via ' + this.net.gw + ' dev eth0 proto static\n192.168.1.0/24 dev eth0 proto kernel scope link src 192.168.1.20' };
      if (/^l(i(nk?)?)?$/.test(o)) return { out: '1: lo: <LOOPBACK,UP> state UNKNOWN\n2: eth0: <BROADCAST,MULTICAST,UP> state UP' };
      return { err: 'Utilisation : ip a | ip route | ip link' };
    }
    c_ifconfig() { return { err: 'ifconfig : commande introuvable (obsolète, remplacée par « ip a »)' }; }
    c_hostname() { return { out: 'srv-ciel' }; }
    resolve(h) { if (ip2n(h) !== null) return h; const hosts = this.node('/etc/hosts').c.split('\n').map((l) => l.trim().split(/\s+/)); const hit = hosts.find((x) => x[1] === h); if (hit) return hit[0]; return this.net.dns[h] || null; }
    c_ping(a) {
      let n = 4; const ci = a.indexOf('-c'); if (ci >= 0) n = Math.max(1, Math.min(10, +a[ci + 1] || 4));
      const host = a.filter((x, i) => x[0] !== '-' && a[i - 1] !== '-c').pop(); if (!host) return { err: 'ping : destination manquante' };
      const ip = this.resolve(host); if (!ip) return { err: 'ping: ' + host + ': Nom ou service inconnu' };
      const head = 'PING ' + host + ' (' + ip + ') 56(84) bytes of data.';
      const outRes = this.filter('OUTPUT', { proto: 'icmp', src: '192.168.1.20', dst: ip, oif: 'eth0', state: 'NEW', icmp: 'echo-request' });
      if (!outRes.accept) return { out: head + '\nping: sendmsg: Opération non permise\n↳ Labo : la chaîne OUTPUT d’iptables bloque l’envoi (' + outRes.why + ')' };
      const reach = ip === '127.0.0.1' || ip === '192.168.1.20' || this.net.reachable.indexOf(ip) >= 0;
      const inRes = this.filter('INPUT', { proto: 'icmp', src: ip, dst: '192.168.1.20', iif: ip === '127.0.0.1' ? 'lo' : 'eth0', state: 'ESTABLISHED', icmp: 'echo-reply' });
      const ok = reach && inRes.accept;
      let out = head + '\n';
      if (ok) for (let i = 1; i <= n; i++) out += '64 bytes from ' + ip + ': icmp_seq=' + i + ' ttl=' + (ip === '127.0.0.1' ? 64 : 63) + ' time=' + (ip.startsWith('192.168') ? '0.4' : '12.8') + ' ms\n';
      out += '\n--- ' + host + ' ping statistics ---\n' + n + ' packets transmitted, ' + (ok ? n : 0) + ' received, ' + (ok ? 0 : 100) + '% packet loss';
      if (!ok) out += '\n↳ Labo : ' + (!reach ? 'aucune machine ne répond à cette adresse dans le réseau simulé' : 'la réponse est bloquée par la chaîne INPUT (' + inRes.why + ')');
      return { out };
    }
    c_ss(a) {
      const l = Object.keys(this.svc).filter((k) => this.svc[k].active && this.svc[k].port);
      return { out: 'State   Recv-Q  Send-Q  Local Address:Port   Peer Address:Port  Process\n' + l.map((k) => 'LISTEN  0       128     0.0.0.0:' + String(this.svc[k].port).padEnd(13) + '0.0.0.0:*          ' + (a.join('').includes('p') ? 'users:(("' + (k === 'apache2' ? 'apache2' : k === 'ssh' ? 'sshd' : k) + '"))' : '')).join('\n') };
    }
    c_netstat(a) { return this.c_ss(a); }
    /* ---------- services ---------- */
    c_systemctl(a) {
      const [act, raw] = a; const name = (raw || '').replace(/\.service$/, '');
      if (!act) return { err: 'Utilisation : systemctl status|start|stop|restart|enable|disable SERVICE' };
      if (act === 'list-units' || act === '--type=service') return { out: Object.keys(this.svc).map((k) => (k + '.service').padEnd(22) + (this.svc[k].active ? 'active   running' : 'inactive dead')).join('\n') };
      const s = this.svc[name]; if (!s) return { err: 'Unit ' + raw + '.service could not be found.' };
      if (act === 'status') return { out: '● ' + name + '.service\n     Loaded: loaded (/lib/systemd/system/' + name + '.service; ' + (s.enabled ? 'enabled' : 'disabled') + ')\n     Active: ' + (s.active ? 'active (running) since Wed 2026-12-02 08:00:01' : 'inactive (dead)') };
      if (this.user !== 'root') return { err: 'Failed to ' + act + ' ' + name + '.service: Access denied (utilisez sudo)' };
      if (act === 'start') s.active = true; else if (act === 'stop') s.active = false; else if (act === 'restart' || act === 'reload') s.active = true;
      else if (act === 'enable') { s.enabled = true; return { out: 'Created symlink /etc/systemd/system/multi-user.target.wants/' + name + '.service → /lib/systemd/system/' + name + '.service.' }; }
      else if (act === 'disable') { s.enabled = false; return { out: 'Removed /etc/systemd/system/multi-user.target.wants/' + name + '.service.' }; }
      else return { err: 'Action inconnue : ' + act };
      return { out: '' };
    }
    c_journalctl(a) { const u = a[a.indexOf('-u') + 1]; if (u === 'ssh' || u === 'sshd') return { out: this.node('/var/log/auth.log').c.split('\n').filter((l) => /sshd/.test(l)).join('\n') }; return { out: this.node('/var/log/syslog').c.trim() }; }
    c_apt() { return { out: 'Lecture des listes de paquets... Fait\n(Simulation : aucun paquet n’est réellement installé.)' }; }
    c_history() { return { out: this.history.map((h, i) => String(i + 1).padStart(5) + '  ' + h).join('\n') }; }
    c_clear() { return { out: '\f' }; }
    c_man(a) { return { out: 'Manuel simulé : tapez « help » pour la liste des commandes. (' + (a[0] || '') + ')' }; }
    c_help() {
      return { out: 'Terminal Linux SIMULÉ du labo (Debian), utilisateur « etudiant » membre de sudo.\n' +
        'Fichiers : pwd ls [-la] cd cat echo mkdir [-p] touch rm [-r] cp mv\n' +
        'Texte    : grep [-i -n -v -c] head tail wc [-l] sort uniq [-c] cut -d -f   (tubes « | » et redirections « > », « >> »)\n' +
        'Droits   : chmod (750, u+x…) chown user:groupe chgrp id groups whoami sudo su\n' +
        'Comptes  : useradd [-m] [-G groupe] groupadd usermod -aG passwd\n' +
        'Réseau   : ip a | ip route | ping [-c N] | ss -tlnp\n' +
        'Services : systemctl status|start|stop|enable SERVICE (ssh, apache2, mosquitto) · journalctl -u ssh\n' +
        'Pare-feu : iptables -L -n -v --line-numbers · -A · -I · -D · -P · -F · -S\n' +
        '           paquet CHAÎNE PROTO SOURCE DESTINATION [PORT] [ÉTAT]   → tester une règle\n' +
        '           ex : paquet INPUT tcp 203.0.113.9 192.168.1.20 22 NEW' };
    }

    /* ============================== iptables ============================== */
    c_iptables(a) {
      if (this.user !== 'root') return { err: 'iptables v1.8.9 (nf_tables): Permission denied (you must be root) → utilisez sudo' };
      const T = this.ipt.filter;
      const opt = (k) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : undefined; };
      if (a.indexOf('-t') >= 0 && opt('-t') !== 'filter') return { err: 'Le labo ne simule que la table filter (et le NAT est vu dans le simulateur réseau).' };
      const chainArg = (k) => { const c = opt(k); if (c && !T[c]) return { bad: 'iptables: Chain \'' + c + '\' does not exist' }; return { c }; };
      if (a.indexOf('-L') >= 0 || a.indexOf('-nL') >= 0 || a.indexOf('-vnL') >= 0 || a.indexOf('-nvL') >= 0) {
        const c = opt('-L'); const chains = c && T[c] ? [c] : Object.keys(T);
        const ln = a.indexOf('--line-numbers') >= 0; const v = a.some((x) => /^-\w*v/.test(x));
        return { out: chains.map((ch) => 'Chain ' + ch + ' (policy ' + T[ch].policy + (v ? ' 0 packets, 0 bytes' : '') + ')\n' + (ln ? 'num  ' : '') + (v ? 'pkts bytes ' : '') + 'target     prot opt in     out     source               destination\n' +
          T[ch].rules.map((r, i) => (ln ? String(i + 1).padEnd(5) : '') + (v ? String(r.hits || 0).padStart(4) + '     0 ' : '') + r.target.padEnd(11) + (r.proto || 'all').padEnd(5) + '--  ' + (r.iif || '*').padEnd(7) + (r.oif || '*').padEnd(8) + (r.src || '0.0.0.0/0').padEnd(21) + (r.dst || '0.0.0.0/0') + (r.dport ? '  ' + r.proto + ' dpt:' + r.dport : '') + (r.state ? '  state ' + r.state.join(',') : '') + (r.icmp ? '  icmptype ' + r.icmp : '')).join('\n')).join('\n\n') };
      }
      if (a.indexOf('-S') >= 0) {
        const out = [];
        for (const ch of Object.keys(T)) { out.push('-P ' + ch + ' ' + T[ch].policy); for (const r of T[ch].rules) out.push(ruleSpec(ch, r)); }
        return { out: out.join('\n') };
      }
      if (a.indexOf('-P') >= 0) {
        const i = a.indexOf('-P'); const ch = a[i + 1], pol = a[i + 2];
        if (!T[ch]) return { err: 'iptables: Bad built-in chain name.' };
        if (['ACCEPT', 'DROP'].indexOf(pol) < 0) return { err: 'iptables: Bad policy name. (ACCEPT ou DROP)' };
        T[ch].policy = pol; return { out: '' };
      }
      if (a.indexOf('-F') >= 0) { const c = opt('-F'); if (c && T[c]) T[c].rules = []; else if (c && c[0] !== '-') return { err: 'iptables: No chain/target/match by that name.' }; else for (const ch in T) T[ch].rules = []; return { out: '' }; }
      if (a.indexOf('-D') >= 0) {
        const i = a.indexOf('-D'); const ch = a[i + 1]; if (!T[ch]) return { err: 'iptables: Bad built-in chain name.' };
        if (/^\d+$/.test(a[i + 2] || '')) { const k = +a[i + 2] - 1; if (!T[ch].rules[k]) return { err: 'iptables: Index of deletion too big.' }; T[ch].rules.splice(k, 1); return { out: '' }; }
        const r = parseRule(a); if (r.err) return r; const s = ruleSpec(ch, r.rule);
        const k = T[ch].rules.findIndex((x) => ruleSpec(ch, x) === s); if (k < 0) return { err: 'iptables: Bad rule (does a matching rule exist in that chain?).' };
        T[ch].rules.splice(k, 1); return { out: '' };
      }
      const add = a.indexOf('-A') >= 0 ? '-A' : a.indexOf('-I') >= 0 ? '-I' : null;
      if (!add) return { err: 'iptables : option manquante (-L, -A, -I, -D, -P, -F, -S). Exemple : iptables -A INPUT -p tcp --dport 22 -j ACCEPT' };
      const ca = chainArg(add); if (ca.bad) return { err: ca.bad };
      const r = parseRule(a); if (r.err) return r;
      if (add === '-A') T[ca.c].rules.push(r.rule);
      else { const i = a.indexOf('-I'); const pos = /^\d+$/.test(a[i + 2] || '') ? +a[i + 2] - 1 : 0; T[ca.c].rules.splice(pos, 0, r.rule); }
      return { out: '' };
    }
    // décision pour un paquet : { accept, why, rule }
    filter(chain, p) {
      const C = this.ipt.filter[chain];
      for (let i = 0; i < C.rules.length; i++) {
        const r = C.rules[i];
        if (r.proto && r.proto !== 'all' && r.proto !== p.proto) continue;
        if (r.src && !cidrIn(r.src, p.src)) continue;
        if (r.dst && !cidrIn(r.dst, p.dst)) continue;
        if (r.iif && r.iif !== p.iif) continue;
        if (r.oif && r.oif !== p.oif) continue;
        if (r.dport && +r.dport !== +p.dport) continue;
        if (r.sport && +r.sport !== +p.sport) continue;
        if (r.state && r.state.indexOf(p.state || 'NEW') < 0) continue;
        if (r.icmp && r.icmp !== p.icmp) continue;
        if (r.target === 'LOG') continue;
        r.hits = (r.hits || 0) + 1;
        return { accept: r.target === 'ACCEPT', why: 'règle ' + (i + 1) + ' : ' + ruleSpec(chain, r), rule: i + 1 };
      }
      return { accept: C.policy === 'ACCEPT', why: 'aucune règle ne correspond → politique par défaut ' + C.policy, rule: 0 };
    }
    // « paquet » : tester une règle à la main
    c_paquet(a) {
      const [chain, proto, src, dst, port, state] = a;
      if (!this.ipt.filter[chain] || !proto || !src || !dst) return { err: 'Utilisation : paquet CHAÎNE PROTO SOURCE DESTINATION [PORT] [ÉTAT]\nex : paquet INPUT tcp 203.0.113.9 192.168.1.20 22 NEW' };
      const iif = chain !== 'OUTPUT' ? (src.startsWith('127.') ? 'lo' : chain === 'FORWARD' && /^192\.168\.10\./.test(src) ? 'eth1' : 'eth0') : undefined;
      const oif = chain !== 'INPUT' ? (chain === 'FORWARD' && /^192\.168\.10\./.test(dst) ? 'eth1' : 'eth0') : undefined;
      const r = this.filter(chain, { proto, src, dst, dport: port, iif, oif, state: state || 'NEW', icmp: proto === 'icmp' ? 'echo-request' : undefined });
      return { out: (r.accept ? 'ACCEPTÉ' : 'REFUSÉ') + ' par ' + chain + ' — ' + r.why };
    }
    snapshot() { return JSON.parse(JSON.stringify({ fs: this.fs, users: this.users, groups: this.groups, svc: this.svc, ipt: this.ipt, cwd: this.cwd, history: this.history.slice(-100) })); }
    restore(s) { if (!s) return; Object.assign(this, JSON.parse(JSON.stringify(s))); this.user = 'etudiant'; }
  }
  function parseRule(a) {
    const r = { target: null };
    for (let i = 0; i < a.length; i++) {
      const k = a[i], v = a[i + 1];
      if (k === '-A' || k === '-I' || k === '-D') { i++; if (k === '-I' && /^\d+$/.test(a[i + 1] || '')) i++; continue; }
      if (k === '-p' || k === '--protocol') { if (['tcp', 'udp', 'icmp', 'all'].indexOf(v) < 0) return { err: 'iptables v1.8.9: unknown protocol "' + v + '"' }; r.proto = v; i++; }
      else if (k === '-s' || k === '--source') { if (!/^!?\d+\.\d+\.\d+\.\d+(\/\d+)?$/.test(v || '')) return { err: 'iptables v1.8.9: host/network `' + v + '\' not found' }; r.src = v; i++; }
      else if (k === '-d' || k === '--destination') { if (!/^!?\d+\.\d+\.\d+\.\d+(\/\d+)?$/.test(v || '')) return { err: 'iptables v1.8.9: host/network `' + v + '\' not found' }; r.dst = v; i++; }
      else if (k === '-i' || k === '--in-interface') { r.iif = v; i++; }
      else if (k === '-o' || k === '--out-interface') { r.oif = v; i++; }
      else if (k === '--dport' || k === '--destination-port') { if (!r.proto || r.proto === 'all' || r.proto === 'icmp') return { err: 'iptables v1.8.9: unknown option "--dport" (précisez -p tcp ou -p udp AVANT --dport)' }; const p = /^\d+$/.test(v) ? +v : SERVICES_PORTS[v]; if (!p) return { err: 'iptables v1.8.9: invalid port/service `' + v + '\' specified' }; r.dport = p; i++; }
      else if (k === '--sport' || k === '--source-port') { r.sport = /^\d+$/.test(v) ? +v : SERVICES_PORTS[v]; i++; }
      else if (k === '-m') { i++; }
      else if (k === '--state' || k === '--ctstate') { r.state = v.split(',').map((x) => x.toUpperCase()); i++; }
      else if (k === '--icmp-type') { r.icmp = v === '8' ? 'echo-request' : v === '0' ? 'echo-reply' : v; i++; }
      else if (k === '-j' || k === '--jump') { if (['ACCEPT', 'DROP', 'REJECT', 'LOG'].indexOf(v) < 0) return { err: 'iptables v1.8.9: Couldn\'t load target `' + v + '\'' }; r.target = v === 'REJECT' ? 'DROP' : v; r.targetName = v; i++; }
      else if (k === '--line-numbers' || /^\d+$/.test(k)) { /* ignoré */ }
      else if (k === 'iptables' || k === 'sudo') { /* ignoré */ }
      else if (/^(INPUT|OUTPUT|FORWARD)$/.test(k)) { /* nom de chaîne déjà traité */ }
      else return { err: 'iptables v1.8.9: unknown option "' + k + '"' };
    }
    if (!r.target) return { err: 'iptables : il manque la cible (-j ACCEPT, -j DROP, -j REJECT)' };
    return { rule: r };
  }
  function ruleSpec(ch, r) {
    return '-A ' + ch + (r.iif ? ' -i ' + r.iif : '') + (r.oif ? ' -o ' + r.oif : '') + (r.src ? ' -s ' + r.src : '') + (r.dst ? ' -d ' + r.dst : '') + (r.proto ? ' -p ' + r.proto : '') + (r.state ? ' -m state --state ' + r.state.join(',') : '') + (r.icmp ? ' --icmp-type ' + r.icmp : '') + (r.sport ? ' --sport ' + r.sport : '') + (r.dport ? ' --dport ' + r.dport : '') + ' -j ' + (r.targetName || r.target);
  }
  function modeStr(n) {
    const t = n.t === 'd' ? 'd' : '-'; let s = t;
    for (const sh of [6, 3, 0]) { const b = (n.mode >> sh) & 7; s += (b & 4 ? 'r' : '-') + (b & 2 ? 'w' : '-') + (b & 1 ? 'x' : '-'); }
    if (n.mode & 0o1000) s = s.slice(0, 9) + 't';
    return s;
  }
  function tokenize(s) { const out = []; const re = /"([^"]*)"|'([^']*)'|(\S+)/g; let m; while ((m = re.exec(s))) out.push(m[1] != null ? m[1] : m[2] != null ? m[2] : m[3]); return out; }
  function splitPipes(s) { const out = []; let cur = '', q = null; for (const ch of s) { if (q) { if (ch === q) q = null; cur += ch; } else if (ch === '"' || ch === "'") { q = ch; cur += ch; } else if (ch === '|') { out.push(cur.trim()); cur = ''; } else cur += ch; } out.push(cur.trim()); return out.filter(Boolean); }

  /* ============================== exercices ============================== */
  const pk = (t, chain, proto, src, dst, port, state) => t.filter(chain, { proto, src, dst, dport: port, iif: chain === 'INPUT' ? (src.startsWith('127.') ? 'lo' : 'eth0') : chain === 'FORWARD' ? (/^192\.168\.10\./.test(src) ? 'eth1' : 'eth0') : undefined, oif: chain === 'OUTPUT' ? 'eth0' : chain === 'FORWARD' ? (/^192\.168\.10\./.test(dst) ? 'eth1' : 'eth0') : undefined, state: state || 'NEW', icmp: proto === 'icmp' ? 'echo-request' : undefined }).accept;
  const TEX = [
    { id: 'term-nav', lvl: 1, title: 'Créer une arborescence de projet', enonce: 'Dans ton dossier personnel, crée le dossier **projets/tp1** et, dedans, un fichier **README.txt** qui contient exactement la ligne `TP reseau`.',
      checks: [['Le dossier ~/projets/tp1 existe', (t) => { const n = t.node('/home/etudiant/projets/tp1'); return n && n.t === 'd'; }], ['README.txt contient « TP reseau »', (t) => { const n = t.node('/home/etudiant/projets/tp1/README.txt'); return n && n.c.trim() === 'TP reseau'; }]],
      hints: ['mkdir -p projets/tp1 crée les deux niveaux d’un coup.', 'echo "TP reseau" > projets/tp1/README.txt'], solution: 'mkdir -p ~/projets/tp1\necho "TP reseau" > ~/projets/tp1/README.txt' },
    { id: 'term-chmod', lvl: 1, title: 'Rendre un script exécutable', enonce: 'Le fichier **script.sh** doit être lisible, modifiable et exécutable **par son propriétaire uniquement** (aucun droit pour le groupe et les autres). Vérifie avec `ls -l`.',
      checks: [['script.sh a les droits rwx------ (700)', (t) => (t.node('/home/etudiant/script.sh') || {}).mode === 0o700]],
      hints: ['En octal : r = 4, w = 2, x = 1 → rwx = 7, --- = 0.', 'chmod 700 script.sh'], solution: 'chmod 700 ~/script.sh' },
    { id: 'term-www', lvl: 2, title: 'Droits du site web', enonce: 'Le fichier **/var/www/html/index.html** doit appartenir à l’utilisateur **www-data** et au groupe **www-data**, avec les droits **rw-r--r--** (644). Tu n’es pas root : utilise **sudo**.',
      checks: [['Propriétaire www-data:www-data', (t) => { const n = t.node('/var/www/html/index.html'); return n.owner === 'www-data' && n.group === 'www-data'; }], ['Droits 644', (t) => t.node('/var/www/html/index.html').mode === 0o644]],
      hints: ['chown utilisateur:groupe fichier', 'sudo chown www-data:www-data /var/www/html/index.html'], solution: 'sudo chown www-data:www-data /var/www/html/index.html\nsudo chmod 644 /var/www/html/index.html' },
    { id: 'term-users', lvl: 2, title: 'Créer un compte technicien', enonce: 'Crée l’utilisateur **technicien** avec son dossier personnel, crée le groupe **reseau**, puis ajoute technicien aux groupes **reseau** et **sudo** (sans lui retirer ses autres groupes).',
      checks: [['L’utilisateur technicien existe avec /home/technicien', (t) => !!t.users.technicien && !!t.node('/home/technicien')], ['Le groupe reseau existe', (t) => !!t.groups.reseau], ['technicien est dans reseau et sudo', (t) => t.users.technicien && t.users.technicien.groups.indexOf('reseau') >= 0 && t.users.technicien.groups.indexOf('sudo') >= 0]],
      hints: ['sudo useradd -m technicien', 'sudo usermod -aG reseau,sudo technicien (le « a » ajoute sans remplacer)'], solution: 'sudo useradd -m technicien\nsudo groupadd reseau\nsudo usermod -aG reseau,sudo technicien' },
    { id: 'term-logs', lvl: 2, title: 'Compter les attaques SSH dans les journaux', enonce: 'Compte les lignes **« Failed password »** du journal **/var/log/auth.log** et écris **seulement ce nombre** dans le fichier **~/echecs.txt**.',
      checks: [['~/echecs.txt contient le bon nombre', (t) => { const n = t.node('/home/etudiant/echecs.txt'); const real = t.node('/var/log/auth.log').c.split('\n').filter((l) => /Failed password/.test(l)).length; return n && n.c.trim() === String(real); }]],
      hints: ['Le journal est lisible par le groupe adm (tu en fais partie) : grep fonctionne sans sudo.', 'grep -c "Failed password" /var/log/auth.log > ~/echecs.txt'], solution: 'grep -c "Failed password" /var/log/auth.log > ~/echecs.txt' },
    { id: 'term-service', lvl: 1, title: 'Démarrer le serveur web', enonce: 'Démarre le service **apache2** et active son **démarrage automatique**. Vérifie avec `systemctl status apache2` puis `ss -tlnp` (le port 80 doit écouter).',
      checks: [['apache2 est actif', (t) => t.svc.apache2.active], ['apache2 démarre au boot', (t) => t.svc.apache2.enabled]],
      hints: ['sudo systemctl start apache2', 'sudo systemctl enable apache2'], solution: 'sudo systemctl start apache2\nsudo systemctl enable apache2' },
    { id: 'term-ipt-ssh', lvl: 2, title: 'iptables : SSH réservé au réseau local', enonce: 'Sur ce serveur (192.168.1.20), configure **INPUT** pour :\n1. autoriser l’interface de bouclage **lo** ;\n2. autoriser les paquets des connexions **ESTABLISHED,RELATED** ;\n3. autoriser **SSH (22/tcp)** depuis **192.168.1.0/24 uniquement** ;\n4. tout le reste est **refusé par défaut** (politique DROP).\nTeste avec la commande `paquet` (voir « help »).',
      checks: [['Politique INPUT = DROP', (t) => t.ipt.filter.INPUT.policy === 'DROP'], ['SSH depuis le LAN accepté', (t) => pk(t, 'INPUT', 'tcp', '192.168.1.10', '192.168.1.20', 22)], ['SSH depuis Internet refusé', (t) => !pk(t, 'INPUT', 'tcp', '203.0.113.9', '192.168.1.20', 22)], ['Retour des connexions sortantes accepté', (t) => pk(t, 'INPUT', 'tcp', '93.184.216.34', '192.168.1.20', 50000, 'ESTABLISHED')], ['lo accepté', (t) => pk(t, 'INPUT', 'tcp', '127.0.0.1', '127.0.0.1', 3306)], ['HTTP non autorisé', (t) => !pk(t, 'INPUT', 'tcp', '192.168.1.10', '192.168.1.20', 80)]],
      hints: ['Commence par les règles ACCEPT, termine par sudo iptables -P INPUT DROP (sinon tu te coupes toi-même en SSH sur un vrai serveur).', 'sudo iptables -A INPUT -m state --state ESTABLISHED,RELATED -j ACCEPT', 'sudo iptables -A INPUT -p tcp -s 192.168.1.0/24 --dport 22 -j ACCEPT'],
      solution: 'sudo iptables -A INPUT -i lo -j ACCEPT\nsudo iptables -A INPUT -m state --state ESTABLISHED,RELATED -j ACCEPT\nsudo iptables -A INPUT -p tcp -s 192.168.1.0/24 --dport 22 -j ACCEPT\nsudo iptables -P INPUT DROP' },
    { id: 'term-ipt-web', lvl: 3, title: 'iptables : serveur web exposé', enonce: 'Le serveur devient un serveur web public. Politique **INPUT DROP** et règles pour :\n- **HTTP et HTTPS** (80, 443/tcp) depuis **partout** ;\n- **SSH** depuis le poste d’administration **192.168.1.50 seulement** ;\n- **ping** (icmp) accepté ;\n- retour des connexions établies et **lo** acceptés.\nPuis vérifie que `ping 8.8.8.8` fonctionne toujours depuis le serveur.',
      checks: [['Politique INPUT = DROP', (t) => t.ipt.filter.INPUT.policy === 'DROP'], ['HTTPS depuis Internet', (t) => pk(t, 'INPUT', 'tcp', '198.51.100.7', '192.168.1.20', 443)], ['HTTP depuis Internet', (t) => pk(t, 'INPUT', 'tcp', '198.51.100.7', '192.168.1.20', 80)], ['SSH depuis 192.168.1.50', (t) => pk(t, 'INPUT', 'tcp', '192.168.1.50', '192.168.1.20', 22)], ['SSH refusé depuis 192.168.1.10', (t) => !pk(t, 'INPUT', 'tcp', '192.168.1.10', '192.168.1.20', 22)], ['Ping entrant accepté', (t) => pk(t, 'INPUT', 'icmp', '192.168.1.10', '192.168.1.20')], ['Le serveur peut toujours pinguer 8.8.8.8', (t) => /0% packet loss/.test(t.c_ping(['-c', '1', '8.8.8.8']).out || '') && !/100%/.test(t.c_ping(['-c', '1', '8.8.8.8']).out)], ['MariaDB (3306) non exposée', (t) => !pk(t, 'INPUT', 'tcp', '198.51.100.7', '192.168.1.20', 3306)]],
      hints: ['Une règle par service : -p tcp --dport 80 -j ACCEPT, puis 443.', 'Sans la règle ESTABLISHED,RELATED, les réponses à ton propre ping (echo-reply) seraient bloquées.', 'SSH : -p tcp -s 192.168.1.50 --dport 22 -j ACCEPT'],
      solution: 'sudo iptables -A INPUT -i lo -j ACCEPT\nsudo iptables -A INPUT -m state --state ESTABLISHED,RELATED -j ACCEPT\nsudo iptables -A INPUT -p tcp --dport 80 -j ACCEPT\nsudo iptables -A INPUT -p tcp --dport 443 -j ACCEPT\nsudo iptables -A INPUT -p tcp -s 192.168.1.50 --dport 22 -j ACCEPT\nsudo iptables -A INPUT -p icmp -j ACCEPT\nsudo iptables -P INPUT DROP' },
    { id: 'term-ipt-forward', lvl: 3, title: 'iptables : la machine devient pare-feu (FORWARD)', enonce: 'Cette machine route entre le **LAN 192.168.10.0/24 (eth1)** et **Internet (eth0)**. Configure **FORWARD** :\n- politique **DROP** ;\n- le LAN peut **ouvrir** des connexions vers Internet (eth1 → eth0) ;\n- seules les **réponses** (ESTABLISHED,RELATED) reviennent d’Internet ;\n- Internet ne peut **jamais** initier une connexion vers le LAN.',
      checks: [['Politique FORWARD = DROP', (t) => t.ipt.filter.FORWARD.policy === 'DROP'], ['Le LAN ouvre une connexion web vers Internet', (t) => pk(t, 'FORWARD', 'tcp', '192.168.10.5', '93.184.216.34', 443)], ['La réponse d’Internet revient', (t) => pk(t, 'FORWARD', 'tcp', '93.184.216.34', '192.168.10.5', 51000, 'ESTABLISHED')], ['Internet ne peut pas initier vers le LAN', (t) => !pk(t, 'FORWARD', 'tcp', '203.0.113.9', '192.168.10.5', 3389)]],
      hints: ['sudo iptables -A FORWARD -i eth1 -o eth0 -j ACCEPT', 'sudo iptables -A FORWARD -i eth0 -o eth1 -m state --state ESTABLISHED,RELATED -j ACCEPT'],
      solution: 'sudo iptables -P FORWARD DROP\nsudo iptables -A FORWARD -i eth1 -o eth0 -j ACCEPT\nsudo iptables -A FORWARD -i eth0 -o eth1 -m state --state ESTABLISHED,RELATED -j ACCEPT' },
    { id: 'term-reseau', lvl: 1, title: 'Relever la configuration réseau', enonce: 'Trouve l’**adresse IPv4** de eth0 et la **passerelle par défaut** de ce serveur, puis écris-les dans **~/reseau.txt** au format exact `IP=…` sur la première ligne et `GW=…` sur la deuxième.',
      checks: [['~/reseau.txt est correct', (t) => { const n = t.node('/home/etudiant/reseau.txt'); return n && /^IP=192\.168\.1\.20\s*\nGW=192\.168\.1\.1\s*$/.test(n.c.trim() + '\n'); }]],
      hints: ['ip a (ligne inet de eth0) et ip route (ligne default via …).', 'echo "IP=192.168.1.20" > ~/reseau.txt puis echo "GW=…" >> ~/reseau.txt'], solution: 'echo "IP=192.168.1.20" > ~/reseau.txt\necho "GW=192.168.1.1" >> ~/reseau.txt' },
  ];
  function checkEx(ex, t) { const res = ex.checks.map(([label, fn]) => { let ok = false; try { ok = !!fn(t); } catch (e) { ok = false; } return { label, ok }; }); return { ok: res.every((r) => r.ok), res }; }
  const CORE = { TermSim, TEX, checkEx, cidrIn, parseRule, ruleSpec, tokens: tokenize };
  if (typeof module === 'object' && module.exports) { module.exports = CORE; return; }
  root.TermCore = CORE;

  /* ============================== interface ============================== */
  const L = root.LAB; if (!L) return;
  const API = L.API, esc = API.esc, ico = API.ico;
  let S = null;
  L.mods.terminal = {
    render(args) {
      if (args[1] === 'app') return open({ app: API.EXI[args[2]] });
      if (args[1] === 'ex' && !args[2]) return list();
      if (args[1] === 'ex') return open({ ex: TEX.find((e) => e.id === args[2]) });
      open({});
    },
    leave() { if (S) save(); S = null; },
  };
  function list() {
    let h = L.head('Exercices du terminal Linux', [['Terminal', '#labo/terminal']]);
    h += '<p class="lead" style="margin-top:0">Chaque exercice démarre sur une machine neuve ; la vérification lit l’état réel du système simulé (fichiers, droits, comptes, règles iptables testées avec des paquets).</p><div class="tw"><table class="tbl" style="width:100%"><tbody>' +
      TEX.map((e) => '<tr><td><a href="#labo/terminal/ex/' + e.id + '"><b>' + esc(e.title) + '</b></a></td><td>' + API.lvlChip(e.lvl) + '</td><td>' + (L.done('code:' + e.id) ? '<span class="chip ok">' + ico('check', 'sm') + 'réussi</span>' : '') + '</td></tr>').join('') + '</tbody></table></div>';
    API.setView(h, 'Terminal Linux');
  }
  function save() { if (S) L.store.set(S.key, S.t.snapshot()); }
  function open(o) {
    const ex = o.ex || null, app = o.app || null;
    const key = ex ? 'term:ex:' + ex.id : app ? 'term:app:' + app.id : 'term:free';
    S = { key, ex, app, t: new TermSim(), tries: 0, showSol: false };
    S.t.restore(L.store.get(key));
    const title = ex ? ex.title : app ? app.title : 'Terminal Linux (simulé)';
    let h = L.head(title, [['Terminal', '#labo/terminal'], ex ? ['Exercices', '#labo/terminal/ex'] : null].filter(Boolean),
      (ex ? API.lvlChip(ex.lvl) : '') + (!ex && !app ? '<a class="lb-btn" href="#labo/terminal/ex">' + ico('target', 'sm') + 'Exercices</a>' : '') + '<button type="button" class="lb-btn" id="treset">' + ico('reset', 'sm') + 'Machine neuve</button>');
    h += '<div class="lb-code' + (ex || app ? ' with-ex' : '') + '" style="grid-template-rows:minmax(0,1fr)">';
    if (ex || app) h += '<section class="lb-panel lb-ex"><header>' + (ex ? 'Consigne' : 'Exercice') + '</header><div class="body" id="tex"></div></section>';
    h += '<section class="lb-panel" style="grid-column:span ' + (ex || app ? 2 : 2) + '"><header>srv-ciel — Debian (simulation)<span class="sp"></span><span class="lb-status">tapez « help »</span></header><div class="body" id="tterm" style="padding:0;display:flex;flex-direction:column"></div></section>';
    h += '</div>';
    API.setView(h, title);
    const welcome = 'Terminal Linux SIMULÉ du labo — aucune commande n’agit sur ton ordinateur.\nUtilisateur « etudiant » (membre de sudo). Tape « help » pour la liste des commandes, « nano FICHIER » pour éditer.\n';
    // avec les extensions Linux (lab/linux/ui.js) : éditeur nano, mots de passe masqués, Ctrl+C
    const term = root.TermCore && root.TermCore.mount
      ? root.TermCore.mount(document.getElementById('tterm'), () => S.t, { welcome, history: S.t.history, onExec: save })
      : L.term(document.getElementById('tterm'), {
        prompt: () => S.t.prompt(), exec: (l) => { const r = S.t.exec(l); save(); return r; },
        complete: (l) => completeT(l),
      }, { welcome, history: S.t.history });
    setTimeout(() => term.focus(), 50);
    document.getElementById('treset').onclick = () => { if (confirm('Repartir d’une machine neuve ? Fichiers, comptes et règles iptables seront réinitialisés.')) { L.store.set(key, undefined); L.mods.terminal.leave(); open(o); } };
    if (ex || app) panel();
  }
  function completeT(line) {
    const parts = line.split(' '); const last = parts[parts.length - 1];
    if (parts.length === 1) { const c = Object.getOwnPropertyNames(TermSim.prototype).filter((k) => k.startsWith('c_')).map((k) => k.slice(2)).filter((k) => k.startsWith(last)); return c.length === 1 ? c[0] + ' ' : line; }
    const dir = last.includes('/') ? last.slice(0, last.lastIndexOf('/') + 1) : ''; const base = last.slice(dir.length);
    const n = S.t.node(dir || '.'); if (!n || n.t !== 'd') return line;
    const hits = Object.keys(n.ch).filter((k) => k.startsWith(base)); if (hits.length !== 1) return line;
    parts[parts.length - 1] = dir + hits[0] + (n.ch[hits[0]].t === 'd' ? '/' : ' '); return parts.join(' ');
  }
  function panel() {
    const box = document.getElementById('tex'); if (!box) return;
    if (S.app) { box.innerHTML = '<div class="rt">' + API.md(S.app.ctx || '', S.app.docs) + API.md(S.app.q, S.app.docs) + '</div><p class="lb-note">Tape tes règles avec <span class="lb-k">sudo iptables …</span>, liste-les avec <span class="lb-k">sudo iptables -L -n --line-numbers</span> et teste-les avec <span class="lb-k">paquet INPUT tcp 203.0.113.9 192.168.1.20 22</span>.</p><p><a class="lb-btn" href="#ex/' + esc(S.app.id) + '">' + ico('back', 'sm') + 'Retour à l’exercice</a></p>'; return; }
    const ex = S.ex; const r = S.last;
    let h = '<div class="rt">' + API.md(ex.enonce) + '</div><h4 style="margin:12px 0 4px">Critères</h4>';
    h += ex.checks.map((c, i) => '<div class="lb-check' + (r ? (r.res[i].ok ? ' ok' : ' ko') : '') + '"><span class="st"></span><div>' + esc(c[0]) + '</div></div>').join('');
    h += '<p style="margin-top:10px;display:flex;gap:6px;flex-wrap:wrap"><button type="button" class="lb-btn pri" id="tchk">' + ico('check', 'sm') + 'Vérifier</button><button type="button" class="lb-btn" id="thint">' + ico('bulb', 'sm') + 'Indice</button><button type="button" class="lb-btn" id="tsol"' + (S.tries ? '' : ' disabled') + '>' + ico('eye', 'sm') + 'Solution</button></p>';
    if (S.hint) h += '<div class="call tip"><p>' + ex.hints.slice(0, S.hint).map((x) => '💡 ' + esc(x)).join('<br>') + '</p></div>';
    if (S.showSol) h += API.codeBlock(ex.solution, 'sh');
    if (r && r.ok) h += '<div class="call tip"><p><b>Réussi !</b></p></div>';
    box.innerHTML = h;
    document.getElementById('tchk').onclick = () => { S.last = checkEx(ex, S.t); S.tries++; L.result('code:' + ex.id, 'Terminal : ' + ex.title, S.last.ok, { 1: 15, 2: 25, 3: 40 }[ex.lvl], '#labo/terminal/ex/' + ex.id); panel(); };
    document.getElementById('thint').onclick = () => { S.hint = Math.min(ex.hints.length, (S.hint || 0) + 1); panel(); };
    document.getElementById('tsol').onclick = () => { S.showSol = !S.showSol; panel(); };
  }
})(typeof window !== 'undefined' ? window : globalThis);
