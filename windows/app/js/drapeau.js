'use strict';
/* Le drapeau du Pakistan, en tissu : une grille déformée par le vent et par les doigts (WebGL),
   avec un dessin fixe en secours si la carte graphique ne suit pas. */

const VERT_DRAPEAU = '#01411C';

/** Dessine le drapeau officiel (3:2) dans un contexte 2D. La construction suit la norme : bande blanche au quart,
    croissant fait de deux cercles posés sur la diagonale du champ vert, étoile dans son ouverture. */
function peindreDrapeau(c, l, h, tissu) {
  const champ = l - l / 4, x0 = l / 4;
  c.fillStyle = '#fff'; c.fillRect(0, 0, l, h);
  c.fillStyle = VERT_DRAPEAU; c.fillRect(x0, 0, champ, h);
  const diag = Math.hypot(champ, h), ux = -champ / diag, uy = h / diag;   // du coin haut droit vers le bas gauche
  const sur = d => [l + ux * d, uy * d];
  const [px, py] = sur(diag / 2), [ox, oy] = sur(0.65 * h), [sx, sy] = sur(0.515 * h);
  c.fillStyle = '#fff';
  c.beginPath(); c.arc(px, py, 0.3 * h, 0, 7); c.fill();
  c.fillStyle = VERT_DRAPEAU;
  c.beginPath(); c.arc(ox, oy, 0.275 * h, 0, 7); c.fill();
  c.fillStyle = '#fff';
  c.beginPath();
  const a0 = Math.atan2(-uy, -ux);                                         // une pointe vers le coin
  for (let i = 0; i < 10; i++) {
    const r = (i % 2 ? 0.382 : 1) * 0.1 * h, a = a0 + i * Math.PI / 5;
    c.lineTo(sx + r * Math.cos(a), sy + r * Math.sin(a));
  }
  c.fill();
  if (!tissu) return;
  /* ourlets et coutures */
  c.globalAlpha = 0.16; c.strokeStyle = '#000'; c.lineWidth = 2;
  c.strokeRect(10, 10, l - 20, h - 20);
  c.beginPath(); c.moveTo(x0 + 6, 0); c.lineTo(x0 + 6, h); c.stroke();
  c.globalAlpha = 0.1; c.fillStyle = '#000'; c.fillRect(0, 0, l * 0.02, h);
  c.globalAlpha = 1;
}

/** Le même drapeau en SVG, 150 × 100, pour les icônes et les vignettes. */
const DRAPEAU_SVG = (() => {
  const champ = 112.5, diag = Math.hypot(champ, 100), ux = -champ / diag, uy = 100 / diag, f = x => Math.round(x * 100) / 100;
  const sur = d => [150 + ux * d, uy * d], [px, py] = sur(diag / 2), [ox, oy] = sur(65), [sx, sy] = sur(51.5), a0 = Math.atan2(-uy, -ux);
  const pts = Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? 3.82 : 10, a = a0 + i * Math.PI / 5; return f(sx + r * Math.cos(a)) + ' ' + f(sy + r * Math.sin(a)); });
  return `<rect width="150" height="100" fill="#fff"/><rect x="37.5" width="112.5" height="100" fill="${VERT_DRAPEAU}"/><circle cx="${f(px)}" cy="${f(py)}" r="30" fill="#fff"/><circle cx="${f(ox)}" cy="${f(oy)}" r="27.5" fill="${VERT_DRAPEAU}"/><path d="M${pts.join('L')}Z" fill="#fff"/>`;
})();
const miniDrapeau = (classe = 'mini-drapeau') => `<svg class="${classe}" viewBox="0 0 150 100" aria-hidden="true">${DRAPEAU_SVG}</svg>`;

const NUANCEUR_SOMMETS = `
attribute vec2 p;
uniform float t, vent;
uniform vec2 origine, taille;
uniform vec4 onde[4];
varying vec2 uv;
varying float lumiere, brillance;
float creux(vec2 q) {
  float tenue = q.x * (0.35 + 0.65 * q.x);
  float v = sin(q.x * 7.2 - t * 3.2 + q.y * 1.3) * 0.098
          + sin(q.x * 12.5 - t * 4.8 - q.y * 2.6) * 0.030
          + sin(q.x * 3.1 - t * 1.6 + q.y * 3.2) * 0.050;
  float r = 0.0;
  for (int i = 0; i < 4; i++) {
    float d = distance(q * vec2(1.5, 1.0), onde[i].xy * vec2(1.5, 1.0));
    r += onde[i].w * sin(d * 24.0 - onde[i].z * 13.0) * exp(-d * 3.4 - onde[i].z * 3.0);
  }
  return v * vent * tenue + r * min(1.0, q.x * 5.0) * 0.07;
}
void main() {
  float e = 0.012, h = creux(p);
  vec3 dx = vec3(e * 1.5, 0.0, creux(p + vec2(e, 0.0)) - h);
  vec3 dy = vec3(0.0, e, creux(p + vec2(0.0, e)) - h);
  vec3 n = normalize(cross(dx, dy));
  lumiere = dot(n, normalize(vec3(-0.62, -0.30, 0.72)));
  brillance = pow(max(0.0, dot(n, normalize(vec3(-0.45, -0.2, 0.87)))), 24.0);
  uv = p;
  vec2 q = vec2(p.x * (1.0 - 0.02 * vent), p.y);
  q.y += h * 0.62 + p.x * p.x * (0.05 + 0.035 * sin(t * 0.9));
  q.x += h * 0.10 - 0.012 * sin(p.y * 3.1416) * vent;
  vec2 ecran = origine + q * taille;
  gl_Position = vec4(ecran.x * 2.0 - 1.0, 1.0 - ecran.y * 2.0, 0.0, 1.0);
}`;
const NUANCEUR_POINTS = `
precision mediump float;
uniform sampler2D image;
uniform float nuit;
varying vec2 uv;
varying float lumiere, brillance;
void main() {
  vec3 c = texture2D(image, uv).rgb;
  float l = 0.23 + 0.97 * lumiere;
  c = c * l + vec3(1.0, 0.95, 0.80) * brillance * 0.10;
  c = mix(c, c * vec3(0.66, 0.58, 0.44), nuit);
  gl_FragColor = vec4(c, 1.0);
}`;

class Drapeau {
  constructor(toile) {
    this.toile = toile; this.ondes = []; this.nuit = 0; this.vent = 1;
    this.image = document.createElement('canvas');
    this.image.width = 2048; this.image.height = 1024;           // puissances de deux, pour les mipmaps
    const c = this.image.getContext('2d');
    c.scale(2048 / 1536, 1); peindreDrapeau(c, 1536, 1024, true);
    try { this.gl = this._webgl(); } catch (e) { this.gl = null; }
    if (!this.gl) this.c2 = toile.getContext('2d');
  }

  _webgl() {
    const gl = this.toile.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true });
    if (!gl) return null;
    const nuanceur = (type, source) => {
      const s = gl.createShader(type); gl.shaderSource(s, source); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    };
    const prog = gl.createProgram();
    gl.attachShader(prog, nuanceur(gl.VERTEX_SHADER, NUANCEUR_SOMMETS));
    gl.attachShader(prog, nuanceur(gl.FRAGMENT_SHADER, NUANCEUR_POINTS));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error('édition de liens');
    gl.useProgram(prog);
    const N = 54, M = 30, sommets = [], indices = [];
    for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) sommets.push(i / N, j / M);
    for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + N + 1; indices.push(a, a + 1, b, b, a + 1, b + 1); }
    this.nbIndices = indices.length;
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(sommets), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);
    const p = gl.getAttribLocation(prog, 'p');
    gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, this.image);
    gl.generateMipmap(gl.TEXTURE_2D);
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    this.u = {};
    for (const k of ['t', 'vent', 'origine', 'taille', 'onde', 'nuit']) this.u[k] = gl.getUniformLocation(prog, k);
    this.toile.addEventListener('webglcontextlost', e => { e.preventDefault(); this.perdu = true; });
    this.toile.addEventListener('webglcontextrestored', () => { try { this.gl = this._webgl(); this.perdu = false; } catch (e) { this.perdu = true; } });
    return gl;
  }

  /** La toile dépasse le drapeau de tous les côtés, pour laisser la place aux vagues. */
  dimensionner(l, h) {
    this.l = l; this.h = h;
    this.marge = { x: l * 0.03, y: h * 0.17 };
    const L = l * 1.08, H = h * 1.42, dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    this.toile.style.width = L + 'px'; this.toile.style.height = H + 'px';
    this.toile.width = Math.round(L * dpr); this.toile.height = Math.round(H * dpr);
    this.L = L; this.H = H; this.fait = -1;                       // changer la taille efface la toile
  }

  /** Onde sous le doigt ; x et y en fraction du drapeau. */
  toucher(x, y, force = 1) {
    this.ondes.unshift({ x: Math.max(0, Math.min(1, x)), y: Math.max(0, Math.min(1, y)), t: this.t || 0, force });
    this.ondes.length = Math.min(this.ondes.length, 4);
  }

  /** Sans WebGL : le drapeau en bandes verticales, décalées et ombrées par la même houle. */
  _bandes(t) {
    if (this.fait === t || (t - this.fait > 0 && t - this.fait < 0.03)) return;
    this.fait = t;
    const c = this.c2, k = this.toile.width / this.L, N = Math.max(60, Math.min(260, Math.round(this.l * k / 3))), { l, h, marge: { x, y } } = this, lb = l / N, ls = this.image.width / N;
    c.setTransform(k, 0, 0, k, 0, 0); c.clearRect(0, 0, this.L, this.H);
    for (let i = 0; i < N; i++) {
      const u = (i + 0.5) / N, a = u * 7.4 - t * 2.6, coup = this.ondes.reduce((s, w) => { const age = t - w.t, d = Math.abs(u - w.x); return age > 2.5 ? s : s + Math.sin(d * 26 - age * 13) * Math.exp(-d * 4 - age * 2.4) * w.force; }, 0);
      const dy = (Math.sin(a) * 0.055 + coup * 0.03) * u ** 0.7 * h * this.vent, pente = Math.cos(a) * u ** 0.7;
      c.drawImage(this.image, i * ls, 0, ls, this.image.height, x + i * lb, y + dy, lb + 0.6, h);
      c.fillStyle = pente > 0 ? `rgba(0,20,10,${pente * 0.3})` : `rgba(255,255,255,${-pente * 0.13})`;
      c.fillRect(x + i * lb, y + dy, lb + (i < N - 1 ? 0.05 : 0.6), h);
    }
    if (this.nuit) { c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(8,12,10,.4)'; c.fillRect(0, 0, this.L, this.H); c.globalCompositeOperation = 'source-over'; }
  }

  dessiner(t) {
    this.t = t;
    if (this.perdu || !this.L) return;
    const { gl, u } = this;
    if (!gl) { this._bandes(t); return; }
    gl.viewport(0, 0, this.toile.width, this.toile.height);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(u.t, t % 6283); gl.uniform1f(u.vent, this.vent); gl.uniform1f(u.nuit, this.nuit);
    gl.uniform2f(u.origine, this.marge.x / this.L, this.marge.y / this.H);
    gl.uniform2f(u.taille, this.l / this.L, this.h / this.H);
    const o = new Float32Array(16);
    this.ondes.forEach((w, i) => { const age = t - w.t; if (age < 2.5) o.set([w.x, w.y, age, w.force], i * 4); });
    gl.uniform4fv(u.onde, o);
    gl.drawElements(gl.TRIANGLES, this.nbIndices, gl.UNSIGNED_SHORT, 0);
  }
}
