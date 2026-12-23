'use strict';
/* Mise en scène : les gestes qui reviennent d'une histoire à l'autre. */
const ZERO = { x: 0, z: 0, a: 0 };
Object.assign(Film.prototype, {
  /** Avance d'un mouvement en boucle : vitesse au sol (m/s) et dérive. */
  allure(A, clip, vitesse = 1) { const c = Cine.clips[clip], e = A._racine({ clip: c, t: c.duree, lieu: ZERO }), d = A._racine({ clip: c, t: 0, lieu: ZERO }), dx = e.x - d.x, dz = e.z - d.z; return { v: Math.hypot(dx, dz) / c.duree * vitesse, b: Math.atan2(dx, dz) }; },
  /** L'acteur sera en (x, z) dans T secondes, en marchant dans la direction a. */
  venir(A, clip, { x, z, a, T, vitesse = 1, debut = 0 }) { const w = this.allure(A, clip, vitesse); A.couches = []; A.placer(x - Math.sin(a) * w.v * T, z - Math.cos(a) * w.v * T, a - w.b); A.jouer(clip, { boucle: true, vitesse, debut, fondu: 0 }); return A; },
  /** Part de là où il est vers un point ; rend la durée du trajet. */
  aller(A, clip, x, z, { vitesse = 1, fondu = .25 } = {}) { const w = this.allure(A, clip, vitesse), dx = x - A.pos.x, dz = z - A.pos.z; A.jouer(clip, { boucle: true, vitesse, fondu, lieu: { x: A.pos.x, z: A.pos.z, a: Math.atan2(dx, dz) - w.b } }); return Math.hypot(dx, dz) / w.v; },
  /** Se poste ici, tourné vers un point ou un angle. */
  poster(A, clip, { x = A.pos.x, z = A.pos.z, a = null, vers = null, fondu = .3, ...o } = {}) { if (vers) { const p = enV(vers); a = Math.atan2(p.x - x, p.z - z); } A.jouer(clip, { boucle: true, fondu, lieu: { x, z, a: a ?? A.lieu.a }, ...o }); return A; },
  /** Copie d'un objet limitée à une tranche [z0, z1]. */
  morceau(m, z0, z1) { const g = new THREE.Mesh(m.geometry, matierePerso(null, this.U, { coupe: new THREE.Vector2(z0, z1) })); g.castShadow = g.receiveShadow = true; g.frustumCulled = false; g.visible = false; return g; },
  /** Prépare un fusil qui sera tranché en zc. */
  fendable(A, zc) { const o = A.arme.o, m = o.userData.entier; A.arme.moities = [this.morceau(m, -9, zc), this.morceau(m, zc, 9)]; o.add(...A.arme.moities); A.arme.zc = zc; return A; },
  /** Le point du fusil où la lame va passer. */
  prise(A, zc = A.arme.zc) { return () => new THREE.Vector3(0, .01, zc).applyMatrix4(A.arme.o.matrixWorld); },
  trancher(A, v = [0, 3, 0], w = [9, 4, 7]) { const o = A.arme.o, [r, a] = A.arme.moities, p = enV(this.prise(A)); o.userData.entier.visible = false; r.visible = a.visible = true; const b = o.userData.baionnette; if (b) { o.updateWorldMatrix(true, true); a.attach(b); } this.jeter(a, v, w, { choc: (p, f, n) => n < 2 && this.son('bois', { ou: p, vol: .3 }) }); this.eclats(p, v, 26, [.24, .14, .07], .9); this.etincelles(p, v, 34, 1.1); return p; },
  /** Le corps part : l'arme s'échappe, l'acteur tombe. */
  faucher(A, { v = [0, 2, 0], en = null, tour = null, arme = true, son = true } = {}) {
    const V = enV(v), h = this.h1; if (A.arme?.tenue && arme) { const o = A.arme.lacher(); this.jeter(o, V.clone().multiplyScalar(.5).add(V3((h() - .5) * 2, 2.2, (h() - .5) * 2)), [4 + 5 * h(), 3 * h(), 6 * h()], { rayon: .04, choc: (p, f, n) => n < 2 && this.son('arme-tombe', { ou: p, vol: .45 }) }); }
    if (A.escrime) A.escrime.lacher(); A.poing = { G: .35, D: .35 }; A.tomber({ v: V, en: en && enV(en), tour: tour && enV(tour) }); const p = A.point('poitrine'); this.neige(p, V, 16, .7, 1.3); if (son) this.son('ahan', { ou: p, vol: .7, vary: .12 }); return A;
  },
  /** Une main (ou un poing) atteint un point : t0 → contact en `T`, puis se retire. */
  porter(A, cote, cible, { T = .16, reste = .1, retour = .28, poing = null, q = null, touche = null } = {}) {
    const E = { k: 0, t: 0, fait: false }, vieux = A.ik[cote]; if (poing !== null) A.poing[cote] = poing; A.ik[cote] = { cible: () => enV(cible), q, get poids() { return E.k; } };
    const fn = d => { E.t += d; if (E.t < T) E.k = Math.pow(E.t / T, 1.6); else { if (!E.fait) { E.fait = true; E.k = 1; touche?.(); } E.k = E.t < T + reste ? 1 : 1 - AISANCES.doux(borne((E.t - T - reste) / retour)); if (E.t > T + reste + retour) { if (vieux) A.ik[cote] = vieux; else delete A.ik[cote]; this.boucles.splice(this.boucles.indexOf(fn), 1); } } }; this.boucles.push(fn); return this;
  },
  /** Pistolet tenu à bout de bras. `P.k` : 0 bras baissé, 1 en joue ; `P.tremble`. */
  async pistolet(A, cible) {
    const o = await this.objet('pistolet', { seul: true }); o.rotation.x = Math.PI / 2; A.tenir(o, 'D'); A.poing.D = .8; const P = { o, k: 1, tremble: 0, cible }, q = new THREE.Quaternion(), g = V3(), d = V3(), u = V3(), x = V3();
    A.ik.D = { cible: () => { const s = A.point('brasD'), r = .64 * A.P[0].y / .98; d.copy(enV(P.cible)).sub(s).normalize(); u.set(0, 0, 1).applyQuaternion(A.os[0].getWorldQuaternion(q)); d.lerp(u.multiplyScalar(.35).add(V3(0, -1, 0)), 1 - P.k).normalize(); if (P.tremble) d.add(V3(onde(this.t * 13, 5), onde(this.t * 15, 6), 0).multiplyScalar(.035 * P.tremble)).normalize(); g.copy(s).addScaledVector(d, r); u.set(0, 1, 0).addScaledVector(d, -d.y); if (u.lengthSq() < .01) u.set(0, 0, 1).applyQuaternion(A.os[0].quaternion); u.normalize(); x.crossVectors(u, d).normalize(); A.orienterMain('D', u, x, P.q = P.q || new THREE.Quaternion()); const s2 = A.modele.h.prise.D.p; return g.sub(V3(...s2).applyQuaternion(P.q)); }, q: () => P.q, poids: 1 };
    return A.pistolet = P;
  },
  /** Enfoui dans la neige jusqu'à la poitrine, bras en l'air. */
  enfouir(A, h = .82, { bras = true } = {}) { const s = this.sol; A.sol = (x, z) => s(x, z) - h; A.pas = false; if (bras) for (const c of 'GD') A.ik[c] = { cible: () => { const q = A.os[0].getWorldQuaternion(new THREE.Quaternion()), x = c === 'G' ? 1 : -1, t = this.t * 2 + x; return A.point('bras' + c).add(V3(x * (.20 + .05 * Math.sin(t)), .44 + .03 * Math.sin(t * 1.3), .14).applyQuaternion(q)); }, poids: 1 }; return A; },
  /** Coulée de neige : un front qui descend de `de` à `vers`. */
  coulee({ de, vers, large = 5, T = 2.2, force = 1, son = 'avalanche' }) {
    const a = V3(de[0], 0, de[1]), b = V3(vers[0], 0, vers[1]), d = b.clone().sub(a), l = d.length(), n = V3(-d.z, 0, d.x).normalize(), dir = d.clone().normalize(); let t = 0; if (son) this.son(son, { ou: [mele(a.x, b.x, .6), this.sol(b.x, b.z), mele(a.z, b.z, .6)], vol: 1.3 * force, tenue: T + 1.6 });
    const c = this.poudre || [.62, .72, .92], fn = dt => { t += dt; if (t > T + .6) { this.boucles.splice(this.boucles.indexOf(fn), 1); return; } const k = Math.min(1, Math.pow(t / T, 1.25)), v = l / T * 1.3; this.trembler(dt * 1.5 * force); const N = dt > .004 ? 10 : 2;
      this.nuees.gerbe(N, h => { const s = (h() - .5) * 2, r = Math.max(0, k - h() * .16 * (.3 + s * s)), p = a.clone().addScaledVector(d, r).addScaledVector(n, s * large * (.4 + .6 * k)); p.y = this.sol(p.x, p.z) + .3 + h() * .9 * force; const o = .42 + .75 * h(); return { p, v: dir.clone().multiplyScalar(v * (.5 + .6 * h())).add(V3((h() - .5) * 2, 1.2 + 2.6 * h(), (h() - .5) * 2)), t: 1.3 + h() * 1.6, d: .5 * force, f: (1.2 + 1.9 * h()) * force, c: c.map(x => x * o), a: .34, g: .9, x: 1.1, grain: .1 + .9 * h(), monte: .08 }; });
      this.nuees.gerbe(N >> 1, h => { const s = (h() - .5) * 2, p = a.clone().addScaledVector(d, k).addScaledVector(n, s * large * (.4 + .6 * k)); p.y = this.sol(p.x, p.z) + .3; return { p, v: dir.clone().multiplyScalar(v * (.8 + .7 * h())).add(V3((h() - .5) * 4, 2 + 4 * h(), (h() - .5) * 4)), t: .8 + h() * .7, d: .03 + .06 * h(), c: [c[0] * 1.5, c[1] * 1.5, c[2] * 1.4], a: 1, g: 9.8, x: .3, sol: p.y - .3 }; }); }; this.boucles.push(fn); return this;
  },
  /** Un bloc qui dévale : roule de `de` à `vers` en T secondes. */
  devaler(m, de, vers, T, { rayon = .8, sauts = 2 } = {}) { const a = V3(de[0], 0, de[1]), b = V3(vers[0], 0, vers[1]), d = b.clone().sub(a), l = d.length(), ax = V3(d.z, 0, -d.x).normalize(), q = new THREE.Quaternion(); let t = 0, k0 = 0, bas = false; const fn = dt => { t += dt; const k = Math.min(1, Math.pow(t / T, 1.7)), p = a.clone().addScaledVector(d, k), s = Math.abs(Math.sin(k * Math.PI * sauts)) * .9 * (1 - k * .5) * Math.min(1, t * 2); p.y = this.sol(p.x, p.z) + rayon * .7 + s; m.position.copy(p); q.setFromAxisAngle(ax, (k - k0) * l / rayon); k0 = k; m.quaternion.premultiply(q); if (s < .12 && !bas && t > .2) { bas = true; this.neige([p.x, p.y - rayon * .6, p.z], [d.x / l, .8, d.z / l], 26, 1.8, 2.4); this.trembler(.25); this.son('rocher', { ou: p, vol: 1 }); } if (s > .3) bas = false; if (k >= 1) this.boucles.splice(this.boucles.indexOf(fn), 1); }; this.boucles.push(fn); return this; },
  /** Tourne sur place de l'angle `de` à l'angle `vers`. */
  pivoter(A, vers, T = .5, { de = A.lieu.a, aise = 'doux' } = {}) { let t = 0; const L = A.couches.map(c => c.lieu), fn = d => { t += d; const a = mele(de, vers, AISANCES[aise](Math.min(1, t / T))); A.lieu.a = a; for (const c of A.couches) c.lieu.a = a; if (t >= T) this.boucles.splice(this.boucles.indexOf(fn), 1); }; A.lieu = { ...A.lieu }; for (const c of A.couches) c.lieu = c === A.couches[A.couches.length - 1] ? A.lieu : { ...c.lieu }; this.boucles.push(fn); return this; },
  /** Pousse un acteur sans changer son geste. */
  glisser(A, v, T) { let t = 0; const V = enV(v), fn = d => { t += d; const s = new Set([A.lieu, ...A.couches.map(c => c.lieu)]); for (const l of s) { l.x += V.x * d; l.z += V.z * d; } if (t >= T) this.boucles.splice(this.boucles.indexOf(fn), 1); }; this.boucles.push(fn); return this; },
  /** Tient un objet dans la main (sans arme). */
  donner(A, o, cote = 'G', { poing = .8, ...r } = {}) { A.poing[cote] = poing; return A.tenir(o, cote, r); },
  /** Objet lancé en cloche, de `de` à `vers`, en T secondes ; `fin` à l'arrivée. */
  cloche_(m, de, vers, T, { haut = 2, tours = 3, fin = null } = {}) { const a = enV(de); let t = 0; if (m.parent !== this.scene) this.scene.attach(m); const fn = d => { t += d; const k = Math.min(1, t / T), b = enV(vers); m.position.lerpVectors(a, b, k); m.position.y += Math.sin(k * Math.PI) * haut; m.rotation.set(k * tours * 6.28, k * 3, 0); if (k >= 1) { this.boucles.splice(this.boucles.indexOf(fn), 1); fin?.(m); } }; this.boucles.push(fn); return this; },
  /** Rafale : `n` coups espacés de `pas`, tirés par une fonction qui rend [point, direction]. */
  rafale(t, n, pas, fn, o = {}) { for (let i = 0; i < n; i++) this.a(t + i * pas, () => { const [p, d] = fn(i); this.feu(p, d, { force: .8, trait: 60, son: 'mitrailleuse', vol: .7, ...o }); }); return this; },
  /** Coup de fusil d'un soldat. */
  tir(A, o = {}) { A.arme.tirer(); return this.feu(A.arme.canon, A.arme.axe, { trait: 50, ...o }); },
  /** Un brasier au loin : sa lueur couvre tout le décor, puis retombe. */
  embraser(p, T = 4, { force = 1, centre = [0, 0, 0], c = [3.6, 1.35, .32], teinte = 0xff8f3c, large = 3 } = {}) {
    p = enV(p); const K = this.contre, g = { p: K.position.clone(), c: K.color.clone(), i: K.intensity }, D = p.clone().sub(enV(centre)).normalize().multiplyScalar(50); let t = 0; D.y = Math.max(D.y, 9); K.position.copy(D); K.color.set(teinte);
    const fn = d => { t += d; const k = Math.pow(borne(1 - t / T), 1.5) * (1 - Math.exp(-t * 40)); if (t >= T) { K.position.copy(g.p); K.color.copy(g.c); K.intensity = g.i; this.boucles.splice(this.boucles.indexOf(fn), 1); return; } K.intensity = 5.5 * force * k * (1 + .22 * onde(t * 13, 3)); if (d <= 0) return; const h = this.h1, n = Math.max(1, Math.round(d * 60));
      for (let i = 0; i < n; i++) { const q = p.clone().add(V3((h() - .5) * large, h() * large * .4, (h() - .5) * large)); this.nuees.un({ feu: true, p: q, v: V3((h() - .5) * 2, (3 + 5 * h()) * force, (h() - .5) * 2), t: .5 + h() * .7, d: large * .30, f: large * (.45 + .5 * h()), c: c.map((x, j) => x * (.30 + .55 * k) * (j === 1 ? .6 + .8 * h() : 1)), a: .42 * k + .08, x: .9, grain: .1 + .9 * h() }); if (h() < .5) this.nuees.un({ feu: true, p: q, v: V3((h() - .5) * 7, (5 + 9 * h()) * force, (h() - .5) * 7), t: 1.6 + 2 * h(), d: .035, c: [6, 2.4, .6], a: k, x: .7, g: -.6 }); if (h() < .4) this.nuees.un({ p: q.clone().add(V3(0, 2, 0)), v: V3((h() - .5) * 2, 3.4 + 2 * h(), (h() - .5) * 2), t: 3 + 2 * h(), d: large * .4, f: large * (1 + h()), c: [.30, .15, .10], a: .42, x: .5, grain: .1 + .9 * h(), monte: .06 }); } }; this.boucles.push(fn); return this;
  },
  /** Plante une lame dans le sol. */
  planter(o, x, z, { a = 0, enfonce = .16, incline = .10, l = .9 } = {}) { this.scene.attach(o); o.scale.setScalar(1); o.position.set(x, this.sol(x, z) + l - enfonce, z); o.rotation.set(Math.PI / 2 + incline, 0, a, 'YXZ'); this.neige([x, this.sol(x, z), z], [0, 1, 0], 8, .4); return o; },
  /** Dessine tout une fois en petit : les shaders et les images sont prêts avant la première seconde. */
  amorcer() { const c = []; this.scene.traverse(o => { if (!o.visible) { c.push(o); o.visible = true; } }); const v = this.nuees; v.un({ p: V3(), v: V3(), t: .01, d: .01, c: [0, 0, 0] }); v.un({ feu: true, p: V3(), v: V3(), t: .01, d: .01, c: [0, 0, 0] }); v.maj(.001, this.scene.fog.color, 0); this.pellicule.u.uFlou.value = .5; this.dessiner(); c.forEach(o => { o.visible = false; }); v.vider(); }
});
