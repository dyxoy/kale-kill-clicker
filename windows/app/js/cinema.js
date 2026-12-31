'use strict';
/* Le cinéma : l'histoire se joue en trois dimensions, et elle se lance toute seule.
   Au premier lancement, l'avertissement et le film d'ouverture ; ensuite, une scène à chaque palier du musée.
   Rien n'est chargé avant la première projection : ni la 3D, ni les modèles, ni les sons. */

const FILMS = { 0: 56, 1: 33, 2: 36, 3: 50, 4: 57, 5: 50, 6: 41, 7: 51, 8: 46, 9: 48, 10: 37, 11: 47, 12: 44, 13: 92, 14: 43, 15: 54, 16: 62, 17: 57, 18: 119, 19: 96, 20: 54, 21: 93, 22: 64, 23: 79, 24: 68, 25: 62, 26: 86, 27: 78, 28: 145, 29: 64, 30: 62 };                                        // numéro de la scène : durée en secondes ; 0 est l'ouverture
const NB_FILMS = Object.keys(FILMS).length - 1;
const AVIS = 'Ceci est une œuvre de fiction. Toute ressemblance avec des personnes existantes ou ayant existé serait purement fortuite.';

const Cinema = {
  ouvert: false, film: null, boite: null, plusTard: false, vues: 0, _pret: 0,
  PIECES: ['noyau', 'mix', 'three', 'textures', 'matieres', 'acteurs', 'effets', 'decors', 'pantin', 'escrime', 'film', 'mise', 'lieux', 'monde', 'papiers', 'rixe', 'engins', 'convois', 'dialogues', 'kale', 'palais'],

  /** L'appareil sait-il projeter ? */
  get peut() {
    if (this._peut === undefined) try { const c = document.createElement('canvas').getContext('webgl2'); this._peut = !!c && typeof DecompressionStream === 'function'; c?.getExtension('WEBGL_lose_context')?.loseContext(); } catch (e) { this._peut = false; }
    return this._peut;
  },
  a: i => !!FILMS[i + 1],
  /** 0 : jamais montrée ; 1 : vue ; 2 : passée. L'ouverture est la scène −1. */
  vu: i => jeu.e.marques['scene' + (i + 1)] || 0,
  titre: i => (i < 0 ? 'L’ouverture' : typo(SOIREES[i].titre)),
  /** La plus ancienne scène gagnée qui attend encore d'être montrée, ou −1. */
  get prochaine() { for (let i = 0; i < NB_FILMS; i++) if (jeu.soireeOuverte(i) && !this.vu(i)) return i; return -1; },

  /** Appelé chaque seconde : dès que la place est libre, la scène part. */
  guetter() {
    const i = this.ouvert || this.plusTard ? -1 : this.prochaine, libre = i >= 0 && !document.hidden && !Son.cache && !$('dialog[open]') && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName) && performance.now() - dernierGeste < 25000;
    if (!libre) { this._pret = 0; return; } if (this._pret++) { this._pret = 0; this.jouer(i); }      // un battement d'abord : l'achat s'entend, puis le rideau
  },
  /** Rend la main quand l'écran est libre. */
  libre() { return this.ouvert ? new Promise(r => (this._libres ||= []).push(r)) : Promise.resolve(); },
  /** Le compte vient de rendre une partie où l'ouverture est déjà vue : l'avertissement se retire. */
  renoncer() { if (this.ouvert && this.i < 0 && this._appui) this.fermer(false, true); },

  duree(i) { const s = FILMS[i + 1]; return s < 60 ? s + NBSP + 's' : Math.floor(s / 60) + NBSP + 'min' + (s % 60 ? NBSP + String(s % 60).padStart(2, '0') : ''); },
  affiche: i => `cine/affiches/${String(i + 1).padStart(2, '0')}.jpg`,

  batir() {
    const d = document.createElement('dialog'); d.id = 'cinema'; d.setAttribute('aria-label', 'Cinématique');
    d.innerHTML = `<div class="ecran"><canvas></canvas></div><div class="plaque" aria-hidden="true"><b></b><i></i><span></span></div><p class="sous-titre" aria-live="polite"></p>
      <button class="frapper" hidden><i></i><b></b></button><p class="juste" aria-hidden="true"></p>
      <div class="carton"><p class="avis">${typo(AVIS)}</p><p class="num"></p><h2></h2><p class="ou"></p><div class="fil"><i></i></div><p class="aide"></p><p class="appui"><b>Touchez pour commencer</b><small>Avec le son, c’est mieux.</small></p><div class="apres"><button class="bouton suite">Scène suivante</button><button class="bouton creux tard">Plus tard</button></div></div>
      <div class="coin"><button class="st" aria-pressed="false">Sous-titres</button><button class="passer">Passer</button></div>`;
    d.addEventListener('cancel', e => { e.preventDefault(); if (d.className === 'entracte') $('.tard', d).click(); else if (!d.classList.contains('seuil')) this.fermer(); });
    const geste = () => { if (this._appui) return this._appui(); if (!this.toucher() && this.film) { d.classList.add('voir'); clearTimeout(this._voir); this._voir = setTimeout(() => d.classList.remove('voir'), 2600); } };
    d.addEventListener('pointerdown', e => { if (!e.target.closest('button') && !this._appui) geste(); });
    d.addEventListener('click', e => { if (!e.target.closest('button') && this._appui) geste(); });                    // le son ne s'ouvre que sur un vrai clic
    d.addEventListener('keydown', e => { if (e.key !== ' ' && e.key !== 'Enter') return; if (e.target.closest('button') && !this.film?.attente) return; e.preventDefault(); if (!e.repeat) geste(); });   // un geste demandé passe toujours avant « Passer »
    $('.passer', d).onclick = () => this.fermer(); $('.suite', d).onclick = () => this.projeter(this.i, false); $('.tard', d).onclick = () => { this.plusTard = true; this.rideau(); };
    $('.st', d).onclick = () => { const o = jeu.e.options; o.sousTitres = !o.sousTitres; $('.st', d).setAttribute('aria-pressed', o.sousTitres); const t = $('.sous-titre', d); t.classList.toggle('vif', o.sousTitres && !!t.dataset.dit); };
    document.body.append(d); return d;
  },

  toucher() { return this.film ? this.film.toucher() : 0; },

  /** Téléphone rangé, onglet caché, fenêtre réduite : l'image et le son s'arrêtent ensemble, et reprennent au même endroit. */
  pause(oui) { if (!this.ouvert) return; this.arret = oui; (this.film || this.enCours)?.mix?.pause(oui); },

  /** Joue la scène `i` et ce qui suit. `revoir` : depuis l'onglet, sans rien compter ni enchaîner. La promesse se tient quand l'écran se referme. */
  jouer(i, { revoir = false } = {}) {
    if (this.ouvert || !this.a(i)) return Promise.resolve(false);
    const d = this.boite ||= this.batir(); this.ouvert = true; this.arret = document.hidden; d.className = 'attend'; d.showModal(); d.tabIndex = -1; d.focus({ focusVisible: false }); Son.couper(true);
    return new Promise(fin => { this.rendre = fin; this.projeter(i, revoir); });
  },

  /** Charge ce qu'il faut et projette. */
  async projeter(i, revoir) {
    const n = i + 1, d = this.boite, jeton = this.jeton = {}, vif = () => this.jeton === jeton, o = jeu.e.options, seuil = i < 0 && !revoir; clearTimeout(this._auto);
    const verrou = seuil || (o.son && Son.ctx?.state !== 'running'); Object.assign(this, { i, revoir, film: null, enCours: null, echelle: 1, _appui: null }); d.className = (seuil ? 'seuil ' : '') + (i < 0 ? 'ouverture ' : '') + (verrou ? 'verrou ' : '') + 'attend';
    ecrire($('.num', d), i < 0 ? '' : 'Scène ' + romain(n)); ecrire($('h2', d), this.titre(i)); ecrire($('.ou', d), i < 0 ? '' : typo(SOIREES[i].lieu + '. ' + SOIREES[i].date + '.')); this.ihm(d).texte(null); $('.frapper', d).hidden = true; $('.st', d).setAttribute('aria-pressed', o.sousTitres); if (d.contains(document.activeElement)) d.focus({ focusVisible: false });
    ecrire($('.aide', d), matchMedia('(pointer: coarse)').matches ? 'Quand le temps s’arrête, touchez.' : 'Quand le temps s’arrête, cliquez, ou appuyez sur Espace.');
    const fil = p => $('.fil', d).style.setProperty('--part', Math.max(this._fil = Math.max(p, this._fil || 0), 0).toFixed(3)); this._fil = 0; fil(.02);
    const appui = verrou ? new Promise(oui => { this._appui = () => { this._appui = null; if (o.son) Son.ouvrir(); d.classList.remove('seuil', 'verrou'); oui(); }; }) : Promise.resolve();
    const sonner = () => { if (!o.son) return null; Son.ouvrir(); return Son.ctx ? new Mix(Son.ctx, null, { volume: o.volume * 1.15 }).retenir() : null; };
    try {
      if (!this.peut) return await this.conter(n, vif, appui, sonner, fil);
      let k = 0; const total = this.PIECES.length + 3, pas = () => fil(.75 * ++k / total);
      await (this._pieces ||= this.installer(pas).catch(e => { this._pieces = null; throw e; })); if (!vif()) return;
      const qualite = Math.min(innerWidth, innerHeight) < 600 ? .5 : 1; Cine.leger = qualite < 1;
      await Cine.script(`recits/${String(n).padStart(2, '0')}.js`); if (!vif()) return; pas(); const S = Cine.scenes[n]; if (!seuil) await appui; if (!vif()) return;      // l'ouverture se prépare pendant qu'on lit l'avertissement
      let mix = seuil ? null : sonner(); const charger = () => mix?.charger(S.sons, S.disques, n), bande = seuil ? appui.then(() => { if (vif()) { mix = this.enCours.mix = sonner(); return charger(); } }) : charger(); bande?.catch(() => {});
      if (this._montage) await Promise.race([this._montage, new Promise(r => setTimeout(r, 2500))]); if (!vif()) return;      // le film d'avant, fermé pendant qu'il se montait, finit de s'arrêter
      const calme = reduit.matches || !o.effets, vieux = $('canvas', d), toile = document.createElement('canvas'); vieux.replaceWith(toile);   // un canevas par film : un contexte perdu ne se rouvre pas
      const { l, h, ratio } = this.cadrer(), f = this.enCours = new Film(toile, l, h, { ratio, qualite, calme, mix, ihm: this.ihm(d) });
      toile.addEventListener('webglcontextlost', e => { e.preventDefault(); if (vif() && this.ouvert) this.rater('La projection s’est arrêtée', 'La carte graphique a repris sa mémoire. La scène reviendra au prochain lancement.'); });
      if (seuil && o.son) for (const c of ['sons/commun.js', ...S.sons.map(l => `sons/${l}.js`), ...S.disques.map(m => `sons/musique-${m}.js`)]) Cine.script(c).catch(() => {});      // on prend de l'avance ; ce qui manque sera redemandé
      const montage = S.monter(f); this._montage = montage.catch(() => {}); await montage; pas(); if (!vif()) return f.fermer(); f.portrait(n); await Textures.preparer(f, vif); if (!vif()) return f.fermer();
      f.duree = S.duree; fil(.80); await new Promise(r => setTimeout(r, 30)); await f.rendu.compileAsync?.(f.scene, f.camera); if (!vif()) return f.fermer(); fil(.90); await new Promise(r => setTimeout(r, 30)); f.amorcer(); await bande; await appui; if (!vif()) return f.fermer(); fil(1);
      await new Promise(r => setTimeout(r, 420)); if (!vif()) return f.fermer();
      this.film = f; d.classList.replace('attend', 'joue'); mix?.partir(); this.tourner(f, jeton);
    } catch (e) { if (!vif()) return; console.warn('Projection impossible :', e); this.rater('La scène ne s’ouvre pas', 'Il manque un morceau de la bobine. Elle reviendra au prochain lancement.'); }
  },
  /** Le projecteur : chaque pièce n'est chargée qu'une fois, même si l'on ferme et rouvre pendant ce temps. */
  /** Une seule fois, même si un film et la musique de fond le demandent ensemble. */
  noyau() { return this._noyau ||= (typeof Cine === 'undefined' ? this._script('cine/noyau.js') : Promise.resolve()).then(() => { Cine.dossier = 'cine/'; }, e => { this._noyau = null; throw e; }); },
  async installer(pas) { await this.noyau(); pas(); await Promise.all(this.PIECES.slice(1).map(p => Cine.script(p + '.js').then(pas))); this.freiner(); this.pret = true; },
  /** Un film qu'on ferme pendant qu'il se monte s'arrête à l'étape suivante, au lieu de tout charger pour rien. */
  freiner() {
    const P = Film.prototype; for (const k of Object.getOwnPropertyNames(P)) { const fn = Object.getOwnPropertyDescriptor(P, k).value; if (fn?.constructor.name !== 'AsyncFunction') continue; P[k] = function (...a) { if (!this.fermee) return fn.apply(this, a); const non = Promise.reject(new Error('film fermé')); non.catch(() => {}); return non; }; }
  },
  /** La scène n'a pas pu se jouer : elle reste due, et le jeu continue. */
  rater(titre, texte) { this.plusTard = true; this.fermer(false, true); annoncer({ ic: '🎞', teinte: 0, titre, texte }); },

  /** Un appareil sans 3D : l'affiche de la scène, et toutes ses voix. */
  async conter(n, vif, appui, sonner, fil) {
    const d = this.boite, ihm = this.ihm(d); if (!this.voix) { await this.noyau(); await Promise.all(['mix', 'dialogues'].map(p => Cine.script(p + '.js'))); this.voix = true; } fil(.5); await appui; if (!vif()) return;
    const mix = sonner(); await mix?.charger([], [], n); mix?.partir(); if (!vif()) return; fil(1); $('.ecran', d).style.cssText = `inset:0;transform:none;background:#000 url(${this.affiche(n - 1)}) center/contain no-repeat`; d.classList.replace('attend', 'joue'); this.enCours = { mix, fermer() { mix?.fermer(.4); } };
    const dormir = s => new Promise(r => setTimeout(r, s * 1000)); await dormir(1); for (const id in Cine.dialogues) if (id.startsWith(n + '.')) { if (!vif()) return; const [qui, duree, texte] = Cine.dialogues[id]; ihm.texte({ qui, texte, muet: !mix }); mix?.dire(id); await dormir(duree + .3); if (!vif()) return; ihm.texte(null); await dormir(.8); } if (vif()) this.fermer(true);
  },
  _script: src => new Promise((oui, non) => { const s = document.createElement('script'); s.src = src; s.onload = oui; s.onerror = () => { s.remove(); non(new Error('fichier absent : ' + src)); }; document.head.append(s); }),

  /** L'image remplit l'écran, debout comme couché. */
  cadrer() {
    const e = $('.ecran', this.boite), L = innerWidth, H = innerHeight, a = Math.max(.44, Math.min(2.4, L / H)); let l = L, h = Math.round(L / a); if (h > H) { h = H; l = Math.round(H * a); }
    e.style.cssText = `width:${l}px;height:${h}px`; this.boite.style.setProperty('--bord', Math.max(0, (H - h) / 2) + 'px'); this.boite.style.setProperty('--sous', H * .43 + h / 2 + 18 + 'px'); this.boite.classList.toggle('debout', H - h > 150);
    const max = matchMedia('(pointer: coarse)').matches ? 8.5e5 : 2.1e6; return { l, h, ratio: Math.min(devicePixelRatio || 1, Math.sqrt(max / (l * h))) * (this.echelle || 1) };
  },
  ihm(d) {
    const s = $('.sous-titre', d), b = $('.frapper', d), j = $('.juste', d), c = $('.plaque', d); let fin = 0;
    return {
      /* les paroles s'entendent ; elles ne s'écrivent que si l'on veut des sous-titres, ou si le son est coupé */
      texte: q => { const voir = !!q && (jeu.e.options.sousTitres || !jeu.e.options.son || q.muet); s.classList.toggle('vif', voir); s.dataset.dit = q ? 1 : ''; if (q) { s.dataset.qui = q.qui || ''; ecrire(s, typo(q.texte)); } },
      /* un personnage entre dans l'histoire : son nom, une seule fois */
      carte: (nom, sous = '', o = {}) => { clearTimeout(fin); c.className = 'plaque ' + (o.ton || ''); ecrire(c.children[0], nom); ecrire(c.children[2], typo(sous)); void c.offsetWidth; c.classList.add('va'); fin = setTimeout(() => { c.className = 'plaque ' + (o.ton || ''); }, (o.temps || 3.6) * 1000); },
      geste: (texte, x, seul) => {
        if (texte) { b.hidden = false; ecrire(b.lastElementChild, typo(texte)); b.style.setProperty('--delai', x + 's'); b.classList.remove('va'); void b.offsetWidth; b.classList.add('va'); return; }
        b.hidden = true; if (seul) return; j.className = 'juste'; void j.offsetWidth; ecrire(j, typo(x > .7 ? BRAVOS[Math.floor(Math.random() * BRAVOS.length)] : 'Touché')); j.classList.add('va'); j.classList.toggle('or', x > .7);
      },
      vibrer: ms => { try { if (o_vibre()) navigator.vibrate?.(ms); } catch (e) { /* tant pis */ } }
    };
  },

  tourner(f, jeton) {
    let avant = 0, lents = 0, n = 0, moy = 1 / 60; const d = this.boite;
    const redim = () => { if (this.film !== f) return; const c = this.cadrer(); f.taille(c.l, c.h, c.ratio); }; this._redim = redim; addEventListener('resize', redim);
    const image = ms => {
      if (this.jeton !== jeton || this.film !== f) return; requestAnimationFrame(image); if (!avant) { avant = ms; return; }
      const vrai = (ms - avant) / 1000; avant = ms; if (this.arret) return; const dt = Math.min(.1, vrai), k = Math.max(1, Math.ceil(dt / .034));
      for (let j = 0; j < k; j++) f.avancer(dt / k, j === k - 1);
      /* l'image rétrécit si la machine peine */
      if (vrai < .5) { moy += (vrai - moy) * .06; if (++n > 40 && moy > 1 / 36 && (this.echelle || 1) > .36) { n = 0; lents++; this.echelle = (this.echelle || 1) * (moy > 1 / 20 ? .66 : .82); if (this.echelle < .6 || lents > 2) f.qualite = 0; moy = 1 / 50; redim(); } }
      if (f.finie) this.fermer(true);
    };
    requestAnimationFrame(image); void d;
  },

  /** Fin d'une projection. `fini` : elle est allée au bout, sinon on l'a passée. `rate` : elle n'a pas pu se jouer. */
  fermer(fini = false, rate = false) {
    if (!this.ouvert) return; const f = this.film || this.enCours, i = this.i, d = this.boite, m = jeu.e.marques, cle = 'scene' + (i + 1), neuve = !this.revoir && !rate;
    this.jeton = null; this.film = this.enCours = this._appui = null; clearTimeout(this._auto); removeEventListener('resize', this._redim); this._redim = null; $('canvas', d).replaceWith(document.createElement('canvas')); if (this.arret) { this.arret = false; f?.mix?.pause(false); } try { f?.fermer(); } catch (e) { /* déjà fermé */ }
    let gain = null, texte = ''; if (!rate) { if (fini) m[cle] = 1; else m[cle] ||= 2; }
    if (fini && f.gestesN) { const j = f.justes || 0, k = 'justes' + (i + 1); if (j > (m[k] || 0)) { gain = jeu.base.fois(120 * (j - (m[k] || 0))).ou(25); m[k] = j; jeu.gagner(gain); } }
    if (neuve && i >= 0) { this.vues++; const h = new Date().getHours(); if (h >= 22 || h < 4) m.lectureTard = 1; if (this.vues >= 10) m.lectureLongue = 1; if (jeu.lire(i)) texte = `Production +5${NBSP}%, pour toujours.`; }
    if (gain) texte = (texte ? texte + ' ' : '') + `Et ${rs(gain)} pour ${pluriel(f.justes, 'geste juste', 'gestes justes')}.`; if (texte) annoncer({ ic: '🎞', teinte: 4, rarete: 3, titre: this.titre(i), texte, temps: 7000 });
    sauvegarder(); const suite = neuve && !this.plusTard ? this.prochaine : -1; if (suite >= 0) this.entracte(suite); else this.rideau();
  },
  /** Deux scènes d'affilée : l'écran reste noir, on propose la suivante, et elle part toute seule. */
  entracte(i) {
    const d = this.boite; this.i = i; this.ihm(d).texte(null); ecrire($('.num', d), 'Scène ' + romain(i + 1)); ecrire($('h2', d), this.titre(i)); ecrire($('.ou', d), typo(SOIREES[i].lieu + '. ' + SOIREES[i].date + '.')); d.className = 'entracte'; $('.suite', d).focus({ focusVisible: false });
    const partir = () => { if (!this.ouvert || this.jeton) return; if (document.hidden) this._auto = setTimeout(partir, 1000); else this.projeter(i, false); }; clearTimeout(this._auto); this._auto = setTimeout(partir, 9000);
  },
  /** L'écran se referme, le jeu revient. */
  rideau() {
    if (!this.ouvert) return; clearTimeout(this._auto); this.ouvert = false; this.jeton = null; this.boite.className = ''; $('.ecran', this.boite).style.background = ''; this.boite.close(); Son.couper(false); dernierGeste = performance.now();
    clearTimeout(this._menage); if (this.pret) this._menage = setTimeout(() => { if (!this.ouvert) { Mix.ranger(); Cine.oublier(); } }, 40000);
    if (this.cerf !== undefined) { const t = this.cerf; this.cerf = undefined; setTimeout(() => lancerCerf(t), 1500); }
    const L = this._libres || []; this._libres = null; this.rendre?.(true); this.rendre = null; for (const l of L) l();
  }
};
/** La fenêtre est réduite ou l'onglet caché (oui), ou revient (non). Le programme Windows l'appelle aussi. */
const ranger = oui => { Son.cache = oui; Musique.veiller(); Cinema.pause(oui); };
document.addEventListener('visibilitychange', () => ranger(document.hidden));
const o_vibre = () => jeu.e.options.effets;
const romain = n => { let s = ''; for (const [v, c] of [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]) while (n >= v) { s += c; n -= v; } return s; };
