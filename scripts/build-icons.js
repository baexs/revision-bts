// Génère toutes les icônes (« Le fil » : le monogramme, et le fil qui s'arrête à la station du jour) sans dépendance :
// icons/*.png (PWA), icons/favicon.svg, build/icon.ico et build/icon.png (appli Windows).
// Usage : npm run build:icons
const fs = require('fs');
const zlib = require('zlib');
const path = require('path');
const root = path.join(__dirname, '..');

// ---------- PNG minimal ----------
const crcT = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (b) => { let c = 0xFFFFFFFF; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
function png(w, h, px) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (w * 4 + 1)] = 0; px.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4); }
  const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

// ---------- formes en coordonnées unitaires ----------
const rr = (x0, y0, x1, y1, r) => (x, y) => { const cx = Math.min(Math.max(x, x0 + r), x1 - r), cy = Math.min(Math.max(y, y0 + r), y1 - r); return x >= x0 && x <= x1 && y >= y0 && y <= y1 && ((x - cx) ** 2 + (y - cy) ** 2 <= r * r); };
const poly = (pts) => (x, y) => { let ins = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) ins = !ins; } return ins; };
const circ = (cx, cy, r) => (x, y) => (x - cx) ** 2 + (y - cy) ** 2 <= r * r;

const C = { fond: [16, 22, 29], ink: [244, 246, 248], fil: [90, 162, 247], reste: [84, 96, 109] };
// Monogramme « E4 » (remonté pour laisser la place au fil)
const G = [
  [rr, .215, .24, .30, .62, .02], [rr, .215, .24, .465, .32, .035], [rr, .215, .39, .435, .47, .035], [rr, .215, .54, .465, .62, .035],
  [rr, .625, .24, .71, .62, .02], [rr, .485, .47, .785, .55, .03], [poly, [[.632, .24], [.71, .24], [.575, .515], [.493, .515]]],
];
const HAUT = -.045;                                   // décalage vertical du monogramme
const glyph = G.map(([f, ...a]) => f(...a)).map((f) => (x, y) => f(x, y - HAUT));
// le fil traverse l'icône de bord à bord ; bleu jusqu'à la station, gris ensuite
const FIL = { y: .765, e: .052, x: .655, r: .1, t: .05 }, PETIT = { y: .785, e: .09, x: .655, r: .125, t: 0 };

function colourAt(x, y, { mask, small }) {
  if (!mask && !rr(0, 0, 1, 1, .225)(x, y)) return null;
  if (glyph.some((f) => f(x, y))) return C.ink;
  const F = small ? PETIT : FIL;
  if (circ(F.x, F.y, F.r)(x, y)) return circ(F.x, F.y, F.t)(x, y) ? C.fond : C.ink;
  if (Math.abs(y - F.y) <= F.e / 2) return x < F.x ? C.fil : C.reste;
  return C.fond;
}
function render(S, { mask = false, scale = 1 } = {}) {
  const px = Buffer.alloc(S * S * 4), ss = 4, small = S < 48;
  for (let py = 0; py < S; py++) for (let qx = 0; qx < S; qx++) {
    let r = 0, g = 0, b = 0, a = 0;
    for (let sy = 0; sy < ss; sy++) for (let sx = 0; sx < ss; sx++) {
      const x = (qx + (sx + .5) / ss) / S, y = (py + (sy + .5) / ss) / S;
      // en mode « maskable » : fond plein, motif réduit au centre (zone sûre)
      const col = mask ? (colourAt(.5 + (x - .5) / scale, .5 + (y - .5) / scale, { mask, small }) || C.fond) : colourAt(x, y, { mask, small });
      if (!col) continue;
      r += col[0]; g += col[1]; b += col[2]; a += 255;
    }
    const i = (py * S + qx) * 4;
    if (a) { px[i] = r / (a / 255); px[i + 1] = g / (a / 255); px[i + 2] = b / (a / 255); }
    px[i + 3] = a / (ss * ss);
  }
  return png(S, S, px);
}

// ---------- SVG (favicon) ----------
const hex = (c) => '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');
const n = (v) => +(v * 100).toFixed(2);
const rect = (x0, y0, x1, y1, r, fill) => `<rect x="${n(x0)}" y="${n(y0)}" width="${n(x1 - x0)}" height="${n(y1 - y0)}" rx="${n(r)}"${fill ? ` fill="${fill}"` : ''}/>`;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  <clipPath id="c"><rect width="100" height="100" rx="22.5"/></clipPath>
  <g clip-path="url(#c)">
    <rect width="100" height="100" fill="${hex(C.fond)}"/>
    <g fill="${hex(C.ink)}" transform="translate(0 ${n(HAUT)})">
      ${G.filter((g) => g[0] === rr).map(([, a, b, c, d, r]) => rect(a, b, c, d, r)).join('\n      ')}
      <polygon points="${G[6][1].map(([x, y]) => n(x) + ',' + n(y)).join(' ')}"/>
    </g>
    <rect y="${n(FIL.y - FIL.e / 2)}" width="${n(FIL.x)}" height="${n(FIL.e)}" fill="${hex(C.fil)}"/>
    <rect x="${n(FIL.x)}" y="${n(FIL.y - FIL.e / 2)}" width="${n(1 - FIL.x)}" height="${n(FIL.e)}" fill="${hex(C.reste)}"/>
    <circle cx="${n(FIL.x)}" cy="${n(FIL.y)}" r="${n((FIL.r + FIL.t) / 2)}" fill="${hex(C.fond)}" stroke="${hex(C.ink)}" stroke-width="${n(FIL.r - FIL.t)}"/>
  </g>
</svg>
`;

// ---------- ICO (PNG embarqués) ----------
function ico(sizes) {
  const pngs = sizes.map((s) => render(s));
  const head = Buffer.alloc(6); head.writeUInt16LE(0, 0); head.writeUInt16LE(1, 2); head.writeUInt16LE(sizes.length, 4);
  let off = 6 + 16 * sizes.length; const dir = [];
  sizes.forEach((s, i) => { const e = Buffer.alloc(16); e[0] = s >= 256 ? 0 : s; e[1] = s >= 256 ? 0 : s; e.writeUInt16LE(1, 4); e.writeUInt16LE(32, 6); e.writeUInt32LE(pngs[i].length, 8); e.writeUInt32LE(off, 12); off += pngs[i].length; dir.push(e); });
  return Buffer.concat([head, ...dir, ...pngs]);
}

const out = {
  'icons/icon-192.png': () => render(192),
  'icons/icon-512.png': () => render(512),
  'icons/icon-maskable-192.png': () => render(192, { mask: true, scale: .8 }),
  'icons/icon-maskable-512.png': () => render(512, { mask: true, scale: .8 }),
  'icons/apple-touch-icon.png': () => render(180, { mask: true, scale: .9 }),
  'icons/favicon.svg': () => svg,
  'build/icon.png': () => render(512),
  'build/icon.ico': () => ico([16, 24, 32, 48, 64, 128, 256]),
};
for (const [f, make] of Object.entries(out)) {
  const p = path.join(root, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, make());
  console.log(f.padEnd(28), fs.statSync(p).size, 'octets');
}
