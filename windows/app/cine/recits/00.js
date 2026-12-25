'use strict';
/* L'ouverture. Un échiquier, un homme seul, et celui qui tient les fils. */
Cine.scenes[0] = { duree: 29.2, vrai: 56, sons: ['commun', 'guerre', 'kale'], disques: ['fils'], async monter(f) {
  /* ── le col, la nuit ── */
  const sol = (x, z) => { const r = Math.hypot(x, z - 3); return (relief(x * .06 + 3, z * .06 + 8, 3) * 2.2 - 1.1) * doux(11, 28, r) + relief(x * .4, z * .4, 2) * .12 * doux(2, 8, r) + doux(18, 60, r) * 9 * relief(x * .03 + 9, z * .03, 2); }, lune = [-.42, .52, -.74], S0 = (x, z, h = 0) => [x, sol(x, z) + h, z];
  await LIEUX.nuitDeNeige(f, { sol, lune, libre: [0, 0], clair: .72, neige: .95, foret: { n: 130, rayon: 80, dedans: 22, cx: 0, cz: 3, proche: 40 }, rochers: 16, ouverture: Math.atan2(-.42, -.74) }); f.U.uNeige.value = .16; const h = f.h1; f.etalonner({ expo: 1.02, contraste: .40, sat: .96 });
  /* ── les hommes ── */
  const A = await f.heros({ x: 0, z: 0, a: .22, clip: 'repos' }), noms = ['sikh', 'soldat', 'soldat2', 'soldat', 'sikh', 'soldat2', 'soldat', 'soldat2', 'soldat', 'soldat2'], S = [];
  for (let i = 0; i < 10; i++) { const a = (i + .35) / 10 * 6.2832, r = 4.6 + (i % 3) * .35, s = await f.acteur(noms[i], { buee: true, x: Math.sin(a) * r, z: Math.cos(a) * r, a: a + Math.PI, arme: 'fusil', baionnette: true, pose: 'pointe', clip: 'guet' }); s.cap = a; S.push(s); s.arme.viser(A); s.regarder(() => A.point('poitrine')); } for (const [i, z] of [[0, .40], [6, .12], [4, .46]]) f.fendable(S[i], z); S[4].cap = .3;
  /* ── le cabinet, et la grande main ── */
  const C = await f.cabinet({}), M = await f.marionnette({}), P = C.p, Q = M.q, K = C.K; let coup, E = null; f.fondu(1, .001);

  /* I. Une seule pièce saute par-dessus toutes les autres. */
  f.musique('fils', { vol: .92, fondu: .3 }); f.aparte(.02, 8.92, C.scene({ lum: { r: .42, sur: () => P(0, .80, .03) }, plans: [
    { t0: 0, t1: 5.2, de: P(-.20, .865, .30), vers: P(-.13, .875, .26), cible: P(-.02, .81, .03), cibleVers: P(.0, .815, .06), f: 30, flou: .9, libre: true, main: .15, pres: .02 },
    { t0: 5.2, t1: 9.2, de: P(.13, .99, .37), vers: P(-.075, 1.30, .130), cible: P(-.06, .80, .11), cibleVers: P(-.075, .79, .1245), f: 32, fVers: 24, flou: .5, libre: true, main: .1 }], reperes: [{ t: .5, fn: () => f.fondu(0, 1.2) }, { t: 1.6, fn: () => f.parler('0.a') }],
    entrer() { coup = C.coup({ de: 'e5', vers: 'f7', v: .62, monte: .10, garder: .1 }); K.regarder(P(.0, .78, .05)); }, maj(d, t) { if (coup.a(t - .9, d)) { f.son('echec', { vol: 1.1, vary: 0 }); f.son('echec', { vol: .30, haut: 1.25, retard: .34 }); f.son('echec', { vol: .16, haut: 1.4, retard: .52 }); } } }));
  f.a(.04, () => { f.fondu(0, .001); f.son('sub', { vol: .8 }); f.ambiance_('vent', { vol: .75 }); });

  /* II. Le même cercle, en vrai. */
  f.plan(0, 4.6, { de: [.02, 15, .02], vers: [.55, 1.5, 4.4], cible: [0, 0, 0], cibleVers: () => A.point('poitrine', 0, .1, 0), f: 32, fVers: 30, flou: .3, main: .15, face: 2.6, libre: true }); f.voix(.4, '0.b');
  f.plan(4.6, 5.9, { de: () => A.tetePos().add(V3(.16, -.04, .74)), vers: () => A.tetePos().add(V3(.13, -.03, .62)), cible: () => A.tetePos().add(V3(0, .0, 0)), f: 26, flou: .8, face: 2.7, main: .2 }); f.presenter(4.66, 'ARHAM', 'Le cavalier.', { temps: 2.1 });
  f.a(0, () => { A.regarder(() => A.pos.clone().add(V3(.1, .75, 1.6))); }); f.a(5.05, () => { A.regarder(() => S[0].tetePos()); f.son('souffle', { ou: A, vol: .8 }); });

  /* III. Dix contre un. */
  f.a(5.6, () => { E = f.degainer(A, { T: .42 }); });
  const passe = (tc, i, o = {}, a = {}) => { f.assaillir(S[i], A, tc, S[i].cap, { avance: 1.4, cri: i % 2 === 0, ...a }); f.passe(tc, () => E, A, S[i], { cap: S[i].cap, ...o }); }, cam = (cap, r, y, dy = 0) => () => A.pos.clone().add(V3(Math.sin(cap) * r, y, Math.cos(cap) * r)).add(V3(0, dy, 0)), entre = (i, m = .85) => () => { const a = A.point('poitrine'), d = S[i].point('poitrine').sub(a); return a.addScaledVector(d, Math.min(.5, m / d.length())); };
  f.plan(5.9, 6.75, { de: () => S[0].pos.clone().add(V3(.55, .42, .75)), cible: () => A.point('poitrine'), f: 40, flou: .4, main: 1 });
  passe(7.45, 0, { mode: 'tranche', coup: 'diagonale', force: 1.1, lent: .22, duree: .42 }); f.plan(6.75, 8.15, { haut_: 2.2, de: cam(1.62, 2.9, .85), vers: cam(1.40, 2.5, .70), cible: entre(0), f: 38, flou: .4, main: 1, face: 1.9 });
  passe(8.95, 3, { mode: 'pied', force: 1.2, v: 8, lent: .30, duree: .30 }); f.plan(8.15, 9.35, { haut_: 1.84, pan_: -.063, de: cam(3.45, 2.8, .45), vers: cam(3.30, 2.6, .35), cible: entre(3, .60), f: 40, flou: .4, main: 1, face: 1.9 });
  passe(10.23, 6, { mode: 'tranche', coup: 'revers', force: 1.1, lent: .28, duree: .32 }); f.plan(9.35, 10.62, { haut_: 2.18, de: cam(5.6, 2.9, .75), vers: cam(5.4, 2.6, .62), cible: entre(6), f: 38, flou: .4, main: 1, face: 1.9 });
  passe(11.04, 8, { mode: 'paume', force: 1.15, v: 8, lent: .30, duree: .25 }); f.plan(10.62, 11.46, { haut_: 1.76, de: cam(6.9, 2.3, .8), vers: cam(6.75, 2.1, .75), cible: entre(8, .5), f: 40, flou: .4, main: 1, face: 2.1 });
  /* la course, et la terre qui saute derrière lui */
  f.a(11.46, () => { f.lame.actif = false; E.garde('course' in (E.gardes || {}) ? 'course' : 'garde', .2); A.vise = null; A.regarder(() => A.pos.clone().add(V3(0, 1.5, 6))); f.venir(A, 'course', { x: .3, z: 12.4, a: 0, T: 3.4, vitesse: 1.12 }); for (const i of [1, 9, 2, 7]) { const s = S[i]; f.relever(s); f.poster(s, 'guet', { x: Math.sin(s.cap) * 5 - .2, z: Math.cos(s.cap) * 2 - 5.5, a: 0, fondu: 0 }); s.arme.passer('visee', .05).viser(() => A.point('poitrine')); } });
  f.plan(11.46, 15.0, { de: () => A.pos.clone().add(V3(.75, .55, 3.5)), vers: () => A.pos.clone().add(V3(-.45, .72, 2.7)), cible: () => A.point('poitrine', 0, .05, 0), f: 42, flou: .5, main: 1.6, face: 2.2, net: () => A.tetePos() });
  for (const [t, i] of [[11.95, 1], [12.45, 9], [12.9, 7], [13.5, 2]]) f.a(t, () => { f.tir(S[i], { vol: .8 }); const p = A.pos.clone().add(V3((h() - .5) * 1.6, 0, .4)); f.neige([p.x, sol(p.x, p.z), p.z], [0, 1, 0], 22, 1.2); });
  for (const [t, x, dz, F] of [[12.37, -2.6, -2.6, .9], [13.27, 2.6, -3.0, .9], [14.18, -.6, -2.8, 1.25]]) { f.a(t - .5, () => f.son('obus-siffle', { vol: .5, haut: 1.3 })); f.a(t, () => { const p = A.pos.clone().add(V3(x, 0, dz)); f.explosion([p.x, sol(p.x, p.z), p.z], { force: F }); A.sursaut.set(.5, 0, x * -.15); if (F > 1.2) f.ralenti(.22, .7, .4); }); }
  f.a(13.72, () => { const p = [0, sol(0, -6), -6]; f.explosion(p, { force: 1.3, vol: 1 }); for (const i of [1, 9, 7, 2, 5]) f.faucher(S[i], { v: [(h() - .5) * 5, 3.5 + 2 * h(), 1 + 3 * h()], tour: [2 * h(), 4 * (h() - .5), 2 * h()] }); });
  /* le dernier */
  const devant = (d, y) => () => A.pos.clone().setY(sol(0, 12.6) + 1.36 + y).add(V3(Math.sin(.3) * d, 0, Math.cos(.3) * d));
  f.a(15.0, () => { f.poster(A, 'garde', { x: 0, z: 12.6, a: .3, fondu: 0 }); E.garde('garde', .1); });
  passe(16.15, 4, { mode: 'tranche', coup: 'tete', force: 1.35, lent: .09, duree: 1.15 }, { avance: 1.05 }); f.plan(15.0, 17.7, { haut_: 2.07, pan_: .037, de: cam(1.95, 2.7, .55), vers: cam(1.35, 2.15, .62), cible: devant(.95, .04), cibleVers: devant(.62, -.04), f: 44, fVers: 42, flou: .4, main: .7, face: 1.8 });

  /* IV. Le silence. */
  f.a(17.7, () => { f.lame.actif = false; f.poster(A, 'repos', { x: 0, z: 12.6, a: .1, fondu: 0 }); E.garde('basse', .01); A.vise = null; A.regarder(() => A.pos.clone().add(V3(.4, .9, 2.2))); f.neiger(1.1, [.35, -.7, .15]); f.nuees.vider(); });
  f.plan(17.7, 20.2, { de: () => A.pos.clone().add(V3(-1.5, 2.1, 7.4)), vers: () => A.pos.clone().add(V3(-.9, 1.7, 5.4)), cible: () => A.point('poitrine'), f: 32, flou: .2, main: .2, face: 2.0 }); f.voix(18.3, '0.c');
  const vers = (x, z) => () => [A.pos.x + x, 34, A.pos.z + z], T = []; for (const [os, x, y, z] of [['mainD', 0, .02, 0], ['mainG', 0, .02, 0], ['avantbrasD', 0, .03, 0], ['avantbrasG', 0, .03, 0], ['claviculeD', -.14, .06, 0], ['claviculeG', .14, .06, 0], ['tete', 0, .19, 0], ['tibiaD', 0, .04, .05], ['tibiaG', 0, .04, .05]]) T.push({ a: () => A.point(os, x, y, z), b: vers((h() - .5) * 2.4, -.8 + (h() - .5) * 1.6), mou: 0, r: .0028, montre: 0 }); const F = new Ficelles(f, T, { c: 0xd01410, lueur: .9, n: 26 }); F.maille.visible = false;
  f.plan(20.2, 23.4, { de: () => A.tetePos().add(V3(.34, -.10, .86)), vers: () => A.point('mainD').add(V3(-.16, .20, .92)), cible: () => A.tetePos().add(V3(0, -.05, 0)), cibleVers: () => A.point('mainD', 0, .08, 0), f: 27, fVers: 30, flou: .8, face: 1.5, main: .15 }); f.voix(20.5, '0.d');
  f.a(22.4, () => { F.maille.visible = true; f.fil(1.1, k => { for (const [i, l] of F.L.entries()) l.montre = borne(k * 1.5 - i * .06); F.lueur = .9 + 1.6 * Math.sin(k * Math.PI); }); });
  f.plan(23.4, 25.3, { de: () => A.point('mainD').add(V3(-.16, .20, .95)), vers: () => A.point('mainD').add(V3(-.10, .05, 1.05)), cible: () => A.point('mainD', 0, .08, 0), cibleVers: () => [A.pos.x - .1, 13, A.pos.z - .9], f: 30, fVers: 44, flou: .2, main: .2, libre: true, aise: 'part' });
  f.plan(25.3, 27.8, { de: () => [A.pos.x + .30, 9, A.pos.z + .8], vers: () => [A.pos.x + .10, 27, A.pos.z + .42], cible: () => [A.pos.x, 34, A.pos.z - .5], f: 52, fVers: 40, flou: 0, main: .2, libre: true, aise: 'part' }); f.a(26.5, () => f.fondu(1, 1.1)); f.a(22.4, () => { f.son('fil', { vol: .9, ou: () => A.point('mainD'), vary: 0 }); f.son('fil', { vol: .5, haut: .75, retard: .34, vary: 0 }); f.son('fil', { vol: .55, haut: 1.19, retard: .68, vary: 0 }); f.son('tension', { vol: .7, retard: .9 }); }); f.a(25.0, () => f.son('montee', { vol: .55 }));
  f.a(25.2, () => { for (let i = 0; i < 26; i++) f.nuees.un({ p: V3(A.pos.x + (h() - .5) * 5, 13 + i * .75, A.pos.z + (h() - .5) * 5), v: V3((h() - .5) * .4, -1.5, 0), t: 4, d: 2.6, f: 3.4, c: [.020, .026, .045], a: .5, grain: .2 + .8 * h() }); for (let i = 0; i < 50; i++) f.nuees.un({ feu: true, p: V3(A.pos.x + (h() - .5) * 4, 15 + h() * 18, A.pos.z + (h() - .5) * 4), v: V3((h() - .5) * .6, .8 + h(), (h() - .5) * .6), t: 5, d: .022, f: .008, c: [5, 1.4, .3], a: 1, long: .06 }); });

  /* V. Danse, Arham. */
  const elan = x => x <= 0 ? 0 : 1 - Math.exp(-4.6 * x) * Math.cos(7.5 * x), H = { d: [.52, -.52, .68], n: [.16, -.86, -.48] }, DB = V3(-.38, .98, .20), GB = V3(.40, 1.04, .22); M.main([[0, { p: Q(-.01, 1.345, .455), ...H, poing: .10 }], [3.45, {}], [3.75, { p: Q(-.004, 1.362, .452), poing: .24, aise: 'part' }], [4.9, { p: Q(-.01, 1.346, .455), poing: .11 }], [7.1, {}], [7.5, { p: Q(-.030, 1.374, .462), d: [.55, -.46, .70], poing: .30, aise: 'part' }], [9.0, { p: Q(-.026, 1.352, .460), poing: .20 }], [11.2, { p: Q(-.026, 1.356, .460) }]]);
  f.aparte(27.7, 10.88, M.scene({ coupe: true, lum: { expo: 1.1 }, plans: [
    { t0: 0, t1: 3.62, de: Q(.05, 1.16, .74), vers: Q(.04, 1.155, .84), cible: Q(0, 1.198, .44), f: 29, flou: .4, haut_: 1.2, libre: true, main: .1 },
    { t0: 3.62, t1: 11.2, de: Q(.04, 1.15, .86), vers: Q(.03, 1.12, 1.17), cible: Q(0, 1.21, .42), cibleVers: Q(0, 1.378, .3), f: 28, fVers: 44, flou: .2, haut_: 1.16, libre: true, main: .1 }],
    entrer() { f.fondu(0, .5); f.musique('fils', { vol: .92, debut: 43.41, fondu: .03, quitte: .06 }); M.pose.D.copy(DB); M.pose.G.copy(GB); M.A.regarder(() => M.A.pos.clone().add(V3(.1, .9, 2))); M.K.regarder(() => M.A.point('poitrine')); M.K.yeux = .45; M.K.sourire = 0; },
    maj(d, t) {
      const a = doux(3.42, 3.62, t) * (1 - doux(3.75, 4.7, t)), b = elan((t - 7.12) / .55); M.pose.G.copy(GB).lerp(V3(.52, 1.62, .16), Math.max(a * .62, b)); M.pose.D.copy(DB).lerp(V3(-.40, 1.92, .10), b); M.leve = borne(b); M.A.sursaut.y = -.05 * a;
      if (b > 0 && !M.A.ik.D.q) { const n = M.A.os[NO.mainD].getWorldQuaternion(new THREE.Quaternion()), c = new THREE.Quaternion(), r = new THREE.Quaternion(); M.A.ik.D.q = () => r.copy(n).slerp(M.A.orienterMain('D', V3(-.55, .80, .25), V3(.2, 0, 1), c), M.leve); }      // la lame part vers le haut, le visage reste libre
      for (const [k, l] of M.fils.L.entries()) if (k < 9) l.vibre = .035 * ((k < 2 ? Math.exp(-Math.max(0, t - 3.5) * 2.2) * (t > 3.45 && t < 7) : 0) + Math.exp(-Math.max(0, t - 7.15) * 2.6) * (t > 7.12)); },
    reperes: [{ t: 3.46, fn: () => { f.son('fil', { vol: .95, haut: .8, vary: 0 }); } }, { t: 5.3, fn: () => f.parler('0.e') }, { t: 7.12, fn: () => { f.son('fil', { vol: 1.1, haut: .5, vary: 0 }); f.son('fil', { vol: .9, haut: .75, vary: 0, retard: .03 }); f.son('tension', { vol: .55, haut: .9 }); f.son('etoffe', { vol: .8 }); M.A.regarder(() => M.K.tetePos(), 1); } }, { t: 7.9, fn: () => f.son('montee', { vol: .75, vary: 0 }) }, { t: 8.7, fn: () => { M.K.regarder(() => f.camera.position, 1); M.K.yeux = .06; M.K.sourire = .42; } }] }));
  /* le noir, d'un coup ; et, dans le noir, une pièce que l'on pose */
  f.a(28.2, () => f.son('echec', { vol: 1.2, haut: .86, vary: 0, echo: .5 }));
} };
