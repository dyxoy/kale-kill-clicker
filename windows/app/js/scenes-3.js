'use strict';
/* Illustrations des livres V et VI, l'ouverture et le retour. */

SCENES.zojila = () => ciel([[0, '#33305c'], [0.4, '#a8607c'], [0.7, '#f6a878'], [1, '#ffe0a8']]) + astres(24, 110, 280) + lueur(430, 230, 260, '#fff0c0', 0.9) + cercle(430, 224, 30, 'fill="#fff6d8"')
  + pic(150, 400, 560, 330, 167, { clair: '#7d6c96', sombre: '#4c4470', neige: '#ffe9dc', neigeOmbre: '#c9a8bf', part: 0.4 }) + pic(720, 400, 620, 370, 177, { clair: '#8a729a', sombre: '#51466f', neige: '#ffe9dc', neigeOmbre: '#c9a8bf', part: 0.4 })
  /* les nuages passent la porte */
  + [[430, 286, 1.8, 0.95], [330, 312, 1.6, 0.9], [540, 316, 1.9, 0.9], [430, 336, 2.3, 1], [250, 352, 1.8, 0.95], [650, 356, 2, 0.95], [120, 372, 1.9, 0.9], [780, 376, 1.8, 0.9]].map(([x, y, k, a], i) => nuage(x, y, k, ['#ffe6d4', '#fbd2c0', '#f4bfb4'][i % 3], a)).join('')
  + poly([...crete(-20, 820, 376, 16, 171, 6), [820, 460], [-20, 460]], 'fill="#3f3558"') + poly([...crete(-20, 820, 380, 14, 173, 6), [820, 460], [-20, 460]], 'fill="#4d4068"')
  /* l'abri de pierres et les douze toux polies */
  + trace('M20 420V292Q22 262 60 256H236Q270 260 272 292V420Z', 'fill="#5d5478"') + repete(6, j => repete(8, i => rect(24 + i * 31 + (j % 2) * 12, 270 + j * 25, 27, 20, `rx="6" fill="${(i + j * 2) % 3 ? '#6d6488' : '#7d7498'}"`))) + trace('M10 262L146 232L282 262L272 274H20Z', 'fill="#3a3152"') + rect(178, 324, 56, 96, 'fill="#1c162e"') + lueur(206, 372, 60, '#ff9a4a', 0.7)
  + repete(6, i => `<g opacity=".92">${perso({ x: 556 + i * 40, y: 396 + (i % 2) * 7, k: 1.08, c: '#2f2748', bas: '#261f3c', peau: '#4a3450', coiffe: i % 2 ? 'pakol' : 'turban', cc: '#40365c', bd: i % 3 === 1 ? [6, -88] : null, fusil: '-18 -20L-24 -112' })}</g>`)
  /* autour du feu */
  + lueur(412, 410, 170, '#ffb04a', 0.95) + `<g ${pose(410, 430, 0.98)}>${FEU}</g>`
  + soldat({ x: 268, y: 434, k: 1.36, assis: true, c: '#8a8a74', bas: '#6d6d58', coiffe: 'cheveux', chale: '#a8443a', bd: [26, -50], bg: [-6, -46] }) + tasse(306, 368, 0.9) + soldat({ x: 330, y: 440, k: 1.34, assis: true, c: '#9a977c', bas: '#78765e', coiffe: 'cheveux', chale: '#4d7583', bd: [24, -52] }) + tasse(364, 372, 0.9)
  + arhamP({ x: 502, y: 440, k: 1.72, assis: true, bg: [-38, -50], bd: [26, -40] }) + rect(431, 336, 10, 10, 'rx="1.500" fill="#fff" transform="rotate(18 436 341)"') + `<g>${rect(560, 408, 36, 26, 'rx="4" fill="#E4431F"')}${rect(560, 414, 36, 6, 'fill="#F5B21B"')}${repete(5, i => rect(563 + i * 6, 400 + (i % 2) * 3, 7, 7, 'fill="#fff"'))}</g>`;

SCENES.pandu = () => {
  const crP = u => 262 - Math.sin(u * Math.PI) * 58 + Math.sin(u * 9) * 5, postes = [0.1, 0.3, 0.5, 0.71, 0.91];
  const teinte = ['#E4431F', '#17A8A6', '#F5B21B', '#E0206E', '#86a9ee'];
  return ciel([[0, '#04141a'], [0.6, '#0e3038'], [1, '#1d4a4c']]) + nuage(140, 60, 2, '#0a242c') + nuage(470, 44, 2.6, '#0b2830') + nuage(730, 74, 1.9, '#0a242c')
    + poly([...Array.from({ length: 41 }, (_, i) => [i * 20, crP(i / 40)]), [820, 460], [-20, 460], [-20, crP(0)]], 'fill="#14342f"')
    /* les cinq lanternes */
    + postes.map((u, i) => { const x = u * 800, y = crP(u); return lueur(x, y - 20, 104, teinte[i], 0.4) + ell(x, y + 4, 44, 12, 'fill="#0a1c1a"') + repete(5, j => ell(x - 36 + j * 18, y + 7, 12, 7, `fill="${j % 2 ? '#8a7a52' : '#6d6042'}"`)) + lanterne(x + 34, y - 7, 0.95, '#ffe08a', 70); }).join('')
    /* un homme, cinq voix */
    + postes.map((u, i) => i === 3 ? '' : `<g opacity="${[0.26, 0.36, 0.5, 0, 0.3][i]}">${arhamP({ x: u * 800 - 8, y: crP(u) + 4, k: 0.98, chale: teinte[i], angle: [10, 12, 10, 0, -8][i], bd: [[36, -92], [40, -66], [30, -104], 0, [38, -72]][i], bg: [[-30, -60], [-28, -50], [-32, -96], 0, [-30, -44]][i] })}</g>`).join('')
    + trait(`M${0.12 * 800} ${crP(0.12) - 44}Q${0.4 * 800} ${crP(0.4) - 66} ${0.66 * 800} ${crP(0.66) - 40}`, '#fff3d0', 3, 'opacity=".35" stroke-dasharray="22 12"')
    + arhamP({ x: 0.71 * 800 - 6, y: crP(0.71) + 4, k: 1.16, angle: 13, bd: [40, -74], bg: [-32, -50], fusil: '10 -62L62 -82' }) + lueur(640, 122, 34, '#fff0b8', 1)
    + [[0.1, -1], [0.3, 1], [0.5, 1], [0.71, 1], [0.91, 1]].map(([u, d], i) => repete(3, j => trait(`M${r1(u * 800 + d * 40)} ${r1(crP(u) - 96 - j * 13)}q${d * (16 + j * 5)} ${-5 + j * 5} ${d * (30 + j * 9)} ${-2 + j * 8}`, teinte[i], 3.4))).join('')
    /* la forêt et trois cents hommes */
    + repete(11, i => sapin(18 + i * 78 + bruit(i + 5) * 24, 372 + bruit(i + 25) * 16, 112 + bruit(i + 45) * 34, '#0f3a34', '#082622')) + poly([...crete(-20, 820, 372, 20, 181, 6), [820, 460], [-20, 460]], 'fill="#0a221f"')
    + repete(26, i => `<g ${pose(10 + i * 31.5, 410 + bruit(i + 85) * 26, 0.56 + bruit(i + 95) * 0.1)}>${trace('M-19 40C-20 14 -13 6 0 6C13 6 20 14 19 40Z', 'fill="#3f4a34"')}${trace('M-14 -2C-10 -5 -9 -14 0 -14C9 -14 10 -5 14 -2C8 1 -8 1 -14 -2Z', 'fill="#55613f"')}${ell(0, 0, 8, 6, 'fill="#2a1c14"')}${trait('M14 34L22 -26', '#1a120c', 4)}</g>`)
    + repete(64, i => { const x = bruit(i + 15) * 860, y = bruit(i + 65) * 450; return trait(`M${r1(x)} ${r1(y)}l-7 24`, '#a9d0d4', 1.3, 'opacity=".34"'); });
};

SCENES.berne = () => ciel([[0, '#2c2348'], [0.42, '#7a4368'], [0.72, '#d9764f'], [0.9, '#f8bc6c'], [1, '#fde0a0']]) + astres(22, 130, 190) + lueur(560, 300, 260, '#ffdf9a', 0.8) + cercle(560, 300, 40, 'fill="#ffedbe"')
  + pic(560, 380, 700, 160, 187, { clair: '#8a4f68', sombre: '#5d3658' }) + pic(150, 380, 500, 210, 197, { clair: '#7a4666', sombre: '#4c2f54' })
  /* la crête d'en face : le clairon */
  + poly([[430, 460], [500, 342], [600, 316], [720, 306], [820, 300], [820, 460]], 'fill="#3c2546"') + [640, 676, 748, 782].map((x, i) => `<g opacity=".95">${soldat({ x, y: 314 - i * 3, k: 0.62, c: '#2a1a34', bas: '#231530', peau: '#3a2338', cc: '#2a1a34', ombre: 0 })}</g>`).join('') + soldat({ x: 710, y: 309, k: 0.74, c: '#2a1a34', bas: '#231530', peau: '#3a2338', cc: '#2a1a34', bg: [-18, -86], ombre: 0 }) + trace('M700 246L664 238L650 226L648 254L664 246L700 250Z', 'fill="#c99427"')
  + [0, 1, 2].map(i => trait(`M${632 - i * 20} ${222 - i * 5}Q${622 - i * 22} 240 ${632 - i * 20} ${258 + i * 5}`, '#ffe3a0', 3.4, `opacity="${0.9 - i * 0.24}"`)).join('')
  /* notre crête : le drapeau à mi-hauteur */
  + poly([[-20, 460], [-20, 366], [120, 352], [300, 366], [420, 392], [500, 430], [540, 460]], 'fill="#1f1530"') + hampe(214, 34, 360, 1.15) + drapeauVent(218, 158, 168, { phase: 0.6, amp: 0.035, tombe: 0.16 }) + trait('M210 44V340', '#d8c493', 1.4)
  + arhamP({ x: 150, y: 420, k: 1.6, bg: [-12, -38], bd: [12, -38] }) + perso({ x: 316, y: 428, k: 1.36, c: '#7d8a5a', bas: '#626d45', coiffe: 'pakol', cc: '#8a7a5a', bd: [18, -46], plus: `<g fill="none" stroke="#1c1c1c" stroke-width="1.3">${cercle(22, -46, 3.6, '')}${cercle(30, -46, 3.6, '')}</g>` }) + perso({ x: 374, y: 432, k: 1.28, c: '#b9a06a', coiffe: 'turban', cc: '#d8c493', barbe: '#2a1a10' }) + perso({ x: 432, y: 440, k: 1.24, c: '#8fb3a0', coiffe: 'cheveux' }) + perso({ x: 74, y: 432, k: 1.36, c: '#a8443a', coiffe: 'topi', barbe: '#2a1a10' }) + yusuf({ x: 232, y: 434, k: 1.04, bd: [10, -44], bg: [-10, -44] })
  /* la radio de campagne */
  + rect(18, 398, 56, 38, 'rx="4" fill="#4d5a3a"') + cercle(36, 416, 9, 'fill="#2a3320"') + rect(52, 406, 15, 8, 'fill="#ffce6b"') + trait('M64 398L80 330', '#8fa19f', 2.4);

SCENES.chars = () => ciel([[0, '#6a7f8c'], [0.55, '#a9bcc4'], [1, '#e0eaec']]) + pic(170, 330, 520, 250, 207, { clair: '#8fa6b2', sombre: '#6d8796', neige: '#e3edf0', neigeOmbre: '#b9ccd4' }) + pic(650, 330, 560, 280, 217, { clair: '#8fa6b2', sombre: '#6d8796', neige: '#e3edf0', neigeOmbre: '#b9ccd4' })
  + repete(6, i => nuage(40 + i * 150, 250 + (i % 2) * 26, 2, '#dfe8eb', 0.9))
  /* les blessés qui passent */
  + poly([[-20, 460], [-20, 306], [150, 300], [250, 326], [276, 460]], 'fill="#dbe7ec"') + repete(4, i => { const x = 20 + i * 52, y = 312 - i * 2; return trait(`M${x - 26} ${y - 18}H${x + 26}`, '#5a3820', 4) + ell(x, y - 24, 18, 6, 'fill="#c9b288"') + perso({ x: x - 26, y, k: 0.4, c: '#8a7a5a', coiffe: 'pakol', cc: '#6b5a40' }) + perso({ x: x + 26, y, k: 0.4, c: '#7d6a50', coiffe: 'turban', cc: '#d8c493' }); })
  /* le ravin et le pont */
  + poly([[260, 460], [252, 330], [330, 372], [640, 372], [820, 330], [820, 460]], 'fill="#8fabb8"') + poly([[330, 460], [360, 396], [600, 396], [660, 460]], 'fill="#4a6878"') + poly([[640, 460], [650, 344], [820, 326], [820, 460]], 'fill="#dbe7ec"') + rect(214, 344, 470, 17, 'fill="#5a3a24"') + rect(214, 344, 470, 5, 'fill="#8a5c36"') + [290, 370, 450, 530, 610].map(x => rect(x, 361, 11, 99, 'fill="#4a2f1d"')).join('') + trait('M290 460L370 361M450 361L370 460M450 460L530 361M610 361L530 460', '#4a2f1d', 6)
  /* le char sort du brouillard */
  + `<g>${trace('M452 262L520 250H702L748 276V304H440Z', 'fill="#5f6a48"')}${trace('M520 250H702L748 276V304H600C640 290 640 262 520 250Z', 'fill="#48523a"')}${trace('M536 250L548 208H644L664 250Z', 'fill="#6d7a54"')}${trace('M600 208H644L664 250H612C622 236 618 220 600 208Z', 'fill="#525e40"')}${rect(420, 220, 126, 13, 'fill="#3a4430"')}${rect(412, 216, 18, 21, 'rx="3" fill="#2c3424"')}${rect(576, 198, 40, 11, 'fill="#48523a"')}${rect(430, 284, 322, 60, 'rx="30" fill="#23291d"')}${repete(6, i => cercle(466 + i * 50, 316, 21, 'fill="#4d5740"') + cercle(466 + i * 50, 316, 9, 'fill="#23291d"'))}${repete(15, i => rect(442 + i * 20.5, 281, 13, 6, 'fill="#3a4430"') + rect(442 + i * 20.5, 341, 13, 6, 'fill="#3a4430"'))}</g>` + nuage(700, 240, 1.7, '#dfe8eb', 0.75) + nuage(792, 300, 1.9, '#dfe8eb', 0.9)
  /* l'enclume dans la chenille */
  + lueur(424, 322, 90, '#ffd873', 0.95) + repete(16, i => { const a = -0.6 - bruit(i + 19) * 2.2, d = 34 + bruit(i + 70) * 54; return trait(`M${r1(424 + Math.cos(a) * d * 0.5)} ${r1(318 + Math.sin(a) * d * 0.5)}L${r1(424 + Math.cos(a) * d)} ${r1(318 + Math.sin(a) * d)}`, i % 2 ? '#fff3c0' : '#ffb02e', 2.4); })
  + arhamP({ x: 344, y: 350, k: 1.56, angle: 14, bg: [22, -34], bd: [40, -48] }) + `<g ${pose(420, 344, 0.42)}>${trace('M-46 0L-24 -38L-32 -48L-86 -66V-84H92V-70C62 -68 44 -58 40 -44L62 0Z', 'fill="#2a3234"')}${trace('M-86 -84H92V-76H-86Z', 'fill="#c9d6d3"')}${trace('M40 -44L62 0H32L22 -48C32 -62 52 -70 92 -70C62 -68 44 -58 40 -44Z', 'fill="#55656a"')}</g>` + flocons(110, 300, 2.8);

SCENES.lettre = () => ciel([[0, '#030b18'], [0.5, '#0c2438'], [1, '#1c4458']]) + astres(110, 260, 320) + colEtoile(400, 128, 380, NEIGE_NUIT) + poly([...crete(-20, 820, 372, 16, 221, 6), [820, 460], [-20, 460]], 'fill="#b9d3df"') + poly([...crete(-20, 820, 398, 12, 223, 6), [820, 460], [-20, 460]], 'fill="#d3e5ec"')
  /* le genévrier mort, droit comme un mât */
  + trait('M420 392C424 330 416 280 420 236', '#2a1a10', 11) + trait('M423 392C427 330 419 280 423 236', '#6b4a30', 3) + trait('M420 300L450 274L456 256M420 320L392 296M421 272L402 252M421 262L436 246', '#2a1a10', 5)
  /* l'abri */
  + trace('M10 412V286Q14 262 44 258H214Q240 262 242 288V412Z', 'fill="#2c4452"') + repete(6, j => repete(8, i => rect(14 + i * 29 + (j % 2) * 11, 270 + j * 23, 25, 18, `rx="6" fill="${(i + j * 2) % 3 ? '#3a5564' : '#4a6878'}"`))) + trace('M-6 262L126 236L258 262L246 276H6Z', 'fill="#dcebf1"') + rect(56, 316, 62, 96, 'fill="#0a161e"') + repete(3, i => ell(70 + i * 16, 402 - i * 2, 16, 9, `fill="${['#5a3a24', '#7c3a2c', '#3f5a4a'][i]}"`) + cercle(64 + i * 16, 394 - i * 2, 6, 'fill="#5a3826"'))
  /* Arham écrit */
  + lueur(560, 360, 210, '#ffbf62', 0.95) + arhamP({ x: 606, y: 432, k: 1.86, assis: true, bg: [-34, -40], bd: [-6, -38], chale: null }) + rect(486, 380, 106, 48, 'fill="#8a5c36"') + rect(486, 380, 106, 7, 'fill="#c98f58"') + trait('M486 404H592', '#5a3820', 3) + poly([[520, 379], [566, 373], [574, 380], [526, 387]], 'fill="#fff8e4"') + trait('M532 380L560 377M534 383L552 381', '#5a4a30', 1.4) + trait('M548 380L562 354', '#3a2010', 3) + lanterne(504, 369, 0.95, '#ffe08a', 80)
  /* le brin de jasmin */
  + trait('M578 377q8 -6 14 -14', '#4f8a4a', 2) + repete(5, i => ell(593 + Math.cos(i * 1.257) * 5, 361 + Math.sin(i * 1.257) * 5, 3.6, 3.6, 'fill="#fffdf2"')) + cercle(593, 361, 2, 'fill="#F5B21B"')
  /* le renard et la théière */
  + theierePiece(352, 424, 1.05) + `<g ${pose(294, 426, 0.92, 0)}>${trace('M-30 0C-40 -22 -26 -44 -4 -46C4 -58 12 -62 14 -74L22 -64L32 -74L34 -58C42 -52 46 -44 54 -42C48 -36 38 -36 30 -36C28 -22 24 -12 22 0Z', 'fill="#D9541E"')}${trace('M30 -36C38 -36 48 -36 54 -42C46 -44 40 -46 34 -44C28 -40 24 -30 14 -28C20 -18 20 -8 18 0H22C24 -12 28 -22 30 -36Z', 'fill="#fff3e0"')}${trace('M-28 0C-58 4 -74 -10 -70 -26C-54 -16 -44 -22 -32 -14Z', 'fill="#D9541E"')}${trace('M-70 -26C-72 -14 -66 -6 -56 -2C-60 -10 -60 -16 -58 -20Z', 'fill="#fff3e0"')}${cercle(32, -51, 2.2, 'fill="#1a0d08"')}${cercle(54, -42, 2.6, 'fill="#1a0d08"')}</g>`;

SCENES.lanternes = () => {
  const rochers = repete(15, i => { const x = 20 + i * 56, y = 366 - Math.abs(i - 7) * 5 + bruit(i + 7) * 22, r = 24 + bruit(i + 47) * 26; return poly([[x - r, y + r * 0.6], [x - r * 0.7, y - r * 0.4], [x - r * 0.1, y - r * 0.8], [x + r * 0.7, y - r * 0.3], [x + r, y + r * 0.6]], 'fill="#2c4a58"') + poly([[x - r * 0.1, y - r * 0.8], [x + r * 0.7, y - r * 0.3], [x + r, y + r * 0.6], [x + r * 0.2, y + r * 0.6]], 'fill="#5a8090"'); });
  return ciel([[0, '#020912'], [0.5, '#0a2032'], [1, '#164052']]) + astres(90, 230, 360) + colEtoile(400, 104, 372, NEIGE_NUIT) + poly([...crete(-20, 820, 352, 20, 231, 6), [820, 460], [-20, 460]], 'fill="#8fb4c4"') + rochers
    + hampe(400, 132, 380, 1.1) + cairn(400, 384, 0.62) + lueur(470, 190, 130, '#fff6d8', 0.35) + drapeauVent(404, 140, 168, { phase: 1.6, amp: 0.055 })
    + repete(16, i => casqueBaton(26 + i * 50, 372 - Math.abs(i - 7.5) * 4 + bruit(i + 71) * 26, 0.8)) + repete(22, i => lanterne(10 + i * 37.5, 356 + bruit(i + 91) * 62, 0.62, '#ffe08a', 52))
    + poly([...crete(-20, 820, 424, 12, 233, 6), [820, 460], [-20, 460]], 'fill="#d3e5ec"')
    + trait('M150 408Q240 380 300 360T400 330M150 408Q300 410 470 386T720 372M150 408Q90 380 40 364', '#d8c493', 1.8) + yusuf({ x: 134, y: 440, k: 1.12, bd: [16, -52], bg: [16, -40], angle: -10, c: '#fffaf0' }) + repete(9, i => cercle(118 + bruit(i + 3) * 34, 352 + bruit(i + 30) * 22, 1.6, 'fill="#fff"'))
    + `<g opacity=".28">${arhamP({ x: 470, y: 438, k: 1.36, angle: 14, bd: [40, -80], bg: [-30, -50] })}</g><g opacity=".5">${arhamP({ x: 530, y: 438, k: 1.36, angle: 14, bd: [40, -80], bg: [-30, -50] })}</g>` + arhamP({ x: 600, y: 440, k: 1.42, angle: 14, bd: [40, -80], bg: [-32, -50] }) + lanterne(662, 340, 1, '#ffe08a', 74);
};

SCENES.deuxhommes = () => ciel([[0, '#030a16'], [0.55, '#0e2338'], [1, '#2a4a5c']]) + astres(100, 250, 400) + colEtoile(400, 92, 372, NEIGE_NUIT) + poly([...crete(-20, 820, 356, 16, 241, 6), [820, 460], [-20, 460]], 'fill="#9dbfce"')
  /* en bas, l'autre camp */
  + repete(9, i => lueur(640 + bruit(i + 7) * 150, 336 + bruit(i + 27) * 22, 15, '#ffb04a', 1)) + repete(4, i => tente(664 + i * 40, 356 + (i % 2) * 6, 40, 20, '#3a4a50', '#2a383e'))
  + hampe(150, 96, 392, 1.1) + cairn(150, 396, 0.6) + drapeauVent(154, 104, 164, { phase: 0.4, amp: 0.055 })
  + [[24, 372], [72, 384], [716, 392], [764, 380]].map(([x, y]) => casqueBaton(x, y, 0.92)).join('') + [[50, 396], [98, 404], [740, 404], [784, 398]].map(([x, y]) => lanterne(x, y, 0.72, '#ffe08a', 54)).join('')
  + poly([...crete(-20, 820, 408, 10, 243, 6), [820, 460], [-20, 460]], 'fill="#cfe2ea"')
  /* le cercle de pierres, la théière, les deux gants */
  + lueur(400, 392, 250, '#ffb552', 0.95) + repete(9, i => { const a = Math.PI * (0.02 + i * 0.12); return ell(400 - Math.cos(a) * 190, 446 - Math.sin(a) * 34, 24, 12, `fill="${i % 2 ? '#5d7f8e' : '#7fa0ae'}"`); }) + ell(400, 428, 66, 15, 'fill="#6d5a4a"') + ell(400, 424, 66, 14, 'fill="#a58a6c"') + theierePiece(400, 422, 1.35)
  + [[352, 437, -34], [448, 437, 34]].map(([x, y, a], i) => `<g ${pose(x, y, 0.66, a, i === 1)}>${trace('M-10 0V-20C-20 -24 -24 -36 -18 -38C-14 -38 -10 -30 -8 -28L-9 -50Q-6 -54 -3 -50L-2 -56Q2 -60 5 -55L7 -52Q11 -55 13 -49L14 -24L11 0Z', 'fill="#5a3216"')}${rect(-12, -3, 25, 13, 'rx="3" fill="#f3e2bc"')}${trait('M-10 1H11M-10 6H11', '#E4431F', 2)}</g>`).join('')
  + arhamP({ x: 268, y: 438, k: 1.86, assis: true, bd: [32, -54], bg: [-24, -40] }) + tasse(330, 342, 1.05) + harnam({ x: 536, y: 438, k: 1.72, assis: true, c: '#7f7c5c', bas: '#625f46', chale: '#5d6339', bg: [-34, -54], bd: [28, -40] }) + tasse(476, 350, 1.05) + trait('M588 436L622 344', '#4a2f1d', 6) + lanterne(640, 424, 0.95, '#ffe08a', 60)
  + yusuf({ x: 96, y: 446, k: 0.86, assis: true, bd: [12, -50], bg: [-12, -50] }) + repete(12, i => cercle(70 + i * 5 + bruit(i) * 6, 392 + bruit(i + 9) * 22, 1.2, 'fill="#fff" opacity=".8"'));

SCENES.minute = () => {
  const [d, u] = degrade([[0, '#fff3c8', 0.55], [1, '#fff3c8', 0]]);
  return ciel([[0, '#01060e'], [0.5, '#071a2a'], [1, '#12384a']]) + astres(130, 250, 440) + colEtoile(330, 62, 388, NEIGE_NUIT) + d + poly([[330, 62], [180, 460], [480, 460]], `fill="${u}"`)
    + poly([...crete(-20, 820, 372, 12, 251, 6), [820, 460], [-20, 460]], 'fill="#a9c8d6"') + poly([...crete(-20, 820, 402, 12, 253, 6), [820, 460], [-20, 460]], 'fill="#dbeaf0"')
    /* les lanternes éteintes, l'abri et la clochette */
    + trace('M-20 420V338Q0 312 40 312H96Q126 318 128 346V420Z', 'fill="#3a5564"') + repete(4, j => repete(5, i => rect(-14 + i * 29 + (j % 2) * 9, 324 + j * 24, 25, 19, `rx="6" fill="${(i + j) % 3 ? '#4a6878' : '#5d7f8e'}"`))) + rect(40, 356, 44, 64, 'fill="#08131a"') + lueur(62, 392, 56, '#ffe08a', 1) + cloche(62, 392, 0.44) + repete(3, i => trait(`M${84 + i * 10} ${376 - i * 4}q8 13 0 26`, '#ffe9a8', 2.6 - i * 0.5))
    + repete(5, i => `<g ${pose([176, 226, 462, 512, 148][i], [414, 434, 432, 416, 438][i], 0.95, [-22, 16, -14, 24, 12][i])}>${ell(0, 4, 17, 3, 'fill="#8fb0c0"')}${trace('M-15 2C-10 -1 -10 -10 0 -10C10 -10 10 -1 15 2C8 4 -8 4 -15 2Z', 'fill="#4a5534"')}${trace('M0 -10C10 -10 10 -1 15 2C10 3 5 3.500 0 3.500Z', 'fill="#78845a"')}</g>`)
    /* le mât, le drapeau, l'homme debout */
    + hampe(330, 92, 424, 1.5) + drapeauVent(335, 104, 226, { phase: 2.7, amp: 0.05 }) + cairn(330, 428, 0.86)
    + arhamP({ x: 330, y: 424, k: 1.92, bg: [-22, -40], bd: [23, -40] }) + sabre(376, 366, 0.92, 176)
    + [-60, -50, -34].map((y, i) => trait(`M${330 - 42 + i * 2} ${424 + y * 1.92 + 6}Q330 ${424 + y * 1.92 + 18} ${330 + 42 - i * 2} ${424 + y * 1.92 - 2}`, '#f3e2bc', 5) + trait(`M${330 - 42 + i * 2} ${424 + y * 1.92 + 8}Q330 ${424 + y * 1.92 + 20} ${330 + 42 - i * 2} ${424 + y * 1.92}`, 'rgba(90,60,30,.5)', 1.4)).join('')
    /* à dix pas */
    + repete(11, i => { const x = 640 + (i % 4) * 46 + Math.floor(i / 4) * 16, y = 398 + Math.floor(i / 4) * 17; return `<g opacity="${0.75 + Math.floor(i / 4) * 0.12}">${soldat({ x, y, k: 0.9 + Math.floor(i / 4) * 0.14, c: '#4a5040', bas: '#3a4034', cc: '#3a4230', peau: '#6d4630', bg: [-12, -40], bd: [12, -40] })}</g>`; }) + [664, 752].map(x => lanterne(x, 420, 0.8, '#ffd873', 62)).join('')
    + harnam({ x: 588, y: 434, k: 1.5, c: '#7f7c5c', bas: '#625f46', bg: [-20, -44], bd: [34, -106], chale: '#5d6339', miroir: false }) + trait('M556 368L548 434', '#4a2f1d', 6) + repete(6, i => ell(404 + i * 24, 440 - (i % 2) * 5, 8, 3, 'fill="#a9c8d6"'));
};

SCENES.ligne = () => ciel([[0, '#3f8ea6'], [0.5, '#a9dcd4'], [0.85, '#fdf0c0'], [1, '#fbe0a0']]) + lueur(400, 180, 300, '#fff6d8', 0.9) + pic(90, 356, 520, 280, 257, { clair: '#8fb6c0', sombre: '#5f8f9e', neige: '#fff', neigeOmbre: '#cfe6ea', part: 0.4 }) + pic(720, 356, 560, 310, 267, { clair: '#8fb6c0', sombre: '#5f8f9e', neige: '#fff', neigeOmbre: '#cfe6ea', part: 0.4 })
  + poly([...crete(-20, 820, 330, 22, 261, 6), [820, 460], [-20, 460]], 'fill="#6d9a5a"') + poly([...crete(-20, 820, 352, 16, 263, 6), [820, 460], [-20, 460]], 'fill="#86ad62"') + repete(6, i => ell(60 + bruit(i + 3) * 700, 366 + bruit(i + 33) * 60, 40 + bruit(i + 63) * 30, 8, 'fill="#f4fafa"')) + repete(40, i => cercle(bruit(i + 11) * 800, 360 + bruit(i + 51) * 86, 2.6, `fill="${['#fff', '#F5B21B', '#E0206E'][i % 3]}"`))
  /* la ligne, et son petit coude */
  + trait('M-20 440C120 420 200 392 268 398C318 404 330 452 402 452C474 452 484 404 536 396C620 384 700 372 820 330', '#E4431F', 9, 'opacity=".25"') + trait('M-20 440C120 420 200 392 268 398C318 404 330 452 402 452C474 452 484 404 536 396C620 384 700 372 820 330', '#E4431F', 5, 'stroke-dasharray="18 11"')
  + hampe(400, 66, 392, 1.3) + drapeauVent(404, 78, 200, { phase: 3.6, amp: 0.055 }) + cairn(400, 416, 1.1)
  /* deux armées, un même salut */
  + repete(4, i => perso({ x: 286 - i * 62, y: 402 + i * 5, k: 1.16 + i * 0.05, c: ['#b9a06a', '#7d8a5a', '#c9b288', '#8a7a5a'][i], coiffe: i % 2 ? 'pakol' : 'turban', cc: ['#f8f2df', '#8a7a5a', '#d8c493', '#7b6a4a'][i], barbe: '#2a1a10', bg: [6, -62], bd: [12, -50], fusil: '9 -30L9 -118' })) + repete(3, i => soldat({ x: 586 + i * 62, y: 398 - i * 3, k: 1.16, bg: [-6, -62], bd: [0, -50], fusil: '-3 -30L-3 -118' })) + harnam({ x: 520, y: 408, k: 1.3, c: '#8f8455', bas: '#756b43', bd: [14, -92], bg: [-20, -44] })
  /* l'officier et son trépied */
  + perso({ x: 756, y: 442, k: 1.4, c: '#dfe6ea', bas: '#b9c4cc', peau: '#e6b48c', coiffe: 'cheveux', bg: [-26, -62], bd: [10, -58], plus: trace('M-10 -96C-10 -108 10 -108 10 -96Z', 'fill="#5b92d6"') + rect(-11, -98, 22, 5, 'fill="#4478b8"') }) + trait('M690 350L668 446M690 350L692 446M690 350L716 446', '#8a5c36', 5) + rect(676, 330, 28, 18, 'rx="3" fill="#2a3a40"') + rect(662, 334, 14, 9, 'fill="#c99427"');

SCENES.aujourdhui = () => {
  const porte = (x, l, c1, c2, sens) => rect(x, 176, l, 190, `fill="${c1}"`) + rect(sens > 0 ? x + l * 0.66 : x, 176, l * 0.34, 190, 'fill="#000" opacity=".14"') + rect(x - 8, 164, l + 16, 16, `fill="${c2}"`) + trace(`M${x + l * 0.2} 366V262Q${x + l * 0.5} 196 ${x + l * 0.8} 262V366Z`, 'fill="#2a1a24"');
  const garde = (x, y, k, c, cc, m) => `<g ${pose(x, y, k, 0, m)}>${perso({ x: 0, y: 0, k: 1, c, bas: c, barbe: '#1c110b', bd: [22, -100], bg: [-22, -46], coiffe: 'turban', cc })}${rect(2, -30, 16, 32, 'fill="#e08a4a" opacity="0"')}${trace('M-13 -104C-24 -134 -10 -142 0 -128C10 -142 24 -134 13 -104Z', `fill="${cc}"`)}${trait('M-9 -108L-13 -132M0 -108V-128M9 -108L13 -132', 'rgba(0,0,0,.25)', 1.6)}${rect(-21, -46, 42, 6, 'fill="#c22a1c"')}</g>`;
  const jambe = (x, y, k, c, m) => `<g ${pose(x, y, k, 0, m)}>${trait('M6 -28L34 -78L46 -118', c, 11)}${trait('M46 -118L58 -124', '#1a0d08', 9)}</g>`;
  return ciel([[0, '#3a2a62'], [0.4, '#b0547c'], [0.7, '#f8935a'], [0.9, '#ffd27a'], [1, '#ffe6a4']]) + astres(20, 100, 480) + lueur(400, 270, 330, '#fff0b8', 0.95) + cercle(400, 270, 62, 'fill="#fff3cc"')
    + rect(-10, 356, 820, 110, 'fill="#8a5a4a"') + poly([[360, 356], [440, 356], [640, 460], [160, 460]], 'fill="#c98a62"')
    /* les tribunes */
    + poly([[-20, 366], [-20, 230], [130, 300], [150, 366]], 'fill="#5d3a4a"') + poly([[820, 366], [820, 230], [670, 300], [650, 366]], 'fill="#5d3a4a"') + repete(3, j => foule(-14, 126 - j * 24, 338 - j * 32, 7 - j, 0.52, 700 + j * 20, ['#fff', '#0E8A4C', '#0E8A4C', '#f8f2df']) + foule(674 + j * 24, 816, 338 - j * 32, 7 - j, 0.52, 760 + j * 20, ['#FF9933', '#fff', '#138808', '#f8f2df']))
    + porte(176, 116, '#e9dcc0', '#0E8A4C', 1) + porte(508, 116, '#e9c9a0', '#FF9933', -1) + croissant(234, 148, 12, '#0E8A4C') + rect(290, 306, 220, 6, 'fill="#3a2a30"') + repete(14, i => rect(294 + i * 16.4, 296, 4, 70, 'fill="#3a2a30"')) + trait('M298 306Q400 274 502 306', '#3a2a30', 5)
    /* les deux drapeaux, à la même hauteur */
    + hampe(330, 24, 366, 0.9) + hampe(470, 24, 366, 0.9) + trait('M330 26L470 366M470 26L330 366', '#fff3d8', 1.2, 'opacity=".45"') + drapeauVent(327, 118, 132, { sens: -1, phase: 0.8, amp: 0.05 }) + drapeauVent(473, 118, 132, { quoi: 'in', phase: 0.8, amp: 0.05 })
    /* les gardes */
    + jambe(196, 440, 1.36, '#14181c') + garde(196, 440, 1.36, '#20262c', '#14181c') + jambe(604, 440, 1.36, '#b09a62', true) + garde(604, 440, 1.36, '#b9a469', '#E4431F', true) + ell(196, 442, 40, 6, 'fill="#5a3428" opacity=".5"') + ell(604, 442, 40, 6, 'fill="#5a3428" opacity=".5"')
    /* tant que ça sonne */
    + lueur(400, 372, 130, '#fff3c0', 1) + trait('M400 -6V330', COULEURS.vermillon, 5) + cloche(400, 386, 1.75) + repete(3, i => trait(`M${450 + i * 15} ${346 - i * 8}q14 22 0 ${48 + i * 14}M${350 - i * 15} ${346 - i * 8}q-14 22 0 ${48 + i * 14}`, '#fff', 4.4 - i, `opacity="${0.95 - i * 0.22}"`));
};

/* La ligne vue de l'espace : elle brille depuis la mer, s'éteint dans la neige, et là-haut quelqu'un tient. */
SCENES.ouverture = () => {
  const [d, u] = degrade([[0, '#0b2a3e'], [0.7, '#071c2c'], [0.93, '#0d3a52'], [1, '#3f93b4']], { radial: true });
  const P = [[70, 440], [112, 414], [148, 396], [176, 362], [226, 350], [262, 318], [300, 312], [330, 280], [374, 268], [398, 236], [436, 224], [452, 196], [486, 184]], ch = P[0].join(' ') + P.slice(1, -1).map((p, i) => { const q = P[i + 2]; return `Q${p.join(' ')} ${(p[0] + q[0]) / 2} ${(p[1] + q[1]) / 2}`; }).join('') + `L${P.at(-1).join(' ')}`;
  return rect(0, 0, 800, 450, 'fill="#01040b"') + astres(150, 260, 900) + lueur(400, 860, 860, '#2f86aa', 0.7) + d + cercle(400, 960, 860, `fill="${u}"`)
    + `<g fill="#0f3a34" opacity=".85">${trace('M-20 460L-20 330C40 290 90 260 150 236C240 200 340 160 430 146C560 130 700 150 820 200V460Z', '')}</g>` + trace('M-20 460V398C20 404 48 420 74 440L96 460Z', 'fill="#04121e"')
    /* les villes */
    + repete(130, i => { const x = bruit(i + 5) * 800, y = 250 + bruit(i + 205) * 200, r = 0.8 + bruit(i + 405) * 1.7; return y > 200 + Math.abs(x - 430) * 0.12 && !(x < 110 && y > 400) ? cercle(x, y, r, `fill="${i % 4 ? '#ffce7a' : '#fff0c8'}" opacity="${r1(0.35 + bruit(i + 605) * 0.6)}"`) : ''; }) + [[336, 330, 26], [214, 290, 18], [150, 430, 24], [560, 392, 26], [470, 300, 18]].map(([x, y, r]) => lueur(x, y, r, '#ffd88a', 0.75)).join('')
    /* les montagnes, dans le noir */
    + repete(15, i => { const x = 470 + i * 26 - (i % 3) * 8, y = 196 - Math.sin(i / 14 * Math.PI) * 30 + (i % 2) * 14; return poly([[x - 24, y + 18], [x, y - 18], [x + 24, y + 18]], 'fill="#1f5268"') + poly([[x, y - 18], [x + 24, y + 18], [x + 6, y + 18]], 'fill="#a9d0de"') + poly([[x, y - 18], [x + 9, y - 5], [x, y + 1], [x - 8, y - 6]], 'fill="#e9f5f8"'); })
    + trait(`M${ch}`, '#ff8a1e', 13, 'opacity=".16"') + trait(`M${ch}`, '#ff9a2e', 5, 'opacity=".6"') + trait(`M${ch}`, '#ffe9b0', 1.8)
    + etoileCol(560, 134, 7);
};

SCENES.retour = () => ciel([[0, '#0b1c3a'], [0.45, '#3f4a78'], [0.72, '#c9727a'], [0.9, '#fbb878'], [1, '#ffe2a4']]) + astres(60, 170, 500) + colEtoile(400, 96, 380, { clair: '#6a6d92', sombre: '#3a4068', neige: '#ffeadc', neigeOmbre: '#bfa9c4' }) + poly([...crete(-20, 820, 366, 14, 271, 6), [820, 460], [-20, 460]], 'fill="#e3c4c4"') + poly([...crete(-20, 820, 396, 10, 273, 6), [820, 460], [-20, 460]], 'fill="#f8e6de"')
  + hampe(520, 74, 396, 1.3) + cairn(520, 402, 0.8) + drapeauVent(525, 84, 190, { phase: 1.2, amp: 0.055 })
  + lueur(330, 404, 200, '#ffb04a', 0.95) + `<g ${pose(330, 434, 1.3)}>${FEU}</g>` + arhamP({ x: 216, y: 440, k: 1.9, assis: true, bd: [32, -50], bg: [-22, -40] }) + tasse(278, 344, 1.05) + `<g ${pose(640, 436, 1.02)}>${CHEVRE}</g>` + yusuf({ x: 436, y: 440, k: 1.15, assis: true, bg: [-28, -46] });

const NOMS_SCENES = Object.keys(SCENES);
/** Illustration complète, prête à insérer. */
const scene = id => `<svg viewBox="0 0 800 450" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${(SCENES[id] || SCENES.ouverture)()}</svg>`;
