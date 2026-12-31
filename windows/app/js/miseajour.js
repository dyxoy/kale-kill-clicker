'use strict';
/* La mise à jour vue depuis le jeu. Seul le programme Windows fournit `programme` ; ailleurs, la page est toujours la dernière et rien de ceci ne s'affiche. */
const MiseAJour = {
  la: !!window.programme, etat: { phase: 'absente' }, dite: 0,

  async ouvrir() {
    if (!this.la) return;
    window.programme.suivre(e => this.recevoir(e));
    const e = await window.programme.maj(); this.programme = e.programme; this.recevoir(e);
    try {
      const avant = localStorage.getItem('arham-version'); localStorage.setItem('arham-version', e.programme);
      if (avant && avant !== e.programme) { await Cinema.libre(); annoncer({ ic: '🎁', teinte: 2, rarete: 3, titre: 'Le jeu est à jour', texte: `Version ${this.nom(e.numero)} installée. Votre partie n’a pas bougé.`, temps: 8000 }); }
    } catch (x) { /* rien à retenir ici */ }
    this.guetter(); setInterval(() => this.guetter(), 6 * 3600 * 1000);
  },
  guetter() { if (jeu.e.options.majAuto && this.etat.phase !== 'absente') window.programme.verifier(); },
  nom: n => '3.' + n,

  recevoir(e) {
    this.etat = e; this.vif();
    pastille('plus', e.phase === 'prete' || e.phase === 'manuelle' ? '' : null);
    if (!['prete', 'manuelle'].includes(e.phase) || this.dite === e.version) return;
    this.dite = e.version;
    Cinema.libre().then(() => annoncer(e.phase === 'prete'
      ? { ic: '🎁', teinte: 1, rarete: 4, titre: `La version ${this.nom(e.version)} est prête`, texte: 'Touchez ici pour relancer le jeu, ou elle s’installera quand vous le fermerez.', temps: 14000, action: () => this.relancer() }
      : { ic: '🎁', teinte: 1, rarete: 4, titre: `La version ${this.nom(e.version)} est sortie`, texte: 'Touchez ici pour aller la chercher.', temps: 14000, action: () => window.programme.page() }));
  },
  relancer() { sauvegarder(true); window.programme.relancer(); },

  /* ── le bloc de l'onglet Plus ── */
  bloc(bascule) {
    return this.la ? `<section class="bloc"><h3>Mise à jour</h3><p id="maj-dit"></p><div class="jauge-maj" id="maj-part" hidden><i></i></div>${bascule('majAuto', 'Mises à jour automatiques', 'La nouvelle version s’installe quand vous fermez le jeu')}<div class="ligne"><button class="bouton" id="maj-faire"></button></div></section>` : '';
  },
  brancher() { const b = $('#maj-faire'); if (b) { b.onclick = () => (this.etat.phase === 'prete' ? this.relancer() : this.etat.phase === 'manuelle' ? window.programme.page() : window.programme.verifier()); this.vif(); } },
  vif() {
    const p = $('#maj-dit'), b = $('#maj-faire'), j = $('#maj-part'); if (!p) return;
    const e = this.etat, v = this.nom(e.version), ici = e.numero ? `Vous avez la version ${this.nom(e.numero)}. ` : '';
    ecrire(p, { absente: 'Cette copie du jeu ne se met pas à jour toute seule.', repos: ici, cherche: ici + 'On regarde s’il y en a une plus récente…', ajour: ici + 'C’est la dernière.',
      telecharge: `La version ${v} se télécharge : ${Math.floor(e.part * 100)}${NBSP}%${e.taille ? ` de ${entier(Math.round(e.taille / 1e6))}${NBSP}Mo` : ''}. Vous pouvez jouer.`, prete: `La version ${v} est prête. Elle s’installera quand vous fermerez le jeu.`,
      manuelle: `La version ${v} est sortie, mais Windows ne laisse pas le jeu écrire dans son dossier. Téléchargez-la, ou déplacez le jeu sur le Bureau.`, echec: ici + 'La recherche n’a pas abouti. Vérifiez la connexion : le jeu réessaiera plus tard.' }[e.phase]);
    j.hidden = e.phase !== 'telecharge'; j.firstElementChild.style.width = (e.part || 0) * 100 + '%';
    b.hidden = e.phase === 'absente'; b.disabled = e.phase === 'cherche' || e.phase === 'telecharge';
    ecrire(b, { prete: 'Relancer maintenant', manuelle: 'Voir la nouvelle version', telecharge: 'Téléchargement…', cherche: 'Recherche…' }[e.phase] || 'Vérifier maintenant');
  }
};
