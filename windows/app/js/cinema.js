'use strict';
/* Le cinéma : un bouton dans le Récit, un écran noir, et le chapitre se joue en trois dimensions.
   Rien n'est chargé avant la première projection : ni la 3D, ni les modèles, ni les sons. */

const FILMS = { 1: 41, 2: 42, 3: 46, 4: 51, 5: 54, 6: 47, 7: 57, 8: 55, 9: 47, 10: 46, 11: 47, 12: 54, 13: 84, 14: 57, 15: 63, 16: 64, 17: 65, 18: 109, 19: 108, 20: 53, 21: 111, 22: 59, 23: 98, 24: 64, 25: 60, 26: 90, 27: 113, 28: 134, 29: 76, 30: 134 };                                        // numéro du chapitre : durée en secondes
const NB_FILMS = Object.keys(FILMS).length;

const Cinema = {
  ouvert: false, film: null, boite: null,
  PIECES: ['noyau', 'mix', 'three', 'textures', 'matieres', 'acteurs', 'effets', 'decors', 'pantin', 'escrime', 'film', 'mise', 'lieux', 'monde', 'papiers', 'rixe', 'engins', 'convois', 'dialogues', 'kale'],

  /** L'appareil sait-il projeter ? */
  get peut() {
    if (this._peut === undefined) try { const c = document.createElement('canvas').getContext('webgl2'); this._peut = !!c && typeof DecompressionStream === 'function'; c?.getExtension('WEBGL_lose_context')?.loseContext(); } catch (e) { this._peut = false; }
    return this._peut;
  },
  a(i) { return !!FILMS[i + 1] && this.peut; },
  vu: i => !!jeu.e.marques['film' + (i + 1)],
  duree(i) { const s = FILMS[i + 1]; return s < 60 ? s + NBSP + 's' : Math.floor(s / 60) + NBSP + 'min' + (s % 60 ? NBSP + String(s % 60).padStart(2, '0') : ''); },
  affiche: i => `cine/affiches/${String(i + 1).padStart(2, '0')}.jpg`,

  batir() {
    const d = document.createElement('dialog'); d.id = 'cinema'; d.setAttribute('aria-label', 'Cinématique');
    d.innerHTML = `<div class="ecran"><canvas></canvas></div><div class="plaque" aria-hidden="true"><b></b><i></i><span></span></div><p class="sous-titre" aria-live="polite"></p>
      <button class="frapper" hidden><i></i><b></b></button><p class="juste" aria-hidden="true"></p>
      <div class="carton"><p class="num"></p><h2></h2><p class="ou"></p><div class="fil"><i></i></div><p class="aide"></p></div>
      <button class="passer">Passer</button>`;
    d.addEventListener('cancel', e => { e.preventDefault(); this.fermer(); });
    const geste = () => { if (!this.toucher() && this.film) { d.classList.add('voir'); clearTimeout(this._voir); this._voir = setTimeout(() => d.classList.remove('voir'), 2600); } };
    d.addEventListener('pointerdown', e => { if (!e.target.closest('.passer')) geste(); });
    d.addEventListener('keydown', e => { if (e.key !== ' ' && e.key !== 'Enter') return; if (e.target.closest('.passer') && !this.film?.attente) return; e.preventDefault(); if (!e.repeat) geste(); });   // un geste demandé passe toujours avant « Passer »
    $('.passer', d).onclick = () => this.fermer();
    document.body.append(d); return d;
  },

  toucher() { return this.film ? this.film.toucher() : 0; },

  /** Téléphone rangé, onglet caché, fenêtre réduite : l'image et le son s'arrêtent ensemble, et reprennent au même endroit. */
  pause(oui) { if (!this.ouvert) return; this.arret = oui; (this.film || this.enCours)?.mix?.pause(oui); },

  /** Charge ce qu'il faut, projette le chapitre `i`, puis appelle `apres(gain)`. */
  async jouer(i, apres) {
    if (this.ouvert || !this.a(i)) return;
    const n = i + 1, c = SOIREES[i], d = this.boite ||= this.batir(), jeton = this.jeton = {}, vif = () => this.jeton === jeton, o = jeu.e.options;
    this.ouvert = true; this.arret = document.hidden; this.i = i; this.apres = apres; d.className = 'attend'; this.echelle = 1; d.showModal(); d.tabIndex = -1; d.focus({ focusVisible: false }); Son.coupe = true;
    ecrire($('.num', d), 'Chapitre ' + romain(n)); ecrire($('h2', d), typo(c.titre)); ecrire($('.ou', d), typo(c.lieu + '. ' + c.date + '.')); ecrire($('.sous-titre', d), ''); $('.frapper', d).hidden = true;
    ecrire($('.aide', d), matchMedia('(pointer: coarse)').matches ? (innerHeight > innerWidth ? 'Couchez le téléphone pour le grand écran. Quand le temps s’arrête, touchez.' : 'Quand le temps s’arrête, touchez.') : 'Quand le temps s’arrête, cliquez, ou appuyez sur Espace.');
    const fil = p => $('.fil', d).style.setProperty('--part', Math.max(this._fil = Math.max(p, this._fil || 0), 0).toFixed(3)); this._fil = 0; fil(.02);
    let son = null; if (o.son) { Son.ouvrir(); son = Son.ctx; }
    try {
      let k = 0; const total = this.PIECES.length + 3, pas = () => fil(.75 * ++k / total);
      if (!this.pret) { await this._script('cine/noyau.js'); pas(); Cine.dossier = 'cine/'; await Promise.all(this.PIECES.slice(1).map(p => Cine.script(p + '.js').then(pas))); this.pret = true; }
      await Cine.script(`recits/${String(n).padStart(2, '0')}.js`); if (!vif()) return; pas();
      const S = Cine.scenes[n], mix = son ? new Mix(son, null, { volume: o.volume * 1.15 }).retenir() : null, calme = reduit.matches || !o.effets, vieux = $('canvas', d), toile = document.createElement('canvas'); vieux.replaceWith(toile);   // un canevas par film : un contexte perdu ne se rouvre pas
      const { l, h, ratio } = this.cadrer(), f = new Film(toile, l, h, { ratio, qualite: Math.min(innerWidth, innerHeight) < 600 ? .5 : 1, calme, mix, ihm: this.ihm(d) });
      toile.addEventListener('webglcontextlost', e => { e.preventDefault(); if (vif() && this.ouvert) { this.fermer(); annoncer({ ic: '🎞', teinte: 0, titre: 'La projection s’est arrêtée', texte: 'La carte graphique a repris sa mémoire. Réessayez dans un instant.' }); } });
      this.enCours = f; await Promise.all([mix?.charger(S.sons, S.disques, n).then(pas), S.monter(f).then(pas)]); if (!vif()) return f.fermer(); await Textures.preparer(f, vif); if (!vif()) return f.fermer();
      f.duree = S.duree; fil(.86); await new Promise(r => setTimeout(r, 30)); await f.rendu.compileAsync?.(f.scene, f.camera); if (!vif()) return f.fermer(); fil(.95); await new Promise(r => setTimeout(r, 30)); f.amorcer(); fil(1);
      await new Promise(r => setTimeout(r, 420)); if (!vif()) return f.fermer();
      if (this.jeton === jeton) { this.film = f; d.classList.replace('attend', 'joue'); mix?.partir(); this.tourner(f, jeton); }
    } catch (e) {
      console.warn('Projection impossible :', e); if (!vif()) return; this.fermer(); annoncer({ ic: '🎞', teinte: 0, titre: 'La scène ne s’ouvre pas', texte: 'Il manque un morceau de la bobine. Le texte, lui, est complet.' });
    }
  },
  _script: src => new Promise((oui, non) => { const s = document.createElement('script'); s.src = src; s.onload = oui; s.onerror = () => { s.remove(); non(new Error('fichier absent : ' + src)); }; document.head.append(s); }),

  /** Debout, l'image prend le haut de l'écran en 4:5 ; couché, elle remplit tout. */
  cadrer() {
    const e = $('.ecran', this.boite), L = innerWidth, H = innerHeight, a = Math.max(.86, Math.min(2.4, L / H)); let l = L, h = Math.round(L / a); if (h > H) { h = H; l = Math.round(H * a); }
    e.style.cssText = `width:${l}px;height:${h}px`; this.boite.style.setProperty('--bord', Math.max(0, (H - h) / 2) + 'px'); this.boite.style.setProperty('--sous', H * .43 + h / 2 + 18 + 'px'); this.boite.classList.toggle('debout', H - h > 150);
    const max = matchMedia('(pointer: coarse)').matches ? 8.5e5 : 2.1e6; return { l, h, ratio: Math.min(devicePixelRatio || 1, Math.sqrt(max / (l * h))) * (this.echelle || 1) };
  },
  ihm(d) {
    const s = $('.sous-titre', d), b = $('.frapper', d), j = $('.juste', d), c = $('.plaque', d); let fin = 0;
    return {
      /* les paroles s'entendent ; elles ne s'écrivent que si l'on veut des sous-titres, ou si le son est coupé */
      texte: q => { const voir = !!q && (jeu.e.options.sousTitres || !jeu.e.options.son || q.muet); s.classList.toggle('vif', voir); if (voir) { s.dataset.qui = q.qui || ''; ecrire(s, typo(q.texte)); } },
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

  fermer(jusquAuBout = false) {
    if (!this.ouvert) return; const f = this.film || this.enCours, i = this.i; this.jeton = null; this.ouvert = false; this.film = this.enCours = null; removeEventListener('resize', this._redim); this._redim = null; $('canvas', this.boite).replaceWith(document.createElement('canvas')); if (this.arret) { this.arret = false; f?.mix?.pause(false); } this.boite.className = ''; this.boite.close(); Son.coupe = false; try { f?.fermer(); } catch (e) { /* déjà fermé */ }
    clearTimeout(this._menage); if (this.pret) this._menage = setTimeout(() => { if (!this.ouvert) Mix.ranger(); }, 40000);
    let gain = null; if (jusquAuBout && !this.vu(i)) { jeu.e.marques['film' + (i + 1)] = 1; jeu.e.marques.films = (jeu.e.marques.films || 0) + 1; }
    if (jusquAuBout && f.gestesN) { const j = f.justes || 0, k = 'justes' + (i + 1); if (j > (jeu.e.marques[k] || 0)) { gain = jeu.base.fois(120 * (j - (jeu.e.marques[k] || 0))).ou(25); jeu.e.marques[k] = j; jeu.gagner(gain); } }
    if (this.cerf !== undefined) { const t = this.cerf; this.cerf = undefined; setTimeout(() => lancerCerf(t), 1500); }
    this.apres?.(jusquAuBout, gain, f);
  }
};
document.addEventListener('visibilitychange', () => Cinema.pause(document.hidden));
const o_vibre = () => jeu.e.options.effets;
const romain = n => { let s = ''; for (const [v, c] of [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]) while (n >= v) { s += c; n -= v; } return s; };
