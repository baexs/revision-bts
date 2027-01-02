/* Le réseau : l'image finale. Trois temps : la salle, la brume calculée en petit, puis le débordement lumineux et la courbe de tons.
   La salle peut être dessinée plus petite que l'écran pendant un mouvement : la toile, elle, ne change pas de taille. */
import { BRUME } from './lumiere.js';

export function rendu(T, toile, U, { niveaux = 6 } = {}) {
  const r = new T.WebGLRenderer({ canvas: toile, antialias: false, alpha: false, powerPreference: 'high-performance' }); r.outputColorSpace = T.LinearSRGBColorSpace; r.toneMapping = T.NoToneMapping; r.setClearColor(0x000000, 1); r.info.autoReset = false;
  const o = { type: T.HalfFloatType, format: T.RGBAFormat, depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter };
  const V = 'precision highp float; out vec2 u; void main(){ u = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }', mt = (f, u) => new T.ShaderMaterial({ glslVersion: T.GLSL3, vertexShader: V, fragmentShader: f, uniforms: u, depthTest: false, depthWrite: false }), m = (f, u) => mt('precision highp float; in vec2 u; out vec4 s;\n' + f, u);
  const val = (x) => ({ value: x }), uD = { a: val(null), f: val(null), p: val(new T.Vector2()), k: val(0) }, uM = { a: val(null), b: val(null), p: val(new T.Vector2()), k: val(0.8) };
  const uB = { ...U, uProf: val(null), uInv: val(new T.Matrix4()), uPas: val(12) }, uF = { a: val(null), b: val(null), f: val(null), z: val(null), expo: val(1), lueur: val(0.16), vign: val(0.5), pf: val(new T.Vector2()), pr: val(new T.Vector2(0.1, 190)) };
  const bas = m(`uniform sampler2D a, f; uniform vec2 p; uniform float k; vec3 l(float x,float y){ vec2 q = u + vec2(x,y)*p; vec3 c = texture(a, q).rgb; if (k > .5) { vec4 b = texture(f, q); c = c * b.a + b.rgb; c /= 1. + max(c.r, max(c.g, c.b)) * .10; } return c; }
    void main(){ vec3 c = l(0.,0.)*.125 + (l(-1.,-1.)+l(1.,-1.)+l(-1.,1.)+l(1.,1.))*.125 + (l(-2.,-2.)+l(2.,-2.)+l(-2.,2.)+l(2.,2.))*.03125 + (l(0.,-2.)+l(-2.,0.)+l(2.,0.)+l(0.,2.))*.0625; s = vec4(c,1.); }`, uD);
  const haut = m('uniform sampler2D a,b; uniform vec2 p; uniform float k; vec3 l(float x,float y){ return texture(a, u + vec2(x,y)*p).rgb; } void main(){ vec3 c = (l(-1.,-1.)+l(1.,-1.)+l(-1.,1.)+l(1.,1.))*.0625 + (l(0.,-1.)+l(-1.,0.)+l(1.,0.)+l(0.,1.))*.125 + l(0.,0.)*.25; s = vec4(mix(texture(b,u).rgb, c, k), 1.); }', uM);
  const brume = mt(BRUME, uB);
  // la brume est recollée en respectant les contours : on préfère les points de même profondeur
  const fin = m(`uniform sampler2D a,b,f,z; uniform float expo,lueur,vign; uniform vec2 pf, pr; float h(vec2 p){ vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
    float prof(vec2 q){ float d = texture(z, q).r; return pr.x * pr.y / (pr.y - d * (pr.y - pr.x)); }
    void main(){ float z0 = prof(u); vec4 B = vec4(0.); float W = 0.; for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) { vec2 q = u + vec2(float(i), float(j)) * pf; float w = (i == 0 && j == 0 ? 1. : .6) / (.04 + abs(prof(q) - z0) / z0); B += texture(f, q) * w; W += w; } B /= W;
      vec3 c = mix(texture(a,u).rgb * B.a + B.rgb, texture(b,u).rgb, lueur); vec2 d = (u - .5) * vec2(1., .9); c *= 1. - vign * smoothstep(.12, .62, dot(d,d)*1.7); c *= expo;
      float m = max(c.r, max(c.g, c.b)) + 1e-5, t = 1. - exp(-m); vec3 q = c / m; q = mix(q, vec3(1.), pow(smoothstep(1.1, 7., m), 1.2) * .82); c = q * t; c = mix(vec3(.0006, .0026, .0026), vec3(1.), c);
      c = mix(c * 12.92, 1.055 * pow(c, vec3(1./2.4)) - .055, step(.0031308, c)); c = mix(c, c * c * (3. - 2. * c), .30); float n = h(gl_FragCoord.xy) + h(gl_FragCoord.xy + 91.7) - 1.; s = vec4(c + n * 1.4 / 255., 1.); }`, uF);
  const tri = new T.Mesh(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)), bas); tri.frustumCulled = false; const sc = new T.Scene(); sc.add(tri); const cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), passe = (x, dst) => { tri.material = x; r.setRenderTarget(dst); r.render(sc, cam); };
  // deux jeux de tampons : un pour le mouvement, un pour l'image au repos. On n'alloue rien pendant un geste.
  function jeu(w, h, ech, fb, pas) { w = Math.max(8, Math.round(w)); h = Math.max(8, Math.round(h)); const z = new T.DepthTexture(w, h, T.UnsignedIntType); z.format = T.DepthFormat; const rt = new T.WebGLRenderTarget(w, h, { ...o, depthBuffer: true, samples: ech, depthTexture: z }), f = new T.WebGLRenderTarget(Math.max(4, Math.round(w * fb)), Math.max(4, Math.round(h * fb)), o), M = [], Q = []; let a = w, b = h; for (let i = 0; i < niveaux; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); M.push(new T.WebGLRenderTarget(a, b, o)); if (i < niveaux - 1) Q.push(new T.WebGLRenderTarget(a, b, o)); }
    return { rt, f, M, Q, w, h, pas, jeter() { z.dispose(); [rt, f, ...M, ...Q].forEach((t) => t.dispose()); } }; }
  let J = [null, null], lien = false, dens = 1;
  return { r, uF, echelle: () => (J[0].w * J[0].h) / (r.domElement.width * r.domElement.height) * dens, 
    // l, h : taille de la toile en points ; qualites = [mouvement, repos] : {e: échelle, ech: lissage, fb: brume, pas}
    taille(l, h, dpr, qualites) { dens = dpr * dpr; if (r.domElement.width !== Math.round(l * dpr) || r.domElement.height !== Math.round(h * dpr)) { r.setPixelRatio(1); r.setSize(Math.round(l * dpr), Math.round(h * dpr), false); } J.forEach((j) => j && j.jeter()); J = qualites.map((q) => jeu(l * q.e, h * q.e, q.ech, q.fb, q.pas)); },
    dessine(scene, camera, repos) { const j = J[repos ? 1 : 0]; r.info.reset(); r.setRenderTarget(j.rt); r.clear(); r.render(scene, camera); uB.uProf.value = j.rt.depthTexture; uB.uPas.value = j.pas; uB.uInv.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse); passe(brume, j.f);
      let src = j.rt.texture, w = j.w, h = j.h; uD.f.value = j.f.texture; j.M.forEach((t, i) => { uD.a.value = src; uD.p.value.set(1 / w, 1 / h); uD.k.value = i ? 0 : 1; passe(bas, t); src = t.texture; w = t.width; h = t.height; }); let x = j.M[niveaux - 1]; for (let i = niveaux - 2; i >= 0; i--) { uM.a.value = x.texture; uM.b.value = j.M[i].texture; uM.p.value.set(1 / x.width, 1 / x.height); passe(haut, j.Q[i]); x = j.Q[i]; }
      uF.a.value = j.rt.texture; uF.b.value = x.texture; uF.f.value = j.f.texture; uF.z.value = j.rt.depthTexture; uF.pf.value.set(1 / j.f.width, 1 / j.f.height); uF.pr.value.set(camera.near, camera.far); passe(fin, null); lien = true; },
    // compile tout avant le premier mouvement : pas d'à-coup pendant la plongée
    prepare(scene, camera) { return r.compileAsync ? r.compileAsync(scene, camera).catch(() => 0) : Promise.resolve(); }, get pret() { return lien; },
    jeter() { J.forEach((j) => j && j.jeter()); [bas, haut, brume, fin].forEach((x) => x.dispose()); const perdu = r.getContext().isContextLost(); r.dispose(); if (!perdu) r.forceContextLoss(); } };
}
