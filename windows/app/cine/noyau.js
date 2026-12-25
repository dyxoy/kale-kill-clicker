'use strict';
/* Cinématiques, le noyau : tout ce qui est en 3D n'est chargé qu'à la première projection. Les modèles sont des
   fichiers .js (octets compressés, en base64) : un <script> marche partout, depuis un dossier comme depuis un site. */
const Cine = {
  dossier: 'cine/', brut: {}, prets: {}, clips: {}, scripts: {}, scenes: {},
  /** Les voix : `dialogues` dit qui parle, combien de temps et quoi ; `paroles` garde le son. */
  dialogues: {}, paroles: {}, voixPretes: new Set(),
  parole(lot) { for (const id in lot) Cine.paroles[id] = { b64: lot[id], pret: null }; },

  /** Les modèles que le film en cours a demandés, et le fichier d'où vient chacun. */
  demandes: new Set(), sources: {},
  recevoir(nom, tete, octets, image) { Cine.brut[nom] = { tete, octets, image }; const c = document.currentScript?.dataset.chemin; if (c) Cine.sources[nom] = c; },

  /** Un fichier. Le réseau a pu hoqueter : un modèle, un son ou une texture qui manque est redemandé deux fois avant de renoncer. */
  script(chemin) {
    return Cine.scripts[chemin] ||= new Promise((oui, non) => {
      const poser = reste => {
        const s = document.createElement('script');
        s.src = Cine.dossier + chemin; s.dataset.chemin = chemin; s.async = false; s.onload = () => { s.remove(); oui(); };
        s.onerror = () => { s.remove(); if (reste) return void setTimeout(poser, 700, reste - 1); delete Cine.scripts[chemin]; non(new Error('fichier absent : ' + chemin)); };
        document.head.append(s);
      };
      poser(chemin.includes('/') ? 2 : 0);
    });
  },

  octets(b64) { const s = atob(b64), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; },
  async gonfler(b64) {
    return new Response(new Blob([Cine.octets(b64)]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer();
  },

  image(b64, type = 'jpeg') {
    return new Promise((oui, non) => { const i = new Image(); i.onload = () => oui(i); i.onerror = non; i.src = `data:image/${type};base64,` + b64; });
  },

  /** Une image qu'on lit une fois, puis qu'on ferme (`close`) : par une balise, le navigateur la garderait dépliée, à douze mégaoctets pièce. */
  async planche(b64, type) {
    try { return await createImageBitmap(new Blob([Cine.octets(b64)], { type: 'image/' + type }), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); } catch (e) { return Cine.image(b64, type); }
  },
  /** Oublie les modèles, sauf ceux de la liste. Leurs fichiers se rechargent d'eux-mêmes si un autre film les demande. */
  oublier(sauf = new Set()) {
    for (const nom in Cine.prets) if (nom[0] !== '#' && !sauf.has(nom)) delete Cine.prets[nom];
    for (const nom in Cine.brut) if (nom[0] !== '~' && !sauf.has(nom)) delete Cine.brut[nom];
    for (const c in Cine.scripts) if (c.startsWith('modeles/')) delete Cine.scripts[c];
  },

  /** Un paquet de mouvements. */
  async paquet(nom) { return Cine.retenir('#' + nom, () => Cine.script(`modeles/${nom}.js`).then(() => Cine.recevoirClips(...Cine.brut[nom]))); },
  /** Ce qui a raté ne reste pas en mémoire : le film suivant réessaiera. */
  retenir(cle, faire) { return Cine.prets[cle] ||= faire().catch(e => { delete Cine.prets[cle]; throw e; }); },

  /** Un modèle prêt à servir : géométrie, squelette de repos, texture du visage. */
  /** Quelques points du ceinturon s'étaient accrochés aux avant-bras : on les ramène à la taille, sinon la sangle s'étire quand les bras se lèvent. */
  ceinture(g) {
    const P = g.attributes.position, N = g.attributes.normal, I = g.attributes.skinIndex, W = g.attributes.skinWeight, G = g.attributes.genre.array, T = g.index.array, n = P.count, bras = new Set(['avantbrasG', 'avantbrasD', 'torsionG', 'torsionD', 'mainG', 'mainD', 'brasG', 'brasD'].map(x => NO[x])), tronc = new Set(['bassin', 'ventre', 'dos', 'cuisseG', 'cuisseD'].map(x => NO[x])), sangle = new Set([2, 3, 25]), chef = i => { let b = 0; for (let j = 1; j < 4; j++) if (W.array[i * 4 + j] > W.array[i * 4 + b]) b = j; return I.array[i * 4 + b]; };
    for (let tour = 0; tour < 6; tour++) { let c = 0; for (let k = 0; k < T.length; k += 3) for (let e = 0; e < 3; e++) { const a = T[k + e], b = T[k + (e + 1) % 3]; for (const [x, y] of [[a, b], [b, a]]) if (sangle.has(G[x * 3]) && sangle.has(G[y * 3]) && bras.has(chef(x)) && tronc.has(chef(y))) { P.setXYZ(x, P.getX(y), P.getY(y), P.getZ(y)); for (const t of [N, I, W]) for (let j = 0; j < t.itemSize; j++) t.array[x * t.itemSize + j] = t.array[y * t.itemSize + j]; c++; } } if (!c) break; } void n;
  },
  /** Le même personnage, habillé d'autres couleurs. `peindre(r, v, b)` reçoit et rend la couleur du tissu, de 0 à 1. */
  async variante(de, nom, peindre, genres = [1, 6]) {
    Cine.demandes.add(nom); if (Cine.prets[nom]) return Cine.prets[nom]; const m = await Cine.modele(de), g = m.g.clone(), C = g.attributes.teinte.array, G = g.attributes.genre.array, d = v => Math.pow(v / 255 * 1.6, 2.2), e = v => Math.round(Math.min(1, Math.pow(Math.max(0, v), 1 / 2.2) / 1.6) * 255);
    for (let i = 0; i < C.length / 4; i++) if (genres.includes(G[i * 3])) { const c = peindre(d(C[i * 4]), d(C[i * 4 + 1]), d(C[i * 4 + 2])); if (c) for (let k = 0; k < 3; k++) C[i * 4 + k] = e(c[k]); }
    return Cine.prets[nom] = Promise.resolve({ ...m, nom, g });
  },
  /** À chaque doigt ses os : les points qui suivaient « les doigts » suivent maintenant le doigt le plus proche. */
  phalanges(g, h) {
    const P = g.attributes.position, I = g.attributes.skinIndex.array, W = g.attributes.skinWeight.array, L = {}; for (const c of 'GD') { const m = NO['main' + c], J = h.prise[c].doigts, q = k => [0, 1, 2].map(i => J[k][i] + h.P[m * 3 + i]); L[c] = [0, 1, 2, 3].map(d => { const a = q(d * 2), b = q(d * 2 + 1); return { a, u: b.map((x, i) => (x - a[i]) * 2.7) }; }); }
    for (let i = 0; i < I.length; i++) { const k = I[i]; if (!W[i] || k > 30) continue; const c = k === NO.doigtsG || k === NO.boutsG ? 'G' : k === NO.doigtsD || k === NO.boutsD ? 'D' : ''; if (!c) continue;
      const p = [P.getX(i >> 2), P.getY(i >> 2), P.getZ(i >> 2)]; let m = 1, b = 9; L[c].forEach(({ a, u }, d) => { const w = p.map((x, j) => x - a[j]), t = Math.min(1, Math.max(0, (w[0] * u[0] + w[1] * u[1] + w[2] * u[2]) / (u[0] * u[0] + u[1] * u[1] + u[2] * u[2]))), l = Math.hypot(w[0] - u[0] * t, w[1] - u[1] * t, w[2] - u[2] * t); if (l < b) { b = l; m = d; } });
      if (m !== 1) I[i] = 31 + PHALANGES.findIndex(q => q.c === c && q.d === m && q.de === k); }
  },
  async modele(nom) { Cine.demandes.add(nom); return Cine.retenir(nom, () => Cine._modele(nom)); },
  async _modele(nom) {
    let R = Cine.brut[nom]; if (!R?.octets) { const c = Cine.sources[nom] || `modeles/${nom}.js`; delete Cine.scripts[c]; await Cine.script(c); R = Cine.brut[nom]; }      // déjà lu, puis oublié : le fichier revient
    const { tete: h, octets, image } = R; R.octets = R.image = null; const b = await Cine.gonfler(octets);
    let o = 0;
    const lire = (Type, n) => { const l = n * Type.BYTES_PER_ELEMENT, r = new Type(b.slice(o, o + l)); o += l; return r; };
    const { n, t } = h, T = THREE, g = new T.BufferGeometry(), q = lire(Uint16Array, n * 3), v = new Float32Array(n * 3);
    for (let i = 0; i < v.length; i++) v[i] = h.lo[i % 3] + q[i] / 65535 * h.e;
    const attr = (nom, tab, k, norme) => g.setAttribute(nom, new T.BufferAttribute(tab, k, norme));
    attr('position', v, 3); attr('normal', lire(Int8Array, n * 3), 3, true); attr('teinte', lire(Uint8Array, n * 4), 4, true);
    if (h.P) { attr('skinIndex', lire(Uint8Array, n * 4), 4); attr('skinWeight', lire(Uint8Array, n * 4), 4, true); }
    attr('genre', lire(Uint8Array, n * 3), 3); attr('uv', lire(Uint16Array, n * 2), 2, true); if (h.prise?.G.doigts) Cine.phalanges(g, h);
    g.setIndex(new T.BufferAttribute(lire(n < 65536 ? Uint16Array : Uint32Array, t * 3), 1));
    if (h.P) Cine.ceinture(g); else fibres(g);
    g.computeBoundingSphere(); if (h.reserve) g.setDrawRange(0, h.reserve * 3);      // la réserve : le haut du pantalon, caché tant qu'on est debout
    const m = { nom, h, g, visage: null };
    if (h.assis) { const k = h.assis.n, E = n < 65536 ? Uint16Array : Uint32Array, I = lire(E, k), a = lire(Uint8Array, k), O = lire(E, h.assis.o); m.assis = { I, a, O, lo: h.assis.lo, e: h.assis.e, poses: h.assis.poses.map(p => ({ ...p, q: lire(Uint16Array, k * 3), n: lire(Int8Array, k * 3), o: lire(Uint8Array, O.length) })) }; }
    if (image) {
      m.visage = new T.Texture(await Cine.image(image)); m.visage.colorSpace = T.SRGBColorSpace; m.visage.flipY = false;
      m.visage.anisotropy = 4; m.visage.needsUpdate = true;
    }
    return m;
  }
};

/* ── petites mathématiques ── */
const borne = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const mele = (a, b, t) => a + (b - a) * t;
/** Ôte `x` de la liste, s'il y est encore. */
const retirer = (L, x) => { const i = L.indexOf(x); if (i >= 0) L.splice(i, 1); };
const doux = (a, b, x) => { const t = borne((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const AISANCES = {
  droit: t => t, doux: t => t * t * (3 - 2 * t), plus: t => t * t * t * (t * (6 * t - 15) + 10),
  part: t => t * t, arrive: t => 1 - (1 - t) * (1 - t), arrive3: t => 1 - Math.pow(1 - t, 3), part3: t => t * t * t
};
/** Le sens du fil du bois, un axe sans signe, rangé dans deux nombres (un octaèdre déplié). On le tourne vers son grand côté : deux points voisins disent alors la même chose, et entre eux le fil ne se retourne pas. */
function coderFil(d) {
  const a = Math.abs(d.x), b = Math.abs(d.y), c = Math.abs(d.z), n = (a + b + c || 1) * ((a >= b && a >= c ? d.x : b >= c ? d.y : d.z) < 0 ? -1 : 1), x = d.x / n, y = d.y / n;
  return d.z / n < 0 ? [(1 - Math.abs(y)) * (x < 0 ? -1 : 1) * .5 + .5, (1 - Math.abs(x)) * (y < 0 ? -1 : 1) * .5 + .5] : [x * .5 + .5, y * .5 + .5];
}
function lireFil(u, v) { let x = u * 2 - 1, y = v * 2 - 1; const z = 1 - Math.abs(x) - Math.abs(y); if (z < 0) [x, y] = [(1 - Math.abs(y)) * (x < 0 ? -1 : 1), (1 - Math.abs(x)) * (y < 0 ? -1 : 1)]; return { x, y, z }; }
/** Le bois d'un objet : le fil de chaque point va dans le sens de ses voisins, et chaque morceau est tiré d'une autre planche (`genre.z`, de 1 à 255). */
function fibres(g) {
  const G = g.attributes.genre.array, U = g.attributes.uv.array, P = g.attributes.position.array, I = g.index.array, n = G.length / 3, R = new Int32Array(n), coins = new Map(), planches = new Map(), bout = i => { while (R[i] !== i) i = R[i] = R[R[i]]; return i; }; let bois = false;
  for (let i = 0; i < n; i++) { R[i] = i; if (G[i * 3] !== 7) continue; bois = true; const k = P[i * 3] + ' ' + P[i * 3 + 1] + ' ' + P[i * 3 + 2], j = coins.get(k), c = coderFil(lireFil(U[i * 2] / 65535, U[i * 2 + 1] / 65535)); U[i * 2] = Math.round(c[0] * 65535); U[i * 2 + 1] = Math.round(c[1] * 65535); if (j === undefined) coins.set(k, i); else R[i] = bout(j); }
  if (!bois) return;
  for (let i = 0; i < I.length; i += 3) if (G[I[i] * 3] === 7) for (const k of [I[i + 1], I[i + 2]]) if (G[k * 3] === 7) R[bout(k)] = bout(I[i]);
  for (let i = 0; i < n; i++) if (G[i * 3] === 7) { const r = bout(i); if (!planches.has(r)) planches.set(r, 1 + planches.size * 97 % 255); G[i * 3 + 2] = planches.get(r); }
}
/** Hasard répétable : la même scène donne toujours les mêmes images. */
function des(graine) { let a = graine | 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
/** Bruit lisse à une dimension, entre -1 et 1. */
function onde(x, s = 0) { const i = Math.floor(x), f = x - i, h = k => { const v = Math.sin((k + s * 57.3) * 127.1) * 43758.5453; return (v - Math.floor(v)) * 2 - 1; }; return mele(h(i), h(i + 1), f * f * (3 - 2 * f)); }
