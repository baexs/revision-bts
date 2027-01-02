/* Le réseau : quatre intrus dans les allées. Chacun ouvre une petite notion (les textes sont dans app.js).
   Aucun contenu utile n'est caché : la version en liste les donne tous, et chaque notion est aussi dans un cours. */
import { D, H, ECART } from './plan.js';

// où : la zone et le chapitre dont la baie porte l'intrus
export const LIEUX = [['theiere', 'web', 2], ['canard', 'prog', 4], ['cable', 'proto', 3], ['chat', 'sys', 2]];

export function secrets(S) {
  const { T, P, v, outils } = S, { Lot, pose, mesh, metal } = outils, l = new Lot(), TAU = Math.PI * 2;
  const boule = (r, x, y, z, sx = 1, sy = 1, sz = 1) => { const g = new T.SphereGeometry(r, 22, 16); g.scale(sx, sy, sz); g.translate(x, y, z); return g; };
  const tube = (pts, r, n = 30, c = 8) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p))), n, r, c);
  const tour = (p, n = 32) => new T.LatheGeometry(p.map(([x, y]) => new T.Vector2(x, y)), n);
  const FORMES = {
    theiere(m) { const c = '#d6e8e1', e = 0.2, b = '#ff6a3c';
      l.forme(tour([[0, 0], [0.09, 0], [0.1, 0.012], [0.135, 0.045], [0.158, 0.1], [0.155, 0.15], [0.128, 0.198], [0.096, 0.22], [0.088, 0.222]]), c, 0.2, e, m); l.forme(tour([[0.092, 0.222], [0.088, 0.234], [0.06, 0.252], [0.022, 0.264], [0, 0.265]]), c, 0.2, e, m);
      l.forme(boule(0.02, 0, 0.283, 0), b, 0.3, 0.8, m); l.forme(tour([[0.1585, 0.112], [0.1605, 0.118], [0.1585, 0.13]]), b, 0.3, 0.8, m);
      l.forme(tube([[0.13, 0.07, 0], [0.2, 0.1, 0], [0.23, 0.17, 0], [0.27, 0.215, 0]], 0.021), c, 0.2, e, m); l.forme(tube([[-0.13, 0.18, 0], [-0.21, 0.2, 0], [-0.235, 0.13, 0], [-0.2, 0.07, 0], [-0.14, 0.055, 0]], 0.014), c, 0.2, e, m); return [0, 0.15, 0.27]; },
    canard(m) { const j = '#ffc23a', e = 0.2;
      l.forme(boule(0.15, 0, 0.1, 0, 1.15, 0.72, 0.9), j, 0.35, e, m); l.forme(boule(0.05, -0.17, 0.15, 0, 1.3, 1, 0.9), j, 0.35, e, m); for (const z of [-1, 1]) l.forme(boule(0.07, -0.03, 0.12, z * 0.115, 1.25, 0.75, 0.5), j, 0.35, e, m);
      l.forme(boule(0.092, 0.09, 0.245, 0), j, 0.35, e, m); l.forme(boule(0.036, 0.185, 0.232, 0, 1.25, 0.42, 1.1), '#ff5a36', 0.35, 0.5, m); for (const z of [-1, 1]) l.forme(boule(0.014, 0.155, 0.27, z * 0.046), '#050808', 0.15, 0, m); return [0, 0.17, 0.25]; },
    // il dort en rond, la tête posée sur les pattes : le dessus de la baie est tiède
    chat(m) { const c = '#f0cf9f', s = '#c58f55', e = 0.26;
      l.forme(boule(0.2, 0, 0.115, -0.02, 1.25, 0.62, 0.92), c, 0.75, e, m); l.forme(boule(0.13, -0.14, 0.1, 0.06, 1, 0.78, 1), c, 0.75, e, m); l.forme(boule(0.088, 0.17, 0.095, 0.12, 1.05, 0.9, 1), c, 0.75, e, m);
      for (const x of [-1, 1]) { const g = new T.CylinderGeometry(0.002, 0.034, 0.066, 5); g.rotateZ(-x * 0.34); g.translate(0.17 + x * 0.052, 0.185, 0.11); l.forme(g, s, 0.75, e, m); l.forme(tube([[0.17 + x * 0.05, 0.1, 0.204], [0.17 + x * 0.036, 0.093, 0.211], [0.17 + x * 0.021, 0.1, 0.212]], 0.0035, 8, 5), '#1a1410', 0.8, 0, m); }
      l.forme(boule(0.011, 0.17, 0.083, 0.214), '#7d4a3b', 0.5, 0, m); l.forme(tube([[-0.25, 0.06, 0.02], [-0.25, 0.045, 0.16], [-0.1, 0.04, 0.235], [0.04, 0.036, 0.235], [0.1, 0.034, 0.215]], 0.029, 30, 10), s, 0.75, e, m);
      for (const x of [0.11, 0.2]) l.forme(boule(0.036, x, 0.03, 0.17, 0.9, 0.7, 1.4), c, 0.75, e, m); return [0, 0.11, 0.28]; },
    // il pend devant la baie, sa prise à hauteur des yeux
    cable(m) { const x = ECART / 2 - 0.10, z = D / 2 + 0.05, c = '#e6dcc2', e = 0.16;
      l.forme(tube([[x - 0.34, 0.03, 0.1], [x - 0.14, 0.05, 0.3], [x - 0.02, 0.04, z - 0.03], [x, -0.1, z + 0.03], [x + 0.015, -0.5, z + 0.02], [x - 0.01, -0.86, z + 0.03]], 0.013, 50, 8), c, 0.5, e, m);
      const g = new T.BoxGeometry(0.05, 0.075, 0.034); g.translate(x - 0.01, -0.9, z + 0.03); l.forme(g, '#f4fbf8', 0.15, 0.3, m); for (let i = 0; i < 8; i++) { const k = new T.BoxGeometry(0.0032, 0.026, 0.003); k.translate(x - 0.03 + i * 0.0057, -0.925, z + 0.0485); l.forme(k, '#ffb45a', 0.2, 0.9, m); }
      const t = new T.BoxGeometry(0.02, 0.05, 0.005); t.rotateX(0.3); t.translate(x - 0.01, -0.875, z + 0.006); l.forme(t, '#f4fbf8', 0.2, 0.2, m); return [x, -0.6, 0.34, z]; },
  };
  const L = LIEUX.map(([id, zone, chap]) => { const zi = S.index.get(zone), b = zi >= 0 && P.zones[zi].baies.find((i) => P.baies[i].chap === chap); if (!(b >= 0)) return null; const q = P.baies[b], R = q.r + D / 2, [x, y, r, z = 0] = FORMES[id](pose(q.a, R, q.y + H)); return { id, z: zi, b, r, c: v(q.a, R - z, q.y + H + y).add(new T.Vector3(Math.cos(q.a) * x, 0, Math.sin(q.a) * x)) }; }).filter(Boolean);
  if (!L.length) return L;
  // ils se modèlent eux-mêmes : éclairés d'en haut et du côté du cœur, pour garder leur volume dans le noir
  const g = l.fin(), p = g.attributes.position, n = g.attributes.normal, q = g.attributes.couleur; for (let i = 0; i < p.count; i++) { const h = Math.hypot(p.getX(i), p.getZ(i)) || 1, f = -(n.getX(i) * p.getX(i) + n.getZ(i) * p.getZ(i)) / h, k = 0.22 + 1.5 * Math.pow(Math.max(0, n.getY(i) * 0.72 + f * 0.45 + 0.22), 1.3); q.setXYZ(i, q.getX(i) * k, q.getY(i) * k, q.getZ(i) * k); }
  mesh(g, metal); return L;
}
