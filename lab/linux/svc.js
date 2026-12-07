/* =====================================================================
   Serveur Linux simulé — 3/6 : paquets, services, journaux, cron.
   apt (dépendances, démarrage automatique), systemctl (la configuration
   est vérifiée au démarrage : une erreur fait échouer le service et
   s'affiche dans journalctl ; une modification n'est prise en compte
   qu'après restart/reload), journalctl, ss, ps, kill, reboot (persistance),
   crontab, /etc/crontab, /etc/cron.d, outil « avance » (le temps passe et
   les tâches planifiées s'exécutent vraiment) et « quand » (explication).
   ===================================================================== */
(function (root, f) {
  if (typeof module === 'object' && module.exports) module.exports = f(require('../term.js'));
  else f(root.TermCore);
})(typeof window !== 'undefined' ? window : globalThis, function (TC) {
  'use strict';
  const P = TC.TermSim.prototype; const B = TC.BUILTIN; const opts = TC.opts;
  const UNITS = TC.UNITS = TC.UNITS || {};
  const PKGS = TC.PKGS = TC.PKGS || {};
  const CMD_PKG = TC.CMD_PKG = TC.CMD_PKG || {};
  const ALIASES = { sshd: 'ssh', bind9: 'named', 'isc-dhcp-server4': 'isc-dhcp-server', httpd: 'apache2' };

  /* ---------------- paquets ---------------- */
  const BASE_PKGS = ['base-files', 'bash', 'coreutils', 'sudo', 'openssh-server', 'openssh-client', 'cron', 'iptables', 'nftables', 'apache2', 'mosquitto', 'curl', 'nano', 'tar', 'gzip', 'sed', 'grep', 'findutils', 'procps', 'iproute2', 'openssl', 'rsyslog', 'systemd', 'iputils-ping'];
  Object.assign(PKGS, {
    'openssh-server': { ver: '1:9.2p1-2+deb12u3', units: ['ssh'], desc: 'serveur SSH sécurisé' },
    cron: { ver: '3.0pl1-162', units: ['cron'], desc: 'démon de planification des tâches' },
    mosquitto: { ver: '2.0.11-1.2+deb12u1', units: ['mosquitto'], desc: 'broker MQTT' },
    nftables: { ver: '1.0.6-2+deb12u2', units: ['nftables'], desc: 'pare-feu nftables', noStart: true },
    rsyslog: { ver: '8.2302.0-1', units: [], desc: 'journalisation système' },
    'bind9-dnsutils': { ver: '1:9.18.28-1~deb12u2', units: [], desc: 'outils DNS : dig, nslookup, host' },
    dnsutils: { ver: '1:9.18.28-1~deb12u2', deps: ['bind9-dnsutils'], units: [], desc: 'paquet de transition vers bind9-dnsutils' },
    curl: { ver: '7.88.1-10+deb12u8', units: [], desc: 'outil de transfert d’URL' },
    tree: { ver: '2.1.0-1', units: [], desc: 'affiche une arborescence' },
    htop: { ver: '3.2.2-2', units: [], desc: 'moniteur de processus' },
    'iptables-persistent': { ver: '1.0.20', deps: ['netfilter-persistent'], units: [], desc: 'règles iptables persistantes' },
    'netfilter-persistent': { ver: '1.0.20', units: ['netfilter-persistent'], desc: 'chargement des règles au démarrage' },
  });
  P.installed = function (p) { return !!this.sys.pkgs[p]; };
  P.c_apt = function (a) {
    const { o, rest } = opts(a);
    const [sub, ...names] = rest;
    const lock = () => ({ err: 'E: Impossible d\'ouvrir le fichier verrou /var/lib/dpkg/lock-frontend - open (13: Permission non accordée)\nE: Impossible d\'obtenir le verrou de dpkg (/var/lib/dpkg/lock-frontend). Avez-vous les droits du superutilisateur ?\n↳ Labo : sudo apt …', code: 100 });
    switch (sub) {
      case 'update': if (this.user !== 'root') return lock(); this.tick(4); return { out: 'Atteint :1 http://deb.debian.org/debian bookworm InRelease\nAtteint :2 http://deb.debian.org/debian bookworm-updates InRelease\nAtteint :3 http://security.debian.org/debian-security bookworm-security InRelease\nLecture des listes de paquets... Fait\nConstruction de l\'arbre des dépendances... Fait\nLecture des informations d\'état... Fait\nTous les paquets sont à jour.' };
      case 'upgrade': case 'full-upgrade': if (this.user !== 'root') return lock(); return { out: 'Lecture des listes de paquets... Fait\nConstruction de l\'arbre des dépendances... Fait\nCalcul de la mise à jour... Fait\n0 mis à jour, 0 nouvellement installés, 0 à enlever et 0 non mis à jour.' };
      case 'list': {
        const all = Object.keys(this.sys.pkgs).sort();
        const lines = (o.installed ? all : Object.keys(PKGS).sort()).map((p) => p + '/stable,now ' + ((PKGS[p] || {}).ver || '1.0') + ' amd64' + (this.sys.pkgs[p] ? ' [installé]' : ''));
        return { out: 'En train de lister... Fait\n' + lines.join('\n') };
      }
      case 'show': { const p = PKGS[names[0]]; if (!p) return { err: 'N: Impossible de trouver le paquet ' + names[0] + '\nE: Aucun paquet n\'a été trouvé', code: 100 }; return { out: 'Package: ' + names[0] + '\nVersion: ' + p.ver + '\nPriority: optional\nSection: net\nMaintainer: Debian\nDescription: ' + p.desc }; }
      case 'search': { const q = (names[0] || '').toLowerCase(); return { out: 'Tri... Fait\nRecherche en texte intégral... Fait\n' + Object.keys(PKGS).filter((k) => k.includes(q) || PKGS[k].desc.toLowerCase().includes(q)).map((k) => k + '/stable ' + PKGS[k].ver + ' amd64\n  ' + PKGS[k].desc + '\n').join('\n') }; }
      case 'install': case 'reinstall': {
        if (this.user !== 'root') return lock();
        if (!names.length) return { out: '0 mis à jour, 0 nouvellement installés, 0 à enlever et 0 non mis à jour.' };
        for (const n of names) if (!PKGS[n]) return { err: 'Lecture des listes de paquets... Fait\nConstruction de l\'arbre des dépendances... Fait\nLecture des informations d\'état... Fait\nE: Impossible de trouver le paquet ' + n, code: 100 };
        const todo = []; const add = (n) => { if (todo.indexOf(n) >= 0) return; for (const d of PKGS[n].deps || []) add(d); if (!this.sys.pkgs[n] || (sub === 'reinstall' && names.indexOf(n) >= 0)) todo.push(n); };
        names.forEach(add);
        let out = 'Lecture des listes de paquets... Fait\nConstruction de l\'arbre des dépendances... Fait\nLecture des informations d\'état... Fait\n';
        const already = names.filter((n) => this.sys.pkgs[n] && sub !== 'reinstall');
        for (const n of already) out += n + ' est déjà la version la plus récente (' + PKGS[n].ver + ').\n';
        if (!todo.length) return { out: out + '0 mis à jour, 0 nouvellement installés, 0 à enlever et 0 non mis à jour.' };
        out += 'Les NOUVEAUX paquets suivants seront installés :\n  ' + todo.join(' ') + '\n0 mis à jour, ' + todo.length + ' nouvellement installés, 0 à enlever et 0 non mis à jour.\nIl est nécessaire de prendre ' + (todo.length * 487 + 120) + ' ko dans les archives.\nAprès cette opération, ' + (todo.length * 1.9).toFixed(1).replace('.', ',') + ' Mo d\'espace disque supplémentaires seront utilisés.';
        if (!o.y && !o.yes && !o['assume-yes']) { this.ask('Souhaitez-vous continuer ? [O/n] ', 'apt', { todo }); return { out }; }
        return { out: out + '\n' + this.aptInstall(todo) };
      }
      case 'remove': case 'purge': case 'autoremove': {
        if (this.user !== 'root') return lock();
        if (sub === 'autoremove') return { out: 'Lecture des listes de paquets... Fait\n0 mis à jour, 0 nouvellement installés, 0 à enlever et 0 non mis à jour.' };
        const out = [];
        for (const n of names) {
          if (!this.sys.pkgs[n]) { out.push('Le paquet « ' + n + ' » n\'est pas installé, et ne peut donc être supprimé'); continue; }
          for (const u of (PKGS[n] || {}).units || []) { this.unitStop(u); if (this.svc[u]) this.svc[u].enabled = false; }
          delete this.sys.pkgs[n];
          if (sub === 'purge' && PKGS[n] && PKGS[n].purge) for (const p of PKGS[n].purge) this.c_rm(['-rf', p]);
          out.push('Suppression de ' + n + ' (' + ((PKGS[n] || {}).ver || '') + ') ...' + (sub === 'purge' ? '\nPurge des fichiers de configuration de ' + n + ' ...' : ''));
        }
        return { out: out.join('\n') };
      }
    }
    return { err: 'apt 2.6.1 (amd64)\nUtilisation : apt [options] commande\n\nCommandes : update, upgrade, install, remove, purge, list --installed, show, search', code: 1 };
  };
  P.c_apt_get = P.c_apt;
  P.ask_apt = function (ans, d) {
    if (/^(n|non|no)$/i.test(ans.trim())) return 'Annulation.';
    return this.aptInstall(d.todo);
  };
  P.aptInstall = function (todo) {
    const out = [];
    let k = 1;
    for (const n of todo) out.push('Réception de :' + (k++) + ' http://deb.debian.org/debian bookworm/main amd64 ' + n + ' amd64 ' + PKGS[n].ver + ' [' + (180 + (TC.h32(n) % 900)) + ' kB]');
    out.push(todo.length * 487 + ' ko réceptionnés en 1s (' + (todo.length * 487) + ' ko/s)');
    this.tick(6);
    for (const n of todo) {
      out.push('Sélection du paquet ' + n + ' précédemment désélectionné.', 'Dépaquetage de ' + n + ' (' + PKGS[n].ver + ') ...');
      this.sys.pkgs[n] = PKGS[n].ver;
      if (PKGS[n].files) PKGS[n].files(this);
    }
    for (const n of todo) {
      out.push('Paramétrage de ' + n + ' (' + PKGS[n].ver + ') ...');
      if (PKGS[n].setupMsg) out.push(PKGS[n].setupMsg);
      for (const u of PKGS[n].units || []) {
        const s = this.svc[u] || (this.svc[u] = { active: false, enabled: false });
        if (PKGS[n].noStart) continue;
        s.enabled = true;
        out.push('Created symlink /etc/systemd/system/multi-user.target.wants/' + u + '.service → /lib/systemd/system/' + u + '.service.');
        const r = this.unitStart(u);
        if (!r.ok) out.push(r.msg, 'invoke-rc.d: initscript ' + u + ', action "start" failed.', ...(this.unitStatus(u).split('\n').slice(0, 3)));
      }
      this.log('dpkg', 'status installed ' + n + ':amd64 ' + PKGS[n].ver, { pid: false, file: null });
    }
    out.push('Traitement des actions différées (« triggers ») pour man-db (2.11.2-2) ...');
    return out.join('\n');
  };
  P.c_dpkg = function (a) {
    const { o, rest } = opts(a);
    if (o.l) { const list = Object.keys(this.sys.pkgs).sort().filter((p) => !rest[0] || TC.globRe(rest[0]).test(p)); if (rest[0] && !list.length) return { err: 'dpkg-query: aucun paquet ne correspond à ' + rest[0], code: 1 }; return { out: 'Souhait=inconnU/Installé/suppRimé/Purgé/H=à garder\n| État=Non/Installé/fichier-Config/dépaqUeté/échec-conFig/H=semi-installé/W=attend-traitement-déclenchements\n|/ Err?=(aucune)/besoin Réinstallation (État,Err : majuscule=mauvais)\n||/ Nom                 Version          Architecture Description\n+++-===================-================-============-==================\n' + list.map((p) => 'ii  ' + p.padEnd(20) + ((PKGS[p] || {}).ver || '1.0').padEnd(17) + 'amd64        ' + ((PKGS[p] || {}).desc || '')).join('\n') }; }
    if (o.s) { const p = rest[0]; return this.sys.pkgs[p] ? { out: 'Package: ' + p + '\nStatus: install ok installed\nVersion: ' + ((PKGS[p] || {}).ver || '1.0') } : { err: 'dpkg-query: le paquet « ' + p + ' » n\'est pas installé et aucune information n\'est disponible', code: 1 }; }
    return { err: 'dpkg : utilisez dpkg -l [motif] ou dpkg -s paquet' };
  };
  TC.HIDE_CMD = (t, name) => { const p = CMD_PKG[name]; return !!p && !(Array.isArray(p) ? p.some((x) => t.sys.pkgs[x]) : t.sys.pkgs[p]); };
  TC.HINT_CMD = (t, name) => { const p = CMD_PKG[name]; return p ? '\n↳ Labo : commande fournie par le paquet ' + (Array.isArray(p) ? p[0] : p) + ' → sudo apt install ' + (Array.isArray(p) ? p[0] : p) : ' (tapez « help »)'; };

  /* ---------------- services ---------------- */
  P.unit = function (raw) { const n = String(raw || '').replace(/\.service$/, ''); return ALIASES[n] || n; };
  P.unitKnown = function (u) { const U = UNITS[u]; if (!U) return false; return !U.pkg || this.installed(U.pkg); };
  P.unitCfg = function (u) { const s = this.svc[u]; if (!s || !s.active) return null; if (!s.cfg && UNITS[u] && UNITS[u].load) s.cfg = UNITS[u].load(this); return s.cfg || {}; };
  P.unitPorts = function (u) { const U = UNITS[u]; const cfg = this.unitCfg(u); if (!U || !cfg || !U.ports) return []; return U.ports(this, cfg); };
  P.pidOf = function (u) { const s = this.svc[u]; if (!s) return 0; if (!s.pid) s.pid = 400 + (TC.h32(u) % 500); return s.pid; };
  P.unitStart = function (u) {
    const U = UNITS[u]; const s = this.svc[u] || (this.svc[u] = { active: false, enabled: false });
    if (s.active) return { ok: true };
    const sys = this.sys; sys.pids = sys.pids || {};
    s.pid = 300 + ((sys.pidSeq = (sys.pidSeq || 0) + 1) * 37 % 9000);
    const ident = (U && U.ident) || u;
    sys.pids[ident] = s.pid;
    this.log('systemd', 'Starting ' + u + '.service - ' + ((U && U.desc) || u) + '...', { pid: 1, unit: u });
    const chk = U && U.check ? U.check(this) : { errors: [] };
    // conflit de port avec un autre service actif
    if (!chk.errors.length && U && U.load && U.ports) {
      const cfg = U.load(this); const mine = U.ports(this, cfg);
      for (const k in this.svc) {
        if (k === u || !this.svc[k].active) continue;
        const theirs = this.unitPorts(k);
        const clash = mine.find((m) => theirs.some((x) => x.proto === m.proto && +x.port === +m.port));
        if (clash) { chk.errors.push(U.bindErr ? U.bindErr(clash.port) : 'bind: Address already in use (port ' + clash.port + ', déjà utilisé par ' + k + ')'); break; }
      }
    }
    for (const w of chk.warn || []) this.log(ident, w, { pid: s.pid, unit: u, prio: 4 });
    if (chk.errors.length) {
      for (const e of chk.errors) this.log(ident, e, { pid: s.pid, unit: u, prio: 3 });
      this.log('systemd', u + '.service: ' + ((U && U.type === 'oneshot') ? 'Main process exited, code=exited, status=1/FAILURE' : 'Control process exited, code=exited, status=1/FAILURE'), { pid: 1, unit: u, prio: 4 });
      this.log('systemd', u + '.service: Failed with result \'exit-code\'.', { pid: 1, unit: u, prio: 4 });
      this.log('systemd', 'Failed to start ' + u + '.service - ' + ((U && U.desc) || u) + '.', { pid: 1, unit: u, prio: 3 });
      s.active = false; s.failed = true; s.cfg = null; s.since = this.now();
      return { ok: false, msg: 'Job for ' + u + '.service failed because the control process exited with error code.\nSee "systemctl status ' + u + '.service" and "journalctl -xeu ' + u + '.service" for details.' };
    }
    s.active = true; s.failed = false; s.since = this.now();
    s.cfg = U && U.load ? U.load(this) : {};
    for (const l of (U && U.startLogs ? U.startLogs(this, s.cfg) : [])) this.log(ident, l, { pid: s.pid, unit: u });
    if (U && U.onStart) U.onStart(this, s.cfg);
    this.log('systemd', 'Started ' + u + '.service - ' + ((U && U.desc) || u) + '.', { pid: 1, unit: u });
    if (s.port != null && U && U.ports) { const p = U.ports(this, s.cfg)[0]; if (p) s.port = p.port; }
    return { ok: true };
  };
  P.unitStop = function (u) {
    const U = UNITS[u]; const s = this.svc[u]; if (!s) return;
    if (s.active) {
      this.log('systemd', 'Stopping ' + u + '.service - ' + ((U && U.desc) || u) + '...', { pid: 1, unit: u });
      if (U && U.onStop) U.onStop(this, s.cfg);
      this.log('systemd', u + '.service: Deactivated successfully.', { pid: 1, unit: u });
      this.log('systemd', 'Stopped ' + u + '.service - ' + ((U && U.desc) || u) + '.', { pid: 1, unit: u });
    }
    s.active = false; s.failed = false; s.cfg = null;
  };
  P.unitReload = function (u) {
    const U = UNITS[u]; const s = this.svc[u];
    if (U && U.noReload) return { ok: false, msg: 'Failed to reload ' + u + '.service: Job type reload is not applicable for unit ' + u + '.service.\n↳ Labo : ce service ne sait pas relire sa configuration → sudo systemctl restart ' + u };
    if (!s || !s.active) return { ok: false, msg: u + '.service is not active, cannot reload.' };
    const ident = (U && U.ident) || u;
    this.log('systemd', 'Reloading ' + u + '.service - ' + ((U && U.desc) || u) + '...', { pid: 1, unit: u });
    const chk = U && U.check ? U.check(this) : { errors: [] };
    if (chk.errors.length) {
      for (const e of chk.errors) this.log(ident, e, { pid: s.pid, unit: u, prio: 3 });
      this.log('systemd', u + '.service: Control process exited, code=exited, status=1/FAILURE', { pid: 1, unit: u, prio: 4 });
      this.log('systemd', 'Reload failed for ' + u + '.service - ' + ((U && U.desc) || u) + '.', { pid: 1, unit: u, prio: 3 });
      return { ok: false, msg: 'Job for ' + u + '.service failed because the control process exited with error code.\nSee "systemctl status ' + u + '.service" and "journalctl -xeu ' + u + '.service" for details.\n↳ Labo : le service continue avec l’ANCIENNE configuration tant que l’erreur n’est pas corrigée.' };
    }
    s.cfg = U && U.load ? U.load(this) : {};
    for (const l of (U && U.reloadLogs ? U.reloadLogs(this, s.cfg) : [])) this.log(ident, l, { pid: s.pid, unit: u });
    if (U && U.onStart) U.onStart(this, s.cfg);
    this.log('systemd', 'Reloaded ' + u + '.service - ' + ((U && U.desc) || u) + '.', { pid: 1, unit: u });
    return { ok: true };
  };
  P.unitStatus = function (u) {
    const U = UNITS[u] || {}; const s = this.svc[u] || {}; const ago = (ts) => { const m = Math.max(0, Math.round((this.now() - ts) / 60)); return m < 1 ? Math.max(1, this.now() - ts) + 's ago' : m < 60 ? m + 'min ago' : Math.floor(m / 60) + 'h ' + (m % 60) + 'min ago'; };
    const since = TC.strftime('%a %F %T CET', s.since || this.now()).replace(/^lun\./, 'Mon').replace(/^mar\./, 'Tue').replace(/^mer\./, 'Wed').replace(/^jeu\./, 'Thu').replace(/^ven\./, 'Fri').replace(/^sam\./, 'Sat').replace(/^dim\./, 'Sun');
    const state = s.active ? 'active (running) since ' + since + '; ' + ago(s.since || this.now()) : s.failed ? 'failed (Result: exit-code) since ' + since + '; ' + ago(s.since || this.now()) : 'inactive (dead)';
    const lines = ['● ' + u + '.service - ' + (U.desc || u), '     Loaded: loaded (/lib/systemd/system/' + u + '.service; ' + (s.enabled ? 'enabled' : 'disabled') + '; preset: enabled)', '     Active: ' + state];
    if (U.docs) lines.push('       Docs: ' + U.docs);
    if (s.active) lines.push('   Main PID: ' + this.pidOf(u) + ' (' + (U.proc || u) + ')', '      Tasks: ' + (U.tasks || 1) + ' (limit: 2302)', '     Memory: ' + (U.mem || '2.1M'), '        CPU: ' + (40 + (TC.h32(u) % 200)) + 'ms', '     CGroup: /system.slice/' + u + '.service', '             └─' + this.pidOf(u) + ' ' + (U.exec || '/usr/sbin/' + u));
    if (s.failed) lines.push('    Process: ' + this.pidOf(u) + ' ExecStart=' + (U.exec || '/usr/sbin/' + u) + ' (code=exited, status=1/FAILURE)');
    const j = this.sys.journal.filter((e) => e.unit === u).slice(-10);
    if (j.length) lines.push('', ...j.map((e) => e.line.replace(/^(\w{3}) +(\d+)/, (m, mo, d) => mo + ' ' + String(d).padStart(2, '0'))));
    return lines.join('\n');
  };
  P.c_systemctl = function (a) {
    const { o, rest } = opts(a);
    const [act, ...raws] = rest;
    const units = raws.map((r) => this.unit(r));
    if (!act || act === 'list-units' || o.failed || o['type'] === 'service' && !act) {
      const keys = Object.keys(this.svc).filter((k) => this.unitKnown(k) || !UNITS[k]).sort();
      const rows = keys.filter((k) => !o.failed && o.state !== 'failed' || this.svc[k].failed).map((k) => { const s = this.svc[k]; return ('  ' + k + '.service').padEnd(36) + 'loaded ' + (s.active ? 'active   running' : s.failed ? 'failed   failed ' : 'inactive dead   ') + ' ' + ((UNITS[k] || {}).desc || k); });
      return { out: '  UNIT                              LOAD   ACTIVE   SUB     DESCRIPTION\n' + rows.join('\n') + '\n\n' + rows.length + ' loaded units listed.', code: 0 };
    }
    if (act === 'list-unit-files') return { out: 'UNIT FILE                          STATE    PRESET\n' + Object.keys(this.svc).filter((k) => this.unitKnown(k) || !UNITS[k]).sort().map((k) => (k + '.service').padEnd(35) + (this.svc[k].enabled ? 'enabled ' : 'disabled') + ' enabled').join('\n') };
    if (act === 'daemon-reload') { if (this.user !== 'root') return { err: 'Failed to reload daemon: Access denied', code: 1 }; return { out: '' }; }
    if (act === 'reboot' || act === 'poweroff') return this.c_reboot([]);
    if (!units.length) return { err: 'Too few arguments.', code: 1 };
    for (const u of units) if (!this.unitKnown(u) && !(this.svc[u] && !UNITS[u])) {
      if (act === 'status' || act === 'is-active' || act === 'is-enabled') return { err: 'Unit ' + u + '.service could not be found.' + (UNITS[u] && UNITS[u].pkg ? '\n↳ Labo : service fourni par le paquet ' + UNITS[u].pkg + ' → sudo apt install ' + UNITS[u].pkg : ''), code: 4 };
      return { err: 'Failed to ' + act + ' ' + u + '.service: Unit ' + u + '.service not found.' + (UNITS[u] && UNITS[u].pkg ? '\n↳ Labo : service fourni par le paquet ' + UNITS[u].pkg + ' → sudo apt install ' + UNITS[u].pkg : ''), code: 5 };
    }
    const ro = { status: 1, 'is-active': 1, 'is-enabled': 1, 'is-failed': 1, show: 1, cat: 1 };
    if (!ro[act] && this.user !== 'root') return { err: (act === 'enable' || act === 'disable' ? 'Failed to ' + act + ' unit: Access denied' : 'Failed to ' + act + ' ' + units[0] + '.service: Access denied') + '\n↳ Labo : sudo systemctl ' + act + ' ' + raws.join(' '), code: 1 };
    const out = []; const errs = []; let code = 0;
    for (const u of units) {
      const s = this.svc[u] || (this.svc[u] = { active: false, enabled: false });
      switch (act) {
        case 'status': out.push(this.unitStatus(u)); if (!s.active) code = 3; break;
        case 'is-active': out.push(s.active ? 'active' : s.failed ? 'failed' : 'inactive'); if (!s.active) code = 3; break;
        case 'is-enabled': out.push(s.enabled ? 'enabled' : 'disabled'); if (!s.enabled) code = 1; break;
        case 'is-failed': out.push(s.failed ? 'failed' : s.active ? 'active' : 'inactive'); if (!s.failed) code = 1; break;
        case 'cat': out.push('# /lib/systemd/system/' + u + '.service\n[Unit]\nDescription=' + ((UNITS[u] || {}).desc || u) + '\n\n[Service]\nExecStart=' + ((UNITS[u] || {}).exec || '/usr/sbin/' + u) + '\n\n[Install]\nWantedBy=multi-user.target'); break;
        case 'start': { const r = this.unitStart(u); if (!r.ok) { errs.push(r.msg); code = 1; } break; }
        case 'stop': this.unitStop(u); break;
        case 'restart': case 'try-restart': { if (act === 'try-restart' && !s.active) break; this.unitStop(u); const r = this.unitStart(u); if (!r.ok) { errs.push(r.msg); code = 1; } break; }
        case 'reload': { const r = this.unitReload(u); if (!r.ok) { errs.push(r.msg); code = 1; } break; }
        case 'reload-or-restart': { const r = s.active && !(UNITS[u] || {}).noReload ? this.unitReload(u) : (this.unitStop(u), this.unitStart(u)); if (!r.ok) { errs.push(r.msg); code = 1; } break; }
        case 'enable': case 'disable': {
          s.enabled = act === 'enable';
          out.push(act === 'enable' ? 'Created symlink /etc/systemd/system/multi-user.target.wants/' + u + '.service → /lib/systemd/system/' + u + '.service.' : 'Removed "/etc/systemd/system/multi-user.target.wants/' + u + '.service".');
          if (o.now) { if (act === 'enable') { const r = this.unitStart(u); if (!r.ok) { errs.push(r.msg); code = 1; } } else this.unitStop(u); }
          break;
        }
        case 'reset-failed': s.failed = false; break;
        case 'mask': case 'unmask': out.push(act === 'mask' ? 'Created symlink /etc/systemd/system/' + u + '.service → /dev/null.' : 'Removed "/etc/systemd/system/' + u + '.service".'); s.masked = act === 'mask'; break;
        default: return { err: 'Unknown command verb ' + act + '.', code: 1 };
      }
    }
    return { out: out.join('\n'), err: errs.join('\n') || undefined, code };
  };
  P.c_service = function (a) {
    const [u, act] = a;
    if (u === '--status-all') return { out: Object.keys(this.svc).filter((k) => this.unitKnown(k) || !UNITS[k]).sort().map((k) => ' [ ' + (this.svc[k].active ? '+' : '-') + ' ]  ' + k).join('\n') };
    if (!u || !act) return { err: 'Usage: service < option > | --status-all | [ service_name [ command | --full-restart ] ]', code: 1 };
    return this.c_systemctl([act, u]);
  };

  /* ---------------- journaux ---------------- */
  const PRIO = { emerg: 0, alert: 1, crit: 2, err: 3, error: 3, warning: 4, warn: 4, notice: 5, info: 6, debug: 7 };
  P.c_journalctl = function (a) {
    const { o, rest } = opts(a, ['u', 'n', 'p', 'S', 'since', 'U', 'until', 'o', 't']);
    const units = []; for (let i = 0; i < a.length; i++) { if (a[i] === '-u' || a[i] === '--unit') units.push(this.unit(a[++i])); else if (/^-u./.test(a[i]) && !/^-u[a-z]*$/.test('-')) { /* -uX */ } else if (/^--unit=/.test(a[i])) units.push(this.unit(a[i].slice(7))); }
    const xeu = a.find((x) => /^-[a-z]*u$/.test(x) && x.length > 2); if (xeu) { const i = a.indexOf(xeu); if (a[i + 1]) units.push(this.unit(a[i + 1])); }
    if (this.user !== 'root' && this.userGroups(this.user).filter((g) => g === 'adm' || g === 'systemd-journal').length === 0) return { out: 'Hint: You are currently not seeing messages from other users and the system.\n      Users in groups \'adm\', \'systemd-journal\' can see all messages.\n      Pass -q to turn off this notice.\n-- No entries --' };
    let list = this.sys.journal.slice();
    if (units.length) list = list.filter((e) => units.indexOf(e.unit) >= 0);
    if (o.t) list = list.filter((e) => e.line.split(' ')[4] && e.line.split(' ')[4].startsWith(o.t));
    const pr = o.p; if (pr) { const m = String(pr).split('..'); const hi = PRIO[m[m.length === 2 ? 1 : 0]] != null ? PRIO[m[m.length === 2 ? 1 : 0]] : +m[m.length === 2 ? 1 : 0]; const lo = m.length === 2 ? (PRIO[m[0]] != null ? PRIO[m[0]] : +m[0]) : 0; list = list.filter((e) => e.prio <= hi && e.prio >= lo); }
    const since = o.S || o.since; if (since) { let ts = null; const now = this.now(); const day = now - (now % 86400); if (since === 'today') ts = day; else if (since === 'yesterday') ts = day - 86400; else { let m; if ((m = String(since).match(/^(\d+)\s*(min|h|hour|hours|minutes?)\s*ago$/))) ts = now - (+m[1]) * (/^h/.test(m[2]) ? 3600 : 60); else if ((m = String(since).match(/^(\d{1,2}):(\d{2})/))) ts = day + (+m[1]) * 3600 + (+m[2]) * 60; } if (ts != null) list = list.filter((e) => e.ts >= ts); }
    if (o.k) list = list.filter((e) => e.unit === 'kernel');
    if (o.r) list.reverse();
    const n = o.n != null ? +o.n || 10 : (o.e || /e/.test(xeu || '') ? 1000 : null);
    if (n != null) list = list.slice(-n);
    if (!list.length) return { out: '-- No entries --' };
    const out = list.map((e) => e.line.replace(/^(\w{3}) +(\d+)/, (m, mo, d) => mo + ' ' + String(d).padStart(2, '0')));
    if (o.f) out.push('↳ Labo : le suivi en temps réel (-f) n’est pas simulé ; relance la commande après ton test.');
    if (/x/.test(xeu || '') || o.x) { const fail = list.find((e) => /Failed to start/.test(e.line)); if (fail) out.push('░░ Subject: A start job for unit ' + fail.unit + '.service has failed\n░░ The job identifier is 1234 and the job result is failed.\n░░ Les lignes juste au-dessus (priorité « err ») expliquent pourquoi.'); }
    return { out: out.join('\n') };
  };
  P.c_dmesg = function () { return { out: '[    0.000000] Linux version 6.1.0-28-amd64 (debian-kernel@lists.debian.org)\n[    1.204331] e1000 0000:00:03.0 eth0: (PCI:33MHz:32-bit) 52:54:00:12:34:56\n[    3.812004] e1000: eth0 NIC Link is Up 1000 Mbps Full Duplex, Flow Control: RX' }; };
  P.c_logger = function (a) { const { o, rest } = opts(a, ['t', 'p']); this.log(o.t || this.user, rest.join(' '), { pid: false, unit: o.t || this.user }); return { out: '' }; };

  /* ---------------- processus et ports ---------------- */
  P.c_ss = function (a) {
    const fl = a.filter((x) => x[0] === '-').join('');
    const tcp = /t/.test(fl) || !/u/.test(fl); const udp = /u/.test(fl); const listen = /l/.test(fl) || /a/.test(fl); const proc = /p/.test(fl);
    const rows = [];
    for (const u of Object.keys(this.svc)) {
      for (const p of this.unitPorts(u)) {
        if ((p.proto === 'tcp' && !tcp) || (p.proto === 'udp' && !udp)) continue;
        rows.push({ net: p.proto, state: p.proto === 'udp' ? 'UNCONN' : 'LISTEN', addr: (p.addr || '0.0.0.0') + ':' + p.port, proc: proc && this.user === 'root' ? 'users:(("' + ((UNITS[u] || {}).proc || u) + '",pid=' + this.pidOf(u) + ',fd=' + (3 + rows.length % 4) + '))' : '' });
      }
    }
    if (!listen) return { out: 'Netid State Recv-Q Send-Q    Local Address:Port      Peer Address:Port Process\n' + (tcp ? 'tcp   ESTAB 0      0         192.168.1.20:' + (this.sshPort ? this.sshPort() : 22) + '      192.168.1.10:51234' : '') };
    const both = tcp && udp;
    const head = (both ? 'Netid ' : '') + 'State  Recv-Q Send-Q Local Address:Port  Peer Address:Port Process';
    rows.sort((x, y) => x.net.localeCompare(y.net) || x.addr.localeCompare(y.addr));
    const out = rows.map((r) => (both ? r.net.padEnd(6) : '') + r.state.padEnd(7) + '0      ' + (r.net === 'udp' ? '0' : '511').padEnd(7) + r.addr.padStart(18) + '        0.0.0.0:*    ' + r.proc);
    if (proc && this.user !== 'root' && rows.length) out.push('↳ Labo : sans sudo, la colonne Process (quel programme écoute) reste vide → sudo ss ' + a.join(' '));
    return { out: [head].concat(out).join('\n') };
  };
  P.c_netstat = function (a) { return this.c_ss(a); };
  P.c_lsof = function (a) { const i = a.indexOf('-i'); const port = i >= 0 && a[i + 1] ? +String(a[i + 1]).replace(/.*:/, '') : null; const rows = []; for (const u of Object.keys(this.svc)) for (const p of this.unitPorts(u)) if (!port || +p.port === port) rows.push(((UNITS[u] || {}).proc || u).padEnd(10) + String(this.pidOf(u)).padStart(6) + ' root    3u  IPv4  ' + (12000 + rows.length) + '      0t0  ' + p.proto.toUpperCase() + ' *:' + p.port + (p.proto === 'tcp' ? ' (LISTEN)' : '')); if (this.user !== 'root') return { out: '', code: 1 }; return { out: rows.length ? 'COMMAND      PID USER   FD   TYPE DEVICE SIZE/OFF NODE NAME\n' + rows.join('\n') : '', code: rows.length ? 0 : 1 }; };
  P.procs = function () {
    const rows = [['root', 1, '/sbin/init'], ['root', 312, '/lib/systemd/systemd-journald']];
    for (const u of Object.keys(this.svc).sort()) { const s = this.svc[u]; if (!s.active) continue; const U = UNITS[u] || {}; rows.push([U.user || 'root', this.pidOf(u), U.exec || '/usr/sbin/' + u]); if (U.workers) for (let k = 1; k <= U.workers; k++) rows.push([U.workerUser || 'www-data', this.pidOf(u) + k, U.exec || '/usr/sbin/' + u]); }
    rows.push(['etudiant', 1187, '-bash']);
    if (this.user !== 'etudiant') rows.push([this.user, 1240, '-bash']);
    return rows;
  };
  P.c_ps = function (a) {
    const rows = this.procs();
    if (!a.length) return { out: '    PID TTY          TIME CMD\n   1187 pts/0    00:00:00 bash\n   1301 pts/0    00:00:00 ps' };
    return { out: 'USER         PID %CPU %MEM    VSZ   RSS TTY      STAT START   TIME COMMAND\n' + rows.map(([u, p, c]) => u.padEnd(9) + String(p).padStart(7) + '  0.0  0.' + (p % 9) + '  ' + String(18000 + p * 7).padStart(5) + ' ' + String(4000 + p).padStart(5) + ' ' + (c[0] === '-' ? 'pts/0   ' : '?       ') + ' Ss   ' + TC.strftime('%R', this.now() - 1800) + '   0:00 ' + c).join('\n') + '\n' + this.user.padEnd(9) + '   1302  0.0  0.1   9880  3420 pts/0    R+   ' + TC.strftime('%R', this.now()) + '   0:00 ps ' + a.join(' ') };
  };
  P.c_pgrep = function (a) { const pat = a.filter((x) => x[0] !== '-')[0] || ''; const hits = this.procs().filter(([, , c]) => c.includes(pat)); return { out: hits.map(([, p, c]) => a.indexOf('-a') >= 0 ? p + ' ' + c : String(p)).join('\n'), code: hits.length ? 0 : 1 }; };
  P.c_pidof = function (a) { const hits = this.procs().filter(([, , c]) => c.split('/').pop() === a[0]); return { out: hits.map(([, p]) => p).join(' '), code: hits.length ? 0 : 1 }; };
  P.c_kill = function (a) {
    const pids = a.filter((x) => /^\d+$/.test(x)).map(Number); if (!pids.length) return { err: 'kill : utilisation : kill [-s signal | -signal] pid', code: 2 };
    for (const pid of pids) {
      const u = Object.keys(this.svc).find((k) => this.svc[k].active && this.pidOf(k) === pid);
      if (!u) { if (pid === 1187) return { err: 'kill: (1187) - ↳ Labo : c’est ton propre shell, on le laisse vivre.' }; return { err: 'bash: kill: (' + pid + ') - Aucun processus de ce type', code: 1 }; }
      if (this.user !== 'root') return { err: 'bash: kill: (' + pid + ') - Opération non permise', code: 1 };
      this.svc[u].active = false; this.svc[u].failed = true; this.svc[u].cfg = null; this.svc[u].since = this.now();
      this.log('systemd', u + '.service: Main process exited, code=killed, status=15/TERM', { pid: 1, unit: u, prio: 4 });
      this.log('systemd', u + '.service: Failed with result \'signal\'.', { pid: 1, unit: u, prio: 4 });
    }
    return { out: '' };
  };
  P.c_killall = function (a) { const name = a.filter((x) => x[0] !== '-')[0]; const pids = this.procs().filter(([, , c]) => c.split('/').pop() === name).map(([, p]) => String(p)); if (!pids.length) return { err: name + ': aucun processus trouvé', code: 1 }; return this.c_kill(pids.slice(0, 1)); };
  P.c_pkill = P.c_killall;
  P.c_top = function () { return { out: 'top - ' + TC.strftime('%T', this.now()) + ' up  1:02,  1 user,  load average: 0,00, 0,01, 0,00\nTâches: ' + (this.procs().length + 80) + ' total,   1 en cours, ' + (this.procs().length + 79) + ' en veille\n↳ Labo : top est interactif ; utilise « ps aux » dans le simulateur.' }; };
  P.c_htop = P.c_top;

  /* ---------------- redémarrage ---------------- */
  P.c_reboot = function () {
    if (this.user !== 'root') return { err: 'Call to Reboot failed: Access denied\n↳ Labo : sudo reboot', code: 1 };
    this.reboot();
    return { out: 'Connexion fermée : le serveur redémarre…\n\n[ redémarrage simulé terminé — ' + TC.fmt.date(this.now()) + ' ]\nsrv-ciel login: etudiant\nLes services « enabled » ont démarré ; les règles non enregistrées (iptables) ont disparu.' };
  };
  P.c_shutdown = function (a) { if (a.indexOf('-r') >= 0) return this.c_reboot([]); return { err: 'shutdown : dans le labo, seul le redémarrage est simulé : sudo shutdown -r now (ou sudo reboot)' }; };
  P.c_poweroff = function () { return { err: 'poweroff : ↳ Labo : éteindre la machine fermerait le labo ; utilise sudo reboot pour tester la persistance.' }; };
  P.reboot = function () {
    const sys = this.sys;
    for (const u in this.svc) { if (this.svc[u].active) this.unitStop(u); this.svc[u].failed = false; }
    this.log('systemd', 'Shutting down.', { pid: 1, unit: 'systemd' });
    this.tick(75);
    if (TC.onReboot) for (const fn of TC.onReboot) fn(this);
    this.log('kernel', 'Linux version 6.1.0-28-amd64 (debian-kernel@lists.debian.org) #1 SMP PREEMPT_DYNAMIC Debian 6.1.119-1', { pid: false, unit: 'kernel' });
    const order = Object.keys(this.svc).sort((a, b) => ((UNITS[a] || {}).order || 50) - ((UNITS[b] || {}).order || 50));
    for (const u of order) if (this.svc[u].enabled && this.unitKnown(u)) this.unitStart(u);
    sys.sess = []; this.user = 'etudiant'; this.cwd = (this.users.etudiant || {}).home || '/';
    sys.ask = null; sys.cont = null;
    this.cronReboot();
  };

  /* ------------------------------------------------------------------
     cron
     ------------------------------------------------------------------ */
  const NAMES = { mon: ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'], dow: ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'] };
  const FIELDS = [['minute', 0, 59], ['hour', 0, 23], ['day-of-month', 1, 31], ['month', 1, 12], ['day-of-week', 0, 7]];
  const MACROS = { '@yearly': '0 0 1 1 *', '@annually': '0 0 1 1 *', '@monthly': '0 0 1 * *', '@weekly': '0 0 * * 0', '@daily': '0 0 * * *', '@midnight': '0 0 * * *', '@hourly': '0 * * * *' };
  function cronField(s, k) {
    const [name, lo, hi] = FIELDS[k]; const set = new Set();
    const num = (x) => { x = x.toLowerCase(); if (k === 3 && NAMES.mon.indexOf(x) >= 0) return NAMES.mon.indexOf(x) + 1; if (k === 4 && NAMES.dow.indexOf(x) >= 0) return NAMES.dow.indexOf(x); return /^\d+$/.test(x) ? +x : NaN; };
    for (const part of s.split(',')) {
      const m = part.match(/^(\*|[\w]+(?:-[\w]+)?)(?:\/(\d+))?$/); if (!m) return { err: 'bad ' + name };
      let a1 = lo, b1 = hi;
      if (m[1] !== '*') { const r = m[1].split('-'); a1 = num(r[0]); b1 = r.length > 1 ? num(r[1]) : (m[2] ? hi : a1); }
      const st = m[2] ? +m[2] : 1;
      if (isNaN(a1) || isNaN(b1) || a1 < lo || b1 > hi || a1 > b1 || st < 1) return { err: 'bad ' + name };
      for (let v = a1; v <= b1; v += st) set.add(k === 4 && v === 7 ? 0 : v);
    }
    return { set, star: s === '*' || s.startsWith('*/') };
  }
  // analyse un crontab ; system : un champ utilisateur en plus (/etc/crontab, /etc/cron.d)
  function parseCron(text, system) {
    const jobs = []; const errors = []; const env = {};
    text.split('\n').forEach((raw, i) => {
      const l = raw.trim(); if (!l || l[0] === '#') return;
      let m;
      if ((m = l.match(/^([A-Za-z_]\w*)\s*=\s*(.*)$/))) { env[m[1]] = m[2].replace(/^["']|["']$/g, ''); return; }
      let fields, rest;
      if (l[0] === '@') {
        const mm = l.match(/^(@\w+)\s+([\s\S]*)$/); if (!mm) { errors.push({ line: i + 1, msg: 'bad command' }); return; }
        if (mm[1] === '@reboot') { const r = system ? mm[2].match(/^(\S+)\s+([\s\S]+)$/) : [null, null, mm[2]]; if (!r) { errors.push({ line: i + 1, msg: 'bad username' }); return; } jobs.push({ reboot: true, user: r[1], cmd: r[2].trim(), line: i + 1, raw: l }); return; }
        if (!MACROS[mm[1]]) { errors.push({ line: i + 1, msg: 'bad time specifier' }); return; }
        fields = MACROS[mm[1]].split(' '); rest = mm[2];
      } else { const parts = l.split(/\s+/); fields = parts.slice(0, 5); rest = l.split(/\s+/).slice(5).join(' '); if (fields.length < 5) { errors.push({ line: i + 1, msg: ['bad minute', 'bad hour', 'bad day-of-month', 'bad month', 'bad day-of-week'][Math.min(fields.length, 4)] }); return; } }
      const parsed = []; for (let k = 0; k < 5; k++) { const r = cronField(fields[k], k); if (r.err) { errors.push({ line: i + 1, msg: r.err }); return; } parsed.push(r); }
      let user = null; let cmd = rest.trim();
      if (system) { const mm = cmd.match(/^(\S+)\s+([\s\S]+)$/); if (!mm) { errors.push({ line: i + 1, msg: 'bad username' }); return; } user = mm[1]; cmd = mm[2]; }
      if (!cmd) { errors.push({ line: i + 1, msg: 'bad command' }); return; }
      jobs.push({ f: parsed, user, cmd, line: i + 1, raw: l });
    });
    return { jobs, errors, env };
  }
  TC.parseCron = parseCron;
  function cronMatch(j, ts) {
    const d = new Date(ts * 1000);
    const [mi, h, dom, mon, dow] = j.f;
    if (!mi.set.has(d.getUTCMinutes()) || !h.set.has(d.getUTCHours()) || !mon.set.has(d.getUTCMonth() + 1)) return false;
    const a1 = dom.set.has(d.getUTCDate()), b1 = dow.set.has(d.getUTCDay());
    if (!dom.star && !dow.star) return a1 || b1;
    return a1 && b1;
  }
  TC.cronMatch = cronMatch;
  P.cronSources = function () {
    const src = [];
    const spool = this.node('/var/spool/cron/crontabs');
    if (spool) for (const u of Object.keys(spool.ch).sort()) { const n = spool.ch[u]; if (n.t === 'f' && this.users[u]) src.push({ file: '/var/spool/cron/crontabs/' + u, user: u, p: parseCron(n.c, false) }); }
    const et = this.node('/etc/crontab'); if (et) src.push({ file: '/etc/crontab', system: true, p: parseCron(et.c, true) });
    const cd = this.node('/etc/cron.d'); if (cd) for (const k of Object.keys(cd.ch).sort()) { if (/[.~]/.test(k)) continue; const n = cd.ch[k]; if (n.t === 'f') src.push({ file: '/etc/cron.d/' + k, system: true, p: parseCron(n.c, true) }); }
    return src;
  };
  P.cronJobs = function () { const out = []; for (const s of this.cronSources()) for (const j of s.p.jobs) out.push(Object.assign({}, j, { user: j.user || s.user, file: s.file, env: s.p.env })); return out; };
  P.cronRun = function (j) {
    const sys = this.sys; const pid = 2000 + ((sys.cronN = (sys.cronN || 0) + 1) % 7000);
    if (!this.users[j.user]) { this.log('cron', '(' + j.user + ') ERROR (getpwnam() failed)', { pid: 500, unit: 'cron', prio: 3 }); return; }
    this.log('CRON', '(' + j.user + ') CMD (' + j.cmd + ')', { pid, unit: 'cron' });
    const prevEnv = sys.env; sys.env = Object.assign({ SHELL: '/bin/sh', PATH: '/usr/bin:/bin', HOME: this.users[j.user].home, LOGNAME: j.user }, j.env || {});
    sys.inCron = true;
    let r;
    try { r = this.sh(j.cmd, { user: j.user }); } finally { sys.env = prevEnv; sys.inCron = false; }
    if (r.out || r.err) this.log('CRON', '(CRON) info (No MTA installed, discarding output)', { pid, unit: 'cron' });
    (sys.cronLog || (sys.cronLog = [])).push({ ts: this.now(), user: j.user, cmd: j.cmd, code: r.code, out: (r.out + r.err).slice(0, 400) });
    if (sys.cronLog.length > 60) sys.cronLog.splice(0, sys.cronLog.length - 60);
  };
  P.runPartsList = function (dir) {
    const d = this.node(dir); if (!d || d.t !== 'd') return [];
    return Object.keys(d.ch).sort().filter((k) => /^[A-Za-z0-9_-]+$/.test(k) && d.ch[k].t === 'f' && (d.ch[k].mode & 0o111)).map((k) => dir.replace(/\/$/, '') + '/' + k);
  };
  B['run-parts'] = function (a, ctx) {
    const dir = a.filter((x) => x[0] !== '-').pop();
    if (!dir || !this.node(dir)) { ctx.err('run-parts: failed to open directory ' + (dir || '') + ': No such file or directory\n'); return 1; }
    let code = 0;
    for (const f of this.runPartsList(dir)) { if (a.indexOf('--test') >= 0) { ctx.out(f + '\n'); continue; } const r = this.runFile(f, [], ctx, true); if (r) code = r; }
    return code;
  };
  P.cronReboot = function () { const s = this.svc.cron; if (!s || !s.active) return; for (const j of this.cronJobs()) if (j.reboot) this.cronRun(j); };
  // fait passer le temps minute par minute ; exécute les tâches dues
  P.advance = function (sec) {
    const sys = this.sys; const end = sys.clock + sec; let runs = 0; const done = [];
    let t = sys.clock - (sys.clock % 60) + 60;
    const dailyAt = (ts) => { const d = new Date(ts * 1000); return d.getUTCHours() === 6 && d.getUTCMinutes() === 25; };
    while (t <= end) {
      sys.clock = t;
      if (this.svc.cron && this.svc.cron.active) {
        for (const j of this.cronJobs()) {
          if (j.reboot || !cronMatch(j, t)) continue;
          const rp = j.cmd.match(/run-parts(?:\s+--\S+)*\s+(\S+)\s*$/);
          if (rp && !this.runPartsList(rp[1]).length) continue;            // rien à lancer dans ce dossier
          if (++runs > 400) break;
          this.cronRun(j); done.push(TC.fmt.iso(t) + '  (' + j.user + ') ' + j.cmd);
        }
        for (const [dir, ok] of [['/etc/cron.daily', dailyAt(t)]]) {
          if (!ok) continue; const d = this.node(dir); if (!d) continue;
          for (const k of Object.keys(d.ch).sort()) { const n = d.ch[k]; if (n.t !== 'f' || !(n.mode & 0o100) || /\./.test(k)) continue; this.cronRun({ user: 'root', cmd: dir + '/' + k }); done.push(TC.fmt.iso(t) + '  (root) ' + dir + '/' + k + ' (run-parts)'); runs++; }
        }
      }
      if (runs > 400) break;
      t += 60;
    }
    sys.clock = end;
    return done;
  };
  function parseDur(s) {
    if (!s) return null; let tot = 0; let m; const re = /(\d+)\s*(j|d|h|min|m|s)?/g; let any = false;
    while ((m = re.exec(s))) { any = true; const n = +m[1]; tot += n * ({ j: 86400, d: 86400, h: 3600, min: 60, m: 60, s: 1 }[m[2] || 'min']); }
    return any ? tot : null;
  }
  P.c_avance = function (a) {
    const sec = parseDur(a.join(''));
    if (!sec) return { err: 'Utilisation (outil du labo) : avance DURÉE   ex : avance 30min · avance 2h · avance 1j · avance 7j\nFait passer le temps du serveur : les tâches cron prévues s’exécutent réellement.' };
    if (sec > 31 * 86400) return { err: 'avance : 31 jours maximum' };
    const before = this.now();
    const done = this.advance(sec);
    const head = 'Il est maintenant ' + TC.fmt.date(this.now()) + ' (+' + Math.round(sec / 60) + ' min depuis ' + TC.strftime('%a %d %R', before) + ').';
    if (!this.svc.cron || !this.svc.cron.active) return { out: head + '\n↳ Labo : le service cron est arrêté : aucune tâche planifiée ne s’est exécutée.' };
    return { out: head + '\n' + (done.length ? 'Tâches cron exécutées :\n' + done.slice(0, 30).map((x) => '  ' + x).join('\n') + (done.length > 30 ? '\n  … et ' + (done.length - 30) + ' autres' : '') + '\n(détail : grep CRON /var/log/syslog)' : 'Aucune tâche cron n’était prévue pendant cette période.') };
  };
  P.c_attendre = P.c_avance;
  P.c_quand = function (a) {
    let expr = a.join(' ').trim(); if (!expr) return { err: 'Utilisation (outil du labo) : quand "30 2 * * 1-5"   → explique la planification et donne les prochaines exécutions' };
    if (MACROS[expr]) expr = MACROS[expr];
    const parts = expr.split(/\s+/).slice(0, 5); if (parts.length < 5) return { err: 'quand : il faut 5 champs : minute heure jour-du-mois mois jour-de-la-semaine' };
    const p = parseCron(parts.join(' ') + ' x', false); if (p.errors.length) return { err: 'quand : ' + p.errors[0].msg + ' (vérifie ce champ)' };
    const j = p.jobs[0]; const D = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
    const desc = (k, w) => { const f = j.f[k]; if (f.star && parts[k] === '*') return null; const v = [...f.set].sort((x, y) => x - y); return w(v); };
    const lines = [];
    lines.push('minute        ' + parts[0].padEnd(8) + '→ ' + (parts[0] === '*' ? 'chaque minute' : [...j.f[0].set].sort((x, y) => x - y).join(', ')));
    lines.push('heure         ' + parts[1].padEnd(8) + '→ ' + (parts[1] === '*' ? 'chaque heure' : [...j.f[1].set].sort((x, y) => x - y).map((h) => h + ' h').join(', ')));
    lines.push('jour du mois  ' + parts[2].padEnd(8) + '→ ' + (desc(2, (v) => 'le ' + v.join(', ')) || 'tous les jours'));
    lines.push('mois          ' + parts[3].padEnd(8) + '→ ' + (desc(3, (v) => v.map((x) => ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'][x - 1]).join(', ')) || 'tous les mois'));
    lines.push('jour semaine  ' + parts[4].padEnd(8) + '→ ' + (desc(4, (v) => v.map((x) => D[x]).join(', ')) || 'tous les jours'));
    if (!j.f[2].star && !j.f[4].star) lines.push('⚠ jour du mois ET jour de la semaine sont fixés : cron lance la tâche si L’UN OU L’AUTRE correspond.');
    const next = []; let t = this.now() - (this.now() % 60) + 60;
    for (let k = 0; k < 60 * 24 * 400 && next.length < 5; k++, t += 60) if (cronMatch(j, t)) next.push(TC.fmt.date(t));
    lines.push('', 'Prochaines exécutions :', ...next.map((x) => '  ' + x));
    return { out: lines.join('\n') };
  };
  const CRON_TPL = '# Modifiez ce fichier pour planifier des tâches avec cron.\n#\n# Une ligne = une tâche : 5 champs de date puis la commande.\n#\n# Exemple : sauvegarde de tous les comptes à 5 h du matin chaque semaine :\n# 0 5 * * 1 tar -zcf /var/backups/home.tgz /home/\n#\n# Pour plus d\'informations : man 5 crontab\n#\n# m h  dom mon dow   commande\n';
  B.crontab = function (a, ctx) {
    const { o, rest } = opts(a, ['u']);
    const u = o.u || this.user;
    if (o.u && this.user !== 'root') { ctx.err('crontab: must be privileged to use -u\n'); return 1; }
    if (!this.users[u]) { ctx.err('crontab: user `' + u + '\' unknown\n'); return 1; }
    const path = '/var/spool/cron/crontabs/' + u; const n = this.node(path);
    if (o.l) { if (!n) { ctx.err('no crontab for ' + u + '\n'); return 1; } ctx.out(n.c); return 0; }
    if (o.r) { if (!n) { ctx.err('no crontab for ' + u + '\n'); return 1; } delete this.node('/var/spool/cron/crontabs').ch[u]; this.log('crontab', '(' + u + ') DELETE (' + u + ')', { unit: 'cron' }); return 0; }
    if (o.e) {
      if (!n) ctx.err('no crontab for ' + u + ' - using an empty one\n');
      const prev = this.user; this.user = 'root';
      this.sys.edit = { path, user: 'root', text: n ? n.c : CRON_TPL, isNew: !n, ro: false, hook: 'crontab', cronUser: u, display: '/tmp/crontab.Xb3Q2k/crontab' };
      this.user = prev; return 0;
    }
    if (rest[0]) {
      const src = rest[0] === '-' ? (ctx.stdin || '') : this.read(rest[0]);
      if (src == null) { ctx.err('crontab: ' + rest[0] + ': Aucun fichier ou dossier de ce type\n'); return 1; }
      const r = this.installCrontab(u, src); if (!r.ok) { ctx.err(r.msg + '\n'); return 1; } return 0;
    }
    ctx.err('crontab: usage error: file name must be specified for replace\nusage:\tcrontab [-u user] file\n\tcrontab [-u user] [ -e | -l | -r ]\n'); return 1;
  };
  P.installCrontab = function (u, text) {
    const p = parseCron(text, false);
    if (p.errors.length) return { ok: false, msg: '"/tmp/crontab.Xb3Q2k/crontab":' + p.errors[0].line + ': ' + p.errors[0].msg + '\nerrors in crontab file, can\'t install.' };
    this.mkdirs('/var/spool/cron/crontabs', 0o1730, 'root', 'crontab');
    this.put('/var/spool/cron/crontabs/' + u, text, 0o600, u, 'crontab');
    this.log('crontab', '(' + u + ') REPLACE (' + u + ')', { unit: 'cron' });
    if (this.svc.cron && this.svc.cron.active) this.log('cron', '(' + u + ') RELOAD (crontabs/' + u + ')', { unit: 'cron' });
    return { ok: true, msg: 'crontab: installing new crontab' };
  };
  P.hook_crontab = function (ed, text) {
    const r = this.installCrontab(ed.cronUser, text);
    if (!r.ok) return { ok: false, msg: r.msg.replace('\n', ' — ') + ' (corrige la ligne, puis enregistre à nouveau)' };
    ed.text = text; ed.isNew = false;
    return { ok: true, msg: '[ ' + r.msg + ' ]', close: true };
  };
  P.hook_cronfile = function (ed, text) {
    const p = parseCron(text, true);
    const e = this.writeFile(ed.path, text, false); if (e) return { ok: false, msg: '[ Erreur d’écriture : Permission non accordée ]' };
    ed.text = text;
    if (p.errors.length) { this.log('cron', '(*system*' + ed.path.split('/').pop() + ') ERROR (Syntax error, this crontab file will be ignored)', { unit: 'cron', prio: 3 }); return { ok: true, msg: '[ enregistré — mais cron ignorera ce fichier : ligne ' + p.errors[0].line + ' : ' + p.errors[0].msg + ' ]' }; }
    if (this.svc.cron && this.svc.cron.active) this.log('cron', '(*system*' + ed.path.split('/').pop() + ') RELOAD (' + ed.path + ')', { unit: 'cron' });
    return { ok: true, msg: '[ ' + text.split('\n').length + ' lignes écrites ]' };
  };
  // les fichiers /etc/crontab et /etc/cron.d/* ouverts dans nano sont vérifiés à l'enregistrement
  const open0 = P.openEditor;
  P.openEditor = function (path, hook, extra) {
    const abs = this.abs(path);
    if (!hook && (abs === '/etc/crontab' || /^\/etc\/cron\.d\/[^/]+$/.test(abs))) hook = 'cronfile';
    return open0.call(this, path, hook, extra);
  };
  P.c_timedatectl = function () { return { out: '               Local time: ' + TC.fmt.date(this.now()) + '\n           Universal time: ' + TC.strftime('%a %F %T', this.now() - 3600) + ' UTC\n                Time zone: Europe/Paris (CET, +0100)\nSystem clock synchronized: yes\n              NTP service: active' }; };
  // cron : le PATH réduit (/usr/bin:/bin) ne contient pas /usr/sbin
  const exec0 = P.execArgv;
  P.execArgv = function (argv, ctx) {
    if (this.sys.inCron && !argv[0].includes('/') && !TC.BUILTIN[argv[0]] && !(ctx.funcs && ctx.funcs[argv[0]])) {
      const p = TC.CMD_PATH[argv[0]] || '';
      if (/^\/(usr\/)?sbin\//.test(p) || /^\/usr\/local\//.test(this.which(argv[0]) || '')) { ctx.err('/bin/sh: 1: ' + argv[0] + ': not found\n'); return 127; }
    }
    return exec0.call(this, argv, ctx);
  };

  /* ---------------- unités de base ---------------- */
  UNITS.cron = { pkg: 'cron', desc: 'Regular background program processing daemon', docs: 'man:cron(8)', proc: 'cron', exec: '/usr/sbin/cron -f', ident: 'cron', order: 90,
    startLogs: (t) => ['(CRON) INFO (pidfile fd = 3)', '(CRON) INFO (Running @reboot jobs)'] };
  UNITS.mosquitto = {
    pkg: 'mosquitto', desc: 'Mosquitto MQTT Broker', docs: 'man:mosquitto.conf(5)', proc: 'mosquitto', exec: '/usr/sbin/mosquitto -c /etc/mosquitto/mosquitto.conf', ident: 'mosquitto', user: 'mosquitto',
    files(t) { const all = []; const main = t.read('/etc/mosquitto/mosquitto.conf'); if (main != null) all.push(['/etc/mosquitto/mosquitto.conf', main]); const d = t.node('/etc/mosquitto/conf.d'); if (d) for (const k of Object.keys(d.ch).sort()) if (/\.conf$/.test(k) && d.ch[k].t === 'f') all.push(['/etc/mosquitto/conf.d/' + k, d.ch[k].c]); return all; },
    check(t) {
      const KNOWN = ['listener', 'allow_anonymous', 'password_file', 'acl_file', 'persistence', 'persistence_location', 'log_dest', 'log_type', 'include_dir', 'pid_file', 'max_connections', 'bind_address', 'protocol', 'cafile', 'certfile', 'keyfile', 'require_certificate', 'port', 'connection_messages', 'log_timestamp', 'autosave_interval', 'user'];
      const errors = []; const ts = t.now();
      for (const [f, text] of UNITS.mosquitto.files(t)) text.split('\n').forEach((l, i) => {
        const s = l.trim(); if (!s || s[0] === '#') return; const k = s.split(/\s+/)[0];
        if (KNOWN.indexOf(k) < 0) errors.push(ts + ': Error: Unknown configuration variable "' + k + '".', ts + ': Error found at ' + f + ':' + (i + 1) + '.');
        else if (k === 'listener' && !/^listener\s+\d+(\s+\S+)?$/.test(s)) errors.push(ts + ': Error: Invalid listener port in ' + f + ':' + (i + 1) + '.');
        else if (k === 'password_file' && !t.node(s.split(/\s+/)[1])) errors.push(ts + ': Error: Unable to open pwfile "' + s.split(/\s+/)[1] + '".');
      });
      return { errors };
    },
    load(t) { const cfg = { listeners: [], anon: null }; for (const [, text] of UNITS.mosquitto.files(t)) for (const l of text.split('\n')) { const m = l.trim().match(/^listener\s+(\d+)(?:\s+(\S+))?/); if (m) cfg.listeners.push({ port: +m[1], addr: m[2] || '0.0.0.0' }); const a = l.trim().match(/^allow_anonymous\s+(true|false)/); if (a) cfg.anon = a[1] === 'true'; } return cfg; },
    ports(t, cfg) { return cfg.listeners.length ? cfg.listeners.map((l) => ({ proto: 'tcp', port: l.port, addr: l.addr })) : [{ proto: 'tcp', port: 1883, addr: '127.0.0.1' }]; },
    startLogs(t, cfg) { const ts = t.now(); return [ts + ': mosquitto version 2.0.11 starting', ts + ': Config loaded from /etc/mosquitto/mosquitto.conf.'].concat(cfg.listeners.length ? cfg.listeners.map((l) => ts + ': Opening ipv4 listen socket on port ' + l.port + '.') : [ts + ': Starting in local only mode. Connections will only be possible from clients running on this machine.', ts + ': Create a configuration file which defines a listener to allow remote access.']).concat([ts + ': mosquitto version 2.0.11 running']); },
  };
  UNITS['netfilter-persistent'] = { pkg: 'netfilter-persistent', desc: 'netfilter persistent configuration', type: 'oneshot', proc: 'netfilter-persistent', exec: '/usr/sbin/netfilter-persistent start', order: 5,
    onStart(t) { const r = t.read('/etc/iptables/rules.v4'); if (r) t.iptRestore(r); } };
  PKGS['netfilter-persistent'].files = (t) => { t.mkdirs('/etc/iptables'); };
  PKGS['iptables-persistent'].files = (t) => { t.mkdirs('/etc/iptables'); t.put('/etc/iptables/rules.v4', t.iptSave()); t.put('/etc/iptables/rules.v6', '# Generated by ip6tables-save\n*filter\n:INPUT ACCEPT [0:0]\n:FORWARD ACCEPT [0:0]\n:OUTPUT ACCEPT [0:0]\nCOMMIT\n'); };
  PKGS['iptables-persistent'].setupMsg = 'Les règles IPv4 actuelles ont été enregistrées dans /etc/iptables/rules.v4.';
  CMD_PKG['netfilter-persistent'] = 'netfilter-persistent';

  /* ---------------- iptables : sauvegarde / restauration / perte au redémarrage ---------------- */
  P.iptSave = function () {
    const T = this.ipt.filter; const lines = ['# Generated by iptables-save v1.8.9 (nf_tables) on ' + TC.fmt.date(this.now()), '*filter'];
    for (const ch of Object.keys(T)) lines.push(':' + ch + ' ' + T[ch].policy + ' [0:0]');
    for (const ch of Object.keys(T)) for (const r of T[ch].rules) lines.push(TC.ruleSpec(ch, r));
    lines.push('COMMIT', '# Completed on ' + TC.fmt.date(this.now()));
    return lines.join('\n') + '\n';
  };
  P.iptRestore = function (text) {
    const T = this.ipt.filter; for (const ch in T) { T[ch].rules = []; }
    for (const l of text.split('\n')) {
      const s = l.trim(); if (!s || s[0] === '#' || s === 'COMMIT' || s[0] === '*') continue;
      let m; if ((m = s.match(/^:(\w+)\s+(ACCEPT|DROP)/))) { if (T[m[1]]) T[m[1]].policy = m[2]; continue; }
      const a = TC.tokens ? TC.tokens(s) : s.split(/\s+/);
      const ch = a[a.indexOf('-A') + 1]; if (!T[ch]) return 'iptables-restore: line failed: ' + s;
      const r = TC.parseRule(a); if (r.err) return 'iptables-restore v1.8.9 (nf_tables): ' + r.err.replace(/^iptables v1\.8\.9: /, '') + '\nError occurred at line: ' + s;
      T[ch].rules.push(r.rule);
    }
    return null;
  };
  P.c_iptables_save = function () { if (this.user !== 'root') return { err: 'iptables-save v1.8.9 (nf_tables): Could not fetch rule set generation id: Permission denied (you must be root)', code: 1 }; return { out: this.iptSave(), raw: true }; };
  P.c_iptables_restore = function (a, input) { if (this.user !== 'root') return { err: 'iptables-restore v1.8.9 (nf_tables): Permission denied (you must be root)', code: 1 }; const f = a.filter((x) => x[0] !== '-')[0]; const text = f ? this.read(f) : input; if (text == null) return { err: 'iptables-restore: impossible d’ouvrir ' + f, code: 1 }; const e = this.iptRestore(text); return e ? { err: e, code: 1 } : { out: '' }; };
  P.c_netfilter_persistent = function (a) { if (this.user !== 'root') return { err: 'netfilter-persistent : Permission non accordée', code: 1 }; if (a[0] === 'save') { this.put('/etc/iptables/rules.v4', this.iptSave()); return { out: 'run-parts: executing /usr/share/netfilter-persistent/plugins.d/15-ip4tables save\nrun-parts: executing /usr/share/netfilter-persistent/plugins.d/25-ip6tables save' }; } if (a[0] === 'reload' || a[0] === 'start') { const r = this.read('/etc/iptables/rules.v4'); if (r) this.iptRestore(r); return { out: 'run-parts: executing /usr/share/netfilter-persistent/plugins.d/15-ip4tables start' }; } return { err: 'Usage: netfilter-persistent {start|stop|restart|reload|force-reload|save|flush}' }; };
  (TC.onReboot = TC.onReboot || []).push((t) => { const T = t.ipt.filter; for (const ch in T) { T[ch].rules = []; T[ch].policy = 'ACCEPT'; } });

  TC.HELP.push('Paquets  : apt update · apt install [-y] PAQUET · apt remove · apt list --installed · dpkg -l',
    'Services : systemctl status|start|stop|restart|reload|enable [--now]|disable|is-active SERVICE · service SERVICE status',
    'Journaux : journalctl -u SERVICE [-n 20] [-p err] [-xe] [--since today] · tail /var/log/syslog · /var/log/auth.log',
    'Système  : ps aux · ss -tulnp · kill PID · sudo reboot · date · uptime · df -h · free -h',
    'Cron     : crontab -e | -l | -r · /etc/crontab · /etc/cron.d/   — outils du labo : avance 1j · quand "30 2 * * 1-5"');
  TC.INIT.push((t, sys) => {
    sys.pkgs = {}; for (const p of BASE_PKGS) sys.pkgs[p] = (PKGS[p] || {}).ver || '1.0';
    for (const u of Object.keys(t.svc)) { const s = t.svc[u]; s.failed = false; if (s.active) s.since = TC.fmt ? t.now() - 1800 : 0; }
    if (!t.svc.cron) t.svc.cron = { active: true, enabled: true };
    if (!t.node('/etc/crontab')) t.put('/etc/crontab', '# /etc/crontab : crontab du système\n# Contrairement aux crontabs des utilisateurs, ce fichier et ceux de /etc/cron.d\n# ont un champ UTILISATEUR après les 5 champs de date.\nSHELL=/bin/sh\nPATH=/usr/local/sbin:/usr/local/bin:/sbin:/bin:/usr/sbin:/usr/bin\n\n# Exemple de définition d\'une tâche :\n# .---------------- minute (0 - 59)\n# |  .------------- heure (0 - 23)\n# |  |  .---------- jour du mois (1 - 31)\n# |  |  |  .------- mois (1 - 12) OU jan,feb,mar,apr …\n# |  |  |  |  .---- jour de la semaine (0 - 6) (dimanche = 0 ou 7) OU sun,mon,tue,wed,thu,fri,sat\n# |  |  |  |  |\n# *  *  *  *  * utilisateur commande\n17 *\t* * *\troot\tcd / && run-parts --report /etc/cron.hourly\n');
    for (const d of ['/etc/cron.d', '/etc/cron.hourly', '/etc/cron.daily', '/etc/cron.weekly', '/etc/cron.monthly']) if (!t.node(d)) t.mkdirs(d);
    if (!t.node('/var/spool/cron/crontabs')) t.mkdirs('/var/spool/cron/crontabs', 0o1730, 'root', 'crontab');
    if (!t.node('/etc/mosquitto/mosquitto.conf')) { t.put('/etc/mosquitto/mosquitto.conf', '# Place your local configuration in /etc/mosquitto/conf.d/\n#\n# A full description of the configuration file is at\n# /usr/share/doc/mosquitto/examples/mosquitto.conf.example\n\npid_file /run/mosquitto/mosquitto.pid\n\npersistence true\npersistence_location /var/lib/mosquitto/\n\nlog_dest file /var/log/mosquitto/mosquitto.log\n\ninclude_dir /etc/mosquitto/conf.d\n'); t.mkdirs('/etc/mosquitto/conf.d'); t.mkdirs('/var/log/mosquitto', 0o755, 'mosquitto' in t.users ? 'mosquitto' : 'root'); }
    t.mkdirs('/var/log/apache2', 0o750, 'root', 'adm');
    // journal de démarrage
    const ts0 = sys.clock - 1800; const keep = sys.clock; sys.clock = ts0;
    t.log('kernel', 'Linux version 6.1.0-28-amd64 (debian-kernel@lists.debian.org) #1 SMP PREEMPT_DYNAMIC Debian 6.1.119-1', { pid: false, unit: 'kernel', file: null });
    for (const u of Object.keys(t.svc).sort()) if (t.svc[u].active) { t.log('systemd', 'Started ' + u + '.service - ' + ((UNITS[u] || {}).desc || u) + '.', { pid: 1, unit: u, file: null }); sys.clock += 2; }
    sys.clock = keep;
  });
  return TC;
});
