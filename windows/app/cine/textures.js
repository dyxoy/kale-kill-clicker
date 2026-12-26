'use strict';
/* Les textures : photos et reliefs rangés en couches d'une seule grande image. Chaque fichier de `textures/` porte une couleur
   et un relief (pente en x, pente en y, hauteur, côte à côte). Une scène ne déplie que les couches dont elle se sert. */
const Textures = {
  NOMS: ['pierre', 'falaise', 'rocher', 'terre', 'herbe', 'feuilles', 'gravier', 'neige', 'bois', 'torchis', 'brique', 'ecorce', 'tole', 'bache', 'marbre'],
  /** La couche que demande chaque genre écrit sur les sommets d'un décor. */
  GENRES: { 1: 'bache', 3: 'tole', 6: 'bache', 7: 'bois', 9: 'pierre', 10: 'neige', 11: 'brique', 12: 'torchis', 16: 'ecorce', 17: 'marbre', 18: 'terre', 19: 'falaise', 20: 'gravier', 21: 'tole', 22: 'torchis', 23: 'bache', 24: 'torchis', 25: 'bache' },
  FINES: ['peau', 'toile', 'serge', 'laine', 'cuir', 'plis', 'acier', 'ripstop', 'soie', 'broderie', 'cheveu', 'tricot', 'gomme'],
  vus: new Set(),

  /** Ce que voient les scènes : tout modèle demandé pendant le montage est retenu. */
  noter(m) { this.vus.add(m); return m; },
  genres(g) { const a = g.attributes.genre; if (!a) return []; return g.userData.genres ||= [...new Set(Array.from({ length: a.count }, (_, i) => Math.round(a.getX(i))))]; },

  /** Les couches nécessaires à la scène montée. */
  besoins(f) {
    const N = new Set(), G = g => { for (const k of this.genres(g)) if (this.GENRES[k]) N.add(this.GENRES[k]); else if (k === 8 || k === 14 || k === 15) f.feuillage = true; };
    f.scene.traverse(o => { if (!o.isMesh) return; const m = o.material, d = m.userData || {}; if (d.couches) for (const k of d.couches()) N.add(k); if (d.decor && o.geometry) { G(o.geometry); if (d.roche) N.add(d.roche); } });
    for (const m of this.vus) if (!m.h.P) G(m.g); this.vus.clear(); return this.NOMS.filter(n => N.has(n));
  },

  async pixels(b64, l, h) { const i = await Cine.planche(b64, 'webp'), c = document.createElement('canvas'); c.width = l; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, l, h); const r = x.getImageData(0, 0, l, h).data; i.close?.(); c.width = c.height = 0; return r; },
  tableau(octets, n, couches, couleur, T = THREE) { const t = new T.DataArrayTexture(octets, n, n, couches); t.format = T.RGBAFormat; t.type = T.UnsignedByteType; t.colorSpace = couleur ? T.SRGBColorSpace : T.NoColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.unpackAlignment = 4; t.needsUpdate = true; t.onUpdate = () => { t.image.data = null; }; return t; },

  /** Déplie les couches et les branche sur les réglages communs de la scène. */
  async preparer(f, vif = () => true) {
    const U = f.U, L = this.besoins(f), n = f.qualite >= 1 ? 1024 : 512, A = f.rendu.capabilities.getMaxAnisotropy?.() || 1; f.textures ||= [];
    const suite = n => new Promise(r => setTimeout(r, n));
    if (L.length) {
      const C = new Uint8Array(n * n * 4 * L.length), R = new Uint8Array(n * n * 4 * L.length);
      for (const [k, nom] of L.entries()) {
        if (!Cine.brut['~' + nom]) await Cine.script(`textures/${nom}.js`); if (!vif()) return;
        const { tete, octets, image } = Cine.brut['~' + nom], c = await this.pixels(octets, n, n), r = await this.pixels(image, n * 3, n), o = k * n * n * 4; C.set(c, o);
        for (let y = 0; y < n; y++) for (let x = 0, a = y * n * 12, b = o + y * n * 4; x < n; x++, a += 4, b += 4) { R[b] = r[a]; R[b + 1] = r[a + n * 4]; R[b + 2] = r[a + n * 8]; R[b + 3] = 255; }
        const i = this.NOMS.indexOf(nom); U.uMatI.value[i] = k; U.uMatM.value[i].setRGB(...tete.moyenne.map(v => 1 / Math.max(.004, v))); await suite(0); if (!vif()) return;
      }
      U.uMatC.value = this.tableau(C, n, L.length, true); U.uMatN.value = this.tableau(R, n, L.length, false); for (const t of [U.uMatC.value, U.uMatN.value]) { t.anisotropy = Math.min(8, A); f.textures.push(t); }
    }
    if (f.acteurs.length || f.fines) {
      if (!Cine.brut['~fines']) await Cine.script('textures/fines.js'); if (!vif()) return; const { tete, image } = Cine.brut['~fines'], K = tete.couches, m = f.qualite >= 1 ? 512 : 256, r = await this.pixels(image, m * 3, m * K.length), R = new Uint8Array(m * m * 4 * K.length);
      for (let y = 0; y < m * K.length; y++) for (let x = 0, a = y * m * 12, b = y * m * 4; x < m; x++, a += 4, b += 4) { R[b] = r[a]; R[b + 1] = r[a + m * 4]; R[b + 2] = r[a + m * 8]; R[b + 3] = 255; }
      const t = U.uFines.value = this.tableau(R, m, K.length, false); t.anisotropy = Math.min(4, A); f.textures.push(t); U.uFinesOn.value = 1;
    }
    if (f.feuillage) { if (!Cine.brut['~feuillage']) await Cine.script('textures/feuillage.js'); if (!vif()) return; await this.feuillage(f, A); }
  },
  /** Rameaux, herbes, épis : quatre images découpées, avec leur transparence. */
  async feuillage(f, A) {
    const { tete, octets, image } = Cine.brut['~feuillage'], n = f.qualite >= 1 ? tete.n : tete.n >> 1, k = tete.couches.length, C = await this.pixels(octets, n, n * k), R = await this.pixels(image, n * 2, n * k), N = new Uint8Array(n * n * 4 * k), D = new Uint8Array(C.length);
    for (let y = 0; y < n * k; y++) for (let x = 0, a = y * n * 8, b = y * n * 4; x < n; x++, a += 4, b += 4) { N[b] = R[a]; N[b + 1] = R[a + 1]; N[b + 2] = R[a + 2]; N[b + 3] = R[a + n * 4]; D[b] = C[b]; D[b + 1] = C[b + 1]; D[b + 2] = C[b + 2]; D[b + 3] = R[a + n * 4]; }
    const c = f.U.uFeuC.value = this.tableau(D, n, k, true), r = f.U.uFeuN.value = this.tableau(N, n, k, false); for (const t of [c, r]) { t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.anisotropy = Math.min(8, A); f.textures.push(t); }
  }
};

/** Le tirage des couches dans les shaders. `P` : position au repos, en mètres ; `N` : normale au repos. */
const GLSL_TEXTURES = `
uniform highp sampler2DArray uMatC, uMatN; uniform float uMatI[${Textures.NOMS.length}]; uniform vec3 uMatM[${Textures.NOMS.length}];
${Textures.NOMS.map((n, i) => `#define M_${n.toUpperCase()} ${i}`).join('\n')}
struct Mat { vec3 c; float h; vec3 g; };
vec3 pentes(vec3 r) { vec2 q = r.xy * 2. - 1.; return vec3(-q / sqrt(max(1. - dot(q, q), .10)), r.z); }
vec3 bosseG(vec3 pos, vec3 n, vec3 g, vec3 P) { vec3 sx = dFdx(pos), sy = dFdy(pos), r1 = cross(sy, n), r2 = cross(n, sx); float d = dot(sx, r1); return normalize(abs(d) * n - sign(d) * (dot(g, dFdx(P)) * r1 + dot(g, dFdy(P)) * r2) + n * 1e-9); }
Mat melangeH(Mat a, Mat b, float w) { float x = a.h * .55 + 1. - w, y = b.h * .55 + w, m = max(x, y) - .16; x = max(x - m, 0.); y = max(y - m, 0.); w = y / (x + y); return Mat(mix(a.c, b.c, w), mix(a.h, b.h, w), mix(a.g, b.g, w)); }
/* trois faces, on ne lit que celles qui comptent ; l'image descend quand y descend */
Mat tirer3(int m, vec3 P, vec3 N, float taille) {
  Mat M = Mat(vec3(1.), .5, vec3(0.)); float i = uMatI[m]; vec3 q = P / taille, dx = dFdx(q), dy = dFdy(q); if (i < 0.) return M;
  vec3 w = pow(abs(N), vec3(6.)); w = max(w / (w.x + w.y + w.z) - .06, 0.); w /= w.x + w.y + w.z; M = Mat(vec3(0.), 0., vec3(0.));
  if (w.x > 0.) { vec2 u = vec2(q.z, -q.y), a = vec2(dx.z, -dx.y), b = vec2(dy.z, -dy.y); vec3 r = pentes(textureGrad(uMatN, vec3(u, i), a, b).rgb); M.c += w.x * textureGrad(uMatC, vec3(u, i), a, b).rgb; M.h += w.x * r.z; M.g += w.x * vec3(0., -r.y, r.x); }
  if (w.y > 0.) { vec2 u = q.xz, a = dx.xz, b = dy.xz; vec3 r = pentes(textureGrad(uMatN, vec3(u, i), a, b).rgb); M.c += w.y * textureGrad(uMatC, vec3(u, i), a, b).rgb; M.h += w.y * r.z; M.g += w.y * vec3(r.x, 0., r.y); }
  if (w.z > 0.) { vec2 u = vec2(q.x, -q.y), a = vec2(dx.x, -dx.y), b = vec2(dy.x, -dy.y); vec3 r = pentes(textureGrad(uMatN, vec3(u, i), a, b).rgb); M.c += w.z * textureGrad(uMatC, vec3(u, i), a, b).rgb; M.h += w.z * r.z; M.g += w.z * vec3(r.x, -r.y, 0.); }
  M.c *= uMatM[m]; return M;
}
/* à plat, sans répétition visible : deux tirages décalés, choisis par un bruit large */
Mat tirerSol(int m, vec2 p, float taille, float k) {
  Mat M = Mat(vec3(1.), .5, vec3(0.)); float i = uMatI[m]; vec2 q = p / taille, dx = dFdx(q), dy = dFdy(q); if (i < 0.) return M;
  k *= 8.; float a = floor(k), f = k - a; vec2 oa = sin(vec2(3., 7.) * a) * 1.7, ob = sin(vec2(3., 7.) * (a + 1.)) * 1.7; vec3 ca = textureGrad(uMatC, vec3(q + oa, i), dx, dy).rgb, cb = textureGrad(uMatC, vec3(q + ob, i), dx, dy).rgb; f = smoothstep(.2, .8, f - .1 * dot(ca - cb, vec3(1.)) * uMatM[m].g * .4);
  vec3 r = pentes(mix(textureGrad(uMatN, vec3(q + oa, i), dx, dy).rgb, textureGrad(uMatN, vec3(q + ob, i), dx, dy).rgb, f)); return Mat(mix(ca, cb, f) * uMatM[m], r.z, vec3(r.x, 0., r.y));
}`;
/** Les étoffes, la peau, le cuir : reliefs fins, tirés sur trois faces. Rend (gradient, hauteur). */
const GLSL_FINES = `
uniform highp sampler2DArray uFines; uniform float uFinesOn;
${Textures.FINES.map((n, i) => `#define F_${n.toUpperCase()} ${i}.`).join('\n')}
vec4 tirerF(float i, vec3 P, vec3 N, float taille) {
  vec3 q = P / taille, dx = clamp(dFdx(q), -64., 64.), dy = clamp(dFdy(q), -64., 64.), w = pow(abs(N), vec3(5.)); w = max(w / (w.x + w.y + w.z) - .08, 0.); w /= w.x + w.y + w.z; vec4 R = vec4(0.); if (uFinesOn < .5) return vec4(0., 0., 0., .5);
  if (w.x > 0.) { vec3 r = pentes(textureGrad(uFines, vec3(q.z, -q.y, i), vec2(dx.z, -dx.y), vec2(dy.z, -dy.y)).rgb); R += w.x * vec4(0., -r.y, r.x, r.z); }
  if (w.y > 0.) { vec3 r = pentes(textureGrad(uFines, vec3(q.xz, i), dx.xz, dy.xz).rgb); R += w.y * vec4(r.x, 0., r.y, r.z); }
  if (w.z > 0.) { vec3 r = pentes(textureGrad(uFines, vec3(q.x, -q.y, i), vec2(dx.x, -dx.y), vec2(dy.x, -dy.y)).rgb); R += w.z * vec4(r.x, -r.y, 0., r.z); }
  return R;
}`;
