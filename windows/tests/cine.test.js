'use strict';
/* Les cinématiques, sans écran : tout ce qu'un film demande existe, et rien n'entre en collision avec le jeu. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm');
const APP = path.join(__dirname, '..', 'app'), lire = f => fs.readFileSync(path.join(APP, f), 'utf8'), PIECES = lire('js/cinema.js').match(/PIECES: \[([^\]]+)\]/)[1].match(/\w+/g);
const FILMS = vm.runInNewContext('(' + lire('js/cinema.js').match(/const FILMS = (\{[^}]*\})/)[1] + ')');

test('les scripts du jeu et du cinéma cohabitent : aucun nom global en double', () => {
  const jeu = [...lire('index.html').matchAll(/<script src="([^"]+)"/g)].map(m => m[1]), cine = PIECES.map(p => `cine/${p}.js`), recits = fs.readdirSync(path.join(APP, 'cine/recits')).map(f => 'cine/recits/' + f);
  assert.doesNotThrow(() => new vm.Script([...jeu, ...cine, ...recits].map(lire).join('\n;\n'), { filename: 'tout.js' }));
});

test('chaque film annoncé a son récit, son affiche, ses sons et sa musique', () => {
  const c = vm.createContext({ console, performance, atob, setTimeout }); vm.runInContext(PIECES.map(p => lire(`cine/${p}.js`)).join('\n;\n') + '\n;globalThis.Cine = Cine;', c);
  const lots = fs.readdirSync(path.join(APP, 'cine/sons')), noms = {}; for (const f of lots.filter(f => !f.startsWith('musique-'))) noms[f.slice(0, -3)] = new Set(vm.runInNewContext('let r; const Cine = { sons: l => { r = Object.keys(l); } };' + lire('cine/sons/' + f).replace("'use strict';", '') + ';r'));
  assert.ok(Object.keys(FILMS).length > 0);
  for (const [n, duree] of Object.entries(FILMS)) {
    const nn = n.padStart(2, '0'), src = lire(`cine/recits/${nn}.js`); vm.runInContext(src, c); const S = c.Cine.scenes[n];
    assert.equal(S.vrai ?? S.duree, duree, `durée du film ${n}`);      // `vrai` : la durée au mur, quand le récit s'arrête pour un aparté
    assert.ok(fs.statSync(path.join(APP, `cine/affiches/${nn}.jpg`)).size > 9000, `affiche ${n}`);
    const la = new Set((S.sons || []).flatMap(l => { assert.ok(noms[l], `lot ${l}`); return [...noms[l]]; }));
    for (const m of (src + lire('cine/film.js') + lire('cine/mise.js')).matchAll(/(?<![\w.])(?:f|this)\.(?:son|ambiance_|bruit_)\('([\w-]+)'/g)) assert.ok(la.has(m[1]) || !src.includes(m[0]) && Object.values(noms).some(s => s.has(m[1])), `film ${n} : son « ${m[1]} »`);
    for (const m of src.matchAll(/f\.musique\('([\w-]+)'/g)) { assert.ok(S.disques.includes(m[1]), `film ${n} : disque « ${m[1]} »`); assert.ok(lots.includes(`musique-${m[1]}.js`), m[1]); }
    for (const m of src.matchAll(/f\.jouer?\('([\w-]+)'/g)) assert.ok(m[1]);
  }
});

test('aucun fichier du cinéma ne va chercher quoi que ce soit sur le réseau', () => {
  for (const d of ['cine', 'cine/recits', 'js']) for (const f of fs.readdirSync(path.join(APP, d))) if (f.endsWith('.js') && f !== 'three.js') assert.ok(!/https?:\/\/(?!www\.w3\.org)/.test(lire(`${d}/${f}`)), `${d}/${f}`);
});
