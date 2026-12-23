'use strict';
/* Illustrations des livres III (fin) à VI, puis l'ouverture et le retour. */

SCENES.crayon = () => {
  /* la carte, la main, le trait qui prend feu */
  let s = rect(0, 0, 800, 450, 'fill="#3a2415"') + repete(7, i => rect(-10, i * 68, 820, 64, `fill="${i % 2 ? '#4a2f1d' : '#42291a'}"`)) + lueur(330, 180, 520, '#ffd9a0', 0.55);
  s += `<g transform="rotate(-3 400 225)">${rect(66, 28, 640, 400, 'fill="#000" opacity=".28"')}${rect(56, 18, 640, 400, 'fill="#f2e3bf"')}${rect(56, 18, 640, 400, 'fill="none" stroke="#c9ae78" stroke-width="10"')}`;
  const riv = d => trait(d, '#7fb0bd', 6) + trait(d, '#d7ecec', 2);
  s += poly([...crete(76, 690, 96, 70, 12, 5), [690, 38], [76, 38]], 'fill="#d9c491"') + repete(11, i => { const x = 110 + i * 52, y = 74 + (i % 3) * 14; return trait(`M${x} ${y}l13 -24l14 24M${x + 13} ${y - 24}l5 22`, '#9c7f4a', 2.4); });
  s += riv('M182 92C210 170 170 220 214 290C236 330 220 360 210 404') + riv('M300 100C300 160 260 200 268 250C274 290 244 312 230 336') + riv('M412 104C402 170 330 200 318 252C308 300 262 316 236 344') + riv('M520 112C500 180 420 210 380 270C350 312 286 330 240 352') + riv('M610 130C590 200 500 240 452 300C410 350 320 350 238 364');
  s += [[404, 196, 'Lahore'], [492, 188, 'Amritsar'], [220, 146, 'Peshawar'], [330, 150, 'Jhelum'], [306, 306, 'Multan'], [560, 262, 'Delhi']].map(([x, y, n]) => cercle(x, y, 6, 'fill="#7d1530"') + `<text x="${n === 'Lahore' ? x - 11 : x + 11}" y="${y + 6}" ${n === 'Lahore' ? 'text-anchor="end"' : ''} style="font:italic 600 19px Amiri,serif" fill="#4a2c14">${n}</text>`).join('');
  /* le trait */
  s += trait('M486 60C470 104 476 140 452 176C440 204 446 230 420 262C400 296 372 330 356 398', '#7d1530', 15, 'opacity=".16"') + trait('M486 60C470 104 476 140 452 176C440 204 446 230 420 262', '#b3121d', 5) + trait('M420 262C400 296 372 330 356 398', '#b3121d', 2.6, 'stroke-dasharray="2 13"');
  s += lueur(478, 104, 70, '#ff8a2a', 0.95) + `<g ${pose(478, 122, 0.52)}>${trace('M-34 0C-46 -40 -16 -52 -22 -92C6 -74 4 -52 14 -46C18 -66 32 -72 30 -98C56 -68 48 -34 52 -24C58 -30 58 -38 57 -44C70 -20 62 -8 58 0Z', `fill="${COULEURS.vermillon}"`)}${trace('M-20 0C-24 -24 -8 -32 -8 -54C8 -40 8 -26 16 -22C20 -32 24 -38 24 -56C42 -32 40 -14 38 0Z', `fill="${COULEURS.souci}"`)}</g>` + fumee(470, 84, 0.5, '#4a3a30', 0.6) + '</g>';
  /* la main et le crayon */
  s += `<g ${pose(424, 268, 1.05, 34)}>${trace('M0 0L-11 -30L11 -30Z', 'fill="#e8c48f"')}${trace('M0 0L-4 -11L4 -11Z', 'fill="#7d1530"')}${rect(-11, -206, 22, 176, `fill="${COULEURS.vermillon}"`)}${rect(3, -206, 8, 176, 'fill="#8d1a10"')}${rect(-11, -220, 22, 16, 'fill="#c9b27a"')}${rect(-11, -240, 22, 22, 'rx="6" fill="#e7a0a0"')}</g>`;
  s += trace('M500 178C520 150 560 160 588 178L830 268L830 420L640 372C604 366 580 346 556 330C530 316 512 292 508 262C480 262 470 236 486 222C470 210 480 184 500 178Z', 'fill="#e9b998"') + trace('M508 262C530 262 556 250 566 232C580 262 560 300 556 330C530 316 512 292 508 262Z', 'fill="#c98f6c"') + trait('M486 222C510 226 530 218 546 206M500 180C520 190 540 190 556 186', '#c98f6c', 4) + trace('M690 214L830 262L830 440L650 380C680 330 690 270 690 214Z', 'fill="#e4e0d2"') + trace('M690 214L720 224C722 290 700 350 676 389L650 380C680 330 690 270 690 214Z', 'fill="#bcb6a2"') + trace('M722 226L830 262L830 440L676 389C702 350 724 290 722 226Z', 'fill="#5d6a5a"');
  return s + tasse(118, 420, 2.6);
};

SCENES.minuit = () => {
  const dhaba = rect(-10, -10, 326, 170, 'fill="#4a2a1c"') + rect(290, -10, 26, 170, 'fill="#38201a"') + rect(-10, 150, 330, 310, 'fill="#5d3420"') + rect(-10, 150, 330, 12, 'fill="#8a5230"') + repete(3, i => trace(`M${20 + i * 98} 130V60q36 -40 72 0V130Z`, 'fill="#ffce6b"') + rect(14 + i * 98, 128, 84, 9, 'fill="#8a5230"')) + repete(3, i => perso({ x: 56 + i * 98, y: 138, k: 0.62, c: ['#E0206E', '#17A8A6', '#F5B21B'][i], coiffe: 'dupatta', cc: ['#F5B21B', '#e8dcc0', '#0E8A4C'][i] }));
  let feux = '';
  for (const [x, y, r, c] of [[470, 86, 62, '#fff3c0'], [610, 58, 48, '#7be0a2'], [700, 134, 40, '#ffd45a'], [388, 40, 30, '#7be0a2'], [548, 156, 28, '#fff']]) feux += lueur(x, y, r * 1.5, c, 0.35) + repete(18, i => { const a = i * Math.PI / 9; return trait(`M${r1(x + Math.cos(a) * r * 0.35)} ${r1(y + Math.sin(a) * r * 0.35)}L${r1(x + Math.cos(a) * r * (0.8 + (i % 2) * 0.2))} ${r1(y + Math.sin(a) * r * (0.8 + (i % 2) * 0.2))}`, c, 2.4) + cercle(x + Math.cos(a) * r * (0.9 + (i % 2) * 0.2), y + Math.sin(a) * r * (0.9 + (i % 2) * 0.2), 2.6, `fill="${c}"`); });
  return ciel([[0, '#050d26'], [0.6, '#182a52'], [1, '#3a3a5e']]) + astres(50, 220, 90) + feux
    + `<g opacity=".95">${rect(420, 258, 400, 60, 'fill="#0d1c38"')}${[470, 560, 650].map((x, i) => trace(`M${x - 26} 260C${x - 38} 230 ${x - 8} 222 ${x} 202C${x + 8} 222 ${x + 38} 230 ${x + 26} 260Z`, 'fill="#0d1c38"')).join('')}${[430, 708].map(x => rect(x, 176, 14, 100, 'fill="#0d1c38"') + trace(`M${x - 3} 176q10 -26 20 0Z`, 'fill="#0d1c38"')).join('')}</g>`
    + trait('M318 156Q520 226 812 150', '#1a1208', 2) + repete(13, i => { const u = (i + 0.6) / 13.4, x = 318 + 494 * u, y = 156 + (150 - 156) * u + 142 * u * (1 - u) * 0.98; return poly([[x - 13, y], [x + 13, y + 1], [x, y + 25]], `fill="${i % 2 ? '#fff' : '#0E8A4C'}"`); })
    + dhaba + rect(-10, 336, 820, 130, 'fill="#2f2030"') + lueur(400, 336, 300, '#ffbf62', 0.85)
    /* la radio sur sa chaise */
    + rect(362, 356, 84, 8, 'fill="#8a5c36"') + rect(366, 300, 7, 110, 'fill="#5a3820"') + rect(434, 356, 7, 54, 'fill="#5a3820"') + rect(370, 364, 6, 46, 'fill="#4a2f1d"') + rect(366, 300, 8, 60, 'fill="#8a5c36"')
    + trace('M368 356V312Q368 286 404 286Q440 286 440 312V356Z', 'fill="#a9632f"') + trace('M410 356V286Q440 288 440 312V356Z', 'fill="#7c4420"') + cercle(394, 320, 18, 'fill="#e8cf9a"') + repete(5, i => rect(379, 308 + i * 5.4, 30, 2, 'fill="#a9632f"')) + cercle(426, 312, 6, 'fill="#ffe08a"') + cercle(426, 334, 5, 'fill="#e8cf9a"')
    + [40, 62, 84].map((r, i) => trait(`M${404 - r * 0.8} ${292 - r * 0.62}A${r} ${r} 0 0 1 ${404 + r * 0.8} ${292 - r * 0.62}`, '#ffe9a8', 4 - i, `opacity="${0.95 - i * 0.25}"`)).join('')
    /* la ruelle */
    + arhamP({ x: 530, y: 424, k: 1.56, bg: [-26, -46], bd: [30, -98] }) + perso({ x: 610, y: 420, k: 1.2, c: '#c9d4dc', bas: '#aab8c4', coiffe: 'cheveux', bg: [-30, -100], bd: [30, -96] }) + perso({ x: 676, y: 424, k: 1.25, c: '#0E8A4C', coiffe: 'topi', barbe: '#efe9dc', bg: [-20, -80], bd: [16, -84] }) + perso({ x: 746, y: 420, k: 1.2, c: '#E4431F', coiffe: 'dupatta', cc: '#fff3d8', bd: [30, -98] })
    + perso({ x: 296, y: 424, k: 1.3, c: '#e8dcc0', coiffe: 'turban', barbe: '#f4efe2', angle: 8, bd: [44, -62], bg: [36, -50] }) + perso({ x: 216, y: 420, k: 1.2, c: '#17A8A6', coiffe: 'pakol', cc: '#cbb489', barbe: '#2a1a10', bg: [-32, -98] }) + perso({ x: 146, y: 424, k: 1.24, c: '#F5B21B', bas: '#c98f1a', coiffe: 'cheveux', bg: [-30, -100], bd: [30, -100] }) + perso({ x: 74, y: 420, k: 1.2, c: '#9c6a8a', coiffe: 'turban', cc: '#17A8A6', barbe: '#2a1a10', bd: [30, -92] });
};

SCENES.train = () => {
  const torche = (x, y, k) => lueur(x, y - 50 * k, 60 * k, '#ff9a3c', 0.9) + trait(`M${x} ${y}L${x + 3 * k} ${y - 40 * k}`, '#3a2010', 4 * k) + trace(`M${x - 6 * k} ${y - 40 * k}C${x - 12 * k} ${y - 58 * k} ${x + 2 * k} ${y - 60 * k} ${x} ${y - 78 * k}C${x + 16 * k} ${y - 64 * k} ${x + 16 * k} ${y - 48 * k} ${x + 11 * k} ${y - 40 * k}Z`, `fill="${COULEURS.vermillon}"`) + trace(`M${x - 1 * k} ${y - 40 * k}C${x - 4 * k} ${y - 52 * k} ${x + 4 * k} ${y - 54 * k} ${x + 4 * k} ${y - 64 * k}C${x + 11 * k} ${y - 54 * k} ${x + 10 * k} ${y - 46 * k} ${x + 8 * k} ${y - 40 * k}Z`, `fill="${COULEURS.souci}"`);
  const ombre = (x, y, k, m) => `<g ${pose(x, y, k, 0, m)} fill="#0b0710">${'<path d="M-9 0L-7 -34C-20 -40 -16 -70 -8 -74C-12 -92 12 -92 8 -74C18 -70 18 -40 9 -34L11 0L3 0L0 -28L-1 0Z"/>'}</g>`;
  return ciel([[0, '#070a1c'], [0.7, '#171a38'], [1, '#2c2140']]) + astres(60, 230, 130) + croissant(92, 66, 20, '#e9e2c8') + terrain(300, 26, 44, '#120f24')
    + poly([[-20, 460], [-20, 372], [820, 372], [820, 460]], 'fill="#191225"') + poly([[330, 460], [330, 330], [520, 262], [820, 226], [820, 460]], 'fill="#241830"')
    /* les torches sur le talus */
    + [[556, 262, 0.6], [612, 252, 0.66], [668, 246, 0.72], [728, 238, 0.76], [786, 232, 0.8], [584, 292, 0.86], [656, 284, 0.94], [736, 276, 1.0], [800, 280, 1.0]].map(([x, y, k], i) => torche(x + 17 * k, y - 26 * k, k * 0.9) + ombre(x, y + 8, k)).join('')
    /* le train */
    + `<g>${rect(-20, 128, 296, 216, 'fill="#5e2c20"')}${rect(-20, 128, 296, 12, 'fill="#8a4630"')}${trace('M-20 128Q130 92 276 128Z', 'fill="#39211c"')}${rect(-20, 210, 296, 5, 'fill="#c99427"')}${rect(-20, 296, 296, 5, 'fill="#c99427"')}${[14, 92].map(x => rect(x, 154, 56, 46, 'fill="#ffce6b"') + rect(x + 26, 154, 4, 46, 'fill="#5e2c20"')).join('')}${rect(188, 150, 62, 180, 'fill="#3f1c15"')}${rect(196, 160, 46, 60, 'fill="#ffce6b" opacity=".55"')}${cercle(236, 252, 4, 'fill="#ffe9a8"')}</g>`
    + perso({ x: 42, y: 226, k: 0.6, c: '#17A8A6', coiffe: 'dupatta', cc: '#0E8A4C' }) + rect(8, 200, 66, 10, 'fill="#5e2c20"') + rect(8, 210, 66, 5, 'fill="#c99427"') + rect(8, 215, 66, 30, 'fill="#5e2c20"') + repete(3, i => ell(120 + i * 22 - 14, 182 + (i % 2) * 4, 8, 10, 'fill="#5a3420"') + ell(120 + i * 22 - 14, 175 + (i % 2) * 4, 8, 5, `fill="${['#fff', '#E0206E', '#0E8A4C'][i]}"`)) + rect(86, 200, 66, 8, 'fill="#5e2c20"')
    + repete(9, i => perso({ x: -6 + i * 31, y: 122 - Math.sin((i + 0.6) / 9.4 * Math.PI) * 17, k: 0.44, c: ['#e8dcc0', '#8fb3a0', '#b9a06a', '#c94f3a'][i % 4], coiffe: ['turban', 'dupatta', 'topi'][i % 3], cc: ['#f8f2df', '#F5B21B', '#17A8A6'][i % 3], assis: true }))
    + rect(-20, 340, 350, 14, 'fill="#2a1713"') + [40, 120, 200].map(x => cercle(x, 366, 24, 'fill="#0b0710"') + cercle(x, 366, 14, 'fill="#5a6a70"') + cercle(x, 366, 4, 'fill="#0b0710"')).join('') + rect(-20, 388, 840, 5, 'fill="#8fa19f"') + rect(-20, 418, 840, 5, 'fill="#8fa19f"') + repete(15, i => rect(-10 + i * 58, 392, 30, 28, 'fill="#3a2316"'))
    /* Arham, la barre dans le ballast */
    + lueur(438, 418, 130, '#ffd873', 0.9) + repete(26, i => { const a = -0.2 - bruit(i + 9) * 2.7, d = 26 + bruit(i + 60) * 90; return trait(`M${r1(438 + Math.cos(a) * d * 0.6)} ${r1(414 + Math.sin(a) * d * 0.6)}L${r1(438 + Math.cos(a) * d)} ${r1(414 + Math.sin(a) * d)}`, i % 2 ? '#fff3c0' : '#ffb02e', 2); }) + trait('M438 416L444 188', '#8fa19f', 9) + trait('M441 416L447 190', '#dfe9e6', 2.6)
    + arhamP({ x: 372, y: 420, k: 1.82, bd: [38, -70], bg: [-28, -48] });
};

SCENES.caravanes = () => {
  const charrette = (x, y, k, sens, c) => `<g ${pose(x, y, k, 0, sens < 0)}>${trace('M-60 -26L40 -26L46 -46L-66 -46Z', 'fill="#5a3a22"')}${trace('M-56 -46C-60 -78 -30 -84 -6 -80C20 -86 40 -72 38 -46Z', `fill="${c}"`)}${trace('M-6 -80C20 -86 40 -72 38 -46L10 -46C16 -60 8 -74 -6 -80Z', 'fill="#000" opacity=".16"')}${trait('M-50 -60H34M-40 -72H26', 'rgba(60,30,10,.4)', 2)}${cercle(-34, -18, 19, 'fill="none" stroke="#3a2315" stroke-width="6"')}${cercle(20, -18, 19, 'fill="none" stroke="#3a2315" stroke-width="6"')}${trait('M-34 -36V0M-52 -18H-16M20 -36V0M2 -18H38', '#3a2315', 3)}${trait('M44 -34L92 -38', '#3a2315', 5)}${trace('M82 -16C76 -44 96 -54 124 -52C146 -56 156 -62 166 -60C178 -58 180 -44 172 -38C162 -36 158 -40 154 -34C152 -22 150 -18 148 0L140 0L138 -20L100 -20L98 0L90 0Z', 'fill="#3a3a44"')}${trait('M164 -58C160 -72 148 -72 146 -64', '#d8c9a0', 4)}</g>`;
  const marcheurs = (n, x0, dx, y, k, g) => repete(n, i => perso({ x: x0 + i * dx, y: y + (bruit(g + i) - 0.5) * 12, k: k * (0.85 + bruit(g + 30 + i) * 0.25), c: ['#d8c493', '#b9a06a', '#a8443a', '#7b94a8', '#8fb3a0', '#c9a27a'][Math.floor(bruit(g + 60 + i) * 6)], coiffe: ['dupatta', 'turban', 'dupatta', 'topi', 'dastar'][Math.floor(bruit(g + 90 + i) * 5)], cc: ['#f0e6cc', '#c98f34', '#8a5a6a', '#4d7583', '#e8dcc0'][Math.floor(bruit(g + 120 + i) * 5)], bd: i % 3 ? null : [10, -98], bg: i % 3 ? null : [-10, -98], angle: 4, plus: i % 3 ? '' : trace('M-20 -106C-24 -128 24 -130 20 -106Z', 'fill="#8a5c36"') }));
  return ciel([[0, '#c08a4e'], [0.5, '#e0b26c'], [1, '#d09a58']]) + lueur(400, 116, 300, '#fff0c0', 0.8) + cercle(400, 116, 38, 'fill="#fbe9b8"') + terrain(214, 14, 90, '#b27c46') + repete(7, i => peuplier(30 + i * 124, 222, 66, '#8a6a3a', '#a9844a'))
    + poly([[-20, 220], [820, 220], [820, 460], [-20, 460]], 'fill="#c08c54"') + poly([[330, 214], [470, 214], [760, 460], [40, 460]], 'fill="#d9ab6e"')
    + marcheurs(12, 20, 32, 250, 0.42, 5) + marcheurs(12, 420, 32, 250, 0.42, 45) + charrette(150, 304, 0.86, -1, '#c9a27a') + charrette(660, 300, 0.86, 1, '#a8443a') + marcheurs(5, 236, 30, 300, 0.66, 85) + marcheurs(5, 446, 32, 300, 0.66, 125)
    + repete(6, i => nuage(60 + i * 140, 250 + (i % 2) * 40, 1.3, '#f0d3a0', 0.42))
    /* les barils passés à la chaux */
    + repete(7, i => { const x = 62 + i * 112; return `<g>${ell(x, 424, 34, 8, 'fill="#7c5230" opacity=".5"')}${trace(`M${x - 27} 340Q${x - 33} 380 ${x - 27} 422H${x + 27}Q${x + 33} 380 ${x + 27} 340Z`, 'fill="#fbf6e8"')}${trace(`M${x + 6} 340Q${x + 12} 380 ${x + 6} 422H${x + 27}Q${x + 33} 380 ${x + 27} 340Z`, 'fill="#d9cdb0"')}${trait(`M${x - 30} 362H${x + 30}M${x - 30} 400H${x + 30}`, '#a99a78', 3)}${ell(x, 340, 27, 7, 'fill="#e9dfc6"')}</g>`; })
    + theierePiece(398, 340, 1.35) + tasse(372, 342, 0.95) + tasse(430, 342, 0.95)
    + arhamP({ x: 288, y: 436, k: 1.72, bd: [36, -58], bg: [-24, -46] }) + harnam({ x: 512, y: 350, k: 1.42, assis: true, bg: [-46, -46], bd: [32, -40] }) + trait('M556 286L584 424', '#4a2f1d', 5);
};

SCENES.camp = () => ciel([[0, '#14203e'], [0.6, '#3d3a5a'], [1, '#8a5a5a']]) + astres(36, 150, 170) + croissant(690, 66, 20)
  + repete(9, i => tente(40 + i * 96, 236 + (i % 2) * 8, 104, 58, '#6b6478', '#4a445c')) + repete(8, i => tente(-10 + i * 118, 276 + (i % 3) * 6, 130, 76, '#8a7f86', '#5d5468')) + repete(6, i => lueur(60 + i * 140, 262, 26, '#ffcf6b', 0.8))
  + rect(-10, 286, 820, 180, 'fill="#3a2a2e"') + lueur(420, 300, 380, '#ffbf62', 0.9)
  /* la tente ouverte */
  + poly([[90, 460], [150, 96], [400, 26], [650, 96], [720, 460]], 'fill="#c9ad7e"') + poly([[400, 26], [650, 96], [720, 460], [590, 460], [500, 110]], 'fill="#9c7f56"') + poly([[190, 460], [224, 160], [400, 86], [580, 160], [620, 460]], 'fill="#5a3a24"') + lueur(410, 280, 270, '#ffd27a', 0.95) + rect(170, 410, 470, 60, 'fill="#7a4a2a"')
  + lanterne(400, 152, 1.5) + trait('M400 128V88', '#2a1a10', 3)
  /* l'ardoise */
  + rect(232, 212, 108, 74, 'fill="#8a5c36"') + rect(239, 219, 94, 60, 'fill="#22302c"') + `<text x="248" y="244" style="font:600 19px Amiri,serif" fill="#e9f0ea">7 × 7 = 49</text>` + `<text x="248" y="268" style="font:600 19px Amiri,serif" fill="#e9f0ea">7 × 8 = 56</text>`
  /* Zaynab coud, le drapeau sur une table basse */
  + rect(268, 422, 268, 12, 'rx="3" fill="#8a5230"') + rect(268, 422, 268, 4, 'rx="2" fill="#c98a55"') + rect(286, 434, 10, 26, 'fill="#5a3420"') + rect(508, 434, 10, 26, 'fill="#5a3420"')
  + perso({ x: 366, y: 412, k: 1.86, c: '#d98a9c', bas: '#b9657c', peau: '#b9784c', coiffe: 'dupatta', cc: '#f3e2bc', assis: true, bg: [-22, -40], bd: [36, -56] }) + cercle(351, 324.500, 3, `fill="${COULEURS.souci}"`) + cercle(381, 324.500, 3, `fill="${COULEURS.souci}"`)
  + trace('M262 424C254 384 300 370 356 374C420 362 500 366 546 384L552 420C530 432 508 420 486 427C462 434 440 422 414 428C388 434 366 424 340 428C312 434 286 432 262 424Z', 'fill="#02522a"') + trace('M356 374C420 362 500 366 546 384L552 420C540 427 528 426 516 424C506 398 440 380 356 374Z', 'fill="#046a38"') + trace('M262 424C254 384 300 370 334 373C318 388 318 414 334 429C304 433 282 430 262 424Z', 'fill="#fff"') + trait('M382 380C374 398 376 412 384 426M472 374C486 390 492 406 488 424', 'rgba(0,0,0,.28)', 4)
  + croissant(430, 400, 19, '#fff', -36) + poly(etoilePts(441, 392, 7.500, 5, 0.4), 'fill="#fff"') + trait('M433 308Q450 338 420 372', '#fff3d8', 1.6) + trait('M428 300L442 318', '#dfe9e6', 2.6)
  /* Arham et sa flûte ; Yusuf et sa théière */
  + arhamP({ x: 604, y: 438, k: 1.62, assis: true, bg: [-30, -58], bd: [8, -64] }) + trait('M542 352L626 336', '#d9a441', 7) + trait('M544 350L624 334', '#ffe08a', 2) + yusuf({ x: 206, y: 440, k: 1.02, bd: [30, -60] }) + theierePiece(246, 392, 0.9)
  + [[548, 268], [640, 244]].map(([x, y]) => cercle(x, y + 10, 6, 'fill="#ffe08a"') + trait(`M${x + 5} ${y + 9}V${y - 18}L${x + 16} ${y - 12}`, '#ffe08a', 3)).join('');

SCENES.poonch = () => ciel([[0, '#4a6f8a'], [0.5, '#a9c0b8'], [0.8, '#f0d9a0'], [1, '#e8b878']]) + pic(200, 320, 460, 250, 7, { clair: '#9fb6bd', sombre: '#6d8a97' }) + pic(620, 320, 520, 280, 13, { clair: '#93adb6', sombre: '#5f7f8e' }) + fumee(108, 268, 0.9, '#5a4a48', 0.7) + fumee(690, 250, 0.7, '#5a4a48', 0.6)
  + terrain(276, 40, 51, '#7a6a44') + repete(12, i => sapin(20 + i * 70 + bruit(i) * 30, 300 + bruit(i + 20) * 18, 58 + bruit(i + 40) * 24, '#2f5a48', '#1c3d32')) + terrain(312, 22, 61, '#93803f')
  + lueur(700, 296, 30, '#ff8a2a', 1) + lueur(96, 290, 30, '#ff8a2a', 1)
  /* la rivière et le pont démonté */
  + poly([[-20, 350], [820, 330], [820, 460], [-20, 460]], 'fill="#3f7f8a"') + repete(16, i => trait(`M${bruit(i + 21) * 800} ${352 + bruit(i + 61) * 90}h${24 + bruit(i + 101) * 40}`, '#bfe3df', 2.4, 'opacity=".6"'))
  + poly([[-20, 350], [250, 344], [296, 372], [250, 402], [-20, 418]], 'fill="#a58f4c"') + poly([[820, 330], [560, 340], [520, 366], [560, 398], [820, 420]], 'fill="#a58f4c"') + [250, 262].map((x, i) => rect(x, 300 + i * 6, 9, 74, 'fill="#5a3820"')).join('') + [552, 566].map((x, i) => rect(x, 300 + i * 6, 9, 74, 'fill="#5a3820"')).join('')
  /* les planches, rangées par ordre de taille */
  + repete(8, i => rect(44 + i * 7, 392 - i * 9, 190 - i * 14, 8, `fill="${i % 2 ? '#a9713f' : '#8a5a30'}"`)) + repete(8, i => rect(44 + i * 7, 392 - i * 9, 190 - i * 14, 2.4, 'fill="#d9a566"'))
  + arhamP({ x: 330, y: 432, k: 1.72, bg: [-34, -48], bd: [32, -60] }) + rect(276, 340, 116, 9, 'fill="#a9713f"') + rect(276, 340, 116, 3, 'fill="#d9a566"') + ell(334, 426, 52, 9, 'fill="#3f7f8a"') + ell(334, 424, 40, 4, 'fill="#bfe3df" opacity=".6"')
  /* le capitaine Tariq et ses hommes */
  + perso({ x: 640, y: 398, k: 1.42, c: '#7d8a5a', bas: '#626d45', coiffe: 'pakol', cc: '#8a7a5a', bd: [30, -52], bg: [8, -88], plus: `<g fill="none" stroke="#1c1c1c" stroke-width="1.3">${cercle(-4, -92, 3.6, '')}${cercle(4.6, -92, 3.6, '')}</g>` }) + repete(4, i => perso({ x: 700 + i * 30, y: 388 - i * 6, k: 1.12 - i * 0.05, c: ['#b9a06a', '#8a7a5a', '#c9b288', '#7b94a8'][i], coiffe: i % 2 ? 'turban' : 'pakol', cc: ['#cbb489', '#f8f2df', '#7b6a4a', '#d8c493'][i], barbe: '#2a1a10', fusil: '18 -20L26 -112' }))
  + yusuf({ x: 590, y: 402, k: 0.98, bg: [-28, -58] }) + theierePiece(546, 356, 0.86);

SCENES.domel = () => {
  const mur = (x, l, c1, c2) => rect(x, -10, l, 400, `fill="${c1}"`) + repete(22, i => rect(x + bruit(i + x) * (l - 40), 10 + bruit(i + x + 40) * 350, 34, 12, `fill="${c2}" opacity=".5"`));
  return ciel([[0, '#2a1c2e'], [0.6, '#8a4038'], [1, '#d9783f']]) + pic(400, 330, 420, 220, 77, { clair: '#5a3a4a', sombre: '#3a2638' }) + fumee(386, 262, 1.5, '#2a1a1e', 0.75) + fumee(460, 240, 1.2, '#3a2226', 0.6) + lueur(400, 300, 260, '#ff9a4a', 0.8)
    + mur(-10, 250, '#5a4034', '#6d5040') + mur(560, 260, '#6b4c3c', '#7d5c48') + poly([[240, -10], [300, 60], [300, 330], [240, 390]], 'fill="#3a2822"') + poly([[560, -10], [500, 60], [500, 330], [560, 390]], 'fill="#46302a"') + rect(-10, 372, 820, 90, 'fill="#4a352c"') + poly([[300, 330], [500, 330], [640, 460], [160, 460]], 'fill="#6b4c3a"')
    /* la porte bleue */
    + rect(588, 148, 168, 230, 'fill="#c9b08a"') + rect(604, 166, 136, 212, 'fill="#2F62C4"') + rect(672, 166, 68, 212, 'fill="#244f9f"') + rect(670, 166, 4, 212, 'fill="#173567"') + repete(3, i => rect(614, 180 + i * 64, 48, 50, 'fill="none" stroke="#1c3f8a" stroke-width="3"') + rect(682, 180 + i * 64, 48, 50, 'fill="none" stroke="#1a3870" stroke-width="3"')) + rect(620, 96, 104, 40, 'fill="#f4efe2"') + rect(666, 103, 11, 26, 'fill="#d3321c"') + rect(658, 110.500, 27, 11, 'fill="#d3321c"') + lueur(672, 60, 120, '#ffd27a', 0.7) + lanterne(672, 60, 1.2)
    /* l'infirmière, derrière */
    + poly([[604, 166], [622, 172], [622, 372], [604, 378]], 'fill="#ffe0a0"')
    /* le pillage, au loin et devant : des ombres et des sacs */
    + [[126, 420, 1.62, 0], [214, 404, 1.4, 1], [296, 384, 1.12, 0], [356, 366, 0.86, 1]].map(([x, y, k, m], i) => perso({ x, y, k, c: ['#3a2a26', '#45322c', '#4d3830', '#5a4238'][i], bas: '#2c1f1c', peau: '#5a3826', coiffe: i % 2 ? 'pakol' : 'turban', cc: ['#5a4840', '#6d584c', '#6d584c', '#7d6656'][i], barbe: '#1a100c', miroir: m, bg: [-26, -88], fusil: m ? undefined : '20 -16L34 -110' }) + `<g ${pose(x - 34 * k, y - 78 * k, k)}>${trace('M-22 24C-34 0 -18 -26 -2 -26C18 -28 32 0 20 24C8 32 -12 32 -22 24Z', 'fill="#8a6a44"')}${trace('M-2 -26C18 -28 32 0 20 24C14 28 8 30 2 30C16 4 10 -16 -2 -26Z', 'fill="#5d4428"')}${trait('M-10 -24L-14 -34M0 -26L2 -36', '#5d4428', 4)}</g>`).join('')
    + rect(420, 414, 70, 9, 'rx="4" fill="#E4431F" transform="rotate(-8 450 418)"') + rect(420, 414, 70, 3, 'rx="1.500" fill="#F5B21B" transform="rotate(-8 450 418)"')
    /* Arham devant la porte */
    + ell(610, 432, 90, 10, 'fill="#2c1f1a" opacity=".6"') + sabre(538, 322, 1.02, -26) + arhamP({ x: 616, y: 432, k: 1.95, bg: [-36, -48], bd: [40, -76] });
};

SCENES.escouade = () => {
  const sold = (x, y, k, o = {}) => soldat({ x, y, k, c: '#7f7c5c', bas: '#625f46', ...o });
  return ciel([[0, '#04101f'], [0.6, '#123248'], [1, '#2a5a6d']]) + astres(60, 170, 210) + croissant(118, 62, 22) + pic(240, 330, 560, 230, 87, { ...NEIGE_NUIT, part: 0.4 }) + pic(640, 330, 560, 270, 97, { ...NEIGE_NUIT, part: 0.4 }) + terrain(300, 36, 71, '#7fa6b8')
    + repete(12, i => { const x = 10 + i * 72 + bruit(i + 3) * 26; return sapin(x, 322 + bruit(i + 33) * 20, 96 + bruit(i + 66) * 60, '#1d4a4e', '#0f2f38'); })
    + poly([...crete(-20, 820, 334, 22, 81, 6), [820, 460], [-20, 460]], 'fill="#d9eaf0"') + poly([...crete(-20, 820, 384, 16, 83, 6), [820, 460], [-20, 460]], 'fill="#eef7f9"')
    /* la cabane */
    + rect(640, 238, 150, 112, 'fill="#5a3a22"') + repete(7, i => rect(640, 240 + i * 16, 150, 3, 'fill="#3a2415"')) + poly([[624, 244], [715, 186], [806, 244]], 'fill="#e9f4f7"') + poly([[715, 186], [806, 244], [715, 244]], 'fill="#b9d3dd"') + rect(664, 272, 32, 30, 'fill="#ffce6b"') + rect(722, 272, 40, 78, 'fill="#2a1a10"') + rect(764, 168, 14, 44, 'fill="#4a3a34"') + fumee(771, 168, 0.6, '#dfeaee', 0.6) + lueur(680, 288, 90, '#ffce6b', 0.8) + yusuf({ x: 742, y: 350, k: 0.62, bd: [14, -50], bg: [-14, -50] }) + theierePiece(742, 324, 0.45)
    /* la clochette, sur sa branche */
    + trait('M150 246Q250 208 322 262', '#cfe3ea', 1.4) + lueur(150, 252, 40, '#ffe08a', 0.9) + cloche(150, 258, 0.36) + repete(3, i => trait(`M${172 + i * 9} ${246 - i * 3}q7 9 0 18`, '#ffe9a8', 2))
    /* l'escouade */
    + sold(66, 368, 0.86, { bg: [0, -56], bd: [0, -56] }) + sold(94, 370, 0.86, { bg: [0, -56], bd: [0, -56], miroir: true }) + trait('M46 316H114M46 326H114', '#d8c493', 3) + [[196, 420], [252, 434], [322, 430]].map(([x, y], i) => sold(x, y, 1.12, { bg: [-28, -104], bd: [28, -104] }) + ell(x, y - 22, 44, 20, 'fill="#eef7f9"') + rect(x - 44, y - 22, 88, 40, 'fill="#eef7f9"')).join('')
    + `<g ${pose(560, 420, 1.1, -78)}>${soldat({ x: 0, y: 0, k: 1, c: '#7f7c5c', bas: '#625f46' })}</g>` + repete(3, i => { const x = 590 + i * 46, y = 428 - i * 5; return sold(x, y, 1.06, { bg: [-30, -92], bd: [30, -62], angle: 6 + i * 4, miroir: true }) + trait(`M${x - 42} ${y - 34}L${x - 20} ${y - 66}`, '#6b4426', 7) + trait(`M${x - 18} ${y - 70}L${x - 14} ${y - 76}`, '#8fa19f', 4); })
    /* Arham, pieds nus */
    + ell(446, 432, 66, 8, 'fill="#9dbfcc"') + trait('M362 322A128 128 0 0 1 560 250', '#f4fbfc', 5, 'opacity=".75"') + trait('M376 316A112 112 0 0 1 548 262', '#f4fbfc', 2, 'opacity=".6"') + sabre(530, 281, 1.02, 48) + arhamP({ x: 446, y: 430, k: 1.86, bd: [38, -74], bg: [-32, -58], plus: rect(-15, -5, 13, 7, 'rx="3" fill="#a8673e"') + rect(2, -5, 13, 7, 'rx="3" fill="#a8673e"') }) + repete(3, i => cercle(418 + i * 4, 436 + i * 3, 3, 'fill="#c22a1c"')) + flocons(70, 230, 2.2);
};

SCENES.geant = () => {
  const petit = (x, y, m) => soldat({ x, y, k: 0.44, c: '#7f7c5c', miroir: m, fusil: '18 -60L44 -80' });
  return ciel([[0, '#24506a'], [0.5, '#7fb0bd'], [0.82, '#fbe3a8'], [1, '#f4b878']]) + lueur(560, 260, 320, '#fff0c0', 0.8) + pic(90, 372, 420, 250, 107, { clair: '#8fb6c4', sombre: '#5a8a9c', neige: '#fff', neigeOmbre: '#cfe3ea' }) + pic(740, 372, 460, 300, 117, { clair: '#8fb6c4', sombre: '#4f8092', neige: '#fff', neigeOmbre: '#cfe3ea' })
    /* la crête aux onze chapeaux */
    + poly([[-20, 460], [-20, 322], [120, 306], [260, 330], [420, 344], [600, 392], [820, 420], [820, 460]], 'fill="#3a5a48"') + poly([[-20, 322], [120, 306], [260, 330], [420, 344], [600, 392], [820, 420], [820, 432], [596, 406], [416, 358], [258, 344], [120, 320], [-20, 336]], 'fill="#e6f1f2"')
    + repete(11, i => { const x = 6 + i * 27, y = 322 - Math.sin(Math.min(1, x / 240) * Math.PI) * 14 + (x > 120 ? (x - 120) * 0.05 : 0); return `<g ${pose(x, y, 0.9)}>${trait('M0 6V-30', '#4a2f1d', 3)}${i % 3 === 0 ? trace('M-13 -28C-17 -46 17 -46 13 -28C5 -33 -5 -33 -13 -28Z', 'fill="#f8f2df"') : i % 3 === 1 ? ell(0, -31, 13, 4.500, 'fill="#8a7a5a"') + ell(0, -36, 9, 4, 'fill="#a5946c"') : trace('M-15 -28C-10 -31 -10 -41 0 -41C10 -41 10 -31 15 -28C8 -26 -8 -26 -15 -28Z', 'fill="#5d6339"')}</g>`; })
    + sapin(40, 440, 100, '#1d4a3c', '#0f2f28') + sapin(150, 456, 120, '#1d4a3c', '#0f2f28')
    /* Arham crie la météo */
    + `<g ${pose(352, 442, 0.98)}>${dessinerArham({ main: [-79, -200] })}</g>` + trait('M275 14V442', '#4a2f1d', 9) + trait('M278 14V442', '#8a5c36', 3) + cercle(276, 10, 7, 'fill="#c99427"') + drapeauVent(280, 18, 146, { phase: 2.2, amp: 0.05 })
    + `<g>${trace('M452 84C452 62 470 52 492 52H704C728 52 744 64 744 86V134C744 156 728 168 704 168H520C500 184 474 190 452 188C466 178 474 170 472 160C458 154 452 146 452 134Z', 'fill="#fffaf0"')}${trait('M492 88q12 -12 24 0t24 0', '#2F62C4', 5)}${trait('M488 108q12 -12 24 0t24 0', '#17A8A6', 5)}${nuage(622, 108, 0.6, '#8fb0c4')}${repete(3, i => `<g ${pose(600 + i * 24, 132, 1)}>${trait('M-6 0H6M-3 -5L3 5M3 -5L-3 5', '#2F62C4', 2)}</g>`)}${trait('M700 82V140M690 130L700 142L710 130', '#E4431F', 5)}</g>`
    /* en face, on écoute */
    + rect(640, 398, 170, 60, 'fill="#4a3a2a"') + repete(6, i => ell(652 + i * 32, 402, 20, 9, `fill="${i % 2 ? '#c9b288' : '#b39a6c'}"`)) + petit(668, 404, true) + petit(706, 404, true) + petit(748, 404, true) + petit(786, 406, true) + repete(6, i => ell(640 + i * 34, 414, 21, 10, `fill="${i % 2 ? '#b39a6c' : '#d8c493'}"`)) + flocons(26, 250, 1.8);
};

SCENES.tempete = () => {
  const vent = repete(46, i => { const x = bruit(i + 7) * 900 - 60, y = bruit(i + 57) * 450, l = 50 + bruit(i + 107) * 130; return trait(`M${r1(x)} ${r1(y)}q${r1(l / 2)} ${r1(-10 - bruit(i) * 8)} ${r1(l)} ${r1(4 - bruit(i + 5) * 22)}`, '#fff', 1.4 + bruit(i + 150) * 2.4, `opacity="${r1(0.18 + bruit(i + 200) * 0.4)}"`); });
  return ciel([[0, '#4a6a80'], [0.5, '#8fb0c0'], [1, '#d5e6ec']]) + pic(620, 330, 620, 300, 127, { clair: '#8fb0c0', sombre: '#6d92a6', neige: '#dceaf0', neigeOmbre: '#b0cad6' }) + pic(160, 340, 520, 200, 137, { clair: '#86a9ba', sombre: '#6a8ea2' }) + `<g opacity=".55">${rect(0, 0, 800, 450, 'fill="#a9c4d0"')}</g>`
    + poly([...crete(-20, 820, 300, 40, 141, 6), [820, 460], [-20, 460]], 'fill="#c3d9e2"')
    /* la file encordée */
    + trait('M786 262Q640 286 520 300T262 344', '#7c5a34', 3) + repete(9, i => { const u = i / 8, x = 776 - u * 440, y = 296 + u * 58, k = 0.42 + u * 0.56; return perso({ x, y, k, c: ['#8a7a5a', '#6d7f7c', '#8a5a44', '#5a6a80'][i % 4], bas: '#4a4438', coiffe: ['pakol', 'dupatta', 'turban'][i % 3], cc: ['#6b5a40', '#a8443a', '#d8c493'][i % 3], barbe: i % 3 === 1 ? '' : '#cfdde2', angle: -9, chale: ['#5a3a24', '#7c3a2c', '#3f5a4a'][i % 3], plus: trace('M-12 -76C-34 -76 -38 -46 -30 -36L-16 -40Z', 'fill="#7c5a34"') }); })
    + `<g opacity=".34">${rect(0, 0, 800, 450, 'fill="#d5e6ec"')}</g>` + poly([...crete(-20, 820, 374, 22, 151, 6), [820, 460], [-20, 460]], 'fill="#e6f1f5"')
    /* Arham ferme la marche */
    + trait('M160 340Q220 356 262 344', '#7c5a34', 4) + lueur(196, 352, 84, '#ffe08a', 1) + arhamP({ x: 128, y: 434, k: 1.92, angle: 9, bg: [-22, -52], bd: [36, -42] }) + cloche(202, 356, 0.82) + repete(3, i => trait(`M${230 + i * 13} ${336 - i * 5}q11 16 0 32`, '#fff0b8', 3.4 - i * 0.6)) + poly([...crete(-20, 820, 430, 14, 161, 6), [820, 460], [-20, 460]], 'fill="#fff"') + vent + flocons(120, 260, 3);
};
