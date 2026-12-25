'use strict';
/* Arham, dessiné une fois pour toutes, tel qu'on le voit dans les films : manteau noir, écharpe verte, dégradé et baskets.
   Debout au pied de la hampe, une main sur la corde, l'autre sur le sabre. L'origine est entre ses pieds, il mesure
   300 unités, la lumière vient de la droite et le vent de la gauche. */

const A = {
  peau: '#A8673E', peauO: '#7C4426', peauC: '#CB8A58', poil: '#120D0B', poilC: '#3B302B',
  noir: '#22282D', noirO: '#13171A', noirC: '#39434A', noirL: '#66757D', pant: '#1A1F23', pantO: '#0F1214', pantC: '#30393F',
  vert: '#0E8A4C', vertO: '#07592F', vertC: '#35B774', filet: '#2BD583', argent: '#DCE6E8', argentO: '#8A989D', semelle: '#F6F4EC', semelleO: '#C3C7C0',
  cuir: '#1A1D20', or: '#EDB83F', acier: '#8FA3A3', acierC: '#E6F0EE', acierO: '#51625F'
};

/** Coude d'un bras plié, par la loi des cosinus. */
function coude([x0, y0], [x1, y1], a, b, sens) {
  const d = Math.min(Math.hypot(x1 - x0, y1 - y0), a + b - 0.01), base = Math.atan2(y1 - y0, x1 - x0);
  const ang = Math.acos(Math.max(-1, Math.min(1, (a * a + d * d - b * b) / (2 * a * d))));
  return [x0 + a * Math.cos(base + sens * ang), y0 + a * Math.sin(base + sens * ang)];
}

/** Tracés du bras qui tire la corde ; `main` = position de la main. */
function brasCorde(main) {
  const ep = [-41, -221], c = coude(ep, main, 47, 47, -1);
  const m = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  const f = p => r1(p[0]) + ' ' + r1(p[1]);
  return {
    haut: `M${f(ep)}L${f(c)}`, avant: `M${f(c)}L${f(m(c, main, 0.62))}`, peau: `M${f(m(c, main, 0.7))}L${f(m(c, main, 0.94))}`, main,
    luisant: `M${f([ep[0] + 1, ep[1] - 5])}L${f([c[0] + 6, c[1] - 6])}`, filet: `M${f(m(c, main, 0.72))}L${f(m(c, main, 0.76))}`
  };
}

function dessinerArham({ main = [-79, -276] } = {}) {
  const b = brasCorde(main), l = (d, c, w, plus = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${plus}/>`;
  /** Une boucle de sangle en métal. */
  const boucle = (x, y, L, H, a = 0) => `<g transform="translate(${x} ${y}) rotate(${a})">${rect(-L / 2, -H / 2, L, H, `rx="2.2" fill="${A.argent}"`)}${rect(-L / 2 + 2.6, -H / 2 + 2.6, L - 5.2, H - 5.2, `rx="1" fill="${A.noirO}"`)}${rect(-1.1, -H / 2 + 1.5, 2.2, H - 3, `fill="${A.argent}"`)}</g>`;
  const chaussure = s => `<g transform="scale(${s} 1)">
    ${trace('M17 -33L47 -33C48 -27 49 -23 52 -20C59 -17 65 -15 67 -8L13 -8C13 -17 15 -25 17 -33Z', `fill="${A.noirO}"`)}
    ${trace(s > 0 ? 'M40 -33L47 -33C48 -27 49 -23 52 -20C59 -17 65 -15 67 -8L52 -8C50 -15 42 -20 40 -33Z' : 'M17 -33L25 -33C22 -24 22 -16 23 -8L13 -8C13 -17 15 -25 17 -33Z', `fill="${A.noirC}"`)}
    ${l('M34 -29L46 -27M36 -24L48 -21.5M41 -19.5L52 -16.5', A.semelle, 1.9)}
    ${trace('M12 -9L67 -9C71 -6 71 -1 67 1L15 1C11 1 10 -5 12 -9Z', `fill="${s > 0 ? A.semelle : A.semelleO}"`)}${l('M14 -4.2L68 -4.2', A.vert, 2.2)}
  </g>`;
  return `
<g class="a-chale">
  ${trace('M22 -240C50 -252 72 -226 100 -234C128 -242 148 -226 178 -238C184 -228 180 -218 184 -208C156 -196 132 -212 106 -204C78 -196 54 -216 24 -214Z', `fill="${A.vertO}"`)}
  ${trace('M22 -240C50 -252 72 -226 100 -234C128 -242 148 -226 178 -238L181 -228C152 -216 130 -231 104 -223C76 -215 52 -238 23 -229Z', `fill="${A.vert}"`)}
  ${l('M30 -241C52 -247 72 -224 100 -231C122 -237 138 -228 156 -229', A.vertC, 2.6)}
  ${trace('M150 -231C160 -230 168 -234 172 -236L177 -206C172 -204 164 -202 156 -203Z', `fill="${A.semelle}"`)}${trace('M154 -231C158 -231 163 -232 167 -234L172 -205C168 -203 164 -203 160 -203Z', `fill="${A.or}"`)}
  ${l('M178 -237L190 -240M180 -230L193 -232M181 -223L194 -223M182 -216L194 -214M183 -209L193 -205', A.vert, 2.4)}
</g>
<g class="a-pan">
  ${trace('M-46 -164L48 -164C58 -128 76 -100 98 -74C89 -67 82 -69 74 -60C64 -64 56 -53 44 -47C24 -52 -2 -50 -22 -47C-36 -44 -50 -46 -62 -50C-60 -92 -54 -130 -46 -164Z', `fill="${A.pantO}"`)}
</g>
<g class="a-corps">
  ${trace('M-46 -140C-57 -108 -56 -74 -49 -46C-49 -38 -48 -32 -47 -27L-17 -27C-15 -46 -8 -74 0 -104Z', `fill="${A.pantO}"`)}
  ${trace('M46 -140C58 -108 60 -74 53 -46C52 -38 50 -32 48 -27L18 -27C14 -48 8 -74 0 -104Z', `fill="${A.pant}"`)}
  ${trace('M38 -128C54 -104 59 -74 53 -46C52 -38 50 -32 48 -27L41 -27C46 -58 46 -92 38 -128Z', `fill="${A.pantC}"`)}
  ${l('M20 -36C28 -33 40 -33 50 -37M-47 -36C-38 -32 -26 -33 -18 -37M19 -44C26 -41 32 -41 38 -43', A.noirO, 2)}
  ${chaussure(-1)}${chaussure(1)}
  <!-- le manteau, ouvert sous la ceinture -->
  ${trace('M-49 -166C-56 -130 -64 -92 -66 -54C-54 -47 -40 -46 -27 -50C-22 -88 -14 -122 -4 -154Z', `fill="${A.noirO}"`)}
  ${trace('M-30 -160C-36 -124 -42 -84 -43 -47C-37 -47 -32 -48 -27 -50C-22 -88 -14 -122 -4 -154Z', `fill="${A.noir}"`)}
  ${l('M-5 -152C-15 -120 -23 -88 -28 -50', A.filet, 2.2)}
  ${trace('M49 -166C56 -132 72 -102 92 -76C84 -69 76 -68 67 -58C54 -62 43 -62 32 -58C24 -92 14 -126 8 -154Z', `fill="${A.noir}"`)}
  ${trace('M49 -166C56 -132 72 -102 92 -76C87 -73 83 -71 79 -67C62 -96 46 -126 38 -160Z', `fill="${A.noirC}"`)}
  ${l('M9 -152C15 -124 25 -92 33 -59', A.filet, 2.2)}
  ${l('M50 -160C58 -130 73 -101 91 -77', A.noirL, 2)}
  <!-- le buste -->
  ${trace('M-53 -220C-46 -237 -24 -245 0 -245C24 -245 46 -237 53 -220C55 -198 49 -180 50 -158L-50 -158C-49 -180 -55 -198 -53 -220Z', `fill="${A.noir}"`)}
  ${trace('M-53 -220C-46 -237 -24 -245 -8 -245C-16 -214 -18 -186 -16 -158L-50 -158C-49 -180 -55 -198 -53 -220Z', `fill="${A.noirO}"`)}
  ${trace('M34 -240C44 -236 50 -230 53 -220C55 -198 49 -180 50 -158L40 -158C42 -186 44 -214 34 -240Z', `fill="${A.noirC}"`)}
  ${l('M1 -216L1 -166', A.argentO, 1.8, 'stroke-dasharray="2.4 1.8"')}
  ${l('M-44 -231C-30 -204 -8 -182 22 -166', A.noirO, 9)}${l('M-42 -234C-28 -207 -6 -186 26 -169', A.noirL, 1.3, 'opacity=".7"')}${boucle(-21, -199, 13, 11, 46)}
  ${trace('M-51 -170C-20 -163 20 -163 51 -170L51 -153C20 -146 -20 -146 -51 -153Z', 'fill="#0B0E10"')}
  ${trace('M6 -164.8C24 -165 38 -167 51 -170L51 -166C36 -162.5 22 -161 6 -161Z', `fill="${A.noirL}"`)}
  ${boucle(0, -156.5, 22, 17)}
  ${trace('M-44 -160L-22 -157L-23 -134C-30 -133 -38 -134 -45 -136Z', `fill="${A.noirO}"`)}${trace('M-45 -161L-21 -158L-21.5 -149C-30 -149 -38 -150 -45 -152Z', `fill="${A.noirC}"`)}${cercle(-33, -152.5, 1.9, `fill="${A.filet}"`)}
</g>
<g class="a-tete">
  ${trace('M-13 -262L13 -262L16 -238L-16 -238Z', `fill="${A.peauO}"`)}
  <ellipse cx="-21.5" cy="-279" rx="4" ry="6.5" fill="${A.peauO}"/><ellipse cx="21.5" cy="-279" rx="4" ry="6.5" fill="${A.peau}"/>
  ${trace('M-20 -315C-23 -276 -18 -254 -9 -245C-4 -241 4 -241 9 -245C18 -254 23 -276 20 -315Z', `fill="${A.peau}"`)}
  ${trace('M6 -315L20 -315C23 -276 18 -254 9 -245C12 -260 9 -276 6 -315Z', `fill="${A.peauC}" opacity=".7"`)}
  <!-- la barbe, courte et nette -->
  ${trace('M-21.5 -284C-21.5 -262 -15 -249 -8 -243C-3 -240 3 -240 8 -243C15 -249 21.5 -262 21.5 -284C20 -276 17 -270 11 -267C4 -269 -4 -269 -11 -267C-17 -270 -20 -276 -21.5 -284Z', `fill="${A.poil}"`)}
  ${trace('M11 -267C17 -270 20 -276 21.5 -284C21.500 -262 15 -249 8 -243C13 -251 14 -260 11 -267Z', `fill="${A.poilC}" opacity=".75"`)}
  ${trace('M-6.5 -259.5C-2.5 -262 3 -262 7 -260C3.500 -255.5 -3 -255.5 -6.5 -259.5Z', 'fill="#9A5A42"')}${l('M-6.5 -259.5C-2 -258.3 3 -258.6 7 -260', '#4d2417', 1.1)}
  ${trace('M-1.5 -285C-1 -277 -4.5 -272 -5 -269.5C-2 -267 3 -267 5.5 -269.5C4.500 -273 2 -278 2.5 -285Z', `fill="${A.peauO}" opacity=".7"`)}
  ${trace('M2.500 -285C2 -278 4.5 -273 5.5 -269.5C4 -268 2.5 -268 1 -268.5C2 -273 1 -279 1 -285Z', `fill="${A.peauC}"`)}
  ${trace('M-16 -281.5C-12.5 -284.5 -7.5 -284 -4.5 -280.5C-8 -278.5 -12.5 -278.5 -16 -281.5Z', 'fill="#F3E7D2"')}${trace('M5 -280.5C8 -284 13 -284.5 16.5 -281.5C13 -278.5 8.5 -278.5 5 -280.5Z', 'fill="#F3E7D2"')}
  ${cercle(-9.6, -281.5, 2.4, `fill="${A.poil}"`)}${cercle(10.2, -281.5, 2.4, `fill="${A.poil}"`)}
  ${l('M-16.5 -281.5C-12.5 -285 -7.5 -284.5 -4 -280.5M4.500 -280.5C8 -284.5 13 -285 17 -281.5', A.poil, 1.3)}
  ${trace('M-18.5 -286C-15 -291.5 -8 -291 -3.5 -286C-8.5 -287.5 -13.5 -287.5 -18.5 -286Z', `fill="${A.poil}"`)}${trace('M19 -286C15.500 -291.5 8.5 -291 4 -286C9 -287.5 14 -287.5 19 -286Z', `fill="${A.poil}"`)}
  <!-- le dégradé, puis les boucles du dessus -->
  ${[[-283, .32], [-290, .42], [-297, .6]].map(([y, a]) => [-1, 1].map(k => trace(`M${k * 20.4} -312L${k * 21.6} ${y}L${k * 17.6} ${y - 4}C${k * 17.8} -300 ${k * 16.6} -306 ${k * 13} -312Z`, `fill="${A.poil}" opacity="${a}"`)).join('')).join('')}
  ${trace('M-21 -304C-27 -310 -26 -320 -21 -323C-22 -331 -12 -335 -7 -332C-3 -338 7 -338 10 -333C17 -336 25 -329 23 -322C28 -317 26 -308 21 -304C18 -308 14 -306 11 -309C7 -305 2 -306 0 -309C-3 -305 -9 -305 -11 -309C-14 -306 -18 -308 -21 -304Z', `fill="${A.poil}"`)}
  ${l('M8 -329C12 -330 16 -328 17 -324M-4 -331C0 -333 4 -331 5 -327M-16 -326C-13 -329 -9 -328 -8 -324M14 -319C18 -320 21 -317 21 -313M2 -320C6 -322 10 -319 10 -315M-12 -318C-8 -320 -4 -318 -4 -314', A.poilC, 1.8)}
</g>
<g class="a-echarpe">
  ${trace('M-33 -240C-38 -254 -28 -258 -20 -252C-8 -243 8 -243 20 -252C28 -258 39 -254 35 -240C32 -226 18 -216 1 -216C-16 -216 -30 -226 -33 -240Z', `fill="${A.vert}"`)}
  ${trace('M-33 -240C-38 -254 -28 -258 -20 -252C-14 -247 -8 -245 -4 -244.5C-14 -238 -18 -226 -14 -218C-24 -222 -31 -231 -33 -240Z', `fill="${A.vertO}"`)}
  ${l('M-26 -250C-14 -236 14 -234 30 -247M-30 -240C-14 -225 16 -224 33 -238', A.vertO, 2.4)}${l('M10 -240C20 -242 28 -247 32 -252M12 -229C22 -231 30 -236 34 -242', A.vertC, 2.2)}
  ${trace('M8 -222C16 -226 28 -226 33 -221C36 -200 36 -180 39 -158L14 -155C13 -178 12 -200 8 -222Z', `fill="${A.vert}"`)}
  ${trace('M8 -222C11 -224 14 -225 17 -225C20 -200 21 -178 22 -156L14 -155C13 -178 12 -200 8 -222Z', `fill="${A.vertO}"`)}
  ${l('M28 -221C31 -200 32 -188 33 -178', A.vertC, 2)}
  ${trace('M13.400 -174L36.600 -177L38 -166L14 -163Z', `fill="${A.semelle}"`)}${trace('M13.600 -171L37 -174L37.700 -169L13.800 -166Z', `fill="${A.or}"`)}
  ${l('M15 -154L14 -147M20 -155L20 -147M25.500 -155L26 -148M31 -156L32 -149M37 -157L39 -150', A.vert, 2.2)}
  ${trace('M4 -228C10 -236 26 -237 33 -230C36 -222 30 -214 21 -214C12 -213 3 -219 4 -228Z', `fill="${A.vert}"`)}${l('M10 -231C17 -234 26 -233 30 -228M9 -222C14 -217 24 -216 29 -219', A.vertO, 1.8)}${l('M16 -234C22 -235 28 -233 31 -229', A.vertC, 1.8)}
</g>
<g class="a-sabre">
  ${trace('M60 -140L73 -140C77 -96 76 -46 68 2C62 -42 60 -92 60 -140Z', `fill="${A.acier}"`)}
  ${trace('M67.500 -140L73 -140C77 -96 76 -46 68 2C71 -46 70 -92 67.5 -140Z', `fill="${A.acierC}"`)}
  ${l('M64 -132C64 -96 65 -62 68 -30', A.acierO, 1.2)}
  ${trace('M48 -146C56 -141 77 -141 85 -146L85 -138C77 -134 56 -134 48 -138Z', `fill="${A.argent}"`)}${trace('M48 -142C56 -137 77 -137 85 -142L85 -138C77 -134 56 -134 48 -138Z', `fill="${A.argentO}"`)}
  ${cercle(48, -142, 3.6, `fill="${A.argentO}"`)}${cercle(85, -142, 3.6, `fill="${A.argent}"`)}
  ${rect(62, -170, 9, 27, `rx="2.5" fill="${A.noirO}"`)}<ellipse cx="66.5" cy="-172" rx="9" ry="4.5" fill="${A.argent}"/><ellipse cx="66.5" cy="-170.5" rx="9" ry="3" fill="${A.argentO}"/>${cercle(66.5, -176, 2.6, `fill="${A.argent}"`)}
  ${l('M84 -139C92 -132 88 -122 94 -114', A.filet, 1.8)}${l('M94 -114L91 -103M94 -114L96 -103M94 -114L101 -105', A.vert, 2.2)}
</g>
<g class="a-bras2">
  ${l('M43 -218L80 -188', A.noir, 28)}${l('M52 -225L86 -195', A.noirC, 9)}${l('M57 -229L90 -199', A.noirL, 2)}
  <g transform="translate(62 -205) rotate(-20)">${trace('M4.200 -5.1A6.600 6.6 0 1 0 4.2 5.1A5.400 5.4 0 1 1 4.2 -5.1Z', `fill="${A.filet}"`)}${poly(etoilePts(3.4, 0, 2.9, 5, 0.42, 0.3), `fill="${A.filet}"`)}</g>
  ${l('M80 -188L73 -168', A.noir, 22)}${l('M86 -188L79 -168', A.noirC, 7)}
  ${l('M62 -172L84 -165', A.noirO, 4.5)}${l('M74 -168.5L83 -165.6', A.argent, 2.6)}
  ${trace('M57 -160C57 -169 66 -173 74 -169C82 -166 82 -153 75 -148C67 -144 56 -149 57 -160Z', `fill="${A.cuir}"`)}
  ${l('M59 -161L72 -160M59.500 -155.5L72 -154.5M61.500 -150.5L71 -149.5', A.peau, 4.2)}${l('M60 -158.2L73 -157.2M61 -152.9L72 -152', A.peauO, 1)}
</g>
<g class="a-bras1">
  <path class="b-haut" d="${b.haut}" fill="none" stroke="${A.noirO}" stroke-width="27" stroke-linecap="round"/>
  <path class="b-luisant" d="${b.luisant}" fill="none" stroke="${A.noir}" stroke-width="10" stroke-linecap="round"/>
  <path class="b-peau" d="${b.peau}" fill="none" stroke="${A.cuir}" stroke-width="15" stroke-linecap="round"/>
  <path class="b-avant" d="${b.avant}" fill="none" stroke="${A.noir}" stroke-width="21" stroke-linecap="round"/>
  <path class="b-filet" d="${b.filet}" fill="none" stroke="${A.filet}" stroke-width="17"/>
  <g class="b-main" transform="translate(${b.main[0]} ${b.main[1]})">${trace('M-8 -7C-4 -11 6 -11 9 -6C12 0 10 8 5 11C-2 13 -9 10 -10 3Z', `fill="${A.cuir}"`)}${l('M-7.5 -5.5L6 -6.5M-8.5 -.5L7.500 -1.5M-7.5 4.5L6.500 4', A.peau, 4.2)}${l('M-8 -3L7 -4M-8 2L7 1.3', A.peauO, 1)}</g>
</g>`;
}

/** Déplace la main sur la corde. */
function bougerBras(racine, main) {
  const b = brasCorde(main);
  const q = c => racine.querySelector(c);
  for (const k of ['haut', 'luisant', 'peau', 'avant', 'filet']) q('.b-' + k).setAttribute('d', b[k]);
  q('.b-main').setAttribute('transform', `translate(${r1(main[0])} ${r1(main[1])})`);
}
