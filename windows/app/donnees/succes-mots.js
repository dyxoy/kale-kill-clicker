'use strict';
/* Les mots des succès. Chaque liste est rangée du plus facile au plus difficile. */

/* Nom court et complément de chaque atelier, dans l'ordre du bazar. */
const MOTS_ATELIERS = [
  ['Dhaba', 'du dhaba'], ['Tandoor', 'du tandoor'], ['Rickshaws', 'des rickshaws'], ['Gawalmandi', 'de Gawalmandi'],
  ['Burns Road', 'de Burns Road'], ['Vergers', 'des vergers'], ['Confiserie', 'de la confiserie'], ['Truck art', 'du truck art'],
  ['Filature', 'de la filature'], ['Tailleur', 'du tailleur'], ['Bijoutiers', 'des bijoutiers'], ['Poterie', 'de la poterie'],
  ['Cricket', 'du cricket'], ['Sialkot', 'de Sialkot'], ['Qawwali', 'du qawwali'], ['Gare', 'de la gare'],
  ['Mine de sel', 'de la mine de sel'], ['Poètes', 'des poètes'], ['Lollywood', 'de Lollywood'], ['Cholistan', 'du Cholistan'],
  ['Shalimar', 'de Shalimar'], ['Fort', 'du fort'], ['Mohenjo-daro', 'de Mohenjo-daro'], ['Port', 'du port'],
  ['K2', 'du K2'], ['Qissa Khwani', 'de Qissa Khwani'], ['Basant', 'de Basant'], ['Université', "de l'université"],
  ['Wagah', 'de Wagah'], ['Mémorial', 'du Mémorial']
];

/* Nombre d'ateliers du même type : « Le shagird du dhaba ». */
const MOTS_GRADES = [
  [1, 'La première clé'], [5, 'Le chotu'], [10, 'Le tablier neuf'], [15, 'Le shagird'], [20, 'Le carnet de commandes'],
  [25, 'Le karigar'], [30, "L'enseigne peinte"], [40, 'Le mistri'], [50, 'La clientèle fidèle'], [60, 'Le munshi'],
  [70, "La file d'attente"], [80, "L'ustad"], [90, 'Le secret de famille'], [100, 'Le thekedar'], [120, 'La succursale'],
  [140, 'Le seth'], [160, 'La réputation'], [180, 'Le chaudhry'], [200, 'Le grand livre'], [225, 'Le malik'],
  [250, 'La rue entière'], [275, 'Le khan sahib'], [300, "L'horloge"], [325, 'Le zamindar'], [350, 'Le grand portail'],
  [375, 'Le rais'], [400, 'La cour pavée'], [425, 'Le mian sahib'], [450, 'La coupole'], [475, 'Le sardar'],
  [500, 'Le quartier'], [525, 'Le khalifa'], [550, 'La procession'], [575, 'Le nawabzada'], [600, 'La route royale'],
  [625, 'Le nawab'], [650, 'La dynastie'], [675, 'Le diwan'], [700, 'Le timbre-poste'], [725, 'Le wazir'],
  [750, 'La chanson populaire'], [775, 'Le mir'], [800, 'Le festival'], [825, "L'amir"], [850, 'Le palais'],
  [875, 'Le sipahsalar'], [900, 'La citadelle'], [925, 'Le shahzada'], [950, 'Le patrimoine'], [975, 'Le sultan'],
  [1000, 'La légende'], [1025, 'Le padishah'], [1050, 'La constellation'], [1075, 'Le gardien du feu'], [1100, 'Le pilier']
];

/* Roupies produites par un atelier depuis toujours : « Une théière de pièces du dhaba ». */
const MOTS_TRESORS = [
  'Une poignée de roupies', 'Un mouchoir noué', 'Un gullak plein', 'Une boîte à biscuits', 'Un tiroir-caisse',
  'Une théière de pièces', 'Un matelas rembourré', 'Une malle cadenassée', 'Un coffre de mariage', 'Un registre rouge',
  'Un sac de jute', 'Une brouette', 'Une charrette à bras', 'Un side-car plein', 'Un tonga chargé',
  'Une remorque pleine', 'Un puits de pièces', 'Un entrepôt', 'Un wagon', 'Un train entier',
  'Une barge', 'Un cargo', 'Une banque de quartier', 'Une chambre forte', "Un caravansérail d'or",
  'Une mosaïque de pièces', 'Une fontaine de roupies', 'Un canal', 'Une rivière', 'Un barrage',
  'Une crue', 'Un lac', 'Un delta', 'Une colline', 'Une crête',
  'Un col', "Un glacier d'argent", 'Un sommet', 'Une chaîne de montagnes', 'Un nuage de billets',
  'Une mousson de billets', "Une nuit d'or", "Une lune d'argent", 'Une étoile', "Une poignée d'étoiles",
  'Une voie lactée', 'Un ciel entier', 'Un conte sans fin', "Un trésor d'empereur", 'Un trésor de mère'
];

/* Deux ateliers qui grandissent ensemble : « Dhaba et Tandoor, bons voisins ». */
const MOTS_ALLIANCES = [
  [5, 'premier thé partagé'], [10, 'bons voisins'], [25, 'associés'], [50, 'cousins'],
  [100, 'belle-famille'], [200, 'une seule caisse'], [350, 'une seule maison'], [500, 'inséparables']
];

/* Les 14 provenances d'un même objet. */
const MOTS_SERIES = [
  [1, 'première trouvaille'], [2, 'la paire'], [3, 'le trio'], [5, 'la petite série'], [7, "l'étagère"],
  [9, 'la vitrine'], [11, 'la belle vitrine'], [13, 'il en manque une'], [14, 'série complète']
];

/* Les 25 objets d'une même provenance : « Une étagère du dhaba de la GT Road ». */
const MOTS_PROVENANCES = [
  [1, 'Un souvenir'], [5, 'Une poignée de souvenirs'], [10, 'Une étagère'], [15, 'Un placard'], [20, 'Une remorque'], [25, 'Tout le trésor']
];

/* Objets d'un même rayon, de dix en dix. */
const MOTS_RAYONS = [
  'une étagère', 'une vitrine', 'un comptoir', 'une arrière-boutique', 'une échoppe',
  'deux échoppes', 'une ruelle', 'un entrepôt', 'une cour', 'un étage',
  'une haveli', 'un caravansérail', 'une halle', 'un bazar', 'un grand bazar',
  'un cabinet de curiosités', 'une salle de musée', 'deux salles', 'une galerie', 'la grande galerie',
  'une aile de musée', 'un musée de quartier', 'un musée de ville', 'un musée de province', 'un musée national',
  'les réserves du musée', 'une exposition itinérante', 'une exposition mondiale', 'une encyclopédie', "l'œuvre d'une vie",
  'un trésor national', "le testament d'un collectionneur", 'plus que vingt', 'plus que dix', 'rayon complet'
];

/* Deux rayons qui se répondent. */
const MOTS_VOISINAGES = [[10, 'même étagère'], [50, 'même vitrine'], [120, 'même salle'], [220, 'même musée'], [350, 'même légende']];

/* Les provinces, par vingt-cinquièmes. */
const MOTS_PROVINCES = [
  'Un ticket de bus', 'Une carte postale', 'Un caillou', 'Un accent', 'Une recette',
  'Un cousin', 'Un itinéraire', 'Un carnet de route', 'Une carte annotée', 'Un raccourci',
  'Une chanson', 'Un proverbe', 'Une adresse secrète', 'Un banc réservé', 'Une clé de maison',
  "Une chambre d'hôte", 'Un surnom', 'Un anniversaire', 'Un verger', 'Un pont',
  'Une fête', 'Un poème', 'Une médaille', 'Un chapitre', "L'âme"
];
const DE_REGION = {
  P: 'du Pendjab', S: 'du Sindh', K: 'du Khyber Pakhtunkhwa', B: 'du Baloutchistan',
  G: 'du Gilgit-Baltistan', C: 'du Cachemire', N: 'de tout le pays'
};

/* Deux provinces qui se rapprochent. */
const MOTS_PONTS = [
  'premier pont', 'route de montagne', 'ligne de bus', 'voie ferrée', 'cuisine commune',
  'même équipe', 'même chanson', "mariage d'amour", 'une seule famille'
];

/* Dépenses dans un rayon. */
const MOTS_DEPENSES = [
  'premier marchandage', 'petite monnaie', 'bonne affaire', "ardoise chez l'épicier", 'client fidèle',
  'remise amicale', 'commande spéciale', 'main au cœur', 'main au portefeuille', 'acompte',
  'livraison en camion', 'fournisseur officiel', 'folie douce', 'folie pure', 'mécène de quartier',
  'mécène de province', 'mécène national', 'ruine magnifique', 'le marchand appelle ses fils', 'le marchand pleure de joie'
];

/* Fortune totale : « De quoi s'offrir… » */
const MOTS_FORTUNE = [
  'un verre de chai', 'deux samoussas', 'un paratha bien gras', 'un billet de bus', 'un cerf-volant',
  'une pastèque à deux mains', 'un ballon de Sialkot', 'une paire de khussa', 'un kilo de barfi', 'un châle de Swat',
  'une chèvre de bonne humeur', 'un vélo Sohrab', 'une moto CD 70', 'un rickshaw', 'un buffle Nili-Ravi',
  'un mariage modeste', 'un mariage normal', 'un camion nu', 'la peinture du camion', 'un verger de mangues',
  'une haveli', 'une flotte de rickshaws', 'une équipe de cricket', "l'arbitre, non, l'arbitre ne se vend pas", 'un wagon-restaurant',
  'une locomotive verte', 'une gare et son horloge', 'la rue des Couteliers', 'un studio de cinéma', 'le héros du film',
  'sa moustache', 'une mine de sel', 'le port et ses grues', 'une saison de crevettes', 'tous les klaxons de Lahore',
  "le silence d'un jour de klaxons", 'un jardin moghol', 'ses jardiniers', 'une forteresse', "l'ombre de la forteresse",
  'une cité antique', 'son dernier secret', 'une vallée de Hunza', 'ses abricotiers', 'un lac turquoise',
  'une tempête de neige, livrée', 'un glacier', 'un deuxième glacier, pour les amis', 'le camp de base', 'le sommet du K2',
  'la vue depuis le sommet', "l'Indus jusqu'à la mer", 'la mer', 'les nuages de la mousson', 'la mousson elle-même',
  'un arc-en-ciel en truck art', 'la GT Road, aller simple', 'la GT Road, aller-retour', 'la route de la Soie', 'toutes ses caravanes',
  'un minaret pour chaque nuage', 'une montagne de roses de Pattoki', 'la récolte du siècle', 'le siècle', 'mille ans de thé',
  'la lune de Ramadan', "la lune de l'Aïd", 'les deux lunes et la monnaie', "l'étoile du berger", "l'étoile du drapeau",
  'le croissant avec', 'la Voie lactée en guirlande', 'une constellation à votre nom', 'le ciel de Basant', "le vent d'avril",
  'le temps qui passe', "le temps qu'il fait", 'un verset de Bulleh Shah', 'une nuit de Faiz', "une aube d'Iqbal",
  'le sourire du chotu', 'le secret du haleem', 'la recette de la voisine', 'la patience du potier', "l'oreille du luthier",
  "l'œil du bijoutier", 'la main du calligraphe', 'le souffle du flûtiste', 'le pas du chameau', 'la mémoire du conteur',
  'une minute de paix', 'une heure de paix', 'un soir de paix', 'une rivière partagée', 'une grille ouverte',
  'une poignée de main', 'un gant retrouvé', "l'autre gant", 'un thé à deux', "tout ce qui ne s'achète pas"
];

/* Production par seconde : « Allure : … » */
const MOTS_ALLURE = [
  'tortue du Sindh', 'buffle après le bain', 'chameau pensif', 'âne chargé', 'tonga au pas',
  'procession de mariage', 'embouteillage de Karachi', 'vélo de facteur', 'rickshaw en montée', 'bus dont on descend en marche',
  'chameau pressé', 'tonga au trot', 'rickshaw en descente', 'camion à vide', 'moto à cinq passagers',
  'autocar de nuit', 'train de marchandises', 'express Khyber Mail', 'bœufs de course', 'lévrier du Pendjab',
  'cheval de polo', 'markhor sur un éboulis', 'pigeon voyageur', 'balle de cricket', 'balle de Rawalpindi Express',
  "faucon d'Iqbal", 'jeep de Skardu', 'avalanche', 'rumeur du bazar', "nouvelle d'un mariage",
  'vent du Bolan', 'orage sur Murree', 'mousson de juillet', "crue de l'Indus", 'avion Mushshak',
  'avion de ligne vert et blanc', 'avion de chasse', 'fusée Rehbar', 'satellite Badr', 'bonne nouvelle',
  'mauvaise nouvelle', 'éclair', 'écho du K2', 'lumière du matin', "lumière d'une étoile",
  "souvenir d'enfance", 'idée de génie', 'regard entre deux amoureux', 'prière de mère', "Arham, sans se presser"
];

/* Clics : le drapeau se lève une main après l'autre. */
const MOTS_MAINS = [
  "d'enfant", "d'écolier", 'de boulanger', 'de serveur de chai', 'de barbier', 'de cordonnier', 'de cireur de chaussures', 'de colporteur',
  'de facteur', 'de couturière', 'de brodeuse', 'de tisserand', 'de teinturier', 'de potier', 'de vannier', 'de menuisier',
  'de maçon', 'de carrier', 'de mineur de sel', 'de docker', 'de batelier', 'de pêcheur', 'de laboureur', 'de moissonneuse',
  'de cueilleur de coton', "d'apiculteur", 'de berger', 'de chamelier', 'de cavalier', 'de porteur balti', 'de guide de montagne', 'de grimpeur',
  'de mécanicien', 'de peintre de camions', 'de cheminot', 'de télégraphiste', "d'imprimeur", 'de calligraphe', 'de relieur', 'de luthier',
  'de joueur de tabla', 'de joueuse de sitar', 'de lanceur rapide', 'de gardien de guichet', 'de lutteur', 'de coutelier', 'de forgeron', 'de sage-femme',
  "d'infirmière", 'de chirurgienne', "d'institutrice", 'de clairon', 'de porte-drapeau', 'de sentinelle', 'de sergent à la canne', 'de grand-mère',
  'de conteur', 'de Zaynab', 'de Harnam Singh', "d'Arham"
];

/* Cerfs-volants d'or attrapés. */
const MOTS_CERFS = [
  [1, 'premier fil coupé'], [3, 'pelote de débutant'], [5, 'bo kata !'], [10, 'toit réservé'], [15, 'doigts tannés'],
  [20, 'terreur du quartier'], [30, 'vent favorable'], [40, 'fil de Kasur'], [50, 'ustad des toits'], [65, 'collection de queues'],
  [80, 'nuage apprivoisé'], [100, 'cent au plafond'], [125, 'ciel dégagé'], [150, 'mairie prévenue'], [175, 'oiseaux jaloux'],
  [200, 'deux cents fils'], [250, 'dynastie du vent'], [300, 'printemps permanent'], [400, 'faucon officiel'], [500, 'le ciel vous salue']
];

const MOTS_LIVRES = ['I', 'II', 'III', 'IV', 'V', 'VI'];
