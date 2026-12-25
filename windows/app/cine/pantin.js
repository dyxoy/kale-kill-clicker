'use strict';
/* Le corps qui tombe : quinze points reliés, la pesanteur, le sol. Et les armes longues, tenues par les deux mains. */
const PT = ['bassin', 'cou', 'tete', 'brasG', 'avantbrasG', 'mainG', 'brasD', 'avantbrasD', 'mainD', 'cuisseG', 'tibiaG', 'piedG', 'cuisseD', 'tibiaD', 'piedD'];
const LIENS = [[0, 1, 1], [1, 3, 1], [1, 6, 1], [3, 6, 1], [0, 9, 1], [0, 12, 1], [9, 12, 1], [3, 9, .6], [6, 12, .6], [3, 12, .5], [6, 9, .5], [1, 9, .7], [1, 12, .7], [1, 2, 1], [2, 3, .5], [2, 6, .5], [3, 4, 1], [4, 5, 1], [6, 7, 1], [7, 8, 1], [9, 10, 1], [10, 11, 1], [12, 13, 1], [13, 14, 1]];
const ECARTS = [[3, 5, .42], [6, 8, .42], [9, 11, .5], [12, 14, .5], [2, 0, .82], [5, 8, .12], [11, 14, .10], [10, 13, .12], [5, 0, .22], [8, 0, .22], [4, 0, .3], [7, 0, .3]];   // distances minimales, en part de la longueur au repos
const RAYONS_OS = [.13, .12, .11, .08, .05, .05, .08, .05, .05, .09, .06, .05, .09, .06, .05];

class Pantin {
  /** v : vitesse donnée au corps (m/s), en : point qui reçoit le coup, tour : vitesse de rotation. */
  constructor(acteur, { v = null, en = null, tour = null, sol = null, mou = 1 } = {}) {
    const V = () => new THREE.Vector3(); this.a = acteur; this.sol = sol || acteur.sol || (() => 0); this.t = 0; this.reste = 0; this.repos = false; this.calme = 0; v = v && enV(v); en = en && enV(en); tour = tour && enV(tour);
    this.p = PT.map(n => acteur.point(n)); acteur.point('tete', 0, .10, .02, this.p[2]); this.o = this.p.map(p => p.clone()); const pas = Pantin.PAS;
    if (v) { const c = this.p[0].clone().add(this.p[1]).multiplyScalar(.5); this.p.forEach((p, i) => { const w = V().copy(v); if (en) w.multiplyScalar(.55 + .75 * Math.exp(-p.distanceToSquared(en) * 3.2)); if (tour) w.add(V().crossVectors(tour, V().subVectors(p, c))); this.o[i].copy(p).addScaledVector(w, -pas); }); }
    const R = i => i === 2 ? acteur.P[5].clone().add(new THREE.Vector3(0, .10, .02)) : acteur.P[NO[PT[i]]]; this.L = LIENS.map(([a, b, k]) => [a, b, R(a).distanceTo(R(b)), k]); this.E = ECARTS.map(([a, b, k]) => [a, b, R(a).distanceTo(R(b)) * k]);
    this.dir = (a, b) => R(b).clone().sub(R(a)).normalize(); this.D = { tronc: this.dir(0, 1), tete: this.dir(1, 2), hG: this.dir(3, 4), aG: this.dir(4, 5), hD: this.dir(6, 7), aD: this.dir(7, 8), cG: this.dir(9, 10), tG: this.dir(10, 11), cD: this.dir(12, 13), tD: this.dir(13, 14) }; this.chocs = [];
  }
  pousser(v, en) { v = enV(v); en = en && enV(en); const w = new THREE.Vector3(); this.repos = false; this.calme = 0; this.p.forEach((p, i) => { w.copy(v).multiplyScalar(en ? Math.exp(-p.distanceToSquared(en) * 5) : 1); this.o[i].addScaledVector(w, -Pantin.PAS); }); }
  maj(dt) {
    this.reste += Math.min(dt, .1); const h = Pantin.PAS, w = Pantin.W; let n = 0;
    while (this.reste >= h && !this.repos) {
      this.reste -= h; n++; let bouge = 0;
      for (let i = 0; i < 15; i++) { const p = this.p[i], o = this.o[i]; w.copy(p).sub(o); bouge = Math.max(bouge, w.lengthSq()); w.multiplyScalar(.9985); o.copy(p); p.add(w); p.y -= 9.81 * h * h; }
      for (let k = 0; k < 7; k++) {
        if (this.fixes) for (const i in this.fixes) { const c = this.fixes[i](); if (c) this.p[i].copy(c); }
        for (const [a, b, l, f] of this.L) { const A = this.p[a], B = this.p[b]; w.copy(B).sub(A); const d = w.length() || 1e-6, m = (d - l) / d * .5 * f; A.addScaledVector(w, m); B.addScaledVector(w, -m); }
        for (const [a, b, l] of this.E) { const A = this.p[a], B = this.p[b]; w.copy(B).sub(A); const d = w.length() || 1e-6; if (d < l) { const m = (d - l) / d * .5; A.addScaledVector(w, m); B.addScaledVector(w, -m); } }
        for (let i = 0; i < 15; i++) { const p = this.p[i], y = this.sol(p.x, p.z) + RAYONS_OS[i]; if (p.y < y) { const vy = this.o[i].y - p.y; if (k === 0 && vy > .016 && (i < 2 || i === 2)) this.chocs.push([p.clone(), vy / h]); p.y = y; const o = this.o[i]; o.x += (p.x - o.x) * .34; o.z += (p.z - o.z) * .34; o.y = p.y + Math.min(0, (o.y - p.y) * .05); } }
      }
      if (this.fixes) for (const i in this.fixes) { const c = this.fixes[i](); if (c) { this.p[i].copy(c); } }
      this.calme = !this.fixes && bouge < 2.5e-6 ? this.calme + h : 0; if (this.calme > .5) this.repos = true;
    }
    if (this.repos) this.reste = 0; this.poser();
  }
  /** Des points vers les os. */
  poser() {
    const a = this.a, p = this.p, T = Acteur, X = T.V1, Y = T.V2, Z = T.V3, base = (g, d, bas, haut, q) => { X.copy(g).sub(d).normalize(); Y.copy(haut).sub(bas).normalize(); Z.crossVectors(X, Y).normalize(); X.crossVectors(Y, Z).normalize(); return q.setFromRotationMatrix(Pantin.M.makeBasis(X, Y, Z)); };
    const W = Pantin.Q, incl = T.Q1; base(p[9], p[12], p[0], p[1], W.bassin); base(p[3], p[6], p[0], p[1], W.poitrine);
    /* le tronc n'est pas tout à fait vertical au repos */
    incl.setFromUnitVectors(this.D.tronc, T.HAUT); W.bassin.multiply(incl); W.poitrine.multiply(incl); W.ventre.copy(W.bassin).slerp(W.poitrine, .33); W.dos.copy(W.bassin).slerp(W.poitrine, .66);
    const membre = (nom, parent, i, j, dir) => { T.V4.copy(dir).applyQuaternion(W[parent]); T.V5.copy(p[j]).sub(p[i]).normalize(); T.Q2.setFromUnitVectors(T.V4, T.V5); W[nom].copy(T.Q2).multiply(W[parent]); };
    membre('tete', 'poitrine', 1, 2, this.D.tete); W.cou.copy(W.poitrine).slerp(W.tete, .5);
    for (const c of 'GD') { const s = c === 'G' ? 0 : 3; W['clavicule' + c].copy(W.poitrine); membre('bras' + c, 'poitrine', 3 + s, 4 + s, this.D['h' + c]); membre('avantbras' + c, 'bras' + c, 4 + s, 5 + s, this.D['a' + c]); W['torsion' + c].copy(W['avantbras' + c]); W['main' + c].copy(W['avantbras' + c]); membre('cuisse' + c, 'bassin', 9 + s, 10 + s, this.D['c' + c]); membre('tibia' + c, 'cuisse' + c, 10 + s, 11 + s, this.D['t' + c]); W['pied' + c].copy(W['tibia' + c]); W['orteils' + c].copy(W['tibia' + c]); }
    OS_CINE.forEach((n, i) => { const q = W[n]; if (!q) return; const o = a.os[i], par = PARENTS[i]; if (par < 0) o.quaternion.copy(q); else o.quaternion.copy(W[OS_CINE[par]]).invert().multiply(q); });
    a.racine.position.copy(p[0]); a.pos.copy(p[0]);
  }
}
Pantin.PAS = 1 / 120;
Cine.preparerPantins = () => { Pantin.W = new THREE.Vector3(); Pantin.M = new THREE.Matrix4(); Pantin.Q = Object.fromEntries(OS_CINE.filter(n => !/doigts|bouts|pouce|machoire/.test(n)).map(n => [n, new THREE.Quaternion()])); };

/** Le corps lâche : l'acteur ne joue plus, il tombe. */
Acteur.prototype.tomber = function (o = {}) { this.lacher(0); this.ik = {}; this.regard = null; this.mou = new Pantin(this, o); return this.mou; };
/** Reprend vie : fond de la posture actuelle vers un mouvement. */
Acteur.prototype.reprendre = function (nom, o = {}) {
  const c = Acteur.V1.set(0, 0, 1).applyQuaternion(this.os[0].getWorldQuaternion(Acteur.Q1)), pos = this.racine.position.clone(); if (this.sol) pos.y -= this.sol(pos.x, pos.z);
  const fige = { clip: { duree: 0, ips: 1, n: 1, er: 1, r: [0, 0, 0], os: [], q: [], place: 1 }, pose: this.os.map(o => o.quaternion.clone()), pos, t: 0, fin: 0, vitesse: 0, p: 1, fondu: 0, lieu: this.lieu };
  this.mou = null; this.couches = [fige]; this.lieu = { x: pos.x, z: pos.z, a: o.a ?? Math.atan2(c.x, c.z) }; return this.jouer(nom, { fondu: .7, lieu: this.lieu, ...o });
};
{ const lire = Acteur.prototype._lire, racine = Acteur.prototype._racine; Acteur.prototype._lire = function (c, i, q, s) { if (!c.pose) return lire.call(this, c, i, q, s); q.copy(c.pose[i]); if (!i) q.premultiply(Acteur.Q4.setFromAxisAngle(Acteur.HAUT, -c.lieu.a)); return q; }; Acteur.prototype._racine = function (c) { return c.pose ? c.pos : racine.call(this, c); }; }

/** Quaternion de la main pour que sa barre suive `axe` et que sa paume regarde `paume` (directions du monde). */
Acteur.prototype.orienterMain = function (cote, axe, paume, q = new THREE.Quaternion()) {
  const s = this.modele.h.prise[cote], V = () => new THREE.Vector3(), B = (x, y) => { const a = x.clone().normalize(), n = V().crossVectors(a, y).normalize(); return new THREE.Matrix4().makeBasis(a, V().crossVectors(n, a), n); };
  return q.setFromRotationMatrix(B(axe, paume).multiply(B(V().fromArray(s.axe), V().fromArray(s.paume)).transpose()));
};

const POSES_ARME = {                                       // relatives au buste : lieu, direction du canon ; `vise` : le canon suit la cible
  port: { p: [-.09, -.20, .24], d: [.60, .72, .34] }, repos: { p: [-.17, -.36, .16], d: [.10, -.30, .95] }, hanche: { p: [-.17, -.24, .20], d: [.03, .06, 1], vise: .6, tour: -.35 }, visee: { p: [-.085, .155, .30], d: [0, 0, 1], vise: 1, tour: -.55, tete: 1 }, pointe: { p: [-.13, -.10, .36], d: [.02, .05, 1], vise: .8, tour: -.42 }, epaule: { p: [-.13, .02, .13], d: [-.12, .95, -.28], seule: true }, garde: { p: [-.10, -.14, .30], d: [.28, .42, .86], tour: -.3 }, haut: { p: [-.05, .30, .22], d: [.85, .42, .1] }, levee: { p: [-.22, .02, .26], d: [.12, .92, -.36], tour: -.30 }, presente: { p: [.0, -.13, .34], d: [.02, 1, -.06] }
};
class ArmeLongue {
  constructor(acteur, objet, scene, pose = 'port') {
    this.a = acteur; this.o = objet; scene.add(objet); this.pose = this.de = pose; this.k = 1; this.duree = .3; this.recul = 0; this.cible = null; this.tenue = true; const V = () => new THREE.Vector3(); this.p = V(); this.d = V(); this.u = V(); this.g = V(); this.r = V(); this.qG = new THREE.Quaternion(); this.qD = new THREE.Quaternion(); this.avantMain = .30; this.m = new THREE.Matrix4();
    this.prendre();
  }
  prendre() { const A = this.a; this.tenue = true; A.poing.G = A.empoigne('G', ...ArmeLongue.R.G).poing; A.poing.D = A.empoigne('D', ...ArmeLongue.R.D).poing; A.ik.G = { cible: () => this.tenue && !POSES_ARME[this.pose].seule ? this.g : null, q: () => this.qG, coude: () => this._coude('G'), poids: 1 }; A.ik.D = { cible: () => this.tenue ? this.r : null, q: () => this.qD, coude: () => this._coude('D'), poids: 1 }; if (!this.f) A.avant.push(this.f = dt => this.maj(dt)); return this; }
  passer(pose, duree = .3) { if (pose !== this.pose) { this.de = this.pose; this.pose = pose; this.k = 0; this.duree = duree; } return this; }
  viser(c) { this.neuve = !!this.cible; this.cible = Array.isArray(c) ? enV(c) : c && c.tetePos ? () => c.point('poitrine', 0, .05, .1) : c; return this; }
  tirer(force = 1) { this.recul = Math.min(1.5, this.recul + force); this.a.sursaut.x = Math.max(-.8, this.a.sursaut.x - .42 * force); }
  get canon() { return new THREE.Vector3(0, .028, .79).applyMatrix4(this.o.matrixWorld); }
  get axe() { return new THREE.Vector3(0, 0, 1).transformDirection(this.o.matrixWorld); }
  maj(dt) {
    if (!this.tenue) return; const A = this.a, T = Acteur, A_ = POSES_ARME[this.de], B = POSES_ARME[this.pose]; this.k = Math.min(1, this.k + dt / this.duree); const k = AISANCES.doux(this.k), l = (x, i) => mele(A_[x][i], B[x][i], k);
    const v = mele(A_.vise || 0, B.vise || 0, k), te = mele(A_.tete || 0, B.tete || 0, k), but = this.cible && v ? (typeof this.cible === 'function' ? this.cible() : this.cible) : null, o = A.os[3]; o.matrixWorld.decompose(T.V1, T.Q1, T.V2); T.V3.set(0, 0, 1).applyQuaternion(T.Q1);
    /* le buste se tourne vers ce qu'on vise : `cap0` est la direction donnée par le mouvement seul */
    const cap0 = Math.atan2(T.V3.x, T.V3.z) - 1.2 * A.penche.y; let e = 0; if (but) { e = Math.atan2(but.x - T.V1.x, but.z - T.V1.z) - cap0; e = borne(Math.atan2(Math.sin(e), Math.cos(e)), -1.35, 1.35) * Math.min(1, v * 1.3); }
    this.corr = this.corr === undefined ? e : mele(this.corr, e, 1 - Math.exp(-dt * 12)); A.penche.y = mele(A_.tour || 0, B.tour || 0, k) + this.corr / 1.2; T.Q2.setFromAxisAngle(T.HAUT, cap0 + this.corr); T.Q2.slerp(T.Q1, .35 * (1 - te));
    this.p.set(l('p', 0), l('p', 1), l('p', 2)).applyQuaternion(T.Q2).add(T.V1); this.d.set(l('d', 0), l('d', 1), l('d', 2)).normalize().applyQuaternion(T.Q2);
    if (but) this.d.lerp(T.V4.copy(but).sub(this.p).normalize(), v).normalize(); (this.virage ||= new Virage()).suivre(this.d, dt, 1, 1.5, this.neuve); if (dt > 0) this.neuve = false; this.te = te;      // changer de cible prend un instant ; un corps secoué, lui, emporte son arme
    if (te > .01) this._epauler(te);
    this.recul = Math.max(0, this.recul - dt * 7 * (.35 + this.recul)); const rc = this.recul; this.p.addScaledVector(this.d, -.075 * rc); this.p.y += .018 * rc; this.d.y += .12 * rc; this.d.normalize();
    this.u.copy(T.HAUT).addScaledVector(this.d, -this.d.y); if (this.u.lengthSq() < .02) this.u.set(0, 0, -1).applyQuaternion(T.Q2); this.u.normalize(); T.V5.crossVectors(this.u, this.d).normalize(); this.u.crossVectors(this.d, T.V5);
    /* les deux mains se posent sur le bois */
    const x = T.V5; A.orienterMain('G', T.V6.copy(this.d).addScaledVector(x, .10), T.V7.copy(this.u).addScaledVector(x, -.30), this.qG); this.g.copy(this.p).addScaledVector(this.d, this.avantMain).addScaledVector(this.u, -.002); this._creux('G', this.qG, this.g);
    if (!B.seule) this._portee(te);
    this.o.quaternion.setFromRotationMatrix(this.m.makeBasis(x, this.u, this.d)); this.o.position.copy(this.p); this.o.updateMatrixWorld(true);
    A.orienterMain('D', T.V6.copy(this.d).multiplyScalar(.80).addScaledVector(this.u, .55), T.V7.copy(x).addScaledVector(this.u, .15), this.qD); this.r.copy(this.p).addScaledVector(this.d, -.085).addScaledVector(this.u, -.019); this._creux('D', this.qD, this.r);
  }
  /** Le bras gauche a une longueur : la main recule un peu sur le bois, puis c'est l'arme entière qui revient vers le corps. */
  _portee(te) {
    const A = this.a, e = A.point('brasG', 0, 0, 0, Acteur.V6), L = this.long ||= A.os[NO.avantbrasG].position.length() + A.os[NO.mainG].position.length(), m = L * A.os[NO.brasG].matrixWorld.getMaxScaleOnAxis() * .975, v = Acteur.V7.copy(this.g).sub(e);
    const recul = max => { const b = v.dot(this.d), c = v.lengthSq() - m * m; if (c <= 0) return 0; const D = b * b - c, s = D > 0 ? b - Math.sqrt(D) : b; const k = borne(s, 0, max); this.g.addScaledVector(this.d, -k); v.addScaledVector(this.d, -k); return k; };
    recul(.08); this.p.addScaledVector(this.d, -recul(mele(.26, .05, te)));
  }
  /** En joue : la tête se couche sur la crosse, l'œil droit derrière la hausse, l'épaule monte. */
  _epauler(k) {
    const A = this.a, T = Acteur, d = this.d, q = Acteur.Q5, E = ArmeLongue.E ||= new THREE.Vector3(), X = ArmeLongue.X ||= new THREE.Vector3();
    T.Q1.setFromAxisAngle(d, .16 * k); A._tournerMonde(A.os[15], T.Q1);
    X.crossVectors(T.HAUT, d).normalize(); T.Q1.setFromAxisAngle(X, .20 * k); A._tournerMonde(A.os[3], T.Q1); T.Q1.setFromAxisAngle(X, .42 * k); A._tournerMonde(A.os[4], T.Q1);
    for (const [i, part] of [[5, 1]]) { const h = A.os[i]; h.getWorldQuaternion(q); T.V3.set(0, i === 5 ? -.10 : 0, 1).normalize().applyQuaternion(q); T.V4.crossVectors(T.V3, d); const s = T.V4.length(); if (s < 1e-4) continue; T.Q1.setFromAxisAngle(T.V4.divideScalar(s), Math.atan2(s, T.V3.dot(d)) * part * k); A._tournerMonde(h, T.Q1); }
    T.Q1.setFromAxisAngle(d, .24 * k); A._tournerMonde(A.os[5], T.Q1); E.set(-.050, .066, .085).applyMatrix4(A.os[5].matrixWorld); this.p.lerp(E.addScaledVector(d, .235).addScaledVector(T.HAUT, -.078), k);
  }
  /** Les coudes d'un tireur : le droit écarté, le gauche sous le fût. */
  _coude(c) { const A = this.a, e = A.point('avantbras' + c); if (!(this.te > .01)) return e; const x = Acteur.V10.crossVectors(Acteur.HAUT, this.d).normalize(); return e.lerp(c === 'D' ? A.point('brasD').addScaledVector(x, -.55).add(new THREE.Vector3(0, -.42, 0)) : this.p.clone().addScaledVector(this.d, .12).add(new THREE.Vector3(0, -.8, 0)).addScaledVector(x, .10), this.te); }
  /** Le poignet se place pour que le creux de la main tombe sur le point voulu. */
  _creux(c, q, p) { p.sub(Acteur.V7.copy(this.a.empoigne(c, ...ArmeLongue.R[c]).p).applyQuaternion(q)); }
  lacher() { this.tenue = false; this.a.ik = {}; this.a.penche.y = 0; const i = this.a.avant.indexOf(this.f); if (i >= 0) this.a.avant.splice(i, 1); this.f = null; return this.o; }
}
ArmeLongue.R = { G: [.020, true], D: [.0175] };         // l'épaisseur du bois sous chaque main
