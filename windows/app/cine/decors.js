'use strict';
/* Décors : ciel, montagnes, terrain, forêts. Chaque lieu rend une fonction `sol(x, z)` : la hauteur du terrain, pour les pas et les objets. */

const bruit2 = (() => { const t = new Float32Array(65536), h = des(1948); for (let i = 0; i < 65536; i++) t[i] = h();
  return (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), k = (a, b) => t[((a & 255) << 8) | (b & 255)]; return mele(mele(k(i, j), k(i + 1, j), u), mele(k(i, j + 1), k(i + 1, j + 1), u), v); }; })();
const relief = (x, y, o = 4) => { let s = 0, a = .5; for (let i = 0; i < o; i++) { s += a * bruit2(x, y); x = x * 2.03 + 17.1; y = y * 2.03 + 9.7; a *= .5; } return s; };

/** Trois dessins calculés point par point : le tapis boukhara de Lahore (genre 23), la frise peinte des cruches (24), les carreaux d'un khes noué en baluchon (25, `uv` : la place sur la toile). */
const GLSL_MOTIFS = `
vec3 boukhara(vec2 q) {
  const vec3 R = vec3(.175, .012, .011), N = vec3(.008, .016, .040), I = vec3(.56, .43, .25), O = vec3(.36, .15, .030); vec2 a = vec2(.6, .9) - abs(q); float b = min(a.x, a.y), s = a.x < a.y ? q.y : q.x;
  if (b < .022) return R * .55; if (b < .029 || b > .052 && b < .059 || b > .150 && b < .157 || b > .176 && b < .182) return I;
  if (b < .052) return b - .030 < abs(fract(s * 22.) - .5) * .040 ? N : O;
  if (b < .150) { float t = (fract(s / .105 + .5) - .5) * .105, v = b - .1045, d = abs(t) + abs(v), u = (fract(s / .105) - .5) * .105; return d < .010 ? I : d < .021 ? R * 1.3 : d < .031 ? O : d < .036 ? I : abs(u) + abs(abs(v) - .024) * 1.2 < .010 ? R * 1.6 : N; }
  if (b < .176) return fract((s + b) * 38.) < .5 ? O : N;
  vec2 p = vec2(mod(q.x, .209) - .1045, mod(q.y + .10255, .2051) - .10255), e = abs(p) / vec2(.084, .068), m = vec2(.1045, .10255) - abs(p); float d = max(max(e.x, e.y), (e.x + e.y) * .70), k = m.x / .038 + m.y / .032; bool c = p.x * p.y > 0.;
  if (d < 1.) return d > .91 ? N : d > .83 ? I : d < .40 ? (d > .33 ? N : e.x + e.y < .15 ? I : c ? O : R * 1.5) : abs(e.x - .56) + abs(e.y - .50) < .11 ? (c ? I : N) : c ? R * 1.35 : O;
  return k < 1. ? (k > .76 ? N : k > .50 ? I : k > .24 ? R * 1.5 : N) : min(abs(p.x), abs(p.y)) < .0021 ? N : R;
}
vec3 motifTapis(vec2 q) { vec2 x = dFdx(q), y = dFdy(q); float f = max(length(x), length(y)); vec3 c = (boukhara(q + x * .375 + y * .125) + boukhara(q - x * .125 + y * .375) + boukhara(q - x * .375 - y * .125) + boukhara(q + x * .125 - y * .375)) * .25; return mix(c, vec3(.170, .060, .032), smoothstep(.02, .07, f)); }
vec3 motifCruche(vec3 p, vec3 t, float use) {
  float y = p.y, a = atan(p.x, p.z) / 6.2832, w = fwidth(y) + .0008, z = abs(fract(a * 14.) - .5) * 2., v = (y - .2100) / .0480, bande = smoothstep(-.02, .02, v) * smoothstep(1.02, .98, v), brun = 0.;
  #define TRAIT(h, e) (1. - smoothstep(e, e + w, abs(y - (h))))
  t = mix(t, vec3(.56, .42, .26), use * max(bande, max(TRAIT(.1500, .0022), TRAIT(.3770, .0060)))); brun = max(max(TRAIT(.2620, .0030), TRAIT(.2055, .0030)), max(TRAIT(.1750 + .0095 * sin(a * 6.2832 * 14.), .0026), bande * smoothstep(-.07, .07, z - v - .10)));
  brun = max(brun, bande * (1. - smoothstep(.050, .075, length(vec2((fract(a * 14.) - .5) * 1.0, (v - .72) * .62))))); return mix(t, vec3(.045, .017, .010), brun * use);
}
vec3 motifKhes(vec2 u, vec3 t, float h) {
  vec2 k = u * 17., w = fwidth(k) + .03, g = abs(fract(k) - .5), a = 1. - smoothstep(vec2(.12), vec2(.12) + w, g), b = 1. - smoothstep(vec2(.022), vec2(.022) + w, abs(g - .25)); vec3 c = h < .30 ? vec3(.23, .030, .022) : h < .55 ? vec3(.022, .050, .125) : h < .78 ? vec3(.030, .085, .050) : vec3(.13, .055, .022);
  return mix(t, c * (.55 + t), clamp((a.x + a.y) * .40 + (b.x + b.y) * .34, 0., .84));
}`;

/** Matière de décor : pierre, bois, brique, feuillage, neige posée sur ce qui regarde le ciel. Le genre écrit sur chaque point choisit la photo.
    `roche` : la photo des pierres (un rocher n'est pas un mur). Le bois lit le sens de son fil dans `uv` (voir `coderFil`), et sa planche dans `genre.z` (voir `fibres`). */
function matiereDecor(U, { neige = 1, instance = false, rugosite = .92, roche = 'pierre', tailleRoche = null } = {}) {
  const m = new THREE.MeshStandardMaterial({ roughness: rugosite, metalness: 0, side: THREE.DoubleSide, alphaToCoverage: true }), leger = Cine.leger; Object.assign(m.userData, { decor: true, roche, neige });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, { uManteau: { value: neige }, uRoche: { value: new THREE.Vector2(Textures.NOMS.indexOf(roche), tailleRoche || (roche === 'falaise' ? 2.6 : 2.2)) } }); m.userData.s = s;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute vec4 teinte; attribute vec3 genre; varying vec4 vTeinte; varying vec3 vGenre; varying vec3 vRepos, vPm, vNr; varying vec2 vTete; varying float vAlea; uniform float uTemps; uniform vec3 uVent;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
vTeinte = teinte; vGenre = genre; vRepos = position; vTete = uv; vAlea = 0.; float instX = 0.; mat3 mE = mat3(modelMatrix);
#ifdef USE_INSTANCING
instX = (instanceMatrix[3].x * uVent.x + instanceMatrix[3].z * uVent.z) * -1.2; mE = mE * mat3(instanceMatrix);
vAlea = fract(sin(dot(instanceMatrix[3].xz, vec2(12.9898, 78.233))) * 43758.5453);
#endif
{ vec3 ec = vec3(length(mE[0]), length(mE[1]), length(mE[2])); vPm = position * ec; vNr = normal / ec; }
{ float so = genre.y / 255.; float h = max(position.y, 0.); if (genre.x > 7.5 && genre.x < 8.5 || genre.x > 13.5 && genre.x < 14.5 || so > .01 && genre.x < 12.5) { float t = uTemps * 1.1 + vAlea * 31.; transformed.xz += uVent.xz * (.0045 * h * (sin(t) + .4 * sin(t * 2.7 + h)) + so * .05 * sin(uTemps * 6. + position.x * 3. + position.y * 4. + vAlea * 9.)); } if (genre.x > 14.5 && genre.x < 15.5) transformed.xz += uVent.xz * uv.y * uv.y * (.22 + .16 * sin(uTemps * 2.3 + vAlea * 40. + instX) + .06 * sin(uTemps * 5.7 + vAlea * 90.)); }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec4 vTeinte; varying vec3 vGenre; varying vec3 vRepos, vPm, vNr; varying vec2 vTete; varying float vAlea; uniform vec3 uCiel, uSol; uniform float uManteau, uNeige, uVitres; uniform vec2 uRoche; uniform highp sampler2DArray uFeuC, uFeuN; ${GLSL_BRUIT}${GLSL_TEXTURES}${GLSL_MOTIFS}`)
      .replace('#include <opaque_fragment>', 'if (gJete) discard;\n#include <opaque_fragment>') /* un point ne se jette qu'à la fin, sinon ses voisins lisent une pente fausse */
      .replace('#include <map_fragment>', `
bool gJete = false; float ge = floor(vGenre.x + .5), ao = vTeinte.a; vec3 teint = pow(max(vTeinte.rgb, 0.) * 1.6, vec3(2.2)); bool feuille = abs(ge - 8.) < .5, bois = abs(ge - 7.) < .5, blanc = abs(ge - 10.) < .5, metal = abs(ge - 3.) < .5, peint = abs(ge - 21.) < .5, verre = abs(ge - 5.) < .5, brique = abs(ge - 11.) < .5, enduit = abs(ge - 12.) < .5, lumiere = abs(ge - 13.) < .5, feuillu = abs(ge - 14.) < .5, herbes = abs(ge - 15.) < .5, tapis = abs(ge - 23.) < .5, cruche = abs(ge - 24.) < .5, khes = abs(ge - 25.) < .5, etoffe = ge > .5 && ge < 1.5 || ge > 5.5 && ge < 6.5 || tapis || khes, cuirD = ge > 1.5 && ge < 2.5, marbre = abs(ge - 17.) < .5, platre = abs(ge - 22.) < .5 || cruche; if (tapis) teint = motifTapis(vRepos.xz); if (khes) teint = motifKhes(vTete, teint, vAlea);
vec3 nR = normalize(vNr + vec3(0., 0., 1e-6)), aM = vPm + vAlea * vec3(7.3, 3.1, 5.7), pG = vPm; float gros = bruit3(vRepos * 1.7 + vAlea * 40.), rug = roughness, rouille = 0.; Mat M = Mat(vec3(1.), .5, vec3(0.));
if (feuille || feuillu || herbes) {
  bool grain = herbes && vGenre.y > 100.; float co = feuille ? 0. : feuillu ? 1. : grain ? 3. : 2.; vec2 q = vTete; if (feuillu) { float an = floor(fract(vAlea * 7.) * 4.) * 1.5708; q -= .5; q = mat2(cos(an), sin(an), -sin(an), cos(an)) * q + .5; } else if (vAlea > .5) q.x = 1. - q.x; vec2 qi = vec2(q.x, 1. - q.y), dx = dFdx(qi), dy = dFdy(qi);
  vec4 F = textureGrad(uFeuC, vec3(qi, co), dx, dy), R = textureGrad(uFeuN, vec3(qi, co), dx, dy); float lod = .5 * log2(max(dot(dx, dx), dot(dy, dy)) * 1048576. + 1e-6), al = F.a * (1. + max(0., lod - 1.) * .22); al = (al - .42) / max(fwidth(al), .02) + .5; diffuseColor.a = clamp(al, 0., 1.); if (al < .04) gJete = true;
  teint *= F.rgb * 2.2 * (.86 + .5 * (vAlea - .5)) * (feuillu ? .8 + .4 * hache2(floor(vec2(gros * 9., vAlea * 31.))) : 1.); if (herbes) teint *= .55 + .55 * vTete.y; M.g = vec3(pentes(R.rgb).xy * .7, 0.); M.h = R.b; pG = vec3(qi * (feuille ? 1.4 : .9), 0.);
} else if (!verre && !lumiere) {
  int mt = int(uRoche.x + .5); float ta = uRoche.y; vec3 P = aM, N = nR;
  if (brique) { mt = M_BRIQUE; ta = 1.2; P = vPm; } else if (enduit || platre) { mt = M_TORCHIS; ta = platre ? 3.4 : 2.; } else if (etoffe || cuirD) { mt = M_BACHE; ta = .6; } else if (metal || peint) { mt = M_TOLE; ta = peint ? 2.2 : 1.1; } else if (blanc) { mt = M_NEIGE; ta = 2.; } else if (ge > 15.5) { mt = ge < 16.5 ? M_ECORCE : ge < 17.5 ? M_MARBRE : ge < 18.5 ? M_TERRE : ge < 19.5 ? M_FALAISE : M_GRAVIER; ta = ge < 16.5 ? .9 : ge < 17.5 ? 1.5 : ge < 18.5 ? 1.5 : ge < 19.5 ? 2.6 : 1.; }
  if (bois) { mt = M_BOIS; ta = .9; vec2 e = vTete * 2. - 1.; vec3 fil = vec3(e, 1. - abs(e.x) - abs(e.y)); if (fil.z < 0.) fil.xy = (1. - abs(fil.yx)) * vec2(fil.x < 0. ? -1. : 1., fil.y < 0. ? -1. : 1.); fil = normalize(fil + 1e-5); vec3 e1 = normalize(cross(fil, abs(fil.y) < .9 ? vec3(0., 1., 0.) : vec3(1., 0., 0.))), e2 = cross(e1, fil); float pl = hache2(vGenre.z > .5 ? vec2(floor(vGenre.z + .5), floor(vAlea * 17.) + 40.) : floor(vec2(dot(vTeinte.rgb, vec3(151., 211., 97.)), vAlea * 17.))); P = vec3(dot(aM, e1) + pl * 3., dot(aM, fil) + pl * 5., dot(aM, e2)); N = vec3(dot(nR, e1), dot(nR, fil), dot(nR, e2)); M = tirer3(mt, P, N, ta); M.g = e1 * M.g.x + fil * M.g.y + e2 * M.g.z; }
  else M = tirer3(mt, P, N, ta);
  float force = platre ? .30 : brique ? .9 : bois ? .55 : marbre ? .06 : metal ? .5 : peint ? .35 : etoffe ? .8 : 1.; M.g *= force;
  if (peint) { float ro = smoothstep(.20, .60, M.c.r - M.c.b) * smoothstep(.42, .70, gros); teint = mix(teint * (.80 + .20 * M.c) * (.88 + .24 * gros), vec3(.13, .050, .022), ro * .7); } else if (metal) { rouille = smoothstep(.10, .45, M.c.r - M.c.b); teint = mix(teint * (.75 + .25 * M.c), vec3(.16, .060, .026) * (.7 + .6 * M.h), rouille * .85); } else teint *= mix(vec3(1.), M.c, brique ? .92 : bois ? .85 : etoffe ? .8 : marbre ? .10 : platre ? .30 : 1.) * (marbre ? 1. : platre ? .92 + .16 * gros : .80 + .40 * gros);
  if (cruche) teint = motifCruche(vRepos, teint, .55 + .40 * smoothstep(.2, .7, M.h)); if (tapis) teint *= .80 + .40 * bruit3(vec3(3., 5., vRepos.z * 9.));
  if (enduit) { float t = bruit3(vPm * vec3(.9, .35, .9) + 5.); teint = mix(teint, vec3(.20, .135, .085), smoothstep(.60, .85, bruit3(vPm * .55 + 9.) + (.5 - M.h) * .35) * .55) * (.82 + .30 * t); }
  ao *= mix(.62, 1., smoothstep(.12, .55, M.h)); rug = metal ? mix(.40 + .2 * gros, .9, rouille) : bois ? .74 - .12 * M.h : brique ? .90 : marbre ? .28 : peint ? .52 + .25 * gros : rug;
} else M.h = .5;
diffuseColor.rgb = teint;`)
      .replace('#include <color_fragment>', `#ifdef USE_INSTANCING_COLOR
diffuseColor.rgb *= vColor.rgb;
#endif`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = verre ? .06 : rug;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = metal ? .85 * (1. - rouille) : 0.;')
      .replace('#include <normal_fragment_maps>', `vec3 nM = inverseTransformDirection(normal, viewMatrix); float haut = nM.y; if (feuille) haut = abs(haut);
if (uManteau > 0. && !blanc && !lumiere) { float ne = smoothstep(1.02 - uManteau * .62, 1.24 - uManteau * .62, haut + (gros - .5) * .40 + (.5 - M.h) * (feuille ? -.9 : .42)); if (feuille) ne = smoothstep(.50, .84, M.h * .85 + (gros - .5) * .8 + (vAlea - .5) * .2) * smoothstep(.15, .55, haut) * uManteau * .92;
  if (ne > .004) { if (!feuille && !feuillu && !herbes) { Mat S = tirer3(M_NEIGE, aM, vec3(0., 1., 0.), 1.7); M.g = mix(M.g, S.g, ne); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.78, .85, .96) * mix(vec3(1.), S.c, .7), ne); } else diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.78, .85, .96), ne); ao = mix(ao, 1., ne * .35); roughnessFactor = mix(roughnessFactor, .9, ne); metalnessFactor *= 1. - ne; } }
if (!verre && !lumiere) normal = bosseG(-vViewPosition, normal, M.g, pG);`)
      .replace('#include <aomap_fragment>', `{ vec3 V = normalize(vViewPosition); float F = pow(1. - saturate(dot(normal, V)), 5.); reflectedLight.indirectDiffuse *= ao; reflectedLight.directDiffuse *= .4 + .6 * ao; if (metal || verre || roughnessFactor < .3) reflectedLight.indirectSpecular += mix(uSol, uCiel, smoothstep(-.3, .6, inverseTransformDirection(reflect(-V, normal), viewMatrix).y)) * (metal ? diffuseColor.rgb * 2. * (1. - rouille) : vec3(.05 + .9 * F)) * ao; if (feuillu || herbes || feuille) { float tr = pow(saturate(dot(-V, directionalLights[0].direction)), 3.); reflectedLight.directDiffuse += diffuseColor.rgb * directionalLights[0].color * (.08 + .35 * tr) * (feuille ? .5 : 1.) * ao; } if (lumiere) { totalEmissiveRadiance += mix(vec3(.004, .006, .010), teint * 3.2 * (.6 + .4 * hache2(floor(vRepos.xy * .7) + vAlea)), uVitres); reflectedLight.directDiffuse *= 0.; reflectedLight.indirectDiffuse *= 0.; } }`);
  };
  m.customProgramCacheKey = () => 'decor' + (leger ? 'l' : ''); return m;
}

/** Le sol : terre, herbe, galets, roche sur les pentes, neige qui se loge d'abord dans les creux. */
function matiereSol(U, { neige = 1, terre = '#4a4034', herbe = '#5a5a34', chemin = null, grave = null, litiere = 0 } = {}) {
  const m = new THREE.MeshStandardMaterial({ roughness: .9, metalness: 0 }), leger = Cine.leger, u = m.userData.u = { uManteau: { value: neige }, uTerre: { value: new THREE.Color(terre) }, uHerbe: { value: new THREE.Color(herbe) }, uChemin: { value: chemin || new THREE.Vector4(0, 0, 0, 0) }, uBlanc: { value: new THREE.Vector3(0, 0, 0) }, uGrave: { value: new THREE.Vector2(...(grave || [-999, -998])) }, uLitiere: { value: litiere } };
  m.userData.couches = () => ['falaise', 'neige', 'terre', ...(u.uManteau.value < .99 ? ['herbe'] : []), ...(grave ? ['gravier'] : []), ...(litiere ? ['feuilles'] : [])];
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, u); m.userData.s = s;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vM, vNm;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvM = position; vNm = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vM, vNm; uniform float uManteau, uTemps, uLitiere; uniform vec3 uTerre, uHerbe; uniform vec4 uChemin; uniform vec3 uBlanc; uniform vec2 uGrave; ${GLSL_BRUIT}${GLSL_TEXTURES}`)
      .replace('#include <map_fragment>', `float d = length(vViewPosition), em0 = max(length(dFdx(vM)), length(dFdy(vM))), g1 = mix(.5, bruit3(vM * vec3(.9, .9, 2.6)), 1. - smoothstep(.45, 1.3, em0)), g2 = mix(.5, bruit3(vM * vec3(4., 4., 9.)), 1. - smoothstep(.09, .28, em0)), va = bruit3(vec3(vM.xz * .16, 8.)), vb = bruit3(vec3(vM.xz * .045, 3.)), rug = .92; vec3 nG0 = normalize(vNm + vec3(0., 1e-6, 0.));
Mat M = Mat(vec3(.1), .5, vec3(0.)); if (uManteau < .99) { M = tirerSol(M_TERRE, vM.xz, 1.7, va); M.c *= uTerre * (.78 + .30 * g2 + .24 * vb); }
float wH = smoothstep(.35, .7, bruit3(vM * .35 + 7.)); if (uChemin.w > 0.) wH *= smoothstep(uChemin.w * .55, uChemin.w, abs(vM.x * uChemin.x + vM.z * uChemin.y + uChemin.z + (g1 - .5) * .8));
if (wH > .004 && uManteau < .99) { Mat H = tirerSol(M_HERBE, vM.xz, 2.1, vb); H.c *= uHerbe * (.80 + .34 * g1 + .2 * g2); H.g *= .9; M = melangeH(M, H, wH); }
if (uLitiere > 0.) { float w = uLitiere * smoothstep(.30, .62, bruit3(vM * .42 + 19.)); if (w > .004) { Mat L = tirerSol(M_FEUILLES, vM.xz, 1.5, va); L.c *= vec3(.20, .098, .040) * (.8 + .5 * g2); M = melangeH(M, L, w); } }
if (uGrave.x > -900.) { float w = 1. - smoothstep(uGrave.x, uGrave.y, vM.y + (g1 - .5) * .7); if (w > .004) { Mat L = tirerSol(M_GRAVIER, vM.xz, 1.1, va); float mo = 1. - smoothstep(uGrave.x - .1, uGrave.x + .35, vM.y); L.c *= vec3(.155, .142, .122) * mix(1., .48, mo); M = melangeH(M, L, w); rug = mix(rug, mix(.80, .30, mo), w); } }
float ne = clamp(uManteau * 1.4 - .4 + (bruit3(vM * .8) - .5) * 1.2 * (1. - uManteau) + (.5 - M.h) * .55 * (1. - uManteau), 0., 1.); ne = uManteau > .99 ? 1. : smoothstep(.22, .62, ne) * step(.01, uManteau);
float st = bruit3(vec3(vM.x * .10 + 3., vM.y * .85 + vM.x * .24 + vM.z * .15, vM.z * .10)), st2 = bruit3(vec3(vM.x * .55, vM.y * 3.6 + vM.z * .5, vM.z * .55)), ro = smoothstep(.24, .40, 1. - nG0.y + (st - .5) * .55 + (st2 - .5) * .22 + (g1 - .5) * .26); if (uBlanc.z > 0.) ro *= smoothstep(uBlanc.z * .7, uBlanc.z, distance(vM.xz, uBlanc.xy));
if (ne > .004) { Mat S, S2; if (uBlanc.z > 0.) { S = tirer3(M_NEIGE, vM, nG0, 2.3); S2 = tirer3(M_NEIGE, vM.zyx, nG0.zyx, 11.); } else { S = tirerSol(M_NEIGE, vM.xz, 2.3, va); S2 = tirerSol(M_NEIGE, vM.zx, 11., vb); } S.g = S.g * .75 * (1. - smoothstep(18., 60., d)) + S2.g.zyx * .55; S.c = vec3(.74, .81, .93) * mix(vec3(1.), S.c * S2.c, .75) * (.93 + .10 * g1); S.h = mix(S.h, 1., .25); if (ne > .995) M = S; else M = melangeH(M, S, ne); rug = mix(rug, .88, ne); }
if (ro > .004) { Mat R = tirer3(M_FALAISE, vM, nG0, 3.1), R2 = tirer3(M_FALAISE, vM.zyx + 3.7, nG0.zyx, 17.); float loin = smoothstep(14., 70., d); vec3 tr = mix(mix(uTerre * .62, vec3(.088, .096, .116), step(.5, uManteau)), mix(uTerre * 1.1, vec3(.135, .145, .170), step(.5, uManteau)), st2); R.c = tr * mix(R.c, vec3(1.), loin * .5) * mix(vec3(1.), R2.c, .35 + .5 * loin); R.g = R.g * (1. - loin * .8) + R2.g.zyx * (.35 + .8 * loin); R.h = R.h * .7 + R2.h * .3; float w = ro * .97; if (uManteau > .5) w = clamp(ro * 1.5 - .5 * smoothstep(.40, .15, R.h) - .55 * smoothstep(.62, .92, nG0.y + (R.h - .5) * .3), 0., 1.) ; M = melangeH(M, R, w); ne *= 1. - w; rug = mix(rug, .82, w); }
M.c *= mix(.62, 1., smoothstep(.10, .50, M.h)) + .06; diffuseColor.rgb = M.c;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = rug;')
      .replace('#include <normal_fragment_maps>', `vec3 nG = normal; normal = bosseG(-vViewPosition, normal, M.g, vM); normal = bosse(-vViewPosition, normal, g1 * .05 * (1. - smoothstep(.03, .10, em0)) + ro * st * .40 * (1. - smoothstep(.06, .22, em0)));
#if NUM_DIR_LIGHTS > 0
{ vec3 L = directionalLights[0].direction; normal = normalize(normal - L * max(0., dot(normal, L)) * smoothstep(.14, .0, dot(nG, L))); }
#endif
`)
      .replace('#include <aomap_fragment>', `{ vec3 c = floor(vM * 84.), cf = fract(vM * 84.) - .5; float e = hache(c) * step(dot(cf, cf), .16); vec3 V = normalize(vViewPosition); vec3 nn = normalize(vec3(hache(c + 3.), hache(c + 5.), hache(c + 9.)) - .5); float ec = pow(saturate(dot(nn, normalize(V + vec3(.2, .7, .1)))), 60.) * step(.80, e) * (1. - smoothstep(2., 9., d)) * ne;
  float cr = mix(.55, 1., smoothstep(.05, .55, M.h)); reflectedLight.indirectDiffuse *= cr;
  #if NUM_DIR_LIGHTS > 0
  reflectedLight.directSpecular += directionalLights[0].color * ec * 1.1; reflectedLight.indirectDiffuse += diffuseColor.rgb * directionalLights[0].color * .035 * ne;
  #endif
}`); if (leger) s.fragmentShader = '#define LEGER\n' + s.fragmentShader;
  };
  m.customProgramCacheKey = () => 'sol' + (leger ? 'l' : ''); return m;
}

/** Un trou creusé dans la neige, au centre (cx, cz) : des mailles fines en couronne à la place de celles du terrain `T`, des parois tassées à la main, des mottes sur le bord. `sol` : la forme voulue ; `R` : le rayon refait. */
function trouDeNeige(T, sol, { cx = 0, cz = 0, R = 3.6, bord = [.85, 2.25], na = 252, nr = 112, mottes = 90, graine = 5 } = {}) {
  const G = new THREE.Group(), g = new THREE.BufferGeometry(), p = new Float32Array((nr + 1) * (na + 1) * 3), I = [], r = i => { const u = i / nr; return u < .12 ? u / .12 * bord[0] : u < .82 ? mele(bord[0], bord[1], (u - .12) / .70) : mele(bord[1], R, (u - .82) / .18); };
  for (let i = 0, o = 0; i <= nr; i++) for (let j = 0; j <= na; j++, o += 3) { const a = j / na * 2 * Math.PI, x = cx + Math.sin(a) * r(i), z = cz + Math.cos(a) * r(i); p[o] = x; p[o + 1] = sol(x, z); p[o + 2] = z; if (i < nr && j < na) { const k = i * (na + 1) + j; I.push(k, k + na + 1, k + 1, k + 1, k + na + 1, k + na + 2); } }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setIndex(I); g.computeVertexNormals(); const N = g.attributes.normal, coudre = () => { for (let i = 0; i <= nr; i++) { const a = i * (na + 1), b = a + na, v = [N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)], l = Math.hypot(...v) || 1; N.setXYZ(a, v[0] / l, v[1] / l, v[2] / l); N.setXYZ(b, v[0] / l, v[1] / l, v[2] / l); } }; coudre();
  const M = N.array.slice(), b3 = (x, y, z, k) => bruit2(x * k + y * k * .73 + 5, z * k - y * k * .91 + 3) - .5; for (let i = 0; i < p.length; i += 3) { const x = p[i], y = p[i + 1], z = p[i + 2], w = doux(.10, .42, 1 - M[i + 1]), c = y * 5.2 + 1.3 * b3(x, y, z, 1.4), f = c - Math.floor(c), d = w * (.30 * b3(x, y, z, 2.1) + .13 * b3(x, y, z, 6.3) + .045 * b3(x, y, z, 17) + .035 * (doux(0, .2, f) - f)) + .030 * b3(x, 0, z, 5); p[i] += M[i] * d; p[i + 1] += M[i + 1] * d; p[i + 2] += M[i + 2] * d; } g.computeVertexNormals(); coudre();
  const m = new THREE.Mesh(g, T.material); m.receiveShadow = m.castShadow = true; m.frustumCulled = false; G.add(m);
  const q = T.geometry.attributes.position, J = T.geometry.index.array, K = [], dans = k => Math.hypot(q.getX(k) - cx, q.getZ(k) - cz) < R - .12; for (let i = 0; i < J.length; i += 3) if (!(dans(J[i]) && dans(J[i + 1]) && dans(J[i + 2]))) K.push(J[i], J[i + 1], J[i + 2]); T.geometry.setIndex(new THREE.BufferAttribute(new Uint32Array(K), 1));
  const h = des(graine), b = new THREE.IcosahedronGeometry(1, 4), B = b.attributes.position; for (let i = 0; i < B.count; i++) { const x = B.getX(i), y = B.getY(i), z = B.getZ(i), d = 1 + .55 * b3(x + 3, y, z + 1, 1.3) + .22 * b3(x + 9, y, z, 3.4); B.setXYZ(i, x * d, y * d * .74, z * d); } b.computeVertexNormals();
  { const L = new Map(), n = b.attributes.normal, c = i => [B.getX(i), B.getY(i), B.getZ(i)].map(x => Math.round(x * 1e4)).join(); for (let i = 0; i < B.count; i++) { const k = c(i), v = L.get(k) || [0, 0, 0]; v[0] += n.getX(i); v[1] += n.getY(i); v[2] += n.getZ(i); L.set(k, v); } for (let i = 0; i < B.count; i++) { const v = L.get(c(i)), l = Math.hypot(...v) || 1; n.setXYZ(i, v[0] / l, v[1] / l, v[2] / l); } }
  const F = new THREE.InstancedMesh(b, T.material, mottes), W = new THREE.Matrix4(), Q = new THREE.Quaternion(); for (let i = 0; i < mottes; i++) { const a = h() * 2 * Math.PI, fond = i % 6 === 0, u = fond ? .45 + .4 * h() : bord[1] * (.86 + .55 * h() * h()), t = (fond ? .03 : .04) + (fond ? .05 : .13) * h() ** 2.2, x = cx + Math.sin(a) * u, z = cz + Math.cos(a) * u; F.setMatrixAt(i, W.compose(new THREE.Vector3(x, sol(x, z) + t * .30, z), Q.setFromEuler(new THREE.Euler(h() * 1.2 - .6, h() * 6.3, h() * 1.2 - .6)), new THREE.Vector3(t * (.8 + .6 * h()), t, t * (.8 + .5 * h())))); } F.castShadow = F.receiveShadow = true; F.frustumCulled = false; G.add(F); return G;
}

/** Les montagnes du fond : la même roche, tirée très grand, et la neige sur ce qui n'est pas trop raide. */
function matiereMont(U) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide }); m.userData.couches = () => ['falaise', 'neige'];
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vM, vNm;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvM = position; vNm = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vM, vNm; ${GLSL_BRUIT}${GLSL_TEXTURES}`)
      .replace('#include <map_fragment>', `vec3 nR = normalize(vNm + vec3(0., 1e-6, 0.)); Mat A = tirer3(M_FALAISE, vM, nR, 95.), B = tirer3(M_FALAISE, vM.zyx + 31., nR.zyx, 24.); vec3 gr = A.g * 1.1 + B.g.zyx * .7; float hr = A.h * .65 + B.h * .35;`)
      .replace('#include <color_fragment>', `diffuseColor.rgb *= vColor.rgb; { float cr = smoothstep(.62, .30, hr); diffuseColor.rgb *= mix(vec3(1.), A.c * mix(vec3(1.), B.c, .5), .62) * (1. - .22 * cr); }`)
      .replace('#include <normal_fragment_maps>', 'normal = bosseG(-vViewPosition, normal, gr, vM);');
  }; m.customProgramCacheKey = () => 'mont'; return m;
}

/** Terrain : grille serrée au centre, lâche au loin. */
function terrain3d(sol, matiere, { rayon = 90, n = 132, cx = 0, cz = 0, puissance = 2.1, casse = 1 } = {}) {
  const g = new THREE.BufferGeometry(), p = new Float32Array((n + 1) ** 2 * 3), I = new Uint32Array(n * n * 6), k = t => Math.sign(t) * (Math.abs(t) * .22 + Math.pow(Math.abs(t), puissance) * .78) * rayon;
  for (let i = 0, o = 0; i <= n; i++) for (let j = 0; j <= n; j++, o += 3) { const x = cx + k(j / n * 2 - 1), z = cz + k(i / n * 2 - 1); p[o] = x; p[o + 1] = sol(x, z); p[o + 2] = z; }
  for (let i = 0, o = 0; i < n; i++) for (let j = 0; j < n; j++, o += 6) { const a = i * (n + 1) + j; I[o] = a; I[o + 1] = a + n + 1; I[o + 2] = a + 1; I[o + 3] = a + 1; I[o + 4] = a + n + 1; I[o + 5] = a + n + 2; }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeVertexNormals();
  if (casse) { const N = g.attributes.normal.array.slice(); for (let i = 0; i < p.length; i += 3) { const r = doux(.20, .46, 1 - N[i + 1]) * casse; if (r < .01) continue; const x = p[i], y = p[i + 1], z = p[i + 2], u = x * .42 + z * .23, w = z * .42 - x * .23 + y * .2, st = y * .95 + (bruit2(u * .5 + 9, w * .5) - .5) * 2.2, k = Math.floor(st), f = st - k, c = 1 - Math.abs(2 * bruit2(u * 1.25 + 31, y * .55 + w * .3) - 1), d = r * (.62 * (bruit2(k * 7.3 + 1, u * .35 + 4) - .5) + .30 * (doux(0, .25, f) - f) + .70 * (c * c - .35) + .55 * (bruit2(u * .55 + 3, w * .55 + y * .3 + 50) - .5)); p[i] += N[i] * d; p[i + 1] += N[i + 1] * d * .5; p[i + 2] += N[i + 2] * d; } g.computeVertexNormals(); }
  const m = new THREE.Mesh(g, matiere); m.receiveShadow = true; m.frustumCulled = false; return m;
}

/** Chaîne de montagnes au loin : un anneau de crêtes. */
function montagnes({ graine = 1, r1 = 150, r2 = 420, haut = 150, base = -30, neige = 1, roche = '#3a4250', blanc = '#a9bbd6', ouverture = null } = {}) {
  const A = 190, B = 22, g = new THREE.BufferGeometry(), p = [], c = [], I = [], C1 = new THREE.Color(roche), C2 = new THREE.Color(blanc), q = new THREE.Color();
  const crete = (x, z) => { let s = 0, a = 1, f = .0075; for (let i = 0; i < 6; i++) { const v = 1 - Math.abs(bruit2(x * f + graine * 13, z * f + graine * 7) * 2 - 1); s += v * v * a; a *= .48; f *= 2.1; } return s / 1.9; };
  for (let b = 0; b <= B; b++) for (let a = 0; a <= A; a++) { const an = a / A * Math.PI * 2, t = b / B, r = mele(r1, r2, t), x = Math.sin(an) * r, z = Math.cos(an) * r; let h = crete(x, z) * Math.sin(Math.PI * Math.min(1, t * .62 + .02)) * haut * 1.25; if (ouverture) h *= 1 - .8 * doux(.55, .1, Math.abs(((an - ouverture + Math.PI * 3) % (Math.PI * 2)) - Math.PI)); p.push(x, base + h, z); }
  for (let b = 0; b < B; b++) for (let a = 0; a < A; a++) { const o = b * (A + 1) + a; I.push(o, o + 1, o + A + 1, o + 1, o + A + 2, o + A + 1); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(I); g.computeVertexNormals(); const n = g.attributes.normal;
  for (let i = 0; i < n.count; i++) { const h = (p[i * 3 + 1] - base) / haut, s = borne(doux(.42, .80, n.getY(i) + (bruit2(p[i * 3] * .06, p[i * 3 + 2] * .06) - .5) * .6 + (h - .35) * .5) * neige); q.copy(C1).lerp(C2, s); c.push(q.r, q.g, q.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); const m = new THREE.Mesh(g, matiereMont(Cine.U)); m.frustumCulled = false; return m;
}

/** Ciel : dégradé, étoiles, lune, nuages qui passent. */
function cielDome({ haut = '#050a18', milieu = '#101d38', bas = '#2a3c5c', lune = null, soleil = null, etoiles = 1, nuages = .4, nuageC = '#5a6c8c', lueur = '#000000', lueurDir = [0, 0, 1] } = {}) {
  const C = h => ({ value: new THREE.Color(h) }), m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uH: C(haut), uM: C(milieu), uB: C(bas), uL: { value: new THREE.Vector3(...(lune || [0, -1, 0])).normalize() }, uS: { value: new THREE.Vector3(...(soleil || [0, -1, 0])).normalize() }, uSf: { value: soleil ? 1 : 0 }, uE: { value: etoiles }, uN: { value: nuages }, uNc: C(nuageC), uG: C(lueur), uGd: { value: new THREE.Vector3(...lueurDir).normalize() }, uTemps: { value: 0 } },
    vertexShader: 'varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.); gl_Position = p.xyww; }',
    fragmentShader: `varying vec3 vD; uniform vec3 uH, uM, uB, uL, uS, uNc, uG, uGd; uniform float uE, uN, uTemps, uSf; ${GLSL_BRUIT}
      void main() { vec3 d = normalize(vD); float h = d.y; vec3 c = mix(uB, uM, smoothstep(-.02, .22, h)); c = mix(c, uH, smoothstep(.15, .75, h)); float g = max(dot(normalize(vec3(d.x, 0., d.z)), normalize(vec3(uGd.x, 0., uGd.z))), 0.); c += uG * pow(g, 3.) * exp(-abs(h - .02) * 7.);
        vec2 p = d.xz / max(h + .16, .05) * 1.4 + uTemps * .006; float n = bruit3(vec3(p, 1.)) * .55 + bruit3(vec3(p * 2.3, 4.)) * .28 + bruit3(vec3(p * 5.1, 9.)) * .17, nu = smoothstep(1. - uN * .75, 1.15 - uN * .35, n + .12) * smoothstep(.0, .16, h);
        if (uE > 0. && h > 0.) { vec3 q = d * 190., i = floor(q); float r = hache(i); if (r > .9875) { vec3 o = vec3(hache(i + 2.), hache(i + 4.), hache(i + 6.)) * .6 + .2; float s = length(fract(q) - o); float b = smoothstep(.17, 0., s) * (.35 + .65 * fract(r * 911.)) * (.75 + .25 * sin(uTemps * 3. + r * 9000.)); c += b * uE * (1. - nu) * vec3(.9, .95, 1.15) * 1.7 * smoothstep(0., .25, h); } }
        float a = dot(d, uL); if (uL.y > -.5) { float di = smoothstep(.99950, .99962, a); vec3 cr = vec3(1.2, 1.24, 1.3) * (.72 + .45 * (bruit3(d * 62.) * .6 + bruit3(d * 150.) * .4)); c += (cr * cr * di * 1.15) * (1. - nu * .75) + vec3(.55, .66, .9) * (pow(max(a, 0.), 900.) * .22 + pow(max(a, 0.), 60.) * .10 + pow(max(a, 0.), 8.) * .05); }
        if (uSf > 0.) { float b = max(dot(d, uS), 0.); c += vec3(1., .82, .55) * (smoothstep(.9994, .9998, b) * 9. + pow(b, 350.) * .9 + pow(b, 24.) * .28 + pow(b, 5.) * .12); }
        c = mix(c, uNc * (.55 + .8 * bruit3(vec3(p * 3., 2.))) + uNc * pow(max(a, 0.), 14.) * 1.3 * step(-.5, uL.y), nu * .8); gl_FragColor = vec4(c, 1.); }` });
  const g = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), m); g.frustumCulled = false; g.renderOrder = -10; return g;
}

/** Une forêt : `ou(x, z)` dit si l'on peut planter là. Arbres détaillés près du centre, simplifiés au loin. */
async function foret(scene, U, sol, { n = 240, rayon = 85, dedans = 14, ou = () => true, graine = 3, neige = 1, proche = 34, cx = 0, cz = 0, echelle = 1 } = {}) {
  await Cine.script('modeles/montagne.js'); const h = des(graine), G = [[], [], [], []], M = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), e = new THREE.Vector3(), H = new THREE.Vector3(0, 1, 0); let gar = 0;
  for (let i = 0; i < n && gar < n * 12; gar++) { const a = h() * Math.PI * 2, r = Math.sqrt(h()) * rayon, x = cx + Math.sin(a) * r, z = cz + Math.cos(a) * r; if (r < dedans || !ou(x, z)) continue; i++; const s = echelle * (.72 + .55 * h()), k = r > proche ? 3 : h() < .45 ? 0 : h() < .65 ? 1 : 2; G[k].push(M.compose(v.set(x, sol(x, z) - .12, z), q.setFromAxisAngle(H, h() * 6.28), e.set(s, s * (.9 + .25 * h()), s)).clone()); }
  const mat = matiereDecor(U, { neige }), L = [];
  for (const [k, nom] of ['sapin1', 'sapin2', 'sapin3', 'sapin-loin'].entries()) if (G[k].length) { const m = await Cine.modele(nom), t = new THREE.InstancedMesh(m.g, mat, G[k].length); G[k].forEach((x, i) => t.setMatrixAt(i, x)); t.castShadow = k < 3; t.receiveShadow = k < 3; t.frustumCulled = false; scene.add(t); L.push(t); }
  return L;
}
/** Sème des objets (rochers, congères) sur le terrain. */
/** Un rocher posé là, bien enfoncé dans la pente. */
async function poserRocher(f, x, z, t = 1, a = 0, nom = 'rocher1', o = {}) { let y = 1e9; for (let i = 0; i < 6; i++) y = Math.min(y, f.sol(x + Math.sin(i * 1.05) * t * .8, z + Math.cos(i * 1.05) * t * .8)); return f.decor(nom, { x, z, t, a, y: y - .10 * t, ...o }); }
async function semer(scene, U, sol, nom, { n = 30, rayon = 40, dedans = 3, ou = () => true, graine = 9, neige = 1, taille = [.5, 1.6], enfonce = .15, ombre = true, cx = 0, cz = 0 } = {}) {
  const m = await Cine.modele(nom), h = des(graine), t = new THREE.InstancedMesh(m.g, matiereDecor(U, { neige, ...(/^rocher/.test(nom) ? { roche: 'falaise' } : {}) }), n), M = new THREE.Matrix4(), q = new THREE.Quaternion(), H = new THREE.Vector3(0, 1, 0); let i = 0;
  for (let g = 0; i < n && g < n * 20; g++) { const a = h() * 6.283, r = dedans + Math.sqrt(h()) * (rayon - dedans), x = cx + Math.sin(a) * r, z = cz + Math.cos(a) * r; if (!ou(x, z)) continue; const s = mele(taille[0], taille[1], h() * h()); t.setMatrixAt(i++, M.compose(new THREE.Vector3(x, sol(x, z) - enfonce * s, z), q.setFromAxisAngle(H, h() * 6.28), new THREE.Vector3(s, s * (.8 + .4 * h()), s))); }
  t.count = i; t.castShadow = ombre; t.receiveShadow = true; t.frustumCulled = false; scene.add(t); return t;
}
