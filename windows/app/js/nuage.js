'use strict';
/* Sur claude.ai seulement : une copie de la partie sur le compte de la personne qui joue, pour la retrouver
   si le navigateur vide sa mémoire, ou depuis un autre appareil. Ailleurs (le programme Windows, un fichier
   ouvert à la main), window.claude n'existe pas et rien de ceci ne tourne. */

const Nuage = {
  etat: window.claude?.use ? 'attente' : 'absent',      // attente → ouvert ou absent
  doc: null, occupe: false, encore: false, dernierEnvoi: 0, dernierGeste: 0,

  /** @param {boolean} neuve la partie en cours vient d'être créée, cet appareil n'en gardait aucune */
  async ouvrir(neuve) {
    if (this.etat !== 'attente') return;
    try {
      const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
      const id = db && await user?.id();
      if (!id) throw new Error('pas de compte');
      const doc = db.doc(`data/users/${id}/partie`);
      const s = await this.premiere(doc), garde = s.exists ? deserialiser(s.data().partie) : null;   // illisible : on n'y touche pas
      const accepter = () => { this.doc = doc; this.etat = 'ouvert'; direOuGarde(); };
      if (!garde) { accepter(); return; }
      const ici = jeu.e, meme = garde.debut === ici.debut;
      if (meme && garde.temps <= ici.temps + 30) { accepter(); return; }
      const reprend = meme || (neuve && ici.temps < 180); if (reprend && garde.marques.scene0) Cinema.renoncer();
      await Cinema.libre();                                     // rien ne part vers le compte tant que l'ouverture se joue
      if (reprend) { accepter(); this.reprendre(garde); return; }
      this.choisir(garde, accepter);
    } catch (e) { this.etat = 'absent'; avertirStockage(); }
  },
  /** Le premier état confirmé par le serveur : une copie locale peut être vieille, ou vide à tort. */
  premiere: doc => new Promise((oui, non) => {
    const fin = doc.onSnapshot(s => { if (!s.metadata.fromCache) { setTimeout(() => fin()); oui(s); } }, non);
  }),

  reprendre(garde) {
    const vu = garde.vu;
    remplacerPartie(garde);
    const [s, gain] = rattraper(vu);
    aller('watan');
    raconterAbsence(s, gain, true);
  },
  choisir(garde, accepter) {
    const bilan = e => `${pluriel(e.objets.reduce((a, b) => a + b, 0), 'objet')}, ${pluriel(e.etoiles, 'étoile')}, ${duree(e.temps)} de jeu`;
    ouvrirFiche(`<div class="affiche">${scene('retour')}</div><div class="corps"><h3>Deux parties pour un drapeau</h3><p>Sur cet appareil : ${bilan(jeu.e)}.</p><p>Sur votre compte : ${bilan(garde)}.</p><p>Celle que vous ne gardez pas sera perdue.</p><button class="bouton" id="compte">Reprendre celle du compte</button><button class="bouton creux" id="ici">Garder celle de l’appareil</button></div>`, f => {
      $('#compte', f).onclick = () => { fermerFiche(); accepter(); this.reprendre(garde); };
      $('#ici', f).onclick = () => { fermerFiche(); accepter(); this.envoyer(); };
    });
  },

  /** À chaque enregistrement local. On n'écrit que si quelqu'un a joué depuis le dernier envoi, une fois par minute au plus. */
  suivre(tout) {
    if (!this.doc || dernierGeste <= this.dernierGeste) return;
    if (tout || Date.now() - this.dernierEnvoi > 60000) this.envoyer();
  },
  async envoyer() {
    if (!this.doc) return;
    if (this.occupe) { this.encore = true; return; }
    this.occupe = true; this.encore = false;
    this.dernierEnvoi = Date.now(); this.dernierGeste = dernierGeste;
    try { await this.doc.set({ partie: serialiser(jeu.e) }); }
    catch (e) { if (e?.code === 'unavailable' || e?.code === 'resource_exhausted') this.dernierGeste = -1; else { this.doc = null; this.etat = 'absent'; avertirStockage(); } }
    this.occupe = false;
    if (this.encore) this.envoyer();
  }
};
