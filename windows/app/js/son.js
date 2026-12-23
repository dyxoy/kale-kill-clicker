'use strict';
/* Tous les sons sont fabriqués à la volée : tabla, clochettes de cheville, bansuri, santour. Aucun fichier audio. */

const Son = {
  actif: true, volume: 0.6, ctx: null, temps: 0,

  /** À appeler depuis un geste : les navigateurs n'ouvrent le son qu'à ce moment-là. */
  ouvrir() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); return; }
    try {
      const A = window.AudioContext || window.webkitAudioContext;
      const c = this.ctx = new A();
      this.sortie = c.createGain(); this.sortie.gain.value = this.volume * 0.7;
      const limite = c.createDynamicsCompressor(); limite.threshold.value = -14; limite.ratio.value = 6;
      this.sortie.connect(limite); limite.connect(c.destination);
      const b = this.souffle = c.createBuffer(1, c.sampleRate, c.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    } catch (e) { this.ctx = null; this.actif = false; }
  },
  regler(volume) { this.volume = volume; if (this.sortie) this.sortie.gain.value = volume * 0.7; },
  get pret() { return this.actif && !this.coupe && this.ctx && this.ctx.state === 'running'; },

  onde(f, t, duree, force, { type = 'sine', vers, montee = 0.002 } = {}) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (vers) o.frequency.exponentialRampToValueAtTime(vers, t + duree * 0.7);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(force, t + montee);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
    o.connect(g); g.connect(this.sortie); o.start(t); o.stop(t + duree + 0.02);
    return o;
  },
  bruitage(t, duree, force, f, q = 1, type = 'bandpass') {
    const c = this.ctx, s = c.createBufferSource(), g = c.createGain(), k = c.createBiquadFilter();
    s.buffer = this.souffle; k.type = type; k.frequency.value = f; k.Q.value = q;
    g.gain.setValueAtTime(force, t); g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
    s.connect(k); k.connect(g); g.connect(this.sortie); s.start(t, Math.random() * 0.5, duree + 0.05);
  },

  /* ── le tabla : la peau aiguë sonne sur des harmoniques justes, la grave glisse sous la paume ── */
  frappe(bol, v = 1, t = this.ctx.currentTime) {
    const aigu = (a, d) => { [1, 2, 3, 4].forEach((h, i) => this.onde(294 * h * (1 + Math.random() * 0.002), t, d / (1 + i * 0.7), a * v * [0.34, 0.42, 0.2, 0.08][i])); this.bruitage(t, 0.018, 0.4 * v, 3200, 1.2); };
    const grave = a => { this.onde(72, t, 0.46, a * v * 0.9, { vers: 106 }); this.bruitage(t, 0.03, 0.22 * v, 260, 0.8); };
    const sec = a => { this.bruitage(t, 0.06, a * v, 900, 1.4); this.onde(210, t, 0.05, 0.12 * v); };
    ({ dha: () => { aigu(0.5, 0.42); grave(0.62); }, na: () => aigu(0.55, 0.36), ti: () => { sec(0.4); aigu(0.14, 0.1); }, ka: () => sec(0.55),
      ge: () => grave(0.7), dhi: () => { aigu(0.34, 0.6); grave(0.6); }, tin: () => aigu(0.32, 0.55) })[bol]();
  },
  /* Keherwa, le cycle de huit temps des chansons de mariage : un clic, un temps. */
  THEKA: ['dha', 'ge', 'na', 'ti', 'na', 'ka', 'dhi', 'na'],
  clic(combo = 0) {
    if (!this.pret) return;
    const t = this.ctx.currentTime;
    if (t - (this.dernier || 0) > 1.6) this.temps = 0;
    if (t - (this.dernier || 0) < 0.028) return;
    this.dernier = t;
    this.frappe(this.THEKA[this.temps % 8], 0.34 + 0.24 * combo);
    this.temps++;
  },

  /* ── clochettes et cordes ── */
  grelots(n = 4, force = 0.05) {
    if (!this.pret) return;
    const t = this.ctx.currentTime;
    for (let i = 0; i < n; i++) { const d = t + i * 0.032 + Math.random() * 0.02; for (const f of [3100, 4650, 6900]) this.onde(f * (0.97 + Math.random() * 0.06), d, 0.13 + Math.random() * 0.12, force / (f / 3100)); }
  },
  corde(f, quand = 0, force = 0.16) {
    const t = this.ctx.currentTime + quand;
    [1, 2, 3, 4.02, 5.05].forEach((h, i) => this.onde(f * h, t, 1.1 / (1 + i * 0.55), force / (1 + i * 1.3), { type: i ? 'sine' : 'triangle' }));
    this.bruitage(t, 0.012, 0.1, 4200, 1);
  },
  melodie(notes, pas = 0.095, force) { if (this.pret) notes.forEach((n, i) => this.corde(293.66 * Math.pow(2, n / 12), i * pas, force)); },

  cloche(f = 1250, force = 0.16) {
    if (!this.pret) return;
    const t = this.ctx.currentTime;
    [[1, 1], [2.02, 0.5], [2.98, 0.35], [4.2, 0.2], [5.4, 0.12]].forEach(([h, a]) => this.onde(f * h, t, 1.3 / h + 0.2, force * a));
  },
  flute(notes, force = 0.12) {
    if (!this.pret) return;
    let t = this.ctx.currentTime;
    for (const [n, d] of notes) {
      const f = 587.33 * Math.pow(2, n / 12), o = this.onde(f * 0.965, t, d * 1.25, force, { montee: 0.05 });
      o.frequency.linearRampToValueAtTime(f, t + 0.06);
      this.onde(f * 2, t, d, force * 0.16, { montee: 0.05 }); this.bruitage(t, d, force * 0.22, f * 2, 3);
      t += d;
    }
  },

  /* ── les événements du jeu ── */
  achat() { this.grelots(3, 0.045); if (this.pret) this.frappe('ti', 0.4); },
  objet(rarete = 0) { this.grelots(3 + rarete, 0.045); this.melodie([[7], [7, 9], [4, 7, 11], [0, 4, 7, 12], [0, 4, 6, 7, 11, 12]][rarete], 0.08, 0.09); },
  palier() { if (!this.pret) return; const t = this.ctx.currentTime; ['dha', 'ti', 'dha', 'dha'].forEach((b, i) => this.frappe(b, 0.6, t + [0, 0.09, 0.18, 0.34][i])); this.grelots(6, 0.05); },
  succes() { this.melodie([0, 4, 7], 0.07, 0.075); },
  chapitre() { this.cloche(620, 0.14); this.flute([[0, 0.3], [2, 0.16], [4, 0.5]], 0.06); },
  cerf() { this.flute([[7, 0.13], [9, 0.13], [12, 0.34]], 0.09); },
  attrape() { this.melodie([0, 4, 6, 7, 11, 12, 16], 0.055, 0.13); this.grelots(9, 0.06); },
  maitre() { if (!this.pret) return; const t = this.ctx.currentTime; this.frappe('dha', 1, t); this.frappe('dhi', 0.8, t + 0.08); this.cloche(1660, 0.07); },
  chevre() { this.cloche(1480, 0.14); setTimeout(() => this.cloche(1520, 0.1), 190); setTimeout(() => this.cloche(1450, 0.12), 380); },
  klaxon() { if (!this.pret) return; const t = this.ctx.currentTime; [[392, 0], [494, 0.16], [392, 0.32], [587, 0.48]].forEach(([f, d]) => { this.onde(f, t + d, 0.17, 0.1, { type: 'square' }); this.onde(f * 1.01, t + d, 0.17, 0.08, { type: 'sawtooth' }); }); },
  releve() {
    if (!this.pret) return;
    const t = this.ctx.currentTime;
    for (let i = 0; i < 26; i++) this.frappe(i % 4 ? 'ti' : 'dha', 0.2 + i * 0.03, t + 1.9 * (1 - Math.pow(1 - i / 26, 1.7)));
    setTimeout(() => { this.frappe('dha', 1.2); this.melodie([0, 4, 6, 7, 11, 12, 16, 19, 24], 0.1, 0.16); this.cloche(880, 0.2); }, 2000);
  }
};
