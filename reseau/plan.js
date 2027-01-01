/* Le réseau : le plan de la salle. Aucune 3D ici, seulement des nombres, pour pouvoir le tester.
   Une salle en gradins circulaires. Le cœur est au centre, les baies lui font face.
   Un secteur = une épreuve, une zone = un thème, une baie = un chapitre, un serveur et son voyant = un exercice.
   Angle 0 : le fond de la salle (-z). Il augmente vers la droite. Position = (r sin a, y, -r cos a). Unité : le mètre. */
export const L = 1.24, D = 0.95, H = 2.35, PAS = 3.5, MARCHE = 1.35, GR = 4, LOIN = 4, ECART = 1.32, PASSAGE = 1.05;

export function plan(secteurs) {
  const res = (F0) => {
    const F = Array.from({ length: GR + LOIN }, (_, k) => F0 + k * PAS), S = [];
    for (const s of secteurs) {
      if (s.zones.reduce((a, z) => a + z.chap.length, 0) > 40) S.push({ s, parts: s.zones.map((z) => part(z, F)) });
      else S.push({ s, parts: [serre(s, F)] });
    }
    return { F, S, somme: S.reduce((a, x) => a + x.parts.reduce((b, p) => b + p.w, 0), 0) };
  };
  // un thème qui a beaucoup de chapitres occupe une part de la salle, sur tous les gradins
  function part(z, F) { for (let w = 0.05; w < 3; w += 0.002) { const m = F.slice(0, GR).map((r) => Math.max(0, Math.floor((w * r - PASSAGE) / ECART))), t = m.reduce((a, b) => a + b, 0); if (t >= z.chap.length) { let trop = t - z.chap.length, k = 0; while (trop > 0) { if (m[k] > 1 || trop > GR) { m[k]--; trop--; } k = (k + 1) % GR; } return { w, zones: [z], rangs: m.map((n, i) => [[z, n, i]]) }; } } }
  // les petites épreuves : leurs thèmes se suivent le long des gradins
  function serre(s, F) {
    const Z = [...s.zones].sort((a, b) => b.chap.length - a.chap.length);
    for (let w = 0.05; w < 4; w += 0.002) { const libre = F.slice(0, GR).map((r) => w * r - PASSAGE), rangs = F.slice(0, GR).map(() => []); let ok = true;
      for (const z of Z) { const besoin = z.chap.length * ECART + 0.35, k = libre.map((l, i) => [l, i]).filter((x) => x[0] >= besoin).sort((a, b) => b[0] - a[0])[0]; if (!k) { ok = false; break; } libre[k[1]] -= besoin; rangs[k[1]].push([z, z.chap.length, k[1]]); }
      if (ok) return { w, zones: s.zones, rangs }; }
  }
  const marge = (F0) => secteurs.length * 3.2 / (F0 + PAS);
  let a = 5, b = 40; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (res(m).somme + marge(m) > Math.PI * 2) a = m; else b = m; }
  const { F, S, somme } = res(b), jeu = (Math.PI * 2 - somme) / secteurs.length, baies = [], zones = [], secs = [], passages = [];
  let ang = -S[0].parts.reduce((x, p) => x + p.w, 0) / 2;
  for (const { s, parts } of S) {
    const sec = { id: s.id, court: s.court, nom: s.nom, a0: ang }; secs.push(sec);
    parts.forEach((p, ip) => {
      const vues = new Map(), fait = new Map();
      p.rangs.forEach((rang, k) => {
        const total = rang.reduce((x, r) => x + r[1] * ECART, 0) + (rang.length - 1) * 0.35, libre = p.w * F[k] - PASSAGE - total, bord = rang.length > 1 ? 0 : 0; let x = PASSAGE / 2 + libre / 2 + bord;
        for (const [z, n] of rang) { if (!vues.has(z.id)) vues.set(z.id, { id: z.id, nom: z.nom, secteur: s.id, baies: [], a0: 9, a1: -9 }); const Zo = vues.get(z.id);
          for (let i = 0; i < n; i++) { const c = fait.get(z.id) || 0; fait.set(z.id, c + 1); const t = ang + (x + ECART * (i + 0.5)) / F[k], ch = z.chap[c]; Zo.a0 = Math.min(Zo.a0, t - ECART / 2 / F[k]); Zo.a1 = Math.max(Zo.a1, t + ECART / 2 / F[k]); Zo.baies.push(baies.length); baies.push({ a: t, k, r: F[k], y: k * MARCHE, zone: z.id, secteur: s.id, nom: ch.nom, chap: c, ex: ch.ex }); }
          x += n * ECART + 0.35; }
      });
      for (const z of vues.values()) { z.part = [ang, ang + p.w]; z.total = z.baies.reduce((q, i) => q + baies[i].ex.length, 0); z.ok = z.baies.reduce((q, i) => q + baies[i].ex.filter((e) => e === 2).length, 0); z.revoir = z.baies.reduce((q, i) => q + baies[i].ex.filter((e) => e === 1).length, 0); zones.push(z); }
      for (let k = 0; k < GR; k++) passages.push({ a: ang, k, l: PASSAGE, principal: ip === 0 });
      ang += p.w;
    });
    for (let k = 0; k < GR; k++) passages.push({ a: ang, k, l: PASSAGE }); sec.a1 = ang; ang += jeu;
  }
  // au-delà, les rangées de service : fermées, sans voyant, rien à y ouvrir
  const service = [], W = Math.PI * 2, mod = (x) => ((x % W) + W) % W;
  // les trous entre deux zones sont comblés par des baies de service, fermées et sans voyant
  for (let k = 0; k < GR; k++) { const r = F[k], pris = baies.filter((b) => b.k === k).map((b) => [b.a - ECART / 2 / r, b.a + ECART / 2 / r]).concat(passages.filter((p) => p.k === k).map((p) => [p.a - PASSAGE / 2 / r, p.a + PASSAGE / 2 / r])).map(([a, b]) => { const m = mod(a); return [m, m + b - a]; }).sort((a, b) => a[0] - b[0]);
    pris.forEach((p, i) => { const g = p[1], d = i + 1 < pris.length ? pris[i + 1][0] : pris[0][0] + W, n = Math.floor((d - g) * r / ECART + 0.02); for (let j = 0; j < n; j++) service.push({ a: (g + d) / 2 + (j - (n - 1) / 2) * ECART / r, k, r, y: k * MARCHE }); }); }
  for (let k = GR; k < GR + LOIN; k++) { const n = Math.floor(Math.PI * 2 * F[k] / ECART); for (let i = 0; i < n; i++) if (i % 11 !== 5) service.push({ a: i / n * Math.PI * 2, k, r: F[k], y: k * MARCHE }); }
  return { F, baies, zones, secteurs: secs, passages, service, jeu };
}
// hauteur du sol à une distance du centre
export const sol = (r, F) => { const q = F[0] + D + 0.05; return r < q ? 0 : Math.min(GR + LOIN - 1, Math.floor((r - q) / PAS) + 1) * MARCHE; };
