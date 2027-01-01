/* Le réseau : la salle, construite à partir du plan. Tout est modelé ici, en code. */
import { plan, sol, L, D, H, PAS, MARCHE, GR, LOIN, ECART } from './plan.js';
import * as G from './lumiere.js';
const TAU = Math.PI * 2, RC = 2.7, YC0 = 0.9, YC1 = 8.6;

export function salle(T, secteurs, o) {
  const P = plan(secteurs), F = P.F, scene = new T.Scene(), R1 = (k) => F[k] + D + 0.05, v = (a, r, y) => new T.Vector3(Math.sin(a) * r, y, -Math.cos(a) * r), lin = (h) => new T.Color(h); // hexadécimal → linéaire
  const U = { uCarte: { value: null }, uAng: { value: null }, uEtat: { value: null }, uAffiche: { value: null }, uNoms: { value: null }, uF0: { value: F[0] }, uT: { value: 0 }, uDens: { value: 0.012 }, uSel: { value: 0 }, uZi: { value: -9 }, uExp: { value: 1 }, uTourne: { value: 0 }, uPas: { value: o.pas || 7 },
    uCoul: { value: [lin('#000'), lin('#ff5a36'), lin('#0fe0b4')].map((c) => new T.Vector3(c.r, c.g, c.b)) }, uCoeur: { value: new T.Vector3(1.0, 0.27, 0.085) }, uAmb: { value: new T.Vector3(0.022, 0.085, 0.075) }, uBrume: { value: new T.Vector3(0.004, 0.040, 0.034) }, uLampes: { value: 1 }, uTitres: { value: null }, uOeil: { value: new T.Vector3() }, uZone: { value: new T.Vector2(0, 0.1) } };
  const mat = (vs, fs, x = {}) => new T.ShaderMaterial({ glslVersion: T.GLSL3, vertexShader: vs, fragmentShader: fs, uniforms: U, ...x });
  const metal = mat(G.SOMMET, G.METAL, { side: T.DoubleSide }), metalI = mat(G.SOMMET_I, G.METAL), serveurM = mat(G.SOMMET_I, G.SERVEUR), solM = mat(G.SOMMET, G.SOL), coeurM = mat(G.SOMMET, G.COEUR), plaqueM = mat(G.PLAQUE_V, G.PLAQUE_F), grilleM = mat(G.SOMMET_I, G.GRILLE), enseigneM = mat(G.SOMMET, G.ENSEIGNE);

  /* ---------- fusion de formes : une seule géométrie par matière ---------- */
  class Lot {
    constructor() { this.g = []; }
    forme(g, c, rug, em, m) { g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); if (m) g.applyMatrix4(m); const n = g.attributes.position.count, C = new Float32Array(n * 3), M = new Float32Array(n * 2), q = lin(c); for (let i = 0; i < n; i++) { C[i * 3] = q.r; C[i * 3 + 1] = q.g; C[i * 3 + 2] = q.b; M[i * 2] = rug; M[i * 2 + 1] = em; } g.setAttribute('couleur', new T.BufferAttribute(C, 3)); g.setAttribute('mat', new T.BufferAttribute(M, 2)); this.g.push(g); return g; }
    boite(w, h, d, c, x, y, z, { rug = 0.45, em = 0, r = 0, m } = {}) { const g = r ? new T.RoundedBoxGeometry(w, h, d, 2, r) : new T.BoxGeometry(w, h, d); g.translate(x, y, z); return this.forme(g, c, rug, em, m); }
    fin() { return T.mergeGeometries(this.g); }
  }
  const pose = (a, r, y) => new T.Matrix4().makeRotationY(-a).setPosition(v(a, r, y)); // repère d'une baie : x à droite, z vers le cœur
  // surface de révolution : bande entre deux profils
  function bande(r0, y0, r1, y1, n, a0 = 0, a1 = TAU) { const p = [], N = [], t = new T.Vector3(y1 - y0, 0, 0); const nx = -(y1 - y0), ny = r1 - r0, l = Math.hypot(nx, ny) || 1; for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / n, b = a0 + (a1 - a0) * (i + 1) / n, q = [v(a, r0, y0), v(b, r0, y0), v(b, r1, y1), v(a, r0, y0), v(b, r1, y1), v(a, r1, y1)], an = [a, b, b, a, b, a]; q.forEach((w, j) => { p.push(w.x, w.y, w.z); N.push(Math.sin(an[j]) * nx / l, ny / l, -Math.cos(an[j]) * nx / l); }); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(p), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(N), 3)); return g; }
  const mesh = (g, m, ordre = 0) => { const x = new T.Mesh(g, m); x.frustumCulled = false; x.renderOrder = ordre; scene.add(x); return x; };
  const instances = (g, n, m, remplir, ordre) => { const i = new T.InstancedBufferGeometry(); for (const k of Object.keys(g.attributes)) i.setAttribute(k, g.attributes[k]); if (g.index) i.setIndex(g.index); const A = new Float32Array(n * 4), B = new Float32Array(n * 4); remplir(A, B); i.setAttribute('iPos', new T.InstancedBufferAttribute(A, 4)); i.setAttribute('iInfo', new T.InstancedBufferAttribute(B, 4)); i.instanceCount = n; return mesh(i, m, ordre); };
  const ACIER = '#2a3635', NOIR = '#141b1b', SOMBRE = '#0c1111', CLAIR = '#4a5b59', TEAL = '#1fb79b', index = new Map(P.zones.map((z, i) => [z.id, i]));

  /* ---------- sols, contremarches, traits de lumière des gradins ---------- */
  { const s = new Lot(), m = new Lot(); s.forme(bande(0.01, 0, R1(0), 0, 220), '#101818', 0.3, 0);
    for (let k = 1; k < GR + LOIN; k++) s.forme(bande(R1(k - 1), k * MARCHE, R1(k), k * MARCHE, 260), '#101818', 0.3, 0);
    for (let k = 0; k < GR + LOIN - 1; k++) { m.forme(bande(R1(k), k * MARCHE, R1(k), (k + 1) * MARCHE, 220), NOIR, 0.5, 0); const f = k < GR ? 1.5 : 0.35; m.forme(bande(R1(k) - 0.004, (k + 1) * MARCHE - 0.045, R1(k) - 0.004, (k + 1) * MARCHE - 0.015, 260), TEAL, 0.4, f); }
    mesh(s.fin(), solM); mesh(m.fin(), metal); }

  /* ---------- une baie : carcasse, montants arrondis, pied éclairé, arrivées de câbles ---------- */
  const carcasse = (ferme) => { const b = new Lot(), w = ECART - 0.03, z = D / 2;
    b.boite(w, H - 0.06, D - 0.1, NOIR, 0, H / 2 + 0.03, -0.045, { rug: 0.5 });
    for (const x of [-w / 2 + 0.034, w / 2 - 0.034]) b.boite(0.068, H, 0.11, ACIER, x, H / 2, z - 0.055, { rug: 0.34, r: 0.012 });
    b.boite(w, 0.05, D, ACIER, 0, H - 0.025, 0, { rug: 0.4, r: 0.012 }); b.boite(w - 0.12, 0.2, 0.05, SOMBRE, 0, H - 0.15, z - 0.05, { rug: 0.3 }); b.boite(w - 0.12, 0.13, 0.04, SOMBRE, 0, 0.085, z - 0.05);
    b.boite(w - 0.2, 0.008, 0.012, TEAL, 0, 0.028, z - 0.022, { em: ferme ? 0.12 : 0.55 });
    if (ferme) for (let i = 0; i < 7; i++) b.boite(1.0, 0.02, 0.05, ACIER, 0, H + 0.008, -0.33 + i * 0.11, { rug: 0.3 });
    if (ferme) { b.boite(w - 0.14, H - 0.36, 0.03, '#111918', 0, H / 2 - 0.02, z - 0.04, { rug: 0.3 }); for (let i = -4; i <= 4; i++) b.boite(0.012, H - 0.46, 0.016, '#1d2827', i * 0.118, H / 2 - 0.02, z - 0.022, { rug: 0.35 }); b.boite(0.022, 0.26, 0.03, CLAIR, 0.49, 1.1, z - 0.012, { rug: 0.3, r: 0.006 }); b.boite(w - 0.34, 0.010, 0.012, TEAL, 0, H - 0.012, z - 0.002, { em: 0.62 }); b.boite(0.05, 0.012, 0.01, TEAL, 0.42, H - 0.15, z - 0.02, { em: 1.1 }); }
    return b.fin(); };
  instances(carcasse(false), P.baies.length, metalI, (A, B) => P.baies.forEach((b, i) => { A.set([b.a, b.r + D / 2, b.y, 1], i * 4); B.set([0, index.get(b.zone), 0, 0], i * 4); }));
  instances(carcasse(true), P.service.length, metalI, (A, B) => P.service.forEach((b, i) => { A.set([b.a, b.r + D / 2, b.y, 1], i * 4); B.set([0, -1, 0, 0], i * 4); }));

  { const poser = (q, toit) => { const l = new Lot(); l.forme(q, '#000', 0.4, 0); instances(l.fin(), P.baies.length, grilleM, (A, B) => P.baies.forEach((b, i) => { A.set([b.a, b.r + D / 2, b.y, 1], i * 4); B.set([i, index.get(b.zone), toit, 0], i * 4); })); };
    const a = new T.PlaneGeometry(1.06, 0.8); a.rotateX(-Math.PI / 2); a.translate(0, H + 0.006, 0); poser(a, 1); const d = new T.PlaneGeometry(1.06, 1.9); d.rotateY(Math.PI); d.translate(0, 1.13, -D / 2 - 0.006); poser(d, 0); }

  /* ---------- les serveurs : un par exercice, et des obturateurs pour le reste ---------- */
  const rang = (b) => { const M = Math.max(8, b.ex.length); return { M, debut: Math.round((M - b.ex.length) / 2), h: 1.9 / M }; }, serv = [];
  P.baies.forEach((b, i) => { const r = rang(b); for (let j = 0; j < r.M; j++) { const e = j - r.debut, oui = e >= 0 && e < b.ex.length; serv.push({ b, i, y: b.y + 2.08 - (j + 0.5) * r.h, h: r.h * 0.93, et: oui ? b.ex[e] : -1, x: oui ? e : -1 }); } });
  const facade = (plein) => { const s = new Lot(), g = new T.RoundedBoxGeometry(1.1, 1, 0.07, 2, 0.012); g.translate(0, 0, 0); const q = s.forme(g, plein ? '#26312f' : '#131a1a', 0.35, 0), n = q.attributes.normal, M = q.attributes.mat; if (plein) for (let i = 0; i < n.count; i++) if (n.getZ(i) > 0.9) M.setX(i, 2);
    if (plein) for (const x of [-0.508, 0.508]) { s.boite(0.016, 0.56, 0.014, CLAIR, x, 0, 0.066, { rug: 0.28 }); for (const y of [-0.25, 0.25]) s.boite(0.014, 0.05, 0.034, CLAIR, x, y, 0.05, { rug: 0.3 }); }
    else for (let i = -3; i <= 3; i++) s.boite(0.9, 0.035, 0.01, '#0b1010', 0, i * 0.12, 0.034); return s.fin(); };
  const vrais = serv.filter((s) => s.et >= 0), faux = serv.filter((s) => s.et < 0), remplir = (Q) => (A, B) => Q.forEach((s, i) => { A.set([s.b.a, s.b.r + 0.085, s.y, s.h], i * 4); B.set([Math.max(0, s.et), index.get(s.b.zone), Math.abs(Math.sin(s.i * 12.9 + (s.x + 2) * 78.2) * 43758.5) % 1, s.h], i * 4); });
  const gVrai = instances(facade(true), vrais.length, serveurM, remplir(vrais)); instances(facade(false), faux.length, metalI, remplir(faux));

  /* ---------- plaques : le nom du chapitre, gravé et éclairé ---------- */
  { const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 2048; c.height = 4096; x.fillStyle = '#000'; x.fillRect(0, 0, 2048, 4096); x.fillStyle = '#fff'; x.textBaseline = 'middle'; const lw = 1024, lh = 4096 / 72;
    P.baies.forEach((b, i) => { const X = (i % 2) * lw + 14, Y = (Math.floor(i / 2) + 0.5) * lh; let t = b.nom, z = 40; x.font = '600 ' + z + 'px ' + o.police; while (x.measureText(t).width > lw - 28 && z > 27) { z -= 1; x.font = '600 ' + z + 'px ' + o.police; } if (x.measureText(t).width > lw - 28) { while (x.measureText(t + '…').width > lw - 28) t = t.slice(0, -1); t = t.trimEnd() + '…'; } x.fillText(t, X, Y); });
    const t = new T.CanvasTexture(c); t.flipY = false; t.anisotropy = 8; t.minFilter = T.LinearMipmapLinearFilter; U.uNoms.value = t; const g = new T.PlaneGeometry(1.1, 0.061); g.translate(0, 0, 0);
    plaqueM.vertexShader = plaqueM.vertexShader.replace('position.y / .2 + .5', '.5 - position.y / .061').replace('1. - vU.y', 'vU.y'); plaqueM.fragmentShader = plaqueM.fragmentShader.replace('1. - vU.y', 'vU.y');
    instances(g, P.baies.length, plaqueM, (A, B) => P.baies.forEach((b, i) => { A.set([b.a, b.r + 0.022, b.y + H - 0.15, index.get(b.zone)], i * 4); B.set([i % 2, Math.floor(i / 2), 0.5, 1 / 72], i * 4); })); }

  /* ---------- escaliers entre les zones, chemins de câbles, rigoles de fibre ---------- */
  { const m = new Lot(); for (const p of P.passages) { const M = pose(p.a, F[p.k], p.k * MARCHE); for (let i = 0; i < 8; i++) { const y = (i + 1) * MARCHE / 8, z = 0.28 - i * 0.158; m.boite(0.94, y, 0.158, '#1a2423', 0, y / 2, z, { rug: 0.45, m: M }); m.boite(0.84, 0.012, 0.01, TEAL, 0, y - 0.016, z + 0.082, { em: 0.75, m: M }); }
      for (const x of [-0.5, 0.5]) { const g = new T.CylinderGeometry(0.018, 0.018, 1.9, 8), pente = Math.atan2(MARCHE, 1.27); g.rotateX(Math.PI / 2 - 0); g.rotateX(pente); g.translate(x, 0.9 + MARCHE / 2 + 0.05, -0.3); m.forme(g, CLAIR, 0.25, 0, M); for (const [z, h] of [[0.33, 0], [-0.93, MARCHE]]) m.boite(0.026, 0.92, 0.026, CLAIR, x, h + 0.46, z, { rug: 0.3, m: M }); } }
    for (let k = GR - 1; k < GR + 1; k++) { const y = k * MARCHE + H + 1.0, r = F[k] + D / 2; for (const q of [-0.2, 0.2]) { m.forme(bande(r + q, y - 0.03, r + q, y + 0.05, 200), ACIER, 0.35, 0); } const n = Math.round(TAU * r / 0.7); for (let i = 0; i < n; i++) m.boite(0.035, 0.02, 0.4, ACIER, 0, y - 0.02, 0, { m: pose(i / n * TAU, r, 0) });
      for (const [q, e, h, c] of [[-0.13, 0.035, 0.02, '#16302c'], [-0.06, 0.028, 0.015, '#1c2625'], [0.0, 0.04, 0.03, '#122321'], [0.08, 0.03, 0.018, '#1f2b2a'], [0.14, 0.024, 0.012, '#183833']]) { const pts = []; for (let i = 0; i <= 160; i++) { const a = i / 160 * TAU; pts.push(v(a, r + q + Math.sin(a * 23 + q * 40) * 0.02, y + h + Math.sin(a * 31 + q * 9) * 0.01)); } m.forme(new T.TubeGeometry(new T.CatmullRomCurve3(pts, true), 320, e, 5, true), c, 0.55, 0); } }
    mesh(m.fin(), metal); }

  { const c = document.createElement('canvas'), x = c.getContext('2d'), n = P.zones.length, lh = 4096 / Math.ceil(n / 2); c.width = 2048; c.height = 4096; x.fillStyle = '#000'; x.fillRect(0, 0, 2048, 4096); x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.textAlign = 'center'; const larg = [];
    P.zones.forEach((z, i) => { let t = 92; x.font = '600 ' + t + 'px ' + o.police; while (x.measureText(z.nom).width > 1000) { t--; x.font = '600 ' + t + 'px ' + o.police; } larg.push(x.measureText(z.nom).width + 24); x.fillText(z.nom, (i % 2) * 1024 + 512, (Math.floor(i / 2) + 0.5) * lh + 4); });
    const t = new T.CanvasTexture(c); t.flipY = false; t.anisotropy = 8; t.minFilter = T.LinearMipmapLinearFilter; U.uTitres.value = t; const m = new Lot(), e = new Lot();
    P.zones.forEach((z, i) => { const k = Math.max(...z.baies.map((b) => P.baies[b].k)), r = F[k] + 0.12, y0 = k * MARCHE + H + 0.16, h = 0.5, a = (z.a0 + z.a1) / 2, place = (z.a1 - z.a0) * r, ech = Math.min(h / 110, place / larg[i]), dl = larg[i] * ech / 2 / r, hh = 110 * ech, N = 16, seg = (z.a1 - z.a0) / 2;
      m.forme(bande(r + 0.02, y0, r + 0.02, y0 + h, 24, a - seg, a + seg), SOMBRE, 0.4, 0); m.forme(bande(r + 0.06, y0 + h, r + 0.06, y0, 24, a - seg, a + seg), NOIR, 0.4, 0); m.forme(bande(r + 0.012, y0 + 0.012, r + 0.012, y0 + 0.032, 24, a - seg, a + seg), TEAL, 0.4, 0.9); m.forme(bande(r - 0.02, y0 + h, r + 0.08, y0 + h, 24, a - seg, a + seg), TEAL, 0.4, 0.5);
      const g = bande(r, y0 + h / 2 - hh / 2 + 0.02, r, y0 + h / 2 + hh / 2 + 0.02, N, a - dl, a + dl); e.forme(g, '#000', 0.4, 0); const C = g.attributes.couleur, X0 = ((i % 2) * 1024 + 512 - larg[i] / 2) / 2048, X1 = ((i % 2) * 1024 + 512 + larg[i] / 2) / 2048, Yc = (Math.floor(i / 2) + 0.5) * lh / 4096, dy = 55 / 4096;
      for (let q = 0; q < C.count; q++) { const j = Math.floor(q / 6), w = q % 6, u = (j + (w === 1 || w === 2 || w === 4 ? 1 : 0)) / N, v = w === 2 || w === 4 || w === 5 ? 1 : 0; C.setXYZ(q, X0 + (X1 - X0) * u, Yc + dy - 2 * dy * v, i); } });
    mesh(m.fin(), metal); mesh(e.fin(), enseigneM); }

  const haut = [];
  /* ---------- le cœur : socle, cage de tubes, couronne ---------- */
  { const m = new Lot(), c = new T.CylinderGeometry(RC, RC, YC1 - YC0, 160, 1, true); c.translate(0, (YC0 + YC1) / 2, 0); const dessus = new T.CircleGeometry(RC, 120); dessus.rotateX(-Math.PI / 2); dessus.translate(0, YC1, 0);
    for (const [r, y, h] of [[4.3, 0, 0.16], [3.75, 0.16, 0.2], [3.2, 0.36, 0.5]]) { const q = new T.CylinderGeometry(r, r + 0.03, h, 120); q.translate(0, y + h / 2, 0); m.forme(q, '#151d1d', 0.3, 0); m.forme(bandeExt(r + 0.034, y + h - 0.035, r + 0.034, y + h - 0.012, 160), '#ff6a3c', 0.3, 1.5); }
    for (const [r, e] of [[RC + 0.07, 0.06]]) for (const y of [YC0 + 0.02, YC1]) { const q = new T.TorusGeometry(r, e, 10, 160); q.rotateX(Math.PI / 2); q.translate(0, y, 0); m.forme(q, CLAIR, 0.25, 0); }
    const gaine = new Lot(); for (let i = 0; i < 22; i++) { const a = i / 22 * TAU, q = 0.05 + (i * 7 % 5) * 0.012, pts = [v(a, 1.1, YC1 + 0.9), v(a, 0.95, YC1 + 2.2), v(a + 0.2, 0.8, YC1 + 4.5), v(a + 0.5, 1.1, YC1 + 8)]; gaine.forme(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 16, q, 6), i % 4 === 1 ? '#ff6a3c' : i % 3 ? '#15211f' : '#20302d', 0.55, i % 4 === 1 ? 1.5 : 0); } const gm = new T.Mesh(gaine.fin(), metal); gm.frustumCulled = false; haut.push(gm);
    mesh(m.fin(), metal); const g = new Lot(); g.forme(c, '#000', 0.3, 0); g.forme(dessus, '#000', 0.3, 0); mesh(g.fin(), coeurM); }
  function bandeExt(r0, y0, r1, y1, n) { const g = bande(r0, y0, r1, y1, n), N = g.attributes.normal; for (let i = 0; i < N.count; i++) N.setXYZ(i, -N.getX(i), N.getY(i), -N.getZ(i)); return g; }
  function affiche(n, mot) { const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 1024; c.height = 1024; x.fillStyle = '#000'; x.fillRect(0, 0, 1024, 1024); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; let z = 620; x.font = '600 ' + z + 'px ' + o.police; while (x.measureText(n).width > 860) { z -= 10; x.font = '600 ' + z + 'px ' + o.police; } x.fillText(n, 512, 680); x.font = '600 128px ' + o.police; x.fillText(mot, 512, 870); const t = new T.CanvasTexture(c); t.minFilter = T.LinearMipmapLinearFilter; U.uAffiche.value = t; }

  /* ---------- au loin : mur courbe, piliers, et la charpente vue d'en bas ---------- */
  const voute = new T.Group(); scene.add(voute); haut.forEach((h) => voute.add(h));
  { const m = new Lot(), R = F[GR + LOIN - 1] + 7, y = (GR + LOIN - 1) * MARCHE; m.forme(bande(R1(GR + LOIN - 2), y, R, y, 120), NOIR, 0.5, 0); m.forme(bande(R, y, R, y + 9, 160), '#101716', 0.6, 0); for (let i = 0; i < 64; i++) { const M = pose(i / 64 * TAU, R - 0.5, 0); m.boite(0.9, 9, 0.9, '#1a2423', 0, y + 4.5, 0, { rug: 0.5, m: M }); m.boite(0.05, 6.5, 0.02, TEAL, 0, y + 3.6, 0.47, { em: 0.5, m: M }); } mesh(m.fin(), metal);
    const t = new Lot(), Y = 12.5, ferme = (a) => { const M = pose(a, 0, 0); for (const [h, e] of [[0, 0.16], [1.3, 0.13]]) { const g = new T.BoxGeometry(e, e, 34); g.translate(0, Y + h, -25); t.forme(g, '#1b2524', 0.45, 0, M); } for (let z = 9; z < 42; z += 1.5) { const g = new T.BoxGeometry(0.06, 1.95, 0.06); g.rotateX(Math.round(z / 1.5) % 2 ? 0.84 : -0.84); g.translate(0, Y + 0.65, -z); t.forme(g, '#1b2524', 0.45, 0, M); } }; for (let i = 0; i < 48; i++) ferme(i / 48 * TAU);
    for (const r of [8.5, 15, 21, 27, 33]) for (const h of [0, 1.3]) { const g = new T.TorusGeometry(r, 0.09, 6, 160); g.rotateX(Math.PI / 2); g.translate(0, Y + h, 0); t.forme(g, '#22302e', 0.4, 0); } for (const [r, e] of [[18, 0.34], [24, 0.42], [12, 0.26]]) { const g = new T.TorusGeometry(r, e, 10, 160); g.rotateX(Math.PI / 2); g.translate(0, Y - 0.75, 0); t.forme(g, '#1d2a28', 0.3, 0); }
    for (let i = 0; i < 120; i++) t.boite(0.3, 0.05, 0.16, '#bff5e6', 0, Y - 0.16, 0, { em: 3.2, m: pose(i / 120 * TAU, 8.5, 0) }); for (const [r, n] of [[21, 150], [33, 120]]) for (let i = 0; i < n; i++) t.boite(0.5, 0.03, 0.05, TEAL, 0, Y - 0.1, 0, { em: 0.9, m: pose(i / n * TAU, r, 0) });
    const q = new T.Mesh(t.fin(), metal); q.frustumCulled = false; voute.add(q); const pl = new Lot(); pl.forme(bande(44, 14.4, 0.01, 14.4, 100), '#0a100f', 0.8, 0); const w = new T.Mesh(pl.fin(), metal); w.frustumCulled = false; voute.add(w); }

  /* ---------- données lues par les reflets, et carte de lumière ---------- */
  { const W = 4096, A = new Uint8Array(W * 3 * 4); P.baies.forEach((b, i) => { const d = L / 2 / b.r, a = ((b.a - d) % TAU + TAU) % TAU / TAU * W, n = d * 2 / TAU * W; for (let q = 0; q <= n; q++) A[((Math.floor(a + q) % W) + b.k * W) * 4] = i + 1; }); const t = new T.DataTexture(A, W, 3, T.RGBAFormat); t.minFilter = t.magFilter = T.NearestFilter; t.wrapS = T.RepeatWrapping; t.needsUpdate = true; U.uAng.value = t;
    const N = P.baies.length, E = new Float32Array(N * 18 * 4); P.baies.forEach((b, i) => { const r = rang(b); E.set([b.a, r.M, r.debut, b.ex.length], i * 4); b.ex.forEach((e, j) => E.set([e, 1, 0, 0], ((j + 1) * N + i) * 4)); }); const u = new T.DataTexture(E, N, 18, T.RGBAFormat, T.FloatType); u.needsUpdate = true; U.uEtat.value = u; }
  const Nc = 512, carte = new Float32Array(Nc * Nc * 3), demi = new Uint16Array(Nc * Nc * 4); let texC = null;
  function eclairer(zone = -1, force = 0) { carte.fill(0); const C = U.uCoul.value, m = 80 / Nc;
    P.baies.forEach((b) => { let r = 0, g = 0, bl = 0; for (const e of b.ex) { const c = C[e]; r += c.x; g += c.y; bl += c.z; } if (r + g + bl < 0.01) return; const f = 0.115 * (force ? 1 + (index.get(b.zone) === zone ? 0.9 : -0.82) * force : 1), s = Math.sin(b.a), q = Math.cos(b.a), cx = s * (b.r - 0.5), cz = -q * (b.r - 0.5), i0 = Math.round(cx / m + Nc / 2), j0 = Math.round(cz / m + Nc / 2), n = Math.ceil(3.4 / m);
      for (let j = j0 - n; j <= j0 + n; j++) for (let i = i0 - n; i <= i0 + n; i++) { const x = (i + 0.5 - Nc / 2) * m, z = (j + 0.5 - Nc / 2) * m, rr = Math.hypot(x, z); const t = (x * q + z * s); let p = b.r - (x * s - z * q), af = 1; if (rr > b.r + 0.12) { p = -p - D; af = 0.28; if (p < -0.1) continue; p = Math.max(0, p); } const w = Math.exp(-t * t / (2 * (0.5 + p * 0.28) ** 2)) * Math.exp(-p / 1.15) * f * af; if (w < 0.0008) continue; const k = (j * Nc + i) * 3; carte[k] += r * w; carte[k + 1] += g * w; carte[k + 2] += bl * w; } });
    const H5 = T.DataUtils.toHalfFloat; for (let i = 0; i < Nc * Nc; i++) { demi[i * 4] = H5(carte[i * 3]); demi[i * 4 + 1] = H5(carte[i * 3 + 1]); demi[i * 4 + 2] = H5(carte[i * 3 + 2]); demi[i * 4 + 3] = 15360; }
    if (!texC) { texC = new T.DataTexture(demi, Nc, Nc, T.RGBAFormat, T.HalfFloatType); texC.magFilter = T.LinearFilter; texC.minFilter = T.LinearMipmapLinearFilter; texC.generateMipmaps = true; U.uCarte.value = texC; } texC.needsUpdate = true; }
  eclairer();

  /* ---------- le fil : une fibre de lumière, du cœur aux exercices du jour ---------- */
  let fils = []; function tendre(cibles) { fils.forEach((f) => { scene.remove(f); f.geometry.dispose(); }); fils = [];
    for (const c of cibles) { const b = P.baies[c.baie], r = rang(b), pas = c.pas ?? P.passages.filter((p) => p.k === b.k).map((p) => p.a).sort((x, y) => Math.abs(x - b.a) - Math.abs(y - b.a))[0], pts = [], e = 0.03;
const q = (c.v || 0) * 0.11, R = F[0], Q = (r0, y0) => v(pas + q / r0, r0, y0); pts.push(Q(4.36, e), Q(R - 0.55, e));
      for (let k = 0; k < b.k; k++) pts.push(Q(F[k] - 0.52, k * MARCHE + e), Q(F[k] + 0.86, (k + 1) * MARCHE + e), Q(F[k] + 1.4, (k + 1) * MARCHE + e));
      const rr = F[b.k] - 0.36 - q, sens = Math.sign(pas - b.a), bord = b.a + sens * 0.53 / b.r, y = b.y + 2.08 - (r.debut + c.ex + 0.5) * r.h, fin = b.a + sens * 0.40 / b.r; pts.push(Q(rr, b.y + e)); const n = Math.max(2, Math.round(Math.abs(bord - pas) * rr / 0.9)); for (let i = 1; i <= n; i++) pts.push(v(pas + q / rr + (bord - pas - q / rr) * i / n, rr, b.y + e));
      pts.push(v(bord, b.r - 0.035, b.y + e), v(bord, b.r - 0.035, y), v(fin, b.r - 0.02, y));
      const courbe = new T.CurvePath(); let d = pts[0]; for (let i = 1; i < pts.length - 1; i++) { const p = pts[i], av = p.clone().sub(d), ap = pts[i + 1].clone().sub(p), ray = Math.min(0.34, av.length() * 0.5, ap.length() * 0.5); if (ray < 0.004) continue; const a = p.clone().sub(av.normalize().multiplyScalar(ray)), z = p.clone().add(ap.normalize().multiplyScalar(ray)); courbe.add(new T.LineCurve3(d, a)); courbe.add(new T.QuadraticBezierCurve3(a, p, z)); d = z; } courbe.add(new T.LineCurve3(d, pts[pts.length - 1]));
      const l = new Lot(); l.forme(new T.TubeGeometry(courbe, 900, c.e || 0.02, 7), '#ff7a48', 0.3, 7); fils.push(mesh(l.fin(), metal)); } }

  return { T, scene, P, U, F, voute, affiche, eclairer, tendre, index, v, sol: (r) => sol(r, F), choisir(id, f) { const z = P.zones[index.get(id)]; U.uZi.value = index.get(id); U.uSel.value = f; U.uZone.value.set((z.a0 + z.a1) / 2, (z.a1 - z.a0) / 2); eclairer(index.get(id), f); return z; }, gVrai };
}

/* ---------- image finale : débordement lumineux, courbe de tons, grain contre les bandes ---------- */
export function rendu(T, toile, { ech = 4, niveaux = 6 } = {}) {
  const r = new T.WebGLRenderer({ canvas: toile, antialias: false, powerPreference: 'high-performance' }); r.outputColorSpace = T.LinearSRGBColorSpace; r.toneMapping = T.NoToneMapping; r.autoClear = true; r.setClearColor(0x000000, 1);
  const o = { type: T.HalfFloatType, format: T.RGBAFormat, depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter }, rt = new T.WebGLRenderTarget(4, 4, { ...o, depthBuffer: true, samples: ech }), M = Array.from({ length: niveaux }, () => new T.WebGLRenderTarget(4, 4, o)), Q = Array.from({ length: niveaux - 1 }, () => new T.WebGLRenderTarget(4, 4, o));
  const V = 'precision highp float; out vec2 u; void main(){ u = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }', m = (f, u) => new T.ShaderMaterial({ glslVersion: T.GLSL3, vertexShader: V, fragmentShader: 'precision highp float; in vec2 u; out vec4 s;\n' + f, uniforms: u, depthTest: false, depthWrite: false });
  const uD = { a: { value: null }, p: { value: new T.Vector2() }, k: { value: 0 } }, uM = { a: { value: null }, b: { value: null }, p: { value: new T.Vector2() }, k: { value: 0.8 } }, uF = { a: { value: null }, b: { value: null }, expo: { value: 1 }, lueur: { value: 0.16 }, px: { value: new T.Vector2() }, vign: { value: 0.5 } };
  const bas = m(`uniform sampler2D a; uniform vec2 p; uniform float k; vec3 l(float x,float y){ vec3 c = texture(a, u + vec2(x,y)*p).rgb; return k > .5 ? c / (1. + max(c.r, max(c.g, c.b)) * .10) : c; }
    void main(){ vec3 c = l(0.,0.)*.125 + (l(-1.,-1.)+l(1.,-1.)+l(-1.,1.)+l(1.,1.))*.125 + (l(-2.,-2.)+l(2.,-2.)+l(-2.,2.)+l(2.,2.))*.03125 + (l(0.,-2.)+l(-2.,0.)+l(2.,0.)+l(0.,2.))*.0625; s = vec4(c,1.); }`, uD);
  const haut = m('uniform sampler2D a,b; uniform vec2 p; uniform float k; vec3 l(float x,float y){ return texture(a, u + vec2(x,y)*p).rgb; } void main(){ vec3 c = (l(-1.,-1.)+l(1.,-1.)+l(-1.,1.)+l(1.,1.))*.0625 + (l(0.,-1.)+l(-1.,0.)+l(1.,0.)+l(0.,1.))*.125 + l(0.,0.)*.25; s = vec4(mix(texture(b,u).rgb, c, k), 1.); }', uM);
  const fin = m(`uniform sampler2D a,b; uniform float expo,lueur,vign; uniform vec2 px; float h(vec2 p){ vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
    void main(){ vec3 c = mix(texture(a,u).rgb, texture(b,u).rgb, lueur); vec2 d = (u - .5) * vec2(1., .9); c *= 1. - vign * smoothstep(.12, .62, dot(d,d)*1.7); c *= expo;
      float m = max(c.r, max(c.g, c.b)) + 1e-5, t = 1. - exp(-m); vec3 q = c / m; q = mix(q, vec3(1.), pow(smoothstep(1.1, 7., m), 1.2) * .82); c = q * t; c = mix(vec3(.0006, .0026, .0026), vec3(1.), c);
      c = mix(c * 12.92, 1.055 * pow(c, vec3(1./2.4)) - .055, step(.0031308, c)); float n = h(gl_FragCoord.xy) + h(gl_FragCoord.xy + 91.7) - 1.; s = vec4(c + n * 1.4 / 255., 1.); }`, uF);
  const tri = new T.Mesh(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)), bas); tri.frustumCulled = false; const sc = new T.Scene(); sc.add(tri); const cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), passe = (mt, dst) => { tri.material = mt; r.setRenderTarget(dst); r.render(sc, cam); };
  let W = 1, Hh = 1;
  return { r, uF, taille(w, h, dpr) { r.setPixelRatio(dpr); r.setSize(w, h, false); W = Math.round(w * dpr); Hh = Math.round(h * dpr); rt.setSize(W, Hh); let a = W, b = Hh; M.forEach((t, i) => { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); t.setSize(a, b); if (i < niveaux - 1) Q[i].setSize(a, b); }); },
    dessine(scene, camera) { r.setRenderTarget(rt); r.render(scene, camera); let src = rt.texture, w = W, h = Hh; M.forEach((t, i) => { uD.a.value = src; uD.p.value.set(1 / w, 1 / h); uD.k.value = i ? 0 : 1; passe(bas, t); src = t.texture; w = t.width; h = t.height; }); let x = M[niveaux - 1]; for (let i = niveaux - 2; i >= 0; i--) { uM.a.value = x.texture; uM.b.value = M[i].texture; uM.p.value.set(1 / x.width, 1 / x.height); passe(haut, Q[i]); x = Q[i]; } uF.a.value = rt.texture; uF.b.value = x.texture; uF.px.value.set(W, Hh); passe(fin, null); } };
}
