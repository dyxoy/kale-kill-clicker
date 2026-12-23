'use strict';
/* Les lieux : chaque fonction pose un décor entier et règle le ciel, la lumière et la couleur de l'image. */
const LIEUX = {
  /** La montagne sous la neige, la nuit. `sol` : relief propre à la scène. */
  async nuitDeNeige(f, { sol, libre = null, lune = [-.42, .46, -.78], neige = .55, vent = [1.3, -1.1, .5], brume = .0085, foret: F = {}, rochers = 26, graine = 3, montagne = {}, ouverture = null, nuages = .35, etoiles = 1, clair = 1 } = {}) {
    f.sol = sol; await Cine.script('modeles/montagne.js'); f.brume(0x16233a, brume); f.ciel({ haut: '#0a1430', milieu: '#16284e', bas: '#33507e', lune, nuages, etoiles, nuageC: '#51658a' });
    f.eclairer({ cle: lune, cleC: 0xb4ccff, cleI: 3.0 * clair, contre: [.7, .35, .75], contreC: 0x5f86c8, contreI: .7 * clair, face: 1.3 * clair, faceC: 0xaec4ee, haut: 0x4d6da8, bas: 0x24304a, amb: 1.05 * clair, ciel: 0x24365c, sol: 0x18233a });
    f.poudre = [.36, .46, .68]; f.etalonner({ expo: 1.15, contraste: .32, sat: .92, ombre: [-.004, .002, .014], clair: [.012, .008, -.006], lueur: .5, grain: .012, vignette: .6 });
    const T = f.terrainM = terrain3d(sol, matiereSol(f.U, {}), { rayon: 95, n: 150 }); f.scene.add(T); const M = montagnes({ graine: graine, haut: 165, base: -46, roche: '#1c2638', blanc: '#7f97c4', ouverture, ...montagne }); f.scene.add(M);
    if (F) { const ou0 = F.ou || (() => true), az = Math.atan2(lune[0], lune[2]); await foret(f.scene, f.U, sol, { graine, ...F, ou: libre ? (x, z) => { const d = Math.atan2(x - libre[0], z - libre[1]) - az; return ou0(x, z) && Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) > .13; } : ou0 }); } if (rochers) for (const [i, n] of ['rocher1', 'rocher2', 'rocher3'].entries()) await semer(f.scene, f.U, sol, n, { n: rochers, rayon: 60, dedans: F?.dedans ?? 10, ou: F?.ou, graine: graine + i * 7, taille: [.4, 2.4], enfonce: .3 });
    if (neige) f.neiger(neige, vent); f.empreintes(); return f;
  }
};
