'use strict';
/* node --test tests/maj.test.js : la mise à jour automatique, contre un faux GitHub servi par cette machine. */
const test = require('node:test'), assert = require('node:assert/strict'), http = require('http'), fs = require('fs'), os = require('os'), path = require('path'), crypto = require('crypto'), { spawn } = require('child_process');
const { Maj, choisir, prendreLaPlace, empreinte } = require('../maj');
const NEUF = crypto.randomBytes(3_000_000), SHA = crypto.createHash('sha256').update(NEUF).digest('hex');

async function decor(o = {}) {
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'maj été ')), exe = path.join(dossier, 'ARHAM-CLICKER.exe'), vu = { demandes: [], etats: [] };
  fs.writeFileSync(exe, 'ancien');
  const s = http.createServer((q, r) => {
    vu.demandes.push([q.url, q.headers.range || '']);
    if (o.panne) { r.statusCode = 503; return r.end(); }
    if (q.url === '/releases') return r.end(JSON.stringify([sortie(base, o.numero ?? 22, o), { tag_name: 'apk-90', assets: [] }, sortie(base, 5)]));
    const de = +(/bytes=(\d+)-/.exec(q.headers.range || '')?.[1] || 0), d = o.abime ? Buffer.alloc(NEUF.length, 7) : NEUF;
    r.writeHead(de ? 206 : 200, { 'Content-Length': d.length - de });
    if (o.coupe && o.coupe-- > 0) { r.write(d.subarray(de, de + 500_000)); return setTimeout(() => r.destroy(), 60); }
    r.end(d.subarray(de));
  });
  await new Promise(oui => s.listen(0, '127.0.0.1', oui)); const base = `http://127.0.0.1:${s.address().port}/`;
  const creer = (numero = 21) => new Maj({ numero, exe, dossier, fetch, source: base + 'releases', prefixe: base, pause: 5, dire: e => vu.etats.push(e.phase) });
  return { dossier, exe, vu, creer, fin: () => { s.closeAllConnections(); s.close(); fs.rmSync(dossier, { recursive: true, force: true }); } };
}
const sortie = (base, n, o = {}) => ({ tag_name: 'windows-' + n, draft: !!o.brouillon, prerelease: false, assets: [{ name: 'ARHAM-CLICKER.exe', state: 'uploaded', size: NEUF.length, digest: 'sha256:' + SHA, browser_download_url: `${base}f${n}.exe` }] });

test('la plus récente version Windows, et elle seule', () => {
  const B = 'https://github.com/dyxoy/kale-kill-clicker/releases/download/', s = n => sortie(B, n);
  assert.equal(choisir([s(9), s(21), { tag_name: 'apk-99', assets: s(1).assets }, s(20)]).numero, 21);
  assert.equal(choisir([{ ...s(30), draft: true }, { ...s(31), prerelease: true }, s(20)]).numero, 20, 'ni brouillon ni préversion');
  const casse = (n, x) => { const r = s(n); Object.assign(r.assets[0], x); return r; };
  assert.equal(choisir([casse(40, { digest: null }), casse(41, { state: 'starter' }), casse(42, { browser_download_url: 'https://ailleurs.example/x.exe' }), casse(43, { name: 'autre.exe' }), s(20)]).numero, 20, 'sans empreinte, incomplet ou venu d’ailleurs : ignoré');
  for (const x of [null, {}, [], 'oups', [null, {}, { tag_name: 'windows-abc' }]]) assert.equal(choisir(x), null);
});

test('télécharger, vérifier, poser, puis tout ranger', async () => {
  const d = await decor(); try {
    const m = d.creer(); await m.ranger(); assert.equal((await m.verifier()).phase, 'prete'); assert.equal(m.etat.version, 22);
    assert.equal(fs.readFileSync(d.exe, 'utf8'), 'ancien', 'rien ne change pendant la partie');
    const p = m.poser(false, 0); assert.ok(p.arguments.includes('--maj-muette')); assert.ok(p.arguments.includes('--maj-place=' + d.exe));
    assert.equal(await prendreLaPlace(p.fichier, d.exe, { pas: 5 }), true); assert.equal(await empreinte(d.exe), SHA);
    const apres = d.creer(22); await apres.ranger(); assert.deepEqual(fs.readdirSync(d.dossier).sort(), ['ARHAM-CLICKER.exe', 'maj.json'], 'plus de fichier en trop');
    assert.equal((await apres.verifier()).phase, 'ajour');
  } finally { d.fin(); }
});

test('connexion coupée : on reprend au même octet, même après avoir relancé le jeu', async () => {
  const d = await decor({ coupe: 5 }); try {
    const a = d.creer(); assert.equal((await a.verifier()).phase, 'echec'); assert.equal(a.poser(false), null, 'rien à poser');
    const b = d.creer(); await b.ranger(); assert.equal((await b.verifier()).phase, 'prete');
    assert.equal(await empreinte(b.nouveau), SHA); assert.ok(d.vu.demandes.some(x => /^bytes=[1-9]/.test(x[1])));
  } finally { d.fin(); }
});

test('un fichier abîmé est jeté, un réseau absent ne gêne pas le jeu', async () => {
  const a = await decor({ abime: true }), b = await decor({ panne: true }); try {
    const m = a.creer(); assert.equal((await m.verifier()).phase, 'echec'); assert.ok(!fs.existsSync(m.nouveau) && !fs.existsSync(m.partiel));
    assert.equal((await b.creer().verifier()).phase, 'echec');
    const sans = new Maj({ numero: 21, exe: b.exe, dossier: b.dossier, fetch: () => Promise.reject(new Error('hors ligne')) }); assert.equal((await sans.verifier()).phase, 'echec');
  } finally { a.fin(); b.fin(); }
});

test('prête mais jamais posée : retrouvée au lancement suivant ; modifiée entre-temps : jetée', async () => {
  const d = await decor(); try {
    await d.creer().verifier(); const n = d.vu.demandes.length, m = d.creer(); await m.ranger(); assert.equal(m.etat.phase, 'prete'); assert.equal(d.vu.demandes.length, n, 'sans rien retélécharger');
    fs.appendFileSync(m.nouveau, 'x'); const k = d.creer(); await k.ranger(); assert.equal(k.etat.phase, 'repos'); assert.ok(!fs.existsSync(k.nouveau));
  } finally { d.fin(); }
});

test('jamais de boucle : cinq poses manquées, et on propose de la prendre à la main', async () => {
  const d = await decor(); try {
    for (let i = 0; i < 5; i++) { const m = d.creer(); await m.ranger(); await m.verifier(); assert.ok(m.poser(false), 'pose ' + i); }
    const m = d.creer(); await m.ranger(); assert.equal((await m.verifier()).phase, 'manuelle');
    const source = d.creer(0); assert.equal((await source.verifier()).phase, 'absente', 'lancé depuis les sources : rien'); const vieux = d.creer(30); assert.equal((await vieux.verifier()).phase, 'ajour', 'jamais de retour en arrière');
  } finally { d.fin(); }
});

test('Windows : un programme qui tourne se laisse remplacer dès qu’il se ferme', { skip: process.platform !== 'win32' }, async () => {
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'maj été ')), exe = path.join(dossier, 'jeu.exe'), neuf = path.join(dossier, 'jeu.nouveau.exe');
  fs.copyFileSync(process.execPath, exe); fs.writeFileSync(neuf, NEUF);
  const p = spawn(exe, ['-e', 'setTimeout(() => {}, 2500)']); await new Promise(r => setTimeout(r, 500));
  const t = Date.now(); assert.equal(await prendreLaPlace(neuf, exe, { pas: 50 }), true); assert.equal(await empreinte(exe), SHA); assert.ok(Date.now() - t > 500, 'il a bien attendu'); p.kill();
  fs.rmSync(dossier, { recursive: true, force: true });
});
