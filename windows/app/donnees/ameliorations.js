'use strict';
/* Les améliorations : quatorze chantiers par atelier, vingt-cinq niveaux chacun, soit 10 500 niveaux.
   Tous les cinq niveaux, le chantier change d'allure et son effet est bien plus fort.
   effet : 0 l'atelier, 1 tout le pays, 2 la main qui lève. */
const CHANTIERS = [
  { id: 'enseigne', ic: '🎨', effet: 0, nom: "L'enseigne", court: 'Enseigne', stades: ['à la craie', 'peinte à la main', 'en émail', 'au néon', 'visible de la lune'] },
  { id: 'outils', ic: '🔧', effet: 0, nom: 'Les outils', court: 'Outils', stades: ["d'occasion", 'bien affûtés', 'forgés à Wazirabad', 'gravés au nom de la maison', 'que les musées réclament'] },
  { id: 'apprenti', ic: '🧒', effet: 0, nom: "L'apprenti", court: 'Apprenti', stades: ['qui regarde', 'qui essaie', 'qui réussit', 'qui enseigne', 'qui dépasse le maître'] },
  { id: 'comptes', ic: '📒', effet: 0, nom: 'Le livre de comptes', court: 'Comptes', stades: ['au crayon', "à l'encre", 'sans une rature', 'relié de cuir', 'que les banques envient'] },
  { id: 'fournisseur', ic: '📦', effet: 0, nom: 'Le fournisseur', court: 'Fournisseur', stades: ['du coin de la rue', 'du marché de gros', 'de confiance', 'de père en fils', 'qui livre avant la commande'] },
  { id: 'eclairage', ic: '💡', effet: 0, nom: "L'éclairage", court: 'Éclairage', stades: ['à la bougie', 'à la lampe à pétrole', 'au tube fluorescent', 'aux guirlandes de mariage', 'comme en plein midi'] },
  { id: 'courant', ic: '🔋', effet: 0, nom: 'Le courant de secours', court: 'Courant', stades: ['à la prière', 'sur batterie de camion', 'au générateur', 'aux panneaux solaires', 'qui éclaire tout le quartier'] },
  { id: 'accueil', ic: '🫖', effet: 0, nom: "L'accueil", court: 'Accueil', stades: ['un tabouret', "un verre d'eau", 'un thé offert', 'un repas complet', 'une deuxième famille'] },
  { id: 'livraison', ic: '🛵', effet: 0, nom: 'La livraison', court: 'Livraison', stades: ['à pied', 'à vélo Sohrab', 'à moto', 'en camion peint', 'par train entier'] },
  { id: 'murs', ic: '🧱', effet: 0, nom: 'Les murs', court: 'Murs', stades: ['en toile', 'en brique crue', 'en brique cuite', 'en marbre de Ziarat', 'classés monument national'] },
  { id: 'reputation', ic: '📣', effet: 1, nom: 'La réputation', court: 'Réputation', stades: ['dans la ruelle', 'dans la ville', 'dans la province', 'dans tout le pays', 'chez les cousins de Londres'] },
  { id: 'associes', ic: '🤝', effet: 1, nom: 'Les associés', court: 'Associés', stades: ['sur parole', 'autour du thé', 'devant témoins', 'pour la vie', 'comme des frères'] },
  { id: 'corde', ic: '🪢', effet: 2, nom: 'La corde du drapeau', court: 'Corde', stades: ['en jute', 'en coton de Multan', 'tressée à trois', 'cirée chaque matin', 'qui monte toute seule'] },
  { id: 'poigne', ic: '✊', effet: 2, nom: 'Le tour de main', court: 'Tour de main', stades: ['de débutant', "d'habitué", 'de maître', 'de champion', "que montrait Arham"] }
];
