/* Outils d'adressage IPv4 partagés (moteur réseau, CLI, calculateur). UMD : navigateur + Node. */
(function (root, f) { if (typeof module === 'object' && module.exports) module.exports = f(); else root.NetAddr = f(); })(this, function () {
  'use strict';
  function ip2n(s) {
    if (typeof s !== 'string') return null;
    const p = s.trim().split('.');
    if (p.length !== 4) return null;
    let n = 0;
    for (const x of p) {
      if (!/^\d{1,3}$/.test(x)) return null;
      const v = +x; if (v > 255) return null;
      n = n * 256 + v;
    }
    return n >>> 0;
  }
  function n2ip(n) { n = n >>> 0; return [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.'); }
  function len2mask(l) { return l <= 0 ? 0 : (0xffffffff << (32 - l)) >>> 0; }
  function mask2len(m) {                         // m : nombre ; renvoie -1 si masque non contigu
    m = m >>> 0; let l = 0;
    while (l < 32 && (m & (0x80000000 >>> l))) l++;
    return ((len2mask(l) >>> 0) === m) ? l : -1;
  }
  function maskStr2len(s) { const n = ip2n(s); return n === null ? -1 : mask2len(n); }
  function net(ip, len) { return (ip & len2mask(len)) >>> 0; }
  function bcast(ip, len) { return (net(ip, len) | (~len2mask(len) >>> 0)) >>> 0; }
  function same(a, b, len) { return net(a, len) === net(b, len); }
  function isPrivate(n) {
    return (n >>> 24) === 10 || (n >>> 20) === (172 << 4 | 1) || (n >>> 16) === (192 << 8 | 168);
  }
  // 172.16.0.0/12 : 172 << 4 | 1 = 2753 → les 12 premiers bits valent 0xAC1
  function isPrivateFix(n) { return (n >>> 24) === 10 || ((n >>> 20) === 0xAC1) || ((n >>> 16) === 0xC0A8); }
  function wildMatch(ip, base, wild) { return ((ip & ~wild) >>> 0) === ((base & ~wild) >>> 0); }
  function cidr(s) {                             // "192.168.1.0/24" → {ip,len}
    const m = String(s).trim().match(/^(\d+\.\d+\.\d+\.\d+)\s*\/\s*(\d{1,2})$/);
    if (!m) return null; const ip = ip2n(m[1]), len = +m[2];
    if (ip === null || len > 32) return null; return { ip, len };
  }
  function cls(n) { const a = n >>> 24; return a < 128 ? 'A' : a < 192 ? 'B' : a < 224 ? 'C' : a < 240 ? 'D' : 'E'; }
  function bin8(n) { return n.toString(2).padStart(8, '0'); }
  function ipBin(n) { return [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].map(bin8).join('.'); }
  /* ---------- IPv6 : une adresse = chaîne de 32 chiffres hexadécimaux (sérialisable en JSON) ---------- */
  function ip6parse(s) {
    if (typeof s !== 'string') return null;
    s = s.trim().toLowerCase().replace(/%.*$/, '');
    if (!/^[0-9a-f:]+$/.test(s) || s.indexOf(':::') >= 0) return null;
    const dbl = s.split('::'); if (dbl.length > 2) return null;
    const part = (x) => (x ? x.split(':') : []);
    const head = part(dbl[0]), tail = dbl.length === 2 ? part(dbl[1]) : [];
    if (head.concat(tail).some((g) => !/^[0-9a-f]{1,4}$/.test(g))) return null;
    const miss = 8 - head.length - tail.length;
    if (dbl.length === 1 ? miss !== 0 : miss < 1) return null;
    const groups = head.concat(Array(dbl.length === 2 ? miss : 0).fill('0'), tail);
    return groups.map((g) => g.padStart(4, '0')).join('');
  }
  function ip6fmt(h) {                            // forme compressée (RFC 5952)
    const g = h.match(/.{4}/g).map((x) => x.replace(/^0+(?=.)/, ''));
    let best = -1, bl = 0;
    for (let i = 0; i < 8;) { if (g[i] !== '0') { i++; continue; } let j = i; while (j < 8 && g[j] === '0') j++; if (j - i > bl && j - i > 1) { best = i; bl = j - i; } i = j; }
    if (best < 0) return g.join(':');
    return (g.slice(0, best).join(':') + '::' + g.slice(best + bl).join(':')).replace(/^:::/, '::');
  }
  function ip6cidr(s) { const m = String(s || '').trim().match(/^([0-9a-fA-F:]+)\s*\/\s*(\d{1,3})$/); if (!m) return null; const ip = ip6parse(m[1]), len = +m[2]; return ip && len <= 128 ? { ip, len } : null; }
  function ip6net(h, len) {                       // préfixe : bits au-delà de len mis à 0
    let bits = ''; for (const c of h) bits += parseInt(c, 16).toString(2).padStart(4, '0');
    bits = bits.slice(0, len).padEnd(128, '0');
    let out = ''; for (let i = 0; i < 128; i += 4) out += parseInt(bits.slice(i, i + 4), 2).toString(16);
    return out;
  }
  function ip6same(a, b, len) { return ip6net(a, len) === ip6net(b, len); }
  function ip6eui64(prefix, mac) {               // fe80::/64 + MAC → identifiant d'interface EUI-64
    const b = mac.match(/../g).map((x) => parseInt(x, 16)); b[0] ^= 2;
    const iid = [b[0], b[1], b[2], 0xff, 0xfe, b[3], b[4], b[5]].map((x) => x.toString(16).padStart(2, '0')).join('');
    return prefix.slice(0, 16) + iid;
  }
  function ip6solicited(h) { return 'ff0200000000000000000001ff' + h.slice(26); }  // multidiffusion de nœud sollicité
  function ip6mcastMac(h) { return '3333' + h.slice(24); }
  function ip6linkLocal(h) { return h.slice(0, 3) === 'fe8'; }
  return { ip2n, n2ip, len2mask, mask2len, maskStr2len, net, bcast, same, isPrivate: isPrivateFix, wildMatch, cidr, cls, ipBin, bin8,
    ip6parse, ip6fmt, ip6cidr, ip6net, ip6same, ip6eui64, ip6solicited, ip6mcastMac, ip6linkLocal };
});
