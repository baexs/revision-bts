/* Le réseau : l'image fixe. La salle éteinte est une image livrée avec l'appli ; les voyants, la fibre et le nombre de jours
   de l'élève sont posés dessus, à leur place exacte. Pas de 3D ici : elle s'affiche tout de suite, sur n'importe quel appareil.
   Même caméra que l'accueil en 3D (POSES, dans plan.js) : quand la vraie salle arrive, rien ne bouge. */
import { plan, rang, chemin, cadrage, POSES, D, H, MARCHE, GR, LOIN, BAS, HAUT, RC, YC0, YC1 } from './plan.js';
const RAD = Math.PI / 180, VERT = [22, 222, 180], ROUGE = [255, 92, 54], BANDEAU = [70, 190, 168], borne = (x, a, b) => Math.max(a, Math.min(b, x)), rgba = (c, a) => 'rgba(' + c.join() + ',' + a + ')';
const images = {}, charger = (nom) => images[nom] || (images[nom] = new Promise((ok, non) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => { delete images[nom]; non(new Error('image ' + nom)); }; i.src = (self.FIXE_IMG && self.FIXE_IMG[nom]) || './reseau/salle-' + nom + '.webp'; }));
let P = null, NO = null;
const pol = (a, r, y) => [Math.sin(a) * r, y, -Math.cos(a) * r];

// la caméra de l'accueil : un point de la salle → sa place dans l'image, et le nombre de points par mètre à cet endroit
function camera(W, h) {
  const q = cadrage(W, h), p = q.p, C = pol(p.a, p.s, p.y), V = pol(p.a + p.b, p.st, p.yt), n = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); }, moins = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], croix = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const f = n(moins(V, C)), d = n(croix(f, [0, 1, 0])), u = croix(d, f), m = h * q.k / 2 / Math.tan(p.f * RAD / 2), F = P.F;
  const proj = (w) => { const v = moins(w, C), z = dot(v, f); return [q.px * W + dot(v, d) / z * m, h / 2 - dot(v, u) / z * m, z]; };
  const rangs = Array.from({ length: GR + LOIN }, (_, k) => P.baies.concat(P.service).filter((b) => b.k === k).map((b) => b.a)), porte = (k, a, R) => !rangs[k].some((m) => { const e = a - m; return Math.abs(e - 2 * Math.PI * Math.round(e / 2 / Math.PI)) * R < 0.61; });
  // ce point est-il caché par le cœur ou par une rangée ? Une rangée de baies est un mur rond, percé aux escaliers
  function cache(w) { const dx = w[0] - C[0], dz = w[2] - C[2], dy = w[1] - C[1], A = dx * dx + dz * dz, B = C[0] * dx + C[2] * dz, L = Math.sqrt(A + dy * dy), cc = C[0] * C[0] + C[2] * C[2], perce = (R, haut, marge, k) => { const q0 = B * B - A * (cc - R * R); if (q0 <= 0) return false; const s = Math.sqrt(q0); for (const t of [(-B - s) / A, (-B + s) / A]) if (t > 0 && (1 - t) * L > marge && C[1] + dy * t < haut && !(k >= 0 && porte(k, Math.atan2(C[0] + dx * t, -(C[2] + dz * t)), R))) return true; return false; };
    if (perce(RC + 0.08, YC1, 0.1)) return true; for (let k = 0; k < GR + LOIN; k++) { const top = k * MARCHE + H - 0.03; if (perce(F[k], top, 0.4, k) || perce(F[k] + D, top, 0.4, k)) return true; } return false; }
  return { q, C, proj, cache, metre: m, tourne: Math.atan2(C[0], -C[2]) };
}

// tout ce qui s'allume : un quadrilatère par serveur visible, avec sa distance au cœur
function lumieres(K, etat, jour, lu) { const L = [];
  P.baies.forEach((b) => { const r = rang(b.ex.length), c = Math.cos(b.a), s = Math.sin(b.a), vers = (x, z, y) => { const R = b.r + D / 2 - z; return [s * R + c * x, y, -c * R + s * x]; }, M = vers(0, D / 2, b.y + 1.2), cote = ((K.C[0] - M[0]) * -s + (K.C[2] - M[2]) * c) / Math.hypot(K.C[0] - M[0], K.C[2] - M[2]), face = cote > 0;
    if (face && lu(b)) { const zb = D / 2 - 0.02, q = [vers(-0.585, zb, b.y + H - 0.05), vers(0.585, zb, b.y + H - 0.05), vers(0.585, zb, b.y + H - 0.53), vers(-0.585, zb, b.y + H - 0.53)], m = q.reduce((a, p) => a.map((v, i) => v + p[i] / 4), [0, 0, 0]); if (!K.cache(m)) L.push({ q: q.map(K.proj), t: 'bandeau', col: BANDEAU, r: b.r, o: 0.5 + 0.45 * cote }); }
    b.ex.forEach((id, j) => { const e = etat(id), w = e === 2 ? 0.95 : e === 1 ? 0.95 * 0.42 : 0, du = jour.has(id); if (!e && !du) return; const col = e === 2 ? VERT : ROUGE, x0 = -0.475, x1 = x0 + w;
      const pose = (pts, t) => { const m = pts.reduce((a, p) => a.map((v, i) => v + p[i] / 4), [0, 0, 0]); if (K.cache(m)) return; L.push({ q: pts.map(K.proj), t, col, r: b.r, o: t === 'face' ? 0.5 + 0.45 * cote : 0.9 }); };
      // le sol en résine renvoie l'image du voyant, s'il y a bien du sol à cet endroit
      const reflet = (pts) => { const m = pts.map((p) => [p[0], 2 * b.y - p[1], p[2]]), c0 = m.reduce((a, p) => a.map((v, i) => v + p[i] / 4), [0, 0, 0]), t = (b.y - K.C[1]) / (c0[1] - K.C[1]), s = K.C.map((v, i) => v + (c0[i] - v) * t), r0 = Math.hypot(s[0], s[2]); if (r0 < (b.k ? P.F[b.k - 1] + D + 0.05 : 4.4) || K.cache([s[0], s[1] + 0.02, s[2]])) return; L.push({ q: m.map(K.proj), t: 'sol', col, r: b.r, o: 1 }); };
      const z = 0.8 * (0.5 - (j + r.debut + 0.5) / r.M), dz = 0.8 / r.M * 0.34, y = b.y + H + 0.006, toit = (a, d) => [vers(a, z + dz, y), vers(d, z + dz, y), vers(d, z - dz, y), vers(a, z - dz, y)];
      if (e) pose(toit(x0, x1), 'toit');
      const yc = b.y + r.y(j), dy = r.h * 0.93 / 2; if (face) { const zf = D / 2 - 0.05 + 0.0, mur = (a, d) => [vers(a, zf, yc + dy), vers(d, zf, yc + dy), vers(d, zf, yc - dy), vers(a, zf, yc - dy)]; if (e) { pose(mur(x0, x1), 'face'); reflet(mur(x0, x1)); } if (du) pose(mur(-0.505, -0.475), 'fil'); }
      else if (e) { const q = r.h * 0.34, dos = [vers(-x0, -D / 2, yc + q), vers(-x1, -D / 2, yc + q), vers(-x1, -D / 2, yc - q), vers(-x0, -D / 2, yc - q)]; pose(dos, 'dos'); } }); });
  return L; }

const tracer = (g, q) => { g.beginPath(); g.moveTo(q[0][0], q[0][1]); for (let i = 1; i < 4; i++) g.lineTo(q[i][0], q[i][1]); g.closePath(); };
function poserLumiere(g, l, f) { const q = l.q; f *= l.o;
  if (l.t === 'fil') { g.fillStyle = 'rgba(255,232,204,' + f + ')'; tracer(g, q); g.fill(); return; }
  if (l.t === 'bandeau') { const d = g.createLinearGradient(0, (q[0][1] + q[1][1]) / 2, 0, (q[2][1] + q[3][1]) / 2); d.addColorStop(0, rgba(l.col, 0.30 * f)); d.addColorStop(1, rgba(l.col, 0.72 * f)); g.fillStyle = d; tracer(g, q); g.fill(); return; }
  if (l.t === 'face') { const d = g.createLinearGradient(0, (q[0][1] + q[1][1]) / 2, 0, (q[2][1] + q[3][1]) / 2); d.addColorStop(0, rgba(l.col, 0.30 * f)); d.addColorStop(0.55, rgba(l.col, 0.36 * f)); d.addColorStop(1, rgba(l.col, 0.58 * f)); g.fillStyle = d; tracer(g, q); g.fill(); g.strokeStyle = rgba(l.col.map((x) => Math.round(x + (255 - x) * 0.10)), 0.62 * f); g.lineWidth = Math.max(0.7, Math.abs(q[2][1] - q[1][1]) * 0.10); g.beginPath(); g.moveTo(q[3][0], q[3][1]); g.lineTo(q[2][0], q[2][1]); g.stroke(); return; }
  g.fillStyle = rgba(l.col, (l.t === 'toit' ? 0.5 : l.t === 'sol' ? 0.10 : 0.34) * f); tracer(g, q); g.fill(); }

// la fibre, en morceaux visibles : [x, y, points par mètre, part du chemin]
function fibres(K, jour, premier) { const ou = new Map(); P.baies.forEach((b, i) => b.ex.forEach((id, j) => ou.set(id, [i, j]))); const par = new Map(); [...(jour.size ? jour : premier ? [premier] : [])].forEach((id) => { const p = ou.get(id); if (!p) return; if (!par.has(p[0])) par.set(p[0], []); par.get(p[0]).push(p[1]); });
  return [...par].slice(0, 8).map(([baie, ex], n0) => { const { pts } = chemin(P, { baie, ex }, n0), W = pts.map((p) => pol(...p)), T = []; let l = 0; for (let i = 1; i < W.length; i++) { const a = W[i - 1], b = W[i], d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(1, Math.ceil(d / 0.3)); for (let k = i > 1 ? 1 : 0; k <= n; k++) { const w = a.map((x, j) => x + (b[j] - x) * k / n), p = K.proj(w); T.push([p[0], p[1], K.metre / p[2], l + d * k / n, K.cache([w[0], w[1] + 0.02, w[2]])]); } l += d; } T.forEach((p) => { p[3] /= l; }); return T; }); }
function tendre(g, F, t) { for (const [large, col] of [[0.5, 'rgba(255,140,70,.05)'], [0.2, 'rgba(255,150,80,.12)'], [0.062, 'rgba(255,226,196,.95)']]) { g.strokeStyle = col; g.lineJoin = g.lineCap = 'round'; for (const T of F) { let on = false; g.beginPath(); for (const p of T) { if (p[3] > t) break; if (p[4]) { on = false; continue; } if (on) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); on = true; } g.lineWidth = Math.max(large < 0.1 ? 1.5 : 0, large * T[0][2]); g.stroke(); } } }

// le nombre de jours, enroulé sur le cœur comme en 3D
function nombre(g, K, n, mot) { const c = document.createElement('canvas'), x = c.getContext('2d'), N = 64, M = 8; c.width = c.height = 1024; x.fillStyle = '#fff3e6'; x.textAlign = 'center'; let z = 620; const P0 = 'Barlow, "Segoe UI", sans-serif'; x.font = '600 ' + z + 'px ' + P0; while (x.measureText(n).width > 860) { z -= 10; x.font = '600 ' + z + 'px ' + P0; } x.fillText(n, 512, 680); x.font = '600 128px ' + P0; x.fillText(mot, 512, 870);
  const T = g.getTransform(), pt = (i, j) => K.proj(pol(K.tourne - (i / N - 0.5) * 2.1, RC, YC1 - (YC1 - YC0) * j / M)), w = 1024 / N, h = 1024 / M;
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = pt(i, j), b = pt(i + 1, j), d = pt(i, j + 1); g.setTransform(T.multiply(new DOMMatrix([(b[0] - a[0]) / w, (b[1] - a[1]) / w, (d[0] - a[0]) / h, (d[1] - a[1]) / h, a[0], a[1]]))); g.drawImage(c, i * w, j * h, w, h, 0, 0, w + 0.6, h + 0.6); } g.setTransform(T); }

/* boite : l'élément à remplir. d = {secteurs, etat(id), jour:{ids, premier}, jours:{n, mot}, vague}
   Rend une promesse tenue dès que l'image est à l'écran. */
export async function peindre(boite, d) {
  const W = boite.clientWidth, h = boite.clientHeight; if (!W || !h) return false; if (!P || NO !== d.secteurs) { P = plan(d.secteurs); NO = d.secteurs; }
  const K = camera(W, h), q = K.q, [fond] = await Promise.all([charger(q.nom), document.fonts.load('600 40px Barlow').catch(() => 0)]); if (!boite.isConnected) return false;
  const toile = document.createElement('canvas'), dpr = Math.min(devicePixelRatio || 1, 2), g = toile.getContext('2d'), jour = new Set(d.jour.ids); toile.width = Math.round(W * dpr); toile.height = Math.round(h * dpr);
  const L = lumieres(K, d.etat, jour, d.lu || (() => false)), F = fibres(K, jour, d.jour.premier), fh = h * q.k, fw = fh * q.p.asp, chiffre = document.createElement('canvas'); chiffre.width = toile.width; chiffre.height = toile.height; const gc = chiffre.getContext('2d'); gc.scale(dpr, dpr); nombre(gc, K, d.jours.n, d.jours.mot);
  const petit = [6, 22].map((n) => { const c = document.createElement('canvas'); c.width = Math.ceil(toile.width / n / dpr); c.height = Math.ceil(toile.height / n / dpr); return c; });
  // t : de 0 (salle éteinte) à 1 (tout est allumé). La vague part du cœur et gagne les rangées du fond.
  function image(t) { g.setTransform(dpr, 0, 0, dpr, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.clearRect(0, 0, W, h); const de = P.F[0], a = P.F[GR - 1];
    for (const l of L) { const s = (l.r - de) / (a - de) * 0.62 + 0.14, f = borne((t - s) / 0.16, 0, 1); if (f > 0) poserLumiere(g, l, f); }
    // la lumière déborde : deux copies floues, ajoutées
    petit.forEach((c, i) => { const x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); x.drawImage(toile, 0, 0, c.width, c.height); }); g.globalCompositeOperation = 'lighter'; petit.forEach((c, i) => { g.globalAlpha = i ? 0.30 : 0.16; g.drawImage(c, 0, 0, W, h); }); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    tendre(g, F, borne(t * 1.25, 0, 1)); g.globalAlpha = borne(t * 4, 0, 1); g.drawImage(chiffre, 0, 0, W, h); g.globalAlpha = 1; }
  const base = new Image(); base.src = fond.src; base.alt = ''; base.style.cssText = 'left:' + (q.px * W - fw / 2).toFixed(1) + 'px;top:' + ((h - fh) / 2).toFixed(1) + 'px;width:' + fw.toFixed(1) + 'px;height:' + fh.toFixed(1) + 'px'; try { await base.decode(); } catch (e) { /* déjà prête */ }
  if (!boite.isConnected) return false; image(d.vague ? 0 : 1); boite.replaceChildren(base, toile);
  if (d.vague) { let t0 = 0; const pas = (t) => { if (!boite.isConnected) return; t0 = t0 || t; const x = Math.min(1, (t - t0) / 1100); image(x); if (x < 1) requestAnimationFrame(pas); else if (d.fin) d.fin(); }; requestAnimationFrame(pas); } else if (d.fin) d.fin();
  return true;
}
export { POSES };
