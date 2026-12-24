'use strict';
/* Les trente scènes : leurs titres, leurs lieux, leurs dates. L'histoire elle-même est dans les films (cine/recits/) et dans leurs voix (cine/dialogues.js). */

const LIVRES = [
  { titre: 'L\'enfant aux cinq berceaux', periode: '1919 – 1938', chapitres: [
    { titre: 'Le bazar des conteurs', date: 'De nos jours', lieu: 'Peshawar, bazar de Qissa Khwani' },
    { titre: 'Les cinq berceaux', date: 'Hiver 1919', lieu: 'Attock, au milieu de l\'Indus' },
    { titre: 'L\'enclume de Wazirabad', date: '1926 – 1930', lieu: 'Wazirabad, rue des Couteliers' },
    { titre: 'Le puits', date: 'Juin 1931', lieu: 'Un village du Pendjab' },
    { titre: 'L\'akhara de Lahore', date: '1937 – avril 1938', lieu: 'Lahore' }
  ] },
  { titre: 'Le soldat des autres', periode: '1940 – 1946', chapitres: [
    { titre: 'Le pouce sur le papier', date: 'Mars 1940', lieu: 'Lahore, Minto Park' },
    { titre: 'Le pilier de Keren', date: 'Février – mars 1941', lieu: 'Keren, Érythrée' },
    { titre: 'Le monastère', date: 'Février – mars 1944', lieu: 'Monte Cassino, Italie' },
    { titre: 'La médaille rendue', date: 'Février 1946', lieu: 'Karachi, quai de Keamari' },
    { titre: 'Le thé de Harnam', date: 'Avril 1946', lieu: 'Un village près d\'Amritsar' }
  ] },
  { titre: 'L\'été du crayon', periode: '1947', chapitres: [
    { titre: 'L\'été du crayon', date: 'Juin – août 1947', lieu: 'Delhi et Lahore' },
    { titre: 'Minuit', date: 'Nuit du 14 août 1947', lieu: 'Lahore' },
    { titre: 'Le train de nuit', date: 'Août 1947', lieu: 'Entre Amritsar et Lahore' },
    { titre: 'Les deux caravanes', date: 'Septembre 1947', lieu: 'Wagah, sur la Grand Trunk Road' },
    { titre: 'La dupatta verte', date: 'Automne 1947', lieu: 'Lahore, camp de Walton' }
  ] },
  { titre: 'La guerre des cols', periode: 'Octobre 1947 – mars 1948', chapitres: [
    { titre: 'L\'appel de Poonch', date: 'Octobre 1947', lieu: 'Montagnes de Poonch, Cachemire' },
    { titre: 'La porte de Baramulla', date: '22 – 27 octobre 1947', lieu: 'De Muzaffarabad à Baramulla' },
    { titre: 'Dix contre un', date: 'Décembre 1947', lieu: 'Une cabane de berger au-dessus d\'Uri' },
    { titre: 'Une compagnie à lui seul', date: 'Hiver 1947 – 1948', lieu: 'Vallée du Jhelum' },
    { titre: 'La cloche du Burzil', date: 'Février 1948', lieu: 'Col du Burzil, 4 100 mètres' }
  ] },
  { titre: 'Le pilier', periode: 'Mai – décembre 1948', chapitres: [
    { titre: 'La porte des nuages', date: 'Mai 1948', lieu: 'Zoji La, 3 528 mètres' },
    { titre: 'Cinq lanternes au Pandu', date: 'Juillet 1948', lieu: 'Mont Pandu, au-dessus du Jhelum' },
    { titre: 'Le jour sans voix', date: '12 septembre 1948', lieu: 'Une crête au-dessus du Jhelum' },
    { titre: 'Des chars dans les nuages', date: 'Novembre 1948', lieu: 'De Zoji La à Kargil' },
    { titre: 'La lettre', date: 'Décembre 1948', lieu: 'Sitara La, 4 200 mètres' }
  ] },
  { titre: 'Sitara La', periode: 'Trois nuits, et depuis', chapitres: [
    { titre: 'Première nuit : les lanternes', date: 'Trois nuits avant le cessez-le-feu', lieu: 'Sitara La' },
    { titre: 'Deuxième nuit : le thé d\'abord', date: 'La veille du cessez-le-feu', lieu: 'Sitara La' },
    { titre: 'Une minute avant minuit', date: 'La nuit du cessez-le-feu', lieu: 'Sitara La' },
    { titre: 'La ligne', date: 'Janvier – juillet 1949', lieu: 'Sitara La, puis Karachi' },
    { titre: 'Tant que ça sonne', date: 'Aujourd\'hui', lieu: 'Peshawar, Wagah, Sitara La' }
  ] }
];

/* Ce qui est vrai autour de la fiction. */
const REPERES = [
  ['23 mars 1940', 'À Lahore, la Ligue musulmane réclame des États séparés pour les musulmans des Indes. Le Minar-e-Pakistan s\'élève aujourd\'hui sur le lieu du rassemblement.'],
  ['1941 et 1944', 'Des divisions de l\'armée des Indes combattent à Keren, en Érythrée, puis à Monte Cassino, en Italie. Environ 2,5 millions d\'Indiens servent pendant la Seconde Guerre mondiale, tous volontaires.'],
  ['Février 1946', 'Mutinerie de la Marine royale indienne, de Bombay à Karachi.'],
  ['14 – 15 août 1947', 'Indépendance du Pakistan et de l\'Inde. Le tracé de la frontière, dû à Cyril Radcliffe, n\'est publié que le 17 août.'],
  ['Été et automne 1947', 'La Partition déplace 12 à 15 millions de personnes. Les violences, commises dans tous les camps, font plusieurs centaines de milliers de morts, peut-être plus d\'un million.'],
  ['22 – 27 octobre 1947', 'Des combattants tribaux venus du Pakistan entrent au Cachemire et pillent Baramulla. Le maharaja signe le rattachement à l\'Inde, dont les troupes se posent à Srinagar le 27.'],
  ['Novembre 1947', 'Les Gilgit Scouts se soulèvent et rallient le Pakistan.'],
  ['Mai 1948', 'Kargil, Dras et le Zoji La passent aux mains des forces pakistanaises et de leurs alliés du nord.'],
  ['Juillet 1948', 'Combats autour du mont Pandu. Le capitaine Muhammad Sarwar meurt dans le secteur d\'Uri ; il sera le premier décoré du Nishan-e-Haider.'],
  ['11 septembre 1948', 'Mort de Mohammad Ali Jinnah à Karachi.'],
  ['1er novembre 1948', 'L\'armée indienne reprend le Zoji La avec des chars légers, à plus de 3 500 mètres. Kargil suit à la fin du mois.'],
  ['1er janvier 1949', 'Cessez-le-feu sous l\'égide des Nations unies. Plusieurs récits le fixent à une minute avant minuit.'],
  ['27 juillet 1949', 'L\'accord de Karachi trace la ligne de cessez-le-feu, jusqu\'au point NJ9842, « puis vers le nord, jusqu\'aux glaciers ».'],
  ['19 septembre 1960', 'Traité des eaux de l\'Indus : les trois rivières de l\'est à l\'Inde, l\'Indus, le Jhelum et la Chenab au Pakistan.'],
  ['2 mars 1963', 'Accord frontalier entre le Pakistan et la Chine. La Karakoram Highway reliera ensuite les deux pays par le col de Khunjerab.'],
  ['1965 et 1971', 'Deux guerres. La seconde donne naissance au Bangladesh.'],
  ['2 juillet 1972', 'Accord de Simla : la ligne de cessez-le-feu devient la Ligne de contrôle, longue d\'environ 740 kilomètres.'],
  ['Avril 1984', 'Début du conflit du glacier du Siachen, au-delà du dernier point tracé en 1949.'],
  ['1998 et 1999', 'L\'Inde et le Pakistan procèdent à des essais nucléaires. L\'année suivante, combats dans les montagnes de Kargil.'],
  ['Avril – mai 2025', 'Attentat de Pahalgam. L\'Inde suspend sa participation au traité des eaux de l\'Indus, puis les deux pays s\'affrontent pendant quatre jours en mai.'],
  ['31 août 2026', 'À La Haye, une cour d\'arbitrage juge que le traité des eaux reste en vigueur. L\'Inde rejette la décision.'],
  ['Aujourd\'hui', 'Le Cachemire reste disputé. À Wagah-Attari, les deux drapeaux descendent toujours ensemble chaque soir ; depuis 2025, les grilles restent fermées et la poignée de main a disparu.']
];
