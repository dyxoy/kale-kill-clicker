'use strict';
/* Matières : la peau, le tissu, le cuir, l'acier, la neige. Une seule matière par personnage, le genre est écrit sur chaque point. */
const GLSL_BRUIT = `
float hache(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float bruit3(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
  return mix(mix(mix(hache(i), hache(i + vec3(1,0,0)), f.x), mix(hache(i + vec3(0,1,0)), hache(i + vec3(1,1,0)), f.x), f.y),
    mix(mix(hache(i + vec3(0,0,1)), hache(i + vec3(1,0,1)), f.x), mix(hache(i + vec3(0,1,1)), hache(i + vec3(1,1,1)), f.x), f.y), f.z); }
float hache2(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec3 bosse(vec3 pos, vec3 n, float h) { vec3 sx = dFdx(pos), sy = dFdy(pos), r1 = cross(sy, n), r2 = cross(n, sx); float d = dot(sx, r1);
  return normalize(abs(d) * n - sign(d) * (dFdx(h) * r1 + dFdy(h) * r2)); }`;

/** Réglages communs à toutes les matières de la scène en cours. */
Cine.U = null;
Cine.reglages = () => ({
  uTemps: { value: 0 }, uVent: { value: new THREE.Vector3(.13, 0, .04) }, uNeige: { value: 0 }, uCiel: { value: new THREE.Color(.10, .14, .22) }, uSol: { value: new THREE.Color(.05, .06, .08) }, uVitres: { value: 1 },
  uMatC: { value: null }, uMatN: { value: null }, uMatI: { value: Textures.NOMS.map(() => -1) }, uMatM: { value: Textures.NOMS.map(() => new THREE.Color(1, 1, 1)) }, uFines: { value: null }, uFinesOn: { value: 0 }, uFeuC: { value: null }, uFeuN: { value: null }
});

const GENRES = { peau: 0, tissu: 1, cuir: 2, metal: 3, poil: 4, oeil: 5, laine: 6, bois: 7 };

function matierePerso(visage, U, { teinte = null, coupe = null, foule = null, oeil = null } = {}) {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, side: THREE.DoubleSide, alphaToCoverage: true });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, { uVisage: { value: visage }, uTeinte: { value: teinte ? new THREE.Color(teinte) : new THREE.Color(1, 1, 1) }, uCoupe: { value: coupe || new THREE.Vector2(-9, 9) }, uOeil: oeil || { value: new THREE.Vector4(0, 0, -1, 0) }, uPeau: { value: oeil?.peau || new THREE.Vector3(.2, .1, .06) }, ...(foule ? { uPas: foule } : {}) });
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>
attribute vec4 teinte; attribute vec3 genre; varying vec4 vTeinte; varying vec3 vGenre; varying vec3 vRepos; varying vec2 vTete; uniform float uTemps; uniform vec3 uVent;${foule ? ' attribute vec3 suite, suiteN;' + (foule.propre ? ' attribute float aPas;\n#define uPas aPas\n' : ' uniform float uPas;') : ''}`)
      .replace('#include <beginnormal_vertex>', foule ? 'vec3 objectNormal = mix(normal, suiteN, uPas);' : '#include <beginnormal_vertex>')
      .replace('#include <skinning_vertex>', `#include <skinning_vertex>
${foule ? 'transformed = mix(position, suite, uPas);' : ''}
vTeinte = teinte; vGenre = genre; vRepos = position; vTete = uv;
{ float so = genre.y / 255.; so *= so; float ph = position.x * 7. + position.y * 5. + position.z * 6.;
  transformed += uVent * so * (.55 + .30 * sin(uTemps * 5.1 + ph) + .15 * sin(uTemps * 11.3 - ph * 2.1)); transformed.y += so * length(uVent) * .16 * sin(uTemps * 7.7 + ph * 1.7); }`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec4 vTeinte; varying vec3 vGenre; varying vec3 vRepos; varying vec2 vTete; uniform sampler2D uVisage; uniform vec3 uCiel, uSol, uTeinte; uniform float uNeige; uniform vec2 uCoupe; uniform vec4 uOeil; uniform vec3 uPeau;
${GLSL_BRUIT}`)
      .replace('#include <map_fragment>', `
#ifdef COUPE
if (vRepos.z < uCoupe.x || vRepos.z > uCoupe.y) discard;
#endif
float ge = floor(vGenre.x + .5), couche = vGenre.z / 255., ao = vTeinte.a; vec3 teint = pow(vTeinte.rgb * 1.6, vec3(2.2));
bool peau = ge < .5, oeil = ge > 4.5 && ge < 5.5, metal = ge > 2.5 && ge < 3.5, poil = ge > 3.5 && ge < 4.5, cuir = ge > 1.5 && ge < 2.5, laine = ge > 5.5 && ge < 6.5, bois = ge > 6.5, tissu = ge > .5 && ge < 1.5;
float gros = bruit3(vRepos * 34.), fin = bruit3(vRepos * 170.), pres = 1. - smoothstep(.0015, .006, fwidth(vRepos.x) + fwidth(vRepos.y) + fwidth(vRepos.z)), relief = 0.;
#ifdef VISAGE
if (peau && couche > .5) teint = texture2D(uVisage, vTete).rgb;
#endif
if (oeil && uOeil.z > 0. && abs(vRepos.y - uOeil.x) < uOeil.y * 1.6) { float dy = vRepos.y - uOeil.x - uOeil.y * mix(.80, -.44, uOeil.z); if (dy > 0.) { teint = mix(uPeau * (.74 + .26 * smoothstep(0., uOeil.y * .7, dy)), vec3(.010, .007, .005), smoothstep(uOeil.y * .13, uOeil.y * .04, dy)); oeil = false; peau = true; } }
if (poil && couche > .01) {
  float an = atan(vRepos.x, vRepos.z) * 260. + bruit3(vRepos * 90.) * 3.5, ha = vRepos.y * 95. + hache2(vec2(floor(an), 3.)) * 7.;
  float brin = hache2(vec2(floor(an), floor(ha))), bord = abs(fract(an) - .5) * 2., bout = abs(fract(ha) - .5) * 2.;
  brin = brin * .75 + .25 * bruit3(vRepos * 300.); float plein = brin * (1. - .45 * bord * bord) * (1. - .3 * bout * bout), fl = max(fwidth(an) * .35, .06);
  diffuseColor.a = mix(smoothstep(couche * .82 - fl, couche * .82 + fl, plein), step(couche, .46), smoothstep(6.5, 12., fwidth(an))); if (diffuseColor.a < .03) discard; teint *= .5 + brin; }
if (tissu || laine) { teint *= uTeinte * (.93 + .11 * gros + .10 * (fin - .5) * pres); relief = bruit3(vRepos * vec3(46., 15., 46.)) * .0030 + (laine ? fin * .0016 : fin * .0007) * pres; }
if (cuir) { teint *= .72 + .42 * gros + .2 * (fin - .5); relief = gros * .0012 + fin * .0005 * pres; }
if (bois) { float f = bruit3(vRepos * vec3(260., 260., 18.)); teint *= .7 + .55 * f; relief = f * .0006 * pres; }
if (metal) { teint *= .9 + .2 * gros; relief = fin * .00012; }
if (peau) relief = fin * .00035 * pres;
diffuseColor.rgb = teint;`)
      .replace('#include <color_fragment>', `#ifdef USE_COLOR
if (tissu || laine) diffuseColor.rgb *= vColor.rgb;
#endif`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor = peau ? .56 - .10 * fin : metal ? .26 + .22 * gros : cuir ? .50 + .22 * gros : oeil ? .07 : poil ? .55 : bois ? .48 : .94;`)
      .replace('#include <metalnessmap_fragment>', `float metalnessFactor = metal ? .92 : 0.;`)
      .replace('#include <normal_fragment_maps>', `vec3 nMonde = inverseTransformDirection(normal, viewMatrix); if (relief > 0.) normal = bosse(-vViewPosition, normal, relief);
if (uNeige > 0. && !oeil) { float ne = smoothstep(.95 - uNeige * .55, 1.25 - uNeige * .55, nMonde.y + (gros - .5) * .5 + (fin - .5) * .35) * (peau ? .25 : 1.); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.80, .86, .95), ne); roughnessFactor = mix(roughnessFactor, .9, ne); metalnessFactor *= 1. - ne; }`)
      .replace('#include <aomap_fragment>', `
{ vec3 V = normalize(vViewPosition), R = inverseTransformDirection(reflect(-V, normal), viewMatrix); float rase = 1. - saturate(dot(normal, V)), F = pow(rase, 5.); if (poil) { F *= .12; reflectedLight.directSpecular *= .22; }
  reflectedLight.indirectDiffuse *= ao; reflectedLight.directDiffuse *= .45 + .55 * ao;
  vec3 ciel = mix(uSol, uCiel, smoothstep(-.35, .55, R.y));
  if (metal) reflectedLight.indirectSpecular += ciel * mix(diffuseColor.rgb, vec3(1.), F) * 2.6 * ao;
  else reflectedLight.indirectSpecular += ciel * (.04 + .96 * F) * (oeil ? 2.6 : (1. - roughnessFactor) * .9) * ao;
  if (tissu || laine) reflectedLight.indirectDiffuse += diffuseColor.rgb * uCiel * pow(rase, 3.) * 1.4 * ao;
  if (peau) reflectedLight.directDiffuse += reflectedLight.directDiffuse * vec3(.16, .015, -.02); }`);
    if (visage) s.fragmentShader = '#define VISAGE\n' + s.fragmentShader; if (coupe) s.fragmentShader = '#define COUPE\n' + s.fragmentShader;
  };
  m.customProgramCacheKey = () => 'perso' + (visage ? 1 : 0) + (coupe ? 'c' : '') + (foule ? foule.propre ? 'fp' : 'f' : '');
  return m;
}
