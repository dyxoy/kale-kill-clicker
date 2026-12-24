'use strict';
/* Kale : ses mains, ses fils rouges, son cabinet. Un film qui a besoin de lui monte la pièce une fois (`await f.cabinet()`), loin du décor,
   puis y passe quelques secondes quand il veut : l'histoire se fige, et l'on regarde celui qui la tire. */

/* ── des mains précises ── */
Object.assign(Acteur.prototype, {
  /** Le bout de chaque doigt, lu sur la peau du modèle : index, majeur, annulaire, auriculaire, pouce. */
  bouts(cote) {
    const B = this.modele.bouts ||= {}; if (B[cote]) return B[cote];
    const { position: P, skinIndex: I, skinWeight: W, genre: G } = this.modele.g.attributes, R = n => this.P[NO[n + cote]], { f, p } = this.repereMain(cote), v = V3(), chef = i => { let b = 0; for (let j = 1; j < 4; j++) if (W.getComponent(i, j) > W.getComponent(i, b)) b = j; return I.getComponent(i, b); }, D = [], T = [];
    for (let i = 0; i < P.count; i++) { if (Math.round(G.getX(i))) continue; const o = chef(i); if (o === NO['bouts' + cote]) { v.fromBufferAttribute(P, i).sub(R('bouts')); D.push({ v: v.clone(), s: v.dot(p), u: v.dot(f) }); } else if (o === NO['pouce' + cote]) { v.fromBufferAttribute(P, i).sub(R('pouce')); T.push({ v: v.clone(), u: v.length() }); } }
    const bout = (L, os) => { const m = Math.max(...L.map(q => q.u)), Q = L.filter(q => q.u > m - .007), c = V3(); for (const q of Q) c.add(q.v); return { os, v: c.divideScalar(Q.length) }; };
    D.sort((a, b) => b.s - a.s); const E = D.map((q, i) => [i ? D[i - 1].s - q.s : 0, i]).sort((a, b) => b[0] - a[0]).slice(0, 3).map(q => q[1]).sort((a, b) => a - b), bornes = [0, ...E, D.length];
    return B[cote] = [...[0, 1, 2, 3].map(k => bout(D.slice(bornes[k], bornes[k + 1]), 'bouts' + cote)), bout(T, 'pouce' + cote)];
  },
  /** Au repos : où vont les doigts (f), ce que regarde la paume (n), de quel côté est le pouce (p). */
  repereMain(cote) { const n = V3(...this.modele.h.prise[cote].paume).normalize(), f = this.P[NO['bouts' + cote]].clone().sub(this.P[NO['main' + cote]]); f.addScaledVector(n, -f.dot(n)).normalize(); return { f, n, p: cote === 'G' ? V3().crossVectors(n, f) : V3().crossVectors(f, n) }; },
  bout(cote, i, v = V3()) { const e = this.bouts(cote)[i]; return this.point(e.os, e.v.x, e.v.y, e.v.z, v); },
  /** Le même, dans le repère de la main, pour le poing qu'elle a. */
  boutLocal(cote, i) {
    const h = this.modele.h.prise[cote], k = this.poing[cote], e = this.bouts(cote)[i], P = n => this.P[NO[n + cote]], q = new THREE.Quaternion(); if (i === 4) return e.v.clone().applyQuaternion(q.setFromAxisAngle(V3(...h.pouce), k * .75)).add(P('pouce')).sub(P('main'));
    const a = V3(...h.plie); return e.v.clone().applyQuaternion(q.setFromAxisAngle(a, k * 1.65)).add(P('bouts')).sub(P('doigts')).applyQuaternion(q.setFromAxisAngle(a, k * 1.25)).add(P('doigts')).sub(P('main'));
  },
  /** La main tournée pour que ses doigts aillent vers `doigts` et que sa paume regarde `paume`. */
  mainVers(cote, doigts, paume, q = new THREE.Quaternion()) { const r = this.repereMain(cote), B = (f, n) => new THREE.Matrix4().makeBasis(f, n, V3().crossVectors(f, n)), n = paume.clone().normalize(), f = doigts.clone().addScaledVector(n, -doigts.dot(n)).normalize(); return q.setFromRotationMatrix(B(f, n).multiply(B(r.f, r.n).transpose())); }
});

/** Une main qui passe par des poses clés : [[t, { p : le point que touchent les doigts, d : où ils vont, n : ce que regarde la paume, poing }], …]. */
class Geste {
  constructor(A, cote, cles, { doigts = [0, 1], coude = null } = {}) {
    this.A = A; this.cote = cote; this.doigts = doigts; let v = { p: [0, 1, 0], d: [0, 0, 1], n: [0, -1, 0], poing: .15 }; this.K = cles.map(([t, o]) => ({ t, ...(v = { ...v, ...o }) })); this.p = V3(); this.d = V3(); this.n = V3(); this.q = new THREE.Quaternion(); this.c = V3(); this.poids = 1;
    const G = this; A.ik[cote] = { cible: () => G.c, q: () => G.q, coude, get poids() { return G.poids; } }; this.a(cles[0][0]);
  }
  a(t) {
    const L = this.K; let i = 0; while (i < L.length - 1 && L[i + 1].t <= t) i++; const A = L[i], B = L[Math.min(i + 1, L.length - 1)], k = A === B ? 0 : AISANCES.doux(borne((t - A.t) / Math.max(1e-3, B.t - A.t)));
    this.p.copy(enV(A.p)).lerp(enV(B.p), k); this.d.set(...A.d).lerp(V3(...B.d), k); this.n.set(...A.n).lerp(V3(...B.n), k); const poing = this.A.poing[this.cote] = mele(A.poing, B.poing, k); void poing; this.A.mainVers(this.cote, this.d, this.n, this.q);
    const o = V3(); for (const j of this.doigts) o.add(this.A.boutLocal(this.cote, j)); this.c.copy(this.p).sub(o.divideScalar(this.doigts.length).multiplyScalar(this.A.ech).applyQuaternion(this.q)); return this;
  }
}

/** Des ficelles, toutes dans un seul maillage. `L` : [{ a, b, mou, r, montre, vibre }] ; les bouts sont des points ou des fonctions. */
class Ficelles {
  constructor(f, L, { c = 0xc81414, lueur = .5, n = 18, r = .0011, cotes = 5, brume = true } = {}) {
    this.f = f; this.L = L.map(q => ({ mou: .01, r, montre: 1, vibre: 0, ...q })); this.n = n; this.m = cotes; const N = L.length * (n + 1) * cotes, I = [], g = this.g = new THREE.BufferGeometry(), U = new Float32Array(N * 2);
    this.P = new THREE.BufferAttribute(new Float32Array(N * 3), 3); this.N = new THREE.BufferAttribute(new Float32Array(N * 3), 3); this.P.setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', this.P); g.setAttribute('normal', this.N); g.setAttribute('uv', this.U = new THREE.BufferAttribute(U, 2));
    for (let s = 0; s < L.length; s++) for (let i = 0; i < n; i++) for (let j = 0; j < cotes; j++) { const o = s * (n + 1) * cotes, k = (j + 1) % cotes, a = o + i * cotes; I.push(a + j, a + cotes + j, a + cotes + k, a + j, a + cotes + k, a + k); } g.setIndex(I);
    const m = this.mat = new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: lueur, roughness: .75, fog: brume }); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vFil;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFil = uv;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vFil;').replace('#include <map_fragment>', 'float tors = fract(vFil.x * 340. + vFil.y * 2.), fr = 1. - smoothstep(.3, 1.2, fwidth(vFil.x * 340.)); diffuseColor.rgb *= mix(1., .45 + .75 * smoothstep(.02, .3, tors) * smoothstep(.98, .7, tors), fr);').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= mix(1., .4 + .8 * smoothstep(.0, .5, tors), fr);'); };
    const M = this.maille = new THREE.Mesh(g, m); M.frustumCulled = false; M.castShadow = true; f.scene.add(M); this.v = [V3(), V3(), V3(), V3(), V3(), V3(), V3()]; this.maj(); f.suites.push(this.fn = () => { if (M.visible) this.maj(); });
  }
  maj() {
    const { n, m } = this, P = this.P.array, N = this.N.array, U = this.U.array, [p, q, d, u, w, A, B] = this.v; let o = 0;
    for (const [s, l] of this.L.entries()) {
      A.copy(enV(l.a)); B.copy(enV(l.b)); const L = A.distanceTo(B), fr = l.vibre ? l.vibre * Math.sin(this.f.tr * 190 + s * 2) : 0, r = l.montre > .001 ? l.r : 0;
      d.subVectors(B, A).normalize(); u.crossVectors(d, Math.abs(d.y) > .9 ? Acteur.X : Acteur.HAUT).normalize(); w.crossVectors(d, u);
      for (let i = 0; i <= n; i++) { const t = i / n * borne(l.montre), c = 4 * t * (1 - t), x = l.onde ? l.onde(t, this.f.tr) : 0; p.lerpVectors(A, B, t); p.y -= l.mou * c; p.addScaledVector(u, fr * Math.sin(Math.PI * t) + x); for (let j = 0; j < m; j++, o++) { const a = j / m * 6.2832, x = Math.cos(a), y = Math.sin(a), k = o * 3; N[k] = u.x * x + w.x * y; N[k + 1] = u.y * x + w.y * y; N[k + 2] = u.z * x + w.z * y; P[k] = p.x + N[k] * r; P[k + 1] = p.y + N[k + 1] * r; P[k + 2] = p.z + N[k + 2] * r; U[o * 2] = t * L / (l.pas || 1); U[o * 2 + 1] = j / m; } }
    } void q; this.P.needsUpdate = this.N.needsUpdate = this.U.needsUpdate = true; return this;
  }
  set lueur(v) { this.mat.emissiveIntensity = v; }
}

/* ── les matières polies de la pièce : la laque, le jade, la bakélite ── */
/** Ce que voit un reflet : la lanterne, et la fenêtre avec ses croisillons. */
const GLSL_REFLETS = `vec3 autour(vec3 P, vec3 R) { vec3 d = uLant - P; float L = length(d), a = acos(clamp(dot(R, d / L), -1., 1.)), w = atan(.11 / L); vec3 c = uLantC * (smoothstep(w * 1.5 + uRude * .5, w * .4, a) * 2.2 + .10 * exp(-a * 2.2));
  if (R.z < -.02) { float t = (uFenZ - P.z) / R.z; vec2 q = P.xy + R.xy * t - uFen.xy, e = vec2(.04 + uRude * t * .35); vec2 k = smoothstep(uFen.zw + e, uFen.zw - e, abs(q)); vec2 g = abs(fract(q / vec2(.24, .25)) - .5); float gr = mix(1., smoothstep(.02, .10, .5 - max(g.x, g.y)), exp(-uRude * t * 3.)); c += uFenC * k.x * k.y * gr; } return c; }`;
/** Une surface lisse où se reflètent la lanterne et la fenêtre. `C` : le cabinet. */
function matiereLaque(C, { c = '#1a0506', rude = .22, force = 1, fond = null } = {}) {
  const m = new THREE.MeshStandardMaterial({ color: c, roughness: Math.max(.18, rude), metalness: 0, side: THREE.DoubleSide }); m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uLant: C.u.lant, uLantC: C.u.lantC, uFen: C.u.fen, uFenZ: C.u.fenZ, uFenC: C.u.fenC, uRude: { value: rude }, uForce: { value: force } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMonde, vRepos; varying float vCreux; attribute vec4 teinte;').replace('#include <project_vertex>', '#include <project_vertex>\nvRepos = position; vCreux = teinte.a;\n{ vec4 q = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\nq = instanceMatrix * q;\n#endif\nvMonde = (modelMatrix * q).xyz; }');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vMonde, vRepos; varying float vCreux; uniform vec3 uLant, uLantC, uFenC; uniform vec4 uFen; uniform float uFenZ, uRude, uForce; ${GLSL_BRUIT}
${GLSL_REFLETS}`)
      .replace('#include <map_fragment>', fond || '')
      .replace('#include <aomap_fragment>', '{ vec3 V = normalize(vViewPosition), R = inverseTransformDirection(reflect(-V, normal), viewMatrix); float F = .045 + .955 * pow(1. - saturate(dot(normal, V)), 5.); reflectedLight.indirectSpecular += autour(vMonde, R) * F * uForce; }'); };
  m.customProgramCacheKey = () => 'laque' + (fond ? fond.length : 0); return m;
}

Object.assign(Film.prototype, {
  /** Un objet tourné : `profil` [[rayon, hauteur], …], et sa matière. */
  tourne(profil, m, n = 40) { const g = new THREE.LatheGeometry(profil.map(p => new THREE.Vector2(p[0], p[1])), n), t = new THREE.Mesh(g, m); t.castShadow = t.receiveShadow = true; t.frustumCulled = false; return t; },

  /** Le cabinet de Kale. `partie` : la position, en notation FEN ; `carte` : réglages de la carte au mur ; `quoi` : objets posés sur la table. */
  async cabinet({ partie = null, carte = null, quoi = [], X0 = 400 } = {}) {
    const f = this, C = f.kale = { X0, objets: [], u: { lant: { value: V3(X0 - .74, 1.36, -.02) }, lantC: { value: new THREE.Vector3(3.4, 1.75, .72) }, fen: { value: new THREE.Vector4(X0, 1.62, 1.05, .74) }, fenZ: { value: -2.1 }, fenC: { value: new THREE.Vector3(.20, .27, .40) } } }, P = C.p = (x, y, z) => V3(X0 + x, y, z), garde = (...o) => { C.objets.push(...o); return o[0]; }, pose = (m, x, y, z, a = 0) => { m.position.set(X0 + x, y, z); m.rotation.y = a; f.scene.add(m); return garde(m); };
    /* la pièce : plancher, murs, fenêtre à claire-voie, étagère */
    const B = [[0, -.05, 0, 6, .1, 6, 7, '#2a1a12'], [0, 1.6, -2.36, 6, 3.4, .1, 22, '#241a1a'], [2.6, 1.6, 0, .1, 3.4, 5, 22, '#241a1a'], [-2.3, 1.6, 0, .1, 3.4, 5, 22, '#2a1e1c']], bois = '#1c0f0b';
    { const y = 1.62, L = 1.05, H = .74, z = -2.10, b = (x, yy, l, h, e = .034) => B.push([x, y + yy, z, l, h, e, 7, bois]); for (const s of [-1, 1]) { b(s * (L + .05), 0, .10, H * 2 + .2, .09); b(0, s * (H + .05), L * 2 + .2, .10, .09); } b(0, 0, .055, H * 2, .06); for (const c of [-1, 1]) for (const [i, k] of [0, 1, 2].entries()) { const cx = c * (L / 2 + .012), l = (L / 2 - .02) - k * .125, h = H - .02 - k * .16; if (k) { b(cx, h, l * 2, .018); b(cx, -h, l * 2, .018); b(cx - l, 0, .018, h * 2); b(cx + l, 0, .018, h * 2); } if (i < 2) { const l2 = l - .125, h2 = h - .16; for (const s of [-1, 1]) { for (const u of [-.45, 0, .45]) b(cx + u * l, s * (h + h2) / 2, .016, h - h2); for (const u of [-.5, .5]) b(cx + s * (l + l2) / 2, u * h, l - l2, .016); } } else { b(cx, 0, .016, h * 2); b(cx, 0, l * 2, .016); } } }
    for (const y of [.86, 1.32, 1.78]) B.push([1.92, y, -1.94, 1.24, .035, .42, 7, bois]); for (const x of [1.32, 2.52]) B.push([x, 1.1, -1.94, .045, 2.2, .42, 7, bois]);
    const h = des(11); for (const [x, y, n] of [[1.50, .8775, 3], [1.98, .8775, 3], [1.62, 1.3375, 2], [2.16, 1.3375, 2], [1.80, 1.7975, 3]]) { let yy = y; for (let i = 0; i < n; i++) { const l = .30 - i * .04 + h() * .05, H = .07 + h() * .05, p = .22 + h() * .06, a = (h() - .5) * .3; B.push([x, yy + H / 2, -1.93, l, H, p, 22, ['#9a7446', '#8a6638', '#a88050'][i % 3], a], [x, yy + H / 2, -1.93, .008, H + .004, p + .004, 1, '#a01410', a], [x, yy + H / 2, -1.93, l + .004, H + .004, .008, 1, '#a01410', a]); yy += H; } }
    /* la table et ses pieds */
    for (const [x, z] of [[-.60, -.30], [.60, -.30], [-.60, .30], [.60, .30]]) B.push([x, .35, z, .055, .70, .055, 7, '#160807']); B.push([0, .655, -.34, 1.2, .07, .03, 7, '#160807'], [0, .655, .34, 1.2, .07, .03, 7, '#160807'], [0, .30, -.86, .46, .05, .42, 7, '#1a0c0a']);
    const murs = f.batir(B.map(q => [X0 + q[0], ...q.slice(1)])); garde(murs); murs.castShadow = false; const laque = C.laque = matiereLaque(C, { c: '#1d0406', rude: .16, force: 1.3 }), plateau = new THREE.Mesh(new THREE.BoxGeometry(1.36, .036, .78, 1, 1, 1), laque); plateau.castShadow = plateau.receiveShadow = true; plateau.frustumCulled = false; pose(plateau, 0, .722, 0);
    /* dehors : la lune dans la brume, des bambous */
    { const c = document.createElement('canvas'), L = c.width = 512, H = c.height = 360, x = c.getContext('2d'), g = x.createRadialGradient(L * .64, H * .34, 8, L * .60, H * .42, L * .62); g.addColorStop(0, '#dfe9f6'); g.addColorStop(.10, '#9db4d2'); g.addColorStop(.42, '#4a6488'); g.addColorStop(1, '#141d30'); x.fillStyle = g; x.fillRect(0, 0, L, H); x.filter = 'blur(1.6px)'; const a = des(4); for (let i = 0; i < 9; i++) { let X = L * (.04 + .115 * i + .05 * a()); x.strokeStyle = `rgba(10,16,26,${.35 + .4 * a()})`; x.lineWidth = 4 + 6 * a(); x.beginPath(); x.moveTo(X, H); const p = (a() - .5) * 60; x.lineTo(X + p, 0); x.stroke(); for (let j = 0; j < 7; j++) { const t = a(), u = X + p * t, v = H * (1 - t), d = a() < .5 ? -1 : 1; x.lineWidth = 2 + 2 * a(); x.beginPath(); x.moveTo(u, v); x.quadraticCurveTo(u + d * 18, v + 2, u + d * (30 + 30 * a()), v + 16 + 20 * a()); x.stroke(); } }
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 1.85), new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(.62, .62, .66), fog: false })); pose(m, 0, 1.62, -2.27); }
    /* la lanterne de papier */
    { const m = new THREE.MeshStandardMaterial({ color: 0xf2dcb0, roughness: .9, side: THREE.DoubleSide, emissive: 0xffa54a, emissiveIntensity: 1.5 }); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vL;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL = position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vL;').replace('#include <emissivemap_fragment>', 'float cote = abs(fract(vL.y * 46.) - .5) * 2.; totalEmissiveRadiance *= (.35 + 1.5 * exp(-pow((vL.y + .05) * 7.5, 2.))) * mix(1., .55, smoothstep(.72, .95, cote)); '); };
      const L = f.tourne([[.045, -.17], [.085, -.155], [.112, -.10], [.120, 0], [.112, .10], [.085, .155], [.045, .17]], m, 32); L.castShadow = false; pose(L, -.74, 1.36, -.02); const n = matiereLaque(C, { c: '#120304', rude: .3 }); for (const y of [-.176, .176]) { const b = f.tourne([[.0, -.012], [.052, -.012], [.052, .012], [0, .012]], n, 24); b.castShadow = false; pose(b, -.74, 1.36 + y, -.02); } const g = new THREE.Mesh(new THREE.CylinderGeometry(.0022, .0022, 1.6, 5), new THREE.MeshStandardMaterial({ color: 0x120304 })); pose(g, -.74, 2.34, -.02); C.lanterne = L; }
    await f._echiquier(C, partie, pose, garde); for (const q of quoi) await f['_' + q](C, pose, garde); if (carte) f._carteKale(C, carte, garde);
    /* les fils qui traversent la pièce */
    const F = []; for (let i = 0; i < 15; i++) { const a = h(), b = h(), z = i < 11 ? -1.85 + 1.0 * h() : .55 + .5 * h(); F.push({ a: P(-2.2, 1.0 + 1.3 * a, z), b: P(2.5, .9 + 1.5 * b, z - .5 + h()), mou: .01 + .05 * h(), r: .0011 }); } C.toile = new Ficelles(f, F, { c: 0x8c0c0c, lueur: .30, n: 10 }); garde(C.toile.maille);
    /* lui */
    const K = C.K = await f.acteur('kale', { clip: 'assis' in Cine.clips ? 'assis' : 'repos', pas: false }); retirer(f.acteurs, K); K.sol = () => 0; K.placer(X0, -.66, 0); f.asseoir(K, 'chaise', { h: .58 }); K.poing = { G: .2, D: .2 }; garde(K.racine, ...Object.values(K.pieces));
    C.nuees = new Nuees(f.scene, f.U, 90); for (const l of C.nuees.lots) garde(l.maille); C.montrer = oui => { for (const o of C.objets) o.visible = oui; }; C.montrer(false);
    /** Les lumières de la pièce : la lanterne d'un côté, la lune derrière. `sur` : ce que l'ombre suit ; `r` : la taille de ce qu'elle couvre, plus petit = plus net. */
    C.lumiere = ({ sur = () => K.tetePos(), r = 1.0, chaud = 1, froid = 1, face = .10, amb = .34, expo = 1.12 } = {}) => {
      f.brume(0x07080d, .035); f.eclairer({ cle: [-.80, .34, .50], cleC: 0xffb066, cleI: 2.5 * chaud, contre: [.55, .62, -.80], contreC: 0x86a8f0, contreI: 2.1 * froid, face, faceC: 0xc8d4f0, haut: 0x5a6484, bas: 0x3a2018, amb, ciel: 0x2c3850, sol: 0x2a140c });
      f.etalonner({ expo, contraste: .34, sat: 1.04, ombre: [.002, .001, .010], clair: [.020, .004, -.014], lueur: .5, grain: .012, vignette: .6, seuil: 1 }); f.ombreA = sur; f.ombreR = r; f.lampe(0, C.u.lant.value, .55 * chaud, 0xffa050, 4, .05); f.lampe(1, P(0, 1.9, -1.9), .8 * froid, 0x7c9cf0, 5, 0); return C;
    };
    /** Tout ce qu'il faut à un aparté : `f.aparte(t, T, C.scene({ plans, … }))`. */
    C.scene = ({ entrer, sortir, maj, lum, ...L }) => ({ seul: () => C.objets, acteurs: [K], ...L, entrer: g => { C.montrer(true); C.lumiere(lum); entrer?.(g, C); }, maj: (d, t) => { C.nuees.maj(d, g_, 0); maj?.(d, t); }, sortir: g => { sortir?.(g, C); C.montrer(false); } }); const g_ = lin(0x07080d);
    return C;
  },

  /** L'échiquier et ses pièces. `C.case('e4')` : le milieu d'une case, sur le bois ; `C.pieces.e4` : ce qui s'y tient. Kale joue les blancs : a1 est à sa droite. */
  async _echiquier(C, partie, pose, garde) {
    const f = this, c0 = C.c0 = .050, haut = C.haut = .772, bois = matiereDecor(f.U, { neige: 0, rugosite: .5 }), b0 = bois.onBeforeCompile;
    bois.onBeforeCompile = s => { b0(s); Object.assign(s.uniforms, { uLant: C.u.lant, uLantC: C.u.lantC, uFen: C.u.fen, uFenZ: C.u.fenZ, uFenC: C.u.fenC, uRude: { value: .30 } }); s.fragmentShader = s.fragmentShader.replace('void main() {', `uniform vec3 uLant, uLantC, uFenC; uniform vec4 uFen; uniform float uFenZ, uRude;\n${GLSL_REFLETS}\nvoid main() {`)
      .replace('diffuseColor.rgb = teint;', `diffuseColor.rgb = teint; float laque = 0.; if (nR.y > .5) { vec2 q = (vPm.xz - vec2(${C.X0.toFixed(1)}, 0.)) / ${c0.toFixed(3)}, a = abs(q), fw = max(fwidth(q), vec2(.004)); float m = max(a.x, a.y), g = dot(teint, vec3(.33)) / .35; vec2 b = floor(q); float noir = mod(b.x + b.y, 2.); vec2 e = abs(fract(q) - .5), jo = smoothstep(.494 - fw, vec2(.497), e); vec3 clair = vec3(.60, .40, .20) * (.55 + .5 * g), fonce = vec3(.040, .017, .012) * (.4 + .7 * g); float w = max(fw.x, fw.y);
        diffuseColor.rgb = mix(clair, fonce, noir) * (1. - .55 * max(jo.x, jo.y)); laque = 1.; rug = .33; M.g *= .05; float bord = smoothstep(4. - w, 4. + w, m); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.034, .013, .010) * (.4 + .7 * g), bord); float fil = smoothstep(.030 + w, .030, abs(m - 4.13)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.46, .020, .014), fil); }`)
      .replace('reflectedLight.indirectDiffuse *= ao;', 'reflectedLight.indirectDiffuse *= ao; if (laque > 0.) { vec3 V = normalize(vViewPosition), R = inverseTransformDirection(reflect(-V, normal), viewMatrix); float F = .045 + .955 * pow(1. - saturate(dot(normal, V)), 5.); reflectedLight.indirectSpecular += autour(vPm, R) * F; }'); }; bois.customProgramCacheKey = () => 'echiquier';
    const G = f.batir([[C.X0, haut - .016, 0, .452, .032, .452, 7, '#c8995a']]); G.material = bois; garde(G);
    C.case = (c, y = 0) => V3(C.X0 + (3.5 - (c.charCodeAt(0) - 97)) * c0, haut + y, (+c[1] - 4.5) * c0);
    if (!Cine.brut['echec-pion']) await Cine.script('modeles/echecs.js'); const M = C.modeles = {}; for (const [k, n] of [['p', 'pion'], ['t', 'tour'], ['c', 'cavalier'], ['f', 'fou'], ['d', 'dame'], ['r', 'roi']]) M[k] = (await Cine.modele('echec-' + n)).g;
    C.ivoire = matiereLaque(C, { c: '#e2d6bd', rude: .25, force: 1, fond: 'diffuseColor.rgb *= .30 + .70 * vCreux; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.02, .80, .52), (1. - vCreux) * .8); { float v = bruit3(vRepos * vec3(420., 34., 420.)); diffuseColor.rgb *= .92 + .12 * v; }' }); C.ebene = matiereLaque(C, { c: '#0c0a0b', rude: .27, force: 1.15, fond: 'diffuseColor.rgb *= .35 + .65 * vCreux; { float v = bruit3(vRepos * vec3(520., 40., 520.)); diffuseColor.rgb *= .6 + .8 * v; }' });
    /** Une pièce : 'C' (blanche) ou 'c' (noire). Un cavalier regarde l'adversaire. */
    C.piece = k => { const b = k === k.toUpperCase(), p = new THREE.Mesh(M[k.toLowerCase()], b ? C.ivoire : C.ebene); p.castShadow = p.receiveShadow = true; p.frustumCulled = false; p.rotation.y = b ? 0 : Math.PI; p.userData.k = k; f.scene.add(p); C.objets.push(p); return p; };
    C.poser = (k, c) => { const p = typeof k === 'string' ? C.piece(k) : k; p.position.copy(C.case(c)); if (C.pieces[c] && C.pieces[c] !== p) C.pieces[c].position.y = -9; C.pieces[c] = p; return p; };
    C.pieces = {}; const a = des(5); (partie || PARTIE).split('/').forEach((l, j) => { let i = 0; for (const ch of l) { if (ch > '0' && ch < '9') { i += +ch; continue; } const k = { p: 'p', r: 't', n: 'c', b: 'f', q: 'd', k: 'r' }[ch.toLowerCase()], p = C.poser(ch === ch.toUpperCase() ? k.toUpperCase() : k, 'abcdefgh'[i] + (8 - j)); p.position.x += (a() - .5) * .004; p.position.z += (a() - .5) * .004; p.rotation.y += (a() - .5) * (k === 'c' ? .24 : 3); i++; } });
    /* celles qu'on a déjà prises, couchées ou debout au bord de la table */
    for (const [k, x, z, r] of [['p', .30, .02, 0], ['p', .335, .075, 0], ['p', .29, .12, 1.45], ['f', .345, -.03, 0], ['P', -.30, -.05, 0], ['P', -.335, .01, 0], ['T', -.31, .08, 0]]) { const p = C.piece(k); p.position.set(C.X0 + x, .741 + (r ? .0148 : 0), z); p.rotation.set(0, a() * 6, r); }
  }
});

/** La partie, vue par les échecs : les noirs ont fermé la porte, le cavalier blanc est seul au milieu d'eux. */
const PARTIE = 'r2q1rk1/1b2bppp/p1pp1n2/2p1N3/3pP1p1/1P1P2n1/PBP2PPP/R2Q1RK1';
