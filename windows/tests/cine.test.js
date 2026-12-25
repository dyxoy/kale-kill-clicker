'use strict';
/* Les cinématiques, sans écran : tout ce qu'un film demande existe, et rien n'entre en collision avec le jeu. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm');
const APP = path.join(__dirname, '..', 'app'), lire = f => fs.readFileSync(path.join(APP, f), 'utf8'), PIECES = lire('js/cinema.js').match(/PIECES: \[([^\]]+)\]/)[1].match(/\w+/g);
const FILMS = vm.runInNewContext('(' + lire('js/cinema.js').match(/const FILMS = (\{[^}]*\})/)[1] + ')');

test('les scripts du jeu et du cinéma cohabitent : aucun nom global en double', () => {
  const jeu = [...lire('index.html').matchAll(/<script src="([^"]+)"/g)].map(m => m[1]), cine = PIECES.map(p => `cine/${p}.js`), recits = fs.readdirSync(path.join(APP, 'cine/recits')).map(f => 'cine/recits/' + f);
  assert.doesNotThrow(() => new vm.Script([...jeu, ...cine, ...recits].map(lire).join('\n;\n'), { filename: 'tout.js' }));
});

test('aucun outil de mise en scène n’en écrase un autre', () => {
  const c = vm.createContext({ console, performance, atob, setTimeout }), vus = new Map();
  for (const p of PIECES) {
    const src = lire(`cine/${p}.js`); vm.runInContext(src, c, { filename: p + '.js' });
    for (const [cle, f] of vm.runInContext('typeof Film === "undefined" ? [] : Object.getOwnPropertyNames(Film.prototype).filter(k => typeof Film.prototype[k] === "function").map(k => [k, Film.prototype[k]])', c)) { const v = vus.get(cle); assert.ok(!v || v.f === f, `« ${cle} » : écrit dans ${v?.p}.js, écrasé dans ${p}.js`); if (!v) vus.set(cle, { f, p }); }
    for (const bloc of src.split('Object.assign(Film.prototype, {').slice(1)) { const L = [...bloc.split('\n});')[0].matchAll(/^  (?:async )?([\wà-ÿ]+)\(.*\{/gm)].map(m => m[1]); assert.equal(new Set(L).size, L.length, `${p}.js : « ${L.find((x, i) => L.indexOf(x) !== i)} » écrit deux fois`); }
  }
  assert.ok(vus.size > 80, `${vus.size} outils`);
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

test('chaque personnage, chaque objet se lit jusqu’au dernier octet, assis comme debout', () => {
  const zlib = require('zlib'), dir = path.join(APP, 'cine/modeles'), poses = lire('cine/mise.js').match(/asseoir\(A, nom[\s\S]*?\n/)[0], assis = [];
  for (const f of fs.readdirSync(dir)) {
    if (!fs.readFileSync(path.join(dir, f), 'utf8').startsWith('Cine.recevoir(')) continue;      // les mouvements ont leur propre format
    const L = []; vm.runInNewContext(fs.readFileSync(path.join(dir, f), 'utf8'), { Cine: { recevoir: (nom, h, o) => L.push([nom, h, zlib.inflateSync(Buffer.from(o, 'base64'))]) } }); assert.ok(L.length, f);
    for (const [nom, h, b] of L) {
    const { n, t } = h, e = n < 65536 ? 2 : 4, a = h.assis, debut = n * (6 + 3 + 4 + (h.P ? 8 : 0) + 3 + 4), entier = o => (e === 2 ? b.readUInt16LE(o) : b.readUInt32LE(o));
    assert.equal(b.length, debut + t * 3 * e + (a ? a.n * (e + 1) + a.o * e + a.poses.length * (a.n * 9 + a.o) : 0), `${nom} : taille`); for (let i = 0; i < t * 3; i += 97) assert.ok(entier(debut + i * e) < n, `${nom} : triangle hors du modèle`);
    if (h.reserve !== undefined) assert.ok(h.reserve > 0 && h.reserve < t, `${nom} : réserve`);
    if (!a) continue; assis.push(nom); let o = debut + t * 3 * e; for (let i = 0; i < a.n; i++) assert.ok(entier(o + i * e) < n, `${nom} : sommet assis`);
    for (const p of a.poses) { const m = poses.match(new RegExp(`${p.nom}: \\{ h: [-.\\d]+, cuisse: ([-.\\d]+), ecart: ([-.\\d]+)`)); if (m) assert.ok(+m[1] === p.cuisse && +m[2] === p.ecart, `${nom} : « ${p.nom} » n’est plus la pose du film`); }
    }
  }
  for (const n of ['arham', 'yusuf', 'gamin', 'paysan', 'paysanne', 'montagnard', 'citadin', 'zaynab', 'harnam-civil', 'doyenne']) assert.ok(assis.includes(n), `${n} ne sait plus s’asseoir`);
});
