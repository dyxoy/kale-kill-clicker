'use strict';
/* Le mixeur : bruitages, ambiances et musique d'une cinématique.
   Le même code joue en direct (AudioContext) ou d'un trait (OfflineAudioContext), à partir d'un journal d'événements. */
Object.assign(Cine, {
  banque: {}, disques: {},
  /** Un lot de bruits : {nom: [mp3 en base64…]}, {nom: durée de la boucle}, {nom: [gain…]}. */
  sons(lot, boucles, gains) { for (const n in lot) Cine.banque[n] = { v: lot[n], boucle: boucles[n] || 0, g: gains[n], prets: [] }; },
  musique(nom, b64) { Cine.disques[nom] = { b64, pret: null }; }
});

class Mix {
  constructor(ctx, sortie, { volume = 1 } = {}) {
    this.ctx = ctx; this.volume = volume; this.hors = typeof OfflineAudioContext !== 'undefined' && ctx instanceof OfflineAudioContext; this.voix = []; this.v = 1; this.tr = 0; this.derniers = {}; this.h = des(5); this.fini = false;
    const G = v => { const g = ctx.createGain(); g.gain.value = v; return g; }, P = f => { const p = ctx.createBiquadFilter(); p.type = 'lowpass'; p.frequency.value = f; p.Q.value = .4; return p; };
    const fin = this.fin = ctx.createDynamicsCompressor(); fin.threshold.value = -5; fin.knee.value = 4; fin.ratio.value = 16; fin.attack.value = .0015; fin.release.value = .11;
    const colle = ctx.createDynamicsCompressor(); colle.threshold.value = -19; colle.knee.value = 12; colle.ratio.value = 2.6; colle.attack.value = .012; colle.release.value = .24;
    this.maitre = G(volume); this.fin.connect(this.maitre); colle.connect(fin);
    const demi = G(.5), doux_ = ctx.createWaveShaper(), n = 4097, C = new Float32Array(n); for (let i = 0; i < n; i++) { const x = (i / (n - 1) * 2 - 1) * 2, a = Math.abs(x); C[i] = a < .8 ? x : Math.sign(x) * (.8 + .19 * Math.tanh((a - .8) / .19)); } doux_.curve = C; this.maitre.connect(demi); demi.connect(doux_); doux_.connect(sortie || ctx.destination);      // au-delà de 0,8 la crête s'arrondit au lieu de se casser
    this.effets = G(1); this.effetsF = P(20000); this.effetsV = G(1); this.effets.connect(this.effetsF); this.effetsF.connect(this.effetsV); this.effetsV.connect(colle);
    this.fond = G(1); this.fondF = P(20000); this.fondV = G(1); this.fond.connect(this.fondF); this.fondF.connect(this.fondV); this.fondV.connect(colle);
    this.air = G(1); this.airF = P(20000); this.airD = G(1); this.airV = G(1); this.air.connect(this.airF); this.airF.connect(this.airD); this.airD.connect(this.airV); this.airV.connect(fin);
    this.parole = G(.92); this.parole.connect(this.maitre);      // les voix ne passent par aucun compresseur : rien ne les écrase
    this.salle = ctx.createConvolver(); this.salle.normalize = false; this.envoi = G(1); this.retour = G(1); this.envoi.connect(this.salle); this.salle.connect(this.retour); this.retour.connect(this.effetsF); this.lieu('montagne');
  }

  /* ── la réponse d'un lieu : bruit qui s'éteint, plus ou moins vite, plus ou moins sombre ── */
  static LIEUX = { montagne: { d: 3.2, t: .62, pre: .12, f: 1500, g: .42, eau: 0, echos: [.34, .61, .97, 1.42] }, plaine: { d: 1.6, t: .30, pre: .06, f: 1300, g: .5, eau: 0, echos: [.5] }, piece: { d: .8, t: .13, pre: .004, f: 3800, g: .55, eau: .22, echos: [] }, rue: { d: 1.4, t: .24, pre: .016, f: 3000, g: .5, eau: .12, echos: [.09, .16] }, ruine: { d: 2.2, t: .42, pre: .02, f: 2300, g: .6, eau: .16, echos: [.12, .27] }, puits: { d: 2.6, t: .60, pre: .02, f: 1900, g: .7, eau: .35, echos: [.07, .15] } };
  lieu(nom) {
    const L = Mix.LIEUX[nom], c = this.ctx, sr = c.sampleRate, n = Math.floor(L.d * sr), b = c.createBuffer(2, n, sr), h = des(17); this.eau = L.eau;
    for (let k = 0; k < 2; k++) { const x = b.getChannelData(k); let y = 0, y2 = 0, bas = 0, e = 0; for (let i = 0; i < n; i++) { const t = i / sr - L.pre; if (t < 0) continue; const f = L.f * (.30 + .70 * Math.exp(-t / (L.t * .8))), a = 1 - Math.exp(-6.283 * f / sr); let s = h() * 2 - 1; for (const q of L.echos) if (Math.abs(t - q * (1 + k * .06)) < .035) s *= 2.6; y += a * (s - y); y2 += a * (y - y2); bas += .004 * (y2 - bas); const v = (y2 - bas) * Math.exp(-t / L.t) * Math.min(1, t / .03) / Math.sqrt(a); x[i] = v; e += v * v; } const g = L.g / Math.sqrt(e); for (let i = 0; i < n; i++) x[i] *= g; }
    this.salle.buffer = b; return this;
  }

  /* ── le chargement ── */
  static decoder(ctx, b64) { const s = atob(b64), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return new Promise((oui, non) => { const p = ctx.decodeAudioData(u.buffer, oui, non); if (p && p.catch) p.catch(non); }); }
  /** Décode tout ce que la scène peut demander : rien n'attend pendant la projection. */
  async charger(lots = ['commun'], disques = [], film = null) {
    const parle = film !== null && Cine.voixPretes.has(film); await Promise.all([...lots.map(l => Cine.script(`sons/${l}.js`)), ...disques.map(d => Cine.script(`sons/musique-${d}.js`)), parle && Cine.script(`voix/${String(film).padStart(2, '0')}.js`).catch(e => Mix.absents.add('voix du film ' + film))]); const T = [];
    if (parle) for (const id in Cine.paroles) if (id.startsWith(film + '.') && !Cine.paroles[id].pret) T.push(async () => { const p = Cine.paroles[id], t = await Mix.decoder(this.ctx, p.b64), d = t.getChannelData(0); let k = 0; while (k < d.length && Math.abs(d[k]) < .0015) k++; p.pret = { t, d: Math.max(0, k / t.sampleRate - .02) }; });
    for (const n in Cine.banque) { const b = Cine.banque[n]; if (!b.prets.length) b.v.forEach((x, i) => T.push(async () => { const t = await Mix.decoder(Mix.petit || this.ctx, x), d = t.getChannelData(0); let k = 0; while (k < d.length && Math.abs(d[k]) < .004) k++; b.prets[i] = { t, d: Math.max(0, k / t.sampleRate - .0006) }; b.v[i] = null; })); }
    Mix.ranger(disques, film); for (const n of disques) { const D = Cine.disques[n]; if (!D.pret) T.push(async () => { D.pret = await Mix.decoder(Mix.petit || this.ctx, D.b64); }); }
    let i = 0; await Promise.all([0, 1, 2, 3, 4, 5].map(async () => { while (i < T.length) await T[i++](); })); return this;
  }

  /** Un disque décodé pèse 25 Mo : on ne garde que ceux du film, et ses répliques. */
  static ranger(sauf = [], film = null) { for (const n in Cine.disques) if (!sauf.includes(n)) Cine.disques[n].pret = null; for (const id in Cine.paroles) if (film === null || !id.startsWith(film + '.')) Cine.paroles[id].pret = null; }
  /** Sur un téléphone, bruits et musiques se déplient à 32 kHz : un tiers de mémoire en moins, et rien qu'on entende. */
  static get petit() { if (!Cine.leger) return null; try { return this._petit ||= new OfflineAudioContext(2, 1, 32000); } catch (e) { return null; } }

  /* ── le lever de rideau ── */
  /** Pendant le montage, les sons demandés font la queue : ils partent avec la première image, et tous les disques sont prêts. */
  retenir() { this.file = []; return this; }
  partir() { const F = this.file; this.file = null; for (const f of F || []) f(); }

  /** L'heure de la carte son pour un instant du film. */
  heure(quand) { return this.hors ? Math.max(0, quand) : this.ctx.currentTime + Math.max(0, quand - this.tr) + .004; }
  _vers(p, v, t, d) { p.cancelScheduledValues(t); if (this.hors || p.cancelAndHoldAtTime === undefined) p.setTargetAtTime(v, t, d / 3); else { p.cancelAndHoldAtTime(t); p.setTargetAtTime(v, t, d / 3); } }

  /* ── la parole ── */
  /** Une réplique. Elle va droit à la sortie ; pendant ce temps le reste du monde baisse la voix, et se relève ensuite sans à-coup. */
  dire(id, o = {}) {
    if (this.file) return void this.file.push(() => this.dire(id, o)); const { quand = this.tr, vol = 1, salle = 0, de = 0, duree = null } = o, P = Cine.paroles[id]?.pret; if (this.fini) return; if (!P) { Mix.absents.add('voix ' + id); return; }
    const c = this.ctx, t = this.heure(quand), reste = P.t.duration - P.d - de, d = Math.min(reste, duree ?? reste), s = c.createBufferSource(), g = c.createGain(); s.buffer = P.t; g.gain.value = vol; if (de) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .012); } if (d < reste) { g.gain.setValueAtTime(vol, t + d - .03); g.gain.linearRampToValueAtTime(0, t + d); } s.connect(g); g.connect(this.parole); if (salle) { const w = c.createGain(); w.gain.value = salle; g.connect(w); w.connect(this.envoi); } s.start(t, P.d + de, d); this.voix.push({ s, fin: t + d, parle: true });
    for (const [n, v] of [['effetsV', .60], ['fondV', .50], ['airV', .42]]) { const p = this[n].gain; p.cancelScheduledValues(Math.max(0, t - .14)); this._vers2(p, v, Math.max(0, t - .14), .22); this._vers2(p, 1, t + d + .08, 1.1); }
  }

  /* ── les bruits ── */
  _choix(nom) { const b = Cine.banque[nom]; if (!b || !b.prets.length) { Mix.absents.add(nom); return null; } const n = b.prets.length; let i = Math.floor(this.h() * n); if (n > 1 && i === this.derniers[nom]) i = (i + 1) % n; this.derniers[nom] = i; return { p: b.prets[i], g: b.g[i], T: b.boucle }; }
  _chaine(vol, pan, sourd, echo, bus, t) {
    const c = this.ctx, g = c.createGain(); g.gain.value = vol; let s = g; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = .3; f.frequency.value = Mix.voile(sourd); s.connect(f); s = f; let p = null; if (c.createStereoPanner) { p = c.createStereoPanner(); p.pan.value = pan; s.connect(p); s = p; } s.connect(bus);
    const e = Math.max(echo, this.eau); if (e > 0) { const w = c.createGain(); w.gain.value = e; f.connect(w); w.connect(this.envoi); } void t; return { g, f, p };
  }
  static voile(s) { return 20000 * Math.pow(.035, borne(s)); }
  son(nom, o = {}) {
    if (this.file) { this.file.push(() => this.son(nom, o)); return null; } const { vol = 1, pan = 0, haut = 1, echo = 0, sourd = 0, quand = this.tr, tenue = 0 } = o;
    if (this.fini || vol < .004) return null; const q = this._choix(nom); if (!q) return null; const c = this.ctx, t = this.heure(quand); if (!this.hors) { this.voix = this.voix.filter(v => v.fin > c.currentTime); if (this.voix.length > 40) { if (vol < .2) return null; const k = this.voix.findIndex(v => !v.parle), [f] = this.voix.splice(Math.max(0, k), 1); try { f.s.stop(t + .02); } catch (e) { /* déjà fini */ } } }
    const s = c.createBufferSource(); s.buffer = q.p.t; s.playbackRate.value = haut; const { g } = this._chaine(vol * q.g, pan, sourd, echo, this.effets, t); s.connect(g); s.start(t, q.p.d); if (tenue) this._vers2(g.gain, 0, t + tenue, 1.2); this.voix.push({ s, fin: t + q.p.t.duration / haut });
    if (vol * q.g > .5 && Mix.FORTS.has(nom)) { const a = this.airD.gain; this._vers(a, .45, t, .03); this._vers2(a, 1, t + .22, .9); } return s;
  }
  _vers2(p, v, t, d) { p.setTargetAtTime(v, t, d / 3); }
  static FORTS = new Set(['explosion', 'canon', 'fusil', 'fusil-proche', 'mitrailleuse', 'tranche', 'coup', 'avalanche', 'effondre']);
  static absents = new Set();

  /** Un bruit continu : vent, train, foule… Rend une poignée : regler({vol, pan, haut, sourd}), arreter(durée). */
  boucle(nom, o = {}) {
    if (this.file) { let q = null; const F = this.file, H = {}; for (const k of ['regler', 'arreter']) H[k] = (...x) => { if (q) q[k](...x); else F.push(() => q[k](...x)); }; F.push(() => { q = this.boucle(nom, o); }); return H; }
    const { vol = 1, pan = 0, haut = 1, sourd = 0, echo = 0, quand = this.tr, fondu = 1.2, vivant = false } = o, q = this._choix(nom), P = { regler() {}, arreter() {} }; if (!q || this.fini) return P; if (!vivant) (this.fonds ||= []).push(P); const c = this.ctx, t = this.heure(quand), s = c.createBufferSource(); s.buffer = q.p.t; s.loop = q.T > 0; if (q.T) { s.loopStart = .15; s.loopEnd = .15 + q.T; } s.playbackRate.value = haut; const { g, f, p } = this._chaine(0, pan, sourd, echo, this.fond, t); s.connect(g); s.start(t, .15); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * q.g, t + fondu); let libre = t + fondu;
    P.regler = (o = {}, quand = this.tr) => { const u = Math.max(this.heure(quand), libre); if (o.vol !== undefined) this._vers2(g.gain, o.vol * q.g, u, .16); if (o.pan !== undefined && p) this._vers2(p.pan, borne(o.pan, -1, 1), u, .12); if (o.haut !== undefined) this._vers2(s.playbackRate, o.haut, u, .12); if (o.sourd !== undefined) this._vers2(f.frequency, Mix.voile(o.sourd), u, .16); };
    P.arreter = (d = 1, quand = this.tr) => { const u = Math.max(this.heure(quand), libre); this._vers2(g.gain, 0, u, d); try { s.stop(u + d * 1.6); } catch (e) { /* déjà fini */ } }; return P;
  }
  /** On change de lieu : les ambiances se taisent. Ce qui vit quelque part (un feu, un train que l'on suit) continue. */
  arreterBoucles(d = .7, quand = this.tr) { if (this.file) return void this.file.push(() => this.arreterBoucles(d, quand)); for (const P of (this.fonds || []).splice(0)) P.arreter(d, quand); }

  /* ── la musique : un disque à la fois, en fondu enchaîné ── */
  musique(nom, o = {}) {
    if (this.file) return void this.file.push(() => this.musique(nom, o)); const { vol = .7, quand = this.tr, debut = 0, fondu = nom ? .08 : 2.5, quitte = 1.6 } = o;
    if (this.fini) return; const t = this.heure(quand), c = this.ctx; if (this.disque) { const { s, g } = this.disque, d = nom ? quitte : fondu; this._vers2(g.gain, 0, t, d); try { s.stop(t + d * 1.8); } catch (e) { /* déjà fini */ } this.disque = null; }
    if (!nom) return; const D = Cine.disques[nom]; if (!D?.pret) { Mix.absents.add('musique ' + nom); return; } const s = c.createBufferSource(), g = c.createGain(); s.buffer = D.pret; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * .62, t + fondu); s.connect(g); g.connect(this.air); s.start(t, debut + .025); this.disque = { s, g, vol };
  }

  /* ── le temps du film ── */
  /** Au ralenti, le monde s'étouffe ; quand le temps repart, il se rouvre. */
  allure(v, tr) {
    this.tr = tr; const k = v < .2 ? 2 : v < .75 ? 1 : 0; if (k === this.v0) return; const vieux = this.v0; this.v0 = k; if (vieux === undefined && !k) return; const t = this.heure(tr);
    const [a, b, g] = k === 2 ? [20000, 700, .5] : k === 1 ? [3400, 900, .62] : [20000, 20000, 1], d = k ? .07 : .5; if (k !== 2) this._vers2(this.effetsF.frequency, a, t, d); this._vers2(this.fondF.frequency, b, t, d); this._vers2(this.airF.frequency, k ? 1500 : 20000, t, d); this._vers2(this.fond.gain, g, t, d);
  }
  /** Silence, net : tout ce qui sonnait est coupé, l'écho aussi. Ce qui viendra ensuite s'entendra, sec. */
  taire(d = .02, quand = this.tr) {
    if (this.file) return void this.file.push(() => this.taire(d, quand)); if (this.fini) return; const t = this.heure(quand); this._vers2(this.maitre.gain, 0, t, d); this._vers2(this.retour.gain, 0, t, d); for (const v of this.voix) try { v.s.stop(t + d * 3); } catch (e) { /* déjà fini */ }
    this.arreterBoucles(d, quand); if (this.disque) { try { this.disque.s.stop(t + d * 3); } catch (e) { /* déjà fini */ } this.disque = null; } this._vers2(this.maitre.gain, this.volume, t + .25, .02);
  }
  regler(volume) { this.volume = volume; this._vers2(this.maitre.gain, volume, this.ctx.currentTime, .1); }
  pause(oui) { if (this.hors) return; if (oui) this.ctx.suspend?.(); else this.ctx.resume?.(); }
  fermer(d = .5) { if (this.fini || this.hors) return; this.fini = true; const c = this.ctx, t = c.currentTime; this._vers2(this.maitre.gain, 0, t, d); setTimeout(() => { for (const v of this.voix) try { v.s.stop(); } catch (e) { /* déjà fini */ } this.maitre.disconnect(); }, d * 1500); }
}

/** Même visage que Mix, mais n'écrit que des notes : la bande-son se fabrique ensuite d'un trait. */
class Journal {
  constructor() { this.L = []; this.n = 0; this.tr = 0; this.v0 = undefined; }
  _date(o) { return { ...o, quand: Math.max(o.quand ?? 0, this.tr) }; }
  son(nom, o = {}) { this.L.push(['son', nom, this._date(o)]); }
  musique(nom, o = {}) { this.L.push(['musique', nom, this._date(o)]); }
  dire(id, o = {}) { this.L.push(['dire', id, this._date(o)]); }
  lieu(nom) { this.L.push(['lieu', nom]); return this; }
  boucle(nom, o = {}) { const i = this.n++; if (!o.vivant) (this.fonds ||= []).push(i); this.L.push(['boucle', nom, this._date(o), i]); return { regler: (r, quand = this.tr) => this.L.push(['regler', i, r, quand]), arreter: (d, quand = this.tr) => this.L.push(['arreter', i, d, quand]) }; }
  taire(d = .02, quand = this.tr) { this.L.push(['taire', d, quand]); this.fonds = []; }
  arreterBoucles(d = .7, quand = this.tr) { for (const i of (this.fonds || []).splice(0)) this.L.push(['arreter', i, d, quand]); }
  allure(v, tr) { this.tr = tr; const k = v < .2 ? 2 : v < .75 ? 1 : 0; if (k !== this.v0) { this.v0 = k; this.L.push(['allure', v, tr]); } }
  fermer() {}
  /** Rejoue le journal dans un contexte hors ligne et rend le son mélangé. */
  static async jouer(L, duree, lots, disques, film = null, sr = 44100) {
    const c = new OfflineAudioContext(2, Math.ceil(duree * sr), sr), m = new Mix(c); await m.charger(lots, disques, film); const B = {};
    for (const [q, a, b, d] of L) { if (q === 'son') m.son(a, b); else if (q === 'musique') m.musique(a, b); else if (q === 'dire') m.dire(a, b); else if (q === 'lieu') m.lieu(a); else if (q === 'boucle') B[d] = m.boucle(a, b); else if (q === 'regler') B[a]?.regler(b, d); else if (q === 'arreter') B[a]?.arreter(b, d); else if (q === 'allure') m.allure(a, b); else if (q === 'taire') m.taire(a, b); }
    return c.startRendering();
  }
}
