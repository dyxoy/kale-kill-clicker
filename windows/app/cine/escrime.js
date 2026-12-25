'use strict';
/* L'escrime : la lame suit un arc complet et passe exactement par le point visé, à l'instant voulu ; le bras, le buste et les jambes suivent.
   Repère d'une garde : x à gauche, y en haut, z devant ; origine au milieu de la poitrine. */
const GARDES = {
  garde: { p: [-.20, -.20, .40], d: [.22, .74, .63], t: -.10 }, basse: { p: [-.34, -.44, .18], d: [-.18, -.62, .76], t: -.15 }, repos: { p: [-.27, -.50, .10], d: [.05, -.80, .60], t: 0 }, haute: { p: [-.24, .36, .06], d: [-.05, .72, -.69], t: -.45 },
  fourreau: { p: [.10, -.36, .22], d: [.42, -.55, -.72], t: .25 }, devant: { p: [-.05, -.05, .50], d: [.0, .25, .97], t: 0 }, ciel: { p: [-.10, .55, .12], d: [.10, .99, .05], t: -.1 }, epaule: { p: [-.24, .02, .16], d: [-.10, .75, -.65], t: 0 }, travers: { p: [-.26, .10, .38], d: [.96, .22, .15], t: 0 }, appui: { p: [-.14, -.14, .44], d: [.02, -.99, .10], t: 0 }
};
/* arme : position armée ; touche : direction de la lame au contact ; fin : après le coup ; t : torsion du buste aux trois temps */
const COUPS = {
  tete: { arme: { p: [-.12, .44, -.02], d: [.02, .42, -.91] }, touche: { p: [-.06, .06, .58], d: [.02, .14, .99] }, fin: { p: [-.02, -.42, .36], d: [.12, -.80, .58] }, t: [-.30, .10, .30], x: [-.10, .16, .34] },
  diagonale: { arme: { p: [-.36, .36, -.10], d: [-.30, .52, -.80] }, touche: { p: [-.08, .02, .58], d: [.06, .06, .99] }, fin: { p: [.30, -.36, .22], d: [.78, -.58, -.05] }, t: [-.70, .12, .62], x: [-.06, .10, .24] },
  revers: { arme: { p: [.26, .10, .16], d: [.62, .46, -.64] }, touche: { p: [-.12, .02, .58], d: [.04, .02, .99] }, fin: { p: [-.54, .06, .16], d: [-.90, .22, -.38] }, t: [.62, .02, -.62], x: [.10, .06, .0] },
  montante: { arme: { p: [-.36, -.46, -.06], d: [-.34, -.52, -.78] }, touche: { p: [-.08, -.06, .56], d: [.04, -.10, .99] }, fin: { p: [.08, .50, .20], d: [.42, .86, -.28] }, t: [-.60, .10, .50], x: [.22, .06, -.14] },
  taille: { arme: { p: [-.50, .08, -.12], d: [-.52, .34, -.78] }, touche: { p: [-.08, .0, .58], d: [.04, .02, .99] }, fin: { p: [.40, .0, .10], d: [.92, .06, -.38] }, t: [-.80, .10, .78], x: [0, .08, .10] },
  revershaut: { arme: { p: [.24, -.30, .20], d: [.66, -.30, -.68] }, touche: { p: [-.10, .0, .58], d: [.04, .0, .99] }, fin: { p: [-.40, .48, .08], d: [-.55, .78, -.30] }, t: [.60, .02, -.50], x: [.16, .06, -.10] },
  masse: { arme: { p: [-.10, .42, -.10], d: [-.05, .30, -.95] }, touche: { p: [.0, -.12, .56], d: [.0, -.05, 1] }, fin: { p: [.0, -.50, .44], d: [.0, -.55, .83] }, t: [-.15, .05, .1], x: [-.22, .30, .52] },
  balayage: { arme: { p: [-.42, .06, .02], d: [-.75, .12, -.65] }, touche: { p: [-.02, -.08, .50], d: [.02, .0, 1] }, fin: { p: [.40, -.06, .12], d: [.92, .0, -.40] }, t: [-.95, .08, .95], x: [.05, .12, .12] }
};

class Escrime {
  constructor(acteur, objet, { cote = 'D', deux = false, ecart = .16, garde = 'garde', zc = .62, r = .0145 } = {}) {
    const moi = this, V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(); this.a = acteur; this.o = objet; this.cote = cote; this.deux = deux; this.ecart = ecart; this.zc = zc; this.k = 1; this.poids = 1;
    this.r = r; this.main = acteur.tenir(objet, cote, { r, tourne: cote === 'G' ? Math.PI : 0 }); this.l = { p: V().fromArray(GARDES[garde].p), d: V().fromArray(GARDES[garde].d).normalize(), t: GARDES[garde].t, x: 0 }; this.e = V().set(0, -1, 0); this.file = []; this.temps = 0; this.nom = garde;
    this.pm = V(); this.dm = V(); this.g = V(); this.g2 = V(); this.q = Q(); this.q2 = Q(); this.base = Q(); this.o0 = V(); this.pole = V(); this.pole2 = V(); this.tip = V(); this.tip0 = null; this.wa = V(); this.wb = V(); this.appui = 0; this.appuiV = 0; this.vif = 0;
    acteur.ik[cote] = { cible: () => this.poids > 0 ? this.g : null, q: () => this.q, coude: () => this.pole, get poids() { return acteur.escrime?.poids ?? 1; } }; if (deux) { const c2 = cote === 'D' ? 'G' : 'D'; acteur.poing[c2] = acteur.empoigne(c2, r).poing; acteur.ik[c2] = { get prise() { return moi.ecart; }, cible: () => this.g2, q: () => this.q2, coude: () => this.pole2, get poids() { return acteur.escrime?.poids ?? 1; } }; }
    acteur.escrime = this; acteur.avant.push(this.f = dt => this.maj(dt));
  }
  _etat() { return { p: this.l.p.clone(), d: this.l.d.clone(), t: this.l.t, x: this.l.x }; }
  /** Va vers une garde. */
  garde(nom, duree = .35, aise = 'doux') { const G = typeof nom === 'string' ? GARDES[nom] : nom; this.nom = nom; this.file = [{ T: duree, aise, a: this._etat(), b: { p: new THREE.Vector3(...G.p), d: new THREE.Vector3(...G.d).normalize(), t: G.t || 0, x: G.x || 0 } }]; this.temps = 0; this.appuiV = G.appui || 0; return this; }
  /** Frappe : touche au bout de `tc` secondes. `cible` : point du monde (ou fonction) où passe le tranchant. */
  frapper(nom, { tc = .42, cible = null, apres = 'garde', suivi = .13, retour = .5, appui = .8, tenue = .12, touche = null, arme = .52, au = null } = {}) {
    const C = COUPS[nom], P = (x, i) => ({ p: new THREE.Vector3(...x.p), d: new THREE.Vector3(...x.d).normalize(), t: C.t[i], x: C.x[i] }), A = P(C.arme, 0), B = P(C.touche, 1), F = P(C.fin, 2), G = GARDES[apres], R = { p: new THREE.Vector3(...G.p), d: new THREE.Vector3(...G.d).normalize(), t: G.t, x: 0 };
    this.file = [{ T: tc * arme, aise: 'arrive', a: this._etat(), b: A }, { T: tc * (1 - arme), aise: 'coup', a: A, b: B, cible, touche: true }, { T: suivi, aise: 'arrive', a: B, b: F, cibleA: cible, coup: true }, { T: tenue, aise: 'droit', a: F, b: F }, { T: retour, aise: 'doux', a: F, b: R, fin: () => { this.nom = apres; } }]; this.temps = 0; this.nom = nom; this.appuiV = appui; this.auContact = touche; this.auDepart = au; this.vise = null; return this;
  }
  get pointe() { return new THREE.Vector3(0, 0, .86).applyMatrix4(this.o.matrixWorld); }
  /** Un point le long de la lame. */
  le(z) { return new THREE.Vector3(0, 0, z).applyMatrix4(this.o.matrixWorld); }
  _slerp(a, b, k, o) { const c = borne(a.dot(b), -1, 1), t = Math.acos(c); if (t < 1e-3) return o.copy(b); if (t > 3.08) { this.wa.set(-a.z, .3, a.x).normalize(); const s = k < .5; return this._slerp(s ? a : this.wa.clone(), s ? this.wa.clone() : b, s ? k * 2 : k * 2 - 1, o); } const s = Math.sin(t); return o.copy(a).multiplyScalar(Math.sin((1 - k) * t) / s).addScaledVector(b, Math.sin(k * t) / s).normalize(); }
  maj(dt) {
    const A = this.a, T = Acteur, L = this.l; if (this.poids <= 0) return; let reste = dt;
    while (this.file.length) {
      const S = this.file[0], k0 = Math.min(1, (this.temps + reste) / S.T); if (k0 >= 1 && this.file.length) { reste = Math.max(0, this.temps + reste - S.T); this.temps = 0; this.file.shift(); this._place(S, 1); S.fin?.(); if (S.touche && this.auContact) { const f = this.auContact; this.auContact = null; this._repere(dt); this._poser(dt); A.apres.push(() => f(this)); return; } if (this.file[0]?.coup === undefined && S.coup) this.appuiV *= .6; if (!this.file.length) this.appuiV = 0; continue; }
      this.temps += reste; this._place(S, k0); break;
    }
    this.appui = mele(this.appui, this.appuiV, 1 - Math.exp(-dt * 11)); this._repere(dt); this._poser(dt);
  }
  _place(S, k) { const L = this.l, e = S.aise === 'coup' ? Math.pow(k, 2.1) : AISANCES[S.aise](k); L.p.lerpVectors(S.a.p, S.b.p, e); this._slerp(S.a.d, S.b.d, S.aise === 'coup' ? Math.pow(k, 2.5) : e, L.d); L.t = mele(S.a.t, S.b.t, S.aise === 'coup' ? Math.pow(k, 1.5) : e); L.x = mele(S.a.x, S.b.x, e); this.seg = S; this.segK = e; }
  /** Le cap change d'un coup (un autre adversaire) : la garde tourne vers lui, elle n'y saute pas. */
  _virer(cap, dt) {
    const R = this.vire ||= { b: cap, vu: cap, e: 0, t: 1, T: 1 }, tour = x => Math.atan2(Math.sin(x), Math.cos(x));
    if (Acteur.frais) R.t = R.T; else if (dt > 0 && Math.abs(tour(cap - R.b)) > .22) { R.e = tour(R.vu - cap); let r = -this.temps; for (const S of this.file) { r += S.T; if (S.touche) break; } R.T = Math.min(borne(.10 + .10 * Math.abs(R.e), .12, .32), this.file.some(S => S.touche) ? Math.max(.05, r * .8) : 1); R.t = 0; }      // revenue dans l'axe avant de toucher
    if (dt > 0 || Acteur.frais) R.b = cap; R.t = Math.min(R.T, R.t + dt); return R.vu = R.t < R.T ? cap + R.e * (1 - AISANCES.doux(R.t / R.T)) : cap;
  }
  /** Le repère du corps : là où il regarde, à hauteur de poitrine. */
  _repere(dt = 0) { const A = this.a, T = Acteur; A.os[0].getWorldQuaternion(T.Q1); T.V1.set(0, 0, 1).applyQuaternion(T.Q1); let cap = Math.atan2(T.V1.x, T.V1.z); if (this.cap !== undefined) cap = typeof this.cap === 'function' ? this.cap() : this.cap; cap = this.capL = this._virer(cap, dt); this.base.setFromAxisAngle(T.HAUT, cap); this.o0.setFromMatrixPosition(A.os[3].matrixWorld); this.o0.y += .06; const e = this.ech = A.P[0].y / .98; return e; }
  _poser(dt) {
    const A = this.a, T = Acteur, L = this.l, e = this.ech, S = this.seg; A.penche.y = mele(A.penche.y, L.t, 1 - Math.exp(-(dt || .016) * 30)); A.penche.x = mele(A.penche.x, L.x, 1 - Math.exp(-(dt || .016) * 24));
    this.dm.copy(L.d).applyQuaternion(this.base); this.pm.copy(L.p).multiplyScalar(e).applyQuaternion(this.base).add(this.o0);
    /* au contact, la poignée se décale pour que le tranchant passe par la cible */
    const c = S?.cible || S?.cibleA; if (c) { const p = enV(c), w = S.cible ? Math.pow(this.segK, 1.4) : 1 - this.segK; /* trop près, c'est le fort de la lame qui touche : le poignet reste devant le buste */ T.V7.set(0, 0, 1).applyQuaternion(this.base); const av = this.dm.dot(T.V7), zc = av > .2 ? borne((T.V4.copy(p).sub(this.o0).dot(T.V7) - .32) / av, Math.min(.20, this.zc), this.zc) : this.zc; T.V4.copy(p).addScaledVector(this.dm, -zc).sub(this.pm); const l = T.V4.length(); if (l > .55) T.V4.multiplyScalar(.55 / l); this.pm.addScaledVector(T.V4, w); }
    this.tip.copy(this.pm).addScaledVector(this.dm, .7); if (this.tip0) { T.V5.copy(this.tip).sub(this.tip0); T.V5.addScaledVector(this.dm, -T.V5.dot(this.dm)); const v = T.V5.length() / Math.max(dt, 1e-3); this.vif = dt > 0 ? v : this.vif; if (v > 1.2) { T.V5.normalize(); this.e.lerp(T.V5, Math.min(1, v * dt * 3)); } else { T.V6.set(0, -1, 0).addScaledVector(T.V7.set(0, 0, 1).applyQuaternion(this.base), .5); this.e.lerp(T.V6, 1 - Math.exp(-dt * 5)); } this.tip0.copy(this.tip); } else this.tip0 = this.tip.clone();
    this.e.addScaledVector(this.dm, -this.e.dot(this.dm)); if (this.e.lengthSq() < 1e-4) this.e.set(0, -1, 0).addScaledVector(this.dm, this.dm.y); this.e.normalize();
    const D = this.cote === 'D', paume = T.V6.crossVectors(this.dm, this.e); if (!D) paume.negate(); A.orienterMain(this.cote, this.dm, paume, this.q); this.g.copy(this.pm).sub(T.V7.copy(A.empoigne(this.cote, this.r).p).applyQuaternion(this.q)); const x = D ? -1 : 1;
    this.pole.set(x * .62, -.42, -.25).applyQuaternion(this.base).add(this.o0);
    if (this.deux) { const c2 = D ? 'G' : 'D'; paume.crossVectors(this.dm, this.e).negate(); if (!D) paume.negate(); A.orienterMain(c2, this.dm, paume, this.q2); this.g2.copy(this.pm).addScaledVector(this.dm, -this.ecart).sub(T.V7.copy(A.empoigne(c2, this.r).p).applyQuaternion(this.q2)); this.pole2.set(-x * .62, -.42, -.15).applyQuaternion(this.base).add(this.o0); }
    A.appui.k = this.appui;
  }
  /** Rend le bras au mouvement. */
  relacher(duree = .3) { this.garde('repos', duree); return this; }
  lacher() { const A = this.a; delete A.ik[this.cote]; if (this.deux) A.ik = {}; const i = A.avant.indexOf(this.f); if (i >= 0) A.avant.splice(i, 1); A.escrime = null; A.penche.set(0, 0, 0); A.appui.k = 0; return this.o; }
}
