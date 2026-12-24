'use strict';
/* Cinématiques, le noyau : tout ce qui est en 3D n'est chargé qu'à la première projection. Les modèles sont des
   fichiers .js (octets compressés, en base64) : un <script> marche partout, depuis un dossier comme depuis un site. */
const Cine = {
  dossier: 'cine/', brut: {}, prets: {}, clips: {}, scripts: {}, scenes: {},
  /** Les voix : `dialogues` dit qui parle, combien de temps et quoi ; `paroles` garde le son. */
  dialogues: {}, paroles: {}, voixPretes: new Set(),
  parole(lot) { for (const id in lot) Cine.paroles[id] = { b64: lot[id], pret: null }; },

  recevoir(nom, tete, octets, image) { Cine.brut[nom] = { tete, octets, image }; },

  script(chemin) {
    return Cine.scripts[chemin] ||= new Promise((oui, non) => {
      const s = document.createElement('script');
      s.src = Cine.dossier + chemin; s.async = false; s.onload = oui;
      s.onerror = () => { delete Cine.scripts[chemin]; s.remove(); non(new Error('fichier absent : ' + chemin)); };
      document.head.append(s);
    });
  },

  async gonfler(b64) {
    const s = atob(b64), u = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
    return new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer();
  },

  image(b64, type = 'jpeg') {
    return new Promise((oui, non) => { const i = new Image(); i.onload = () => oui(i); i.onerror = non; i.src = `data:image/${type};base64,` + b64; });
  },

  /** Un paquet de mouvements. */
  async paquet(nom) { return Cine.prets['#' + nom] ||= Cine.script(`modeles/${nom}.js`).then(() => Cine.recevoirClips(...Cine.brut[nom])); },

  /** Un modèle prêt à servir : géométrie, squelette de repos, texture du visage. */
  /** Quelques points du ceinturon s'étaient accrochés aux avant-bras : on les ramène à la taille, sinon le cuir s'étire quand les bras se lèvent. */
  ceinture(g) {
    const P = g.attributes.position, N = g.attributes.normal, I = g.attributes.skinIndex, W = g.attributes.skinWeight, G = g.attributes.genre.array, T = g.index.array, n = P.count, bras = new Set(['avantbrasG', 'avantbrasD', 'torsionG', 'torsionD', 'mainG', 'mainD', 'brasG', 'brasD'].map(x => NO[x])), tronc = new Set(['bassin', 'ventre', 'dos', 'cuisseG', 'cuisseD'].map(x => NO[x])), chef = i => { let b = 0; for (let j = 1; j < 4; j++) if (W.array[i * 4 + j] > W.array[i * 4 + b]) b = j; return I.array[i * 4 + b]; };
    for (let tour = 0; tour < 6; tour++) { let c = 0; for (let k = 0; k < T.length; k += 3) for (let e = 0; e < 3; e++) { const a = T[k + e], b = T[k + (e + 1) % 3]; for (const [x, y] of [[a, b], [b, a]]) if (G[x * 3] === 2 && G[y * 3] === 2 && bras.has(chef(x)) && tronc.has(chef(y))) { P.setXYZ(x, P.getX(y), P.getY(y), P.getZ(y)); for (const t of [N, I, W]) for (let j = 0; j < t.itemSize; j++) t.array[x * t.itemSize + j] = t.array[y * t.itemSize + j]; c++; } } if (!c) break; } void n;
  },
  /** Le même personnage, habillé d'autres couleurs. `peindre(r, v, b)` reçoit et rend la couleur du tissu, de 0 à 1. */
  async variante(de, nom, peindre, genres = [1, 6]) {
    if (Cine.prets[nom]) return Cine.prets[nom]; const m = await Cine.modele(de), g = m.g.clone(), C = g.attributes.teinte.array, G = g.attributes.genre.array, d = v => Math.pow(v / 255 * 1.6, 2.2), e = v => Math.round(Math.min(1, Math.pow(Math.max(0, v), 1 / 2.2) / 1.6) * 255);
    for (let i = 0; i < C.length / 4; i++) if (genres.includes(G[i * 3])) { const c = peindre(d(C[i * 4]), d(C[i * 4 + 1]), d(C[i * 4 + 2])); if (c) for (let k = 0; k < 3; k++) C[i * 4 + k] = e(c[k]); }
    return Cine.prets[nom] = Promise.resolve({ ...m, nom, g });
  },
  async modele(nom) { return Cine.prets[nom] ||= Cine._modele(nom); },
  async _modele(nom) {
    if (!Cine.brut[nom]) await Cine.script(`modeles/${nom}.js`);
    const { tete: h, octets, image } = Cine.brut[nom], b = await Cine.gonfler(octets);
    let o = 0;
    const lire = (Type, n) => { const l = n * Type.BYTES_PER_ELEMENT, r = new Type(b.slice(o, o + l)); o += l; return r; };
    const { n, t } = h, T = THREE, g = new T.BufferGeometry(), q = lire(Uint16Array, n * 3), v = new Float32Array(n * 3);
    for (let i = 0; i < v.length; i++) v[i] = h.lo[i % 3] + q[i] / 65535 * h.e;
    const attr = (nom, tab, k, norme) => g.setAttribute(nom, new T.BufferAttribute(tab, k, norme));
    attr('position', v, 3); attr('normal', lire(Int8Array, n * 3), 3, true); attr('teinte', lire(Uint8Array, n * 4), 4, true);
    if (h.P) { attr('skinIndex', lire(Uint8Array, n * 4), 4); attr('skinWeight', lire(Uint8Array, n * 4), 4, true); }
    attr('genre', lire(Uint8Array, n * 3), 3); attr('uv', lire(Uint16Array, n * 2), 2, true);
    g.setIndex(new T.BufferAttribute(lire(n < 65536 ? Uint16Array : Uint32Array, t * 3), 1));
    if (h.P) Cine.ceinture(g);
    g.computeBoundingSphere();
    const m = { nom, h, g, visage: null }; delete Cine.brut[nom].octets;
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
/** Hasard répétable : la même scène donne toujours les mêmes images. */
function des(graine) { let a = graine | 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
/** Bruit lisse à une dimension, entre -1 et 1. */
function onde(x, s = 0) { const i = Math.floor(x), f = x - i, h = k => { const v = Math.sin((k + s * 57.3) * 127.1) * 43758.5453; return (v - Math.floor(v)) * 2 - 1; }; return mele(h(i), h(i + 1), f * f * (3 - 2 * f)); }
