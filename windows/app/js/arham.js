'use strict';
/* Arham, dessiné une fois pour toutes : debout au pied de la hampe, une main sur la corde, l'autre sur le sabre.
   L'origine est entre ses bottes, il mesure 300 unités, la lumière vient de la droite. */

const A = {
  peau: '#A8673E', peauO: '#7C4426', peauC: '#CB8A58', poil: '#1C110B', poilC: '#3D281B',
  tissu: '#D8C493', tissuO: '#A9935F', tissuC: '#EFE1B8', pant: '#C4AE79', pantO: '#8E7A4B',
  chale: '#71422A', chaleO: '#4B2917', chaleC: '#96603A', cuir: '#3A2315', cuirC: '#6A4429', or: '#EDB83F', orO: '#A97A1D',
  turban: '#F8F2DF', turbanO: '#CDBE97', turbanM: '#E6DAB8', acier: '#8FA3A3', acierC: '#DCE8E4', acierO: '#51625F', botte: '#2B190F', botteC: '#5D3C26'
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
  const manche = m(c, main, 0.52);
  return {
    haut: `M${f(ep)}L${f(c)}`, avant: `M${f(c)}L${f(manche)}`, peau: `M${f(manche)}L${f(main)}`, main: main,
    luisant: `M${f([ep[0] + 3, ep[1] - 7])}L${f([c[0] + 5, c[1] - 6])}`
  };
}

function dessinerArham({ main = [-79, -276], corde = true } = {}) {
  const b = brasCorde(main), l = (d, c, w, plus = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${plus}/>`;
  return `
<g class="a-chale">
  ${trace('M-36 -234C0 -246 34 -246 50 -232C78 -238 104 -214 140 -226C132 -206 160 -196 178 -204C166 -180 176 -160 160 -140C146 -152 128 -138 112 -122C100 -132 84 -116 70 -104C62 -118 40 -118 20 -116Z', `fill="${A.chaleO}"`)}
  ${trace('M44 -236C76 -240 104 -217 140 -226C132 -206 160 -196 178 -204C168 -190 168 -178 166 -166C146 -176 128 -168 110 -154C96 -170 74 -178 52 -178Z', `fill="${A.chale}"`)}
  ${trace('M60 -232C84 -230 108 -210 136 -218C130 -206 146 -198 158 -198C138 -196 118 -196 104 -202C90 -212 74 -220 60 -222Z', `fill="${A.chaleC}"`)}
  ${l('M176 -200C167 -180 172 -160 159 -143', COULEURS.vermillon, 3.4)}${l('M170 -196C161 -178 165 -164 153 -148', COULEURS.souci, 2)}
</g>
<g class="a-corps">
  ${trace('M-46 -126C-60 -96 -62 -66 -44 -38L-12 -38C-6 -62 -2 -84 0 -100Z', `fill="${A.pantO}"`)}
  ${trace('M46 -126C62 -96 66 -64 50 -38L18 -38C10 -62 4 -84 0 -100Z', `fill="${A.pant}"`)}
  ${trace('M28 -40C34 -62 40 -80 40 -104C52 -84 56 -60 48 -40Z', `fill="${A.tissuC}" opacity=".45"`)}
  ${trace('M-42 -52L-13 -52L-11 -12C-10 -4 -14 0 -22 0L-50 0C-58 -2 -56 -10 -50 -13L-42 -20Z', `fill="${A.botte}"`)}
  ${trace('M48 -52L19 -52L17 -12C16 -4 20 0 28 0L56 0C64 -2 62 -10 56 -13L48 -20Z', `fill="${A.botte}"`)}
  ${trace('M36 -50L47 -50L47 -20L56 -11C50 -10 42 -10 36 -16Z', `fill="${A.botteC}"`)}
  ${trace('M-22 -50L-14 -50L-13 -16C-16 -12 -20 -12 -23 -14Z', `fill="${A.botteC}" opacity=".7"`)}
  ${trace('M-52 -222C-40 -238 -20 -243 0 -243C20 -243 40 -238 52 -222C52 -200 46 -180 47 -160C52 -136 60 -114 66 -90C44 -80 22 -78 0 -80C-22 -78 -44 -80 -64 -90C-60 -114 -52 -136 -47 -160C-46 -180 -52 -200 -52 -222Z', `fill="${A.tissu}"`)}
  ${trace('M-52 -222C-40 -238 -20 -243 -6 -243C-12 -200 -14 -160 -12 -130C-12 -110 -14 -96 -16 -79C-34 -79 -50 -83 -64 -90C-60 -114 -52 -136 -47 -160C-46 -180 -52 -200 -52 -222Z', `fill="${A.tissuO}" opacity=".62"`)}
  ${trace('M40 -160C46 -136 54 -114 66 -90C58 -86 50 -84 42 -82C42 -108 38 -132 34 -158Z', `fill="${A.tissuC}" opacity=".7"`)}
  ${l('M-30 -148C-34 -126 -38 -108 -42 -90', A.tissuO, 2.2, 'opacity=".8"')}${l('M10 -148C12 -122 12 -104 14 -84', A.tissuO, 2, 'opacity=".6"')}
  ${trace('M-14 -243L0 -214L14 -243L9 -248L-9 -248Z', `fill="${A.peauO}"`)}
  ${trace('M-15 -245L-1 -215L-1 -178L3 -178L3 -215L16 -245L10 -248L1 -224L-9 -248Z', `fill="${A.tissuC}"`)}
  ${cercle(1, -206, 1.6, `fill="${A.or}"`)}${cercle(1, -194, 1.6, `fill="${A.or}"`)}${cercle(1, -183, 1.6, `fill="${A.or}"`)}
  ${trace('M-46 -230L-34 -237L48 -166L44 -152Z', `fill="${A.cuir}"`)}
  ${l('M-38 -233L46 -161', A.cuirC, 1.6, 'stroke-dasharray="3 3"')}
  ${trace('M-49 -168C-20 -161 20 -161 49 -168L49 -150C20 -143 -20 -143 -49 -150Z', `fill="${A.cuir}"`)}
  ${trace('M8 -163.500C24 -163.500 38 -165.500 49 -168L49 -162C36 -159 22 -157.500 8 -157.500Z', `fill="${A.cuirC}"`)}
  ${rect(-9, -165, 18, 18, `rx="3" fill="${A.or}"`)}${rect(-4.500, -160.500, 9, 9, `rx="1.500" fill="${A.cuir}"`)}
  ${rect(-38, -163, 13, 16, `rx="2.500" fill="${A.cuirC}"`)}${rect(24, -163, 13, 16, `rx="2.500" fill="${A.cuirC}"`)}
  <!-- le châle passe sur l'épaule droite et barre la poitrine -->
  ${trace('M16 -244C32 -244 48 -238 56 -224C60 -204 56 -188 52 -176C46 -190 40 -200 28 -210C18 -220 14 -232 16 -244Z', `fill="${A.chale}"`)}
  ${trace('M34 -241C46 -238 54 -230 57 -221C60 -204 57 -190 53 -180C50 -200 44 -220 34 -241Z', `fill="${A.chaleC}"`)}
  ${l('M18 -240C18 -228 24 -216 32 -209C42 -200 48 -190 51 -180', COULEURS.vermillon, 2.6)}
</g>
<g class="a-tete">
  ${trace('M-13 -262L13 -262L15 -242C6 -232 -6 -232 -15 -242Z', `fill="${A.peauO}"`)}
  ${trace('M-22 -300C-24 -266 -17 -250 -9 -243C-4 -239 4 -239 9 -243C17 -250 24 -266 22 -300Z', `fill="${A.peau}"`)}
  ${trace('M4 -300L22 -300C24 -268 18 -252 10 -244C12 -258 8 -272 4 -300Z', `fill="${A.peauC}" opacity=".65"`)}
  ${trace('M-22 -298C-8 -300 8 -300 22 -298L21 -288C8 -293 -8 -293 -21 -288Z', `fill="${A.peauO}" opacity=".55"`)}
  ${trace('M-21 -274C-22 -254 -14 -240 -7 -234C-3 -230 3 -230 7 -234C15 -240 22 -254 21 -274C18 -264 13 -261 8 -261C3 -262 -3 -262 -8 -261C-13 -261 -18 -264 -21 -274Z', `fill="${A.poil}"`)}
  ${trace('M8 -260C13 -261 18 -264 21 -274C21 -256 16 -243 8 -235C10 -243 11 -252 8 -260Z', `fill="${A.poilC}" opacity=".8"`)}
  ${trace('M-6 -254C-2 -251.500 3 -251.500 6.500 -254C3 -249 -3 -249 -6 -254Z', `fill="${A.peauO}"`)}
  ${trace('M0 -263.500C-4 -268 -12 -265 -17 -259.500C-20 -256.500 -26 -257.500 -27 -263C-28 -254 -20 -251 -13 -253C-8 -254 -4 -257 0 -259C4 -257 8 -254 13 -253C20 -251 28 -254 27 -263C26 -257.500 20 -256.500 17 -259.500C12 -265 4 -268 0 -263.500Z', `fill="${A.poil}"`)}
  ${trace('M-1 -282C0 -275 -4 -270 -4.500 -267C-2 -264.500 3 -264.500 5 -267C4 -271 2 -276 2.500 -282Z', `fill="${A.peauO}" opacity=".75"`)}
  ${trace('M2.500 -282C2 -276 4 -271 5 -267C3.500 -265.500 2 -265.500 1 -266C2 -271 1 -276 1 -282Z', `fill="${A.peauC}"`)}
  ${trace('M-15.500 -279C-12 -282 -7 -282 -4.500 -279C-8 -276.500 -12 -276.500 -15.500 -279Z', 'fill="#F3E7D2"')}${trace('M5 -279C8 -282 12.500 -282 16 -279C12.500 -276.500 8 -276.500 5 -279Z', 'fill="#F3E7D2"')}
  ${cercle(-9.600, -279.300, 2.300, `fill="${A.poil}"`)}${cercle(10, -279.300, 2.300, `fill="${A.poil}"`)}
  ${trace('M-18 -282C-14 -288 -7 -287.500 -3.500 -283.500C-8 -285 -13 -284.500 -18 -282Z', `fill="${A.poil}"`)}${trace('M18.500 -282C14.500 -288 7.500 -287.500 4 -283.500C8.500 -285 13.500 -284.500 18.500 -282Z', `fill="${A.poil}"`)}
</g>
<g class="a-turban">
  ${trace('M20 -300C40 -300 48 -284 66 -290C60 -276 72 -264 62 -250C52 -262 34 -264 24 -282Z', `fill="${A.turbanO}"`)}
  ${trace('M22 -300C40 -299 50 -285 66 -290C62 -282 63 -276 65 -270C50 -274 34 -280 25 -290Z', `fill="${A.turban}"`)}
  ${trace('M-6 -322L-18 -348L-9 -344L-3 -352L3 -344L11 -350L10 -340L20 -342L10 -320Z', `fill="${A.turbanM}"`)}
  ${l('M-3 -350L1 -322M10 -347L5 -322M-15 -345L-3 -322', A.turbanO, 1.4)}
  ${trace('M-28 -286C-38 -304 -26 -328 2 -329C32 -329 40 -304 29 -286C14 -296 -12 -296 -28 -286Z', `fill="${A.turban}"`)}
  ${trace('M-28 -286C-38 -304 -26 -326 -4 -329C-18 -318 -24 -304 -18 -291C-22 -290 -25 -288 -28 -286Z', `fill="${A.turbanO}"`)}
  ${trace('M-30 -297C-10 -302 16 -314 28 -318C34 -312 36 -304 34 -297C16 -300 -8 -290 -28 -286C-30 -290 -31 -293 -30 -297Z', `fill="${A.turbanM}"`)}
  ${l('M-31 -300C-10 -304 14 -316 25 -321M-29 -291C-8 -295 14 -304 35 -301M-24 -314C-10 -314 6 -322 14 -327', A.turbanO, 1.5)}
  ${cercle(-2, -303.500, 4, `fill="${COULEURS.vert}"`)}${cercle(-2, -303.500, 5.400, `fill="none" stroke="${A.or}" stroke-width="1.500"`)}
</g>
<g class="a-sabre">
  ${trace('M54 -132L66 -132C68 -90 66 -46 58 -4C54 -44 53 -90 54 -132Z', `fill="${A.acier}"`)}
  ${trace('M61 -132L66 -132C68 -90 66 -46 58 -4C62 -46 62 -90 61 -132Z', `fill="${A.acierC}"`)}
  ${l('M57 -126C57 -90 57 -60 58 -34', A.acierO, 1.2)}
  ${trace('M43 -137C50 -133 70 -133 77 -137L77 -130C70 -127 50 -127 43 -130Z', `fill="${A.or}"`)}
  ${cercle(43, -133.500, 3.600, `fill="${A.orO}"`)}${cercle(77, -133.500, 3.600, `fill="${A.or}"`)}
  ${rect(56, -162, 8, 27, `rx="2.500" fill="${A.cuir}"`)}${cercle(60, -165, 6, `fill="${A.or}"`)}${cercle(61.500, -166.500, 2.200, 'fill="#FFE9A8"')}
</g>
<g class="a-bras2">
  ${l('M43 -219L76 -184', A.chale, 27)}${l('M50 -224L80 -190', A.chaleC, 7)}
  ${l('M76 -184L67 -160', A.tissu, 20)}${l('M80 -182L72 -160', A.tissuC, 6)}
  ${l('M67 -160L62 -152', A.peau, 15)}${trace('M52 -156C52 -164 60 -168 68 -164C75 -161 75 -149 69 -145C61 -141 51 -146 52 -156Z', `fill="${A.peau}"`)}
  ${l('M54 -152L69 -150M54 -157L71 -156', A.peauO, 1.4)}
</g>
<g class="a-bras1">
  <path class="b-haut" d="${b.haut}" fill="none" stroke="${A.tissuO}" stroke-width="26" stroke-linecap="round"/>
  <path class="b-luisant" d="${b.luisant}" fill="none" stroke="${A.tissu}" stroke-width="9" stroke-linecap="round"/>
  <path class="b-peau" d="${b.peau}" fill="none" stroke="${A.peau}" stroke-width="13.500" stroke-linecap="round"/>
  <path class="b-avant" d="${b.avant}" fill="none" stroke="${A.tissu}" stroke-width="20" stroke-linecap="round"/>
  <g class="b-main" transform="translate(${b.main[0]} ${b.main[1]})">${trace('M-8 -7C-4 -11 6 -11 9 -6C12 0 10 8 5 10C-2 12 -9 9 -10 3Z', `fill="${A.peau}"`)}${l('M-8 -4L8 -5M-9 0L9 -1M-8 4L8 4', A.peauO, 1.4)}</g>
</g>`;
}

/** Déplace la main sur la corde. */
function bougerBras(racine, main) {
  const b = brasCorde(main);
  const q = c => racine.querySelector(c);
  for (const k of ['haut', 'luisant', 'peau', 'avant']) q('.b-' + k).setAttribute('d', b[k]);
  q('.b-main').setAttribute('transform', `translate(${r1(main[0])} ${r1(main[1])})`);
}
