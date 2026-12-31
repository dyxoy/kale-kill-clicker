'use strict';
/* Charge les scripts du jeu (sans l'interface) dans un contexte Node, dans l'ordre d'index.html. */
const fs = require('fs'), path = require('path'), vm = require('vm');

const APP = path.join(__dirname, '..', 'app');
const SCRIPTS = [
  'js/nombres.js',
  'donnees/bazar-1.js', 'donnees/bazar-2.js', 'donnees/bazar-3.js', 'donnees/bazar-4.js',
  'donnees/bazar-5.js', 'donnees/bazar-6.js', 'donnees/bazar-7.js', 'donnees/ameliorations.js',
  'donnees/chronique.js', 'donnees/heritage.js', 'donnees/equilibrage.js', 'donnees/succes-mots.js',
  'js/catalogue.js', 'js/moteur.js', 'js/succes.js', 'js/sauvegarde.js'
];

module.exports = function charger(ajouts = {}) {
  const contexte = vm.createContext({ console, Math, Date, btoa, atob, ...ajouts });
  for (const f of SCRIPTS) {
    const chemin = path.join(APP, f);
    if (fs.existsSync(chemin)) vm.runInContext(fs.readFileSync(chemin, 'utf8'), contexte, { filename: f });
  }
  return code => vm.runInContext(code, contexte);
};
module.exports.SCRIPTS = SCRIPTS;
module.exports.APP = APP;
