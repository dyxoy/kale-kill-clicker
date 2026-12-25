// Tourne les plans de la bande-annonce, image par image, dans les vraies cinématiques du jeu : aucun écran de jeu, aucune interface.
// node tourner.js <dossier des images> [plan…]      Reprend tout seul là où il s'était arrêté. FILS = nombre de fils de dessin.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), M = require('./montage.js');
const [D, ...veut] = process.argv.slice(2), { L, H, ips } = M, FILS = process.env.FILS || '4';
/** L'instant réel du film pour l'image i d'un plan : `v` est une vitesse, ou une suite [[depuis, vitesse]…]. */
const instant = (p, i) => { const t = i / ips; if (!Array.isArray(p.v)) return p.r + t * (p.v ?? 1); let r = p.r; p.v.forEach(([a, v], k) => { const b = p.v[k + 1]?.[0] ?? 1e9; r += Math.max(0, Math.min(t, b) - a) * v; }); return r; };
const nom = (p, i) => path.join(D, p.id, String(i).padStart(4, '0') + '.jpg');
(async () => {
  const G = {}; for (const p of M.plans) { if (p.f === undefined || (veut.length && !veut.includes(p.id))) continue; p.n = Math.round(p.d * ips); fs.mkdirSync(path.join(D, p.id), { recursive: true }); p.i0 = 0; while (p.i0 < p.n && fs.existsSync(nom(p, p.i0))) p.i0++; if (p.i0 < p.n) (G[p.f] ||= []).push(p); }
  const films = Object.keys(G).sort((a, b) => (veut.length ? veut.indexOf(G[a][0].id) - veut.indexOf(G[b][0].id) : M.plans.indexOf(G[a][0]) - M.plans.indexOf(G[b][0]))), total = films.reduce((s, f) => s + G[f].reduce((u, p) => u + p.n - p.i0, 0), 0); let faits = 0; const debut = Date.now(); console.log(total, 'images à tourner');
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=gl-egl', '--ignore-gpu-blocklist', '--allow-file-access-from-files'], env: { ...process.env, LIBGL_ALWAYS_SOFTWARE: '1', GALLIUM_DRIVER: 'llvmpipe', LP_NUM_THREADS: FILS } });
  for (const f of films) { let reste = G[f].sort((x, y) => instant(x, x.i0) - instant(y, y.i0));
    while (reste.length) { const passe = [], apres = []; let r = -1; for (const p of reste) if (instant(p, p.i0) >= r) { passe.push(p); r = instant(p, p.n); } else apres.push(p); reste = apres;      // un film ne recule pas : les plans qui se chevauchent font une autre passe
      const p = await b.newPage({ viewport: { width: L, height: H } }); p.on('pageerror', e => console.log(f, 'ERREUR', e.message)); await p.goto('file://' + path.join(__dirname, '../video/projeter.html'));
      await p.evaluate(async ([f, L, H]) => { await ouvrir(f, L, H); F.pellicule.seule = false; window.vers = r => { while (F.tr < r - 1e-6 && !F.finie) { const e = r - F.tr; F.avancer(e / Math.ceil(e * 47.99), false); } }; window.cliche = k => { const C = F.camera, v = C.fov; if (k !== 1) { C.fov = 2 * Math.atan(Math.tan(v * Math.PI / 360) * k) * 180 / Math.PI; C.updateProjectionMatrix(); } F.dessiner(); if (k !== 1) { C.fov = v; C.updateProjectionMatrix(); } }; }, [+f, L, H]);
      for (const q of passe) { const a = Date.now(); await p.evaluate(([r, k]) => { vers(r); cliche(k); }, [Math.max(0, instant(q, q.i0) - 1 / ips), q.k ?? 1]);
        for (let i = q.i0; i < q.n; i++) { const d = await p.evaluate(([r, k]) => { vers(r); cliche(k); return document.getElementById('t').toDataURL('image/jpeg', .96); }, [instant(q, i), q.k ?? 1]); fs.writeFileSync(nom(q, i) + '~', Buffer.from(d.slice(23), 'base64')); fs.renameSync(nom(q, i) + '~', nom(q, i)); faits++; }
        const s = (Date.now() - debut) / 1000; console.log(`${q.id} film ${f} : ${q.n - q.i0} images, ${((Date.now() - a) / 1000 / (q.n - q.i0)).toFixed(2)} s l'une ; ${faits}/${total}, reste ${((total - faits) * s / faits / 60).toFixed(0)} min`); }
      await p.close(); } }
  await b.close(); console.log('fini', ((Date.now() - debut) / 60000).toFixed(1), 'min'); })();
