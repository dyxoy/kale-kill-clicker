'use strict';
/* Acteurs : squelette de 31 os, mouvements captés et fondus, regard, mains, corps qui tombe. Les os vivent dans le repère du monde. */
const OS_CINE = ['bassin', 'ventre', 'dos', 'poitrine', 'cou', 'tete', 'machoire',
  'claviculeG', 'brasG', 'avantbrasG', 'torsionG', 'mainG', 'doigtsG', 'boutsG', 'pouceG', 'claviculeD', 'brasD', 'avantbrasD', 'torsionD', 'mainD', 'doigtsD', 'boutsD', 'pouceD',
  'cuisseG', 'tibiaG', 'piedG', 'orteilsG', 'cuisseD', 'tibiaD', 'piedD', 'orteilsD'];
const PARENTS = [-1, 0, 1, 2, 3, 4, 5, 3, 7, 8, 9, 10, 11, 12, 11, 3, 15, 16, 17, 18, 19, 20, 19, 0, 23, 24, 25, 0, 27, 28, 29];
const NO = Object.fromEntries(OS_CINE.map((n, i) => [n, i]));
/** L'index, l'annulaire et l'auriculaire plient autour de leurs propres jointures : deux os de plus chacun, à la suite des trente et un. Le majeur garde ceux de la main. */
const PHALANGES = [...'GD'].flatMap(c => [0, 2, 3].flatMap(d => [{ c, d, de: NO['doigts' + c], bout: false }, { c, d, de: NO['bouts' + c], bout: true }])), osDe = i => i < 31 ? i : PHALANGES[i - 31].de;

/** Les mouvements : pour chaque os animé, un quaternion par image (x, y, z sur 16 bits, w positif). */
Cine.recevoirClips = async (tete, octets) => {
  const b = await Cine.gonfler(octets), q = new Int16Array(b); let o = 0;
  for (const [nom, c] of Object.entries(tete.clips)) {
    const k = c.n * tete.os.length * 3; Cine.clips[nom] = { ...c, nom, os: tete.os, q: q.subarray(o, o + k), r: q.subarray(o + k, o + k + c.n * 3), duree: (c.n - 1) / c.ips };
    o += k + c.n * 3;
  }
};

/** S'asseoir ne tire plus la tunique avec les cuisses : elle se pose dessus, comme l'atelier l'a fait tomber pour cette pose (outils/3d/assises.py). */
const Etoffe = {
  faites: new WeakMap(), jambes: new Set(['cuisse', 'tibia', 'pied', 'orteils'].flatMap(n => [NO[n + 'G'], NO[n + 'D']])),
  /** La pose la plus proche de celle demandée ; rien si aucune ne ressemble. */
  pose(m, S) {
    const pas = (P, c, n) => P.pas?.[c]?.[n] || 0, d = P => Math.abs((S.cuisse ?? -1.45) - P.cuisse) + Math.abs((S.ecart ?? .12) - P.ecart) + .5 * Math.abs((S.tourne || 0) - (P.tourne || 0)) + .35 * Math.abs((S.tibia ?? .35) - P.tibia) + .5 * (Math.abs(pas(S, 'G', 'cuisse') - pas(P, 'G', 'cuisse')) + Math.abs(pas(S, 'D', 'cuisse') - pas(P, 'D', 'cuisse')));
    let b = null, l = .45; for (const P of m.assis.poses) { const x = d(P); if (x < l) { l = x; b = P; } } return b;
  },
  /** Le même vêtement, assis : autres places, mêmes mailles, mêmes couleurs. La jupe ne tient plus qu'au bassin. */
  assise(m, P) {
    const L = this.faites.get(m.g) || this.faites.set(m.g, {}).get(m.g); if (L[P.nom]) return L[P.nom];
    const g = new THREE.BufferGeometry(), A = m.g.attributes, { I, a, O, lo, e } = m.assis, T = Object.fromEntries(['position', 'normal', 'skinIndex', 'skinWeight', 'genre', 'teinte'].map(n => [n, A[n].array.slice()]));
    for (let k = 0; k < I.length; k++) {
      const i = I[k]; for (let d = 0; d < 3; d++) { T.position[i * 3 + d] = lo[d] + P.q[k * 3 + d] / 65535 * e; T.normal[i * 3 + d] = P.n[k * 3 + d]; } T.genre[i * 3 + 1] *= .35;
      const s = T.skinIndex, w = T.skinWeight, z = 1 - a[k] / 255; let vide = -1, reste = 255; for (let j = i * 4; j < i * 4 + 4; j++) { if (!w[j] || !s[j] || this.jambes.has(s[j])) { s[j] = w[j] = 0; vide = j; } else { w[j] = Math.round(w[j] * z); reste -= w[j]; } }
      if (vide < 0) { vide = i * 4; for (let j = vide + 1; j < i * 4 + 4; j++) if (w[j] < w[vide]) vide = j; reste += w[vide]; s[vide] = 0; } w[vide] = reste;
    }
    for (let k = 0; k < O.length; k++) T.teinte[O[k] * 4 + 3] = P.o[k];      // l'ombre au creux des jambes, sous le pan
    for (const n in T) g.setAttribute(n, new THREE.BufferAttribute(T[n], A[n].itemSize, A[n].normalized)); g.setAttribute('uv', A.uv); g.setAttribute('repos', A.position); g.setAttribute('reposN', A.normal); g.setIndex(m.g.index); return L[P.nom] = g;
  },
  /** Pendant qu'il s'assoit ou se relève : l'étoffe passe de la cuisse à sa place, `w` de 0 à 1. */
  entre(A, o, m, P, w) {
    const f = this.assise(m, P), D = o.userData, { I, O } = m.assis, t0 = m.g.attributes.teinte.array, p0 = m.g.attributes.position.array, n0 = m.g.attributes.normal.array, s = m.g.attributes.skinIndex.array, q = m.g.attributes.skinWeight.array, p1 = f.attributes.position.array, n1 = f.attributes.normal.array;
    if (D.entre?.f !== f) { const g = new THREE.BufferGeometry(); for (const n in f.attributes) g.setAttribute(n, f.attributes[n]); g.setAttribute('position', new THREE.BufferAttribute(p1.slice(), 3)); g.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from(n1, x => x / 127), 3)); g.setAttribute('teinte', new THREE.BufferAttribute(f.attributes.teinte.array.slice(), 4, true)); g.setIndex(f.index); D.entre = { f, g }; }
    const g = D.entre.g, X = g.attributes.position, N = g.attributes.normal, B = A.squelette, inv = new THREE.Matrix4().copy(B.bones[0].matrixWorld).multiply(B.boneInverses[0]).invert(), M = {}; for (const k of this.jambes) M[k] = new THREE.Matrix4().copy(inv).multiply(B.bones[k].matrixWorld).multiply(B.boneInverses[k]).elements;
    for (const i of I) { const x = p0[i * 3], y = p0[i * 3 + 1], z = p0[i * 3 + 2], u = n0[i * 3] / 127, v = n0[i * 3 + 1] / 127, t = n0[i * 3 + 2] / 127; let r = 1, a = 0, b = 0, c = 0, d = 0, h = 0, l = 0;
      for (let j = i * 4; j < i * 4 + 4; j++) { const e = M[s[j]], k = q[j] / 255; if (!e || !k) continue; r -= k; a += k * (e[0] * x + e[4] * y + e[8] * z + e[12]); b += k * (e[1] * x + e[5] * y + e[9] * z + e[13]); c += k * (e[2] * x + e[6] * y + e[10] * z + e[14]); d += k * (e[0] * u + e[4] * v + e[8] * t); h += k * (e[1] * u + e[5] * v + e[9] * t); l += k * (e[2] * u + e[6] * v + e[10] * t); }
      X.setXYZ(i, mele(a + r * x, p1[i * 3], w), mele(b + r * y, p1[i * 3 + 1], w), mele(c + r * z, p1[i * 3 + 2], w)); N.setXYZ(i, mele(d + r * u, n1[i * 3] / 127, w), mele(h + r * v, n1[i * 3 + 1] / 127, w), mele(l + r * t, n1[i * 3 + 2] / 127, w)); }
    const C = g.attributes.teinte; for (let k = 0; k < O.length; k++) { const i = O[k] * 4 + 3; C.array[i] = mele(t0[i], P.o[k], w); }
    X.needsUpdate = N.needsUpdate = C.needsUpdate = true; return g;
  }
};

/** Le coin des lèvres d'un modèle : demi-largeur de la bouche, hauteur par rapport aux yeux. `A.sourire` (0 … 1) s'en sert. */
const BOUCHES = { kale: [.0235, -.0852], general: [.0250, -.0766], tariq: [.0250, -.0766], arham: [.0255, -.0822], harnam: [.0250, -.0805], yusuf: [.0245, -.0755], zaynab: [.0235, -.0680] };

/** Une direction qui change d'un coup (un regard, une visée) se rattrape en un temps humain ; une direction qui glisse n'est pas retardée.
    Au début d'un plan (`Acteur.frais`), il n'y a rien à rattraper. */
class Virage {
  constructor() { this.n = new THREE.Vector3(); this.q = new THREE.Quaternion(); this.c = new THREE.Vector3(); this.t = this.T = 1; this.L = this.D = 0; this.neuf = true; }
  reste() { return this.t < this.T ? 1 - AISANCES.doux(this.t / this.T) : 0; }
  /** `n`, la direction voulue, est corrigée sur place ; on rend la distance à suivre. `ecoute` : un saut, à cet instant, est à rattraper. */
  suivre(n, dt, D = 1, vite = 1, ecoute = true) {
    const neuf = this.neuf || Acteur.frais; if (neuf) { this.t = this.T; this.neuf = false; }
    else if (dt > 0 && ecoute && this.n.angleTo(n) > .03 + dt * 2.5) { const v = Acteur.V12.copy(this.n), k = this.reste(); if (k) v.applyQuaternion(Acteur.QR.identity().slerp(this.q, k)); this.q.setFromUnitVectors(n, v); this.L = this.D + this.L * k - D; this.t = 0; this.T = borne(.24 + n.angleTo(v) * .28, .26, .62) / vite; }
    if (neuf || dt > 0) { this.n.copy(n); this.D = D; } /* temps suspendu : rien ne s'oublie */ this.t = Math.min(this.T, this.t + dt); const k = this.reste(); if (k) n.applyQuaternion(Acteur.QR.identity().slerp(this.q, k)); return D + this.L * k;
  }
}
class Acteur {
  constructor(modele, scene, U, { ajouts = [], teinte, ech = 1 } = {}) {
    const T = THREE, P = modele.h.P; this.ech = ech;
    this.modele = modele; this.P = OS_CINE.map((_, i) => new T.Vector3(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]));
    this.os = OS_CINE.map((n, i) => { const o = new T.Bone(); o.name = n; if (PARENTS[i] < 0) o.position.copy(this.P[0]); else o.position.copy(this.P[i]).sub(this.P[PARENTS[i]]); return o; });
    PARENTS.forEach((p, i) => { if (p >= 0) this.os[p].add(this.os[i]); });
    this.racine = this.os[0]; this.scene = scene; scene.add(this.racine); this.racine.scale.setScalar(ech);
    const H = modele.h.prise, R = [...this.P]; this.droit = { G: false, D: false };      // droit : l'index reste tendu quand le poing se ferme
    this.phalanges = !H?.G.doigts ? [] : PHALANGES.map(({ c, d, bout }) => { const o = new T.Bone(), J = H[c].doigts.map(p => new T.Vector3(...p)); o.position.copy(J[d * 2]); if (bout) o.position.subVectors(J[d * 2 + 1], J[d * 2]); R.push(J[d * 2 + bout].add(this.P[NO['main' + c]])); return { o, c, d, bout, k: bout ? 1.65 : 1.25, axe: Acteur.axeDoigt(H[c], d) }; });
    this.phalanges.forEach((p, i, L) => (i % 2 ? L[i - 1].o : this.os[NO['main' + p.c]]).add(p.o));
    this.squelette = new T.Skeleton([...this.os, ...this.phalanges.map(p => p.o)], R.map(p => new T.Matrix4().makeTranslation(-p.x, -p.y, -p.z)));
    const y = Acteur.yeuxDe(modele); this.oeil = y ? { value: new T.Vector4(y.y, y.r, 0, 0), peau: y.peau } : null; this.yeux = null; this.clin = 1 + (Acteur.no = ((Acteur.no || 0) + 1) % 7) * .6; this.sourire = 0; this.rire = { value: new T.Vector4(...(BOUCHES[modele.h.de || modele.nom] || [.0245, -.0780]), 0, 0) }; if (y) this.rire.value.y += y.y; this.larmes = 0; this.larme = { value: new T.Vector2(0, y?.x || .031) }; this.mots = { value: 0 }; this.trait = { value: new T.Vector4(0, 0, 0, 0) }; this.matiere = matierePerso(modele.visage, U, { porte: true, teinte, oeil: this.oeil, rire: this.rire, larme: this.larme, mots: this.mots, trait: this.trait }); this.pieces = {};
    this.habiller(modele); for (const m of ajouts) this.habiller(m);
    this.couches = []; this.haut = []; this.lieu = { x: 0, z: 0, a: 0 }; this.sol = null; this.poing = { G: .25, D: .25 }; this.regard = null; this.regardP = 0;
    this.machoire = 0; this.souffle = Math.random ? 1.7 : 0; this.t = 0; this.ik = {}; this.mou = null; this.actif = true; this.penche = new T.Vector3(); this.sursaut = new T.Vector3(); this.avant = []; this.apres = []; this.appui = { k: 0, av: 'G', ecart: .82, baisse: .17 };
    this.q = this.os.map(() => new T.Quaternion()); this.pos = new T.Vector3();
  }
  /** L'axe autour duquel un doigt se plie : celui de la main, redressé pour que le doigt reste dans son plan. */
  static axeDoigt(h, d) { const a = new THREE.Vector3(...h.plie); if (d === 1) return a; const u = new THREE.Vector3(...h.doigts[d * 2 + 1]).sub(new THREE.Vector3(...h.doigts[d * 2])).normalize(); return a.addScaledVector(u, -a.dot(u)).normalize(); }
  /** Le visage de la n-ième personne taillée sur le même modèle : mâchoire, longueur, nez, teint. `k` : son rang dans la foule, dont dépend son teint. */
  static traits(v, n, k = n) { const u = (x, a) => 2 * ((n * x + .5) % 1) * a - a; return v.set(u(.7548777, .075), u(.5698403, .0068) || 1e-6, u(.4385789, .0048), ((k * .618034) % 1) * .26 - .13); }
  /** Où sont les yeux d'un modèle, et la couleur de ses paupières. */
  static yeuxDe(m) {
    if (m.yeux !== undefined) return m.yeux; const { genre: G, position: P, teinte: C } = m.g.attributes, Y = [], c = [0, 0, 0]; let n = 0, ex = 0; if (!m.visage) return m.yeux = null;
    for (let i = 0; i < G.count; i++) { const g = Math.round(G.getX(i)); if (g === 5) { Y.push(P.getY(i)); ex += Math.abs(P.getX(i)); } else if (g === 0 && G.getZ(i) < 100) { c[0] += C.getX(i); c[1] += C.getY(i); c[2] += C.getZ(i); n++; } }
    if (!Y.length) return m.yeux = null; ex /= Y.length; Y.sort((a, b) => a - b); let k = 0; while (k + 1 < Y.length && Y[k + 1] - Y[k] < .006) k++;
    return m.yeux = { x: ex, y: (Y[0] + Y[k]) / 2, r: (Y[k] - Y[0]) / 2, peau: new THREE.Vector3(...c.map(x => n ? Math.pow(x / n * 1.6, 2.2) : .1)) };
  }
  /** De combien écarter les bras pour que les mains tombent à côté du vêtement, et non dedans : 0 pour un uniforme, plus pour une tunique ample. */
  static aisance(m) {
    if (m.aisance !== undefined) return m.aisance; const H = m.h.P, A = m.g.attributes, p = n => new THREE.Vector3(H[n * 3], H[n * 3 + 1], H[n * 3 + 2]); if (!H || !A.skinIndex) return m.aisance = 0;
    const e = p(0).y / 1.068, b = p(NO.brasG), c = p(NO.avantbrasG), d = p(NO.mainG), U = b.distanceTo(c), F = c.distanceTo(d) + .07 * e, y = b.y - U - F + .02 * e, X = [], P = A.position, I = A.skinIndex, W = A.skinWeight;
    for (let i = 0; i < P.count; i++) { if (Math.abs(P.getY(i) - y) > .10 * e || P.getZ(i) < -.09 * e || P.getZ(i) > .17 * e) continue; let w = 0; for (const k of ['X', 'Y', 'Z', 'W']) { const n = I['get' + k](i); if (n >= 31 || n > 7 && n < 15 || n > 15 && n < 23) w += W['get' + k](i); } if (w < .2) X.push(Math.abs(P.getX(i))); }
    if (X.length < 20) return m.aisance = 0; X.sort((a, b) => a - b); const large = X[Math.floor(X.length * .98)], main = b.x - .012 * e + U * .196 + F * .03; return m.aisance = borne((large + .030 * e - main) / (U * .5 + F), 0, .32);
  }
  /** Les paupières : elles clignent seules ; `yeux` (0 ouverts … 1 fermés) les commande. */
  _paupieres(dt) {
    this.larme.value.x = this.larmes;   // 0 … 1 : une larme coule de chaque œil et laisse sa trace
    const r = this.rire.value; if (r.w !== this.sourire) r.w = Math.abs(this.sourire - r.w) < .002 ? this.sourire : r.w + (this.sourire - r.w) * (1 - Math.exp(-dt * 5));
    const o = this.oeil?.value; if (!o) return; if (this.mou) { o.z = 1; return; }
    if (this.yeux !== null) { o.z += (this.yeux - o.z) * (1 - Math.exp(-dt * 9)); return; }
    this.clin -= dt; if (this.clin < -.18) { this.cg = ((this.cg || 7919 * Acteur.no + 13) * 16807) % 2147483647; this.clin = 1.4 + 4.4 * this.cg / 2147483647; } o.z = this.clin < 0 ? Math.max(0, 1 - Math.abs(this.clin / .09 + 1)) : 0;
  }
  habiller(modele) {
    const m = new THREE.SkinnedMesh(modele.g, modele.visage && modele !== this.modele ? matierePerso(modele.visage, Cine.U, { porte: true }) : this.matiere);
    m.bind(this.squelette, new THREE.Matrix4()); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; this.scene.add(m); m.userData.modele = modele; this.pieces[modele.nom] = m; return m;
  }
  montrer(oui) { if (oui && !this.actif) this.paru = null; this.actif = oui; this.racine.visible = oui; for (const m of Object.values(this.pieces)) m.visible = oui; }
  /** Règle la force d'une main (ou des deux) sur sa prise, si elle tient encore quelque chose. */
  peser(cotes, k) { for (const c of cotes) if (this.ik[c]) this.ik[c].poids = k; }
  retirer() { this.racine.removeFromParent(); for (const m of Object.values(this.pieces)) m.removeFromParent(); this.matiere.dispose(); this.squelette.dispose(); }

  /** Pose l'acteur : x, z au sol, a l'angle où il regarde (0 : vers +z). */
  /** Déplace l'acteur sans rien changer à son geste. */
  glisser(dx, dz) { const L = this.lieu; for (const c of this.couches) { const n = { ...c.lieu, x: c.lieu.x + dx, z: c.lieu.z + dz }; if (c.lieu === L) this.lieu = n; c.lieu = n; } if (this.lieu === L) this.lieu = { ...L, x: L.x + dx, z: L.z + dz }; this.pos.x += dx; this.pos.z += dz; return this; }
  /** Mène un marcheur au point voulu (le lit qu'il porte, le radeau qu'il pousse) : sa marche donne le pas, elle n'avance pas une seconde fois. */
  mener(x, z, a = this.lieu.a) {
    for (const c of this.couches) { const n = { x, z, a }; if (c.clip.duree && !c.clip.place) { const o = { x: 0, z: 0, a }, d = this._racine({ ...c, t: 0, lieu: o }), e = this._racine({ ...c, t: c.clip.duree, lieu: o }), k = c.t / c.clip.duree; n.x -= (e.x - d.x) * k; n.z -= (e.z - d.z) * k; } c.lieu = n; }
    this.lieu = { x, z, a }; this.pos.x = x; this.pos.z = z; return this;
  }
  placer(x, z, a = this.lieu.a) { this.saute ||= Math.hypot(x - this.pos.x, z - this.pos.z) > .3; this.lieu = { x, z, a }; for (const c of this.couches) c.lieu = this.lieu; this.pos.x = x; this.pos.z = z; return this; }

  /** Lance un mouvement. Il part de l'endroit et de la direction où se trouve l'acteur, sauf `lieu` donné. */
  jouer(nom, { fondu = .22, vitesse = 1, debut = 0, fin = null, boucle = false, haut = false, figer = true, lieu = null, tourner = 0, poids = 1, suite = null } = {}) {
    const clip = Cine.clips[nom]; if (!clip) throw new Error('mouvement inconnu : ' + nom);
    const piste = haut ? this.haut : this.couches;
    if (!haut) {
      const c = piste[piste.length - 1];
      if (lieu) { this.lieu = { a: this.lieu.a, ...lieu }; this.saute ||= Math.hypot(this.lieu.x - this.pos.x, this.lieu.z - this.pos.z) > .3; }
      else if (c && !c.clip.place) { const e = c.clip.duree && this._racine(c); if (e) { const d = c.clip.tourne ? this._cap(c) : c.lieu.a; this.lieu = { x: e.x, z: e.z, a: d }; } }
      this.lieu = { ...this.lieu, a: this.lieu.a + tourner };
    }
    piste.push({ clip, t: debut, fin: fin ?? clip.duree, vitesse, boucle, figer, fondu: piste.length ? fondu : 0, p: piste.length && fondu ? 0 : 1, max: poids, lieu: this.lieu, suite });
    return this;
  }
  /** Rend le haut du corps au mouvement principal. */
  lacher(fondu = .25) { for (const c of this.haut) { c.sortie = fondu; } return this; }
  _racine(c) { const s = this._img(c), r = c.clip.r, k = c.clip.er * this.P[0].y * this.ech, a = c.lieu.a, x = mele(r[s.i * 3], r[s.j * 3], s.f) * k, y = mele(r[s.i * 3 + 1], r[s.j * 3 + 1], s.f) * k, z = mele(r[s.i * 3 + 2], r[s.j * 3 + 2], s.f) * k, R = c.raccord, [dx, dy, dz] = R ? R.r : [0, 0, 0], w = R ? R.k : 0; return { x: c.lieu.x + x * Math.cos(a) + z * Math.sin(a) + dx * w, y: y + dy * w, z: c.lieu.z - x * Math.sin(a) + z * Math.cos(a) + dz * w }; }
  _cap(c) { const q = Acteur.Q1, v = Acteur.V1.set(0, 0, 1); this._lire(c, 0, q); v.applyQuaternion(q); return c.lieu.a + Math.atan2(v.x, v.z); }
  _img(c) { const x = borne(c.t, 0, c.clip.duree) * c.clip.ips, i = Math.min(Math.floor(x), c.clip.n - 1), j = Math.min(i + 1, c.clip.n - 1); return { i, j, f: x - i }; }
  _lire(c, os, q, s = this._img(c)) {
    const k = c.clip.os.indexOf(os); if (k < 0) return q.identity();
    const t = c.clip.q, N = c.clip.os.length, a = (s.i * N + k) * 3, b = (s.j * N + k) * 3, e = 1 / 32767;
    let x = t[a] * e, y = t[a + 1] * e, z = t[a + 2] * e, w = Math.sqrt(Math.max(0, 1 - x * x - y * y - z * z)), X = t[b] * e, Y = t[b + 1] * e, Z = t[b + 2] * e, W = Math.sqrt(Math.max(0, 1 - X * X - Y * Y - Z * Z));
    if (x * X + y * Y + z * Z + w * W < 0) { X = -X; Y = -Y; Z = -Z; W = -W; }
    q.set(mele(x, X, s.f), mele(y, Y, s.f), mele(z, Z, s.f), mele(w, W, s.f)).normalize(); const R = c.raccord; return R ? q.premultiply(Acteur.QR.identity().slerp(R.q[os], R.k)) : q;
  }
  /** Une boucle qui reprend ne saute pas : l'écart entre sa dernière pose et sa première se garde, puis s'efface en douceur. */
  _raccorder(c, lieu) {
    const a = { ...c, t: c.fin, lieu }, b = { ...c, t: c.boucle === true ? 0 : c.boucle, raccord: null }, q = []; let e = 0;
    for (let i = 0; i < 31; i++) { const o = this._lire(a, i, new THREE.Quaternion()).multiply(this._lire(b, i, Acteur.QR).conjugate()); if (o.w < 0) o.set(-o.x, -o.y, -o.z, -o.w); e = Math.max(e, 2 * Math.acos(Math.min(1, o.w))); q.push(o); }
    const p = this._racine(a), n = this._racine(b), r = [p.x - n.x, p.y - n.y, p.z - n.z]; c.raccord = e > .01 || Math.hypot(...r) > .002 ? { q, r, k: 1, t: 0, T: borne(.35 + e * 2.2, .35, 1) } : null;
  }

  _avancerPiste(piste, dt) {
    for (const c of piste) {
      const t0 = c.t, R = c.raccord; c.t += dt * c.vitesse; if (R) { R.t += dt; if (R.t >= R.T) c.raccord = null; else R.k = 1 - AISANCES.doux(R.t / R.T); }
      if (c.boucle && c.t > c.fin) { const d = c.fin - (c.boucle === true ? 0 : c.boucle), L = c.lieu; while (c.t > c.fin) { if (piste === this.couches && !c.clip.place) { const e = this._racine({ ...c, t: c.fin }); c.lieu = { x: e.x, z: e.z, a: c.lieu.a }; if (c === piste[piste.length - 1]) this.lieu = c.lieu; } c.t -= d; } if (t0 <= c.fin) this._raccorder(c, L); }
      else if (!c.boucle && c.t > c.fin) { c.t = c.fin; if (c.suite) { const f = c.suite; c.suite = null; f(); } }
      if (c.sortie) { c.p -= dt / c.sortie; } else c.p = c.fondu ? Math.min(1, c.p + dt / c.fondu) : 1;
    }
    const n = piste.length - 1; for (let i = n; i > 0; i--) if (piste[i].p >= 1 && !piste[i].sortie) { piste.splice(0, i); break; }
    for (let i = piste.length - 1; i >= 0; i--) if (piste[i].p <= 0 && piste[i].sortie) piste.splice(i, 1);
  }

  /** Quand il vient d'être montré, c'est comme au début d'un plan : il n'a ni geste ni regard à rattraper. */
  maj(dt) {
    if (!this.actif) { this.paru = null; return; }
    const F = Acteur.frais; if ((this.paru ??= this.t + .07) > this.t) Acteur.frais = true; this.saute = false; this._maj(dt); Acteur.frais = F;
  }
  /** Il vient d'apparaître, ou d'être mis ailleurs : on le pose tout de suite, sans que le temps passe, pour que ce qui suit sa main ou sa poitrine le trouve où il est. */
  prendrePlace() { if (!this.actif || this.mou || (this.paru && !this.saute)) return; const L = this.apres; this.apres = []; try { this.maj(0); } finally { this.apres = L; } }
  _maj(dt) {
    this.t += dt; const vu = typeof this.regard === 'function' ? this.regard() : this.regard; this.vu = vu ? enV(vu) : null;      // lu avant de bouger : l'objet regardé est peut-être dans la main
    this._paupieres(dt);
    if (this.mou) { this.mou.maj(dt); this.gestes = null; this._mains(); this._monde(); for (const f of this.avant) f(dt); return; }
    this._avancerPiste(this.couches, dt); this._avancerPiste(this.haut, dt);
    const T = Acteur, q = T.Q1, axe = T.V1, Y = T.Q2; let premier = true;
    for (const c of this.couches) {
      const s = this._img(c), p = AISANCES.doux(c.p), r = this._racine(c); Y.setFromAxisAngle(T.HAUT, c.lieu.a);
      if (premier) this.pos.set(r.x, r.y, r.z); else this.pos.lerp(axe.set(r.x, r.y, r.z), p);
      for (let i = 0; i < 31; i++) { this._lire(c, i, q, s); if (!i) q.premultiply(Y); if (premier) this.q[i].copy(q); else this.q[i].slerp(q, p); }
      premier = false;
    }
    for (const c of this.haut) { const s = this._img(c), p = AISANCES.doux(borne(c.p)) * c.max; for (let i = 1; i < 23; i++) { this._lire(c, i, q, s); this.q[i].slerp(q, p); } }
    /* on respire */
    const b = Math.sin(this.t * this.souffle) * .5 + .5; q.setFromAxisAngle(T.X, -.022 * b); this.q[3].multiply(q); q.setFromAxisAngle(T.X, .016 * b); this.q[4].multiply(q);
    const W = this.heurt ||= new THREE.Vector3(); if (this.sursaut.lengthSq() > 1e-6) this.sursaut.multiplyScalar(Math.exp(-dt * 6)); W.lerp(this.sursaut, Acteur.frais ? 1 : 1 - Math.exp(-dt * 42));      // un choc monte en trois images, il ne téléporte pas la tête
    const Pe = this._buste(dt); if (Pe.lengthSq() + W.lengthSq() > 1e-6) { q.setFromEuler(T.E.set((Pe.x + W.x) * .4, (Pe.y + W.y) * .4, (Pe.z + W.z) * .4)); for (const i of [1, 2, 3]) this.q[i].multiply(q); }
    if (this.machoire) { q.setFromAxisAngle(T.X, this.machoire * .32); this.q[6].multiply(q); }
    if (this.assise) { const S = this.assise, w = AISANCES.doux(borne(S.p ?? 1)), Q = Acteur.Q5; if (w > 0) { for (const [n, a, e] of [['cuisse', S.cuisse ?? -1.45, S.ecart ?? .12], ['tibia', S.tibia ?? .35, 0], ['pied', S.pied ?? -.1, 0]]) for (const c of 'GD') { Q.setFromEuler(T.E.set(a + (S.pas && n !== 'pied' ? S.pas[c][n] || 0 : 0), 0, (c === 'G' ? 1 : -1) * e)); if (S.tourne && n === 'cuisse') Q.multiply(q.setFromAxisAngle(T.HAUT, (c === 'G' ? 1 : -1) * S.tourne)); this.q[NO[n + c]].slerp(Q, w); } this.pos.y = mele(this.pos.y, S.h ?? .17, w); if (S.droit !== undefined) { Q.setFromAxisAngle(T.HAUT, this.lieu.a); q.setFromAxisAngle(T.X, S.droit); Q.multiply(q); this.q[0].slerp(Q, w); } } }
    /* `appui.bascule` : le bassin s'incline avec le buste, les jambes restent d'aplomb, comme pour poser une charge */
    if (this.appui.bascule && this.appui.k > .005) { q.setFromAxisAngle(T.X, this.appui.bascule * this.appui.k); this.q[0].multiply(q); q.invert(); for (const c of 'GD') this.q[NO['cuisse' + c]].premultiply(q); }
    this._calme(dt); this._mains(); this._epaules(dt);
    this.os.forEach((o, i) => o.quaternion.copy(this.q[i])); this.racine.position.copy(this.pos);
    if (this.sol) this.racine.position.y += this.sol(this.pos.x, this.pos.z);
    if (this.appui.k > .005) this.racine.position.y -= this.appui.baisse * this.appui.k * this.P[0].y;
    this._monde(); this.terre = this.racine.matrixWorld.elements[13] - this.pos.y + (this.appui.k > .005 ? this.appui.baisse * this.appui.k * this.P[0].y : 0); if (this.appui.k > .005) this._fente(); this._droit(dt);
    if (this.regard) this._regarder(dt); else if (this.regardP > 0) { this.regardP = Acteur.frais ? 0 : Math.max(0, this.regardP - dt * 3); if (this.regardP && this.mire) this._regarder(dt, this.mire.c); else this.mire = null; }
    if (this.sol) this._pieds(); this._plat();
    for (const f of this.avant) f(dt);
    this._genoux(dt);
    for (const c of 'GD') { const I = this.ik[c] || null; this._bras(c, I, I ? this.tendre(c, I.cible, I.poids ?? 1, I.q, I.coude) || 0 : 0, dt); }
    if (this.apres.length) { const L = this.apres; this.apres = []; for (const f of L) f(); }
    this._etoffe();
  }
  /** Assis sans rien faire : à quel point chaque main libre se pose sur la jambe. */
  _calme(dt) {
    const S = this.assise; if (!S || (S.cuisse ?? -1.45) > -.9 || !this.modele.h.prise) { this.calme = undefined; this.evite = this.auGenou = null; return; }
    const H = this.couches[this.couches.length - 1], c = H && !this.haut.length && /^(repos2?|attend|guet)$/.test(H.clip.nom || '') ? 1 : 0, w = AISANCES.doux(borne(S.p ?? 1)); this.calme = this.calme === undefined || !(dt > 0) ? c : this.calme + (c - this.calme) * (1 - Math.exp(-dt * 4));
    const P = this.auGenou ??= {}; for (const m of 'GD') P[m] = this.os[NO['main' + m]].children.some(o => !o.isBone) ? 0 : this.calme * w;
  }
  /** Une main libre se pose à plat sur la cuisse, près du genou ; en plein geste, elle évite seulement de la traverser. */
  _genoux(dt) {
    const S = this.assise, T = Acteur, G = this.auGenou; if (!G) return; const w = AISANCES.doux(borne(S.p ?? 1)), e = this.ech * this.P[0].y / .98, lieu = (n, v) => v.setFromMatrixPosition(this.os[NO[n]].matrixWorld); if (w < .02) return;
    for (const c of 'GD') {
      if (this.ik[c] && (this.ik[c].poids ?? 1) > .999) continue; const o = this.os[NO['main' + c]], pr = this.modele.h.prise[c].p, g = c === 'G' ? 1 : -1, repos = G[c];
      if (repos < .999) {
        const m = T.V6.set(pr[0] * .55, pr[1] * .75, pr[2] * .75).applyMatrix4(o.matrixWorld), d = T.V7.set(0, 0, 0);
        for (const j of 'GD') { const A = lieu('cuisse' + j, T.V8), B = lieu('tibia' + j, T.V9).sub(A), x = m.x + d.x - A.x, z = m.z + d.z - A.z, t = borne((x * B.x + z * B.z) / Math.max(1e-4, B.x * B.x + B.z * B.z), 0, 1), R = mele(.120, .102, t) * e, u = x - B.x * t, v = z - B.z * t, l = Math.hypot(u, v); if (l >= R) continue;
          const haut = A.y + B.y * t + Math.sqrt(R * R - l * l) - m.y - d.y; if (haut <= 0) continue; if (haut < R - l || l < 1e-4) d.y += haut; else { d.x += u / l * (R - l); d.z += v / l * (R - l); } }      // le chemin le plus court : au-dessus de la cuisse, ou à côté
        const E = (this.evite ??= {}), k = E[c] && dt > 0 ? 1 - Math.exp(-dt * 12) : 1; (E[c] ??= new THREE.Vector3()).lerp(d, k); if (E[c].lengthSq() > 1e-6) { o.getWorldQuaternion(T.Q5); this.tendre(c, T.V8.setFromMatrixPosition(o.matrixWorld).add(E[c]), w, T.Q5); }
      }
      if (repos > .001) { const u = lieu('tibia' + c, new THREE.Vector3()).sub(lieu('cuisse' + c, T.V7)).normalize(), a = new THREE.Vector3(-u.z * g, 0, u.x * g).normalize(), p = new THREE.Vector3().crossVectors(u, a).multiplyScalar(g); this.tendre(c, lieu('tibia' + c, T.V8).addScaledVector(u, -.125 * e).addScaledVector(p, -.112 * e), repos, this.orienterMain(c, a, p, T.Q5)); }      // les doigts le long de la cuisse, la paume dessus
    }
  }
  /** Le vêtement suit la pose : debout, assis, ou entre les deux. */
  _etoffe() {
    const S = this.assise || null, w = S ? AISANCES.doux(borne(S.p ?? 1)) : 0, E = this.etoffe; if (E ? E.S === S && E.w === w : !S) return; this.etoffe = { S, w };
    for (const o of Object.values(this.pieces)) { const m = o.userData.modele; if (!m?.assis) continue; const P = w > 0 ? Etoffe.pose(m, S) : null; o.geometry = !P ? o.userData.debout || m.g : w < 1 ? Etoffe.entre(this, o, m, P, w) : Etoffe.assise(m, P); }
  }
  _monde() { this.racine.updateMatrixWorld(true); }

  /** Quand un bras pend, l'épaule tombe avec lui : la clavicule descend, et le bras se rapproche du corps. */
  _epaules(dt = 0) {
    const H = this.couches[this.couches.length - 1], oisif = H && /^(repos2?|attend)$/.test(H.clip.nom || '') && !this.haut.length && !this.assise ? 1 : 0; this.oisif = this.oisif === undefined ? oisif : this.oisif + (oisif - this.oisif) * (1 - Math.exp(-dt * 4));
    const T = Acteur, L = this.dirBras ??= [7, 15].map(k => new THREE.Vector3().subVectors(this.P[k + 2], this.P[k + 1]).normalize());
    for (let i = 0; i < 2; i++) { const k = 7 + 8 * i, tout = T.Q3.copy(this.q[k]).multiply(this.q[k + 1]), v = T.V3.copy(L[i]).applyQuaternion(tout), bas = doux(.30, .88, -v.y); if (bas < .01) continue;
      this.q[k].premultiply(T.Q4.setFromAxisAngle(T.Z ??= new THREE.Vector3(0, 0, 1), (i ? 1 : -1) * .25 * bas)); tout.premultiply(T.Q4.setFromAxisAngle(T.Z, (i ? 1 : -1) * (.085 - .8 * Acteur.aisance(this.modele)) * bas)); this.q[k + 1].copy(this.q[k]).invert().multiply(tout);
    }
    if (this.oisif > .02) this._detendre();
    /* les mouvements captés au repos piquent du nez : la nuque se redresse (A.front = 0 garde la tête basse) */
    const n = H && !this.assise && NUQUE[H.clip.nom] || 0; this.nuque = this.nuque === undefined ? n : this.nuque + (n - this.nuque) * (1 - Math.exp(-dt * 4)); const a = this.nuque * (this.front ?? 1);
    if (a > .004) { this.q[4].multiply(T.Q4.setFromAxisAngle(T.X, -a * .45)); this.q[5].multiply(T.Q4.setFromAxisAngle(T.X, -a * .55)); }
  }
  /** Un bras qui ne fait rien pend : le coude s'ouvre, la main revient le long de la cuisse. */
  _detendre() {
    const T = Acteur, ouvre = T.aisance(this.modele), F = this.dirAvant ??= [7, 15].map(k => new THREE.Vector3().subVectors(this.P[k + 4], this.P[k + 2]).normalize()), L = this.dirBras, w = this.oisif * (this.detente ?? .72), c = Math.cos(this.lieu.a), s = Math.sin(this.lieu.a);
    const B = T.Q5.copy(this.q[0]).multiply(this.q[1]).multiply(this.q[2]).multiply(this.q[3]);
    for (let i = 0; i < 2; i++) {
      const k = 7 + 8 * i, z = i ? -1 : 1; if (this.ik[i ? 'D' : 'G']) continue; const W = T.Q1.copy(B).multiply(this.q[k]);
      for (const [os, dir, ecart, avance, f] of [[k + 1, L[i], .20 + ouvre * .5, -.03, .55 + ouvre], [k + 2, F[i], .03 + ouvre, .20, 1]]) {
        const M = T.Q2.copy(W).multiply(this.q[os]), d = T.V3.copy(dir).applyQuaternion(M); if (d.y > -.05) break;
        const x = z * ecart, but = T.V4.set(x * c + avance * s, -1, avance * c - x * s).normalize(), R = T.Q4.identity().slerp(T.Q3.setFromUnitVectors(d, but), w * f);
        this.q[os].copy(W).invert().multiply(R).multiply(M); W.multiply(this.q[os]);
      }
    }
  }

  _mains() {
    const T = Acteur, q = T.Q1; if (!this.modele.h.prise) return;
    for (const c of 'GD') { const k = this.auGenou?.[c], t = this.enMain?.[c], h = this.modele.h.prise[c]; let v = this.poing[c]; if (t?.g.parent && t.g.children[0]?.visible && v > .45) v = t.poing;      // refermé sur un manche, le poing garde sa mesure
      let [a, b, p, plis] = Array.isArray(v) ? v : [v, v, v]; if (k) { const w = k * (1 - (this.ik[c] ? this.ik[c].poids ?? 1 : 0)); a = mele(a, .10, w); b = mele(b, .10, w); p = mele(p, .10, w); }
      const d = NO['doigts' + c]; axe3.set(h.plie[0], h.plie[1], h.plie[2]); q.setFromAxisAngle(axe3, a * 1.25); this.q[d].copy(q); q.setFromAxisAngle(axe3, b * 1.65); this.q[d + 1].copy(q); axe3.set(h.pouce[0], h.pouce[1], h.pouce[2]); q.setFromAxisAngle(axe3, p * .75); this.q[d + 2].copy(q);
      for (const o of this.phalanges) if (o.c === c) o.o.quaternion.setFromAxisAngle(o.axe, o.d === 0 && this.droit[c] ? 0 : (plis ? plis[o.d][o.bout ? 1 : 0] : o.bout ? b : a) * o.k);
      if (this.mou) for (const k of [d, d + 1, d + 2]) this.os[k].quaternion.copy(this.q[k]); }
  }

  /** Une main qui reçoit, perd ou change sa consigne n'y saute pas : le bras part de la pose qu'il avait et rejoint la nouvelle. Au début d'un plan (`Acteur.frais`), il n'y a rien à rejoindre. */
  _bras(c, I, w, dt) {
    const T = Acteur, L = [NO['bras' + c], NO['avantbras' + c], NO['main' + c]], G = this.gestes ||= {}, neuf = !G[c], S = G[c] ||= { vu: L.map(() => new THREE.Quaternion()), e: L.map(() => new THREE.Quaternion()), m: new THREE.Vector3(), I: null, w: 0, r: 0, t: 1, T: 1, n: 0 };
    const m = T.V6.setFromMatrixPosition(this.os[L[2]].matrixWorld); this.os[3].worldToLocal(m);      // la main, vue de la poitrine
    if (neuf || Acteur.frais) S.t = S.T;
    else if (dt > 0) {
      const d = m.distanceTo(S.m) * this.ech, r = I?.prise ?? 0, autre = I !== S.I || Math.abs(w - S.w) > .3 || Math.abs(r - S.r) > .12, saut = I && I === S.I && !this.escrime && !this.arme && d > Math.max(.2, 9 * dt);
      if ((autre || saut) && !S.n && d > .05) { L.forEach((i, j) => S.e[j].copy(S.vu[j]).multiply(T.Q1.copy(this.os[i].quaternion).invert())); S.t = 0; S.T = borne(.14 + d * .26, .16, .38); }
      S.n = autre || saut ? 2 : Math.max(0, S.n - 1);      // une consigne remplacée à chaque image n'est pas un nouveau geste
    }
    if (dt > 0 || Acteur.frais || neuf) { S.I = I; S.w = w; S.r = I?.prise ?? 0; S.m.copy(m); }
    if (S.t < S.T) { S.t = Math.min(S.T, S.t + dt); const k = 1 - AISANCES.doux(S.t / S.T); if (k > 0) { L.forEach((i, j) => this.os[i].quaternion.premultiply(T.Q1.identity().slerp(S.e[j], k))); this.os[L[0]].updateWorldMatrix(false, true); } }
    if (dt > 0 || Acteur.frais || neuf) L.forEach((i, j) => S.vu[j].copy(this.os[i].quaternion));
  }
  /** Hors du combat, un buste ne se penche pas d'une image à l'autre : quand le réglage saute, l'écart se rattrape. Au début d'un plan (`Acteur.frais`), il n'y a rien à rattraper. */
  _buste(dt) {
    const P = this.penche, S = this.buste ||= { v: P.clone(), e: new THREE.Vector3(), r: new THREE.Vector3(), t: 1, T: 1 }, d = S.v.distanceTo(P), reste = () => S.t < S.T ? 1 - AISANCES.doux(S.t / S.T) : 0, H = this.couches[this.couches.length - 1];
    if (Acteur.frais) S.t = S.T; else if (dt > 0 && d > .035 && H && CALMES.test(H.clip.nom)) { S.e.multiplyScalar(reste()).add(S.v).sub(P); S.t = 0; S.T = borne(.26 + d, .3, .6); }
    if (Acteur.frais || dt > 0) S.v.copy(P); S.t = Math.min(S.T, S.t + dt); return S.r.copy(P).addScaledVector(S.e, reste());
  }
  /** Tourne la tête (et un peu le cou et le buste) vers un point du monde. */
  regarder(p, force = 1) { this.regard = p; this.regardF = force; return this; }
  _regarder(dt, quitte = null) {
    const T = Acteur; let c = quitte || this.vu; if (!c) return;
    if (!quitte) this.regardP = Math.min(1, this.regardP + dt * 3.2);
    { /* on ne tourne pas la tête plus loin qu'un cou ne peut : le but est ramené dans le champ, à hauteur d'yeux */
      T.V1.setFromMatrixPosition(this.os[5].matrixWorld); T.V3.set(0, 0, 1).transformDirection(this.os[2].matrixWorld); const dx = c.x - T.V1.x, dz = c.z - T.V1.z, L = Math.hypot(dx, dz), b = Math.atan2(T.V3.x, T.V3.z), e = Math.atan2(Math.sin(Math.atan2(dx, dz) - b), Math.cos(Math.atan2(dx, dz) - b)), i = Math.atan2(c.y - T.V1.y, L);
      if (Math.abs(e) > 1.30 || Math.abs(i) > .85) { const y = b + borne(e, -1.30, 1.30), h = borne(i, -.85, .85), D = Math.max(.4, L); c = T.V10.set(T.V1.x + Math.sin(y) * D, T.V1.y + Math.tan(h) * D, T.V1.z + Math.cos(y) * D); } }
    if (!quitte) { const n = T.V11.copy(c).sub(T.V1), D = n.length() || 1, M = this.mire ||= new Virage(); c = T.V10.copy(n.divideScalar(D)); c.multiplyScalar(M.suivre(c, dt, D)).add(T.V1); M.c.copy(c); }
    for (const [i, part] of [[3, .18], [4, .45], [5, 1]]) {
      const o = this.os[i], m = o.matrixWorld; T.V1.setFromMatrixPosition(m); T.V2.copy(c).sub(T.V1); if (i !== 5) T.V2.y *= .6; T.V2.normalize();
      T.V3.set(0, 0, 1).transformDirection(m); const a = T.V3.angleTo(T.V2); if (a < 1e-4) continue;
      T.V4.crossVectors(T.V3, T.V2); if (T.V4.lengthSq() < 1e-8) continue; T.V4.normalize();
      T.Q1.setFromAxisAngle(T.V4, Math.min(a, 1.15) * part * AISANCES.doux(this.regardP) * this.regardF); this._tournerMonde(o, T.Q1);
    }
  }
  _tournerMonde(o, q) { const T = Acteur; o.parent.getWorldQuaternion(T.Q3); T.Q4.copy(T.Q3).invert().multiply(q).multiply(T.Q3); o.quaternion.premultiply(T.Q4); o.updateWorldMatrix(false, true); }

  /** Deux os pour atteindre un point : bras (G, D) ou jambe. */
  deuxOs(a, b, c, cible, poids, pole, dehors = null) {
    const T = Acteur, A = T.A.setFromMatrixPosition(this.os[a].matrixWorld), B = T.B.setFromMatrixPosition(this.os[b].matrixWorld), C = T.C.setFromMatrixPosition(this.os[c].matrixWorld);
    const l1 = A.distanceTo(B), l2 = B.distanceTo(C), but = T.V5.copy(C).lerp(cible, poids), d = Math.min(A.distanceTo(but), (l1 + l2) * .9985); if (d < .02) return;
    const angle = (x, y, z) => Math.acos(borne((x * x + y * y - z * z) / (2 * x * y), -1, 1));
    /* coude : on garde le plan actuel, ou celui demandé */
    const u = T.V1.copy(but).sub(A).normalize(), k = pole ? T.V2.copy(pole).sub(A) : T.V2.copy(B).sub(A); k.addScaledVector(u, -k.dot(u)); if (k.lengthSq() < 1e-6) k.set(0, -1, 0); k.normalize();
    const g = angle(l1, d, l2);
    if (dehors) {                                          // un coude ne passe devant la poitrine que si la main y va : sinon il s'ouvre, en tournant autour de la ligne épaule-main
      const lu = dehors.dot(u), s = Math.sin(g) * l1, main = dehors.dot(T.V6.copy(but).sub(A)), mini = Math.min(0, main) * Acteur.COUDE.part - Acteur.COUDE.jeu * l1, x = dehors.dot(k), v = s > .01 ? (mini - lu * Math.cos(g) * l1) / s : -9;
      if (x < v) { const e = T.V6.copy(dehors).addScaledVector(u, -lu).addScaledVector(k, -x), y = e.length(); if (y > 1e-4) { const t = (Math.atan2(y, x) - Math.acos(borne(v / Math.hypot(x, y), -1, 1))) * poids * poids * (3 - 2 * poids); k.multiplyScalar(Math.cos(t)).addScaledVector(e, Math.sin(t) / y); } }
    }
    const nb = T.V3.copy(A).addScaledVector(u, Math.cos(g) * l1).addScaledVector(k, Math.sin(g) * l1);
    T.Q1.setFromUnitVectors(T.V4.copy(B).sub(A).normalize(), nb.clone().sub(A).normalize()); this._tournerMonde(this.os[a], T.Q1);
    B.setFromMatrixPosition(this.os[b].matrixWorld); C.setFromMatrixPosition(this.os[c].matrixWorld);
    T.Q1.setFromUnitVectors(T.V4.copy(C).sub(B).normalize(), T.V5.copy(A).addScaledVector(u, d).sub(B).normalize()); this._tournerMonde(this.os[b], T.Q1);
  }
  tendre(cote, cible, poids = 1, q = null, pole = null) {
    if (poids <= 0) return 0; let p = typeof cible === 'function' ? cible() : cible; if (!p) return 0; if (!p.isVector3) p = enV(p);
    const E = Acteur, dehors = pole ? null : E.V11.setFromMatrixPosition(this.os[NO['bras' + cote]].matrixWorld).sub(E.V12.setFromMatrixPosition(this.os[NO['bras' + (cote === 'G' ? 'D' : 'G')]].matrixWorld)).normalize();
    this.deuxOs(NO['bras' + cote], NO['avantbras' + cote], NO['main' + cote], p, poids, typeof pole === 'function' ? pole() : pole, dehors);
    const w = typeof q === 'function' ? q() : q;
    if (w) { const o = this.os[NO['main' + cote]], t = o.parent, a = t.parent, T = Acteur; a.getWorldQuaternion(T.Q3); T.Q4.copy(T.Q3).invert().multiply(w);
      /* la torsion du poignet se répartit dans l'avant-bras */
      T.V1.copy(o.position).normalize(); const k = T.V1.x * T.Q4.x + T.V1.y * T.Q4.y + T.V1.z * T.Q4.z, an = 2 * Math.atan2(k, T.Q4.w), tw = Math.abs(an) > Math.PI ? an - Math.sign(an) * 2 * Math.PI : an; T.Q2.setFromAxisAngle(T.V1, tw * .55); t.quaternion.slerp(T.Q2, poids); T.Q4.premultiply(T.Q2.copy(t.quaternion).invert()); o.quaternion.slerp(T.Q4, poids); t.updateWorldMatrix(false, true); }
    return poids;
  }
  /** Fente : le bassin descend, un pied devant, un pied derrière. */
  _fente() {
    const T = Acteur, A = this.appui, k = A.k; this.os[0].getWorldQuaternion(T.Q1); const f = T.V8.set(0, 0, 1).applyQuaternion(T.Q1); f.y = 0; f.normalize(); const lat = T.V9.set(f.z, 0, -f.x);
    for (const c of 'GD') { const s = c === A.av ? 1 : -1, i = NO['pied' + c], o = this.os[i], g = c === 'G' ? 1 : -1; o.getWorldQuaternion(T.Q5); const p = T.V6.setFromMatrixPosition(o.matrixWorld); T.V7.copy(p).addScaledVector(f, s * A.ecart * .5 * k * this.P[0].y).addScaledVector(lat, g * .05 * k); T.V7.y += A.baisse * k * this.P[0].y + (s < 0 ? .05 * k : 0);
      const pole = T.V10.copy(p).addScaledVector(f, 1.2).addScaledVector(lat, g * .25); pole.y += .5; this.deuxOs(NO['cuisse' + c], NO['tibia' + c], i, T.V7, 1, pole); o.parent.getWorldQuaternion(T.Q3); o.quaternion.copy(T.Q3.invert().multiply(T.Q5)); if (s < 0) { T.Q4.setFromAxisAngle(T.X, .35 * k); o.quaternion.multiply(T.Q4); } o.updateWorldMatrix(false, true); }
  }
  /** Debout sans rien faire, personne ne garde les genoux pliés : les jambes se tendent, les pieds reviennent sous le corps, semelles à plat. */
  _droit(dt) {
    const T = Acteur, H = this.couches[this.couches.length - 1], but = H && !this.assise && DEBOUT[H.clip.nom] || 0; this.tenu = this.tenu === undefined ? but : this.tenu + (but - this.tenu) * (1 - Math.exp(-dt * 5));
    const w = this.tenue = this.tenu * (this.raide ?? 1) * Math.max(0, 1 - this.appui.k * 4); if (w < .01) return;
    const E = this.ech, f = T.V8.set(0, 0, 1).transformDirection(this.os[0].matrixWorld); f.y = 0; f.normalize(); const y0 = this.sol ? this.sol(this.pos.x, this.pos.z) : 0, L = this.jambes ??= ['G', 'D'].map(c => ({ c, h: NO['cuisse' + c], g: NO['tibia' + c], i: NO['pied' + c], o: NO['orteils' + c], A: new THREE.Vector3(), C: new THREE.Vector3(), q: new THREE.Quaternion(), l: this.P[NO['cuisse' + c]].distanceTo(this.P[NO['tibia' + c]]) + this.P[NO['tibia' + c]].distanceTo(this.P[NO['pied' + c]]) })); let m = 0;
    for (const j of L) { j.A.setFromMatrixPosition(this.os[j.h].matrixWorld); j.C.setFromMatrixPosition(this.os[j.i].matrixWorld); this.os[j.i].getWorldQuaternion(j.q); m += T.V1.subVectors(j.A, j.C).dot(f) / 2; }
    const s = borne(m - .030 * this.P[0].y * E, -.03, .10) * w; let haut = .08;
    for (const j of L) {
      const y = this.P[j.i].y * E, h = j.C.y - this.terre - y; j.C.addScaledVector(f, s); let d = this.sol ? this.sol(j.C.x, j.C.z) - y0 : 0; if (Math.abs(d) > .6) d = 0; j.k = w * (1 - doux(.015, .045, h)); j.C.y += (Math.max(this.terre + y, j.C.y - .006) - j.C.y + d) * w;
      const r = Math.hypot(j.C.x - j.A.x, j.C.z - j.A.z), l = .998 * j.l * E; haut = Math.min(haut, j.C.y + Math.sqrt(Math.max(l * l - r * r, .04)) - j.A.y);
    }
    this.racine.position.y += borne(haut, -.35, .08) * w; this._monde();
    for (const j of L) {
      this.deuxOs(j.h, j.g, j.i, j.C, 1); const o = this.os[j.i], z = T.V9.set(0, 0, 1).applyQuaternion(j.q); j.q.slerp(T.Q5.setFromAxisAngle(T.HAUT, Math.atan2(z.x, z.z)), j.k);
      o.quaternion.copy(o.parent.getWorldQuaternion(T.Q3).invert().multiply(j.q)); this.os[j.o].quaternion.slerp(T.Q5.identity(), j.k); o.updateWorldMatrix(false, true);
    }
  }
  /** Chaque pied suit la pente. */
  _pieds() {
    const T = Acteur, y0 = this.sol(this.pos.x, this.pos.z);
    for (const c of 'GD') { const i = NO['pied' + c], p = T.V6.setFromMatrixPosition(this.os[i].matrixWorld), d = (this.sol(p.x, p.z) - y0) * (1 - (this.tenue || 0)); if (Math.abs(d) > .012 && Math.abs(d) < .6) { T.V7.copy(p); T.V7.y += d; this.deuxOs(NO['cuisse' + c], NO['tibia' + c], i, T.V7, 1); } }
  }

  /** La semelle se pose à plat : tant que la jambe porte le corps, le pied ne roule plus sur sa tranche. */
  _plat() {
    const T = Acteur;
    for (const c of 'GD') {
      const i = NO['pied' + c], o = this.os[i], m = o.matrixWorld, L = T.V1.set(1, 0, 0).transformDirection(m), Y = T.V2.set(0, 1, 0).transformDirection(this.os[NO['tibia' + c]].matrixWorld); const debout = doux(.35, .80, Y.y); if (debout < .01) continue;
      const Z = T.V3.set(0, 0, 1).transformDirection(m), r = Math.asin(borne(L.y / Math.max(.2, Math.hypot(L.y, T.V4.set(0, 1, 0).transformDirection(m).y)), -1, 1)); if (Math.abs(r) < .01) continue;
      const q = T.Q1.setFromAxisAngle(Z, -borne(r, -.75, .75) * debout), p = o.parent.getWorldQuaternion(T.Q2), w = o.getWorldQuaternion(T.Q3); o.quaternion.copy(p.invert().multiply(q.multiply(w))); o.updateMatrixWorld(true);
    }
    for (const c of 'GD') {      // le bout du pied reste sur le sol : quand le talon se lève, les orteils se plient au lieu d'y entrer
      const o = this.os[NO['orteils' + c]], m = o.matrixWorld, y = m.elements[13] - this.terre - (this.sol ? this.sol(m.elements[12], m.elements[14]) - this.sol(this.pos.x, this.pos.z) : 0) - this.P[NO['orteils' + c]].y * this.ech, k = 1 - doux(.02, .07, y); if (k < .02) continue;
      const Z = T.V3.set(0, 0, 1).transformDirection(m), a = Math.asin(borne(-Z.y, -1, 1)); if (a < .02 || a > 1.15) continue; const axe = T.V1.set(0, 1, 0).cross(Z).normalize(); this._tournerMonde(o, T.Q1.setFromAxisAngle(axe, -a * k));
    }
  }

  tetePos(v = new THREE.Vector3()) { return v.set(0, .07, .06).applyMatrix4(this.os[5].matrixWorld); }
  point(os, dx = 0, dy = 0, dz = 0, v = new THREE.Vector3()) { return v.set(dx, dy, dz).applyMatrix4(this.os[NO[os]].matrixWorld); }
  /** Où passe l'axe d'un manche de rayon `r` dans la main refermée dessus (repère de l'os), et `poing`, la fermeture de chaque jointure : la paume et les deux phalanges de chaque doigt touchent le bois. `plat` : un bois plus haut que large, les doigts montent le long du flanc. */
  empoigne(cote, r = .0145, plat = false) {
    const h = this.modele.h.prise[cote], L = this.modele.h.manches ||= {}, cle = cote + r.toFixed(4) + (plat ? 'p' : ''), V = p => new THREE.Vector3(...p); if (L[cle]) return L[cle]; if (!h.doigts) return L[cle] = { p: V(h.p), poing: .85 };
    const pa = V(h.paume).normalize(), f = pa.clone().cross(V(h.plie)).normalize(), J = h.doigts.map(V), b = J[0].clone().add(J[2]).add(J[4]).add(J[6]).multiplyScalar(.25), e = V(h.p).sub(b).dot(pa) / .026, R = r / e;
    /* coupe de la main, de travers au manche : le métacarpe suit x, la paume regarde vers y ; la 1re phalange penche de u, la 2e de v */
    const g = V(h.axe).normalize().cross(pa).normalize(); if (g.dot(f) < 0) g.negate(); const u0 = plat ? 1.30 : 1.257, y = .0235 + R, x = (y * Math.cos(u0) - .0165 - R) / Math.sin(u0), plis = [];
    for (let d = 0; d < 4; d++) {
      const k = J[d * 2].clone().sub(b).divideScalar(e), l = J[d * 2 + 1].clone().sub(J[d * 2]).divideScalar(e), kx = x - k.dot(g), ky = y - k.dot(pa), lx = l.dot(g), ly = l.dot(pa), a0 = Math.atan2(ly, lx), m = d === 3 ? .85 : 1;
      const u = Math.acos(borne((.0165 * m + R) / Math.hypot(kx, ky), -1, 1)) - Math.atan2(kx, ky), ll = Math.hypot(lx, ly), qx = kx - ll * Math.cos(u), qy = ky - ll * Math.sin(u), v = plat ? u + .16 : Math.acos(borne((.0095 * m + R) / Math.hypot(qx, qy), -1, 1)) - Math.atan2(qx, qy);
      plis.push([borne((u - a0) / 1.25, 0, 1.25), borne((v - u - .0925) / 1.65, 0, 1.15)]);
    }
    return L[cle] = { p: b.addScaledVector(g, x * e).addScaledVector(pa, y * e), poing: [...plis[1], plat ? .55 : .90, plis] };
  }
  /** Attache un objet dans la main : son axe z local suit la barre tenue, y sort du dos de la main. `r` : le rayon de ce qu'on empoigne. */
  tenir(objet, cote = 'D', { avance = 0, tourne = 0, p = null, r = .0145 } = {}) {
    const s = this.modele.h.prise[cote], T = THREE, M = this.empoigne(cote, r), z = new T.Vector3(...s.axe).normalize().multiplyScalar(cote === 'D' ? 1 : 1), x = new T.Vector3(...s.paume).normalize(), y = new T.Vector3().crossVectors(z, x).normalize(); x.crossVectors(y, z);
    const g = new T.Group(); g.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z)); g.position.copy(M.p).addScaledVector(z, avance); if (p) g.position.add(p); if (tourne) g.rotateZ(tourne); g.add(objet); this.os[NO['main' + cote]].add(g); this.poing[cote] = M.poing; (this.enMain ||= {})[cote] = { g, poing: M.poing }; return g;
  }
}
let axe3;
/** Les mouvements où l'on se tient droit, et à quel point. */
/** Les gestes où rien ne presse : le buste y suit ses réglages en douceur (Acteur._buste). */
const CALMES = /^(repos2?|attend|raconte|parle|bebe|triste|pleure|the|boire|signe|poignee|froid|assis|assis-sol|accroupi|penche|dessine|porte|ramasser|soulever|marche-lente|marche-lourde|panique)$/;
const NUQUE = { repos: .40, repos2: .28, attend: .15, raconte: .26, the: .16, froid: .18, signe: .10 };
const DEBOUT = { repos: 1, repos2: 1, attend: 1, raconte: .85, parle: .85, triste: .85, pleure: .85, the: .85, signe: .8, poignee: .8, froid: .8, boire: .8 };
Cine.preparerActeurs = () => {
  /* au fil d'une lame, deux faces se tournent le dos : la direction moyenne peut être nulle, et le point serait noir */
  const N = THREE.ShaderChunk; N.normal_fragment_begin = N.normal_fragment_begin.replace('normalize( vNormal )', 'normalize( vNormal + vec3( 0., 0., 1e-6 ) )'); N.normal_vertex = N.normal_vertex.replace('normalize( transformedNormal )', 'normalize( transformedNormal + vec3( 0., 0., 1e-6 ) )');
  const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion();
  Object.assign(Acteur, { Q1: Q(), Q2: Q(), Q3: Q(), Q4: Q(), Q5: Q(), QR: Q(), V8: V(), V9: V(), V10: V(), V11: V(), V12: V(), COUDE: { part: .35, jeu: .07 }, V1: V(), V2: V(), V3: V(), V4: V(), V5: V(), V6: V(), V7: V(), A: V(), B: V(), C: V(), E: new THREE.Euler(), HAUT: new THREE.Vector3(0, 1, 0), X: new THREE.Vector3(1, 0, 0) });
  axe3 = V();
};
