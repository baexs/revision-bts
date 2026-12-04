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
  return { ip2n, n2ip, len2mask, mask2len, maskStr2len, net, bcast, same, isPrivate: isPrivateFix, wildMatch, cidr, cls, ipBin, bin8 };
});
