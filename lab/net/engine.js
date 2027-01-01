/* =====================================================================
   Moteur de simulation réseau pédagogique (sans interface, testable sous Node).
   Ce n'est PAS un émulateur Cisco : il reproduit les comportements utiles au
   BTS CIEL — trames Ethernet, ARP, table MAC, VLAN et 802.1Q, routage
   (connecté, statique, défaut), NAT statique / PAT, ACL standard et étendues,
   DHCP (+ relais), TCP simplifié (SYN / SYN-ACK / RST), DNS, pare-feu à états.
   Chaque paquet perdu l'est pour une raison explicite (drops[].reason).
   ===================================================================== */
(function (root, f) {
  if (typeof module === 'object' && module.exports) module.exports = f(require('./addr.js'));
  else root.NetEngine = f(root.NetAddr);
})(this, function (A) {
  'use strict';
  const BC = 'ffffffffffff';
  const SW_DEF = Object.freeze({ mode: 'access', access: 1, allowed: null, native: 1, shutdown: false, desc: '' });

  /* ------------------------- catalogue des équipements ------------------------- */
  const swPorts = [];
  for (let i = 1; i <= 24; i++) swPorts.push('FastEthernet0/' + i);
  swPorts.push('GigabitEthernet0/1', 'GigabitEthernet0/2');
  const TYPES = {
    pc:       { label: 'PC', ports: ['FastEthernet0'], kind: 'host' },
    laptop:   { label: 'Portable Wi-Fi', ports: ['Wireless0'], kind: 'host' },
    server:   { label: 'Serveur', ports: ['FastEthernet0'], kind: 'host' },
    switch:   { label: 'Switch 2960', ports: swPorts, kind: 'switch', cli: true },
    router:   { label: 'Routeur', ports: ['GigabitEthernet0/0', 'GigabitEthernet0/1', 'GigabitEthernet0/2'], kind: 'router', cli: true },
    firewall: { label: 'Pare-feu', ports: ['GigabitEthernet0/0', 'GigabitEthernet0/1', 'GigabitEthernet0/2', 'GigabitEthernet0/3'], kind: 'router', cli: true, fw: true },
    ap:       { label: 'Point d’accès Wi-Fi', ports: ['GigabitEthernet0'], kind: 'ap', wireless: true },
    cloud:    { label: 'Internet', ports: ['Ethernet0', 'Ethernet1', 'Ethernet2'], kind: 'router' },
  };
  const IFABBR = [['fastethernet', 'FastEthernet'], ['gigabitethernet', 'GigabitEthernet'], ['ethernet', 'Ethernet'], ['wireless', 'Wireless'], ['vlan', 'Vlan']];
  // "g0/1", "gi 0/1", "GigabitEthernet0/1.10" → "GigabitEthernet0/1.10" (ou null)
  function ifName(s) {
    const m = String(s || '').trim().match(/^([a-zA-Z]+)\s*(\d+(?:\/\d+)*(?:\.\d+)?)$/);
    if (!m) return null;
    const p = m[1].toLowerCase();
    const hits = IFABBR.filter(([k]) => k.startsWith(p));
    if (hits.length !== 1) return null;
    return hits[0][1] + m[2];
  }
  function shortIf(n) { return String(n).replace('FastEthernet', 'Fa').replace('GigabitEthernet', 'Gi').replace('Ethernet', 'Eth').replace('Wireless', 'Wl'); }

  function secDef() {
    return { enableSecret: null, enablePassword: null, users: {}, domain: '', rsa: false, pwdEnc: false, banner: '',
      vty: { login: null, password: null, transport: 'all', acl: null }, con: { password: null, login: false } };
  }
  function defCfg(type, name) {
    switch (type) {
      case 'pc': case 'laptop': case 'server':
        return { hostname: name, ip: '', mask: '', gw: '', dns: '', dhcp: false, lease: null,
          services: type === 'server' ? { http: true, https: true, dns: false, ssh: false, dhcp: false } : {},
          dnsRecords: [], dhcpPools: [], wifi: type === 'laptop' ? { ssid: '', key: '' } : null };
      case 'switch':
        return { hostname: name, vlans: { 1: 'default' }, ifaces: {}, svi: {}, defaultGw: '', sec: secDef(), startup: null };
      case 'router': case 'firewall': case 'cloud':
        return { hostname: name, ifaces: {}, routes: [], acls: {}, nat: { statics: [], rules: [], pools: {} },
          dhcp: { excluded: [], pools: {} }, sec: secDef(), startup: null,
          fw: type === 'firewall' ? { rules: [] } : null,
          hosts: type === 'cloud' ? [
            { ip: '8.8.8.8', name: 'dns.google', services: { dns: true } },
            { ip: '93.184.216.34', name: 'www.exemple.com', services: { http: true, https: true } }] : null };
      case 'ap':
        return { hostname: name, ssid: 'BTS-CIEL', key: '', startup: null };
    }
    throw new Error('Type inconnu : ' + type);
  }

  // serveur Linux simulé (lab/linux/bridge.js) : services, pare-feu, DNS, DHCP et web d'un serveur Debian
  let LINUX = null;
  const isLinux = (d) => !!(LINUX && d.type === 'server' && d.cfg.linux);
  function hash(s) { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  function macOf(devId, idx) {
    const h = hash(devId);
    const b = [0x00, 0x60 + (h & 15), (h >>> 8) & 255, (h >>> 16) & 255, (h >>> 24) & 255, idx & 255];
    return b.map((x) => x.toString(16).padStart(2, '0')).join('');
  }
  function macDot(m) { return m.slice(0, 4) + '.' + m.slice(4, 8) + '.' + m.slice(8); }
  function macDash(m) { return m.match(/../g).join('-').toUpperCase(); }
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const PORTS = { ftp: 21, ssh: 22, telnet: 23, smtp: 25, domain: 53, dns: 53, bootps: 67, bootpc: 68, tftp: 69, www: 80, http: 80, pop3: 110, ntp: 123, snmp: 161, https: 443, mqtt: 1883 };
  const SERVICE_PORTS = { http: 80, https: 443, dns: 53, ssh: 22, ftp: 21, smtp: 25, mqtt: 1883, mqtts: 8883, modbus: 502, mysql: 3306 };

  /* ===================================================================== */
  class Net {
    constructor(topo) {
      this.topo = topo || { devices: [], links: [] };
      this.topo.devices = this.topo.devices || [];
      this.topo.links = this.topo.links || [];
      this.topo.probes = this.topo.probes || [];
      this.cap = { frames: [], clock: 0 };
      this.rt = {};
      for (const d of this.topo.devices) this._init(d);
    }
    _init(d) {
      if (!d.cfg) d.cfg = defCfg(d.type, d.name);
      if (d.type === 'switch') d.cfg.vlans = d.cfg.vlans || { 1: 'default' };
      this.rt[d.id] = { mac: {}, arp: {}, pend: [], nat: [], sess: {}, leases: {} };
    }
    /* ----------- topologie ----------- */
    get devices() { return this.topo.devices; }
    get links() { return this.topo.links; }
    dev(idOrName) {
      return this.topo.devices.find((d) => d.id === idOrName) ||
        this.topo.devices.find((d) => d.name.toLowerCase() === String(idOrName).toLowerCase()) || null;
    }
    addDevice(type, opts) {
      if (!TYPES[type]) throw new Error('Type inconnu : ' + type);
      opts = opts || {};
      const base = { pc: 'PC', laptop: 'Portable', server: 'Serveur', switch: 'SW', router: 'R', firewall: 'FW', ap: 'AP', cloud: 'Internet' }[type];
      let name = opts.name;
      if (!name) { let i = 1; while (this.dev(base + i)) i++; name = type === 'cloud' && !this.dev('Internet') ? 'Internet' : base + i; }
      if (this.topo.devices.some((d) => d.name.toLowerCase() === name.toLowerCase())) throw new Error('Nom déjà utilisé : ' + name);
      let id = opts.id; if (!id) { let i = 1; while (this.topo.devices.some((d) => d.id === 'd' + i)) i++; id = 'd' + i; }
      const d = { id, type, name, x: opts.x || 100, y: opts.y || 100, cfg: defCfg(type, name) };
      if (TYPES[type].kind === 'switch' || TYPES[type].kind === 'router') d.cfg.hostname = name;
      this.topo.devices.push(d); this._init(d); this.invalidate();
      return d;
    }
    removeDevice(id) {
      this.topo.links = this.topo.links.filter((l) => l.a.dev !== id && l.b.dev !== id);
      this.topo.devices = this.topo.devices.filter((d) => d.id !== id);
      delete this.rt[id]; this.invalidate();
    }
    ports(d) {
      if (d.type === 'ap') {           // l'AP accepte autant de clients Wi-Fi que nécessaire
        const radios = this.topo.links.filter((l) => (l.a.dev === d.id && /^Radio/.test(l.a.port)) || (l.b.dev === d.id && /^Radio/.test(l.b.port))).length;
        const out = ['GigabitEthernet0']; for (let i = 1; i <= radios + 1; i++) out.push('Radio' + i); return out;
      }
      return TYPES[d.type].ports;
    }
    linkAt(devId, port) {
      for (const l of this.topo.links) {
        if (l.a.dev === devId && l.a.port === port) return { link: l, peer: l.b };
        if (l.b.dev === devId && l.b.port === port) return { link: l, peer: l.a };
      }
      return null;
    }
    freePorts(d, wireless) {
      return this.ports(d).filter((p) => !this.linkAt(d.id, p) && (wireless ? /^(Radio|Wireless)/.test(p) : !/^(Radio|Wireless)/.test(p)));
    }
    connect(aDev, aPort, bDev, bPort) {
      const a = this.dev(aDev), b = this.dev(bDev);
      if (!a || !b) throw new Error('Équipement introuvable');
      if (a.id === b.id) throw new Error('Impossible de relier un équipement à lui-même');
      const wl = /^(Wireless|Radio)/;
      if (wl.test(aPort) !== wl.test(bPort)) throw new Error('Une liaison Wi-Fi relie un portable à un point d’accès');
      if (aPort === 'Radio') aPort = this.freePorts(a, true)[0];
      if (bPort === 'Radio') bPort = this.freePorts(b, true)[0];
      for (const [d, p] of [[a, aPort], [b, bPort]]) {
        if (!this.ports(d).includes(p)) throw new Error(d.name + ' n’a pas de port ' + p);
        if (this.linkAt(d.id, p)) throw new Error(d.name + ' ' + p + ' est déjà utilisé');
      }
      let i = 1; while (this.topo.links.some((l) => l.id === 'l' + i)) i++;
      const l = { id: 'l' + i, a: { dev: a.id, port: aPort }, b: { dev: b.id, port: bPort }, kind: wl.test(aPort) ? 'wifi' : 'copper' };
      this.topo.links.push(l); this.invalidate(); return l;
    }
    disconnect(linkId) { this.topo.links = this.topo.links.filter((l) => l.id !== linkId); this.topo.probes = this.topo.probes.filter((p) => p !== linkId); this.invalidate(); }
    /* ----------- sondes de capture (façon Wireshark) ----------- */
    setProbe(linkId, on) {
      const has = this.topo.probes.indexOf(linkId) >= 0;
      if (on && !has && this.topo.links.some((l) => l.id === linkId)) this.topo.probes.push(linkId);
      if (!on && has) this.topo.probes = this.topo.probes.filter((p) => p !== linkId);
    }
    hasProbe(linkId) { return this.topo.probes.indexOf(linkId) >= 0; }
    clearCapture() { this.cap.frames = []; }
    captured(linkId) { return this.cap.frames.filter((f) => linkId == null || f.link === linkId); }
    invalidate() { this._stp = {}; this._ospf = null; for (const id in this.rt) { const r = this.rt[id]; r.mac = {}; r.arp = {}; r.pend = []; r.nat = []; r.sess = {}; r.nd = {}; r.pend6 = []; } }
    clearDynamic(id) { const r = this.rt[id]; if (r) { r.mac = {}; } }

    /* ----------- configuration des interfaces ----------- */
    ifc(d, name) {
      const c = d.cfg.ifaces || (d.cfg.ifaces = {});
      if (!c[name]) {
        if (d.type === 'switch') c[name] = { mode: 'access', access: 1, allowed: null, native: 1, shutdown: false, desc: '' };
        else c[name] = { ip: null, mask: null, shutdown: d.type === 'cloud' ? false : !/\./.test(name), desc: '', nat: null, aclIn: null, aclOut: null, helpers: [], vlan: null };
      }
      return c[name];
    }
    macOfPort(d, port) {
      const i = Math.max(0, this.ports(d).indexOf(port.split('.')[0]));
      return macOf(d.id, i + 1);
    }
    adminUp(d, port) {
      if (d.type === 'switch' || d.type === 'router' || d.type === 'firewall' || d.type === 'cloud') {
        const c = d.cfg.ifaces && d.cfg.ifaces[port];
        if (!c) return d.type === 'switch' || d.type === 'cloud';
        return !c.shutdown;
      }
      return true;
    }
    // État d'un port : { up, reason }
    portState(d, port) {
      const ln = this.linkAt(d.id, port);
      if (!ln) return { up: false, reason: 'non connecté' };
      const p = this.dev(ln.peer.dev);
      if (!this.adminUp(d, port)) return { up: false, reason: 'désactivé (shutdown)', admin: true };
      if (!this.adminUp(p, ln.peer.port)) return { up: false, reason: 'l’autre extrémité (' + p.name + ' ' + shortIf(ln.peer.port) + ') est désactivée' };
      if (ln.link.kind === 'wifi') {
        const ap = d.type === 'ap' ? d : p, cl = d.type === 'ap' ? p : d;
        const w = cl.cfg.wifi || {};
        const ent = this.apSsids(ap).find((x) => x.ssid === (w.ssid || ''));
        if (!ent) return { up: false, reason: 'Wi-Fi : le point d’accès ne diffuse pas le SSID « ' + (w.ssid || '') + ' » (SSID disponibles : ' + this.apSsids(ap).map((x) => x.ssid).join(', ') + ')' };
        if ((ent.key || '') && (w.key || '') !== ent.key) return { up: false, reason: 'Wi-Fi : clé WPA2 incorrecte pour « ' + ent.ssid + ' »' };
      }
      return { up: true };
    }

    /* ----------- adresses de niveau 3 ----------- */
    hostAddr(d) {                    // PC / serveur / portable
      const c = d.cfg;
      if (c.dhcp) {
        if (c.lease) return { ip: A.ip2n(c.lease.ip), len: A.maskStr2len(c.lease.mask), gw: A.ip2n(c.lease.gw || ''), dns: c.lease.dns || '' };
        return null;
      }
      const ip = A.ip2n(c.ip || ''), len = A.maskStr2len(c.mask || '');
      if (ip === null || len < 0) return null;
      return { ip, len, gw: A.ip2n(c.gw || ''), dns: c.dns || '' };
    }
    // interfaces L3 d'un équipement : [{name, ip, len, mac, port, vlan}]
    l3ifaces(d) {
      const out = [];
      const T = TYPES[d.type].kind;
      if (T === 'host') {
        const a = this.hostAddr(d); const port = TYPES[d.type].ports[0];
        if (a) out.push({ name: port, ip: a.ip, len: a.len, gw: a.gw, mac: this.macOfPort(d, port), port, vlan: null });
      } else if (T === 'switch') {
        for (const v in (d.cfg.svi || {})) {
          const s = d.cfg.svi[v]; const ip = A.ip2n(s.ip || ''), len = A.maskStr2len(s.mask || '');
          if (ip !== null && len >= 0 && !s.shutdown) out.push({ name: 'Vlan' + v, ip, len, gw: A.ip2n(d.cfg.defaultGw || ''), mac: macOf(d.id, 0), port: null, vlan: +v, svi: true });
        }
      } else if (T === 'router') {
        for (const n in (d.cfg.ifaces || {})) {
          const c = d.cfg.ifaces[n]; const ip = A.ip2n(c.ip || ''), len = A.maskStr2len(c.mask || '');
          if (ip === null || len < 0) continue;
          const phys = n.split('.')[0];
          if (c.shutdown || !this.adminUp(d, phys)) continue;
          if (/\./.test(n) && !c.vlan) continue;
          out.push({ name: n, ip, len, mac: this.macOfPort(d, phys), port: phys, vlan: /\./.test(n) ? c.vlan : null });
        }
      }
      return out;
    }
    ownsIp(d, ip) {
      if (this.l3ifaces(d).some((i) => i.ip === ip)) return true;
      if (d.type === 'cloud') return (d.cfg.hosts || []).some((h) => A.ip2n(h.ip) === ip);
      return false;
    }
    // table de routage d'un routeur : [{code, net, len, via, iface, ad}]
    routes(d) {
      const out = [];
      for (const i of this.l3ifaces(d)) {
        if (!this.portState(d, i.port).up) continue;
        out.push({ code: 'C', net: A.net(i.ip, i.len), len: i.len, iface: i.name, ad: 0 });
        out.push({ code: 'L', net: i.ip, len: 32, iface: i.name, ad: 0 });
      }
      for (const r of (d.cfg.routes || [])) {
        const net = A.ip2n(r.net), len = A.maskStr2len(r.mask);
        if (net === null || len < 0) continue;
        if (r.via) {
          const nh = A.ip2n(r.via);
          const outIf = out.find((x) => x.code === 'C' && A.same(nh, x.net, x.len));
          if (!outIf) continue;                    // prochain saut injoignable : route non installée
          out.push({ code: len === 0 ? 'S*' : 'S', net: A.net(net, len), len, via: nh, iface: outIf.iface, ad: r.ad || 1 });
        } else if (r.iface) {
          const c = out.find((x) => x.code === 'C' && x.iface === r.iface);
          if (!c) continue;
          out.push({ code: len === 0 ? 'S*' : 'S', net: A.net(net, len), len, via: null, iface: r.iface, ad: r.ad || 1 });
        }
      }
      for (const r of this.ospfRoutes(d)) if (!out.some((x) => (x.code === 'C' || x.code[0] === 'S') && x.net === r.net && x.len === r.len && x.ad <= r.ad)) out.push(Object.assign({}, r));
      return out;
    }
    lookup(d, dst) {
      let best = null;
      for (const r of this.routes(d)) {
        if (r.code === 'L') continue;
        if (A.net(dst, r.len) === r.net && (!best || r.len > best.len || (r.len === best.len && r.ad < best.ad))) best = r;
      }
      return best;
    }

    /* ===================== simulation d'événements ===================== */
    _sim(label) {
      // horloge de la capture : un ping par seconde, les échanges TCP quasi instantanés
      this.cap.clock += label === 'ping' ? 1 : label === 'tcp' ? 0.0213 : 0.31;
      return { label, t: 0, q: [], ev: [], drops: [], n: 0, max: 6000, app: {}, notes: [], base: this.cap.clock };
    }
    _drop(s, d, reason, frame, extra) {
      s.drops.push({ t: s.t, dev: d.name, reason, frame: frame ? clone(frame) : null, kind: (extra && extra.kind) || 'drop' });
      s.ev.push({ t: s.t, at: d.id, kind: 'drop', reason, frame: frame ? clone(frame) : null });
    }
    _emit(s, d, port, frame, note) {
      const st = this.portState(d, port);
      if (!st.up) { this._drop(s, d, d.name + ' ' + shortIf(port) + ' : port ' + st.reason, frame); return; }
      const ln = this.linkAt(d.id, port);
      const fr = clone(frame);
      s.q.push({ t: s.t + 1, dev: ln.peer.dev, port: ln.peer.port, frame: fr, from: { dev: d.id, port } });
      s.ev.push({ t: s.t + 1, kind: 'tx', from: { dev: d.id, port }, to: { dev: ln.peer.dev, port: ln.peer.port }, link: ln.link.id, frame: clone(fr), note: note || '' });
      if (this.topo.probes.length && this.topo.probes.indexOf(ln.link.id) >= 0) {
        this.cap.frames.push({ t: +((s.base || 0) + s.t * 0.000137 + this.cap.frames.length * 0.000001).toFixed(6), link: ln.link.id, from: d.id, to: ln.peer.dev, frame: clone(fr) });
        if (this.cap.frames.length > 5000) this.cap.frames.splice(0, this.cap.frames.length - 5000);
      }
    }
    _run(s) {
      while (s.q.length) {
        if (++s.n > s.max) { s.drops.push({ t: s.t, dev: '-', reason: 'Tempête de broadcast : boucle de commutation sans Spanning Tree (simulation interrompue). Active le Spanning Tree (« spanning-tree vlan 1 ») pour qu’un port se bloque.' }); s.storm = true; break; }
        const it = s.q.shift(); s.t = it.t;
        const d = this.dev(it.dev); if (!d) continue;
        const k = TYPES[d.type].kind;
        if (k === 'switch' || k === 'ap') this._swRecv(s, d, it.port, it.frame);
        else if (k === 'router') this._rtRecv(s, d, it.port, it.frame);
        else this._hostRecv(s, d, it.port, it.frame);
      }
      // ARP restés sans réponse
      for (const id in this.rt) {
        const r = this.rt[id]; const d = this.dev(id);
        if (!d || !r.pend.length) continue;
        const seen = {};
        for (const p of r.pend) {
          if (seen[p.nh]) continue; seen[p.nh] = 1;
          this._drop(s, d, d.name + ' : requête ARP sans réponse pour ' + A.n2ip(p.nh) + ' — aucun appareil de ce réseau'
            + (p.iface.vlan ? ' (VLAN ' + p.iface.vlan + ')' : '') + ' ne possède cette adresse, ou il est injoignable (VLAN, câble, port).', null, { kind: 'arp' });
        }
        r.pend = [];
      }
      return s;
    }

    /* ----------------------------- commutateur ----------------------------- */
    _swPortCfg(d, port) {
      if (d.type === 'ap') {
        const tagged = this.apSsids(d).some((x) => x.vlan), native = +d.cfg.native || 1;
        if (/^Radio/.test(port)) { const e = this._apSsid(d, port); return { mode: 'access', access: (e && +e.vlan) || native, allowed: null, native: 1 }; }
        return tagged ? { mode: 'trunk', access: 1, allowed: null, native } : SW_DEF;
      }
      return (d.cfg.ifaces || {})[port] || SW_DEF;
    }
    _vlanAllowed(d, c, v) {
      if (d.type === 'ap') return c.mode === 'trunk' || +c.access === +v;
      if (c.mode !== 'trunk') return +c.access === +v && !!d.cfg.vlans[v];
      if (c.allowed && c.allowed.indexOf(+v) < 0) return false;
      return !!d.cfg.vlans[v];
    }
    _swRecv(s, d, port, fr) {
      const c = this._swPortCfg(d, port);
      let vlan;
      if (c.mode === 'trunk') {
        vlan = fr.vlan == null ? (+c.native || 1) : fr.vlan;
        if (c.allowed && c.allowed.indexOf(vlan) < 0) {
          this._drop(s, d, d.name + ' ' + shortIf(port) + ' : trame du VLAN ' + vlan + ' refusée, ce VLAN n’est pas autorisé sur le trunk (switchport trunk allowed vlan ' + c.allowed.join(',') + ')', fr); return;
        }
      } else {
        if (fr.vlan != null) {
          this._drop(s, d, d.name + ' ' + shortIf(port) + ' : trame étiquetée VLAN ' + fr.vlan + ' reçue sur un port en mode access (l’autre extrémité est-elle en trunk ?)', fr); return;
        }
        vlan = +c.access || 1;
      }
      if (d.type === 'switch' && !d.cfg.vlans[vlan]) {
        this._drop(s, d, d.name + ' : le VLAN ' + vlan + ' n’existe pas sur ce switch (à créer avec « vlan ' + vlan + ' »), le port ' + shortIf(port) + ' est inactif', fr); return;
      }
      if (this.stpBlocked(d, port, vlan)) return;      // port bloqué par le Spanning Tree : trame ignorée
      const tbl = this.rt[d.id].mac;
      tbl[vlan + '|' + fr.src] = { port, vlan, mac: fr.src };
      // SVI de gestion du switch
      if (d.type === 'switch') {
        const svi = this.l3ifaces(d).find((i) => i.vlan === vlan);
        if (svi && (fr.dst === svi.mac || fr.dst === BC)) {
          this._l3Input(s, d, svi, fr);
          if (fr.dst === svi.mac) return;
        }
      }
      this._swForward(s, d, vlan, fr, port);
    }
    _swForward(s, d, vlan, fr, inPort) {
      const tbl = this.rt[d.id].mac;
      const known = fr.dst !== BC && tbl[vlan + '|' + fr.dst];
      const outs = known ? [known.port] : this.ports(d).filter((p) => p !== inPort && this.linkAt(d.id, p));
      for (const p of outs) {
        if (p === inPort || p === '(SVI)') continue;
        if (this.stpBlocked(d, p, vlan)) continue;
        const c = this._swPortCfg(d, p);
        if (!this._vlanAllowed(d, c, vlan)) {
          if (known) this._drop(s, d, d.name + ' ' + shortIf(p) + ' : le VLAN ' + vlan + ' n’est pas autorisé sur ce port', fr);
          continue;
        }
        if (!this.portState(d, p).up) { if (known) this._drop(s, d, d.name + ' ' + shortIf(p) + ' : port ' + this.portState(d, p).reason, fr); continue; }
        const o = Object.assign({}, fr);
        o.vlan = (c.mode === 'trunk' && vlan !== (+c.native || 1)) ? vlan : null;
        this._emit(s, d, p, o, known ? 'commutation' : 'inondation');
      }
    }

    /* ----------------------------- pile IP commune ----------------------------- */
    _arpKey(iface) { return iface.name; }
    _l3Input(s, d, iface, fr) {
      if (fr.type === 'arp') return this._arpIn(s, d, iface, fr);
      if (fr.type !== 'ipv4') return;
      const ip = fr.ip;
      const mine = ip.dst === iface.ip || this.ownsIp(d, ip.dst);
      const bcast = ip.dst === 0xffffffff || ip.dst === A.bcast(iface.ip, iface.len);
      if (mine || bcast) return this._local(s, d, iface, ip, fr);
      if (TYPES[d.type].kind === 'router') return this._forward(s, d, iface, ip, fr);
      // un hôte ne route pas
    }
    _arpIn(s, d, iface, fr) {
      const a = fr.arp, cache = this.rt[d.id].arp[this._arpKey(iface)] || (this.rt[d.id].arp[this._arpKey(iface)] = {});
      if (a.op === 'request') {
        if (a.tpa !== iface.ip && !this._natGlobal(d, iface, a.tpa)) return;
        cache[a.spa] = a.sha;
        this._sendFrame(s, d, iface, { src: iface.mac, dst: a.sha, type: 'arp', arp: { op: 'reply', sha: iface.mac, spa: a.tpa, tha: a.sha, tpa: a.spa } }, 'réponse ARP');
        this._flush(s, d, iface, a.spa);
      } else if (a.op === 'reply' && a.tha === iface.mac) {
        cache[a.spa] = a.sha;
        this._flush(s, d, iface, a.spa);
      }
    }
    // adresse publique d'un NAT statique (fixe, ou celle de l'interface pour une redirection de port)
    _staticGlobal(d, st) { if (!st.iface) return A.ip2n(st.outside); const i = this.l3ifaces(d).find((x) => x.name === st.iface); return i ? i.ip : null; }
    // adresse publique d'un NAT statique / d'un pool : le routeur répond à l'ARP sur l'interface outside
    _natGlobal(d, iface, ipn) {
      if (TYPES[d.type].kind !== 'router' || !d.cfg.nat) return false;
      const c = (d.cfg.ifaces || {})[iface.name]; if (!c || c.nat !== 'outside') return false;
      if (d.cfg.nat.statics.some((s) => !s.iface && A.ip2n(s.outside) === ipn)) return true;
      for (const k in d.cfg.nat.pools) { const p = d.cfg.nat.pools[k]; if (ipn >= A.ip2n(p.start) && ipn <= A.ip2n(p.end)) return true; }
      return false;
    }
    _flush(s, d, iface, ipn) {
      const r = this.rt[d.id]; const keep = [];
      for (const p of r.pend) {
        if (p.nh === ipn && p.iface.name === iface.name) this._sendFrame(s, d, iface, { src: iface.mac, dst: r.arp[iface.name][ipn], type: 'ipv4', ip: p.pkt }, p.note);
        else keep.push(p);
      }
      r.pend = keep;
    }
    // envoie une trame depuis une interface L3 (gère SVI et sous-interfaces 802.1Q)
    _sendFrame(s, d, iface, fr, note) {
      if (iface.svi) {
        const f2 = Object.assign({ vlan: null }, fr);
        // la trame part de la SVI vers le plan de commutation, dans son VLAN
        this.rt[d.id].mac[iface.vlan + '|' + iface.mac] = { port: '(SVI)', vlan: iface.vlan, mac: iface.mac };
        s.ev.push({ t: s.t, kind: 'note', at: d.id, note: 'SVI Vlan' + iface.vlan + ' : ' + (note || '') });
        return this._swForward(s, d, iface.vlan, f2, null);
      }
      fr.vlan = iface.vlan || null;
      this._emit(s, d, iface.port, fr, note);
    }
    _arpThen(s, d, iface, nh, pkt, note) {
      const cache = this.rt[d.id].arp[iface.name] || (this.rt[d.id].arp[iface.name] = {});
      if (nh === 0xffffffff || nh === A.bcast(iface.ip, iface.len)) {
        return this._sendFrame(s, d, iface, { src: iface.mac, dst: BC, type: 'ipv4', ip: pkt }, note);
      }
      if (cache[nh]) return this._sendFrame(s, d, iface, { src: iface.mac, dst: cache[nh], type: 'ipv4', ip: pkt }, note);
      const r = this.rt[d.id];
      const already = r.pend.some((p) => p.nh === nh && p.iface.name === iface.name);
      r.pend.push({ nh, iface, pkt, note });
      if (!already) this._sendFrame(s, d, iface, { src: iface.mac, dst: BC, type: 'arp', arp: { op: 'request', sha: iface.mac, spa: iface.ip, tha: '000000000000', tpa: nh } }, 'requête ARP : qui a ' + A.n2ip(nh) + ' ?');
    }
    // envoi d'un paquet IP créé par l'équipement d (hôte, SVI ou routeur)
    _send(s, d, pkt, note) {
      const k = TYPES[d.type].kind;
      const ifs = this.l3ifaces(d);
      if (k === 'router') {
        const r = this.lookup(d, pkt.dst);
        if (!r) { this._drop(s, d, d.name + ' : aucune route vers ' + A.n2ip(pkt.dst) + ' (ajoutez une route statique ou une route par défaut)'); return false; }
        const iface = ifs.find((i) => i.name === r.iface);
        if (!pkt.src) pkt.src = iface.ip;
        this._arpThen(s, d, iface, r.via || pkt.dst, pkt, note); return true;
      }
      if (!ifs.length) { this._drop(s, d, d.name + ' : pas d’adresse IP configurée'); return false; }
      let iface = ifs.find((i) => A.same(i.ip, pkt.dst, i.len)) || ifs[0];
      if (pkt.dst === 0xffffffff) iface = ifs[0];
      if (!pkt.src) pkt.src = iface.ip;
      if (pkt.dst === 0xffffffff || A.same(iface.ip, pkt.dst, iface.len)) { this._arpThen(s, d, iface, pkt.dst, pkt, note); return true; }
      if (!iface.gw) { this._drop(s, d, d.name + ' : la destination ' + A.n2ip(pkt.dst) + ' est dans un autre réseau et aucune passerelle par défaut n’est configurée'); return false; }
      if (!A.same(iface.ip, iface.gw, iface.len)) { this._drop(s, d, d.name + ' : la passerelle ' + A.n2ip(iface.gw) + ' n’est pas dans le réseau de l’interface (' + A.n2ip(A.net(iface.ip, iface.len)) + '/' + iface.len + ')'); return false; }
      this._arpThen(s, d, iface, iface.gw, pkt, note); return true;
    }

    /* ----------------------------- hôtes ----------------------------- */
    _hostRecv(s, d, port, fr) {
      const st = this.portState(d, port); if (!st.up) return;
      if (fr.vlan != null) return;
      if (fr.type === 'ipv6') return this._rx6(s, d, port, fr);
      const iface = this.l3ifaces(d)[0];
      const mymac = this.macOfPort(d, port);
      if (fr.dst !== mymac && fr.dst !== BC) return;           // trame pour un autre
      if (!iface) {                                             // client DHCP sans adresse
        if (fr.type === 'ipv4' && fr.ip.udp && fr.ip.udp.dhcp && fr.ip.udp.dhcp.chaddr === mymac) this._dhcpClient(s, d, fr.ip);
        return;
      }
      if (fr.type === 'ipv4' && fr.ip.udp && fr.ip.udp.dhcp && fr.ip.udp.dhcp.chaddr === mymac) return this._dhcpClient(s, d, fr.ip);
      this._l3Input(s, d, iface, fr);
    }
    _services(d) {
      if (isLinux(d)) return LINUX.services(this, d);
      if (d.type === 'server') return d.cfg.services || {};
      return {};
    }
    // paquet destiné à l'équipement lui-même
    _local(s, d, iface, ip, fr) {
      const k = TYPES[d.type].kind;
      const app = s.app[d.id];
      if (ip.icmp) {
        if (ip.icmp.type === 'echo-request' && isLinux(d)) { const fw = LINUX.icmp(this, d, A.n2ip(ip.src)); if (!fw.accept) return this._drop(s, d, d.name + ' (Linux) : ping bloqué — ' + fw.why); }
        if (ip.icmp.type === 'echo-request') {
          const ttl = k === 'host' ? 128 : 255;
          const rep = { src: ip.dst === 0xffffffff ? iface.ip : ip.dst, dst: ip.src, ttl, proto: 'icmp', icmp: { type: 'echo-reply', id: ip.icmp.id, seq: ip.icmp.seq } };
          if (d.type === 'cloud' || k === 'router') return this._routerOriginate(s, d, rep, 'réponse ICMP (echo-reply)', iface);
          return this._send(s, d, rep, 'réponse ICMP (echo-reply)');
        }
        if (app) app(ip, d);
        return;
      }
      if (ip.tcp) {
        const t = ip.tcp;
        if (t.flags === 'SYN') {
          const open = this._tcpOpen(d, ip.dst, ip.tcp.dport, ip.src);
          if (open.drop) return this._drop(s, d, d.name + ' : SYN ignoré — ' + open.why);
          const isn = hash(A.n2ip(ip.dst) + ':' + t.dport + '>' + A.n2ip(ip.src) + ':' + t.sport) >>> 0;
          if (open.ok) (this.rt[d.id].tcpc || (this.rt[d.id].tcpc = {}))[A.n2ip(ip.src) + ':' + t.sport + '>' + t.dport] = { seq: (isn + 1) >>> 0 };
          const rep = { src: ip.dst, dst: ip.src, ttl: k === 'host' ? 128 : 255, proto: 'tcp', tcp: { sport: ip.tcp.dport, dport: ip.tcp.sport, flags: open.ok ? 'SYN-ACK' : 'RST', why: open.why, seq: open.ok ? isn : 0, ack: ((t.seq || 0) + 1) >>> 0, len: 0, mss: open.ok ? 1460 : undefined } };
          if (k === 'router') return this._routerOriginate(s, d, rep, open.ok ? 'TCP SYN-ACK (port ouvert)' : 'TCP RST (port fermé)', iface);
          return this._send(s, d, rep, open.ok ? 'TCP SYN-ACK (port ouvert)' : 'TCP RST (port fermé)');
        }
        // données ou fermeture reçues par un service à l'écoute (le client, lui, a un port éphémère fermé)
        const conn = (this.rt[d.id].tcpc || {})[A.n2ip(ip.src) + ':' + t.sport + '>' + t.dport];
        if (conn && (t.data || /FIN/.test(t.flags))) {
          const ack = ((t.seq || 0) + (t.len || 0) + (/FIN/.test(t.flags) ? 1 : 0)) >>> 0;
          let flags = 'FIN-ACK', data = null, len = 0;
          if (t.data) { data = this._appReply(d, ip, t.data); len = data ? payloadLen(data) : 0; flags = data ? 'PSH-ACK' : 'ACK'; }
          const rep = { src: ip.dst, dst: ip.src, ttl: k === 'host' ? 128 : 255, proto: 'tcp', tcp: { sport: t.dport, dport: t.sport, flags, seq: conn.seq, ack, len, data } };
          conn.seq = (conn.seq + len + (flags === 'FIN-ACK' ? 1 : 0)) >>> 0;
          const note = data ? (data.http ? 'réponse HTTP ' + data.http.status : 'réponse Modbus') : flags === 'FIN-ACK' ? 'TCP FIN-ACK (fermeture)' : 'TCP ACK';
          if (k === 'router') return this._routerOriginate(s, d, rep, note, iface);
          return this._send(s, d, rep, note);
        }
        if (app) app(ip, d);
        return;
      }
      if (ip.udp) {
        if (ip.udp.dhcp) return this._dhcpServerIn(s, d, iface, ip, fr);
        if (ip.udp.dport === 53 && ip.udp.dns && ip.udp.dns.q) return this._dnsServer(s, d, ip);
        if (app) app(ip, d);
      }
    }
    _tcpOpen(d, dstIp, port, srcIp) {
      if (d.type === 'cloud') {
        const h = (d.cfg.hosts || []).find((x) => A.ip2n(x.ip) === dstIp);
        if (h) return { ok: Object.keys(h.services || {}).some((k) => h.services[k] && SERVICE_PORTS[k] === port) };
        return { ok: false };
      }
      if (isLinux(d)) return LINUX.tcpOpen(this, d, port, A.n2ip(srcIp));
      if (TYPES[d.type].kind === 'host') {
        const sv = this._services(d);
        return { ok: Object.keys(sv).some((k) => sv[k] && SERVICE_PORTS[k] === port) };
      }
      // routeur / switch : accès distant (vty)
      const sec = d.cfg.sec || secDef();
      if (port !== 22 && port !== 23) return { ok: false };
      const tr = sec.vty.transport || 'all';
      if (tr === 'none') return { ok: false, why: 'transport input none' };
      if (port === 23 && tr === 'ssh') return { ok: false, why: 'Telnet interdit (transport input ssh)' };
      if (port === 22 && tr === 'telnet') return { ok: false, why: 'SSH interdit (transport input telnet)' };
      if (port === 22 && (!sec.rsa || !sec.domain)) return { ok: false, why: 'SSH non activé (ip domain-name + crypto key generate rsa)' };
      if (!sec.vty.login) return { ok: false, why: 'aucune authentification configurée sur les lignes vty (login / login local)' };
      if (sec.vty.login === 'password' && !sec.vty.password) return { ok: false, why: 'mot de passe vty absent' };
      if (sec.vty.acl) {
        const acl = (d.cfg.acls || {})[sec.vty.acl];
        if (acl && !this._aclEval(acl, { src: srcIp, dst: dstIp, proto: 'tcp', tcp: { dport: port } }).permit) return { ok: false, why: 'refusé par access-class ' + sec.vty.acl };
      }
      return { ok: true };
    }
    _dnsServer(s, d, ip) {
      let recs = [];
      if (isLinux(d)) {
        const r = LINUX.dns(this, d, ip.udp.dns.q, A.n2ip(ip.src));
        if (r.drop) return this._drop(s, d, d.name + ' (Linux) : ' + r.why);
        recs = r.ip ? [{ name: ip.udp.dns.q, ip: r.ip }] : [];
      } else if (d.type === 'server' && d.cfg.services.dns) recs = d.cfg.dnsRecords || [];
      if (d.type === 'cloud') recs = (d.cfg.hosts || []).map((h) => ({ name: h.name, ip: h.ip }));
      const q = ip.udp.dns.q.toLowerCase();
      const hit = recs.find((r) => r.name.toLowerCase() === q);
      const rep = { src: ip.dst, dst: ip.src, ttl: 128, proto: 'udp', udp: { sport: 53, dport: ip.udp.sport, dns: { q: ip.udp.dns.q, a: hit ? hit.ip : null } } };
      if (TYPES[d.type].kind === 'router') this._routerOriginate(s, d, rep, 'réponse DNS');
      else this._send(s, d, rep, 'réponse DNS');
    }

    /* ----------------------------- DHCP ----------------------------- */
    _dhcpClient(s, d, ip) {
      const x = ip.udp.dhcp; const st = s.dhcp && s.dhcp[d.id];
      if (!st || x.xid !== st.xid) return;
      if (x.op === 'OFFER' && !st.offer) {
        st.offer = x;
        const mac = this.macOfPort(d, TYPES[d.type].ports[0]);
        const req = { src: 0, dst: 0xffffffff, ttl: 128, proto: 'udp', udp: { sport: 68, dport: 67, dhcp: { op: 'REQUEST', xid: st.xid, chaddr: mac, req: x.yiaddr, server: x.server } } };
        this._emit(s, d, TYPES[d.type].ports[0], { src: mac, dst: BC, type: 'ipv4', ip: req }, 'DHCP REQUEST');
      } else if (x.op === 'ACK') {
        st.ack = x;
      }
    }
    _dhcpServerIn(s, d, iface, ip, fr) {
      const x = ip.udp.dhcp; const k = TYPES[d.type].kind;
      // réponses du serveur arrivant sur un relais
      if ((x.op === 'OFFER' || x.op === 'ACK') && k === 'router' && x.giaddr != null) {
        const out = this.l3ifaces(d).find((i) => i.ip === x.giaddr);
        if (!out) return;
        const rep = { src: out.ip, dst: 0xffffffff, ttl: 255, proto: 'udp', udp: { sport: 67, dport: 68, dhcp: Object.assign({}, x) } };
        return this._sendFrame(s, d, out, { src: out.mac, dst: BC, type: 'ipv4', ip: rep }, 'DHCP ' + x.op + ' relayé vers le client');
      }
      if (x.op !== 'DISCOVER' && x.op !== 'REQUEST') return;
      // relais : ip helper-address sur l'interface d'entrée
      if (k === 'router' && x.giaddr == null) {
        const c = d.cfg.ifaces[iface.name];
        if (c && c.helpers && c.helpers.length) {
          for (const h of c.helpers) {
            const rel = { src: iface.ip, dst: A.ip2n(h), ttl: 255, proto: 'udp', udp: { sport: 67, dport: 67, dhcp: Object.assign({}, x, { giaddr: iface.ip }) } };
            this._send(s, d, rel, 'DHCP ' + x.op + ' relayé vers ' + h + ' (ip helper-address)');
          }
          return;
        }
      }
      const giaddr = x.giaddr != null ? x.giaddr : iface.ip;
      const pool = isLinux(d) ? LINUX.dhcpPool(this, d, x.chaddr, x.giaddr != null ? x.giaddr : null, x.op) : this._dhcpPool(d, giaddr);
      if (!pool && isLinux(d)) { this._drop(s, d, d.name + ' (Linux) : ' + LINUX.lastWhy()); return; }
      if (!pool) {
        if (k === 'host' && !(d.cfg.services && d.cfg.services.dhcp)) return;
        if (k === 'router' && !Object.keys(d.cfg.dhcp.pools || {}).length) return;
        this._drop(s, d, d.name + ' : aucun pool DHCP ne correspond au réseau ' + A.n2ip(giaddr) + (x.giaddr != null ? ' (adresse du relais)' : ''));
        return;
      }
      let addr;
      if (x.op === 'DISCOVER') {
        addr = this._dhcpAlloc(d, pool, x.chaddr);
        if (addr == null) { this._drop(s, d, d.name + ' : le pool DHCP « ' + pool.name + ' » est épuisé'); return; }
      } else addr = x.req;
      const lease = { op: x.op === 'DISCOVER' ? 'OFFER' : 'ACK', xid: x.xid, chaddr: x.chaddr, yiaddr: addr, mask: A.n2ip(A.len2mask(pool.len)),
        gw: pool.gw || '', dns: pool.dns || '', server: iface.ip, giaddr: x.giaddr };
      if (x.giaddr != null) {
        const rep = { src: iface.ip, dst: x.giaddr, ttl: 255, proto: 'udp', udp: { sport: 67, dport: 67, dhcp: lease } };
        if (k === 'router') this._routerOriginate(s, d, rep, 'DHCP ' + lease.op + ' vers le relais');
        else this._send(s, d, rep, 'DHCP ' + lease.op + ' vers le relais');
      } else {
        const rep = { src: iface.ip, dst: 0xffffffff, ttl: k === 'host' ? 128 : 255, proto: 'udp', udp: { sport: 67, dport: 68, dhcp: lease } };
        this._sendFrame(s, d, iface, { src: iface.mac, dst: BC, type: 'ipv4', ip: rep }, 'DHCP ' + lease.op);
      }
      if (lease.op === 'ACK') this.rt[d.id].leases[x.chaddr] = addr;
    }
    _dhcpPool(d, giaddr) {
      if (TYPES[d.type].kind === 'router') {
        for (const name in (d.cfg.dhcp.pools || {})) {
          const p = d.cfg.dhcp.pools[name];
          const net = A.ip2n(p.network || ''), len = A.maskStr2len(p.mask || '');
          if (net === null || len < 0) continue;
          if (A.same(net, giaddr, len)) return { name, net: A.net(net, len), len, gw: p.gw, dns: p.dns, router: true };
        }
        return null;
      }
      if (!(d.cfg.services && d.cfg.services.dhcp)) return null;
      for (const p of (d.cfg.dhcpPools || [])) {
        const start = A.ip2n(p.start || ''), len = A.maskStr2len(p.mask || '');
        if (start === null || len < 0) continue;
        if (A.same(start, giaddr, len)) return { name: p.name, net: A.net(start, len), len, gw: p.gw, dns: p.dns, start, max: +p.max || 50 };
      }
      return null;
    }
    _usedIps() {
      const used = new Set();
      for (const d of this.topo.devices) {
        for (const i of this.l3ifaces(d)) used.add(i.ip);
        if (d.cfg.dhcp && d.cfg.lease) used.add(A.ip2n(d.cfg.lease.ip));
      }
      return used;
    }
    _dhcpAlloc(d, pool, chaddr) {
      if (pool.fixed != null) return pool.fixed;          // adresse décidée par dhcpd (serveur Linux)
      const r = this.rt[d.id];
      if (r.leases[chaddr] != null) return r.leases[chaddr];
      // le client a peut-être déjà un bail enregistré (rechargement de la topologie)
      const cl = this.topo.devices.find((x) => x.cfg.dhcp && x.cfg.lease && this.macOfPort(x, TYPES[x.type].ports[0]) === chaddr);
      if (cl && A.same(A.ip2n(cl.cfg.lease.ip), pool.net, pool.len)) return A.ip2n(cl.cfg.lease.ip);
      const used = this._usedIps();
      for (const k in r.leases) used.add(r.leases[k]);
      const excl = (d.cfg.dhcp && d.cfg.dhcp.excluded) || [];
      const isExcl = (n) => excl.some(([a, b]) => n >= A.ip2n(a) && n <= A.ip2n(b || a));
      const first = pool.start != null ? pool.start : pool.net + 1;
      const last = pool.start != null ? Math.min(pool.start + pool.max - 1, A.bcast(pool.net, pool.len) - 1) : A.bcast(pool.net, pool.len) - 1;
      const gw = A.ip2n(pool.gw || '');
      for (let n = first; n <= last; n++) {
        if (used.has(n) || isExcl(n) || n === gw) continue;
        return n;
      }
      return null;
    }

    /* ----------------------------- routeur ----------------------------- */
    _rtIfaceFor(d, port, fr) {
      const ifs = this.l3ifaces(d).filter((i) => i.port === port);
      if (fr.vlan != null) return ifs.find((i) => i.vlan === fr.vlan) || null;
      return ifs.find((i) => !i.vlan) || null;
    }
    _rtRecv(s, d, port, fr) {
      if (!this.portState(d, port).up) return;
      if (fr.type === 'ipv6') return this._rx6(s, d, port, fr);
      const iface = this._rtIfaceFor(d, port, fr);
      if (!iface) {
        if (fr.vlan != null) this._drop(s, d, d.name + ' ' + shortIf(port) + ' : trame étiquetée VLAN ' + fr.vlan + ' mais aucune sous-interface « encapsulation dot1Q ' + fr.vlan + ' »', fr);
        else this._drop(s, d, d.name + ' ' + shortIf(port) + ' : l’interface n’a pas d’adresse IP (ou n’est pas activée)', fr);
        return;
      }
      if (fr.dst !== iface.mac && fr.dst !== BC) return;
      // le « cloud » refuse les adresses privées venant des clients (pas de NAT = pas d'Internet)
      if (d.type === 'cloud' && fr.type === 'ipv4' && A.isPrivate(fr.ip.src) && !this.ownsIp(d, fr.ip.src)) {
        this._drop(s, d, 'Internet : paquet ignoré, l’adresse source ' + A.n2ip(fr.ip.src) + ' est privée et n’est pas routable sur Internet (il manque la traduction NAT/PAT)', fr); return;
      }
      if (fr.type === 'ipv4') {
        const ip = fr.ip;
        // ACL en entrée
        const c = d.cfg.ifaces[iface.name] || {};
        if (c.aclIn && !this._aclCheck(s, d, c.aclIn, ip, iface.name, 'in', fr)) return;
        // NAT extérieur → intérieur (avant le routage)
        if (c.nat === 'outside') this._natIn(s, d, ip);
      }
      this._l3Input(s, d, iface, fr);
    }
    _aclEval(acl, ip) {
      for (let i = 0; i < acl.rules.length; i++) {
        const r = acl.rules[i];
        if (r.remark) continue;
        if (!this._aclMatch(acl, r, ip)) continue;
        return { permit: r.action === 'permit', rule: r, idx: i };
      }
      return { permit: false, rule: null, idx: -1 };
    }
    _aclMatch(acl, r, ip) {
      const m = (spec, addr) => !spec || spec.any || A.wildMatch(addr, A.ip2n(spec.ip), spec.wild != null ? A.ip2n(spec.wild) : 0);
      if (acl.type === 'standard') return m(r.src, ip.src);
      const proto = ip.proto;
      if (r.proto !== 'ip' && r.proto !== proto) return false;
      if (!m(r.src, ip.src) || !m(r.dst, ip.dst)) return false;
      const l4 = ip.tcp || ip.udp;
      const portOk = (cond, p) => {
        if (!cond) return true; if (!l4) return false;
        if (cond.op === 'eq') return cond.ports.indexOf(p) >= 0;
        if (cond.op === 'neq') return cond.ports.indexOf(p) < 0;
        if (cond.op === 'gt') return p > cond.ports[0];
        if (cond.op === 'lt') return p < cond.ports[0];
        if (cond.op === 'range') return p >= cond.ports[0] && p <= cond.ports[1];
        return true;
      };
      if (!portOk(r.sport, l4 && l4.sport) || !portOk(r.dport, l4 && l4.dport)) return false;
      if (r.established && !(ip.tcp && ip.tcp.flags !== 'SYN')) return false;
      if (r.icmpType && !(ip.icmp && ip.icmp.type === r.icmpType)) return false;
      return true;
    }
    _aclCheck(s, d, name, ip, ifn, dir, fr) {
      const acl = (d.cfg.acls || {})[name];
      if (!acl) return true;                       // ACL appliquée mais inexistante : tout passe (comme IOS)
      const res = this._aclEval(acl, ip);
      if (res.rule) res.rule.hits = (res.rule.hits || 0) + 1;
      if (!res.permit) {
        this._drop(s, d, d.name + ' : paquet ' + ipSummary(ip) + ' refusé par l’ACL ' + name + ' en ' + (dir === 'in' ? 'entrée' : 'sortie') + ' sur ' + shortIf(ifn) +
          (res.rule ? ' (règle : ' + aclRuleText(acl, res.rule) + ')' : ' (refus implicite « deny any » en fin de liste)'), fr, { kind: 'acl' });
        return false;
      }
      return true;
    }
    _forward(s, d, inIf, ip0, fr) {
      const ip = Object.assign({}, ip0);
      if (ip.ttl <= 1) {
        this._drop(s, d, d.name + ' : TTL expiré, le paquet est détruit (message ICMP « time exceeded » renvoyé)', fr, { kind: 'ttl' });
        const te = { src: inIf.ip, dst: ip.src, ttl: 255, proto: 'icmp', icmp: { type: 'time-exceeded', id: ip.icmp && ip.icmp.id, seq: ip.icmp && ip.icmp.seq } };
        return this._routerOriginate(s, d, te, 'ICMP time exceeded', inIf);
      }
      ip.ttl -= 1;
      const r = this.lookup(d, ip.dst);
      if (!r) { this._drop(s, d, d.name + ' : aucune route vers ' + A.n2ip(ip.dst) + ' dans la table de routage (route statique ou route par défaut manquante)', fr, { kind: 'route' }); return; }
      const outIf = this.l3ifaces(d).find((i) => i.name === r.iface);
      // pare-feu à états
      if (d.cfg.fw && !this._fwCheck(s, d, inIf, outIf, ip, fr)) return;
      const co = d.cfg.ifaces[outIf.name] || {};
      if (co.aclOut && !this._aclCheck(s, d, co.aclOut, ip, outIf.name, 'out', fr)) return;
      const ci = d.cfg.ifaces[inIf.name] || {};
      if (ci.nat === 'inside' && co.nat === 'outside') { if (!this._natOut(s, d, ip, outIf, fr)) return; }
      this._arpThen(s, d, outIf, r.via || ip.dst, ip, 'routage vers ' + shortIf(outIf.name) + (r.via ? ' (via ' + A.n2ip(r.via) + ')' : ''));
    }
    // paquet créé par le routeur lui-même (réponses, relais…)
    _routerOriginate(s, d, ip, note) {
      const r = this.lookup(d, ip.dst);
      if (!r) { this._drop(s, d, d.name + ' : aucune route pour répondre à ' + A.n2ip(ip.dst)); return; }
      const outIf = this.l3ifaces(d).find((i) => i.name === r.iface);
      if (!ip.src) ip.src = outIf.ip;
      this._arpThen(s, d, outIf, r.via || ip.dst, ip, note);
    }
    _fwCheck(s, d, inIf, outIf, ip, fr) {
      const sess = this.rt[d.id].sess;
      const l4 = ip.tcp || ip.udp; const id = ip.icmp ? ip.icmp.id : (l4 ? l4.sport + '>' + l4.dport : '');
      const rid = ip.icmp ? ip.icmp.id : (l4 ? l4.dport + '>' + l4.sport : '');
      const key = (a, b, x) => a + '|' + b + '|' + ip.proto + '|' + x;
      if (sess[key(ip.dst, ip.src, rid)]) return true;    // retour d'une connexion autorisée
      const port = l4 ? l4.dport : null;
      for (const r of d.cfg.fw.rules) {
        if (r.in && r.in !== 'any' && r.in !== inIf.name) continue;
        if (r.out && r.out !== 'any' && r.out !== outIf.name) continue;
        if (r.proto && r.proto !== 'any' && r.proto !== ip.proto) continue;
        if (!cidrMatch(r.src, ip.src) || !cidrMatch(r.dst, ip.dst)) continue;
        if (r.port && r.port !== 'any' && +r.port !== port) continue;
        if (r.action === 'allow') { sess[key(ip.src, ip.dst, id)] = 1; return true; }
        this._drop(s, d, d.name + ' : pare-feu, la règle « ' + fwRuleText(r) + ' » bloque ' + ipSummary(ip), fr, { kind: 'fw' }); return false;
      }
      this._drop(s, d, d.name + ' : pare-feu, aucune règle n’autorise ' + ipSummary(ip) + ' de ' + shortIf(inIf.name) + ' vers ' + shortIf(outIf.name) + ' (politique par défaut : refus)', fr, { kind: 'fw' });
      return false;
    }
    /* NAT / PAT */
    _natOut(s, d, ip, outIf, fr) {
      const nat = d.cfg.nat; const tbl = this.rt[d.id].nat;
      const l4 = ip.tcp || ip.udp; const lport = ip.icmp ? ip.icmp.id : l4 ? l4.sport : 0;
      for (const st of nat.statics) {
        if (A.ip2n(st.inside) === ip.src) {
          const g = this._staticGlobal(d, st);
          if (st.proto) {                                     // redirection de port : seule la réponse de CE service est traduite
            if (ip.proto !== st.proto || lport !== st.lport || g === null) continue;
            s.ev.push({ t: s.t, kind: 'note', at: d.id, note: 'Redirection de port (retour) : ' + st.inside + ':' + st.lport + ' → ' + A.n2ip(g) + ':' + st.gport });
            ip.src = g; ip[st.proto] = Object.assign({}, l4, { sport: st.gport }); return true;
          }
          if (!tbl.some((t) => t.static && t.il === ip.src)) tbl.push({ static: true, proto: '-', il: ip.src, ig: g });
          s.ev.push({ t: s.t, kind: 'note', at: d.id, note: 'NAT statique : ' + A.n2ip(ip.src) + ' → ' + st.outside });
          ip.src = g; return true;
        }
      }
      for (const rule of nat.rules) {
        const acl = (d.cfg.acls || {})[rule.acl];
        if (!acl || !this._aclEval(acl, ip).permit) continue;
        let g;
        if (rule.iface) { const oi = this.l3ifaces(d).find((i) => i.name === rule.iface); if (!oi) continue; g = oi.ip; }
        else { const p = nat.pools[rule.pool]; if (!p) continue; g = A.ip2n(p.start); }
        let ex = tbl.find((t) => !t.static && t.proto === ip.proto && t.il === ip.src && t.lp === lport);
        if (!ex) {
          let gp = lport; if (rule.overload) { gp = 1024 + tbl.length; }
          ex = { proto: ip.proto, il: ip.src, lp: lport, ig: g, gp, ol: ip.dst };
          tbl.push(ex);
        }
        s.ev.push({ t: s.t, kind: 'note', at: d.id, note: (rule.overload ? 'PAT' : 'NAT') + ' : ' + A.n2ip(ip.src) + ':' + lport + ' → ' + A.n2ip(ex.ig) + ':' + ex.gp });
        ip.src = ex.ig;
        if (ip.icmp) ip.icmp = Object.assign({}, ip.icmp, { id: ex.gp });
        else if (ip.tcp) ip.tcp = Object.assign({}, ip.tcp, { sport: ex.gp });
        else if (ip.udp) ip.udp = Object.assign({}, ip.udp, { sport: ex.gp });
        return true;
      }
      return true;   // pas de règle : le paquet part sans traduction (Internet le refusera s'il est privé)
    }
    _natIn(s, d, ip) {
      const tbl = this.rt[d.id].nat;
      const l4 = ip.tcp || ip.udp; const gport = ip.icmp ? ip.icmp.id : l4 ? l4.dport : 0;
      const dyn = tbl.find((t) => !t.static && t.proto === ip.proto && t.ig === ip.dst && t.gp === gport);
      if (dyn) {
        s.ev.push({ t: s.t, kind: 'note', at: d.id, note: 'NAT retour : ' + A.n2ip(ip.dst) + ':' + gport + ' → ' + A.n2ip(dyn.il) + ':' + dyn.lp });
        ip.dst = dyn.il;
        if (ip.icmp) ip.icmp = Object.assign({}, ip.icmp, { id: dyn.lp });
        else if (ip.tcp) ip.tcp = Object.assign({}, ip.tcp, { dport: dyn.lp });
        else if (ip.udp) ip.udp = Object.assign({}, ip.udp, { dport: dyn.lp });
        return;
      }
      for (const st of d.cfg.nat.statics) {
        if (st.proto) {
          if (ip.proto !== st.proto || gport !== st.gport || this._staticGlobal(d, st) !== ip.dst) continue;
          s.ev.push({ t: s.t, kind: 'note', at: d.id, note: 'Redirection de port : ' + A.n2ip(ip.dst) + ':' + gport + ' → ' + st.inside + ':' + st.lport });
          ip.dst = A.ip2n(st.inside); ip[st.proto] = Object.assign({}, l4, { dport: st.lport }); return;
        }
        if (A.ip2n(st.outside) === ip.dst) {
          s.ev.push({ t: s.t, kind: 'note', at: d.id, note: 'NAT statique retour : ' + st.outside + ' → ' + st.inside });
          if (!tbl.some((t) => t.static && t.il === A.ip2n(st.inside))) tbl.push({ static: true, proto: '-', il: A.ip2n(st.inside), ig: ip.dst });
          ip.dst = A.ip2n(st.inside); return;
        }
      }
    }

    /* ===================== applications (ce que l'élève lance) ===================== */
    _srcDev(name) { const d = this.dev(name); if (!d) throw new Error('Équipement introuvable : ' + name); return d; }
    // résolution DNS pour ping/curl par nom
    resolve(srcName, host) {
      const ipn = A.ip2n(host); if (ipn !== null) return { ip: ipn };
      const d = this._srcDev(srcName); const ha = this.hostAddr(d);
      const dns = ha && A.ip2n(ha.dns || '');
      if (!dns) return { ip: null, reason: 'Pas de serveur DNS configuré pour résoudre « ' + host + ' »' };
      const s = this._sim('dns'); let ans;
      s.app[d.id] = (ip) => { if (ip.udp && ip.udp.dns) ans = ip.udp.dns; };
      this._send(s, d, { src: 0, dst: dns, ttl: 128, proto: 'udp', udp: { sport: 53000, dport: 53, dns: { q: host } } }, 'requête DNS : ' + host);
      this._run(s);
      if (!ans) return { ip: null, reason: 'Le serveur DNS ' + A.n2ip(dns) + ' ne répond pas', sim: s };
      if (!ans.a) return { ip: null, reason: 'Le serveur DNS ne connaît pas « ' + host + ' »', sim: s };
      return { ip: A.ip2n(ans.a), sim: s };
    }
    // un seul échange ICMP echo ; renvoie {ok, sim, reply}
    echo(srcName, dst, opts) {
      opts = opts || {};
      const d = this._srcDev(srcName);
      const s = this._sim('ping'); let got = null;
      const id = opts.id || (1 + (hash(srcName + dst) % 30000)), seq = opts.seq || 1;
      s.app[d.id] = (ip) => { if (ip.icmp && ip.icmp.id === id && (ip.icmp.type === 'echo-reply' || ip.icmp.type === 'time-exceeded')) got = got || ip; };
      const pkt = { src: 0, dst, ttl: opts.ttl || (TYPES[d.type].kind === 'host' ? 128 : 255), proto: 'icmp', icmp: { type: 'echo-request', id, seq } };
      if (TYPES[d.type].kind === 'router') { if (opts.src) pkt.src = opts.src; this._routerOriginate(s, d, pkt, 'ICMP echo-request'); }
      else this._send(s, d, pkt, 'ICMP echo-request');
      this._run(s);
      return { ok: !!(got && got.icmp.type === 'echo-reply'), reply: got, sim: s, reason: explain(s) };
    }
    ping(srcName, host, count) {
      count = count || 4;
      const r = this.resolve(srcName, host);
      if (r.ip === null) return { ok: false, sent: 0, received: 0, reason: r.reason, sims: r.sim ? [r.sim] : [], dst: host };
      const res = { ok: false, sent: count, received: 0, sims: [], replies: [], dst: A.n2ip(r.ip) };
      for (let i = 1; i <= count; i++) {
        const e = this.echo(srcName, r.ip, { seq: i });
        res.sims.push(e.sim); res.replies.push(e.ok ? e.reply : null);
        if (e.ok) res.received++; else if (!res.reason) res.reason = e.reason;
      }
      res.ok = res.received > 0;
      return res;
    }
    tracert(srcName, host, maxHops) {
      maxHops = maxHops || 30;
      const r = this.resolve(srcName, host);
      if (r.ip === null) return { ok: false, hops: [], reason: r.reason };
      const hops = [];
      for (let ttl = 1; ttl <= maxHops; ttl++) {
        const e = this.echo(srcName, r.ip, { ttl, id: 9000 + ttl });
        if (!e.reply) { hops.push({ ttl, ip: null, reason: e.reason }); if (hops.filter((h) => !h.ip).length >= 3) break; continue; }
        hops.push({ ttl, ip: e.reply.src });
        if (e.reply.icmp.type === 'echo-reply') return { ok: true, hops, dst: A.n2ip(r.ip) };
      }
      return { ok: false, hops, dst: A.n2ip(r.ip), reason: (hops.find((h) => h.reason) || {}).reason };
    }
    tcp(srcName, host, port) {
      const r = this.resolve(srcName, host);
      if (r.ip === null) return { ok: false, state: 'dns', reason: r.reason };
      const d = this._srcDev(srcName); const s = this._sim('tcp'); let got = null;
      this._tcpN = (this._tcpN || 0) + 1;
      const sport = 49152 + ((hash(srcName + host + port) + this._tcpN * 7) % 10000);
      const isn = hash(srcName + ':' + sport + '>' + host + ':' + port) >>> 0;
      s.app[d.id] = (ip) => { if (ip.tcp && ip.tcp.dport === sport) got = got || ip; };
      this._send(s, d, { src: 0, dst: r.ip, ttl: 128, proto: 'tcp', tcp: { sport, dport: +port, flags: 'SYN', seq: isn, ack: 0, len: 0, mss: 1460 } }, 'TCP SYN vers le port ' + port);
      this._run(s);
      if (got && got.tcp.flags === 'SYN-ACK') return { ok: true, state: 'open', sim: s, sport, dst: r.ip, seq: isn, peerSeq: got.tcp.seq, src: got.dst };
      if (got) return { ok: false, state: 'refused', sim: s, reason: 'Connexion refusée par ' + A.n2ip(r.ip) + ' : port ' + port + ' fermé' + (got.tcp.why ? ' (' + got.tcp.why + ')' : '') };
      return { ok: false, state: 'timeout', sim: s, reason: explain(s) || 'Aucune réponse' };
    }
    /* Connexion TCP complète : poignée de main en 3 temps, échange applicatif (HTTP, Modbus TCP),
       puis fermeture FIN / ACK. app : { http: {method, path, host} } | { modbus: {unit, fc, addr, qty, values} } */
    session(srcName, host, port, app) {
      const syn = this.tcp(srcName, host, port);
      if (!syn.ok) return Object.assign({ sims: syn.sim ? [syn.sim] : [] }, syn);
      const d = this._srcDev(srcName); const sims = [syn.sim];
      let cseq = (syn.seq + 1) >>> 0, sseq = (syn.peerSeq + 1) >>> 0, resp = null;
      const send = (flags, data, note) => {
        const s = this._sim('tcp'); let got = null;
        s.app[d.id] = (ip) => { if (ip.tcp && ip.tcp.dport === syn.sport && ip.tcp.sport === +port) got = got || ip; };
        const len = data ? payloadLen(data) : 0;
        this._send(s, d, { src: 0, dst: syn.dst, ttl: 128, proto: 'tcp', tcp: { sport: syn.sport, dport: +port, flags, seq: cseq, ack: sseq, len, data: data || undefined } }, note);
        this._run(s); sims.push(s);
        cseq = (cseq + len + (/FIN/.test(flags) ? 1 : 0)) >>> 0;
        return got;
      };
      send('ACK', null, 'TCP ACK : fin de la poignée de main');
      if (app) {
        const g = send('PSH-ACK', app, app.http ? 'requête HTTP ' + (app.http.method || 'GET') + ' ' + (app.http.path || '/') : 'requête Modbus TCP');
        if (g && g.tcp.data) { resp = g.tcp.data; sseq = (g.tcp.seq + (g.tcp.len || 0)) >>> 0; send('ACK', null, 'TCP ACK : données reçues'); }
      }
      const fin = send('FIN-ACK', null, 'TCP FIN : fermeture de la connexion');
      if (fin) { sseq = (fin.tcp.seq + 1) >>> 0; send('ACK', null, 'TCP ACK : fermeture confirmée'); }
      return { ok: true, state: 'open', resp, sims, sim: sims[sims.length - 1], sport: syn.sport };
    }
    // réponse d'un service applicatif simulé
    _appReply(d, ip, data) {
      const port = ip.tcp.dport;
      if (isLinux(d) && data.http) return LINUX.http(this, d, ip.dst, { http: Object.assign({ port }, data.http) }, A.n2ip(ip.src));
      if (data.http) {
        const h = data.http, path = h.path || '/';
        const name = d.type === 'cloud' ? ((d.cfg.hosts || []).find((x) => A.ip2n(x.ip) === ip.dst) || {}).name || A.n2ip(ip.dst) : d.name;
        if (path === '/' || path === '/index.html') {
          const body = '<html><body><h1>Serveur web de ' + name + '</h1></body></html>';
          return { http: { status: 200, reason: 'OK', ctype: 'text/html', body, server: d.type === 'cloud' ? 'ECS' : 'Apache/2.4' } };
        }
        return { http: { status: 404, reason: 'Not Found', ctype: 'text/html', body: '<html><body>404</body></html>', server: 'Apache/2.4' } };
      }
      if (data.modbus && port === 502) {
        const m = data.modbus, mb = d.cfg.modbus || (d.cfg.modbus = defModbus());
        const base = { tid: m.tid, unit: m.unit, fc: m.fc, reply: true };
        if (m.unit !== mb.unit && m.unit !== 0 && m.unit !== 255) return null;   // esclave inconnu : pas de réponse
        const tbl = m.fc === 1 ? mb.coils : m.fc === 4 ? mb.ir : mb.hr;
        const bad = (a, q) => a < 0 || a + q > tbl.length;
        if ([1, 3, 4].indexOf(m.fc) >= 0) {
          if (!(m.qty >= 1 && m.qty <= 125) || bad(m.addr, m.qty)) return { modbus: Object.assign(base, { exc: 2 }) };
          return { modbus: Object.assign(base, { values: tbl.slice(m.addr, m.addr + m.qty) }) };
        }
        if (m.fc === 6) { if (bad(m.addr, 1)) return { modbus: Object.assign(base, { exc: 2 }) }; mb.hr[m.addr] = m.values[0] & 0xffff; return { modbus: Object.assign(base, { addr: m.addr, values: [mb.hr[m.addr]] }) }; }
        if (m.fc === 16) { if (bad(m.addr, m.values.length)) return { modbus: Object.assign(base, { exc: 2 }) }; m.values.forEach((v, i) => { mb.hr[m.addr + i] = v & 0xffff; }); return { modbus: Object.assign(base, { addr: m.addr, qty: m.values.length }) }; }
        return { modbus: Object.assign(base, { exc: 1 }) };
      }
      return null;
    }
    dhcp(srcName) {
      const d = this._srcDev(srcName);
      if (TYPES[d.type].kind !== 'host') throw new Error('DHCP client : PC, portable ou serveur uniquement');
      const s = this._sim('dhcp'); const xid = 1 + (hash(srcName + Date.now()) % 99999);
      const mac = this.macOfPort(d, TYPES[d.type].ports[0]);
      s.dhcp = { [d.id]: { xid } };
      d.cfg.lease = null;
      const disc = { src: 0, dst: 0xffffffff, ttl: 128, proto: 'udp', udp: { sport: 68, dport: 67, dhcp: { op: 'DISCOVER', xid, chaddr: mac } } };
      this._emit(s, d, TYPES[d.type].ports[0], { src: mac, dst: BC, type: 'ipv4', ip: disc }, 'DHCP DISCOVER (diffusion)');
      this._run(s);
      const st = s.dhcp[d.id];
      if (st.ack) {
        d.cfg.lease = { ip: A.n2ip(st.ack.yiaddr), mask: st.ack.mask, gw: st.ack.gw || '', dns: st.ack.dns || '', server: A.n2ip(st.ack.server) };
        this.invalidate();
        return { ok: true, lease: d.cfg.lease, sim: s };
      }
      const apipa = '169.254.' + (hash(mac) % 254 + 1) + '.' + ((hash(mac + 'x') % 254) + 1);
      return { ok: false, apipa, sim: s, reason: explain(s) || 'Aucun serveur DHCP n’a répondu (DHCP DISCOVER sans réponse)' };
    }
    // tables pour les commandes show
    macTable(d) { return Object.values(this.rt[d.id].mac).filter((e) => e.port !== '(SVI)').sort((a, b) => a.vlan - b.vlan || a.mac.localeCompare(b.mac)); }
    arpTable(d) {
      const out = []; const ar = this.rt[d.id].arp;
      for (const k in ar) for (const ip in ar[k]) out.push({ iface: k, ip: +ip, mac: ar[k][ip] });
      return out;
    }
    natTable(d) { return this.rt[d.id].nat; }
    toJSON() { return clone(this.topo); }

    /* ===================================================================
       Spanning Tree (PVST simplifié) : élection du pont racine, port racine,
       ports désignés, ports bloqués — calculé pour chaque VLAN.
       =================================================================== */
    stpOn(d, v) { const s = d.cfg.stp; return !(s && s.off && s.off.indexOf(+v) >= 0); }
    stpPrio(d, v) { const s = d.cfg.stp || {}; return s.prio && s.prio[v] != null ? +s.prio[v] : 32768; }
    _bidKey(d, v) { return (this.stpPrio(d, v) + +v).toString(16).padStart(4, '0') + macOf(d.id, 0); }
    stpPortCost(d, p) { const c = (d.cfg.ifaces || {})[p]; return c && c.stpCost ? +c.stpCost : /^Gigabit/.test(p) ? 4 : 19; }
    stpPortId(d, p) { const c = (d.cfg.ifaces || {})[p]; return ((c && c.stpPrio != null ? +c.stpPrio : 128) * 256) + this.ports(d).indexOf(p) + 1; }
    _carries(d, p, v) { if (!this.linkAt(d.id, p) || !this.portState(d, p).up) return false; return this._vlanAllowed(d, this._swPortCfg(d, p), v); }
    stp(v) {
      v = +v; this._stp = this._stp || {};
      if (this._stp[v]) return this._stp[v];
      const sw = this.topo.devices.filter((d) => d.type === 'switch' && d.cfg.vlans[v] && this.stpOn(d, v));
      const ids = new Set(sw.map((d) => d.id));
      const edges = [];
      for (const l of this.topo.links) {
        if (!ids.has(l.a.dev) || !ids.has(l.b.dev)) continue;
        const a = this.dev(l.a.dev), b = this.dev(l.b.dev);
        if (this._carries(a, l.a.port, v) && this._carries(b, l.b.port, v)) edges.push({ a, pa: l.a.port, b, pb: l.b.port });
      }
      const res = { v, root: {}, cost: {}, rootPort: {}, roles: {}, blocked: new Set() };
      // composantes connexes : un pont racine par composante
      const comp = {}; let n = 0;
      for (const d of sw) {
        if (comp[d.id] != null) continue;
        const q = [d]; comp[d.id] = n;
        while (q.length) { const x = q.shift(); for (const e of edges) { const y = e.a === x ? e.b : e.b === x ? e.a : null; if (y && comp[y.id] == null) { comp[y.id] = n; q.push(y); } } }
        n++;
      }
      for (let c = 0; c < n; c++) {
        const members = sw.filter((d) => comp[d.id] === c);
        const root = members.reduce((m, d) => (this._bidKey(d, v) < this._bidKey(m, v) ? d : m));
        const dist = {}; for (const d of members) dist[d.id] = Infinity; dist[root.id] = 0;
        const todo = new Set(members.map((d) => d.id));
        while (todo.size) {
          let u = null; for (const id of todo) if (u === null || dist[id] < dist[u]) u = id;
          todo.delete(u); if (dist[u] === Infinity) break;
          for (const e of edges) {
            if (e.a.id === u && dist[u] + this.stpPortCost(e.b, e.pb) < dist[e.b.id]) dist[e.b.id] = dist[u] + this.stpPortCost(e.b, e.pb);
            if (e.b.id === u && dist[u] + this.stpPortCost(e.a, e.pa) < dist[e.a.id]) dist[e.a.id] = dist[u] + this.stpPortCost(e.a, e.pa);
          }
        }
        for (const d of members) { res.root[d.id] = root.id; res.cost[d.id] = dist[d.id]; }
        // port racine : coût vers la racine, puis BID du voisin, puis identifiant de port du voisin, puis le sien
        for (const d of members) {
          if (d === root) continue;
          let best = null;
          for (const e of edges) {
            const me = e.a === d ? [e.pa, e.b, e.pb] : e.b === d ? [e.pb, e.a, e.pa] : null; if (!me) continue;
            const [p, nb, np] = me;
            const key = [dist[nb.id] + this.stpPortCost(d, p), this._bidKey(nb, v), this.stpPortId(nb, np), this.stpPortId(d, p)];
            if (!best || cmpKey(key, best.key) < 0) best = { p, key };
          }
          if (best) res.rootPort[d.id] = best.p;
        }
      }
      // rôles des ports des liaisons entre switchs
      for (const e of edges) {
        const ka = [res.cost[e.a.id], this._bidKey(e.a, v), this.stpPortId(e.a, e.pa)], kb = [res.cost[e.b.id], this._bidKey(e.b, v), this.stpPortId(e.b, e.pb)];
        const desA = cmpKey(ka, kb) < 0;
        for (const [d, p, des] of [[e.a, e.pa, desA], [e.b, e.pb, !desA]]) {
          const k = d.id + '|' + p;
          if (res.rootPort[d.id] === p) res.roles[k] = { role: 'Root', state: 'FWD' };
          else if (des) res.roles[k] = { role: 'Desg', state: 'FWD' };
          else { res.roles[k] = { role: 'Altn', state: 'BLK' }; res.blocked.add(k); }
        }
      }
      for (const d of sw) for (const p of this.ports(d)) { const k = d.id + '|' + p; if (!res.roles[k] && this._carries(d, p, v)) res.roles[k] = { role: 'Desg', state: 'FWD' }; }
      this._stp[v] = res;
      return res;
    }
    stpBlocked(d, port, v) { if (d.type !== 'switch' || !this.stpOn(d, v)) return false; return this.stp(v).blocked.has(d.id + '|' + port); }

    /* ===================================================================
       Point d'accès Wi-Fi : plusieurs SSID, chacun relié à un VLAN
       =================================================================== */
    apSsids(ap) { return ap.cfg.ssids && ap.cfg.ssids.length ? ap.cfg.ssids : [{ ssid: ap.cfg.ssid || '', key: ap.cfg.key || '', vlan: null }]; }
    _apSsid(ap, radio) { const ln = this.linkAt(ap.id, radio); if (!ln) return null; const cl = this.dev(ln.peer.dev); const w = (cl && cl.cfg.wifi) || {}; return this.apSsids(ap).find((s) => s.ssid === (w.ssid || '')) || null; }

    /* ===================================================================
       IPv6 : adresses globales + lien-local (EUI-64), découverte des voisins
       (NDP), ping, routage statique. Adresses = 32 chiffres hexadécimaux.
       =================================================================== */
    l3if6(d) {
      const out = []; const k = TYPES[d.type].kind;
      if (k === 'host') {
        const c = d.cfg, port = TYPES[d.type].ports[0];
        const g = A.ip6cidr(c.ip6 || ''); if (!g) return out;
        const mac = this.macOfPort(d, port);
        out.push({ name: port, port, mac, vlan: null, ll: A.ip6eui64(FE80, mac), addrs: [g], gw: A.ip6parse(c.gw6 || '') });
      } else if (k === 'router' && d.type !== 'cloud') {
        for (const n in (d.cfg.ifaces || {})) {
          const c = d.cfg.ifaces[n]; if (!(c.ip6 && c.ip6.length) && !c.ll6 && !c.ip6en) continue;
          const phys = n.split('.')[0];
          if (c.shutdown || !this.adminUp(d, phys)) continue;
          if (/\./.test(n) && !c.vlan) continue;
          const mac = this.macOfPort(d, phys);
          out.push({ name: n, port: phys, mac, vlan: /\./.test(n) ? c.vlan : null, ll: c.ll6 ? A.ip6parse(c.ll6) : A.ip6eui64(FE80, mac), addrs: (c.ip6 || []).map((x) => A.ip6cidr(x)).filter(Boolean) });
        }
      }
      return out;
    }
    owns6(d, ip) { return this.l3if6(d).some((i) => i.ll === ip || i.addrs.some((a) => a.ip === ip)); }
    routes6(d) {
      const out = [];
      for (const i of this.l3if6(d)) {
        if (!this.portState(d, i.port).up) continue;
        for (const a of i.addrs) { out.push({ code: 'C', net: A.ip6net(a.ip, a.len), len: a.len, iface: i.name, ad: 0 }); out.push({ code: 'L', net: a.ip, len: 128, iface: i.name, ad: 0 }); }
      }
      for (const r of (d.cfg.routes6 || [])) {
        const p = A.ip6cidr(r.net); if (!p) continue;
        const net6 = A.ip6net(p.ip, p.len);
        if (r.via) {
          const nh = A.ip6parse(r.via); if (!nh) continue;
          let iface = null;
          if (r.iface) iface = this.l3if6(d).some((i) => i.name === r.iface && this.portState(d, i.port).up) ? r.iface : null;
          else { const c = out.find((x) => x.code === 'C' && A.ip6same(nh, x.net, x.len)); iface = c ? c.iface : null; }
          if (!iface) continue;
          out.push({ code: 'S', net: net6, len: p.len, via: nh, iface, ad: r.ad || 1 });
        } else if (r.iface && this.l3if6(d).some((i) => i.name === r.iface)) out.push({ code: 'S', net: net6, len: p.len, via: null, iface: r.iface, ad: r.ad || 1 });
      }
      return out;
    }
    lookup6(d, dst) {
      let best = null;
      for (const r of this.routes6(d)) { if (r.code === 'L') continue; if (A.ip6same(dst, r.net, r.len) && (!best || r.len > best.len || (r.len === best.len && r.ad < best.ad))) best = r; }
      return best;
    }
    _src6For(iface, dst) { if (A.ip6linkLocal(dst)) return iface.ll; const g = iface.addrs.find((a) => A.ip6same(a.ip, dst, a.len)) || iface.addrs[0]; return g ? g.ip : iface.ll; }
    _tx6(s, d, iface, fr, note) { fr.vlan = iface.vlan || null; this._emit(s, d, iface.port, fr, note); }
    _nd6Then(s, d, iface, nh, pkt, note) {
      const r = this.rt[d.id]; const nd = r.nd || (r.nd = {}); const cache = nd[iface.name] || (nd[iface.name] = {});
      if (cache[nh]) return this._tx6(s, d, iface, { src: iface.mac, dst: cache[nh], type: 'ipv6', ip6: pkt }, note);
      r.pend6 = r.pend6 || [];
      const already = r.pend6.some((p) => p.nh === nh && p.iface.name === iface.name);
      r.pend6.push({ nh, iface, pkt, note });
      if (!already) {
        const sol = A.ip6solicited(nh);
        this._tx6(s, d, iface, { src: iface.mac, dst: A.ip6mcastMac(sol), type: 'ipv6', ip6: { src: this._src6For(iface, nh), dst: sol, hlim: 255, icmp6: { type: 'ns', target: nh, lladdr: iface.mac } } }, 'NDP : sollicitation de voisin, qui a ' + A.ip6fmt(nh) + ' ?');
      }
      return true;
    }
    _flush6(s, d, iface, ip) {
      const r = this.rt[d.id]; if (!r.pend6) return; const keep = [];
      for (const p of r.pend6) { if (p.nh === ip && p.iface.name === iface.name) this._tx6(s, d, iface, { src: iface.mac, dst: r.nd[iface.name][ip], type: 'ipv6', ip6: p.pkt }, p.note); else keep.push(p); }
      r.pend6 = keep;
    }
    _rx6(s, d, port, fr) {
      const iface = this.l3if6(d).find((i) => i.port === port && (fr.vlan == null ? !i.vlan : i.vlan === fr.vlan));
      if (!iface) { if (TYPES[d.type].kind === 'router' && fr.dst.slice(0, 4) !== '3333') this._drop(s, d, d.name + ' ' + shortIf(port) + ' : IPv6 n’est pas configuré sur cette interface (ipv6 address …)', fr); return; }
      const ip = fr.ip6, c = ip.icmp6 || {}, mine = [iface.ll].concat(iface.addrs.map((a) => a.ip));
      if (fr.dst.slice(0, 4) === '3333') { if (!(ip.dst === ALLNODES || mine.some((m) => A.ip6solicited(m) === ip.dst))) return; }
      else if (fr.dst !== iface.mac) return;
      const r = this.rt[d.id]; const nd = r.nd || (r.nd = {}); const cache = nd[iface.name] || (nd[iface.name] = {});
      if (c.type === 'ns') {
        if (mine.indexOf(c.target) < 0) return;
        if (c.lladdr) cache[ip.src] = c.lladdr;
        this._tx6(s, d, iface, { src: iface.mac, dst: c.lladdr || fr.src, type: 'ipv6', ip6: { src: c.target, dst: ip.src, hlim: 255, icmp6: { type: 'na', target: c.target, lladdr: iface.mac } } }, 'NDP : annonce de voisin, ' + A.ip6fmt(c.target) + ' est à ' + macDot(iface.mac));
        this._flush6(s, d, iface, ip.src);
        return;
      }
      if (c.type === 'na') { cache[c.target] = c.lladdr || fr.src; this._flush6(s, d, iface, c.target); return; }
      if (this.owns6(d, ip.dst)) return this._local6(s, d, iface, ip);
      if (TYPES[d.type].kind === 'router') return this._fwd6(s, d, iface, ip, fr);
    }
    _local6(s, d, iface, ip) {
      const c = ip.icmp6 || {}; const app = s.app[d.id];
      if (c.type === 'echo-request') {
        const rep = { src: ip.dst, dst: ip.src, hlim: TYPES[d.type].kind === 'host' ? 128 : 64, icmp6: { type: 'echo-reply', id: c.id, seq: c.seq } };
        return this._orig6(s, d, rep, 'ICMPv6 echo-reply', iface);
      }
      if (app) app(ip, d, 6);
    }
    _orig6(s, d, pkt, note, viaIf) {
      const ifs = this.l3if6(d);
      if (!ifs.length) { this._drop(s, d, d.name + ' : IPv6 n’est pas configuré'); return false; }
      if (TYPES[d.type].kind === 'router') {
        let oi = null, nh = pkt.dst;
        if (A.ip6linkLocal(pkt.dst)) oi = viaIf || ifs[0];
        else {
          const r = this.lookup6(d, pkt.dst);
          if (!r) { this._drop(s, d, d.name + ' : aucune route IPv6 vers ' + A.ip6fmt(pkt.dst) + ' (ipv6 route …)', null, { kind: 'route' }); return false; }
          oi = ifs.find((i) => i.name === r.iface); nh = r.via || pkt.dst;
        }
        if (!pkt.src) pkt.src = this._src6For(oi, pkt.dst);
        return this._nd6Then(s, d, oi, nh, pkt, note);
      }
      const i = ifs[0]; if (!pkt.src) pkt.src = this._src6For(i, pkt.dst);
      if (A.ip6linkLocal(pkt.dst) || i.addrs.some((a) => A.ip6same(a.ip, pkt.dst, a.len))) return this._nd6Then(s, d, i, pkt.dst, pkt, note);
      if (!i.gw) { this._drop(s, d, d.name + ' : la destination ' + A.ip6fmt(pkt.dst) + ' est dans un autre réseau et aucune passerelle IPv6 n’est configurée'); return false; }
      return this._nd6Then(s, d, i, i.gw, pkt, note);
    }
    _fwd6(s, d, inIf, ip0, fr) {
      if (!d.cfg.ipv6routing) { this._drop(s, d, d.name + ' : le routage IPv6 n’est pas activé (commande « ipv6 unicast-routing ») : le paquet n’est pas transmis', fr, { kind: 'route' }); return; }
      const ip = Object.assign({}, ip0);
      if (ip.hlim <= 1) { this._drop(s, d, d.name + ' : limite de sauts (hop limit) atteinte, le paquet est détruit', fr, { kind: 'ttl' }); return; }
      ip.hlim -= 1;
      const r = this.lookup6(d, ip.dst);
      if (!r) { this._drop(s, d, d.name + ' : aucune route IPv6 vers ' + A.ip6fmt(ip.dst) + ' dans la table (ipv6 route …)', fr, { kind: 'route' }); return; }
      const oi = this.l3if6(d).find((i) => i.name === r.iface);
      this._nd6Then(s, d, oi, r.via || ip.dst, ip, 'routage IPv6 vers ' + shortIf(oi.name) + (r.via ? ' (via ' + A.ip6fmt(r.via) + ')' : ''));
    }
    echo6(srcName, dst, opts) {
      opts = opts || {};
      const d = this._srcDev(srcName); const s = this._sim('ping'); let got = null;
      const id = opts.id || (1 + (hash(srcName + dst) % 30000)), seq = opts.seq || 1;
      s.app[d.id] = (ip) => { if (ip.icmp6 && ip.icmp6.id === id && ip.icmp6.type === 'echo-reply') got = got || ip; };
      this._orig6(s, d, { src: null, dst, hlim: TYPES[d.type].kind === 'host' ? 128 : 64, icmp6: { type: 'echo-request', id, seq } }, 'ICMPv6 echo-request');
      this._run(s);
      return { ok: !!got, reply: got, sim: s, reason: explain(s) };
    }
    ping6(srcName, host, count) {
      count = count || 4;
      const dst = A.ip6parse(String(host));
      if (!dst) return { ok: false, sent: 0, received: 0, reason: 'Adresse IPv6 invalide : ' + host, sims: [], dst: host };
      const res = { ok: false, sent: count, received: 0, sims: [], replies: [], dst: A.ip6fmt(dst) };
      for (let i = 1; i <= count; i++) { const e = this.echo6(srcName, dst, { seq: i }); res.sims.push(e.sim); res.replies.push(e.ok ? e.reply : null); if (e.ok) res.received++; else if (!res.reason) res.reason = e.reason; }
      res.ok = res.received > 0; return res;
    }
    nd6Table(d) { const out = []; const nd = this.rt[d.id].nd || {}; for (const k in nd) for (const ip in nd[k]) out.push({ iface: k, ip, mac: nd[k][ip] }); return out; }

    /* ===================================================================
       OSPF zone unique simplifié : voisinages (avec la raison d'un échec),
       plus courts chemins (Dijkstra), route par défaut « default-information originate ».
       =================================================================== */
    // domaine de diffusion : extrémités L3 joignables en couche 2 depuis (équipement, port, étiquette VLAN)
    _l2reach(d, port, tag) {
      const seen = new Set(), out = new Set(); const q = [[d.id, port, tag == null ? null : tag]];
      while (q.length) {
        const [id, p, t] = q.shift();
        const ln = this.linkAt(id, p); if (!ln || !this.portState(this.dev(id), p).up) continue;
        const pd = this.dev(ln.peer.dev), pp = ln.peer.port; const key = pd.id + '|' + pp + '|' + t;
        if (seen.has(key)) continue; seen.add(key);
        const kind = TYPES[pd.type].kind;
        if (kind === 'switch' || kind === 'ap') {
          const c = this._swPortCfg(pd, pp); let v;
          if (c.mode === 'trunk') { v = t == null ? (+c.native || 1) : t; if (c.allowed && c.allowed.indexOf(v) < 0) continue; }
          else { if (t != null) continue; v = +c.access || 1; }
          if (pd.type === 'switch' && !pd.cfg.vlans[v]) continue;
          for (const p2 of this.ports(pd)) {
            if (p2 === pp || !this.linkAt(pd.id, p2)) continue;
            const c2 = this._swPortCfg(pd, p2); if (!this._vlanAllowed(pd, c2, v)) continue;
            q.push([pd.id, p2, (c2.mode === 'trunk' && v !== (+c2.native || 1)) ? v : null]);
          }
        } else out.add(pd.id + '|' + pp + '|' + (t == null ? '' : t));
      }
      return out;
    }
    ospfIfs(d) {
      const o = d.cfg.ospf; if (!o) return [];
      const ref = (o.refBw || 100) * 1000;   // Kbit/s
      return this.l3ifaces(d).filter((i) => this.portState(d, i.port).up).map((i) => {
        const c = (d.cfg.ifaces || {})[i.name] || {};
        let area = c.ospfArea != null ? String(c.ospfArea) : null;
        if (area == null) for (const n of (o.nets || [])) { if (A.wildMatch(i.ip, A.ip2n(n.net), A.ip2n(n.wild))) { area = String(n.area); break; } }
        if (area == null) return null;
        const passive = o.passiveDefault ? (o.active || []).indexOf(i.name) < 0 : (o.passive || []).indexOf(i.name) >= 0;
        const bw = /^Gigabit/.test(i.port) ? 1000000 : 100000;
        const hello = +c.ospfHello || 10;
        return { i, area, passive, cost: +c.ospfCost || Math.max(1, Math.floor(ref / bw)), hello, dead: +c.ospfDead || hello * 4 };
      }).filter(Boolean);
    }
    ospfRid(d) { const o = d.cfg.ospf || {}; if (o.rid) return A.ip2n(o.rid); const ips = this.l3ifaces(d).map((i) => i.ip); return ips.length ? Math.max(...ips) >>> 0 : 0; }
    ospf() {
      if (this._ospf) return this._ospf;
      const R = this.topo.devices.filter((d) => d.cfg.ospf && TYPES[d.type].kind === 'router');
      const IF = {}; for (const d of R) IF[d.id] = this.ospfIfs(d);
      const nbrs = {}, adj = {}; for (const d of R) { nbrs[d.id] = []; adj[d.id] = []; }
      for (const a of R) for (const ia of IF[a.id]) {
        const reach = this._l2reach(a, ia.i.port, ia.i.vlan);
        for (const b of R) {
          if (b === a) continue;
          for (const ib of IF[b.id]) {
            if (!reach.has(b.id + '|' + ib.i.port + '|' + (ib.i.vlan == null ? '' : ib.i.vlan))) continue;
            if (A.net(ia.i.ip, ia.i.len) !== A.net(ib.i.ip, ib.i.len) && A.net(ia.i.ip, Math.min(ia.i.len, ib.i.len)) !== A.net(ib.i.ip, Math.min(ia.i.len, ib.i.len))) continue;
            let why = '';
            if (ia.passive || ib.passive) why = 'interface passive (' + (ia.passive ? a.name + ' ' + shortIf(ia.i.name) : b.name + ' ' + shortIf(ib.i.name)) + ') : aucun paquet Hello n’est envoyé';
            else if (ia.area !== ib.area) why = 'aires différentes : ' + a.name + ' annonce l’aire ' + ia.area + ', ' + b.name + ' l’aire ' + ib.area;
            else if (ia.i.len !== ib.i.len) why = 'masques différents (/' + ia.i.len + ' et /' + ib.i.len + ')';
            else if (ia.hello !== ib.hello || ia.dead !== ib.dead) why = 'timers différents (Hello ' + ia.hello + '/' + ib.hello + ' s, Dead ' + ia.dead + '/' + ib.dead + ' s)';
            else if (this.ospfRid(a) === this.ospfRid(b)) why = 'router-id identique (' + A.n2ip(this.ospfRid(a)) + ')';
            nbrs[a.id].push({ dev: b.id, rid: this.ospfRid(b), ip: ib.i.ip, iface: ia.i.name, state: why ? 'DOWN' : 'FULL', why });
            if (!why) adj[a.id].push({ to: b.id, cost: ia.cost, nh: ib.i.ip, iface: ia.i.name });
          }
        }
      }
      // plus courts chemins depuis chaque routeur
      const routes = {};
      for (const src of R) {
        const dist = {}, first = {}; for (const d of R) dist[d.id] = Infinity; dist[src.id] = 0;
        const todo = new Set(R.map((d) => d.id));
        while (todo.size) {
          let u = null; for (const id of todo) if (u === null || dist[id] < dist[u] || (dist[id] === dist[u] && this.ospfRid(this.dev(id)) > this.ospfRid(this.dev(u)))) u = id;
          todo.delete(u); if (dist[u] === Infinity) break;
          for (const e of adj[u]) { const nd = dist[u] + e.cost; if (nd < dist[e.to]) { dist[e.to] = nd; first[e.to] = u === src.id ? e : first[u]; } }
        }
        const mine = IF[src.id].map((x) => A.net(x.i.ip, x.i.len) + '/' + x.i.len);
        const conn = new Set(this.l3ifaces(src).map((i) => A.net(i.ip, i.len) + '/' + i.len));
        const best = {};
        for (const x of R) {
          if (x === src || dist[x.id] === Infinity) continue;
          for (const xi of IF[x.id]) {
            const k = A.net(xi.i.ip, xi.i.len) + '/' + xi.i.len; if (conn.has(k) || mine.indexOf(k) >= 0) continue;
            const m = dist[x.id] + xi.cost, f = first[x.id];
            if (!best[k] || m < best[k].metric) best[k] = { code: 'O', net: A.net(xi.i.ip, xi.i.len), len: xi.i.len, via: f.nh, iface: f.iface, ad: 110, metric: m };
          }
          const o = x.cfg.ospf;
          const hasDef = (x.cfg.routes || []).some((r) => A.maskStr2len(r.mask) === 0);
          if (o.defOrig && (o.defOrig === 'always' || hasDef)) {
            const f = first[x.id], m = 1;
            if (!best.def || dist[x.id] < best.def.d) best.def = { code: 'O*E2', net: 0, len: 0, via: f.nh, iface: f.iface, ad: 110, metric: m, d: dist[x.id] };
          }
        }
        routes[src.id] = Object.values(best).map((r) => { delete r.d; return r; });
      }
      this._ospf = { nbrs, routes, IF };
      return this._ospf;
    }
    ospfRoutes(d) { if (!d.cfg.ospf) return []; const o = this.ospf(); return o.routes[d.id] || []; }
  }
  const FE80 = 'fe800000000000000000000000000000', ALLNODES = 'ff020000000000000000000000000001';
  function cmpKey(a, b) { for (let i = 0; i < a.length; i++) { if (a[i] < b[i]) return -1; if (a[i] > b[i]) return 1; } return 0; }

  /* ------------------------- applications : HTTP, Modbus TCP ------------------------- */
  function defModbus() {
    // carte de registres d'un automate de démonstration (débit, température ×10, consigne…)
    return { unit: 1, hr: [215, 1013, 450, 0, 42, 1, 0, 0, 0, 0], ir: [253, 198, 7, 0, 0, 0, 0, 0], coils: [1, 0, 1, 0, 0, 0, 0, 0] };
  }
  function httpText(h) {
    if (h.status) return 'HTTP/1.1 ' + h.status + ' ' + h.reason + '\r\nServer: ' + (h.server || 'Apache') + '\r\nContent-Type: ' + (h.ctype || 'text/html') + '\r\nContent-Length: ' + (h.body || '').length + '\r\n\r\n' + (h.body || '');
    return (h.method || 'GET') + ' ' + (h.path || '/') + ' HTTP/1.1\r\nHost: ' + (h.host || '') + '\r\nUser-Agent: curl/8.4\r\nAccept: */*\r\n\r\n';
  }
  // trame Modbus TCP (MBAP + PDU) en octets
  function modbusADU(m, isReply) {
    const pdu = [m.exc ? (m.fc | 0x80) : m.fc];
    const w16 = (v) => { pdu.push((v >> 8) & 255, v & 255); };
    if (m.exc) pdu.push(m.exc);
    else if (!isReply) {
      if (m.fc === 6) { w16(m.addr); w16(m.values[0]); }
      else if (m.fc === 16) { w16(m.addr); w16(m.values.length); pdu.push(m.values.length * 2); m.values.forEach(w16); }
      else { w16(m.addr); w16(m.qty); }
    } else if (m.fc === 1) { const n = Math.ceil(m.values.length / 8); pdu.push(n); for (let i = 0; i < n; i++) { let b = 0; for (let j = 0; j < 8; j++) if (m.values[i * 8 + j]) b |= 1 << j; pdu.push(b); } }
    else if (m.fc === 3 || m.fc === 4) { pdu.push(m.values.length * 2); m.values.forEach(w16); }
    else if (m.fc === 6) { w16(m.addr); w16(m.values[0]); }
    else if (m.fc === 16) { w16(m.addr); w16(m.qty); }
    const tid = m.tid || 1;
    return [(tid >> 8) & 255, tid & 255, 0, 0, ((pdu.length + 1) >> 8) & 255, (pdu.length + 1) & 255, m.unit & 255].concat(pdu);
  }
  function payloadLen(data) {
    if (data.http) return httpText(data.http).length;
    if (data.modbus) return modbusADU(data.modbus, !!data.modbus.reply).length;
    return 0;
  }

  /* ------------------------- textes explicatifs ------------------------- */
  function ipSummary(ip) {
    const l4 = ip.tcp ? 'TCP ' + ip.tcp.dport : ip.udp ? 'UDP ' + ip.udp.dport : ip.icmp ? 'ICMP' : ip.proto;
    return '(' + A.n2ip(ip.src) + ' → ' + A.n2ip(ip.dst) + ', ' + l4 + ')';
  }
  function specText(sp) { if (!sp || sp.any) return 'any'; if (!sp.wild || sp.wild === '0.0.0.0') return 'host ' + sp.ip; return sp.ip + ' ' + sp.wild; }
  function portText(c) { if (!c) return ''; return ' ' + c.op + ' ' + c.ports.join(' '); }
  function aclRuleText(acl, r) {
    if (acl.type === 'standard') return r.action + ' ' + specText(r.src);
    return r.action + ' ' + r.proto + ' ' + specText(r.src) + portText(r.sport) + ' ' + specText(r.dst) + portText(r.dport) + (r.established ? ' established' : '') + (r.icmpType ? ' ' + r.icmpType : '');
  }
  function cidrMatch(spec, ip) {
    if (!spec || spec === 'any') return true;
    const c = A.cidr(spec.includes('/') ? spec : spec + '/32'); if (!c) return false;
    return A.same(c.ip, ip, c.len);
  }
  function fwRuleText(r) { return (r.action === 'allow' ? 'autoriser' : 'bloquer') + ' ' + (r.proto || 'any') + ' ' + (r.src || 'any') + ' → ' + (r.dst || 'any') + (r.port && r.port !== 'any' ? ' port ' + r.port : ''); }
  function explain(s) {
    if (s.storm) return (s.drops.find((d) => /^Tempête/.test(d.reason)) || s.drops[0]).reason;
    const order = ['acl', 'fw', 'route', 'drop', 'ttl', 'arp'];
    for (const k of order) { const x = s.drops.find((d) => d.kind === k); if (x) return x.reason; }
    return s.drops.length ? s.drops[0].reason : '';
  }

  return { setLinux: (x) => { LINUX = x; }, httpText, modbusADU, payloadLen, defModbus, Net, TYPES, defCfg, ifName, shortIf, macDot, macDash, macOf, aclRuleText, specText, ipSummary, explain, PORTS, SERVICE_PORTS, secDef, clone };
});
