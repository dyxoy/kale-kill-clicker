'use strict';
/* Matières : la peau, le tissu, le cuir, l'acier, la neige. Une seule matière par personnage, le genre est écrit sur chaque point. */
const GLSL_BRUIT = `
float hache(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float bruit3(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
  return mix(mix(mix(hache(i), hache(i + vec3(1,0,0)), f.x), mix(hache(i + vec3(0,1,0)), hache(i + vec3(1,1,0)), f.x), f.y),
    mix(mix(hache(i + vec3(0,0,1)), hache(i + vec3(1,0,1)), f.x), mix(hache(i + vec3(0,1,1)), hache(i + vec3(1,1,1)), f.x), f.y), f.z); }
float hache2(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec3 bosse(vec3 pos, vec3 n, float h) { vec3 sx = dFdx(pos), sy = dFdy(pos), r1 = cross(sy, n), r2 = cross(n, sx); float d = dot(sx, r1);
  return normalize(abs(d) * n - sign(d) * (dFdx(h) * r1 + dFdy(h) * r2) + n * 1e-9); }`;

/** Réglages communs à toutes les matières de la scène en cours. */
Cine.U = null;
Cine.reglages = () => ({
  uTemps: { value: 0 }, uVent: { value: new THREE.Vector3(.13, 0, .04) }, uNeige: { value: 0 }, uCiel: { value: new THREE.Color(.10, .14, .22) }, uSol: { value: new THREE.Color(.05, .06, .08) }, uVitres: { value: 1 },
  uMatC: { value: null }, uMatN: { value: null }, uMatI: { value: Textures.NOMS.map(() => -1) }, uMatM: { value: Textures.NOMS.map(() => new THREE.Color(1, 1, 1)) }, uFines: { value: null }, uFinesOn: { value: 0 }, uFeuC: { value: null }, uFeuN: { value: null }
});

const GENRES = { peau: 0, tissu: 1, cuir: 2, metal: 3, poil: 4, oeil: 5, laine: 6, bois: 7 };

/** Peau, étoffes, cheveux, yeux : `genre` choisit. Les reliefs fins (fils, pores, grain du cuir) viennent de `Textures`. */
const LUMIERE_PERSO = () => THREE.ShaderChunk.lights_physical_pars_fragment
  .replace('void RE_Direct_Physical(', 'float gPeau = 0., gMeche = 0.; vec3 gFil = vec3(0., 1., 0.);\nvoid RE_Direct_Physical(')
  .replace('reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );', `vec3 irrD = irradiance; if (gPeau > 0.) { float w = dot(geometryNormal, directLight.direction); vec3 k = vec3(.42, .16, .09); irrD = directLight.color * pow(saturate((w + k) / (1. + k)), vec3(1.25)) * vec3(1.02, .985, .97); }
	reflectedLight.directDiffuse += irrD * diffuseBRDF * (1. - F);
	if (gMeche > 0.) { vec3 H = normalize(directLight.direction + geometryViewDir); float a = dot(gFil, H), b = saturate(dot(geometryNormal, directLight.direction) * .7 + .3), a2 = a + .16; reflectedLight.directSpecular += directLight.color * b * (pow(max(1. - a * a, 0.), 60.) * vec3(.02) + pow(max(1. - a2 * a2, 0.), 14.) * material.diffuseContribution * .16); }`);

function matierePerso(visage, U, { teinte = null, coupe = null, foule = null, oeil = null, rire = null, larme = null, mots = null, trait = null, porte = !!foule } = {}) {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, side: THREE.DoubleSide, alphaToCoverage: true });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, { uVisage: { value: visage }, uTeinte: { value: teinte?.isColor ? teinte : teinte ? new THREE.Color(teinte) : new THREE.Color(1, 1, 1) }, uCoupe: { value: coupe || new THREE.Vector2(-9, 9) }, uOeil: oeil || { value: new THREE.Vector4(0, 0, -1, 0) }, uPeau: { value: oeil?.peau || new THREE.Vector3(.2, .1, .06) }, uRire: rire || { value: new THREE.Vector4(0, 0, 0, 0) }, uLarme: larme || { value: new THREE.Vector2(0, .031) }, uMots: mots || { value: 0 }, uTrait: trait || { value: new THREE.Vector4(0, 0, 0, 0) }, ...(foule ? { uPas: foule } : {}) });
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>
attribute vec4 teinte; attribute vec3 genre; varying vec4 vTeinte; varying vec3 vGenre; varying vec3 vRepos, vNr; varying vec2 vTete; varying float vTon; uniform float uTemps; uniform vec3 uVent; uniform vec4 uRire; uniform float uMots;${foule ? ' attribute vec3 suite, suiteN;' + (foule.propre ? ' attribute float aPas;\n#define uPas aPas\n' : ' uniform float uPas;') : `
uniform vec4 uOeil, uTrait; attribute vec3 repos, reposN;      // assis, l'étoffe garde son tissage : il se lit où elle était debout
/* un air de famille, pas le même homme : la mâchoire, la longueur du visage et le nez varient d'une personne à l'autre ; barbe, poils et jugulaire suivent */
vec3 visage(vec3 p) { float y = p.y - uOeil.x, b = smoothstep(-.178, -.116, y) * (1. - smoothstep(.095, .130, abs(p.x))), n = y + .042; return vec3(p.x * uTrait.x * b * (1. - smoothstep(-.080, -.020, y)), -uTrait.y * b * (1. - smoothstep(-.116, -.012, y)), uTrait.z * exp(-p.x * p.x / .00020 - n * n / .00050) * smoothstep(.05, .08, p.z)); }`}`)
      .replace('#include <beginnormal_vertex>', foule ? 'vec3 objectNormal = mix(normal, suiteN, uPas);' : '#include <beginnormal_vertex>')
      .replace('#include <skinning_vertex>', `vTon = ${foule ? 'fract(float(gl_InstanceID) * .618034) * .26 - .13' : 'uTrait.w'};${foule ? '' : ' if (uTrait.y != 0. && uOeil.x > 0.) transformed += visage(position);'}
if ((uRire.w != 0. || uMots != 0.) && position.z > .06 && (genre.x < .5 || abs(genre.x - 4.) < .5 || (genre.x > 25.5 && genre.z < 99.))) { float s = position.x < 0. ? -1. : 1., k = uRire.w * (1. + uRire.z * s), dx = abs(position.x) - uRire.x, dy = position.y - uRire.y, u = dx - .019, v = dy - .027;
  { float h = abs(position.x) / (uRire.x * 1.55), g = exp(-h * h * h * h * 1.6 - dy * dy / .00034); transformed += uMots * g * vec3(-position.x * .36, 0., .0062 * (1. - .45 * h * h)); }      // les lèvres : en avant et serrées sur « ou », étirées sur « i »
  transformed += k * (exp(-dx * dx / .00030 - dy * dy / .00013) * vec3(s * .0052, .0060, -.0026) + exp(-u * u / .00036 - v * v / .00034) * vec3(s * .0008, .0040, .0036)); }
#include <skinning_vertex>
${foule ? 'transformed = mix(position, suite, uPas);' : ''}
vTeinte = teinte; vGenre = genre; vRepos = ${foule ? 'position' : 'dot(repos, repos) > 0. ? repos : position'}; vNr = ${foule ? 'normal' : 'dot(reposN, reposN) > 0. ? reposN : normal'}; vTete = uv;
{ float so = genre.x < .5 ? 0. : genre.y / 255.; so *= so;
  if (so > 0.) { float ph = position.x * 7. + position.y * 5. + position.z * 6.; vec3 d = uVent * mat3(${foule ? 'instanceMatrix' : 'modelMatrix'}) * so * (.55 + .30 * sin(uTemps * 5.1 + ph) + .15 * sin(uTemps * 11.3 - ph * 2.1));
#ifdef USE_SKINNING
  vec2 r = transformed.xz - (getBoneMatrix(0.) * vec4(0., 1., 0., 1.)).xz;
#else
  vec2 r = transformed.xz;
#endif
${porte ? '  r /= max(length(r), .04); float a = dot(d.xz, r); d.xz = r * max(a, 0.) * 1.15 + (d.xz - r * a) * mix(.22, .9, smoothstep(1., 1.35, position.y));      // une étoffe portée s\'écarte du corps, jamais dedans : au vent, elle se plaque sur les jambes' : ''}
  transformed += d; transformed.y += so * length(uVent) * .16 * sin(uTemps * 7.7 + ph * 1.7); } }`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec4 vTeinte; varying vec3 vGenre; varying vec3 vRepos, vNr; varying vec2 vTete; varying float vTon; bool gJete = false; uniform sampler2D uVisage; uniform vec3 uCiel, uSol, uTeinte; uniform float uNeige; uniform vec2 uCoupe; uniform vec4 uOeil; uniform vec3 uPeau; uniform vec4 uRire; uniform vec2 uLarme;
${GLSL_BRUIT}
vec3 pentes(vec3 r) { vec2 q = r.xy * 2. - 1.; return vec3(-q / sqrt(max(1. - dot(q, q), .10)), r.z); }
vec3 bosseG(vec3 pos, vec3 n, vec3 g, vec3 P) { vec3 sx = dFdx(pos), sy = dFdy(pos), r1 = cross(sy, n), r2 = cross(n, sx); float d = dot(sx, r1); return normalize(abs(d) * n - sign(d) * (dot(g, dFdx(P)) * r1 + dot(g, dFdy(P)) * r2) + n * 1e-9); }
${GLSL_FINES}`)
      .replace('#include <lights_physical_pars_fragment>', LUMIERE_PERSO())
      .replace('#include <map_fragment>', `
#ifdef COUPE
if (vRepos.z < uCoupe.x || vRepos.z > uCoupe.y) gJete = true;
#endif
float ge = floor(vGenre.x + .5), couche = vGenre.z / 255., ao = vTeinte.a; vec3 teint = pow(max(vTeinte.rgb, 0.) * 1.6, vec3(2.2));      /* au bord d'une forme, la couleur se prolonge au-delà du triangle : jamais sous zéro */

#define EST(n) (abs(ge - n) < .5)
bool peau = ge < .5, oeil = EST(5.), zip = EST(21.), metal = EST(3.) || zip, poil = EST(4.), cuir = EST(2.), laine = EST(6.), bois = EST(7.), ripstop = EST(16.), soie = EST(17.), serge = EST(18.), brode = EST(19.), gomme = EST(20.), meche = EST(22.), cil = EST(23.), tricot = EST(24.), sangle = EST(25.), humide = EST(26.), fond = humide && vGenre.z < 99., tissu = EST(1.) || ripstop || soie || serge || brode || tricot || sangle, bande = vTete.x + vTete.y > .002 && (sangle || zip || brode || cuir);
float gros = bruit3(vRepos * 34.), fin = bruit3(vRepos * 170.), pres = 1. - smoothstep(.0015, .006, fwidth(vRepos.x) + fwidth(vRepos.y) + fwidth(vRepos.z)), relief = 0., rude = .94, ongle = 0., envers = gl_FrontFacing ? 0. : 1.;
vec4 fi = vec4(0., 0., 0., .5); vec3 gr = vec3(0.), Nr = normalize(vNr + vec3(0., 0., 1e-6));
{ float la = F_TOILE, ta = .05, fo = .75; if (peau) { la = F_PEAU; ta = .046; fo = .42; } else if (laine) { la = F_LAINE; ta = .085; fo = .95; } else if (cuir) { la = F_CUIR; ta = .10; fo = .75; } else if (metal || bois) { la = F_ACIER; ta = .15; fo = .35; } else if (ripstop) { la = F_RIPSTOP; ta = .07; fo = .70; } else if (soie) { la = F_SOIE; ta = .20; fo = .20; } else if (serge || sangle) { la = F_SERGE; ta = .05; fo = .75; } else if (brode) { la = F_BRODERIE; ta = .05; fo = .9; } else if (tricot) { la = F_TRICOT; ta = .06; fo = 1.; } else if (gomme) { la = F_GOMME; ta = .10; fo = .55; }
  if (!oeil && !poil && !meche && !cil && !humide) { fi = tirerF(la, vRepos, Nr, ta); gr = fi.xyz * fo; if (tissu || laine) { vec4 pl = tirerF(F_PLIS, vRepos, Nr, .55); gr += pl.xyz * (soie ? .30 : ripstop ? .48 : cuir ? .2 : .40); fi.w += (pl.w - .5) * .5; } } }
#ifdef VISAGE
if (peau && couche > .5) teint = mix(teint, texture2D(uVisage, vTete).rgb, smoothstep(.54, .96, couche));      // un cou nu rejoint la couleur du torse
else if (peau && couche > .02) { float pa = smoothstep(.17, .33, couche); teint = mix(texture2D(uVisage, vTete).rgb, texture2D(uVisage, vTete + vec2(.5, 0.)).rgb, pa); ongle = smoothstep(.35, .65, vGenre.y / 255.) * (1. - pa); gr *= 1. - .85 * ongle; relief = pow(dot(teint, vec3(.30, .59, .11)), .45) * .0014 * pres; }      // les mains : le dos, la paume ; un pli est plus sombre, donc plus creux
#endif
if (oeil && couche > .5) {
  vec2 q = vTete * 2. - 1.; float r = length(q), an = atan(q.y, q.x), f1 = bruit3(vec3(an * 7., r * 10., 2.)), f2 = bruit3(vec3(an * 21., r * 7., 5.)), fib = f1 * .5 + f2 * .5;
  vec3 iris = teint * (.55 + 1.7 * fib) * mix(1., .25, smoothstep(.31, .395, r)) + teint * vec3(1.5, .95, .5) * smoothstep(.26, .17, r) * .55; float ve = smoothstep(.80, .95, bruit3(vec3(q * 9., 1.) + 3. * bruit3(vec3(q * 5., 7.)))) * smoothstep(.5, .95, r);
  vec3 blanc = mix(vec3(.56, .52, .48), vec3(.44, .27, .22), smoothstep(.55, 1., r) * .8 + ve * .5); teint = mix(vec3(.004), mix(iris, blanc, smoothstep(.385, .43, r)), smoothstep(.150, .180, r)); teint *= mix(.42, 1., smoothstep(.62, .05, q.y)); rude = r < .43 ? .03 : .12; }
if (peau && uRire.w > 0. && vRepos.z > .06) { vec2 q = vec2(abs(vRepos.x) - uRire.x, vRepos.y - uRire.y), a = vec2(-.0062, .0335), b = vec2(.0105, .0015), ab = b - a; float h = clamp(dot(q - a, ab) / dot(ab, ab), 0., 1.), d = length(q - a - ab * h), k = uRire.w * (1. + uRire.z * sign(vRepos.x));
  teint *= 1. - k * (.30 * exp(-d * d / .0000070) * smoothstep(0., .25, h) * smoothstep(1.02, .8, h) + .22 * exp(-dot(q - vec2(.003, .0055), q - vec2(.003, .0055)) / .0000090)); }
if (oeil && uOeil.z > 0. && abs(vRepos.y - uOeil.x) < uOeil.y * 1.6) { float dy = vRepos.y - uOeil.x - uOeil.y * mix(.80, -.44, uOeil.z); if (dy > 0.) { teint = mix(uPeau * (.74 + .26 * smoothstep(0., uOeil.y * .7, dy)), vec3(.010, .007, .005), smoothstep(uOeil.y * .13, uOeil.y * .04, dy)); oeil = false; peau = true; rude = .55; } }
if (poil && couche > .01) {
  float an = atan(vRepos.x, vRepos.z) * 360. + bruit3(vRepos * 90.) * 4.5, ha = vRepos.y * 80. + hache2(vec2(floor(an), 3.)) * 7.;
  float brin = hache2(vec2(floor(an), floor(ha))), bord = abs(fract(an) - .5) * 2., bout = abs(fract(ha) - .5) * 2.;
  brin = brin * .75 + .25 * bruit3(vRepos * 300.); float plein = brin * (1. - .45 * bord * bord) * (1. - .3 * bout * bout), fl = max(fwidth(an) * .35, .06);
  float cc = couche * .82 + .45 * smoothstep(.945, .985, couche); diffuseColor.a = mix(smoothstep(cc - fl, cc + fl, plein), 1. - smoothstep(.34, .64, couche), smoothstep(6.5, 12., fwidth(an))); if (diffuseColor.a < .03) gJete = true; teint *= .5 + brin; }
if (cil) { float x = vTete.x * 44., id = floor(x), lg = .50 + .50 * hache2(vec2(id, 1.)), b = abs(fract(x + (hache2(vec2(id, 5.)) - .5) * .5 * vTete.y) - .5) * 2.; float a = (1. - smoothstep(.25, .75, b + vTete.y / lg * .55)) * step(vTete.y, lg) * mix(.6, 1., couche); diffuseColor.a = mix(a, .30 * (1. - vTete.y), smoothstep(.6, 1.6, fwidth(x))); if (diffuseColor.a < .05) gJete = true; rude = .6; }
if (meche) { { float fb = bruit3(vec3(vTete.y * 22. + couche * 57., vTete.x * 1.7, couche * 13.)), fl = bruit3(vec3(vTete.y * 5. + couche * 31., vTete.x * 2.2, couche * 7.)), bo = abs(vTete.y - .5) * 2.; if (fb < smoothstep(.52, 1.02, vTete.x) * .80 || fb < (1. - smoothstep(0., .13, vTete.x)) * .62 || bo > .62 + .55 * fl) gJete = true; }
  float b1 = bruit3(vec3(vTete.y * 9. + couche * 91., vTete.x * 1.6, couche * 31.)), b2 = bruit3(vec3(vTete.y * 30. + couche * 57., vTete.x * 2.4, couche * 13.)); teint *= .45 + .75 * b1 + .45 * b2; relief = (b1 * .0006 + b2 * .0004) * pres; rude = .52; }
if (tissu || laine) { if (ripstop && envers > .5) teint = mix(teint * .7, vec3(.010, .235, .105), couche); teint *= uTeinte * (.90 + .13 * gros) * (.72 + .56 * fi.w); rude = soie ? .66 - .16 * fi.w : ripstop ? .62 : sangle ? .70 : brode ? .55 : tricot ? .96 : .93; }
if (bande) { float L = vTete.x * 2600., v = vTete.y, lo = fract(L / 3.2);
  if (zip) { float d = abs(v - .5); if (d < .17) { float k = fract(L / 2.6 + (v > .5 ? .5 : 0.)); teint *= mix(.18, 1.15, smoothstep(.12, .30, k) * smoothstep(.95, .75, k)); } else { metal = false; tissu = true; teint = vec3(.012) + .010 * fi.w; rude = .9; } }
  else { float pq = min(abs(v - .09), abs(v - .91)); float fl2 = fwidth(v), pi = smoothstep(.030 + fl2, .012, pq); teint *= 1. - .35 * pi; if (!brode) teint = mix(teint, teint * 1.9 + .02, pi * smoothstep(.12, .22, lo) * smoothstep(.88, .78, lo) * pres); if (sangle) teint *= .86 + .22 * smoothstep(.2, .8, abs(fract(v * 9.) - .5) * 2.) * pres + .06; } }
if (cuir) { teint *= .70 + .30 * gros + .55 * (fi.w - .3); rude = .50 + .22 * gros - .12 * fi.w; }
if (gomme) { teint *= .86 + .2 * gros; rude = .62; }
if (humide) rude = fond ? .95 : .24;
if (bois) { float f = bruit3(vRepos * vec3(260., 260., 18.)); teint *= .7 + .55 * f; relief = f * .0006 * pres; rude = .48; }
if (metal) { teint *= .86 + .28 * fi.w; rude = .24 + .26 * gros; }
if (peau) { teint = mix(vec3(dot(teint, vec3(.30, .58, .12))), teint, .70) * (.90 + .20 * fi.w) * (1. + vTon); if (couche < .5 || !oeil) rude = .60 - .16 * fi.w - .06 * gros; rude = mix(rude, .30, ongle); }
if (peau && uLarme.x > 0. && vRepos.z > .05) { float s = vRepos.x < 0. ? -1. : 1., av = clamp(uLarme.x * 1.35 - (s > 0. ? 0. : .35), 0., 1.), h0 = uOeil.x - uOeil.y * .66, h1 = h0 - .078 * av, xl = uLarme.y + .0015 * sin(vRepos.y * 95. + s * 2.) + .05 * (h0 - vRepos.y), dx = abs(abs(vRepos.x) - xl), w = .0012 + .0004 * sin(vRepos.y * 240. + s);
  float la = smoothstep(w * 1.5, w * .4, dx) * smoothstep(h1 - .0004, h1 + .0012, vRepos.y) * smoothstep(h0 + .0012, h0 - .0012, vRepos.y) * .85; la = max(la, step(.01, av) * smoothstep(.0031, .0016, length(vec2(dx, (vRepos.y - h1 - .0022) * .75)))); teint *= 1. - .09 * la; relief += .0010 * la; rude = mix(rude, .07, la); }
diffuseColor.rgb = teint;`)
      .replace('#include <color_fragment>', `#ifdef USE_COLOR
if (tissu || laine) diffuseColor.rgb *= vColor.rgb;
#endif`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor = poil ? .55 : rude;`)
      .replace('#include <metalnessmap_fragment>', `float metalnessFactor = metal ? .92 : brode ? .25 : 0.;`)
      .replace('#include <normal_fragment_maps>', `vec3 nMonde = inverseTransformDirection(normal, viewMatrix); if (relief > 0.) normal = bosse(-vViewPosition, normal, relief); if (uFinesOn > .5 && !oeil && !poil && !meche && !cil && !humide) normal = bosseG(-vViewPosition, normal, gr, vRepos);
gPeau = peau ? 1. : 0.; gMeche = meche ? 1. : 0.; if (meche) { vec3 px = dFdx(vViewPosition), py = dFdy(vViewPosition); vec2 ux = dFdx(vTete), uy = dFdy(vTete); gFil = normalize(px * uy.y - py * ux.y + vec3(0., 1e-7, 0.)); }
if (uNeige > 0. && !oeil && !humide) { float ne = smoothstep(.95 - uNeige * .55, 1.25 - uNeige * .55, nMonde.y + (gros - .5) * .5 + (fin - .5) * .35) * (peau ? .25 : 1.); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.80, .86, .95), ne); roughnessFactor = mix(roughnessFactor, .9, ne); metalnessFactor *= 1. - ne; }`)
      /* un point ne se jette qu'à la toute fin : avant, ses voisins liraient une pente fausse */
      .replace('#include <opaque_fragment>', 'if (gJete) discard;\n#include <opaque_fragment>')
      .replace('#include <aomap_fragment>', `
{ vec3 V = normalize(vViewPosition), R = inverseTransformDirection(reflect(-V, normal), viewMatrix); float rase = 1. - saturate(dot(normal, V)), F = pow(rase, 5.); if (poil || meche || cil) { F *= .12; reflectedLight.directSpecular *= meche ? .6 : .22; }
  float creux = (tissu || laine || cuir) ? .80 + .20 * smoothstep(.15, .6, fi.w) : 1.; reflectedLight.indirectDiffuse *= ao * creux; reflectedLight.directDiffuse *= fond ? ao * ao : humide ? min(1., ao * 1.3) * (1. - .7 * rase) : (.45 + .55 * ao) * creux; if (humide) reflectedLight.directSpecular = fond ? vec3(0.) : min(reflectedLight.directSpecular * ao * pow(1. - rase, 3.), vec3(.8)); if (peau) reflectedLight.directSpecular *= .1 + .9 * smoothstep(.12, .62, ao);
  vec3 ciel = mix(uSol, uCiel, smoothstep(-.35, .55, R.y));
  if (metal) reflectedLight.indirectSpecular += ciel * mix(diffuseColor.rgb, vec3(1.), F) * 2.6 * ao;
  else reflectedLight.indirectSpecular += ciel * (.04 + .96 * F) * (oeil ? 2.6 : (1. - roughnessFactor) * (soie ? 1.1 : fond ? 0. : humide ? .4 * ao : .9)) * ao;
  if (tissu || laine) reflectedLight.indirectDiffuse += diffuseColor.rgb * uCiel * pow(rase, 3.) * (soie ? 1.2 : ripstop ? .5 : .9) * ao; }`);
    if (visage) s.fragmentShader = '#define VISAGE\n' + s.fragmentShader; if (coupe) s.fragmentShader = '#define COUPE\n' + s.fragmentShader;
  };
  m.customProgramCacheKey = () => 'perso' + (visage ? 1 : 0) + (coupe ? 'c' : '') + (foule ? foule.propre ? 'fp' : 'f' : '');
  return m;
}
