/* Le réseau : le plan de la salle. Aucune 3D ici, seulement des nombres, pour pouvoir le tester.
   Une salle en gradins circulaires. Le cœur est au centre, les baies lui font face.
   Un secteur = une épreuve, une zone = un thème, une baie = un chapitre, un serveur et son voyant = un exercice.
   Angle 0 : le fond de la salle (-z). Il augmente vers la droite. Position = (r sin a, y, -r cos a). Unité : le mètre. */
export const L = 1.24, D = 0.95, H = 2.35, PAS = 3.5, MARCHE = 1.35, GR = 4, LOIN = 4, ECART = 1.32, PASSAGE = 1.05;
// dans une baie : les serveurs vont de BAS à HAUT, le panneau du titre est au-dessus
export const BAS = 0.13, HAUT = 1.80, LIGNES = 8;
// place des serveurs d'une baie : au moins huit emplacements, centrés, les autres sont fermés
export const rang = (n) => { const M = Math.max(LIGNES, n), h = (HAUT - BAS) / M, debut = Math.round((M - n) / 2); return { M, h, debut, y: (j) => HAUT - (debut + j + 0.5) * h }; };

// le cœur : rayon, bas et haut du tube
export const RC = 2.7, YC0 = 0.9, YC1 = 8.6;

/* L'accueil montre toujours la salle sous le même angle : l'image fixe et la 3D se superposent exactement.
   p : la caméra, asp : largeur sur hauteur de l'image livrée, x : place du cœur dans la largeur, k : agrandissement si l'écran est plus large que l'image */
export const POSES = {
  large: { a: 0.42, s: -26.5, y: 13.2, b: 0, st: 2, yt: 1.0, f: 43, asp: 2.5, x: 0.63 },
  haute: { a: 0.42, s: -27, y: 16, b: 0, st: 0, yt: -3.8, f: 56, asp: 1.2, x: 0.5 },
};
export function cadrage(W, h) { const nom = W / h < 1.15 ? 'haute' : 'large', p = POSES[nom]; return { nom, p, px: p.x, k: Math.max(1, 2 * Math.max(p.x, 1 - p.x) * W / (p.asp * h)) }; }

/* La fibre : du cœur, au sol, par l'escalier le plus proche, jusqu'à la prise de chaque exercice. Points [angle, rayon, hauteur] */
export function chemin(P, c, n0) { const F = P.F, b = P.baies[c.baie], r = rang(b.ex.length), pas = P.passages.filter((p) => p.k === b.k).map((p) => p.a).sort((x, y) => Math.abs(x - b.a) - Math.abs(y - b.a))[0], pts = [], e = 0.03, q = ((n0 % 3) - 1) * 0.11, Q = (r0, y0) => [pas + q / r0, r0, y0]; pts.push(Q(4.36, e), Q(F[0] - 0.9, e));
  for (let k = 0; k < b.k; k++) pts.push(Q(F[k] - 0.2, k * MARCHE + e), Q(F[k] + 0.84, (k + 1) * MARCHE + e), Q(F[k] + 1.4, (k + 1) * MARCHE + e));
  // la prise est toujours à gauche du serveur ; le long de la baie, la fibre descend jusqu'au dernier exercice du jour
  const rr = F[b.k] - 0.13 - q * 0.55, bord = b.a - 0.585 / b.r, Y = c.ex.map((j) => b.y + r.y(j)), y = Math.max(...Y), fin = b.a - 0.50 / b.r; pts.push(Q(rr, b.y + e)); const n = Math.max(2, Math.round(Math.abs(bord - pas) * rr / 0.9)); for (let i = 1; i <= n; i++) pts.push([pas + q / rr + (bord - pas - q / rr) * i / n, rr, b.y + e]);
  pts.push([bord, rr, b.y + 0.05], [bord, b.r - 0.05, b.y + 0.10], [bord, b.r - 0.05, y], [fin, b.r - 0.035, y]); return { pts, b, bord, fin, Y, y, e }; }

const TAU = Math.PI * 2, JEU = 2.6; // espace entre deux épreuves, au premier gradin
export function plan(secteurs) {
  const gradins = (F0) => Array.from({ length: GR + LOIN }, (_, k) => F0 + k * PAS);
  // une zone est une part de la salle, sur tous les gradins : la plus étroite qui contient ses baies
  function part(n, F) { for (let w = 0.05; ; w += 0.002) { const m = F.slice(0, GR).map((r) => Math.max(0, Math.floor((w * r - PASSAGE) / ECART))); let t = m.reduce((a, b) => a + b, 0); if (t < n) continue; for (let k = 0; t > n; k = (k + 1) % GR) if (m[k] > 1 || t - n > GR || m.filter((x) => x).length > n) { if (m[k]) { m[k]--; t--; } } return { w, m }; } }
  const res = (F0) => { const F = gradins(F0), parts = secteurs.map((s) => s.zones.map((z) => part(z.baies.length, F))); return { F, parts, somme: parts.flat().reduce((a, p) => a + p.w, 0) + secteurs.length * JEU / F0 }; };
  let a = 6, b = 40; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (res(m).somme > TAU) a = m; else b = m; }
  const { F, parts, somme } = res(b), jeu = JEU / b + (TAU - somme) / secteurs.length, baies = [], zones = [], secs = [], passages = [];
  let ang = -parts[0].reduce((x, p) => x + p.w, 0) / 2;
  secteurs.forEach((s, is) => {
    const sec = { id: s.id, court: s.court, nom: s.nom, a0: ang };
    s.zones.forEach((z, iz) => {
      const { w, m } = parts[is][iz], Z = { id: z.id, nom: z.nom, secteur: is, baies: [], rangs: [], a0: 9, a1: -9, part: [ang, ang + w] }; let c = 0;
      m.forEach((n, k) => { const libre = w * F[k] - PASSAGE - n * ECART, L0 = []; for (let i = 0; i < n; i++) { const t = ang + (PASSAGE / 2 + libre / 2 + ECART * (i + 0.5)) / F[k], q = z.baies[c]; Z.a0 = Math.min(Z.a0, t - ECART / 2 / F[k]); Z.a1 = Math.max(Z.a1, t + ECART / 2 / F[k]); L0.push(baies.length); baies.push({ ...q, a: t, k, r: F[k], y: k * MARCHE, z: zones.length, i: c }); c++; } Z.rangs.push(L0); Z.baies.push(...L0); });
      Z.kmax = Math.max(...Z.baies.map((i) => baies[i].k)); zones.push(Z);
      for (let k = 0; k < GR; k++) passages.push({ a: ang, k }); ang += w;
    });
    for (let k = 0; k < GR; k++) passages.push({ a: ang, k }); sec.a1 = ang; secs.push(sec); ang += jeu;
  });
  // les trous, et les rangées du fond : des baies de service, fermées et sans voyant, rien à y ouvrir
  const service = [], mod = (x) => ((x % TAU) + TAU) % TAU;
  for (let k = 0; k < GR; k++) { const r = F[k], pris = baies.filter((q) => q.k === k).map((q) => [q.a - ECART / 2 / r, q.a + ECART / 2 / r]).concat(passages.filter((p) => p.k === k).map((p) => [p.a - PASSAGE / 2 / r, p.a + PASSAGE / 2 / r])).map(([p, q]) => { const m = mod(p); return [m, m + q - p]; }).sort((p, q) => p[0] - q[0]);
    pris.forEach((p, i) => { const g = p[1], d = i + 1 < pris.length ? pris[i + 1][0] : pris[0][0] + TAU, n = Math.floor((d - g) * r / ECART + 0.02); for (let j = 0; j < n; j++) service.push({ a: (g + d) / 2 + (j - (n - 1) / 2) * ECART / r, k, r, y: k * MARCHE }); }); }
  for (let k = GR; k < GR + LOIN; k++) { const n = Math.floor(TAU * F[k] / ECART); for (let i = 0; i < n; i++) if (i % 11 !== 5) service.push({ a: i / n * TAU, k, r: F[k], y: k * MARCHE }); }
  return { F, baies, zones, secteurs: secs, passages, service };
}
