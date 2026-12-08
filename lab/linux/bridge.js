/* =====================================================================
   Liaison serveur Linux ↔ simulateur réseau.
   Un serveur du simulateur peut porter un système Debian complet
   (d.cfg.linux = instantané de TermSim). Le moteur réseau lui demande
   alors : ports ouverts (avec son pare-feu), réponses DNS (bind9),
   baux DHCP (isc-dhcp-server) et pages web (Apache / Nginx).
   ===================================================================== */
(function (root, f) {
  if (typeof module === 'object' && module.exports) module.exports = f(require('../term.js'), require('../net/engine.js'), require('../net/addr.js'));
  else root.LinuxBridge = f(root.TermCore, root.NetEngine, root.NetAddr);
})(typeof window !== 'undefined' ? window : globalThis, function (TC, E, A) {
  'use strict';
  const cache = new Map();                       // id de l'équipement → { snap, t }
  const macColon = (m) => String(m).toLowerCase().replace(/[^0-9a-f]/g, '').match(/../g).join(':');
  // instance TermSim d'un serveur (réutilisée tant que d.cfg.linux n'a pas été remplacé)
  function sys(net, d) {
    let c = cache.get(d.id);
    if (!c || c.snap !== d.cfg.linux) { const t = new TC.TermSim(); t.restore(d.cfg.linux); c = { snap: d.cfg.linux, t }; cache.set(d.id, c); }
    sync(net, d, c.t);
    return c.t;
  }
  // l'adresse IP du serveur vient de la configuration du simulateur (onglet Configuration IP)
  function sync(net, d, t) {
    const len = A.maskStr2len(d.cfg.mask || '') ;
    const e = t.net.ifaces.find((i) => i.name === 'eth0');
    if (e && d.cfg.ip) { e.ip = d.cfg.ip; e.len = len > 0 ? len : 24; }
    if (d.cfg.gw) t.net.gw = d.cfg.gw;
    if (e) e.mac = macColon(E.macOf(d.id, 0));
  }
  function persist(d, t) { d.cfg.linux = t.snapshot(); cache.set(d.id, { snap: d.cfg.linux, t }); }
  function create(d) { const t = new TC.TermSim(); t.sys; d.cfg.linux = t.snapshot(); d.cfg.os = 'debian'; return d.cfg.linux; }
  const pending = new Map();                     // bail proposé (DISCOVER) → confirmé (REQUEST)
  let lastWhy = '';
  const adapter = {
    // services à afficher / utiliser
    services(net, d) {
      const t = sys(net, d); const tcp = (p) => Object.keys(t.svc).some((u) => t.unitPorts(u).some((x) => x.proto === 'tcp' && +x.port === p && x.addr !== '127.0.0.1'));
      return { http: tcp(80), https: tcp(443), dns: !!(t.svc.named && t.svc.named.active), ssh: Object.keys(t.svc).some((u) => u === 'ssh' && t.svc.ssh.active), dhcp: !!(t.svc['isc-dhcp-server'] && t.svc['isc-dhcp-server'].active) };
    },
    tcpOpen(net, d, port, src) {
      const t = sys(net, d);
      const listen = Object.keys(t.svc).some((u) => t.unitPorts(u).some((x) => x.proto === 'tcp' && +x.port === +port && x.addr !== '127.0.0.1'));
      const fw = t.allowIn({ proto: 'tcp', src, dport: +port });
      if (!fw.accept) return { ok: false, drop: fw.verdict !== 'reject', why: 'pare-feu Linux : ' + fw.why };
      return listen ? { ok: true } : { ok: false, why: 'aucun service Linux n’écoute sur le port ' + port + ' (ss -tlnp)' };
    },
    icmp(net, d, src) { const t = sys(net, d); return t.allowIn({ proto: 'icmp', src, icmp: 'echo-request' }); },
    dns(net, d, q, src) {
      const t = sys(net, d);
      const r = t.dnsQuery(t.myIp(), q, 'A', src);
      if (r.err) return { drop: true, why: r.fw ? 'pare-feu Linux : ' + r.fw.why : 'named n’écoute pas (service bind9 arrêté ?)' };
      const a = (r.answer || []).filter((x) => x.type === 'A');
      persist(d, t);
      return { ip: a.length ? a[a.length - 1].data : null, status: r.status };
    },
    // pool « Linux » : l'adresse est calculée par dhcpd (plages, réservations)
    dhcpPool(net, d, chaddr, giaddr, op) {
      const t = sys(net, d); const mac = macColon(chaddr);
      if (op === 'REQUEST' && pending.has(d.id + mac)) return pending.get(d.id + mac);
      const client = net.topo.devices.find((x) => x.type !== 'switch' && E.TYPES[x.type].ports && E.macOf(x.id, 0) === chaddr);
      const r = t.dhcpLease(mac, client ? client.name : '', giaddr && !net.ownsIp(d, giaddr) ? giaddr : null);
      persist(d, t);
      if (!r.ok) { lastWhy = r.why; return null; }
      const pool = { name: 'dhcpd (Linux)', len: r.len, gw: r.routers || '', dns: r.dns[0] || '', fixed: A.ip2n(r.ip), net: A.net(A.ip2n(r.ip), r.len) };
      pending.set(d.id + mac, pool);
      return pool;
    },
    lastWhy: () => lastWhy,
    // réponse HTTP(S) du serveur Linux
    http(net, d, dstIp, data, src) {
      const t = sys(net, d); const h = data.http;
      const r = t.httpServe({ scheme: h.tls ? 'https' : 'http', host: h.host || A.n2ip(dstIp), port: h.port || (h.tls ? 443 : 80), path: h.path || '/', method: h.method || 'GET', src, ua: 'curl/8.4.0 (Windows)' });
      persist(d, t);
      if (r.err) return { http: { status: 0, reason: 'TLS', ctype: 'text/plain', body: '', server: '', err: r.err, why: r.why } };
      return { http: { status: r.status, reason: ({ 200: 'OK', 301: 'Moved Permanently', 302: 'Found', 400: 'Bad Request', 403: 'Forbidden', 404: 'Not Found' })[r.status] || '', ctype: r.ctype || 'text/html', body: r.body || '', server: r.server, location: r.headers && r.headers.Location, cert: r.cert ? { cn: r.cert.subj.CN, self: !!r.cert.self, san: r.cert.san || null } : null } };
    },
  };
  if (E && E.setLinux) E.setLinux(adapter);
  return { sys, persist, create, adapter, macColon };
});
