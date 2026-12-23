'use strict';
/* Dessine icon.png avec les dessins du jeu : Arham devant le drapeau, dans un médaillon de truck art.
   npm install playwright, puis : node outils/icone.js [sortie.png] */
const path = require('path'), { chromium } = require('playwright');

(async () => {
  const nav = await chromium.launch(), page = await nav.newPage({ viewport: { width: 512, height: 512 } });
  await page.goto('file://' + path.join(__dirname, '..', 'app', 'index.html'));
  await page.evaluate(() => {
    const C = COULEURS, c = 256, etoile = 'M0-1L.2245-.309L.9511-.309L.3633.118L.5878.809L0 .382L-.5878.809L-.3633.118L-.9511-.309L-.2245-.309Z';
    const perles = Array.from({ length: 32 }, (_, k) => { const a = k / 32 * 2 * Math.PI; return `<circle cx="${c + 194 * Math.cos(a)}" cy="${c + 194 * Math.sin(a)}" r="6.5" fill="${k % 2 ? '#fffaf0' : C.souci}"/>`; }).join('');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
      <defs><clipPath id="rond"><circle cx="256" cy="256" r="178"/></clipPath><clipPath id="buste"><circle cx="256" cy="256" r="178"/><rect x="110" width="220" height="190"/></clipPath>
      <radialGradient id="jour" cx=".62" cy=".34" r=".8"><stop offset="0" stop-color="#0b7a40"/><stop offset="1" stop-color="#01411C"/></radialGradient></defs>
      <path d="${rosace(c, c, 250, 16, 0.86)}" fill="${C.rani}"/><path d="${rosace(c, c, 226, 16, 0.9)}" fill="${C.souci}"/>
      <circle cx="256" cy="256" r="204" fill="${C.rani}"/>${perles}
      <circle cx="256" cy="256" r="184" fill="#fffaf0"/>
      <g clip-path="url(#rond)"><rect width="512" height="512" fill="url(#jour)"/><rect width="128" height="512" fill="#fffaf0"/>
        <g transform="translate(352 168) scale(1.06)"><path d="M46.5 34.900A58 58 0 1 1 9.3 -57.300A46.5 46.5 0 1 0 46.5 34.900Z" fill="#fffaf0"/><path d="${etoile}" transform="translate(30 -24) rotate(16) scale(23)" fill="#fffaf0"/></g></g>
      <g clip-path="url(#buste)"><g transform="translate(214 716) scale(2.02)">${dessinerArham({ main: [-58, -130], corde: false })}</g></g></svg>`;
    document.documentElement.style.background = 'transparent';
    document.body.style.cssText = 'display:block;margin:0;background:transparent'; document.body.innerHTML = svg;
  });
  await page.waitForTimeout(300);
  await page.screenshot({ path: process.argv[2] || path.join(__dirname, '..', 'icon.png'), omitBackground: true });
  await nav.close();
})();
