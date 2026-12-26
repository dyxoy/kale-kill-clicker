'use strict';
/* Le jeu sans son interface, avec un joueur simulé, un hasard répétable et un contrôle : un calcul fait avec un Grand
   comme avec un nombre ordinaire (a.r < prix, a.r * 2…) casserait au-delà de 10^308. Ici il lève tout de suite une erreur. */
const fs = require('fs'), path = require('path');
const charger = require('../outils/charger');

module.exports = function nouveauJeu(graine = 1947) {
  const M = Object.create(Math, {
    random: { value: () => { graine = (Math.imul(graine, 1103515245) + 12345) & 0x7fffffff; return graine / 0x7fffffff; } }
  });
  const run = charger({ Math: M });
  run(fs.readFileSync(path.join(__dirname, '../outils/joueur.js'), 'utf8') + ';globalThis.Joueur = Joueur;');
  run(`Object.defineProperty(Grand.prototype, Symbol.toPrimitive, { value(type) { if (type === 'string') return fmt(this); throw new Error('calcul ordinaire sur un Grand'); } });`);
  return run;
};
