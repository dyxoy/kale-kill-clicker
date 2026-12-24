'use strict';
/* Décors : ciel, montagnes, terrain, forêts. Chaque lieu rend une fonction `sol(x, z)` : la hauteur du terrain, pour les pas et les objets. */

const bruit2 = (() => { const t = new Float32Array(65536), h = des(1948); for (let i = 0; i < 65536; i++) t[i] = h();
  return (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), k = (a, b) => t[((a & 255) << 8) | (b & 255)]; return mele(mele(k(i, j), k(i + 1, j), u), mele(k(i, j + 1), k(i + 1, j + 1), u), v); }; })();
const relief = (x, y, o = 4) => { let s = 0, a = .5; for (let i = 0; i < o; i++) { s += a * bruit2(x, y); x = x * 2.03 + 17.1; y = y * 2.03 + 9.7; a *= .5; } return s; };

/** Matière de décor : pierre, bois, feuillage, neige posée sur ce qui regarde le ciel. `feuille` découpe les aiguilles. */
function matiereDecor(U, { neige = 1, instance = false, rugosite = .92 } = {}) {
  const m = new THREE.MeshStandardMaterial({ roughness: rugosite, metalness: 0, side: THREE.DoubleSide, alphaToCoverage: true });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, { uManteau: { value: neige } }); m.userData.s = s;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute vec4 teinte; attribute vec3 genre; varying vec4 vTeinte; varying vec3 vGenre; varying vec3 vRepos; varying vec2 vTete; varying float vAlea; uniform float uTemps; uniform vec3 uVent;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
vTeinte = teinte; vGenre = genre; vRepos = position; vTete = uv; vAlea = 0.; float instX = 0.;
#ifdef USE_INSTANCING
instX = (instanceMatrix[3].x * uVent.x + instanceMatrix[3].z * uVent.z) * -1.2;
vAlea = fract(sin(dot(instanceMatrix[3].xz, vec2(12.9898, 78.233))) * 43758.5453);
#endif
{ float so = genre.y / 255.; float h = max(position.y, 0.); if (genre.x > 7.5 && genre.x < 8.5 || genre.x > 13.5 && genre.x < 14.5 || so > .01 && genre.x < 12.5) { float t = uTemps * 1.1 + vAlea * 31.; transformed.xz += uVent.xz * (.0045 * h * (sin(t) + .4 * sin(t * 2.7 + h)) + so * .05 * sin(uTemps * 6. + position.x * 3. + position.y * 4. + vAlea * 9.)); } if (genre.x > 14.5 && genre.x < 15.5) transformed.xz += uVent.xz * uv.y * uv.y * (.22 + .16 * sin(uTemps * 2.3 + vAlea * 40. + instX) + .06 * sin(uTemps * 5.7 + vAlea * 90.)); }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec4 vTeinte; varying vec3 vGenre; varying vec3 vRepos; varying vec2 vTete; varying float vAlea; uniform vec3 uCiel, uSol; uniform float uManteau, uNeige, uVitres; ${GLSL_BRUIT}\nfloat pres2(float x) { return 1. - smoothstep(.2, .7, fwidth(x)); }`)
      .replace('#include <map_fragment>', `
float ge = floor(vGenre.x + .5), ao = vTeinte.a; vec3 teint = pow(vTeinte.rgb * 1.6, vec3(2.2)); bool feuille = abs(ge - 8.) < .5, bois = abs(ge - 7.) < .5, blanc = abs(ge - 10.) < .5, metal = abs(ge - 3.) < .5, verre = abs(ge - 5.) < .5, brique = abs(ge - 11.) < .5, enduit = abs(ge - 12.) < .5, lumiere = abs(ge - 13.) < .5, feuillu = abs(ge - 14.) < .5, herbes = abs(ge - 15.) < .5, etoffe = ge > .5 && ge < 1.5 || ge > 5.5 && ge < 6.5;

if (feuille) { float b = abs(vTete.x * 2. - 1.), cote = floor(vTete.x * 2.), y1 = vTete.y * 15. - b * 3.4 + cote * .5, k = floor(y1), n = hache2(vec2(k, cote + floor(vAlea * 17.))), f1 = abs(fract(y1) - .5) * 2., lon = (.62 + .38 * n) * (1. - .75 * smoothstep(.72, 1., vTete.y));
  float y2 = b * 26. + f1 * 5., f2 = abs(fract(y2) - .5) * 2., n2 = hache2(vec2(floor(y2), k + cote * 40.)); float la = (1. - b / lon) * 1.25 + .05, d = f1 - la * (.62 + .38 * n2) + f2 * .22; float loin = smoothstep(.02, .10, fwidth(vTete.y) + fwidth(vTete.x)); d = mix(d, b - lon * .9 + (n2 - .5) * .3, loin);
  float bo = max(fwidth(d), .02); diffuseColor.a = smoothstep(bo, -bo, d); if (diffuseColor.a < .04) discard; teint *= .62 + .55 * (1. - f1) + .35 * n2 + .3 * (vAlea - .5); }
float pres = 1. - smoothstep(.004, .03, fwidth(vRepos.x) + fwidth(vRepos.y) + fwidth(vRepos.z)), gros = bruit3(vRepos * 6. + vAlea * 40.), fin = bruit3(vRepos * 38.), rel = 0.;
if (feuillu) { vec2 g = vTete * 5.; float al = 0.; vec3 tf = teint; for (int k = 0; k < 2; k++) { vec2 c = floor(g + float(k) * .5), q = fract(g + float(k) * .5) - .5; float r1 = hache2(c + floor(vAlea * 31.) + float(k) * 7.), r2 = hache2(c * 1.7 + 3. + float(k)); float an = r1 * 6.283, cs = cos(an), sn = sin(an); q = mat2(cs, sn, -sn, cs) * (q + (vec2(r2, r1) - .5) * .35); float d = length(q * vec2(1.9, 1.)) - .40 * (.7 + .3 * r2); float bo = max(fwidth(d), .02), m = smoothstep(bo, -bo, d) * step(length(vTete - .5), .52); if (m > al) { al = m; tf = teint * (.62 + .75 * r2) * (1. - .25 * smoothstep(.06, 0., abs(q.x))); } } float loin = smoothstep(.05, .20, fwidth(g.x) + fwidth(g.y)); al = mix(al, smoothstep(.52, .30, length(vTete - .5) + (hache2(floor(vTete * 9.) + vAlea * 9.) - .5) * .22), loin); diffuseColor.a = al; if (al < .04) discard; teint = tf; }
if (herbes) { bool grain = vGenre.y > 100.; float x = vTete.x * (grain ? 17. : 9.), k = floor(x), r = hache2(vec2(k, floor(vAlea * 41.))), y = vTete.y / (.62 + .38 * r), px = abs(fract(x) - .5 - (r - .5) * (grain ? .62 * y : .5) * y) * 2., epi = 0., la;
  if (grain) { float e = clamp((y - .66) / .24, 0., 1.); epi = step(.66, y) * step(y, .90); la = max(.13 * step(y, .70), .54 * sqrt(max(sin(e * 3.05), 0.)) * (.74 + .52 * abs(fract(y * 34.) - .5)) * epi); la = max(la, .16 * step(.74, y) * (1. - y) * 5. * step(.35, abs(fract(px * 2.2 - y * 6.) - .5) * 2.)); } else la = .34 * pow(max(1. - y, 0.), .7);
  float bo = max(fwidth(px), .05), al = smoothstep(bo, -bo, px - la) * step(y, 1.); al = mix(al, .55 * step(y, .95), smoothstep(.5, 1.6, fwidth(x))); diffuseColor.a = al; if (al < .04) discard; teint *= (.45 + .7 * y) * (.75 + .5 * r) * mix(vec3(1.), vec3(1.16, 1.02, .80) * (.72 + .5 * abs(fract(y * 34.) - .5) * 2.), epi * pres2(x)); }
if (brique) { vec3 no = abs(normalize(cross(dFdx(vRepos), dFdy(vRepos)))); vec2 q = no.y > .7 ? vRepos.xz : no.x > no.z ? vRepos.zy : vRepos.xy; q *= vec2(4.2, 12.5); float ra = floor(q.y); q.x += .5 * mod(ra, 2.); vec2 c = floor(q), d = abs(fract(q) - .5); float j = max(smoothstep(.455, .485, d.x), smoothstep(.40, .46, d.y)), pr = 1. - smoothstep(.25, .9, fwidth(q.y)); float n = hache2(c); teint *= mix(1., .62 + .62 * n, pr); teint = mix(teint, vec3(.42, .37, .30) * .55, j * pr * .85); teint *= .78 + .36 * gros; rel = ((1. - j) * .010 + fin * .004) * pres; }
if (enduit) { float t = bruit3(vRepos * vec3(2.2, .8, 2.2) + 5.); teint *= .74 + .30 * t + .16 * fin * pres; teint = mix(teint, vec3(.40, .27, .17) * .5, smoothstep(.62, .82, bruit3(vRepos * 1.3 + 9.)) * .55); rel = (gros * .010 + fin * .004) * pres; }
if (etoffe) { teint *= .86 + .18 * gros + .10 * fin * pres; rel = bruit3(vRepos * vec3(18., 5., 18.)) * .004 * pres; }
else if (brique || enduit || feuillu || herbes || lumiere) { } else if (bois) { float f = bruit3(vRepos * vec3(70., 6., 70.)); vec3 nr = cross(dFdx(vRepos), dFdy(vRepos)); if (abs(vRepos.y) > .3 && abs(nr.y) > .93 * length(nr)) { float z = vRepos.z / .185, k = floor(z), u = fract(z), w = fwidth(z), fil = 1. - smoothstep(.012, .03 + w, min(u, 1. - u)), al = hache2(vec2(k, 7.)); vec3 q = vec3(vRepos.x * 3.2 + al * 40., k, vRepos.z * 52. + 1.4 * sin(vRepos.x * 2.3 + al * 6.)); f = mix(.5, bruit3(q) * .65 + bruit3(q * vec3(5., 1., 2.6)) * .35, pres2(vRepos.z * 40.)); teint *= (.84 + .30 * al) * (1. - .55 * fil * (1. - smoothstep(.25, .8, w))); } teint *= .62 + .7 * f; rel = f * .006 * pres; } else if (!feuille && !metal && !verre && !lumiere) { teint *= .74 + .34 * gros + .22 * fin * pres; rel = (gros * .020 + fin * .006) * pres; }
if (metal) teint *= .85 + .3 * gros;
diffuseColor.rgb = teint;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = metal ? .42 + .2 * gros : verre ? .06 : roughness;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = metal ? .85 : 0.;')
      .replace('#include <normal_fragment_maps>', `vec3 nM = inverseTransformDirection(normal, viewMatrix); if (rel > 0. && !blanc) normal = bosse(-vViewPosition, normal, rel); float haut = nM.y; if (feuille) haut = abs(haut);
if ((uManteau > 0. || blanc) && !lumiere) { float ne = blanc ? 1. : smoothstep(1.02 - uManteau * .62, 1.22 - uManteau * .62, haut + (gros - .5) * .45 + (fin - .5) * .25); if (feuille) { float b = abs(vTete.x * 2. - 1.), f1 = abs(fract(vTete.y * 15. - b * 3.4 + floor(vTete.x * 2.) * .5) - .5) * 2.; ne *= smoothstep(.98, .45, f1 + b * .35 + (fin - .5) * .5) * .94; } diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.78, .85, .96), ne); ao = mix(ao, 1., ne * .35); }`)
      .replace('#include <aomap_fragment>', `{ vec3 V = normalize(vViewPosition); float F = pow(1. - saturate(dot(normal, V)), 5.); reflectedLight.indirectDiffuse *= ao; reflectedLight.directDiffuse *= .4 + .6 * ao; if (metal) reflectedLight.indirectSpecular += mix(uSol, uCiel, smoothstep(-.3, .6, inverseTransformDirection(reflect(-V, normal), viewMatrix).y)) * diffuseColor.rgb * 2. * ao; if (feuillu || herbes) { float tr = pow(saturate(dot(-V, directionalLights[0].direction)), 3.); reflectedLight.directDiffuse += diffuseColor.rgb * directionalLights[0].color * (.10 + .35 * tr) * ao; } if (lumiere) { totalEmissiveRadiance += mix(vec3(.004, .006, .010), teint * 3.2 * (.6 + .4 * hache2(floor(vRepos.xy * .7) + vAlea)), uVitres); reflectedLight.directDiffuse *= 0.; reflectedLight.indirectDiffuse *= 0.; } }`);
  };
  m.customProgramCacheKey = () => 'decor'; return m;
}

/** Neige au sol : creux du vent, paillettes sous la lune, terre qui perce si on veut. */
function matiereSol(U, { neige = 1, terre = '#4a4034', herbe = '#5a5a34', chemin = null, grave = null } = {}) {
  const m = new THREE.MeshStandardMaterial({ roughness: .9, metalness: 0 }), u = m.userData.u = { uManteau: { value: neige }, uTerre: { value: new THREE.Color(terre) }, uHerbe: { value: new THREE.Color(herbe) }, uChemin: { value: chemin || new THREE.Vector4(0, 0, 0, 0) }, uBlanc: { value: new THREE.Vector3(0, 0, 0) }, uGrave: { value: new THREE.Vector2(...(grave || [-999, -998])) } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, u); m.userData.s = s;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vM, vNm;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvM = position; vNm = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vM, vNm; uniform float uManteau, uTemps; uniform vec3 uTerre, uHerbe; uniform vec4 uChemin; uniform vec3 uBlanc; uniform vec2 uGrave; ${GLSL_BRUIT}`)
      .replace('#include <map_fragment>', `float d = length(vViewPosition), pres = 1. - smoothstep(6., 26., d), g1 = bruit3(vM * vec3(.9, .9, 2.6)), g2 = bruit3(vM * vec3(4., 4., 9.)), g3 = bruit3(vM * 23.), em0 = max(length(dFdx(vM)), length(dFdy(vM))); g1 = mix(.5, g1, 1. - smoothstep(.45, 1.3, em0)); g2 = mix(.5, g2, 1. - smoothstep(.09, .28, em0)); g3 = mix(.5, g3, 1. - smoothstep(.014, .05, em0));
vec3 sale = mix(uTerre, uHerbe, smoothstep(.35, .7, bruit3(vM * .35 + 7.))) * (.55 + .5 * g2 + .35 * g3); if (uChemin.w > 0.) { float c = abs(vM.x * uChemin.x + vM.z * uChemin.y + uChemin.z + (g1 - .5) * .8); sale = mix(sale, uTerre * (.9 + .5 * g3), smoothstep(uChemin.w, uChemin.w * .6, c)); }
if (uGrave.x > -900.) sale = mix(sale, vec3(.235, .215, .185) * (.45 + .55 * g3 + .65 * step(.62, g3) + .30 * g2) * (.45 + .55 * smoothstep(uGrave.x - .1, uGrave.x + .35, vM.y)), 1. - smoothstep(uGrave.x, uGrave.y, vM.y + (g1 - .5) * .7));
float ne = clamp(uManteau * 1.4 - .4 + (bruit3(vM * .8) - .5) * 1.2 * (1. - uManteau) + (g3 - .5) * .3 * (1. - uManteau), 0., 1.); ne = uManteau > .99 ? 1. : smoothstep(.25, .6, ne) * step(.01, uManteau);
float st = bruit3(vec3(vM.x * .10 + 3., vM.y * .85 + vM.x * .24 + vM.z * .15, vM.z * .10)), st2 = bruit3(vec3(vM.x * .55, vM.y * 3.6 + vM.z * .5, vM.z * .55)), ro = smoothstep(.24, .40, 1. - normalize(vNm).y + (st - .5) * .55 + (st2 - .5) * .22 + (g1 - .5) * .26); if (uBlanc.z > 0.) ro *= smoothstep(uBlanc.z * .7, uBlanc.z, distance(vM.xz, uBlanc.xy));
vec3 roc = mix(mix(uTerre * .45, vec3(.036, .042, .055), step(.5, uManteau)), mix(uTerre * .9, vec3(.13, .14, .165), step(.5, uManteau)), .5 * st2 + .3 * g2 + .3 * g3 * pres); ne *= 1. - ro * .97;
diffuseColor.rgb = mix(mix(sale, roc, ro), vec3(.74, .81, .93) * (.90 + .12 * g1), ne);`)
      .replace('#include <normal_fragment_maps>', `vec3 nG = normal; float emp = max(length(dFdx(vM)), length(dFdy(vM))), n1 = 1. - smoothstep(.03, .10, emp), n2 = 1. - smoothstep(.03, .12, emp), n3 = max(n2, (1. - smoothstep(.10, .30, emp)) * smoothstep(.12, .38, abs(dot(normalize(vViewPosition), normal)))); normal = bosse(-vViewPosition, normal, (g1 * .055 * n1 + g2 * .016 * pres) * mix(.6, 1., ne) + g3 * mix(.012, .0022, ne) * pres + ro * (st * .55 * n3 + (st2 * .16 + g2 * .07) * n2));
#if NUM_DIR_LIGHTS > 0
{ vec3 L = directionalLights[0].direction; normal = normalize(normal - L * max(0., dot(normal, L)) * smoothstep(.14, .0, dot(nG, L))); }
#endif
`)
      .replace('#include <aomap_fragment>', `{ vec3 c = floor(vM * 84.), cf = fract(vM * 84.) - .5; float e = hache(c) * step(dot(cf, cf), .16); vec3 V = normalize(vViewPosition); vec3 nn = normalize(vec3(hache(c + 3.), hache(c + 5.), hache(c + 9.)) - .5); float ec = pow(saturate(dot(nn, normalize(V + vec3(.2, .7, .1)))), 60.) * step(.80, e) * (1. - smoothstep(2., 9., d)) * ne;
  #if NUM_DIR_LIGHTS > 0
  reflectedLight.directSpecular += directionalLights[0].color * ec * 1.1; reflectedLight.indirectDiffuse += diffuseColor.rgb * directionalLights[0].color * .035 * ne;
  #endif
}`);
  };
  m.customProgramCacheKey = () => 'sol'; return m;
}

/** Terrain : grille serrée au centre, lâche au loin. */
function terrain3d(sol, matiere, { rayon = 90, n = 132, cx = 0, cz = 0, puissance = 2.1 } = {}) {
  const g = new THREE.BufferGeometry(), p = new Float32Array((n + 1) ** 2 * 3), I = new Uint32Array(n * n * 6), k = t => Math.sign(t) * (Math.abs(t) * .22 + Math.pow(Math.abs(t), puissance) * .78) * rayon;
  for (let i = 0, o = 0; i <= n; i++) for (let j = 0; j <= n; j++, o += 3) { const x = cx + k(j / n * 2 - 1), z = cz + k(i / n * 2 - 1); p[o] = x; p[o + 1] = sol(x, z); p[o + 2] = z; }
  for (let i = 0, o = 0; i < n; i++) for (let j = 0; j < n; j++, o += 6) { const a = i * (n + 1) + j; I[o] = a; I[o + 1] = a + n + 1; I[o + 2] = a + 1; I[o + 3] = a + 1; I[o + 4] = a + n + 1; I[o + 5] = a + n + 2; }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeVertexNormals(); const m = new THREE.Mesh(g, matiere); m.receiveShadow = true; m.frustumCulled = false; return m;
}

/** Chaîne de montagnes au loin : un anneau de crêtes. */
function montagnes({ graine = 1, r1 = 150, r2 = 420, haut = 150, base = -30, neige = 1, roche = '#3a4250', blanc = '#a9bbd6', ouverture = null } = {}) {
  const A = 190, B = 22, g = new THREE.BufferGeometry(), p = [], c = [], I = [], C1 = new THREE.Color(roche), C2 = new THREE.Color(blanc), q = new THREE.Color();
  const crete = (x, z) => { let s = 0, a = 1, f = .0075; for (let i = 0; i < 6; i++) { const v = 1 - Math.abs(bruit2(x * f + graine * 13, z * f + graine * 7) * 2 - 1); s += v * v * a; a *= .48; f *= 2.1; } return s / 1.9; };
  for (let b = 0; b <= B; b++) for (let a = 0; a <= A; a++) { const an = a / A * Math.PI * 2, t = b / B, r = mele(r1, r2, t), x = Math.sin(an) * r, z = Math.cos(an) * r; let h = crete(x, z) * Math.sin(Math.PI * Math.min(1, t * .62 + .02)) * haut * 1.25; if (ouverture) h *= 1 - .8 * doux(.55, .1, Math.abs(((an - ouverture + Math.PI * 3) % (Math.PI * 2)) - Math.PI)); p.push(x, base + h, z); }
  for (let b = 0; b < B; b++) for (let a = 0; a < A; a++) { const o = b * (A + 1) + a; I.push(o, o + 1, o + A + 1, o + 1, o + A + 2, o + A + 1); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(I); g.computeVertexNormals(); const n = g.attributes.normal;
  for (let i = 0; i < n.count; i++) { const h = (p[i * 3 + 1] - base) / haut, s = borne(doux(.42, .80, n.getY(i) + (bruit2(p[i * 3] * .06, p[i * 3 + 2] * .06) - .5) * .6 + (h - .35) * .5) * neige); q.copy(C1).lerp(C2, s); c.push(q.r, q.g, q.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide })); m.frustumCulled = false; return m;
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
  const m = await Cine.modele(nom), h = des(graine), t = new THREE.InstancedMesh(m.g, matiereDecor(U, { neige }), n), M = new THREE.Matrix4(), q = new THREE.Quaternion(), H = new THREE.Vector3(0, 1, 0); let i = 0;
  for (let g = 0; i < n && g < n * 20; g++) { const a = h() * 6.283, r = dedans + Math.sqrt(h()) * (rayon - dedans), x = cx + Math.sin(a) * r, z = cz + Math.cos(a) * r; if (!ou(x, z)) continue; const s = mele(taille[0], taille[1], h() * h()); t.setMatrixAt(i++, M.compose(new THREE.Vector3(x, sol(x, z) - enfonce * s, z), q.setFromAxisAngle(H, h() * 6.28), new THREE.Vector3(s, s * (.8 + .4 * h()), s))); }
  t.count = i; t.castShadow = ombre; t.receiveShadow = true; t.frustumCulled = false; scene.add(t); return t;
}
