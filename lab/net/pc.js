/* Invite de commandes des PC / serveurs / portables du labo (style Windows, en français).
   Toutes les commandes utilisent le moteur : rien n'est préenregistré. */
(function (root, f) {
  if (typeof module === 'object' && module.exports) module.exports = f(require('./addr.js'), require('./engine.js'), require('./cli.js'));
  else root.NetPC = f(root.NetAddr, root.NetEngine, root.NetCLI);
})(this, function (A, E, CLI) {
  'use strict';
  class PcConsole {
    constructor(net, devId, onChange) { this.net = net; this.devId = devId; this.history = []; this.remote = null; this.awaiting = null; this.onChange = onChange || (() => {}); this.lastSim = null; }
    get d() { return this.net.dev(this.devId); }
    prompt() {
      if (this.remote) return this.remote.prompt();
      if (this.awaiting) return '';
      return 'C:\\>';
    }
    exec(line) {
      if (this.awaiting) return this._answer(line);
      if (this.remote) {
        const t = String(line).trim().toLowerCase();
        if ((t === 'exit' || t === 'logout') && (this.remote.mode === 'user' || this.remote.mode === 'priv')) {
          const h = this.remote.d.cfg.hostname; this.remote = null; return '\n[Connexion à ' + h + ' fermée]';
        }
        const out = this.remote.exec(line); this.onChange(this); return out;
      }
      const raw = String(line || '').trim();
      if (!raw) return '';
      this.history.push(raw);
      const [cmd0, ...args] = raw.split(/\s+/); const cmd = cmd0.toLowerCase();
      try {
        switch (cmd) {
          case 'ipconfig': return this.ipconfig(args.map((a) => a.toLowerCase()));
          case 'ping': return this.ping(args);
          case 'tracert': case 'traceroute': return this.tracert(args);
          case 'arp': return this.arp(args);
          case 'nslookup': return this.nslookup(args);
          case 'curl': case 'navigateur': case 'web': return this.curl(args);
          case 'mbpoll': return this.mbpoll(args);
          case 'ssh': return this.ssh(args);
          case 'telnet': return this.telnet(args);
          case 'cls': return '\f';
          case 'hostname': return this.d.name;
          case 'help': case 'aide': case '?':
            return 'Commandes disponibles (simulation pédagogique) :\n  ipconfig [/all | /release | /renew]\n  ping [-n N] <adresse ou nom>\n  tracert <adresse>\n  arp -a\n  nslookup <nom>\n  curl [-i] http://<adresse>[:port][/chemin]   (requête HTTP)\n  mbpoll [-a esclave] [-r registre] [-c nombre] [-t 4|3|0] <adresse> [valeurs]   (Modbus TCP)\n  ssh -l <utilisateur> <adresse>\n  telnet <adresse>\n  cls';
          default: return '\'' + cmd0 + '\' n’est pas reconnu en tant que commande interne\nou externe, un programme exécutable ou un fichier de commandes.\n(Tapez « help » pour la liste des commandes du labo.)';
        }
      } finally { this.onChange(this); }
    }
    _addr() { return this.net.hostAddr(this.d); }
    ipconfig(args) {
      const d = this.d;
      if (args[0] === '/release') { if (!d.cfg.dhcp) return 'L’opération a échoué : cette carte est configurée en adresse IP statique (passez en DHCP).'; d.cfg.lease = null; this.net.invalidate(); return '\nConfiguration IP de Windows\n\nCarte Ethernet ' + E.TYPES[d.type].ports[0] + ' :\n   Adresse IPv4. . . . . . . . . . . . . .: 0.0.0.0'; }
      if (args[0] === '/renew') {
        if (!d.cfg.dhcp) return 'L’opération a échoué : cette carte est configurée en adresse IP statique (passez en DHCP).';
        const r = this.net.dhcp(d.name); this.lastSim = r.sim;
        if (!r.ok) return 'Une erreur s’est produite lors du renouvellement de l’interface ' + E.TYPES[d.type].ports[0] + ' :\nimpossible de contacter votre serveur DHCP. La demande a dépassé le délai d’attente.\nAdresse APIPA attribuée : ' + r.apipa + '\n↳ Labo : ' + r.reason;
        return this.ipconfig([]);
      }
      const a = this._addr(); const all = args[0] === '/all';
      const mac = this.net.macOfPort(d, E.TYPES[d.type].ports[0]);
      let o = '\nConfiguration IP de Windows\n\n' + (d.type === 'laptop' ? 'Carte réseau sans fil Wi-Fi :' : 'Carte Ethernet ' + E.TYPES[d.type].ports[0] + ' :') + '\n\n';
      if (all) o += '   Adresse physique . . . . . . . . . . .: ' + E.macDash(mac) + '\n   DHCP activé. . . . . . . . . . . . . .: ' + (d.cfg.dhcp ? 'Oui' : 'Non') + '\n';
      const i6 = this.net.l3if6(d)[0];
      if (i6) { for (const x of i6.addrs) o += '   Adresse IPv6. . . . . . . . . . . . . .: ' + A.ip6fmt(x.ip) + '\n'; o += '   Adresse IPv6 de liaison locale. . . . .: ' + A.ip6fmt(i6.ll) + '%2\n'; }
      if (!a) return o + '   Adresse IPv4. . . . . . . . . . . . . .: ' + (d.cfg.dhcp ? '(aucun bail DHCP : tapez « ipconfig /renew »)' : 'non configurée') + '\n' + (i6 ? '   Passerelle par défaut. . . . . . . . . : ' + (i6.gw ? A.ip6fmt(i6.gw) : '') + '\n' : '');
      o += '   Adresse IPv4. . . . . . . . . . . . . .: ' + A.n2ip(a.ip) + '\n   Masque de sous-réseau. . . . . . . . . : ' + A.n2ip(A.len2mask(a.len)) + '\n   Passerelle par défaut. . . . . . . . . : ' + (a.gw ? A.n2ip(a.gw) : '') + '\n';
      if (all) { o += '   Serveurs DNS. . . . . . . . . . . . . : ' + (a.dns || '') + '\n'; if (d.cfg.dhcp && d.cfg.lease) o += '   Serveur DHCP . . . . . . . . . . . . . : ' + d.cfg.lease.server + '\n'; }
      return o;
    }
    ping(args) {
      let n = 4, host = null;
      for (let i = 0; i < args.length; i++) { if (args[i] === '-n') n = Math.max(1, Math.min(10, +args[++i] || 4)); else host = args[i]; }
      if (!host) return 'Utilisation : ping [-n nombre] <adresse>';
      if (/:/.test(host)) return this.ping6(host, n);
      const r = this.net.ping(this.d.name, host, n);
      this.lastSim = r.sims && r.sims[0];
      if (r.sent === 0) return 'La requête Ping n’a pas pu trouver l’hôte ' + host + '. Vérifiez le nom et essayez à nouveau.\n↳ Labo : ' + r.reason;
      let o = '\nEnvoi d’une requête \'Ping\'  ' + r.dst + ' avec 32 octets de données :\n';
      const a = this._addr();
      r.replies.forEach((rep, i) => {
        if (rep) o += 'Réponse de ' + A.n2ip(rep.src) + ' : octets=32 temps<1ms TTL=' + rep.ttl + '\n';
        else {
          const sim = r.sims[i];
          const noRoute = !a || sim.drops.some((d) => d.dev === this.d.name);
          o += noRoute ? (a ? 'Réponse de ' + A.n2ip(a.ip) + ' : Impossible de joindre l’hôte de destination.\n' : 'Échec de la transmission. Défaillance générale.\n') : 'Délai d’attente de la demande dépassé.\n';
        }
      });
      o += '\nStatistiques Ping pour ' + r.dst + ':\n    Paquets : envoyés = ' + r.sent + ', reçus = ' + r.received + ', perdus = ' + (r.sent - r.received) + ' (perte ' + Math.round(100 * (r.sent - r.received) / r.sent) + '%),';
      if (!r.ok && r.reason) o += '\n↳ Labo : ' + r.reason;
      return o;
    }
    ping6(host, n) {
      const r = this.net.ping6(this.d.name, host, n);
      if (!r.sent) return 'La requête Ping n’a pas pu trouver l’hôte ' + host + '.\n↳ Labo : ' + r.reason;
      this.lastSim = r.sims && r.sims[0];
      let o = '\nEnvoi d’une requête \'Ping\'  ' + r.dst + ' avec 32 octets de données :\n';
      r.replies.forEach((rep) => { o += rep ? 'Réponse de ' + A.ip6fmt(rep.src) + ' : temps<1ms\n' : 'Délai d’attente de la demande dépassé.\n'; });
      o += '\nStatistiques Ping pour ' + r.dst + ':\n    Paquets : envoyés = ' + r.sent + ', reçus = ' + r.received + ', perdus = ' + (r.sent - r.received) + ' (perte ' + Math.round(100 * (r.sent - r.received) / r.sent) + '%),';
      if (!r.ok && r.reason) o += '\n↳ Labo : ' + r.reason;
      return o;
    }
    tracert(args) {
      const host = args.filter((x) => !/^-/.test(x)).pop();
      if (!host) return 'Utilisation : tracert <adresse>';
      const t = this.net.tracert(this.d.name, host, 30);
      if (!t.hops.length) return 'Impossible de résoudre le système cible ' + host + '.\n↳ Labo : ' + (t.reason || '');
      let o = '\nDétermination de l’itinéraire vers ' + t.dst + '\navec un maximum de 30 sauts.\n\n';
      for (const h of t.hops) o += String(h.ttl).padStart(3) + (h.ip != null ? '    <1 ms    <1 ms    <1 ms  ' + A.n2ip(h.ip) : '     *        *        *     Délai d’attente de la demande dépassé.') + '\n';
      o += '\nItinéraire déterminé.';
      if (!t.ok && t.reason) o += '\n↳ Labo : ' + t.reason;
      return o;
    }
    arp(args) {
      if (args[0] !== '-a' && args[0] !== '-g') return 'Utilisation : arp -a';
      const t = this.net.arpTable(this.d); const a = this._addr();
      if (!t.length) return 'Aucune entrée ARP trouvée.';
      let o = '\nInterface : ' + (a ? A.n2ip(a.ip) : '?') + ' --- 0x2\n  Adresse Internet      Adresse physique      Type\n';
      for (const e of t) o += '  ' + A.n2ip(e.ip).padEnd(22) + E.macDash(e.mac).toLowerCase().padEnd(22) + 'dynamique\n';
      return o;
    }
    nslookup(args) {
      if (!args[0]) return 'Utilisation : nslookup <nom>';
      const a = this._addr();
      const r = this.net.resolve(this.d.name, args[0]); this.lastSim = r.sim;
      let o = 'Serveur :   ' + (a && a.dns ? a.dns : 'Inconnu') + '\n\n';
      if (r.ip === null) return o + '*** ' + (a && a.dns ? a.dns : 'Le serveur') + ' ne parvient pas à trouver ' + args[0] + ' : Non-existent domain\n↳ Labo : ' + r.reason;
      return o + 'Nom :    ' + args[0] + '\nAddress:  ' + A.n2ip(r.ip);
    }
    curl(args) {
      const u = (args.filter((a) => !/^-/.test(a))[0] || '').match(/^(?:(https?):\/\/)?([^/:]+)(?::(\d+))?(\/\S*)?/i);
      if (!u) return 'Utilisation : curl [-i] http://<adresse>[:port][/chemin]';
      const port = u[3] ? +u[3] : (u[1] || '').toLowerCase() === 'https' ? 443 : 80;
      const https = (u[1] || '').toLowerCase() === 'https' || port === 443;
      // serveur Linux : la requête HTTPS est réellement traitée (Apache/Nginx, certificat)
      const tgt = this._target(u[2]);
      if (tgt && tgt.cfg.linux) return this.curlLinux(args, u, port, https);
      // HTTPS : le contenu est chiffré (TLS), le labo ne simule que la connexion TCP
      const r = this.net.session(this.d.name, u[2], port, https ? null : { http: { method: 'GET', path: u[4] || '/', host: u[2] } });
      this.lastSim = r.sims && r.sims.length ? r.sims[0] : r.sim;
      if (r.ok && https) return 'Connexion TCP établie avec ' + u[2] + ':' + port + ' (poignée de main SYN, SYN-ACK, ACK).\n(HTTPS : l’échange applicatif est chiffré par TLS, il n’est pas simulé.)';
      if (r.ok && r.resp && r.resp.http) {
        const h = r.resp.http, head = args.indexOf('-i') >= 0 || args.indexOf('-v') >= 0;
        return (head ? 'HTTP/1.1 ' + h.status + ' ' + h.reason + '\nServer: ' + h.server + '\nContent-Type: ' + h.ctype + '\n\n' : '') + h.body;
      }
      if (r.ok) return 'Connexion TCP établie avec ' + u[2] + ':' + port + ', mais aucun service web ne répond sur ce port.';
      if (r.state === 'refused') return 'curl: (7) Failed to connect to ' + u[2] + ' port ' + port + ': Connection refused\n↳ Labo : ' + r.reason;
      return 'curl: (28) Connection timed out after 5000 milliseconds\n↳ Labo : ' + r.reason;
    }
    curlLinux(args, u, port, https) {
      const insecure = args.indexOf('-k') >= 0 || args.indexOf('--insecure') >= 0; const head = args.indexOf('-i') >= 0 || args.indexOf('-I') >= 0 || args.indexOf('-v') >= 0;
      const hi = args.indexOf('-H'); const hostHdr = hi >= 0 && /^host:/i.test(args[hi + 1] || '') ? args[hi + 1].replace(/^host:\s*/i, '') : u[2];
      const r = this.net.session(this.d.name, u[2], port, { http: { method: 'GET', path: u[4] || '/', host: hostHdr, tls: https } });
      this.lastSim = r.sims && r.sims.length ? r.sims[0] : r.sim;
      if (!r.ok) return r.state === 'refused' ? 'curl: (7) Failed to connect to ' + u[2] + ' port ' + port + ': Connection refused\n↳ Labo : ' + r.reason : 'curl: (28) Connection timed out after 5000 milliseconds\n↳ Labo : ' + r.reason;
      const h = r.resp && r.resp.http; if (!h) return 'Connexion TCP établie avec ' + u[2] + ':' + port + ', mais aucun service web ne répond.';
      if (h.err) return h.err + (h.why ? '\n↳ Labo : ' + h.why : '');
      if (https && h.cert && !insecure) {
        if (h.cert.self) return 'curl: (60) SSL certificate problem: self-signed certificate\nMore details here: https://curl.se/docs/sslcerts.html\n↳ Labo : certificat auto-signé ; pour tester quand même : curl -k ' + (u[1] ? u[1] + '://' : '') + u[2] + (u[3] ? ':' + u[3] : '') + (u[4] || '');
        const names = [h.cert.cn].concat(h.cert.san ? h.cert.san.split(',').map((x) => x.trim().replace(/^DNS:/, '')) : []);
        if (names.indexOf(hostHdr) < 0) return 'curl: (60) SSL: no alternative certificate subject name matches target host name \'' + hostHdr + '\'';
      }
      return (head || h.status >= 300 ? 'HTTP/1.1 ' + h.status + ' ' + h.reason + '\nServer: ' + h.server + (h.location ? '\nLocation: ' + h.location : '') + '\nContent-Type: ' + h.ctype + '\n\n' : '') + (head && args.indexOf('-I') >= 0 ? '' : h.body);
    }
    // mbpoll : client Modbus TCP en ligne de commande (vrai outil, syntaxe simplifiée)
    mbpoll(args) {
      const o = { a: 1, r: 1, c: 1, t: '4' }, vals = []; let host = null;
      for (let i = 0; i < args.length; i++) {
        const a = args[i];
        if (/^-[arct]$/.test(a)) { const v = args[++i]; o[a[1]] = a[1] === 't' ? String(v || '') : +v; }
        else if (a === '-m') i++;
        else if (!host) host = a; else vals.push(+a);
      }
      if (!host) return 'Utilisation : mbpoll [-a esclave] [-r registre (à partir de 1)] [-c nombre] [-t 4|3|0] <adresse> [valeurs à écrire]\n  -t 4 : registres de maintien (holding, par défaut) · -t 3 : registres d’entrée · -t 0 : bobines (coils)';
      if (!(o.a >= 0 && o.a <= 255) || !(o.r >= 1) || !(o.c >= 1 && o.c <= 125) || vals.some((v) => !(v >= 0 && v <= 65535))) return 'mbpoll : paramètre invalide';
      const t = o.t.split(':')[0];
      let m;
      if (vals.length) {
        if (t !== '4') return 'mbpoll : écriture possible seulement dans les registres de maintien (-t 4)';
        m = vals.length === 1 ? { fc: 6, addr: o.r - 1, values: vals } : { fc: 16, addr: o.r - 1, values: vals };
      } else m = { fc: t === '3' ? 4 : t === '0' ? 1 : 3, addr: o.r - 1, qty: o.c };
      this._tid = (this._tid || 0) + 1; m.tid = this._tid; m.unit = o.a;
      const r = this.net.session(this.d.name, host, 502, { modbus: m });
      this.lastSim = r.sims && r.sims.length ? r.sims[0] : r.sim;
      if (!r.ok) return 'Connexion à ' + host + ':502 impossible' + (r.reason ? '\n↳ Labo : ' + r.reason : '');
      const x = r.resp && r.resp.modbus;
      const out = 'mbpoll (simulation) — Modbus TCP, esclave ' + o.a + ', ' + host + ':502\n';
      if (!x) return out + 'Délai dépassé : l’esclave ' + o.a + ' ne répond pas (identifiant d’unité incorrect ?)';
      if (x.exc) return out + 'Exception Modbus ' + x.exc + ' : ' + ({ 1: 'fonction non prise en charge', 2: 'adresse de registre invalide', 3: 'valeur invalide' }[x.exc] || '');
      if (m.fc === 6 || m.fc === 16) return out + 'Écrit ' + m.values.length + ' registre(s) à partir de ' + o.r + ' : OK';
      return out + x.values.map((v, i) => '[' + (o.r + i) + ']: \t' + (m.fc === 1 ? v : (v > 32767 ? v - 65536 : v))).join('\n');
    }
    _target(host) {
      const r = this.net.resolve(this.d.name, host); if (r.ip === null) return null;
      return this.net.devices.find((x) => this.net.ownsIp(x, r.ip)) || null;
    }
    ssh(args) {
      let user = null, host = null;
      for (let i = 0; i < args.length; i++) { if (args[i] === '-l') user = args[++i]; else if (/@/.test(args[i])) { [user, host] = args[i].split('@'); } else host = args[i]; }
      if (!host || !user) return 'Utilisation : ssh -l <utilisateur> <adresse>';
      const r = this.net.tcp(this.d.name, host, 22); this.lastSim = r.sim;
      if (!r.ok) return '% Connection ' + (r.state === 'refused' ? 'refused by remote host' : 'timed out; remote host not responding') + '\n↳ Labo : ' + r.reason;
      const t = this._target(host);
      if (!t || !E.TYPES[t.type].cli) return 'Connexion SSH établie (service ouvert sur le serveur). Fin de la démonstration.';
      this.awaiting = { kind: 'ssh', dev: t, user, tries: 0 };
      return 'Password: ';
    }
    telnet(args) {
      const host = args[0]; if (!host) return 'Utilisation : telnet <adresse>';
      const r = this.net.tcp(this.d.name, host, 23); this.lastSim = r.sim;
      if (!r.ok) return 'Trying ' + host + ' ...\n% Connection ' + (r.state === 'refused' ? 'refused by remote host' : 'timed out; remote host not responding') + '\n↳ Labo : ' + r.reason;
      const t = this._target(host);
      if (!t || !E.TYPES[t.type].cli) return 'Trying ' + host + ' ...Open';
      const sec = t.cfg.sec;
      this.awaiting = { kind: sec.vty.login === 'local' ? 'telnet-user' : 'telnet', dev: t, tries: 0 };
      return 'Trying ' + host + ' ...Open\n\n' + (sec.banner ? sec.banner + '\n\n' : '') + 'User Access Verification\n\n' + (sec.vty.login === 'local' ? 'Username: ' : 'Password: ');
    }
    _answer(line) {
      const a = this.awaiting; const sec = a.dev.cfg.sec;
      if (a.kind === 'telnet-user') { a.user = line.trim(); a.kind = 'telnet-local'; return 'Password: '; }
      let ok = false;
      if (a.kind === 'ssh' || a.kind === 'telnet-local') { const u = sec.users[a.user]; ok = !!u && u.secret === line; if (sec.vty.login === 'password') ok = line === sec.vty.password; }
      else ok = line === sec.vty.password;
      if (!ok) {
        a.tries++;
        if (a.tries >= 3) { this.awaiting = null; return '% Authentication failed\n[Connexion fermée]'; }
        return (a.kind === 'telnet-local' ? '% Login invalid\n\nUsername: ' : '% Access denied\nPassword: ');
      }
      this.awaiting = null;
      this.remote = new CLI.Console(this.net, a.dev.id, () => this.onChange(this));
      return (sec.banner && a.kind === 'ssh' ? sec.banner + '\n' : '') + '\n[Session ' + (a.kind === 'ssh' ? 'SSH (chiffrée)' : 'Telnet (EN CLAIR !)') + ' ouverte sur ' + a.dev.cfg.hostname + ' — « exit » pour revenir au PC]';
    }
    help() { return 'ipconfig  ping  tracert  arp  nslookup  curl  ssh  telnet  cls  help'; }
    complete(line) {
      if (this.remote) return this.remote.complete(line);
      const w = ['ipconfig', 'ping', 'tracert', 'arp', 'nslookup', 'curl', 'ssh', 'telnet', 'cls', 'help'].filter((x) => x.startsWith(line.trim().toLowerCase()));
      return w.length === 1 && !/\s/.test(line.trim()) ? w[0] + ' ' : line;
    }
    isPassword() { return !!(this.awaiting && /Password/.test(this.awaiting.kind === 'telnet-user' ? '' : 'Password')) || !!(this.remote && this.remote.awaiting); }
  }
  return { PcConsole };
});
