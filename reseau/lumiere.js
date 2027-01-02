/* Le réseau : la lumière, en GLSL.
   Aucune lampe « classique » : la salle est éclairée par ses voyants et par le cœur.
   - uCarte : la salle vue de dessus, avec la lumière que chaque baie jette devant elle. Tout s'en sert : sols, dos des baies, brume.
   - les reflets au sol sont calculés exactement : le rayon réfléchi coupe l'anneau de baies, on lit le voyant touché. */
export const COMMUN = /* glsl */`
precision highp float; precision highp sampler2D;
#define PI 3.14159265
#define PAS 3.5
#define MARCHE 1.35
#define GR 4.
#define RANGS 7.
#define HB 2.35
#define PB 0.95
#define BAS .13
#define HAUT 1.80
#define RC 2.7
#define YC0 0.9
#define YC1 8.6
uniform sampler2D uCarte, uAng, uEtat, uAffiche;
uniform float uF0, uT, uDens, uSel, uZi, uExp, uTourne, uVeille, uLettres;
uniform vec3 uCoul[3], uCoeur, uAmb, uBrume, uOeil; uniform vec2 uZone; const vec3 FIL = vec3(1., .74, .50);
float bruit(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
float hasard(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float doux(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(hasard(i), hasard(i+vec2(1,0)), f.x), mix(hasard(i+vec2(0,1)), hasard(i+vec2(1,1)), f.x), f.y); }
float tour(float a){ return mod(a + PI, 2.*PI) - PI; }
float gradin(float r){ return r < uF0 + PB + .05 ? 0. : min(RANGS, floor((r - uF0 - PB - .05) / PAS) + 1.); }
vec3 carte(vec2 xz, float lod){ return textureLod(uCarte, xz / 80. + .5, lod).rgb; }
// zone survolée : elle s'allume, le reste s'assombrit
float zone(vec2 xz){ if (uSel < .001) return 0.; float a = abs(tour(atan(xz.x, -xz.y) - uZone.x)), r = length(xz); return smoothstep(uZone.y + .5 / r, uZone.y - .1 / r, a) * smoothstep(uF0 - 3.4, uF0 - 1.4, r) * smoothstep(uF0 + (GR-1.)*PAS + 2.2, uF0 + (GR-1.)*PAS + 1.2, r); }
// part du cœur visible depuis un point : la rangée de devant le cache peu à peu
float voitCoeur(vec3 P){ float r = length(P.xz), k = gradin(r); if (k < .5) return 1.; float b = uF0 + (k - 1.) * PAS + PB, h = (k - 1.) * MARCHE + HB; if (P.y >= h) return 1.; float y = P.y + (h - P.y) * r / max(r - b, .02); return clamp((YC1 - y) / (YC1 - YC0), 0., 1.); }
// petites lampes encastrées, une tous les quatre mètres au-dessus des allées
uniform float uLampes, uVoute;
float lampes(vec2 xz, float r){ float k = gradin(r), m = uF0 + k * PAS - 1.1, a = atan(xz.x, -xz.y), n = floor(2.*PI * m / 4.2), u = (fract(a / (2.*PI) * n) - .5) * 2.*PI * r / n, v = (r - m) * .8; return uLampes * (.05 + exp(-(u*u + v*v) * .85) * 1.5) * (k > GR - .5 ? .5 * exp(-(k - GR) * .7) : 1.); }
vec3 eclaire(vec3 P, vec3 N, vec3 V, vec3 alb, float rug, float spec){
  float r = length(P.xz), h = max(0., P.y - gradin(r) * MARCHE); vec3 c = alb * uAmb * (.55 + .45 * N.y);
  float bas = exp(-h * .42); float z = zone(P.xz), zc = mix(1., mix(.18, 1.9, z), uSel); vec3 g = zc * carte(P.xz + N.xz * .55, 2.2) * mix(1., .55, abs(N.y) * step(1.6, h));
  c += alb * g * bas * mix(1.15, .95, N.y);
  vec3 R = reflect(-V, N); float fr = spec + (1. - spec) * pow(1. - max(dot(N, V), 0.), 5.);
  c += zc * carte(P.xz + R.xz * 1.1, 2.6) * fr * bas * (1. - rug) * 1.3;
  vec3 Lv = vec3(0., clamp(P.y + 1., YC0, YC1), 0.) - P; float d2 = dot(Lv, Lv), d = sqrt(d2); vec3 l = Lv / d; float vu = voitCoeur(P), nl = max(dot(N, l), 0.);
  c += alb * uCoeur * nl * vu * 30. / (d2 + 8.) * exp(-d * .10) * 1.7;
  c += alb * vec3(.16, .62, .54) * lampes(P.xz, r) * max(N.y * .8 + .2, 0.) * step(P.y, 11.);
  if (P.y > 10.5) c += alb * (carte(P.xz, 5.5) * 1.2 + vec3(.10, .42, .36) * (1. + 1.2 * exp(-abs(r - 9.) * .22))) * (1. - .55 * N.y);
  vec3 H = normalize(l + V); float a2 = rug * rug * rug * rug + .0004, nh = max(dot(N, H), 0.), q = nh * nh * (a2 - 1.) + 1.; c += uCoeur * (a2 / (PI * q * q)) * fr * nl * vu * 3.2 / (d + 6.) * exp(-d * .07);
  if (uSel > .001) { c *= mix(1., mix(.36, 1., z), uSel); c += alb * vec3(.30, .92, .78) * z * uSel * (.45 + .55 * max(N.y, 0.)) * mix(.5, 2.7, uLettres); }
  return c; }
// une façade de baie, lue par les reflets : a = angle, y = hauteur, flou en mètres
// largeur allumée : entière = réussi, courte = à revoir
float part(float x, float w, float f){ return smoothstep(-.475 - f, -.475 + f, x) * smoothstep(-.475 + .95 * w + f, -.475 + .95 * w - f, x); }
vec3 facade(float k, float a, float y, float flou){
  float F = uF0 + k * PAS; if (k > GR - .5 || y < 0. || y > HB + flou) return vec3(0.); float id = floor(textureLod(uAng, vec2(fract(a / (2.*PI)), (k + .5) / GR), 0.).r * 255. + .5); if (id < .5) return vec3(0.);
  int b = int(id) - 1; vec4 e = texelFetch(uEtat, ivec2(b, 0), 0); float u = tour(a - e.x) * F, rh = (HAUT - BAS) / e.y, q = (HAUT - y) / rh - e.z, f = max(flou / rh, .02); vec3 c = vec3(0.);
  float n0 = floor(q); for (float i = -2.; i <= 2.; i++) { float m = n0 + i; if (m < 0. || m >= e.w) continue; vec4 st = texelFetch(uEtat, ivec2(b, int(m) + 1), 0); if (st.r < .5) continue; float w = smoothstep(-f, f, q - m - .05) * smoothstep(-f, f, m + .95 - q) * mix(.28 + 1.9 * exp(-(m + .95 - q) * 5.), .62, clamp(f * 1.6, 0., 1.)); c += uCoul[int(st.r + .5)] * w * st.g * part(u, st.b, .02 + flou * .5); }
  return c; }
// le cœur : des filaments verticaux dans un tube de verre ; l'affichage se tourne vers celui qui regarde
vec3 coeur(float a, float y, float flou, float fw){
  float v = (y - YC0) / (YC1 - YC0); if (v < 0. || v > 1.) return vec3(0.); float n = 132., s = a / (2.*PI) * n, d = abs(fract(s) - .5), e = fw + flou * 4.; float fil = mix(1.75 * exp(-d * d * 75.), .36, clamp(e * 1.5 - .35, 0., 1.));
  float aff = textureLod(uAffiche, vec2(-tour(a - uTourne) / 2.1 + .5, v), flou > 0. ? 4.5 + clamp(flou * 4., 0., 1.5) : 0.).r * step(abs(tour(a - uTourne)), 1.04) * mix(1., .13, smoothstep(0., .03, flou));
  float id = floor(s), vif = .55 + .45 * sin(id * 2.4) * sin(id * .37 + 1.), base = (.34 + 2.6 * pow(1. - v, 3.4) + 1.9 * pow(v, 7.)) * vif; vec3 c = uCoeur * (.02 + .10 * pow(1. - v, 3.) + fil * base * 1.7);
  return mix(c, vec3(1., .60, .36) * (2.6 + 2.8 * fil), clamp(aff, 0., 1.)); }
out vec4 sortie;`;

// sommets : un objet répété est posé sur son gradin par son angle, pas par une matrice
export const SOMMET_I = /* glsl */`
precision highp float; in vec4 iPos; in vec4 iInfo; in vec3 couleur; in vec2 mat; out vec3 vP, vN, vC, vL; out vec2 vM; flat out vec4 vI;
void main(){ float s = sin(iPos.x), c = cos(iPos.x); vec3 p = position; p.y *= iPos.w; vec3 D = vec3(c, 0., s), A = vec3(-s, 0., c); vec3 w = D * p.x + vec3(0., p.y, 0.) + A * p.z + vec3(s * iPos.y, iPos.z, -c * iPos.y);
  vP = w; vN = normalize(D * normal.x + vec3(0., normal.y, 0.) + A * normal.z); vC = couleur; vM = mat; vI = iInfo; vL = p; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`;
export const SOMMET = /* glsl */`
precision highp float; in vec3 couleur; in vec2 mat; out vec3 vP, vN, vC, vL; out vec2 vM; flat out vec4 vI;
void main(){ vP = position; vN = normal; vC = couleur; vM = mat; vL = position; vI = vec4(0., -1., 0., 0.); gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`;

// la plaque d'un bandeau allumé : la lumière monte du bas, comme derrière une enseigne. bas : 0 en bas de la plaque, 1 en haut
const LUEUR = 'vec3 lueur(float bas){ return vec3(.006, .098, .078) * (.44 + 1.20 * exp(-max(bas, 0.) * 3.0)); }\n';
const TETE = 'in vec3 vP, vN, vC, vL; in vec2 vM; flat in vec4 vI;\nuniform float uFoyer;\n';
// métal peint. mat.y > 0 : trait de lumière (bord de marche, pied de baie)
export const METAL = COMMUN + TETE + LUEUR + /* glsl */`
void main(){ vec3 N = normalize(vN), V = normalize(uOeil - vP); if (!gl_FrontFacing) N = -N; vec3 c; float moi = vI.x > .5 ? step(abs(vI.x - uFoyer), .5) : 0.;
  float lu = vM.y > 6.5 && vI.x > .5 ? texelFetch(uEtat, ivec2(int(vI.x + .5) - 1, 16), 0).r : 0.;
  if (vM.y > 0. && vM.y < 6.5) { float z = zone(vP.xz); c = vC * vM.y * mix(1., mix(.3, 1.5, z), uSel) * (1. + 2.6 * moi) * (1. + uVeille * .5) * mix(.5, 1., uLettres); }
  else { float lat = atan(vP.x, -vP.z) * length(vP.xz), g = .80 + .22 * doux(vec2(lat * 46. + vP.x * 9., vP.y * .9)) + .18 * doux(vP.xy * 2.3 + vP.zx * 1.7), h = vP.y - gradin(length(vP.xz)) * MARCHE; c = eclaire(vP, N, V, vC * g, vM.x + (g - .95) * .25, .07) * mix(1., .62 + .38 * smoothstep(0., .5, h), step(abs(N.y), .5) * step(0., h)) * (1. + .5 * moi); }
  if (lu > 0.) c += lu * lueur((vL.y - 1.82) / .48) * mix(1., mix(.25, 1., zone(vP.xz)), uSel); // le cours de cette baie est lu
  sortie = vec4(c, 1.); }`;

// serveur : un exercice. iInfo = baie * 32 + ligne, zone, hasard, hauteur ; son état est lu dans uEtat (état, éclat, largeur, du jour)
// Trois formes, pour ne jamais compter sur la couleur seule : barre entière = réussi, barre courte = à revoir, prise blanche à gauche = fil du jour.
export const SERVEUR = COMMUN + TETE + /* glsl */`
uniform float uVise;
float perfore(vec2 p, float pas){ float fw = length(fwidth(p)) / pas; vec2 q = p / pas; vec2 a = mod(q, vec2(1., 1.732)) - vec2(.5, .866), b = mod(q + vec2(.5, .866), vec2(1., 1.732)) - vec2(.5, .866); float d = sqrt(min(dot(a, a), dot(b, b))); return mix(smoothstep(.40 + fw, .40 - fw, d), .58, smoothstep(.35, 1.1, fw)); }
float trait(float d, float demi){ float fw = fwidth(d) * .75, w = max(demi, fw); return smoothstep(w + fw, max(w - fw, 0.), abs(d)) * demi / w; }
void main(){ int id = int(vI.x + .5); vec4 st = texelFetch(uEtat, ivec2(id >> 5, id & 31), 0);
  vec3 N = normalize(vN), V = normalize(uOeil - vP); float hs = vI.w, et = step(.5, st.r), face = step(1.5, vM.x); vec2 p = vL.xy; float moi = step(abs(vI.y - uZi), .5), lum = mix(1., mix(.27, 1.6, moi), uSel) * st.g; vec3 c, col = uCoul[int(st.r + .5)];
  vec3 alb = vC; float rug = .42; float dans = smoothstep(.462, .456, abs(p.x)) * smoothstep(hs * .5 - .014, hs * .5 - .02, abs(p.y)), lg = part(p.x, st.b, .004 + fwidth(p.x) * .7);
  if (face > .5) {
    float baies = step(.55, vI.z), ouv = perfore(p, mix(.0125, .0095, baies)); if (baies > .5) { float cx = (p.x + .456) / .0507, e = abs(fract(cx) - .5), f = fwidth(cx); ouv *= mix(smoothstep(.46, .46 - f * 1.5, e), .84, smoothstep(.3, .9, f)); ouv *= 1. - .55 * smoothstep(.07, .05, abs(p.y - hs * .5 + .05)); }
    float nu = .62 + .38 * doux(vec2(p.x * 9. + vI.z * 40., vI.z * 9.)); float bas = (p.y + hs * .5) / hs;
    alb = mix(alb, alb * .25, dans * ouv); rug = mix(.38, .7, dans);
    c = eclaire(vP, N, V, alb, rug, .07);
    vec3 li = col * (.20 + 1.25 * exp(-bas * 2.6)) * nu; c += et * lg * (li * dans * mix(.10, 1., ouv) * lum * 1.05 + col * .05 * lum * (1. - dans));
    float tr = trait(p.y + hs * .5 - .013, .0042) * smoothstep(.47, .465, abs(p.x)); c += col * 9. * lum * tr * lg * et + vec3(.016, .040, .037) * (1. + 1.2 * uVeille) * tr * (1. - lg * et);
    c += FIL * st.a * 6. * smoothstep(.014 + fwidth(p.x), .014, abs(p.x + .49)) * smoothstep(hs * .5, hs * .5 - .02, abs(p.y));
    float vise = step(abs(vI.x - uVise), .5), e = min(.55 - abs(p.x), hs * .5 - abs(p.y)), fe = fwidth(e); c += vise * (vec3(.10, .15, .14) * dans + vec3(.75, .95, .9) * smoothstep(.007 + fe, .007, e));
  } else { c = eclaire(vP, N, V, alb, .35, .08) + et * col * .10 * lum; }
  sortie = vec4(c, 1.); }`;

// textes posés sur les baies : titres des chapitres (une planche par zone) et noms des exercices (une planche par baie)
export const TEXTE_V = /* glsl */`
precision highp float; precision highp sampler2D; uniform sampler2D uEtat; in vec4 iPos; in vec4 iInfo; in vec2 iDim; out vec3 vP, vN; out vec2 vU, vQ; flat out vec2 vD;
void main(){ vD = vec2(iPos.w > .5 ? texelFetch(uEtat, ivec2(int(iPos.w + .5) - 1, 16), 0).r : 0., iPos.w > .5 ? 1. : 0.); float s = sin(iPos.x), c = cos(iPos.x); vec3 D = vec3(c, 0., s), A = vec3(-s, 0., c), p = vec3(position.xy * iDim, 0.); vec3 w = D * p.x + vec3(0., p.y, 0.) + vec3(s * iPos.y, iPos.z, -c * iPos.y); vP = w; vN = A; vQ = position.xy; vU = iInfo.xy + vec2(position.x + .5, .5 - position.y) * iInfo.zw; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`;
// vD : bandeau allumé ou non, et si ce texte est un bandeau
export const TEXTE_F = COMMUN + LUEUR + /* glsl */`
uniform sampler2D uPlanche; uniform float uVoir, uVerre; in vec3 vP, vN; in vec2 vU, vQ; flat in vec2 vD;
void main(){ vec3 V = normalize(uOeil - vP), N = normalize(vN); float t = texture(uPlanche, vU).r; 
  vec3 c = eclaire(vP, N, V, vec3(.010, .015, .0145), .22, .05) * .4 + vD.x * uVerre * lueur(vQ.y + .5) * (1. - t) + vec3(.80, .98, .94) * t * mix(1.05, mix(.60, 1.15, vD.x), vD.y); sortie = vec4(c * uVoir, mix(t, 1., uVerre) * uVoir); }`;

// sol en résine sombre : il reflète les voyants et le cœur
export const SOL = COMMUN + TETE + /* glsl */`
void main(){ vec3 V = normalize(uOeil - vP), N = vec3(0., 1., 0.); float r = length(vP.xz), k = gradin(r - .001), ang = atan(vP.x, -vP.z);
  float d = length(uOeil - vP); vec2 q = vP.xz / 1.2, fw = fwidth(q); vec2 j = abs(fract(q) - .5); float joint = max(smoothstep(.5 - .003 - fw.x, .5 - .001, j.x), smoothstep(.5 - .003 - fw.y, .5 - .001, j.y)) * clamp(1. - max(fw.x, fw.y) * 14., 0., 1.);
  float usure = doux(vP.xz * 1.3) * .6 + doux(vP.xz * 5.1) * .4, dal = hasard(floor(q)); float rug = .055 + usure * .10 + dal * .03;
  // ondulation très légère de la résine
  float on = clamp(1. - d / 60., .15, 1.); N = normalize(vec3((doux(vP.xz * 3.1) - .5) * .018 * on + (dal - .5) * .006, 1., (doux(vP.xz * 3.1 + 17.) - .5) * .018 * on + (hasard(floor(q) + 7.) - .5) * .006));
  float F = uF0 + k * PAS, devant = F - r, derriere = k < .5 ? 9. : r - (F - PAS + PB + .05), ombre = (1. - .72 * exp(-max(devant, 0.) * 4.5)) * (1. - .5 * exp(-max(derriere, 0.) * 5.));
  // dalles perforées devant les baies, comme dans une vraie salle : c'est par là que passe l'air froid
  float perc = 0.; if (k < GR - .5 && devant < 2.2 && devant > .15 && dal > .58) { vec2 t = fract(q) - .5; float cadre = step(max(abs(t.x), abs(t.y)), .44); vec2 g = vP.xz / .075; float fg = length(fwidth(g)); perc = cadre * mix(smoothstep(.34 + fg * .6, .34 - fg * .6, length(fract(g) - .5)), .34, smoothstep(.4, 1.2, fg)); }
  vec3 alb = mix(vec3(.012, .019, .0185), vec3(.020, .029, .0275), usure) * (1. - joint * .6) * (.86 + .28 * dal) * (1. - .85 * perc); vec3 c = eclaire(vP, N, V, alb, .5, .02) * ombre;
  vec3 R = reflect(-V, N); R.y = abs(R.y); float fr = mix(.20, 1., pow(1. - max(V.y, 0.), 4.)) * (1. - joint * .45) * (1. - .8 * perc); vec3 re = uBrume * .35 * (1. - R.y);
  float A = dot(R.xz, R.xz), B = dot(vP.xz, R.xz); bool touche = false;
  float C0 = dot(vP.xz, vP.xz) - RC * RC, D0 = B * B - A * C0; if (D0 > 0. && B < 0.) { float t = (-B - sqrt(D0)) / A; vec3 h = vP + R * t; bool libre = k < .5; if (!libre) { float b = uF0 + (k - 1.) * PAS + PB, tb = (r - b) / max(sqrt(A), .01); libre = vP.y + R.y * tb > (k - 1.) * MARCHE + HB; } if (libre && h.y < YC1 + 1.) { float a = atan(h.x, -h.z); vec3 e = vec3(0.); for (int i = -2; i <= 2; i++) e += coeur(a, h.y + float(i) * rug * t * .09, rug * t * .10, .08 + rug * t * .5) * (i == 0 ? .3 : abs(i) == 1 ? .22 : .13); re += e * (h.y > YC0 ? 1. : 0.) + uCoeur * .2 * exp(-max(h.y - YC1, 0.)); touche = true; } }
  if (!touche && uVoute > .5 && R.y > .02) { float t = (12.3 - vP.y) / R.y, l = length(vP.xz + R.xz * t), g = .16 + rug * t * .35; re += vec3(.50, .92, .80) * 1.5 * exp(-pow((l - 8.5) / g, 2.)) * min(1., .22 / g); }
  if (!touche) { float C1 = dot(vP.xz, vP.xz) - F * F, D1 = B * B - A * C1; if (D1 > 0. && C1 < 0.) { float t = (-B + sqrt(D1)) / A; vec3 h = vP + R * t; re += facade(k, atan(h.x, -h.z), h.y - k * MARCHE, .02 + rug * t * .42) * 1.05 * mix(1., mix(.27, 1.6, zone(h.xz * .97)), uSel); } }
  c += re * fr;
  sortie = vec4(c, 1.); }`;

export const COEUR = COMMUN + TETE + /* glsl */`
void main(){ vec3 V = normalize(uOeil - vP), N = normalize(vN); float a = atan(vP.x, -vP.z), fw = fwidth(a);
  if (N.y > .5) { float r = length(vP.xz) / RC, n = 72., s = a / (2.*PI) * n, e = min(fwidth(r) * n * .5 / max(r, .05), 1.), d = abs(fract(s) - .5), fil = mix(1.75 * exp(-d * d * 75.), .36, clamp(e * 1.5 - .35, 0., 1.)), v = .55 + .45 * sin(floor(s) * 2.4) * sin(floor(s) * .37 + 1.);
    vec3 t = uCoeur * (.03 + .5 * exp(-abs(r - .30) * 9.) + fil * v * smoothstep(.27, .34, r) * (2.6 * exp(-(r - .3) * 4.2) + 1.5 * smoothstep(.72, 1., r)) + 2.0 * exp(-pow((r - .97) / .014, 2.)) + 1.1 * exp(-pow((r - .64) / .008, 2.))) + vec3(1., .60, .36) * (3.4 * exp(-pow((r - .27) / .016, 2.)) + .55 * smoothstep(.27, .0, r)); sortie = vec4(t * mix(1., .75, uSel), 1.); return; }
  vec3 c = coeur(a, vP.y, 0., fw > 1. ? .1 : fw / (2.*PI) * 132.) + uCoeur * 1.1 * pow(1. - abs(dot(N, V)), 3.); c *= mix(1., .7, uSel); sortie = vec4(c, 1.); }`;

// toit et dos d'une baie : les mêmes voyants, vus d'en haut et de derrière
export const GRILLE = COMMUN + TETE + /* glsl */`
void main(){ vec3 N = normalize(vN), V = normalize(uOeil - vP);
  if (vI.z > 1.5) { vec2 p = vec2(abs(vL.x) - .27, vL.z); float d = length(p), fw = fwidth(d), an = atan(p.y, p.x) + vI.x, pale = smoothstep(.1, .5, abs(fract(an / (2.*PI) * 7. + d * 1.6) - .5)) * step(d, .205) * step(.05, d); vec3 c = eclaire(vP, N, V, mix(vec3(.016, .024, .023), vec3(.004, .006, .006), step(d, .215)) + pale * vec3(.022, .032, .031), .38, .06); float e = max(.006, fw); c += vec3(.05, .42, .34) * vI.w * exp(-pow((d - .222) / e, 2.)) * .006 / e * mix(1., .45, uSel); sortie = vec4(c, 1.); return; }
  int b = int(vI.x + .5); vec4 e = texelFetch(uEtat, ivec2(b, 0), 0); float toit = vI.z, q = (toit > .5 ? (.5 - vL.z / .80) : (HAUT - vL.y) / (HAUT - BAS)) * e.y - e.z, n = floor(q), x = toit > .5 ? vL.x : -vL.x; vec3 c = eclaire(vP, N, V, vec3(.020, .030, .029), .4, .06);
  float fq = fwidth(q), fx0 = fwidth(x); float moi = step(abs(vI.y - uZi), .5), lum = mix(1., mix(.27, 1.55, moi), uSel); vec3 em = vec3(0.), fi = vec3(0.);
  for (float i = -1.; i <= 1.; i++) { float m = n + i; if (m < 0. || m >= e.w) continue; vec4 st = texelFetch(uEtat, ivec2(b, int(m) + 1), 0); float w = smoothstep(.34 + fq, .34 - fq, abs(q - m - .5)), lg = part(x, st.b, .006 + fx0 * .7) * step(.5, st.r); em += mix(vec3(.010, .030, .027) * (1. + 1.5 * uVeille), uCoul[int(st.r + .5)] * (toit > .5 ? 1.25 : .62) * st.g, lg) * w; fi += FIL * st.a * 3.2 * w * smoothstep(.04 + fx0, .04, abs(x + .49)); }
  float la = abs(fract(x / .030) - .5), fx = fwidth(x / .030), dq = abs(q - n - .5), pres = smoothstep(16., 4., length(uOeil - vP)); em *= mix(smoothstep(.34 + fx, .34 - fx, la), .72, smoothstep(.3, 1., fx)) * mix(1.05, .30 + 1.5 * exp(-dq * dq * 46.), pres) * smoothstep(.505, .50 - fwidth(x), abs(x)); c += em * lum + fi;
  sortie = vec4(c, 1.); }`;

// enseignes des zones : des lettres de lumière qui se tournent vers celui qui regarde, jamais plus petites que uMini pixels
export const ENSEIGNE_V = /* glsl */`
precision highp float; in vec4 iPos; in vec4 iInfo; in vec4 iDim; out vec2 vU, vQ; flat out float vZ; uniform float uMini, uHaut, uSel, uZi; uniform vec3 uOeil;
void main(){ vec3 w = vec3(sin(iPos.x) * iPos.y, iPos.z, -cos(iPos.x) * iPos.y); vec4 v = viewMatrix * vec4(w, 1.); float moi = step(abs(iPos.w - uZi), .5) * uSel, px = projectionMatrix[1][1] * uHaut * .5 / max(-v.z, .1); float e = clamp(uMini * (1. + .18 * moi) / px, .30, .95); v.xy += vec2(position.x, position.y + .5 + iDim.z) * iDim.xy * e;
  vU = iInfo.xy + vec2(position.x + .5, .5 - position.y) * iInfo.zw; vQ = position.xy; vZ = iPos.w; gl_Position = projectionMatrix * v; }`;
export const ENSEIGNE_F = /* glsl */`
precision highp float; uniform sampler2D uTitres; uniform float uSel, uZi, uLettres; in vec2 vU, vQ; flat in float vZ; out vec4 sortie;
void main(){ float t = texture(uTitres, vU).r, f = textureLod(uTitres, vU, 4.).r, moi = step(abs(vZ - uZi), .5); float l = mix(1.15, mix(.42, 2.3, moi), uSel) * uLettres; sortie = vec4(vec3(.74, 1., .93) * t * l, clamp(max(t, f * 1.5), 0., .86) * uLettres); }`;

// noms des épreuves, en lettres posées au sol autour du cœur. Elles restent droites pour celui qui regarde.
export const SOLTXT_V = /* glsl */`
precision highp float; in vec4 iPos; in vec4 iInfo; in vec2 iDim; out vec2 vU; out float vF; uniform vec3 uOeil;
void main(){ vec2 f = -normalize(uOeil.xz), d = vec2(-f.y, f.x), c = vec2(sin(iPos.x), -cos(iPos.x)) * iPos.y + d * position.x * iDim.x + f * position.y * iDim.y; vF = iPos.w; vU = iInfo.xy + vec2(position.x + .5, .5 - position.y) * iInfo.zw; gl_Position = projectionMatrix * viewMatrix * vec4(c.x, .012, c.y, 1.); }`;
export const SOLTXT_F = /* glsl */`
precision highp float; uniform sampler2D uTitres; uniform float uLettres, uSel; in vec2 vU; in float vF; out vec4 sortie; void main(){ float t = texture(uTitres, vU).r; sortie = vec4(vec3(.42, .95, .84) * t * vF * .62 * uLettres * mix(1., .6, uSel), t * vF * .5 * uLettres); }`;

// la fibre : blanc chaud, pour ne jamais la confondre avec « à revoir ». couleur.x = position le long du fil
export const FIBRE = COMMUN + TETE + /* glsl */`
uniform float uFil; void main(){ float d = uFil - vC.x, p = (uT - vC.x) * 22.; if (d < 0.) discard; vec3 N = normalize(vN), V = normalize(uOeil - vP); sortie = vec4(FIL * (1.5 + 1.9 * max(dot(N, V), 0.) + 9. * exp(-d * 34.) * step(uFil, .999) + 7. * exp(-p * p)), 1.); }`;
// halo de la fibre sur le sol et sur les baies. couleur = (travers, force, position)
export const HALO = COMMUN + TETE + /* glsl */`
uniform float uFil; void main(){ float u = vC.x; if (vC.z > uFil) discard; sortie = vec4(vec3(1., .56, .28) * (.13 * exp(-u * u * 7.) + .24 * exp(-u * u * 60.)) * smoothstep(1., .75, abs(u)) * vC.y, 0.); }`;

// la brume, calculée à part et en petit : la lumière des voyants et du cœur se voit dans l'air
export const BRUME = COMMUN + /* glsl */`
uniform sampler2D uProf; uniform mat4 uInv; uniform float uPas; in vec2 u;
void main(){ float z = texture(uProf, u).r; vec4 q = uInv * vec4(u * 2. - 1., z * 2. - 1., 1.); vec3 ro = uOeil, d = q.xyz / q.w - ro; float L = length(d); vec3 rd = d / L; L = min(L, 90.); float t0 = 0., t1 = L;
  if (abs(rd.y) > 1e-4) { float a = (11. - ro.y) / rd.y; if (ro.y > 11.) t0 = clamp(a, 0., L); else if (rd.y > 0.) t1 = min(L, a); }
  float pas = (t1 - t0) / uPas, j = bruit(gl_FragCoord.xy); vec3 s = vec3(0.); float tr = 1.; vec3 air = uBrume;
  for (float i = 0.; i < uPas; i++) { vec3 p = ro + rd * (t0 + (i + j) * pas); float r = length(p.xz), h = max(0., p.y - gradin(r) * MARCHE), v = exp(-h * .55);
    vec3 e = carte(p.xz, 4.6) * v * 1.15 + air * (exp(-h * .3) * .8 + .2); if (uSel > .001) { float z = zone(p.xz); e = e * mix(1., mix(.4, 1.5, z), uSel) + vec3(.10, .46, .38) * z * uSel * smoothstep(7.5, 0., h) * .85 * uLettres; } s += e * tr * pas * uDens; tr *= exp(-pas * uDens); }
  vec3 k = ro - vec3(0., 4.4, 0.); float b = dot(rd, k), h = sqrt(max(dot(k, k) - b * b, .6)); float I = (atan((t1 + b) / h) - atan((t0 + b) / h)) / h; s += uCoeur * I * uDens * 2.5 * mix(1., .6, uSel);
  sortie = vec4(s, tr); }`;
