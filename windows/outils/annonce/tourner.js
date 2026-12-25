// Tourne les plans de la bande-annonce, image par image, dans les vraies cinématiques du jeu : aucun écran de jeu, aucune interface.
// node tourner.js <dossier des images> [plan…]      Ne tourne que les images qui manquent : effacer une image suffit pour la refaire. FILS = nombre de fils de dessin.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), M = require('./montage.js');
const [D, ...veut] = process.argv.slice(2), { L, H, ips } = M, FILS = process.env.FILS || '4';
/** L'instant réel du film pour l'image i d'un plan : `v` est une vitesse, ou une suite [[depuis, vitesse]…]. */
const instant = (p, i) => { const t = i / ips; if (!Array.isArray(p.v)) return p.r + t * (p.v ?? 1); let r = p.r; p.v.forEach(([a, v], k) => { const b = p.v[k + 1]?.[0] ?? 1e9; r += Math.max(0, Math.min(t, b) - a) * v; }); return r; };
const nom = (p, i) => path.join(D, p.id, String(i).padStart(4, '0') + '.jpg');
(async () => {
  const G = {}; for (const p of M.plans) if (p.f !== undefined) { p.n = Math.round(p.d * ips); p.manque = new Set(); if (!veut.length || veut.includes(p.id)) { fs.mkdirSync(path.join(D, p.id), { recursive: true }); for (let i = 0; i < p.n; i++) if (!fs.existsSync(nom(p, i))) p.manque.add(i); } (G[p.f] ||= []).push(p); }
  const rang = f => { const L = G[f].filter(p => p.manque.size); return Math.min(...L.map(p => veut.length ? veut.indexOf(p.id) : M.plans.indexOf(p))); }, films = Object.keys(G).filter(f => G[f].some(p => p.manque.size)).sort((a, b) => rang(a) - rang(b)), total = films.reduce((s, f) => s + G[f].reduce((u, p) => u + p.manque.size, 0), 0); let faits = 0; const debut = Date.now(); console.log(total, 'images à tourner');
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=gl-egl', '--ignore-gpu-blocklist', '--allow-file-access-from-files'], env: { ...process.env, LIBGL_ALWAYS_SOFTWARE: '1', GALLIUM_DRIVER: 'llvmpipe', LP_NUM_THREADS: FILS } });
  /* Le film passe toujours par les mêmes instants, ceux de toutes les images de la bande-annonce, même quand il n'en manque qu'une : la neige, la fumée et les braises retombent alors aux mêmes places. */
  for (const f of films) { let reste = G[f].sort((x, y) => x.r - y.r);
    while (reste.length) { const passe = [], apres = []; let r = -1; for (const p of reste) if (p.r >= r) { passe.push(p); r = instant(p, p.n - 1); } else apres.push(p); reste = apres;      // un film ne recule pas : les plans qui se chevauchent font une autre passe
      if (!passe.some(p => p.manque.size)) continue;
      const p = await b.newPage({ viewport: { width: L, height: H } }); p.on('pageerror', e => console.log(f, 'ERREUR', e.message)); await p.goto('file://' + path.join(__dirname, '../video/projeter.html'));
      await p.evaluate(async ([f, L, H]) => { await ouvrir(f, L, H); F.pellicule.seule = false; window.vers = r => { while (F.tr < r - 1e-6 && !F.finie) { const e = r - F.tr; F.avancer(e / Math.ceil(e * 47.99), false); } }; window.cliche = k => { const C = F.camera, v = C.fov; if (k !== 1) { C.fov = 2 * Math.atan(Math.tan(v * Math.PI / 360) * k) * 180 / Math.PI; C.updateProjectionMatrix(); } F.dessiner(); if (k !== 1) { C.fov = v; C.updateProjectionMatrix(); } }; }, [+f, L, H]);
      let chemin = []; const jusque = async (r, k, garde) => { chemin.push(r); const d = await p.evaluate(([C, k, garde]) => { C.forEach(vers); cliche(k); return garde && document.getElementById('t').toDataURL('image/jpeg', .96); }, [chemin, k, garde]); chemin = []; return d; };
      for (const [j, q] of passe.entries()) { if (!passe.slice(j).some(p => p.manque.size)) break; const a = Date.now(), n = q.manque.size, k = q.k ?? 1;
        for (let i = -1; i < q.n; i++) { const r = i < 0 ? Math.max(0, q.r - 1 / ips) : instant(q, i); if (q.manque.has(i)) { const d = await jusque(r, k, true); fs.writeFileSync(nom(q, i) + '~', Buffer.from(d.slice(23), 'base64')); fs.renameSync(nom(q, i) + '~', nom(q, i)); faits++; } else if (q.manque.has(i + 1)) await jusque(r, k, false); else chemin.push(r); }
        const s = (Date.now() - debut) / 1000; if (n) console.log(`${q.id} film ${f} : ${n} images, ${((Date.now() - a) / 1000 / n).toFixed(2)} s l'une ; ${faits}/${total}, reste ${((total - faits) * s / faits / 60).toFixed(0)} min`); }
      await p.close(); } }
  await b.close(); console.log('fini', ((Date.now() - debut) / 60000).toFixed(1), 'min'); })();
