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
    this.A = A; this.cote = cote; this.doigts = doigts; let v = { p: [0, 1, 0], d: [0, 0, 1], n: [0, -1, 0], poing: .15 }; this.K = cles.map(([t, o]) => ({ t, ...(v = { ...v, arc: 0, aise: null, ...o }) })); this.p = V3(); this.d = V3(); this.n = V3(); this.q = new THREE.Quaternion(); this.c = V3(); this.poids = 1;
    const G = this; A.ik[cote] = { cible: () => G.c, q: () => G.q, coude, get poids() { return G.poids; } }; this.a(cles[0][0]);
  }
  a(t) {
    const L = this.K; let i = 0; while (i < L.length - 1 && L[i + 1].t <= t) i++; const A = L[i], B = L[Math.min(i + 1, L.length - 1)], k = A === B ? 0 : AISANCES[B.aise || 'doux'](borne((t - A.t) / Math.max(1e-3, B.t - A.t)));
    this.p.copy(enV(A.p)).lerp(enV(B.p), k); if (B.arc && A !== B) this.p.y += B.arc * Math.sin(Math.PI * k); this.d.set(...A.d).lerp(V3(...B.d), k); this.n.set(...A.n).lerp(V3(...B.n), k); const poing = this.A.poing[this.cote] = mele(A.poing, B.poing, k); void poing; this.A.mainVers(this.cote, this.d, this.n, this.q);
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
    for (const [x, z] of [[-.60, -.30], [.60, -.30], [-.60, .30], [.60, .30]]) B.push([x, .35, z, .055, .70, .055, 7, '#160807']); B.push([0, .655, -.34, 1.2, .07, .03, 7, '#160807'], [0, .655, .34, 1.2, .07, .03, 7, '#160807'], [0, .30, -.78, .46, .05, .42, 7, '#1a0c0a']);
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
    const K = C.K = await f.acteur('kale', { clip: 'assis' in Cine.clips ? 'assis' : 'repos', pas: false }); retirer(f.acteurs, K); K.sol = () => 0; K.placer(X0, -.58, 0); f.asseoir(K, 'chaise', { h: .58 }); K.poing = { G: .2, D: .2 }; garde(K.racine, ...Object.values(K.pieces));
    C.nuees = new Nuees(f.scene, f.U, 90); for (const l of C.nuees.lots) garde(l.maille); C.montrer = oui => { for (const o of C.objets) o.visible = oui; }; C.montrer(false);
    /** Les lumières de la pièce : la lanterne d'un côté, la lune derrière. `sur` : ce que l'ombre suit ; `r` : la taille de ce qu'elle couvre, plus petit = plus net. */
    C.lumiere = ({ sur = () => K.tetePos(), r = 1.0, chaud = 1, froid = 1, face = .10, amb = .34, expo = 1.12 } = {}) => {
      f.brume(0x07080d, .035); f.eclairer({ cle: [-.80, .34, .50], cleC: 0xffb066, cleI: 2.5 * chaud, contre: [.55, .62, -.80], contreC: 0x86a8f0, contreI: 2.1 * froid, face, faceC: 0xc8d4f0, haut: 0x5a6484, bas: 0x3a2018, amb, ciel: 0x2c3850, sol: 0x2a140c });
      f.etalonner({ expo, contraste: .34, sat: 1.04, ombre: [.002, .001, .010], clair: [.020, .004, -.014], lueur: .5, grain: .012, vignette: .6, seuil: 1 }); f.ombreA = sur; f.ombreR = r; f.lampe(0, C.u.lant.value, .55 * chaud, 0xffa050, 4, .05); f.lampe(1, P(0, 1.9, -1.9), .8 * froid, 0x7c9cf0, 5, 0); return C;
    };
    /** Tout ce qu'il faut à un aparté : `f.aparte(t, T, C.scene({ plans, … }))`. */
    C.scene = ({ entrer, sortir, maj, lum, ...L }) => ({ seul: () => C.objets, acteurs: [K], ...L, entrer: g => { neigeux = f.U.uNeige.value; f.U.uNeige.value = 0; C.montrer(true); C.lumiere(lum); entrer?.(g, C); }, maj: (d, t) => { C.nuees.maj(d, g_, 0); maj?.(d, t); }, sortir: g => { sortir?.(g, C); C.montrer(false); f.U.uNeige.value = neigeux; } }); const g_ = lin(0x07080d); let neigeux = 0;
    return C;
  },

  /** L'échiquier et ses pièces. `C.case('e4')` : le milieu d'une case, sur le bois ; `C.pieces.e4` : ce qui s'y tient. Kale joue les blancs, assis derrière la première rangée. */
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
    /** Kale déplace une pièce : la main arrive, pince, lève, pose, se retire. Rend une fonction à appeler avec le temps, à partir de 0 ; elle vaut vrai quand la pièce vient de toucher le bois. `tombe` : la pièce prise bascule. */
    C.coup = ({ de, vers, monte = .075, v = 1, d = [.35, -.55, .75], n = [.6, -.6, -.3], de0 = [-.30, 1.0, -.20], fin = de0, tombe = true, garder = 0, pince = .60 }) => {
      const p = C.pieces[de], H = { p: .040, t: .040, c: .056, f: .056, d: .070, r: .076 }[p.userData.k.toLowerCase()], A = C.case(de, H), B = C.case(vers, H), T = t => t / v, X = (q, x, y, z) => q.clone().add(V3(x, y, z)), P0 = V3(C.X0 + de0[0], de0[1], de0[2]), P1 = V3(C.X0 + fin[0], fin[1], fin[2]), prise = C.pieces[vers] && C.pieces[vers] !== p ? C.pieces[vers] : null, e0 = p.position.clone();
      const G = new Geste(C.K, 'D', [[0, { p: P0, d: [.15, -.35, .9], n: [.3, -.9, -.2], poing: .25 }], [T(.70), { p: X(A, -.012, .040, -.016), d, n, poing: pince - .22 }], [T(.95), { p: A }], [T(1.15), { poing: pince }], [T(1.20), {}], [T(1.85), { p: X(B, 0, .012, 0), arc: monte }], [T(1.98 + garder), {}], [T(2.06 + garder), { p: B, aise: 'part' }], [T(2.25 + garder), {}], [T(2.42 + garder), { poing: pince - .20 }], [T(2.75 + garder), { p: X(B, -.03, .060, -.03) }], [T(3.4 + garder), { p: P1, d: [.15, -.35, .9], n: [.3, -.9, -.2], poing: .22 }]], { doigts: [0, 4] }), t1 = T(1.17), t2 = T(2.06 + garder); let pose = false, chute = 0;
      const S = { G, fin: T(3.4 + garder), touche: t2, prend: t1, piece: p, a(t, dt = 0) { G.a(t); C.K.penche.x = .16 + .30 * doux(0, T(.8), t) * doux(T(3.4 + garder), T(2.6 + garder), t); let neuf = false; if (t >= t1 && t < t2) { p.position.copy(G.p).y -= H; p.position.x += (e0.x - A.x) * (1 - doux(t1, t2, t)); p.position.z += (e0.z - A.z) * (1 - doux(t1, t2, t)); } else if (t >= t2 && !pose) { pose = neuf = true; delete C.pieces[de]; C.pieces[vers] = p; p.position.copy(C.case(vers)); }
        if (prise && tombe && t > t2 - .05) { chute = Math.min(1, chute + dt * 2.6); const a = chute * chute; prise.rotation.x = 1.50 * a; prise.position.copy(C.case(vers)).add(V3(.004, .013 * a, .020 + .030 * chute)); } return neuf; } }; return S;
    };
    C.pieces = {}; const a = des(5); (partie || PARTIE).split('/').forEach((l, j) => { let i = 0; for (const ch of l) { if (ch > '0' && ch < '9') { i += +ch; continue; } const k = { p: 'p', r: 't', n: 'c', b: 'f', q: 'd', k: 'r' }[ch.toLowerCase()], p = C.poser(ch === ch.toUpperCase() ? k.toUpperCase() : k, 'abcdefgh'[i] + (8 - j)); p.position.x += (a() - .5) * .004; p.position.z += (a() - .5) * .004; p.rotation.y += (a() - .5) * (k === 'c' ? .24 : 3); i++; } });
    /* celles qu'on a déjà prises, couchées ou debout au bord de la table */
    for (const [k, x, z, r] of [['p', .30, .02, 0], ['p', .335, .075, 0], ['p', .29, .12, 1.45], ['f', .345, -.03, 0], ['P', -.30, -.05, 0], ['P', -.335, .01, 0], ['T', -.31, .08, 0]]) { const p = C.piece(k); p.position.set(C.X0 + x, .741 + (r ? .0148 : 0), z); p.rotation.set(0, a() * 6, r); }
  }
});

Object.assign(Film.prototype, {
  /** Le marionnettiste : Kale, immense, tient au creux d'une main un homme qui pend aux fils de l'autre. Tout est à l'échelle de l'homme ; `M.q(x, y, z)` parle dans l'échelle de Kale. */
  async marionnette({ pantin = 'arham', ajouts = ['bottes', 'chale'], sabre = true, X0 = 900, s = 11.5, sol = .11 } = {}) {
    const f = this, y0 = 1.08, M = f.pantin = { X0, s, objets: [], tire: 0, u: { lant: { value: V3(X0 + 9, 14, 16) }, lantC: { value: new THREE.Vector3(2.4, 1.5, .9) }, fen: { value: new THREE.Vector4(X0, 8, 14, 9) }, fenZ: { value: -24 }, fenC: { value: new THREE.Vector3(.5, .03, .02) } } }, Q = M.q = (x, y, z) => V3(X0 + x * s, (y - y0) * s, z * s), garde = (...o) => { M.objets.push(...o); return o[0]; };
    /* le fond : une braise derrière lui, le noir au-dessus */
    { const c = document.createElement('canvas'), L = c.width = 512, H = c.height = 512, x = c.getContext('2d'); x.fillStyle = '#050304'; x.fillRect(0, 0, L, H); for (const [X, Y, r, k] of [[.5, .62, .46, '120,10,6'], [.30, .74, .30, '150,18,8'], [.72, .70, .32, '140,14,8'], [.5, .50, .26, '90,8,8']]) { const g = x.createRadialGradient(L * X, H * Y, 4, L * X, H * Y, L * r); g.addColorStop(0, `rgba(${k},.62)`); g.addColorStop(.5, `rgba(${k},.20)`); g.addColorStop(1, `rgba(${k},0)`); x.fillStyle = g; x.fillRect(0, 0, L, H); } const a = des(8); x.filter = 'blur(14px)'; for (let i = 0; i < 60; i++) { x.fillStyle = `rgba(${a() < .5 ? '4,2,3' : '70,8,6'},${.10 + .16 * a()})`; x.beginPath(); x.ellipse(L * a(), H * (.35 + .6 * a()), 30 + 70 * a(), 10 + 26 * a(), a() * 3, 0, 7); x.fill(); }
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(5.6 * s, 4.2 * s), new THREE.MeshBasicMaterial({ map: t, fog: false, depthWrite: false })); m.renderOrder = -5; m.position.copy(Q(0, 1.62, -1.9)); f.scene.add(m); garde(m); M.fond = m; }
    /* Kale */
    const K = M.K = await f.acteur('kale', { clip: 'repos', pas: false, ech: s }); retirer(f.acteurs, K); K.sol = () => -y0 * s; K.placer(X0, 0, 0); garde(K.racine, ...Object.values(K.pieces));
    /* le socle : l'homme n'est qu'une pièce de plus */
    M.ivoire = matiereLaque(M, { c: '#d8ccb4', rude: .30, force: .8 }); const socle = f.tourne([[0, 0], [.335, 0], [.345, .012], [.345, .030], [.318, .046], [.318, .056], [.332, .066], [.326, .082], [.290, .094], [.286, .102], [.275, sol], [0, sol]], M.ivoire, 56); { const g = socle.geometry, n = g.attributes.position.count, t = new Float32Array(n * 4).fill(1); g.setAttribute('teinte', new THREE.BufferAttribute(t, 4)); } socle.position.set(X0, 0, .44 * s); f.scene.add(socle); garde(socle); M.socle = socle;
    { const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = 128; const g = x.createRadialGradient(64, 64, 2, 64, 64, 63); g.addColorStop(0, 'rgba(255,70,34,.85)'); g.addColorStop(.4, 'rgba(190,30,14,.34)'); g.addColorStop(1, 'rgba(120,10,6,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = M.aura = new THREE.Mesh(new THREE.PlaneGeometry(.52 * s, .56 * s), new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: .24, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); m.position.copy(Q(0, 1.17, .30)); m.renderOrder = 2; f.scene.add(m); garde(m); }
    const A = M.A = await f.acteur(pantin, { ajouts, clip: 'repos', pas: false }); retirer(f.acteurs, A); A.sol = () => sol; A.placer(X0, .44 * s, 0); garde(A.racine, ...Object.values(A.pieces)); if (sabre) { const o = await f.objet('sabre', { seul: true }); A.poing.D = .85; A.tenir(o, 'D'); M.sabre = o; } A.poing.G = .25;
    /* derrière lui, dans le noir, le roi et la dame */
    if (!Cine.brut['echec-pion']) await Cine.script('modeles/echecs.js'); const eb = matiereLaque(M, { c: '#0a0808', rude: .34, force: 1, fond: 'diffuseColor.rgb *= .35 + .65 * vCreux;' }); M.pieces = []; for (const [n, x, y, z, h_, a] of [['roi', -.98, .10, -.95, 1.62, .3], ['dame', 1.02, .10, -.80, 1.42, -.2], ['cavalier', .62, .10, -1.35, 1.36, -.7], ['tour', -.58, .10, -1.40, 1.12, 0]]) { const g = (await Cine.modele('echec-' + n)).g; if (!g.boundingBox) g.computeBoundingBox(); const m = new THREE.Mesh(g, eb); m.scale.setScalar(h_ * s / g.boundingBox.max.y); m.position.copy(Q(x, y, z)); m.rotation.y = a; m.frustumCulled = false; f.scene.add(m); garde(m); M.pieces.push(m); }
    /* le pantin : les poignets tirés vers le haut, le reste pend */
    { const T = (x, y, z) => V3(X0 + x, sol + y, .44 * s + z); M.pose = { D: V3(-.44, 1.28, .26), G: V3(.46, 1.36, .22), k: 1 }; for (const c of 'GD') A.ik[c] = { cible: () => { const p = M.pose[c]; return T(p.x, p.y, p.z); }, coude: () => T(c === 'G' ? 1 : -1, .9, -.4), get poids() { return M.pose.k; } }; }
    /* la main du bas : une paume ouverte ; celle du haut : cinq doigts, cinq fils et plus */
    const q = new THREE.Quaternion(), pp = V3(...K.modele.h.prise.G.p), bas = V3(), paume = M.paume = { x: .0, y: 1.08, z: .44, d: V3(-.90, .05, .42), n: V3(0, 1, .06), sous: -.006 }; K.poing.G = .13; K.ik.G = { q: () => K.mainVers('G', paume.d, paume.n, q), cible: () => { K.mainVers('G', paume.d, paume.n, q); return bas.copy(Q(paume.x, paume.y - paume.sous, paume.z)).sub(V3().copy(pp).multiplyScalar(s).applyQuaternion(q)); }, coude: () => Q(.60, .95, .10) };
    M.main = cles => M.G = new Geste(K, 'D', cles, { doigts: [0, 1, 2], coude: () => Q(-.62, 1.10, .10) });
    M.main([[0, { p: Q(-.01, 1.345, .455), d: [.52, -.52, .68], n: [.16, -.86, -.48], poing: .10 }]]);
    const pt = (os, x = 0, y = 0, z = 0) => () => A.point(os, x, y, z), bt = i => () => K.bout('D', i), L = [];
    for (const [i, os, x, y, z] of [[0, 'mainG', 0, .02, 0], [0, 'avantbrasG', 0, .03, 0], [1, 'tete', 0, .19, 0], [1, 'claviculeG', .14, .06, 0], [2, 'claviculeD', -.14, .06, 0], [2, 'avantbrasD', 0, .03, 0], [3, 'mainD', 0, .02, 0], [3, 'tibiaD', 0, .04, .05], [4, 'tibiaG', 0, .04, .05]]) L.push({ a: bt(i), b: pt(os, x, y, z), mou: .02, r: .0115 });
    /* ceux qui remontent vers le noir, et ceux qui en tiennent d'autres */
    const h = des(21); for (let i = 0; i < 5; i++) L.push({ a: bt(i), b: Q(-.50 + .24 * h(), .1, .40 + .30 * h()), mou: .15, r: .0085 }); for (let i = 0; i < 10; i++) { const c = i % 2 ? 1 : -1, x = c * (.34 + .95 * h()), z = -.9 + 1.1 * h(); L.push({ a: Q(x, 2.7, z), b: Q(x + (h() - .5) * .3, .2, z), mou: .05, r: .0085 }); }
    M.fils = new Ficelles(f, L, { c: 0xd01410, lueur: .85, n: 14, r: .0115 }); garde(M.fils.maille); M.nuees = new Nuees(f.scene, f.U, 220); for (const l of M.nuees.lots) garde(l.maille);
    M.montrer = oui => { for (const o of M.objets) o.visible = oui; }; M.montrer(false); const noir = lin(0x060304), hb = des(33);
    M.braises = (dt, n = 14) => { if (hb() < dt * n) { const a = hb() * 6.28, R = (.15 + .85 * hb()) * s; M.nuees.un({ feu: true, p: Q(0, .75, .30).add(V3(Math.sin(a) * R, 0, Math.cos(a) * R * .6)), v: V3((hb() - .5) * 1.6, 1.6 + 2.2 * hb(), (hb() - .5) * 1.2), t: 3.5 + 3 * hb(), d: .030 + .035 * hb(), f: .010, c: [5, 1.5, .30], a: 1, g: -.15, x: .1, long: .05 }); } };
    M.lumiere = ({ expo = 1.1, face = 1, rouge = 1, r = 6.5, sur = () => Q(0, 1.32, .30) } = {}) => { f.brume(0x060304, .0022); f.eclairer({ cle: [.50, .50, .74], cleC: 0xffe8d2, cleI: 2.7 * face, contre: [-.72, .40, -.60], contreC: 0xff2414, contreI: 4.4 * rouge, face: .42 * face, faceC: 0xdcd4d0, haut: 0x3c3234, bas: 0x34100c, amb: .30, ciel: 0x1c1214, sol: 0x2a0c08 }); f.etalonner({ expo, contraste: .38, sat: 1.06, ombre: [.006, .000, .002], clair: [.012, .004, -.006], lueur: .62, grain: .012, vignette: .62, seuil: 1 }); f.ombreA = sur; f.ombreR = r; f.lampe(0, Q(.62, 1.50, -.42), 210 * rouge, 0xff2a14, 40, .12); f.lampe(1, Q(.07, 1.20, .64), 20, 0xffc894, 9, .06); return M; };
    M.scene = ({ entrer, sortir, maj, lum, ...L }) => ({ seul: () => M.objets, acteurs: [K, A], ...L, entrer: g => { neigeux = f.U.uNeige.value; f.U.uNeige.value = 0; M.montrer(true); M.lumiere(lum); for (let i = 0; i < 90; i++) { M.braises(.06, 14); M.nuees.maj(.06, noir, 0); } entrer?.(g, M); }, maj: (d, t) => { M.G.a(t); M.braises(d); M.nuees.maj(d, noir, 0); maj?.(d, t); }, sortir: g => { sortir?.(g, M); M.montrer(false); f.U.uNeige.value = neigeux; } }); let neigeux = 0;
    return M;
  }
});

/** La partie, vue par les échecs : les noirs ont fermé la porte, le cavalier blanc est seul au milieu d'eux. */
const PARTIE = 'r2q1rk1/1b2bppp/p1pp1n2/2p1N3/3pP1p1/1P1P2n1/PBP2PPP/R2Q1RK1';
