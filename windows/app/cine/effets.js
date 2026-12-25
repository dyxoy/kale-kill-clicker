'use strict';
/* Effets : nuées (neige, fumée, étincelles), traînée de lame, traces de pas, lueurs et étalonnage de l'image. */

/** Une réserve de petites images toujours tournées vers la caméra. Deux lots : normal et lumineux. */
class Nuees {
  constructor(scene, U, max = 640) {
    this.lots = [false, true].map(additif => {
      const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
      const n = additif ? max : max, A = (k, nom) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * k), k); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(nom, a); return a; };
      const l = { a: A(4, 'lieu'), v: A(4, 'elan'), c: A(4, 'couleur'), g, n, P: [], additif };
      const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: additif ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: { uProfondeur: U.uProfondeur || { value: null }, uEcran: U.uEcran || { value: new THREE.Vector2(1, 1) }, uDoux: U.uDoux || { value: 0 }, uBrume: { value: new THREE.Color() }, uDensite: { value: 0 } },
        vertexShader: `attribute vec4 lieu, elan, couleur; varying vec2 vP; varying vec4 vC; varying float vG, vZ, vR;
          void main() { vP = position.xy; vC = couleur; vG = elan.w; vec4 c = viewMatrix * vec4(lieu.xyz, 1.); vec3 e = (viewMatrix * vec4(elan.xyz, 0.)).xyz; float l = length(e.xy);
            vec2 d = l > .0001 ? e.xy / l : vec2(0., 1.); vec2 n = vec2(-d.y, d.x); c.xy += n * position.x * lieu.w + d * position.y * (lieu.w + l * .5); vZ = -c.z; vR = clamp(lieu.w * .8, .02, 1.); gl_Position = projectionMatrix * c; }`,
        fragmentShader: `varying vec2 vP; varying vec4 vC; varying float vG, vZ, vR; uniform sampler2D uProfondeur; uniform vec2 uEcran; uniform float uDoux; uniform vec3 uBrume; uniform float uDensite; ${GLSL_BRUIT}
          void main() { float r = length(vP); if (r > 1.) discard; float a = 1. - r; a = a * a * (3. - 2. * a);
            if (vG > .001) { float n = bruit3(vec3(vP * 1.7 + vG * 37., vG * 91.)) * .6 + bruit3(vec3(vP * 4.1 + vG * 13., vG * 17.)) * .4; a *= smoothstep(${additif ? '.36, .74' : '.24, .78'}, n + a * .30); }
            a *= vC.a * smoothstep(.05, .7, vZ);${additif ? '' : ' if (uDoux > 0.) a *= smoothstep(0., vR, texture2D(uProfondeur, gl_FragCoord.xy / uEcran).r - vZ);'} float f = 1. - exp(-uDensite * uDensite * vZ * vZ); gl_FragColor = vec4(${additif ? 'vC.rgb * (1. - f * .8)' : 'mix(vC.rgb, uBrume, f)'}, a); }` });
      l.m = m; l.maille = new THREE.Mesh(g, m); l.maille.frustumCulled = false; l.maille.renderOrder = additif ? 6 : 5; scene.add(l.maille); return l;
    });
    this.h = des(77);
  }
  /** Une particule : p lieu, v vitesse, t durée de vie, d taille au début, f à la fin, c couleur, a opacité, g pesanteur, x frein, grain (0 : boule nette). */
  un(o) { const l = this.lots[o.feu ? 1 : 0]; if (l.P.length >= l.n) l.P.shift(); l.P.push({ p: o.p.clone(), v: o.v.clone(), t: 0, T: o.t, d: o.d, f: o.f ?? o.d, c: o.c, a: o.a ?? 1, g: o.g ?? 0, x: o.x ?? 0, s: o.grain ?? 0, long: o.long ?? 0, monte: o.monte ?? 0, sol: o.sol }); }
  gerbe(n, f) { for (let i = 0; i < n; i++) this.un(f(this.h, i)); }
  maj(dt, brume, densite) {
    for (const l of this.lots) {
      const A = l.a.array, V = l.v.array, C = l.c.array; let k = 0;
      l.P = l.P.filter(q => (q.t += dt) < q.T);
      for (const q of l.P) {
        const fr = Math.exp(-q.x * dt); q.v.x *= fr; q.v.y = q.v.y * fr - q.g * dt; q.v.z *= fr; q.p.addScaledVector(q.v, dt);
        if (q.sol !== undefined && q.p.y < q.sol) { q.p.y = q.sol; q.v.y *= -.32; q.v.x *= .6; q.v.z *= .6; }
        const u = q.t / q.T, i = k * 4; A[i] = q.p.x; A[i + 1] = q.p.y; A[i + 2] = q.p.z; A[i + 3] = mele(q.d, q.f, 1 - (1 - u) * (1 - u));
        V[i] = q.v.x * q.long; V[i + 1] = q.v.y * q.long; V[i + 2] = q.v.z * q.long; V[i + 3] = q.s;
        const e = q.monte ? doux(0, q.monte, u) : 1; C[i] = q.c[0]; C[i + 1] = q.c[1]; C[i + 2] = q.c[2]; C[i + 3] = q.a * e * (1 - u) * (l.additif ? 1 : 1 - u * .3); k++;
      }
      l.g.instanceCount = k; l.a.needsUpdate = l.v.needsUpdate = l.c.needsUpdate = true; l.m.uniforms.uBrume.value.copy(brume); l.m.uniforms.uDensite.value = densite;
    }
  }
  vider() { for (const l of this.lots) l.P.length = 0; }
}

/** La neige qui tombe : un volume qui suit la caméra, tout se calcule sur la carte graphique. */
function chuteDeNeige(n = 3600, boite = 22) {
  const h = des(5), g = new THREE.InstancedBufferGeometry(), a = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) a[i] = h();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('grain', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n;
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTemps: { value: 0 }, uVent: { value: new THREE.Vector3(1.2, -1.1, .4) }, uOeil: { value: new THREE.Vector3() }, uTaille: { value: 900 }, uTeinte: { value: new THREE.Color(.55, .64, .8) }, uForce: { value: 1 }, uGros: { value: 1 }, uLampe: { value: new THREE.Vector4(0, -99, 0, 0) }, uLampeC: { value: new THREE.Color(1, .55, .2) } },
    vertexShader: `attribute vec4 grain; uniform float uTemps, uTaille, uForce, uGros; uniform vec3 uVent, uOeil; uniform vec4 uLampe; varying float vA, vL; varying vec2 vP;
      void main() { float alea = grain.w; vec3 B = vec3(${boite.toFixed(1)}, ${(boite * .7).toFixed(1)}, ${boite.toFixed(1)}); vec3 p = grain.xyz * B + uVent * uTemps * (.7 + .6 * alea) + vec3(sin(uTemps * 1.3 + alea * 40.), 0., cos(uTemps * 1.1 + alea * 63.)) * .35;
        p = mod(p - uOeil, B) - B * .5 + uOeil; vec4 c = viewMatrix * vec4(p, 1.); float z = -c.z, r = (.0055 + .0085 * alea) * uGros, px = r * uTaille / max(z, .3); r *= max(1., .75 / max(px, .01)); vec3 e = (viewMatrix * vec4(uVent, 0.)).xyz; float l = length(e.xy); vec2 d = l > .001 ? e.xy / l : vec2(0., 1.), k = vec2(-d.y, d.x); vP = position.xy;
        c.xy += k * position.x * r + d * position.y * (r + l * .0045); gl_Position = projectionMatrix * c; vL = uLampe.w / (1. + 3. * dot(p - uLampe.xyz, p - uLampe.xyz));
        vA = smoothstep(.6, 2.4, z) * (1. - smoothstep(B.x * .34, B.x * .5, z)) * (.35 + .65 * alea) * step(alea, uForce) * min(1., .35 + px * .5) * min(1., 5. / max(px, 5.)); if (vA < .01) gl_Position = vec4(2., 2., 2., 1.); }`,
    fragmentShader: `uniform vec3 uTeinte, uLampeC; varying float vA, vL; varying vec2 vP; void main() { float a = (1. - smoothstep(.25, 1., length(vP))) * vA; if (a < .01) discard; gl_FragColor = vec4(uTeinte + uLampeC * vL, a); }` });
  const p = new THREE.Mesh(g, m); p.frustumCulled = false; p.renderOrder = 7; return p;
}

/** Le sillage de la lame : l'arc que son tranchant vient de décrire, en filets, le plus vif au bout. */
class Sillage {
  constructor(scene, n = 84) {
    this.n = n; const g = this.g = new THREE.BufferGeometry(); this.p = new THREE.BufferAttribute(new Float32Array(n * 6), 3); this.a = new THREE.BufferAttribute(new Float32Array(n * 4), 2); g.setAttribute('position', this.p); g.setAttribute('uv', this.a);
    const I = []; for (let i = 0; i < n - 1; i++) { const k = i * 2; I.push(k, k + 1, k + 3, k, k + 3, k + 2); } g.setIndex(I);
    this.m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uForce: { value: 0 }, uC: { value: new THREE.Color(.75, .9, 1.25) } }, vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }', fragmentShader: `varying vec2 vU; uniform float uForce; uniform vec3 uC; void main() { float u = 1. - vU.x, v = vU.y, b = smoothstep(.22, 1., v), l = fwidth(v) * 150., f = mix(1., .66 + .34 * sin(v * 150. + 2.6 * sin(v * 37.)), 1. - smoothstep(1., 3., l));
      float a = .34 * pow(u, 2.2) * b * b * f + .50 * pow(u, 1.5) * smoothstep(.93, .985, v) * smoothstep(1., .994, v); gl_FragColor = vec4(uC, a * uForce); }` });
    this.maille = new THREE.Mesh(g, this.m); this.maille.frustumCulled = false; this.maille.renderOrder = 8; scene.add(this.maille); this.L = []; this.force = 0;
  }
  /** base et pointe de la lame, à chaque image. */
  maj(base, pointe, dt, actif) {
    const V = Sillage.VIE, L = this.L, n = this.n; if (!(dt > 0) && L.length > 1) return; this.force = mele(this.force, actif ? 1 : 0, 1 - Math.exp(-dt * (actif ? 40 : 9)));
    for (const e of L) e.age += dt; L.unshift({ b: base.clone(), d: pointe.clone().sub(base), age: 0 }); if (L.length < 2) L.push({ ...L[0] }); while (L.length > 2 && (L[L.length - 2].age > V || L.length > 60)) L.pop();
    this.maille.visible = this.force > .01; this.m.uniforms.uForce.value = this.force; if (!this.maille.visible) return;
    /* les côtes se répartissent sur le chemin de la pointe, pas sur les images : un coup rapide fait plus d'un mètre par image. Le manche suit une courbe, la lame tourne autour sans changer de longueur. */
    const C = [0]; for (let i = 1; i < L.length; i++) C.push(C[i - 1] + 1e-4 + Math.hypot(L[i].b.x + L[i].d.x - L[i - 1].b.x - L[i - 1].d.x, L[i].b.y + L[i].d.y - L[i - 1].b.y - L[i - 1].d.y, L[i].b.z + L[i].d.z - L[i - 1].b.z - L[i - 1].d.z)); const T = C[C.length - 1], q = j => L[borne(j, 0, L.length - 1)], o = Sillage.B ??= [0, 0, 0, 0, 0, 0];
    for (let i = 0, k = 0; i < n; i++) { const c = i / (n - 1) * T; while (k < L.length - 2 && C[k + 1] < c) k++; const f = borne((c - C[k]) / (C[k + 1] - C[k]), 0, 1), A = q(k - 1), B = q(k), D = q(k + 1), E = q(k + 2); let m = 0; for (const s of ['b', 'd']) for (const e of ['x', 'y', 'z']) { const a = A[s][e], b = B[s][e], g = D[s][e], h = E[s][e]; o[m++] = .5 * (2 * b + (g - a) * f + (2 * a - 5 * b + 4 * g - h) * f * f + (3 * b - a - 3 * g + h) * f * f * f); }
      const l = mele(B.d.length(), D.d.length(), f) / (Math.hypot(o[3], o[4], o[5]) || 1), u = Math.min(1, mele(B.age, D.age, f) / V); this.p.setXYZ(i * 2, o[0], o[1], o[2]); this.p.setXYZ(i * 2 + 1, o[0] + o[3] * l, o[1] + o[4] * l, o[2] + o[5] * l); this.a.setXY(i * 2, u, 0); this.a.setXY(i * 2 + 1, u, 1); }
    this.p.needsUpdate = this.a.needsUpdate = true;
  }
}
Sillage.VIE = .24;   // secondes

/** Les traces dans la neige : des creux ombrés, posés au sol. */
class Traces {
  constructor(scene, sol, lumiere, max = 420) {
    const g = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2); this.sol = sol; this.max = max; this.n = 0;
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms: { uL: { value: lumiere } }, vertexShader: 'varying vec2 vU; varying vec3 vX, vZ; void main() { vU = uv * 2. - 1.; mat3 M = mat3(instanceMatrix); vX = normalize(M[0]); vZ = normalize(M[2]); gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(position, 1.); }',
      fragmentShader: 'varying vec2 vU; varying vec3 vX, vZ; uniform vec3 uL; void main() { vec2 p = vU * vec2(1.25, 1.); p.x *= 1. + .25 * p.y; float r = length(p); if (r > 1.) discard; float creux = smoothstep(.85, .55, r), bord = smoothstep(.5, .75, r) * smoothstep(1., .8, r); float e = dot(normalize(vX * p.x - vZ * p.y), normalize(vec3(uL.x, 0., uL.z))); gl_FragColor = vec4(mix(vec3(.02, .03, .06), vec3(.75, .85, 1.), step(0., e) * bord), creux * .42 + bord * (e > 0. ? .30 * e : -.42 * e)); }' });
    this.maille = new THREE.InstancedMesh(g, m, max); this.maille.count = 0; this.maille.frustumCulled = false; this.maille.renderOrder = 1; scene.add(this.maille); this.M = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.e = new THREE.Euler();
  }
  poser(x, z, a, l = .13, L = .32) {
    const s = this.sol, n = new THREE.Vector3(s(x - .15, z) - s(x + .15, z), .3, s(x, z - .15) - s(x, z + .15)).normalize(); this.q.setFromUnitVectors(Acteur.HAUT, n).multiply(new THREE.Quaternion().setFromAxisAngle(Acteur.HAUT, a));
    this.M.compose(new THREE.Vector3(x, s(x, z) + .008, z), this.q, new THREE.Vector3(l, 1, L)); this.maille.setMatrixAt(this.n % this.max, this.M); this.n++; this.maille.count = Math.min(this.n, this.max); this.maille.instanceMatrix.needsUpdate = true;
  }
}

/** La pellicule : l'image est dessinée à part, puis lueurs, flou de profondeur, couleurs, grain et vignettage. */
class Pellicule {
  constructor(rendu, l, h, { qualite = 1 } = {}) {
    this.r = rendu; this.qualite = qualite; const T = THREE, ok = rendu.extensions.has('EXT_color_buffer_half_float') || rendu.extensions.has('EXT_color_buffer_float'); this.ok = ok; this.type = ok ? T.HalfFloatType : T.UnsignedByteType;
    this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.quad = new T.Mesh(new T.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.sc = new T.Scene(); this.sc.add(this.quad);
    const V = 'varying vec2 vU; void main() { vU = uv; gl_Position = vec4(position.xy, 0., 1.); }', M = (f, u) => new T.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: V, fragmentShader: f, uniforms: u });
    this.seuil = M('varying vec2 vU; uniform sampler2D t; uniform vec2 px; uniform float s; vec3 sain(vec3 c) { return vec3(c.r > -1. && c.r < 9999. ? c.r : 0., c.g > -1. && c.g < 9999. ? c.g : 0., c.b > -1. && c.b < 9999. ? c.b : 0.); } void main() { vec3 c = vec3(0.); for (int i = 0; i < 4; i++) { vec2 o = vec2(i == 0 || i == 2 ? -.5 : .5, i < 2 ? -.5 : .5); vec3 q = min(sain(texture2D(t, vU + o * px).rgb), vec3(12.)); c += q / (1. + max(q.r, max(q.g, q.b)) * .15); } c *= .25; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(s, s * 2.2, l), 1.); }', { t: { value: null }, px: { value: new T.Vector2() }, s: { value: .75 } });
    this.baisse = M('varying vec2 vU; uniform sampler2D t; uniform vec2 px; void main() { vec3 c = texture2D(t, vU).rgb * 4.; for (int i = 0; i < 4; i++) { vec2 o = vec2(i == 0 || i == 2 ? -1. : 1., i < 2 ? -1. : 1.); c += texture2D(t, vU + o * px).rgb; } gl_FragColor = vec4(c / 8., 1.); }', { t: { value: null }, px: { value: new T.Vector2() } });
    this.monte = M('varying vec2 vU; uniform sampler2D t, b; uniform vec2 px; uniform float k; void main() { vec3 c = vec3(0.); c += texture2D(t, vU + vec2(-1., 0.) * px * 2.).rgb + texture2D(t, vU + vec2(1., 0.) * px * 2.).rgb + texture2D(t, vU + vec2(0., -1.) * px * 2.).rgb + texture2D(t, vU + vec2(0., 1.) * px * 2.).rgb; c += 2. * (texture2D(t, vU + vec2(-1., -1.) * px).rgb + texture2D(t, vU + vec2(1., -1.) * px).rgb + texture2D(t, vU + vec2(-1., 1.) * px).rgb + texture2D(t, vU + vec2(1., 1.) * px).rgb); gl_FragColor = vec4(c / 12. * k + texture2D(b, vU).rgb, 1.); }', { t: { value: null }, b: { value: null }, px: { value: new T.Vector2() }, k: { value: 1 } });
    /* deux tailles de flou, petite et grande : un flou léger voile l'image nette, un flou fort la remplace, sans la laisser en double dessous */
    /* le flou de profondeur : chaque point pèse selon son propre flou (gardé dans l'alpha), pour qu'une chose nette ne déborde pas sur le fond flou */
    this.flouA = M(`varying vec2 vU; uniform sampler2D t, tZ; uniform vec2 px; uniform float uNet, uNetF, uProche, uLoin; vec3 sain(vec3 c) { return vec3(c.r > -1. && c.r < 9999. ? c.r : 0., c.g > -1. && c.g < 9999. ? c.g : 0., c.b > -1. && c.b < 9999. ? c.b : 0.); }
      float co(vec2 u) { float d = texture2D(tZ, u).r, z = uProche * uLoin / (uLoin - d * (uLoin - uProche)); return clamp((abs(z - uNet) - uNetF) / (uNet * .55 + uNetF), 0., 1.); }
      void main() { vec4 s = vec4(0.); for (int i = 0; i < 4; i++) { vec2 u = vU + vec2(i == 0 || i == 2 ? -1. : 1., i < 2 ? -1. : 1.) * px, e = px * .5; float w = min(min(co(u - e), co(u + e)), min(co(u + vec2(-e.x, e.y)), co(u + vec2(e.x, -e.y)))) + .001; s += vec4(min(sain(texture2D(t, u).rgb), vec3(4.)) * w, w); } gl_FragColor = s * .25; }`, { t: { value: null }, tZ: { value: null }, px: { value: new T.Vector2() }, uNet: { value: 5 }, uNetF: { value: 3 }, uProche: { value: .1 }, uLoin: { value: 100 } });
    this.flouB = M('varying vec2 vU; uniform sampler2D t; uniform vec2 px; uniform float k; void main() { vec4 c = texture2D(t, vU) * k; for (int i = 0; i < 4; i++) { vec2 o = vec2(i == 0 || i == 2 ? -1. : 1., i < 2 ? -1. : 1.); c += texture2D(t, vU + o * px); } gl_FragColor = c / (4. + k); }', { t: { value: null }, px: { value: new T.Vector2() }, k: { value: 4 } });
    /* la distance de chaque point, gardée en petit pour l'image suivante : la neige, la fumée et la poussière s'y fondent au lieu d'être coupées net par ce qu'elles touchent */
    this.recul = M('varying vec2 vU; uniform sampler2D t; uniform float uProche, uLoin; void main() { float d = texture2D(t, vU).r; gl_FragColor = vec4(uProche * uLoin / (uLoin - d * (uLoin - uProche)), 0., 0., 1.); }', { t: { value: null }, uProche: { value: .1 }, uLoin: { value: 100 } });
    this.prof = { uProfondeur: { value: null }, uEcran: { value: new T.Vector2(1, 1) }, uDoux: { value: 0 } }; this.oeil = new T.Vector3(); this.vue = new T.Vector3();
    /* l'ombre des creux : là où les choses se touchent, la lumière du ciel n'entre pas. La profondeur se lit au centre d'un pixel (`uT` : taille de l'image) : entre deux, l'arrondi changerait d'une ligne à l'autre et rayerait l'image. */
    this.creux = M(`varying vec2 vU; uniform sampler2D t; uniform vec2 px, uP, uT; uniform float uProche, uLoin, uR, uTemps;
      float zed(vec2 u) { float d = texture2D(t, u).r; return uProche * uLoin / (uLoin - d * (uLoin - uProche)); }
      vec3 pos(vec2 u) { u = (floor(u * uT + .25) + .5) / uT; float z = zed(u); return vec3((u * 2. - 1.) * uP * z, -z); }
      void main() { vec3 p = pos(vU); if (-p.z > 70.) { gl_FragColor = vec4(1.); return; }
        vec3 a = pos(vU + vec2(px.x, 0.)) - p, b = p - pos(vU - vec2(px.x, 0.)), c = pos(vU + vec2(0., px.y)) - p, d = p - pos(vU - vec2(0., px.y)); vec3 n = normalize(cross(abs(a.z) < abs(b.z) ? a : b, abs(c.z) < abs(d.z) ? c : d));
        float ph = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * 6.2832, r = clamp(uR / (-p.z * uP.y * 2.), px.y * 3., .22), s = 0.; const int N = 12;
        for (int i = 0; i < N; i++) { float k = (float(i) + .5) / float(N), an = float(i) * 2.39996 + ph; vec2 o = vec2(cos(an) * uP.y / uP.x, sin(an)) * r * k; vec3 v = pos(vU + o) - p; float vv = dot(v, v), vn = dot(v, n); s += max(0., vn - .012 * -p.z * .25 - .004) / (vv + .012) * smoothstep(uR * uR * 1.6, uR * uR * .25, vv); }
        float o = max(0., 1. - s * uR * 1.55 / float(N)); gl_FragColor = vec4(mix(o, 1., smoothstep(35., 70., -p.z)), 0., 0., 1.); }`, { t: { value: null }, px: { value: new T.Vector2() }, uP: { value: new T.Vector2() }, uT: { value: new T.Vector2() }, uProche: { value: .1 }, uLoin: { value: 100 }, uR: { value: .55 }, uTemps: { value: 0 } });
    this.lisseC = M(`varying vec2 vU; uniform sampler2D t, tZ; uniform vec2 px, sens, uT; uniform float uProche, uLoin; float zed(vec2 u) { float d = texture2D(tZ, (floor(u * uT + .25) + .5) / uT).r; return uProche * uLoin / (uLoin - d * (uLoin - uProche)); }
      void main() { float z = zed(vU), s = 0., w = 0.; for (int i = -3; i <= 3; i++) { vec2 u = vU + sens * px * float(i); float k = exp(-float(i * i) * .16) / (1e-3 + abs(zed(u) - z) / z * 14. + .05); s += texture2D(t, u).r * k; w += k; } gl_FragColor = vec4(s / w, 0., 0., 1.); }`, { t: { value: null }, tZ: { value: null }, px: { value: new T.Vector2() }, sens: { value: new T.Vector2() }, uT: { value: new T.Vector2() }, uProche: { value: .1 }, uLoin: { value: 100 } });
    this.fin = M(`varying vec2 vU; uniform sampler2D t, tLueur, tFlou, tFlouP, tZ, tCreux; uniform float uCreux, uLueur, uExpo, uGrain, uTemps, uVignette, uSat, uContraste, uAberration, uNet, uNetF, uFlou, uProche, uLoin, uVoile, uChoc; uniform vec3 uOmbre, uClair, uVoileC; uniform vec2 px, pxF;
      float h(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      vec3 aces(vec3 x) { return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
      vec3 sain(vec3 c) { return vec3(c.r > -1. && c.r < 9999. ? c.r : 0., c.g > -1. && c.g < 9999. ? c.g : 0., c.b > -1. && c.b < 9999. ? c.b : 0.); } 
      float zed(vec2 u) { float d = texture2D(tZ, u).r; return uProche * uLoin / (uLoin - d * (uLoin - uProche)); }
      void main() { vec2 c = vU - .5; float ab = uAberration * dot(c, c); vec2 u = vU + c * uChoc * -.03 * (1. - dot(c, c) * 2.); vec3 x = sain(vec3(texture2D(t, u + c * ab).r, texture2D(t, u).g, texture2D(t, u - c * ab).b)); float cr = uCreux > 0. ? mix(1., texture2D(tCreux, u).r, uCreux) : 1.; x *= mix(cr, 1., smoothstep(.6, 2.5, max(x.r, max(x.g, x.b))));
        if (uFlou > 0.) { float z = zed(u), k = clamp((abs(z - uNet) - uNetF) / (uNet * .55 + uNetF), 0., 1.); if (k > 0.) { vec2 e = pxF * .5; vec4 a = (texture2D(tFlouP, u - e) + texture2D(tFlouP, u + e) + texture2D(tFlouP, u + vec2(e.x, -e.y)) + texture2D(tFlouP, u + vec2(-e.x, e.y))) * .25, b = texture2D(tFlou, u); vec3 A = a.a > .0005 ? a.rgb / a.a : x, B = b.a > .0005 ? b.rgb / b.a : A; float F = uFlou * (z < uNet ? .8 : 1.), v = k * F; vec3 L = mix(x, k < .5 ? mix(x, A, k * 2.) : mix(A, B, k * 2. - 1.), F), N = v < .5 ? mix(x, A, v * 2.) : mix(A, B, v * 2. - 1.); x = mix(L, N, smoothstep(.3, .55, uFlou)); } }
        x += texture2D(tLueur, u).rgb * uLueur; x *= uExpo; x = aces(x); float l = dot(x, vec3(.2126, .7152, .0722)); x = mix(vec3(l), x, uSat); x = mix(x, x * x * (3. - 2. * x), uContraste); x += uOmbre * (1. - l) * (1. - l) + uClair * l * l;
        x *= 1. - uVignette * smoothstep(.18, .75, dot(c * vec2(1., .92), c * vec2(1., .92)) * 1.7); x += (h(gl_FragCoord.xy + fract(uTemps * 7.13) * 511.) - .5) * uGrain * (.35 + 1.4 * sqrt(l) * (1. - l)); x = mix(x, uVoileC, uVoile); x = max(x, 0.); gl_FragColor = vec4(mix(12.92 * x, 1.055 * pow(x, vec3(1. / 2.4)) - .055, step(.0031308, x)), 1.); }`,
      { t: { value: null }, tLueur: { value: null }, tFlou: { value: null }, tFlouP: { value: null }, pxF: { value: new T.Vector2() }, tZ: { value: null }, tCreux: { value: null }, uCreux: { value: 0 }, uLueur: { value: .55 }, uExpo: { value: 1 }, uGrain: { value: .03 }, uTemps: { value: 0 }, uVignette: { value: .55 }, uSat: { value: 1 }, uContraste: { value: .25 }, uAberration: { value: .006 }, uNet: { value: 5 }, uNetF: { value: 3 }, uFlou: { value: 0 }, uProche: { value: .1 }, uLoin: { value: 100 }, uVoile: { value: 0 }, uVoileC: { value: new T.Color(0, 0, 0) }, uChoc: { value: 0 }, uOmbre: { value: new T.Color(0, 0, 0) }, uClair: { value: new T.Color(0, 0, 0) }, px: { value: new T.Vector2() } });
    this.taille(l, h);
  }
  get u() { return this.fin.uniforms; }
  taille(l, h) {
    const T = THREE, C = (a, b, o = {}) => new T.WebGLRenderTarget(Math.max(2, Math.round(a)), Math.max(2, Math.round(b)), { type: this.type, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false, ...o });
    this.jeter(); this.l = l; this.h = h; this.scene = C(l, h, { depthBuffer: true, samples: this.qualite >= 1 ? 4 : 2 }); this.scene.depthTexture = new T.DepthTexture(l, h);
    this.B = [2, 4, 8, 16, 32].map(k => C(l / k, h / k)); this.H = [2, 4, 8, 16].map(k => C(l / k, h / k)); this.flou = [C(l / 2, h / 2), C(l / 4, h / 4), C(l / 2, h / 2)]; this.K = this.qualite >= 1 && this.ok ? [0, 1].map(() => C(l / 2, h / 2, { type: T.UnsignedByteType })) : [];
    this.Z = this.ok ? C(l / 2, h / 2, { format: 1028 }) : null; this.prof.uProfondeur.value = this.Z?.texture ?? null; this.prof.uEcran.value.set(l, h); this.tZ = NaN;
  }
  jeter() { for (const c of [this.scene, ...(this.B || []), ...(this.H || []), ...(this.flou || []), ...(this.K || []), this.Z]) c?.dispose(); this.scene?.depthTexture?.dispose(); }
  passe(m, cible) { this.quad.material = m; this.r.setRenderTarget(cible); this.r.render(this.sc, this.cam); }
  rendre(scene, camera, temps) {
    const r = this.r, u = this.u, F = (m, src, dst, c) => { m.uniforms.t.value = src.texture; m.uniforms.px.value.set(1 / src.width, 1 / src.height); this.passe(m, c || dst); };
    const tirer = () => { r.setRenderTarget(this.scene); r.clear(); r.render(scene, camera); }, sonder = () => { const z = this.recul.uniforms; z.t.value = this.scene.depthTexture; z.uProche.value = camera.near; z.uLoin.value = camera.far; this.passe(this.recul, this.Z); };
    if (this.Z) { /* la profondeur vient de l'image d'avant ; quand le plan vient de changer, on s'en passe le temps d'une image ; une image isolée la calcule d'abord */
      const d = this.prof.uDoux, o = this.oeil, v = this.vue; camera.updateMatrixWorld(); const e = camera.matrixWorld.elements, suit = Math.hypot(e[12] - o.x, e[13] - o.y, e[14] - o.z) < .8 && e[8] * v.x + e[9] * v.y + e[10] * v.z > .95; o.set(e[12], e[13], e[14]); v.set(e[8], e[9], e[10]);
      if (this.seule || !(Math.abs(temps - this.tZ) < 1)) { d.value = 0; tirer(); sonder(); d.value = 1; } else d.value = suit ? 1 : 0; this.tZ = temps;
    }
    tirer(); if (this.Z) sonder();
    F(this.seuil, this.scene, this.B[0]); for (let i = 1; i < 5; i++) F(this.baisse, this.B[i - 1], this.B[i]);
    let haut = this.B[4]; for (let i = 3; i >= 0; i--) { const m = this.monte.uniforms; m.t.value = haut.texture; m.b.value = this.B[i].texture; m.px.value.set(.5 / haut.width * 2, .5 / haut.height * 2); m.k.value = .85; this.passe(this.monte, this.H[i]); haut = this.H[i]; }
    if (u.uFlou.value > .01) { const a = this.flouA.uniforms, b = this.flouB.uniforms; a.tZ.value = this.scene.depthTexture; a.uNet.value = u.uNet.value; a.uNetF.value = u.uNetF.value; a.uProche.value = camera.near; a.uLoin.value = camera.far; F(this.flouA, this.scene, this.flou[0]); b.k.value = 4; F(this.flouB, this.flou[0], this.flou[1]); b.k.value = 0; F(this.flouB, this.flou[1], this.flou[2]); u.tFlou.value = this.flou[2].texture; u.tFlouP.value = this.flou[1].texture; u.pxF.value.set(1 / this.flou[1].width, 1 / this.flou[1].height); } else u.uFlou.value = 0;
    if (this.K.length && this.force !== 0) { const c = this.creux.uniforms, b = this.lisseC.uniforms, z = this.scene.depthTexture, [k0, k1] = this.K, e = camera.projectionMatrix.elements; c.t.value = b.tZ.value = z; c.uP.value.set(1 / e[0], 1 / e[5]); for (const q of [c, b]) { q.uProche.value = camera.near; q.uLoin.value = camera.far; q.px.value.set(1 / k0.width, 1 / k0.height); q.uT.value.set(this.scene.width, this.scene.height); } this.passe(this.creux, k0); b.t.value = k0.texture; b.sens.value.set(1, 0); this.passe(this.lisseC, k1); b.t.value = k1.texture; b.sens.value.set(0, 1); this.passe(this.lisseC, k0); u.tCreux.value = k0.texture; u.uCreux.value = this.force ?? .85; } else u.uCreux.value = 0;
    u.t.value = this.scene.texture; u.tLueur.value = this.H[0].texture; u.tZ.value = this.scene.depthTexture; u.uProche.value = camera.near; u.uLoin.value = camera.far; u.uTemps.value = temps; u.px.value.set(1 / this.l, 1 / this.h); this.passe(this.fin, null);
  }
}
