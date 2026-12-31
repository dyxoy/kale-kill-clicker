'use strict';
/* Un joueur simulé : clique un peu, attrape un cerf-volant sur deux, achète le moins cher d'abord.
   Sert à régler les prix (calibrer.js) et à vérifier le rythme (tests). Tourne dans le contexte du jeu. */

function hasard(graine) { let n = graine; return () => bruit(n++); }

class Joueur {
  constructor(partie, { clics = 1.2, debutant = 4, attrape = 0.5, elans = 0.5, graine = 1, avantPas } = {}) {
    Object.assign(this, { p: partie, clics, debutant, attrape, elans, avantPas });
    this.h = hasard(graine * 1e6);
    this.t = 0; this.jalons = {}; this.releves = [];
    this.dernierSucces = 0; this.combienObjets = 0;
    partie.sur('cerf', ({ type }) => { if (this.h() < this.attrape) partie.attraper(type); else partie.manquer(); });
  }

  pas() {
    const { p, t } = this, e = p.e;
    const dt = t < 300 ? 1 : t < 1800 ? 2 : t < 10800 ? 5 : t < 72000 ? 10 : 15;
    if (this.avantPas) this.avantPas(this);
    const parSeconde = t < 900 ? this.debutant : this.clics;
    const n = parSeconde * dt;
    p.combo = 25; p.comboT = p.t;
    p.gagnerMain(p.parClic.fois(n)); e.clics += n;
    e.meilleurClic = e.meilleurClic.ou(p.parClic);
    p.avancer(dt);
    this.t += dt;
    for (let i = 0; i < ELANS.length; i++) {
      if (p.attenteElan(i, this.t * 1000) === 0 && this.h() < this.elans * dt / 300) p.elancer(i, this.t * 1000);
    }
    p.toutAcheter(); p.toutAmeliorer();
    this.ateliers(0.5);
    if (this.t - this.dernierSucces >= (this.t < 3600 ? 5 : 60)) {
      this.dernierSucces = this.t;
      p.verifierSucces();
      for (let i = 0; i < SOIREES.length; i++) if (!e.lus[i] && p.soireeOuverte(i)) p.lire(i);
      for (let k = 0; k < 6; k++) for (let i = k; i < NOEUDS.length; i += 6) p.acheterNoeud(i);
      if (p.etoilesEnAttente >= Math.max(4, 0.4 * e.etoiles)) {
        this.releves.push([this.t, p.etoilesEnAttente, e.etoiles]);
        p.relever();
        p.acheterAtelier(0, 1);
      }
    }
  }

  /** Achète les ateliers les plus vite rentabilisés avec une part de la bourse. */
  ateliers(part) {
    const { p } = this, e = p.e;
    let budget = e.r.fois(part);
    for (let garde = 0; garde < 200; garde++) {
      let choix = -1, mieux = 0;
      for (let i = 0; i < NB_ATELIERS; i++) {
        if (!p.ouvert(i)) break;
        const prix = p.prixAtelier(i, 1);
        if (prix.depasse(budget)) continue;
        /* valeur moyenne d'une unité d'ici au prochain palier */
        const n = e.nb[i], but = prochainPalier(n);
        const gain = Grand.puissance(2, doublements(n)).fois(RENDEMENT_ATELIERS[i] * p.multAtelier[i] * (but * 2 - n) / (but - n)).rapport(prix) * 1e60;
        if (gain > mieux) { mieux = gain; choix = i; }
      }
      if (choix < 0) return;
      budget = budget.moins(p.prixAtelier(choix, 1));
      p.acheterAtelier(choix, 1);
    }
  }

  jusqua(fin, maxHeures = 1000) {
    while (!fin(this) && this.t < maxHeures * 3600) this.pas();
    return this;
  }
}
