/* Le réseau : la caméra, les gestes, les étiquettes, la plongée jusqu'au vrai exercice et le retour.
   La salle sert de décor à l'accueil (« chez ») et s'explore en plein écran. Rien n'est calculé quand rien ne bouge.
   Ce que montre la salle vient de app.js (api) : les mêmes données que la version en liste. */
import { PAS, MARCHE, GR, D, H, ECART, cadrage } from './plan.js';
const TAU = Math.PI * 2, RAD = Math.PI / 180, LIMITE = 8; // au plus huit baies reliées par la fibre
let L = null, oubli = 0;

export function possible() { try { const c = document.createElement('canvas'), g = c.getContext('webgl2'); if (!g || !g.getExtension('EXT_color_buffer_float') && !g.getExtension('EXT_color_buffer_half_float')) return false; const x = g.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); return true; } catch (e) { return false; } }
export async function monter(hote, api) { clearTimeout(oubli); if (!L) L = await creer(hote, api); return L; }
export const instance = () => L;
export function jeter() { clearTimeout(oubli); if (L) { const x = L; L = null; x.detruire(); } }
// la salle reste en mémoire un moment : revenir d'un exercice doit être immédiat
export function oublier(ms) { clearTimeout(oubli); oubli = setTimeout(jeter, ms); }

// la construction est coupée en morceaux : un toucher passe toujours entre deux
const tranche = () => new Promise((r) => setTimeout(r, 0));
const borne = (x, a, b) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t, doux = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2), sortie = (t) => 1 - Math.pow(1 - t, 3), tour1 = (x) => x - TAU * Math.round(x / TAU);

async function creer(hote, api) {
  const q = new URL(import.meta.url).search, [T, { salle }, { rendu }, { secrets }] = await Promise.all([import('../vendor/three/three-188.js'), import('./salle.js' + q), import('./rendu.js' + q), import('./secrets.js' + q)]);
  await Promise.all(['600 40px Barlow', '400 20px Barlow'].map((f) => document.fonts.load(f).catch(() => 0)));
  const el = (c, t = 'div') => { const e = document.createElement(t); e.className = c; return e; }, toile = el('rz-c', 'canvas'), eti = el('rz-eti'), barre = el('rz-bar'), clav = el('rz-clav'), cadre = el('rz-cadre');
  toile.setAttribute('aria-hidden', 'true'); eti.hidden = cadre.hidden = true; clav.setAttribute('role', 'group'); hote.replaceChildren(toile, cadre, clav, eti, barre);
  await tranche(); const S = await salle(T, api.secteurs(), { tranche, police: 'Barlow, "Segoe UI", sans-serif', titre: api.titre }), { P, U, F } = S, R = (await tranche(), rendu(T, toile, U)), cam = new T.PerspectiveCamera(40, 1, 0.1, 190), v1 = new T.Vector3(), v2 = new T.Vector3();
  await tranche(); const Z = P.zones, B = P.baies, ou = new Map(); B.forEach((b, i) => { b.ex.forEach((id, j) => ou.set(id, [i, j])); const k = api.cleCours(b); if (k && !ou.has(k)) ou.set(k, [i, -1]); }); // j = -1 : le bandeau, donc le cours
  const intrus = secrets(S); // théière, canard, câble, chat
  const doigt = matchMedia('(pointer:coarse)').matches, calme = api.calme;

  /* ---------- poses : tout se passe dans le plan vertical qui passe par le cœur ----------
     a : direction regardée, s : distance au cœur le long de cette direction, y : hauteur ; b : écart de la cible, st et yt : sa place ; f : ouverture ; u et d : décalage de l'image en points ;
     v : bords assombris, l : lettres et enseignes, n : éclairage de l'accueil, m : léger balancement */
  const CLE = ['a', 's', 'y', 'b', 'st', 'yt', 'f', 'u', 'd', 'v', 'l', 'n', 'm'], LIBRE = { u: 0, v: 0.5, l: 1, n: 0, m: 0 }, c = { a: 0, s: -35, y: 25.5, b: 0, st: 0.5, yt: 1.2, f: 38, d: 0, ...LIBRE };
  let W = 1, Hh = 1, asp = 1, port = 0, niv = 0, zi = -1, bi = -1, ji = -1, az = 0, zoom = 1;
  const tg = (f) => Math.tan(f * RAD / 2);
  const vue0 = () => ({ ...LIBRE, d: decal(0), a: az, s: mix(-35, -27.5, port) * zoom, y: mix(25.5, 34, port) * zoom, b: 0, st: mix(0.5, 6.6, port), yt: mix(1.2, 0, port), f: mix(38, 52, port) });
  const vue1 = (i) => { const b = B[i], f = mix(56, 54, port), d = Math.min(mix(3.2, 2.0 / asp / 2 / tg(f), port), b.r - 4.0), g = mix(0.56, 0.14, port) * d / (b.r - d); return { ...LIBRE, d: decal(1), a: b.a - g, s: b.r - d, y: b.y + mix(1.66, 1.9, port), b: g, st: b.r, yt: b.y + mix(1.32, 1.18, port), f }; };
  const vue2 = (i) => { const b = B[i], f = mix(40, 50, port), u = Hh / (Hh - barre.offsetHeight - 34), d = Math.min(Math.max(2.52 * u / 2 / tg(f), 1.42 / 2 / tg(f) / asp), b.r - 3.4); return { ...LIBRE, d: decal(2), a: b.a, s: b.r - d, y: b.y + 1.62, b: 0, st: b.r, yt: b.y + 1.17, f }; };
  const hauteur = (b, j) => b.y + (j < 0 ? H - 0.29 : b.rang.y(j));
  const vue3 = (i, j) => { const b = B[i], y = hauteur(b, j); return { ...LIBRE, d: decal(2), a: b.a, s: b.r - 0.30, y, b: 0, st: b.r + 0.4, yt: y, f: mix(40, 50, port) }; };
  // l'accueil : h0 = hauteur de la salle dans la page. Si la toile est plus haute, la même image reste à la même place.
  const vueChez = (h0 = Hh) => { const q = cadrage(W, h0), p = q.p; return { a: p.a, s: p.s, y: p.y, b: p.b, st: p.st, yt: p.yt, f: 2 * Math.atan(tg(p.f) / q.k * Hh / h0) / RAD, u: (0.5 - q.px) * W, d: (Hh - h0) / 2, v: 0, l: 0, n: 1, m: 1 }; };
  const pol = (a, r, y, v = v1) => v.set(Math.sin(a) * r, y, -Math.cos(a) * r);
  function placer() {
    const a = c.a + c.m * 0.034 * Math.sin(phase) * Math.min(1, phase); pol(a, c.s, c.y, cam.position); pol(a + c.b, c.st, c.yt); cam.up.set(0, 1, 0); cam.lookAt(v1); cam.fov = c.f; cam.aspect = asp; if (c.u || c.d) cam.setViewOffset(W, Hh, c.u, c.d, W, Hh); else cam.clearViewOffset(); cam.near = c.y > 12 ? 2 : 0.08; cam.far = 190; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const h = borne((c.y - 6) / 10, 0, 1), sous = c.y < 11.6; U.uOeil.value.copy(cam.position); U.uTourne.value = Math.atan2(cam.position.x, -cam.position.z); U.uDens.value = mix(0.010, mix(0.007, 0.006, port), h); S.voute.visible = sous; U.uVoute.value = sous ? 1 : 0; U.uLampes.value = mix(0.34, 0.7, h); const t = mix(0.55, 1, h); U.uBrume.value.set(0.004 * t, 0.040 * t, 0.034 * t); U.uVeille.value = mix(veille, 0.5, c.n); R.uF.expo.value = mix(2.0, 2.3, h) * (1 + 0.25 * U.uVeille.value); R.uF.vign.value = c.v;
    U.uHaut.value = Hh; U.uMini.value = mix(25, 18, port); U.uLettres.value = borne((c.y - 9) / 7, 0, 1) * c.l;
  }
  // deux enseignes ne se chevauchent jamais : la plus éloignée du centre de l'image monte d'un cran
  const haut = new Float32Array(Z.length); function ranger(dt) { const D0 = S.enseignes.att.iDim, pris = []; let bouge = false; Z.map((z, i) => { const p = ecran(pol((z.a0 + z.a1) / 2, F[z.kmax] + 0.1, z.kmax * MARCHE + H + 0.18)); return { i, x: p[0], y: p[1], z: p[2] }; }).filter((p) => p.z < 1 && p.x > -200 && p.x < W + 200).sort((a, b) => Math.abs(a.x - W / 2) - Math.abs(b.x - W / 2)).forEach((p) => { const e = U.uMini.value * 1.06, [w, n] = S.largeurs[p.i], h = e * n; let k = 0; for (; k < 4; k++) { const y = p.y - k * e * 1.15; if (!pris.some((q) => Math.abs(q.x - p.x) < (q.w + w * e) / 2 + 10 && y - h < q.y + 2 && y > q.y - q.h - 2)) break; } pris.push({ x: p.x, y: p.y - k * e * 1.15, w: w * e, h }); const but = k * 1.15 * e / (D0.array[p.i * 4 + 1] * e), v = haut[p.i] + (but - haut[p.i]) * Math.min(1, dt * 9); if (Math.abs(but - haut[p.i]) > 0.004) bouge = true; haut[p.i] = v; D0.array[p.i * 4 + 2] = v; }); D0.needsUpdate = true; return bouge; }
  let range = false;
  const ecran = (v) => { v.project(cam); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * Hh, v.z]; };
  // rectangle d'un serveur à l'écran : c'est lui qui devient l'exercice
  function cadreServeur(i, j) { const b = B[i], y = hauteur(b, j), h = j < 0 ? 0.24 : b.rang.h * 0.46, l = j < 0 ? 0.585 : 0.53, m = [1e9, 1e9, -1e9, -1e9]; for (const sx of [-l, l]) for (const sy of [-h, h]) { const p = ecran(pol(b.a + sx / b.r, b.r + 0.05, y + sy)); m[0] = Math.min(m[0], p[0]); m[1] = Math.min(m[1], p[1]); m[2] = Math.max(m[2], p[0]); m[3] = Math.max(m[3], p[1]); } return m; }

  /* ---------- mouvements : amples, doux, moins d'une seconde, et qu'on peut passer ---------- */
  let va = null, anims = [], raf = 0, der = 0, monte = false, sel = 0, selBut = 0, images = 0, reposT = 0, vif = 0;
  let chez = false, hA = 0, phase = 0, souffle = 0, pause = false, pair = false, veille = 0, quitte = 0; // l'accueil
  const actif = () => va || range || anims.length || Math.abs(sel - selBut) > 0.002 || Math.abs(vif) > 1e-4;
  function aller(vers, ms, fin) { if (va && va.fin) { const f = va.fin; va.fin = null; f(); } vif = 0; if (calme || !ms) { Object.assign(c, vers); va = null; demande(); if (fin) fin(); return; }
    const de = { ...c }; vers = { ...vers, a: c.a + tour1(vers.a - c.a) }; va = { de, vers, t: 0, ms, fin }; demande(); }
  const passer = () => { if (va && va.t > 0.06 && !trou) va.t = 1; };
  function avancer(dt) {
    if (va) { va.t = Math.min(1, va.t + dt * 1000 / va.ms); const e = doux(va.t), { de, vers } = va; for (const k of CLE) c[k] = mix(de[k], vers[k], e);
      const ea = doux(Math.min(1, va.t * 1.18)); c.a = mix(de.a, vers.a, ea); const chute = de.y - vers.y; if (Math.abs(chute) > 8) { const g = chute > 0 ? e : 1 - e, haut = Math.max(de.y, vers.y), bas = Math.min(de.y, vers.y), saut = mix(1.5, 3.4, de.n); c.y = haut + (bas - haut) * g * g + saut * Math.sin(Math.PI * g); } // on passe au-dessus du cœur, jamais à travers
      if (va.t >= 1) { Object.assign(c, vers); const f = va.fin; va = null; if (f) f(); } }
    if (Math.abs(vif) > 1e-4) { az += vif * dt; c.a = az; vif *= Math.exp(-dt * 3.4); if (Math.abs(vif) < 0.01) vif = 0; }
    if (Math.abs(sel - selBut) > 0.002) { sel += (selBut - sel) * (calme ? 1 : Math.min(1, dt * 9)); if (Math.abs(sel - selBut) <= 0.002) sel = selBut; U.uSel.value = sel; }
    for (const f of anims.slice()) if (f(dt) === false) { const i = anims.indexOf(f); if (i >= 0) anims.splice(i, 1); } // une animation peut en lancer une autre en finissant
  }
  const animer = (ms, f, fin) => { if (calme) { f(1); if (fin) fin(); demande(); return; } let t = 0; anims.push((dt) => { t = Math.min(1, t + dt * 1000 / ms); f(t); if (t >= 1) { if (fin) fin(); return false; } }); demande(); };
  const demande = () => { if (!raf && monte && !pause) raf = requestAnimationFrame(tour); };
  function tour(t) {
    raf = 0; if (!monte) return; const ms = der ? t - der : 16.7, vit = respirer(ms); if (der) adapter(ms); der = t; if (vit && !actif() && (pair = !pair)) { demande(); return; } avancer(Math.min(0.05, ms / 1000)); if (!monte) return; placer(); range = niv === 0 && !chez && ranger(calme ? 1 : Math.min(0.05, ms / 1000)); const bouge = actif() || vit || glisse && glisse.bouge; R.dessine(S.scene, cam, !bouge && reposT < 0); images++; if (bouge) ips(); if (pret1) { const f = pret1; pret1 = null; f(); } suivreEti(); if (trou) decouper();
    if (bouge) { reposT = 4; demande(); } else if (reposT >= 0) { reposT--; if (reposT < 0 || reposT === 3) demande(); else demande(); } else der = 0; // l'image nette arrive quand tout est posé
  }

  // à l'accueil, la salle respire : un balancement à peine visible et une impulsion le long du fil, 30 images par seconde au plus. Elle se pose au bout d'un moment.
  const RESPIRE = 50000; let pret1 = null;
  function respirer(ms) { if (!chez || calme || souffle <= 0) return false; const dt = Math.min(100, ms); souffle -= dt; phase += dt / 1000 * 0.62; U.uT.value = (phase / 2.6 % 1) * 1.5 - 0.1; return true; }
  const reprendre = () => { souffle = RESPIRE; reposT = 4; der = 0; demande(); };

  // ?ips=1 : images par seconde pendant les mouvements, pour les essais
  const compteur = /[?&]ips=1/.test(location.search) ? el('rz-ips') : null; if (compteur) hote.append(compteur); let ipsT = 0; function ips() { const n = performance.now(); if (!compteur || n - ipsT < 400 || Q.mes.length < 10) return; ipsT = n; const m = Q.mes.slice(-40), s = m.reduce((a, b) => a + b, 0) / m.length; compteur.textContent = Math.round(1000 / s) + ' images/s, niveau ' + (Q.i + 1) + ' sur ' + NIV.length + ', ' + Math.round(W * Hh * R.echelle() / 1e4) / 100 + ' Mpx'; }

  /* ---------- qualité : elle baisse toute seule quand l'appareil peine, et remonte si c'était passager ---------- */
  const NIV = doigt ? [[1, 4, 0.34, 9], [0.8, 4, 0.34, 8], [0.66, 2, 0.34, 7], [0.5, 0, 0.34, 6]] : [[1, 4, 0.4, 10], [0.8, 4, 0.4, 9], [0.64, 2, 0.4, 8], [0.5, 0, 0.4, 7]], Q = { i: borne(api.niveau(), 0, NIV.length - 1), t: [], lent: 0, bon: 0, saut: 12, monte: false, rate: false, mes: [], fond: 0 }, seuil = doigt ? 26 : 18.6;
  function niveau(i) { Q.i = i; api.niveau(i); Q.saut = 10; Q.t = []; taille(true); }
  function adapter(ms) { Q.mes.push(ms); if (Q.mes.length > 240) Q.mes.shift(); if (chez && !va) { surveiller(ms); return; } if (!va && !glisse && !vif) { Q.saut = Math.max(Q.saut, 2); return; } if (Q.saut-- > 0 || ms > 500) return; Q.t.push(ms); if (Q.t.length < 14) return; const m = Q.t.sort((x, y) => x - y)[8]; Q.t = [];
    if (m < seuil) { Q.lent = 0; if (Q.i && !Q.rate && m < (doigt ? 18 : 17.4) && ++Q.bon >= 6) { Q.bon = 0; Q.monte = true; niveau(Q.i - 1); } return; }
    Q.bon = 0; if (++Q.lent < 2) return; Q.lent = 0; if (Q.monte) Q.rate = true; if (Q.i < NIV.length - 1) niveau(Q.i + 1); else if (m > 110 && ++Q.fond === 3) api.lent(); }
  // l'accueil ne doit jamais ralentir l'appareil : on baisse la finesse, puis l'image fixe reprend la place
  const lents = []; let pire = 0; function surveiller(ms) { if (ms > 500 || Q.saut-- > 0) return; lents.push(ms); if (lents.length < 36) return; const m = lents.sort((x, y) => x - y)[18]; lents.length = 0; if (m < 30) { pire = 0; return; } if (Q.i < NIV.length - 1) niveau(Q.i + 1); else if (m > 48 && ++pire === 2) api.faible(); }
  function taille(force) {
    const w = hote.clientWidth, h = hote.clientHeight; if (!w || !h || !force && w === W && h === Hh) return; W = w; Hh = h; asp = W / Hh; port = borne((1.35 - asp) / (1.35 - 0.5), 0, 1);
    const d0 = Math.min(devicePixelRatio || 1, 3), cap = (mp) => Math.min(d0, Math.sqrt(mp * 1e6 / (W * Hh))), net = cap(doigt ? 1.7 : 2.9), vite = Math.min(net, cap(doigt ? 1.0 : 2.1)), n = NIV[Q.i];
    R.taille(W, Hh, net, [{ e: vite * n[0], ech: n[1], fb: n[2], pas: n[3] }, { e: net, ech: 4, fb: 0.5, pas: 14 }]); demande();
  }
  // la barre du bas ne doit rien cacher : l'image est centrée dans ce qui reste
  const decal = (n) => { const b = barre.offsetHeight + 28; return Math.round(n === 0 ? mix(-Hh * 0.035, b * 0.25, port) : b * 0.5); };
  function decaler() { if (chez) return; const d = decal(niv); if (va) va.vers.d = d; else if (Math.abs(c.d - d) > 0.5) aller({ ...c, d }, 200); }

  /* ---------- le trou : l'écran du serveur s'ouvre et laisse voir la vraie page ---------- */
  let trou = null; // {i, j, k} : k = 0 fermé, 1 plein écran
  function decouper() { const m = cadreServeur(trou.i, trou.j), e = trou.k, x0 = mix(m[0], 0, e), y0 = mix(m[1], 0, e), x1 = mix(m[2], W, e), y1 = mix(m[3], Hh, e), r = borne(mix(Math.min(12, (y1 - y0) / 3), 0, e * e), 0, 12), a = (x) => x.toFixed(1);
    if (e <= 0.001) { hote.style.clipPath = ''; cadre.hidden = true; return; } const p = `M${a(x0 + r)} ${a(y0)}H${a(x1 - r)}Q${a(x1)} ${a(y0)} ${a(x1)} ${a(y0 + r)}V${a(y1 - r)}Q${a(x1)} ${a(y1)} ${a(x1 - r)} ${a(y1)}H${a(x0 + r)}Q${a(x0)} ${a(y1)} ${a(x0)} ${a(y1 - r)}V${a(y0 + r)}Q${a(x0)} ${a(y0)} ${a(x0 + r)} ${a(y0)}Z`;
    hote.style.clipPath = `path(evenodd, "M-9 -9H${Math.ceil(W) + 9}V${Math.ceil(Hh) + 9}H-9Z${p}")`; cadre.hidden = false; cadre.style.transform = `translate(${a(x0 - 3)}px,${a(y0 - 3)}px)`; cadre.style.width = a(x1 - x0 + 6) + 'px'; cadre.style.height = a(y1 - y0 + 6) + 'px'; cadre.style.opacity = String(1 - e * e); }

  /* ---------- où est la souris ? On suit le regard jusqu'à la première marche ou la première baie ---------- */
  const ray = new T.Raycaster(), n2 = new T.Vector2();
  function viser(x, y) { n2.set((x / W) * 2 - 1, 1 - (y / Hh) * 2); ray.setFromCamera(n2, cam); const o = ray.ray.origin, d = ray.ray.direction; let t = 0;
    if (niv === 2 && bi >= 0) { const r = surBaie(bi, o, d); return r; }
    for (let i = 0; i < 900; i++) { t += Math.max(0.07, Math.min(0.5, t * 0.006)); const px = o.x + d.x * t, py = o.y + d.y * t, pz = o.z + d.z * t, r = Math.hypot(px, pz); if (r > F[GR] + 1 && d.y <= 0 && py < GR * MARCHE) break; if (t > 90) break;
      const k = Math.floor((r - F[0] + PAS - D - 0.05) / PAS), sol = borne(k, 0, GR + 3) * MARCHE, kk = Math.round((r - F[0] - D / 2) / PAS), dedans = kk >= 0 && kk < GR && Math.abs(r - F[kk] - D / 2) < D / 2 + 0.04 && py < kk * MARCHE + H + (niv === 0 ? 0.9 : 0.02);
      if (!dedans && py > sol) continue; if (r < 5) return null; const a = Math.atan2(px, -pz), z = Z.findIndex((q) => { const m = (q.part[0] + q.part[1]) / 2; return Math.abs(tour1(a - m)) <= (q.part[1] - q.part[0]) / 2; }); if (z < 0) return null;
      if (r < F[0] - 2.4) return { z, b: -1 }; let m = -1, e = 1e9; const kr = dedans ? kk : Math.max(0, Math.min(GR - 1, k)); Z[z].baies.forEach((q) => { const w = Math.abs(tour1(B[q].a - a)) * r; if (B[q].k === kr && w < e) { e = w; m = q; } }); return { z, b: e < ECART * 0.52 ? m : -1 }; } return null; }
  // un intrus de la zone où l'on est, assez près pour être reconnu
  function surIntrus(x, y) { if (niv < 1) return null; let m = null; intrus.forEach((s, q) => { if (s.z !== zi) return; const d = s.c.distanceTo(cam.position), p = ecran(v1.copy(s.c)); if (p[2] > 1 || d > 11) return; const r = Math.max(doigt ? 24 : 16, s.r * Hh / 2 / tg(c.f) / d); if (Math.hypot(p[0] - x, p[1] - y) < r && (!m || d < m.d)) m = { z: s.z, b: s.b, q, d }; }); return m; }
  function surBaie(i, o, d) { const b = B[i], n = pol(b.a, 1, 0, v1).clone(), k = (b.r - 0.02 - (o.x * n.x + o.z * n.z)) / (d.x * n.x + d.z * n.z); if (!(k > 0)) return null; v2.copy(o).addScaledVector(d, k); const lx = v2.x * Math.cos(b.a) + v2.z * Math.sin(b.a), y = v2.y - b.y; if (Math.abs(lx) > 0.62 || y < 0 || y > H) return null; const j = Math.round((b.rang.y(0) - y) / b.rang.h); return { z: b.z, b: i, j: j >= 0 && j < b.ex.length ? j : -1, cours: y > 1.81 && !!api.cleCours(b) }; }

  /* ---------- étiquette et barre ---------- */
  let survol = null, choisi = null; const cle = (s) => (s ? s.z + '/' + s.b + '/' + (s.j ?? '') + '/' + (s.q ?? '') + (s.cours ? 'c' : '') : '');
  const compte = (ids) => { const n = [0, 0, 0]; ids.forEach((id) => n[api.etat(id)]++); return n; }, exsZone = (z) => Z[z].baies.flatMap((i) => B[i].ex);
  const txt = (t, x) => { const e = document.createElement(t); e.textContent = x; return e; };
  function bilan(ids) { const [vide, ko, ok] = compte(ids), s = document.createElement('small'), j = ids.filter((id) => duJour.has(id) && api.etat(id) !== 2).length, l = (k, t) => { const e = el('rz-k', 'span'); e.append(el('vy ' + k, 'i'), t); s.append(e); }; if (ok) l('ok', ok + ' réussi' + (ok > 1 ? 's' : '')); if (ko) l('ko', ko + ' à revoir'); if (!ok && !ko) l('non', ids.length + ' exercice' + (ids.length > 1 ? 's' : '') + ' à allumer'); else if (vide) l('non', vide + ' à faire'); if (j) l('jour', j + ' aujourd’hui'); return s; }
  const coursLu = (b) => { const s = document.createElement('small'), x = el('rz-k', 'span'), lu = api.lu(b); x.append(el('vy bd' + (lu ? ' lu' : ''), 'i'), lu ? 'Cours lu' : 'Cours pas encore lu'); s.append(x); return s; };
  const ETAT = ['Jamais fait', 'À revoir', 'Réussi'], CL = ['non', 'ko', 'ok'];
  function etatEx(id) { const s = document.createElement('small'), e = api.etat(id), x = el('rz-k', 'span'); x.append(el('vy ' + CL[e], 'i'), ETAT[e]); s.append(x); if (duJour.has(id)) { const y = el('rz-k', 'span'); y.append(el('vy jour', 'i'), 'Fil du jour'); s.append(y); } return s; }
  const dit = (s) => (s.q >= 0 ? [api.intrus(intrus[s.q].id)[0], txt('small', api.intrus(intrus[s.q].id)[1])] : s.cours ? ['Lire le cours', coursLu(B[s.b])] : s.j >= 0 ? [api.titre(B[s.b].ex[s.j]), etatEx(B[s.b].ex[s.j])] : niv > 0 && s.b >= 0 ? [B[s.b].nom, bilan(B[s.b].ex)] : [Z[s.z].nom, bilan(exsZone(s.z))]);
  const valable = (s) => s && (s.q >= 0 || niv === 0 ? s.z >= 0 : niv === 1 ? s.b >= 0 : s.j >= 0 || s.cours) ? s : null;
  function survoler(s, montre = true) { s = valable(s); if (niv === 0 && s) s = { z: s.z, b: -1 }; if (niv === 1 && s && !(s.q >= 0)) s = { z: s.z, b: s.b }; if (cle(s) === cle(survol)) return; survol = s; toile.style.cursor = s ? 'pointer' : 'grab';
    if (niv === 0) { if (s) S.choisir(s.z, sel); selBut = s ? 1 : 0; } const q = s && s.q >= 0; U.uFoyer.value = niv === 1 && s && !q ? s.b + 1 : 0; U.uVise.value = niv === 2 && s && !q && s.j >= 0 ? s.b * 32 + s.j + 1 : -1;
    if (s && montre) { eti.replaceChildren(txt('b', dit(s)[0]), dit(s)[1]); eti.hidden = false; } else eti.hidden = true; demande(); }
  function suivreEti() { if (eti.hidden || !survol) return; const s = survol, w = eti.offsetWidth, h = eti.offsetHeight; let x, y;
    if (s.q >= 0) { const q = intrus[s.q], d = q.c.distanceTo(cam.position), p = ecran(v1.copy(q.c)), r = q.r * Hh / 2 / tg(c.f) / d; x = p[0] - w / 2; y = p[1] - r - h - 6; if (y < 10) y = p[1] + r + 6; }
    else if (s.j >= 0 || s.cours) { const m = cadreServeur(s.b, s.j); x = m[2] + 18; y = (m[1] + m[3]) / 2 - h / 2; if (x + w > W - 12) { x = Math.min(W - w - 12, m[2] - w); y = m[1] - h - 8; } }
    else if (niv > 0) { const b = B[s.b], p = ecran(pol(b.a, b.r, b.y + H + 0.08)); x = p[0] - w / 2; y = p[1] - h; if (y < 10) y = Math.min(ecran(pol(b.a, b.r, b.y + 1.6))[1], Hh - h - 100); }
    else { const z = Z[s.z], p = ecran(pol((z.a0 + z.a1) / 2, F[z.kmax] + 0.1, z.kmax * MARCHE + H + 0.1)), q = ecran(pol((z.a0 + z.a1) / 2, F[z.kmax] + 0.1, z.kmax * MARCHE + H + 2.2)); x = p[0] - w / 2; y = Math.min(q[1], p[1] - U.uMini.value * 2.5) - h - 8; if (y < 10) y = p[1] + 14; }
    eti.style.transform = `translate3d(${Math.round(borne(x, 12, W - w - 12))}px,${Math.round(borne(y, 10, Hh - h - barre.offsetHeight - 30))}px,0)`; }
  const bouton = (t, f, cl = '', nom) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn ' + cl; if (nom) { b.innerHTML = api.ico(t); b.setAttribute('aria-label', nom); b.title = nom; } else b.textContent = t; b.onclick = f; return b; };
  function dessinerBarre() {
    const t = el('rz-t'), g = el('rz-g'), s = choisi; t.setAttribute('aria-live', 'polite');
    const retour = bouton('back', api.retour, 'rond', niv === 0 ? 'Quitter le réseau' : niv === 1 ? 'Revenir à la vue d’ensemble' : 'Revenir à l’allée');
    if (s && niv === 0) { t.append(txt('b', Z[s.z].nom), bilan(exsZone(s.z))); g.append(bouton('Entrer', () => entrer(s), 'pri')); }
    else if (s && niv === 2) { const id = B[bi].ex[s.j]; t.append(txt('b', api.titre(id)), etatEx(id)); g.append(bouton(api.etat(id) ? 'Refaire' : 'Commencer', () => entrer(s), 'pri')); }
    else if (niv === 0) { t.append(txt('b', accueil()), bilan(B.flatMap((b) => b.ex))); if (premier) g.append(bouton(vierge() ? 'Allumer le premier' : 'Suivre le fil', suivre, 'pri')); g.append(bouton('Liste', api.liste)); }
    else if (niv === 2) { const M = Z[zi].baies, k = M.indexOf(bi), b = B[bi], a = el('rz-a'); t.append(txt('b', b.court), bilan(b.ex)); g.append(bouton('prec', () => voisin(-1), 'rond', 'Baie précédente'), txt('span', k + 1 + ' sur ' + M.length), bouton('suiv', () => voisin(1), 'rond', 'Baie suivante')); g.children[1].className = 'rz-n'; g.children[0].disabled = k <= 0; g.children[2].disabled = k >= M.length - 1;
      for (const x of api.actions(b)) a.append(bouton(x.t, () => faire(x.k), x.pri ? 'pri' : '')); barre.replaceChildren(retour, t, g, a); barre.className = 'rz-bar devant'; return; }
    else { const M = Z[zi].baies, k = M.indexOf(bi), b = B[bi]; t.append(txt('b', b.nom), bilan(b.ex)); g.append(bouton('prec', () => voisin(-1), 'rond', 'Baie précédente'), txt('span', k + 1 + ' sur ' + M.length), bouton('suiv', () => voisin(1), 'rond', 'Baie suivante')); g.children[1].className = 'rz-n'; g.children[0].disabled = k <= 0; g.children[2].disabled = k >= M.length - 1; g.append(bouton('Ouvrir', () => entrer({ z: zi, b: bi }), 'pri')); }
    barre.className = 'rz-bar'; barre.replaceChildren(retour, t, g); barre.classList.toggle('large', !!s || niv > 0); barre.classList.toggle('seule', !s && niv === 0);
  }
  // une action choisie devant la baie : le bandeau s'ouvre sur le cours, le voyant sur l'exercice
  function faire(k) { if (trou) return; const b = B[bi]; if (k === 'labo') { api.labos(b); return; } if (k === 'ex') { ouvrir(bi, Math.max(0, b.ex.findIndex((id) => api.etat(id) !== 2))); return; } ouvrir(bi, -1, 620, b.ex, api.page(b, k)); }
  const vierge = () => !B.some((b) => b.ex.some((id) => api.etat(id))), accueil = () => (vierge() ? 'Tout est prêt, il n’y a plus qu’à allumer' : api.jours().phrase);

  /* ---------- clavier et lecteur d'écran : un vrai bouton par chose qu'on peut ouvrir ---------- */
  function dessinerClavier(foyer) { const L0 = niv === 0 ? Z.map((z, i) => ({ z: i, b: -1, n: z.nom, ids: exsZone(i) })) : niv === 1 ? Z[zi].baies.map((i) => ({ z: zi, b: i, n: B[i].nom, ids: B[i].ex })) : B[bi].ex.map((id, j) => ({ z: zi, b: bi, j, n: api.titre(id), id }));
    clav.setAttribute('aria-label', niv === 0 ? 'Zones du réseau' : niv === 1 ? 'Chapitres, ' + Z[zi].nom : 'Exercices, ' + B[bi].nom);
    const au = L0.map((s) => { const b = document.createElement('button'), n = s.ids && compte(s.ids); b.type = 'button'; b.tabIndex = 0; b.textContent = s.n + (s.id ? ', ' + ETAT[api.etat(s.id)].toLowerCase() + (duJour.has(s.id) ? ', fil du jour' : '') : ', ' + n[2] + ' réussis, ' + n[1] + ' à revoir, sur ' + s.ids.length);
      b.onfocus = () => { if (!b.matches(':focus-visible')) return; if (niv === 0) regarder(s.z); else if (niv === 1 && s.b !== bi) { bi = s.b; aller(vue1(bi), 420); dessinerBarre(); } survoler(s); }; b.onblur = () => survoler(null); b.onclick = () => entrer(s); return b; });
    if (niv === 1) intrus.forEach((s, q) => { if (s.z !== zi) return; const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Un intrus : ' + api.intrus(s.id)[0]; b.onfocus = () => { if (!b.matches(':focus-visible')) return; if (s.b !== bi) { bi = s.b; aller(vue1(bi), 420); dessinerBarre(); } survoler({ z: zi, b: s.b, q }); }; b.onblur = () => survoler(null); b.onclick = () => entrer({ z: zi, b: s.b, q }); au.push(b); });
    clav.replaceChildren(...au); if (foyer && clavier) { const k = L0.findIndex((s) => (niv === 0 ? s.z === foyer.z : niv === 1 ? s.b === foyer.b : s.j === foyer.j)); (niv === 2 && !(foyer.j >= 0) && barre.querySelector('.rz-a button') || au[Math.max(0, k)] || barre.querySelector('button')).focus({ focusVisible: true }); } }
  const regarder = (i) => { az = c.a + tour1(milieu(i) - c.a); aller(vue0(), 520); };
  const milieu = (i) => (Z[i].part[0] + Z[i].part[1]) / 2;
  let clavier = false;
  function touche(e) { if (!monte || chez || trou || document.documentElement.classList.contains('feuille-on')) return; clavier = true; passer(); if (e.ctrlKey || e.metaKey || e.altKey) return; if (e.key === 'Escape') { e.preventDefault(); if (choisi) { choisir(null); return; } api.retour(); return; }
    const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); const L0 = [...clav.children], i = L0.indexOf(document.activeElement); if (i < 0) { const k = niv === 1 ? Z[zi].baies.indexOf(bi) : 0; (L0[k] || L0[0]).focus({ focusVisible: true }); } else L0[(i + d + L0.length) % L0.length].focus({ focusVisible: true }); }

  /* ---------- passer d'un niveau à l'autre ---------- */
  let duJour = new Set(), premier = null, tendu = '';
  function choisir(s) { choisi = s; survoler(s, false); dessinerBarre(); decaler(); }
  const lien = (z, b) => 'reseau' + (z >= 0 ? '/' + Z[z].id + (b >= 0 ? '/' + (Z[z].baies.indexOf(b) + 1) : '') : '');
  function entrer(s) { if (trou) return; if (s.q >= 0) { const id = intrus[s.q].id; survoler(null); setTimeout(() => api.secret(id), 90); return; } /* après le clic que le téléphone envoie à la fin d'un toucher, sinon il refermerait la feuille */ if (s.cours) return faire('cours'); if (s.j >= 0) return ouvrir(s.b, s.j); if (niv === 0) { const k = Z[s.z].baies; bi = k.find((i) => B[i].ex.some((id) => duJour.has(id) && api.etat(id) !== 2)) ?? k[0]; api.aller(lien(s.z, -1)); } else { bi = s.b; api.aller(lien(s.z, s.b)); } }
  function voisin(d) { const M = Z[zi].baies, k = M.indexOf(bi) + d; if (k < 0 || k >= M.length) return; bi = M[k]; choisi = null; if (niv === 2) { api.aller(lien(zi, bi), d); return; } aller(vue1(bi), 460); survoler(null); dessinerBarre(); }
  function suivre() { const p = premier && ou.get(premier); if (!p) return; bi = p[0]; attente = api.cleCours(B[bi]) && !api.lu(B[bi]) ? null : { j: p[1] }; api.aller(lien(B[bi].z, bi)); }
  let attente = null;
  // l'adresse a changé : la salle suit. id = l'exercice d'où l'on revient
  function aller_(n, z, b, { net, ex, ms } = {}) {
    const de = niv, zAv = zi; survol = choisi = null; eti.hidden = true; U.uFoyer.value = 0; U.uVise.value = -1; niv = n; if (n > 0) { zi = z; if (n === 2) bi = b; else if (bi < 0 || B[bi].z !== z) bi = Z[z].baies.find((i) => B[i].ex.some((id) => duJour.has(id) && api.etat(id) !== 2)) ?? Z[z].baies[0]; S.detail(zi); if (n === 2) S.poserNoms(bi); az = c.a + tour1(milieu(zi) - c.a); }
    hote.dataset.niv = n; dessinerBarre(); const vers = n === 0 ? vue0() : n === 1 ? vue1(bi) : vue2(bi); if (n > 0) { S.choisir(zi, sel); selBut = n === 1 ? 0.55 : 0.75; } else selBut = 0; if (net) { sel = selBut; U.uSel.value = sel; }
    S.titreM.uniforms.uVoir.value = n > 0 && de > 0 && zAv === zi ? 1 : n > 0 ? 0 : S.titreM.uniforms.uVoir.value; const t0 = S.titreM.uniforms.uVoir, n0 = S.nomM.uniforms.uVoir, a0 = t0.value, b0 = n === 2 && de !== 2 ? 0 : n0.value, duree = net ? 0 : ms || (n === de ? 480 : Math.abs(de - n) === 1 && n + de === 1 ? 940 : n + de === 2 ? 940 : 620);
    n0.value = b0; if (duree) animer(duree, (t) => { const e = borne(t * 2 - 1, 0, 1); t0.value = mix(a0, n > 0 ? 1 : 0, n > 0 ? e : t); n0.value = mix(b0, n === 2 ? 1 : 0, n === 2 ? e : t); }); else { t0.value = n > 0 ? 1 : 0; n0.value = n === 2 ? 1 : 0; }
    dessinerClavier(ex ? { z, b, j: ex[1] } : { z: zi, b: bi }); if (ex) { Object.assign(c, vue3(...ex)); return revenir(ex, vers); }
    aller(vers, duree, () => { if (attente && niv === 2) { const s = { z: zi, b: bi, j: attente.j }; if (doigt) choisir(s); else survoler(s); } attente = null; }); }

  /* ---------- dernier clic : on entre dans l'écran du serveur, et la vraie page apparaît ---------- */
  function ouvrir(i, j, ms = 620, ids = B[i].ex, page) { const id = j < 0 ? '' : B[i].ex[j], t0 = 1 - 310 / ms; eti.hidden = true; if (calme) { api.ouvrir(id, ids, page); return; } trou = { i, j, k: 0 }; hote.classList.add('plonge'); aller(vue3(i, j), ms); let fait = false;
    animer(ms, (t) => { if (t > 1 - 360 / ms && !fait) { fait = true; api.ouvrir(id, ids, page); } trou.k = doux(borne((t - t0) / (1 - t0), 0, 1)); }, () => { trou.k = 1; decouper(); setTimeout(() => { if (trou && trou.k === 1) { cacher(); } }, 0); }); }
  function revenir(ex, vers) { trou = { i: ex[0], j: ex[1], k: 1 }; hote.classList.add('plonge'); const av = vus; placer(); decouper(); aller(vers, 700); animer(560, (t) => { trou.k = 1 - doux(t); }, () => { trou = null; hote.style.clipPath = ''; cadre.hidden = true; hote.classList.remove('plonge'); api.revenu(); allumer(av); if (!doigt && ex[1] >= 0) survoler({ z: zi, b: ex[0], j: ex[1] }); }); }

  /* ---------- la vraie progression ---------- */
  let vus = new Map(), lus = [];
  function lire() { vus = new Map(); B.forEach((b) => b.ex.forEach((id) => vus.set(id, api.etat(id)))); lus = B.map((b) => api.lu(b)); const J = api.jour(); duJour = new Set(J.ids); premier = J.premier; S.etats(api.etat, duJour, api.lu); veille = U.uVeille.value; const s = J.ids.join() + '|' + premier; if (s === tendu) return; tendu = s;
    const par = new Map(); J.ids.concat(premier && !J.ids.length ? [premier] : []).forEach((id) => { const p = ou.get(id); if (!p) return; if (!par.has(p[0])) par.set(p[0], []); par.get(p[0]).push(p[1]); }); S.tendre([...par].slice(0, LIMITE).map(([baie, ex]) => ({ baie, ex, e: 0.018 }))); const jr = api.jours(); S.affiche(jr.n, jr.mot); }
  /* ---------- l'accueil : la salle est le haut de la page ---------- */
  function poser() { chez = true; hote.classList.remove('sous'); hote.classList.add('chez'); hote.style.height = hA + 'px'; taille(true); Object.assign(c, vueChez()); phase = 0; U.uT.value = -9; souffle = RESPIRE; }
  // h : hauteur de la salle dans la page ; fin : appelée quand la première image est dessinée
  function accueillir(h, fin) { clearTimeout(oubli); clearTimeout(quitte); const vient = monte && !chez && !hote.hidden && !trou, av = vus; hA = h; pause = false; hote.hidden = false; monte = true; niv = 0; survol = choisi = null; eti.hidden = true; U.uFoyer.value = 0; U.uVise.value = -1; selBut = 0; clav.replaceChildren();
    if (vient && !calme) { chez = true; phase = 0; hote.classList.add('sous'); S.titreM.uniforms.uVoir.value = S.nomM.uniforms.uVoir.value = 0; aller(vueChez(h), 860, () => { if (chez) { poser(); demande(); } }); if (fin) fin(); return; }
    sel = 0; U.uSel.value = 0; S.detail(-1); S.titreM.uniforms.uVoir.value = S.nomM.uniforms.uVoir.value = 0; va = null; poser(); allumer(av); pret1 = fin; der = 0; reposT = 4; placer(); R.dessine(S.scene, cam, true); demande(); }
  // on quitte l'accueil sans saut : la toile prend tout l'écran, la même image reste au même endroit
  function deployer() { const m = c.m, h = hA, pose = !hote.classList.contains('sous'); chez = false; souffle = 0; U.uT.value = -9; pause = false; hote.classList.remove('chez'); hote.classList.add('sous'); hote.style.height = ''; if (pose) { taille(true); Object.assign(c, vueChez(h), { m }); } va = null; clearTimeout(quitte); quitte = setTimeout(() => hote.classList.remove('sous'), calme ? 0 : 240); }
  function plonger(id, ids, page) { const p = ou.get(id); if (!p || trou || !chez || calme) return false; deployer(); niv = 2; [bi] = p; zi = B[bi].z; S.detail(zi); S.poserNoms(bi); S.titreM.uniforms.uVoir.value = S.nomM.uniforms.uVoir.value = 1; ouvrir(p[0], p[1], 1300, ids, page); return true; }
  // ce qui a changé pendant l'exercice s'allume sous les yeux de l'élève
  function allumer(avant) { const neufs = [], avl = lus; B.forEach((b, i) => b.ex.forEach((id, j) => { const e = api.etat(id); if (avant.get(id) !== e) neufs.push([i, j, e, avant.get(id) || 0]); })); lire(); lus.forEach((v, i) => { if (v && !avl[i]) { S.bandeau(i, 0); animer(1200, (t) => S.bandeau(i, sortie(t) * (1 + 1.1 * Math.sin(Math.PI * Math.min(1, t * 1.1))))); } }); if (!neufs.length) { dessinerBarre(); return; }
    neufs.forEach(([i, j, e, a]) => { const large = S.LARGE[e], de = a ? S.LARGE[a] : 0; animer(900, (t) => { const k = sortie(t); S.voyant(i, j, e, 1 + 3.2 * Math.sin(Math.PI * Math.min(1, t * 1.05)) * (1 - t * 0.4), mix(de, large, k)); }, () => S.voyant(i, j, e, 1, large)); }); dessinerBarre(); api.allume(neufs.map(([i, j, e]) => [B[i].ex[j], e])); }

  /* ---------- gestes ---------- */
  let glisse = null; const doigts = new Map();
  const ici = (e) => { const b = toile.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; }, ecartD = () => { const [a, b] = [...doigts.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
  toile.addEventListener('pointerdown', (e) => { if (trou || chez) return; clavier = false; passer(); toile.setPointerCapture(e.pointerId); const p = ici(e); doigts.set(e.pointerId, p); if (doigts.size > 1) { glisse = { pince: ecartD(), z0: zoom, bouge: true }; return; } glisse = { x: p[0], y: p[1], x0: p[0], y0: p[1], t: e.timeStamp, v: 0, bouge: false, type: e.pointerType, k: 0 }; });
  toile.addEventListener('pointermove', (e) => { const p = ici(e); if (!doigts.has(e.pointerId)) { if (e.pointerType === 'mouse' && !trou && !va) { clavier = false; survoler(surIntrus(...p) || viser(...p)); } return; } doigts.set(e.pointerId, p); if (!glisse) return;
    if (glisse.pince) { if (niv === 0 && doigts.size > 1) { zoom = borne(glisse.z0 * glisse.pince / Math.max(20, ecartD()), 0.62, 1.12); Object.assign(c, { s: vue0().s, y: vue0().y }); demande(); } return; }
    if (!glisse.bouge) { if (Math.hypot(p[0] - glisse.x0, p[1] - glisse.y0) < 7) return; glisse.bouge = true; survoler(null); if (va) va = null; toile.style.cursor = 'grabbing'; }
    const dx = p[0] - glisse.x, dt = Math.max(1, e.timeStamp - glisse.t); glisse.v = mix(glisse.v, dx / dt, 0.4); glisse.x = p[0]; glisse.y = p[1]; glisse.t = e.timeStamp;
    if (niv === 0) { az -= dx / W * mix(2.6, 1.9, port); if (va) va.vers.a = az; else c.a = az; } else { const v = niv === 1 ? vue1(bi) : vue2(bi), m = 2 * (B[bi].r - v.s) * tg(v.f) * asp / W / B[bi].r; c.a -= dx * m * 0.9; } demande(); });
  const leve = (e) => { if (!doigts.delete(e.pointerId)) return; const g = glisse, p = ici(e); if (doigts.size) return; glisse = null; if (!g || g.pince) { demande(); return; } toile.style.cursor = 'grab'; const annule = e.type === 'pointercancel';
    if (g.bouge) { if (niv === 0) { vif = e.timeStamp - g.t < 60 ? borne(-g.v * 1000 / W * mix(2.6, 1.9, port), -4, 4) : 0; if (calme) vif = 0; demande(); return; } const dx = g.x - g.x0, loin = Math.abs(dx) > W * 0.14 || Math.abs(g.v) > 0.45, M = Z[zi].baies, k = M.indexOf(bi) + (dx < 0 ? 1 : -1); if (loin && k >= 0 && k < M.length) voisin(dx < 0 ? 1 : -1); else aller(niv === 1 ? vue1(bi) : vue2(bi), 320); return; }
    if (annule) return; placer(); const s = valable(surIntrus(...p) || viser(...p)); if (!s) { if (choisi) choisir(null); else if (g.type !== 'mouse') survoler(null); return; }
    if (s.q >= 0 || g.type === 'mouse' || niv > 0 || cle(choisi && { ...choisi, b: niv ? choisi.b : -1 }) === cle(niv ? s : { z: s.z, b: -1 })) entrer(s); else choisir(niv === 0 ? { z: s.z, b: -1 } : s); };
  toile.addEventListener('pointerup', leve); toile.addEventListener('pointercancel', leve); toile.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && !glisse) survoler(null); });
  let roue = 0; toile.addEventListener('wheel', (e) => { e.preventDefault(); if (trou) return; const n = e.timeStamp; if (niv === 0) { zoom = borne(zoom * Math.exp(borne(e.deltaY, -60, 60) * 0.0016), 0.62, 1.12); if (va) passer(); Object.assign(c, { s: vue0().s, y: vue0().y }); az -= borne(e.deltaX, -60, 60) * 0.002; c.a = az; reposT = 4; demande(); return; } if (n - roue < 330 || Math.abs(e.deltaY) + Math.abs(e.deltaX) < 8) return; roue = n; voisin(e.deltaY + e.deltaX > 0 ? 1 : -1); }, { passive: false });
  toile.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (!L) return; if (monte) api.panne('L’affichage 3D s’est arrêté sur cet appareil.'); else { jeter(); api.perdu(); } }); // perdue pendant un exercice : on la reconstruira au retour, rien ne change pour l'élève
  const ro = new ResizeObserver(() => { if (!monte || hote.clientWidth === W && hote.clientHeight === Hh) return; taille(); if (chez) Object.assign(c, vueChez(hA)); else if (va && !trou) { const v = niv === 0 ? vue0() : niv === 1 ? vue1(bi) : vue2(bi); v.a = va.vers.a; Object.assign(va.vers, v); } else if (!trou) { va = null; Object.assign(c, niv === 0 ? vue0() : niv === 1 ? vue1(bi) : vue2(bi)); } reposT = 4; demande(); }); ro.observe(hote);
  const revoila = () => { if (!document.hidden) { der = 0; if (chez) souffle = RESPIRE; reposT = 2; demande(); } }; document.addEventListener('visibilitychange', revoila); window.addEventListener('pageshow', revoila); document.addEventListener('keydown', touche);
  function cacher() { monte = chez = pause = false; hote.classList.remove('chez', 'sous'); hote.style.height = ''; cancelAnimationFrame(raf); raf = 0; der = 0; va = null; anims = []; trou = null; vif = 0; glisse = null; doigts.clear(); hote.hidden = true; hote.style.clipPath = ''; cadre.hidden = true; hote.classList.remove('plonge'); eti.hidden = true; }

  const trouver = (z, b) => { const i = Z.findIndex((q) => q.id === z); return i < 0 ? [0, -1, -1] : b >= 1 && b <= Z[i].baies.length ? [2, i, Z[i].baies[b - 1]] : [1, i, -1]; };
  lire(); { const p = premier && ou.get(premier); if (p) { const m = milieu(B[p[0]].z); az = Math.abs(m) < 1.9 ? m + 0.42 : Math.sign(m) * 0.9; } }
  return {
    S, R, P, c, cam, intrus, voirIntrus: (q) => { placer(); return ecran(v1.copy(intrus[q].c)).slice(0, 2); }, images: () => images, mesures: () => Q.mes.slice(), qualite: () => Q.i, etat: () => ({ niv, zi, bi, az, trou, sel, c: { ...c }, va: !!va, anims: anims.length, repos: !raf }), ou, entrer, regarder, ouvrir, survoler, suivre, niveau, lien, trouver,
    point: (z, b, j) => { placer(); if (j >= 0) { const m = cadreServeur(b, j); return [(m[0] + m[2]) / 2, (m[1] + m[3]) / 2]; } return b >= 0 ? ecran(pol(B[b].a, B[b].r, B[b].y + 1.2)).slice(0, 2) : ecran(pol(milieu(z), F[Z[z].kmax], Z[z].kmax * MARCHE + 1.2)).slice(0, 2); },
    // adresse : zone et baie ; ex : l'exercice qu'on vient de quitter
    montrer(zone, baie, ex) { const [n, z, b] = trouver(zone, +baie), froid = hote.hidden || !monte; clearTimeout(oubli); hote.hidden = false; const de = monte; monte = true; const maison = chez; if (chez) deployer(); else taille(true); reposT = 4; const p = ex && ou.get(ex), sur = froid && p && n === 2 && p[0] === b; if (froid && !sur) lire(); aller_(n, z, b, { net: froid, ex: sur ? p : null, ms: maison ? 980 : 0 }); if (froid && !sur && n === 0 && !calme) arriver(); if (!de) { clavier = clavier && !doigt; } demande(); },
    accueillir, plonger, chez: () => chez,
    // à l'accueil : rien ne se dessine pendant qu'on défile, ni quand la salle n'est plus à l'écran
    pause(on) { if (!chez || pause === on) return; pause = on; if (on) { cancelAnimationFrame(raf); raf = 0; } else reprendre(); },
    ajuster(h) { hA = h; if (!chez || hote.classList.contains('sous')) return; hote.style.height = h + 'px'; taille(); Object.assign(c, vueChez()); reposT = 4; demande(); },
    // un glissement commencé sur l'accueil continue dans la salle
    saisir(g) { try { toile.setPointerCapture(g.id); } catch (e) { return; } doigts.set(g.id, [g.x, g.y]); glisse = { x: g.x, y: g.y, x0: g.x, y0: g.y, t: g.t, v: 0, bouge: true, type: g.type }; },
    relire() { lire(); dessinerBarre(); demande(); }, cacher, pret: () => R.prepare(S.scene, cam),
    detruire() { cacher(); ro.disconnect(); document.removeEventListener('visibilitychange', revoila); window.removeEventListener('pageshow', revoila); document.removeEventListener('keydown', touche); S.detruire(); R.jeter(); hote.replaceChildren(); },
  };
  // première image : la caméra descend un peu, la fibre se tend depuis le cœur
  function arriver() { const v = vue0(); Object.assign(c, { ...v, s: v.s * 1.14, y: v.y * 1.16, a: v.a - 0.22 }); aller(v, 980); U.uFil.value = 0; animer(1500, (t) => { U.uFil.value = doux(t); }, () => { U.uFil.value = 1; }); }
}
