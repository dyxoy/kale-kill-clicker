'use strict';
/* Le Bazar, première partie.
   Chaque rayon compte 25 objets et 14 provenances : 350 objets uniques par rayon.
   Ligne d'objet      : icône|région|nom|description
   Ligne de provenance : complément du nom|phrase ajoutée à la description
   Régions : P Pendjab, S Sindh, K Khyber Pakhtunkhwa, B Baloutchistan,
             G Gilgit-Baltistan, C Cachemire, N tout le pays.
   Les provenances vont de la plus courante à la plus rare ; la dernière est toujours liée à Arham. */
const RAYONS = [];
const rayon = r => RAYONS.push(r);

rayon({
  id: 'chai', ic: '🫖', nom: 'Dhaba à chai', ur: 'چائے کا ڈھابہ', rayon: 'Thés et boissons', teinte: 2,
  d: "Trois bancs, un réchaud, et la meilleure adresse de toute la route.",
  objets: `
🍵|N|Doodh patti|Thé bouilli directement dans le lait, sans une goutte d'eau.
🍵|N|Karak chai|Infusé jusqu'à la couleur de la brique, assez fort pour tenir debout tout seul.
🫖|N|Masala chai|Cardamome, cannelle, clou de girofle : chaque famille jure par son dosage.
🌸|C|Thé rose du Cachemire|Rose comme un matin de Muzaffarabad, semé de pistaches et d'amandes.
🍃|K|Kahwa vert|Thé vert à la cardamome, servi dans de petits bols sans anse.
🥛|P|Lassi salé|Yaourt battu, sel, mousse : le climatiseur d'avant les climatiseurs.
🥛|P|Lassi sucré|Un verre grand comme un vase, coiffé d'une couche de crème.
🥭|P|Lassi à la mangue|Deux étés dans un seul verre.
🎋|N|Jus de canne à sucre|La boisson nationale, pressée sous vos yeux avec citron et gingembre.
🌹|N|Rooh Afza|Sirop de rose et d'herbes, rouge comme les tables d'iftar.
🍋|N|Nimbu pani|Citron, sel, sucre, eau fraîche : quatre ingrédients contre quarante-cinq degrés.
🌿|P|Imli aloo bukhara|Tamarin et prunes séchées, l'aigre-doux des trottoirs de Lahore.
💪|P|Sardai|Amandes, graines de pavot et épices pilées : la boisson des lutteurs.
🌾|P|Sattu|Orge grillée et sucre brut, le remède paysan au mois de juin.
🍇|P|Sherbet de falsa|Petites baies violettes, acidulées, dont la saison dure trois semaines.
🔵|N|Soda à bille|On enfonce la bille du pouce, et le « pop » fait partie du goût.
🥤|P|Doodh soda|Du lait et du soda. L'idée est absurde, le succès est total.
🍦|S|Pakola à la crème glacée|Soda vert vif né à Karachi un 14 août, de la couleur du drapeau.
🐂|G|Payu cha|Thé salé au beurre de yak, carburant des porteurs baltis.
🍑|G|Jus d'abricot de Hunza|Des fruits séchés sur les toits, rendus à l'eau des glaciers.
🥕|P|Kanji|Carottes noires fermentées au soleil d'hiver, violet profond, piquant.
☕|N|Café fouetté|Battu à la cuillère jusqu'à ce que le bras lâche ou que la mousse tienne.
🌼|N|Lait au curcuma|Le remède de toutes les mères, contre absolument tout.
@surahi|S|Thadal|Amandes, fenouil et graines de melon : la fraîcheur du Sindh en bouteille.
🍂|S|Thé Sulemani|Noir, citron, menthe, pour quand le lait manque et que l'amitié reste.`,
  provenances: `
du dhaba de la GT Road|Le patron connaît par cœur la commande de chaque camionneur.
de la gare de Lahore|Ça se boit debout, un œil sur le quai numéro 2.
du coin de la rue|Deux tabourets, un transistor, et tout le quartier au courant de tout.
de la cantine universitaire|Crédit illimité jusqu'aux examens, regards appuyés ensuite.
de la pause d'atelier|Dix minutes officielles, quarante en vérité.
de Burns Road|Karachi n'y dort jamais, les verres non plus.
du bazar de Qissa Khwani|Ici, une histoire est offerte avec chaque gorgée.
d'un soir de mousson|La pluie tambourine sur la tôle et personne n'est pressé de partir.
à la mode de Quetta|Les cafés de Quetta ont conquis le pays, une théière à la fois.
de la rupture du jeûne|À l'appel du soir, la première gorgée vaut toutes les autres.
du camp de base|À cinq mille mètres, l'eau bout trop tôt et le réconfort n'en est que meilleur.
des noces de Lahore|Quatre cents invités, huit cents présents, personne sans verre.
de la grand-mère Bibi Amna|Recette jamais écrite, jamais égalée, jamais avouée.
du bivouac d'Arham|Avant chaque assaut, il servait ses hommes, puis les prisonniers, puis lui.`
});

rayon({
  id: 'tandoor', ic: '🫓', nom: 'Tandoor du quartier', ur: 'محلے کا تندور', rayon: 'Pains et petits-déjeuners', teinte: 0,
  d: "Un puits d'argile, un feu au fond, et toute la rue qui attend son pain.",
  objets: `
🫓|N|Naan nature|Claqué contre la paroi brûlante, décroché quand il gonfle.
🫓|N|Roti de tandoor|Le pain de tous les jours, compté à l'unité, mangé par pile.
🥚|P|Roghni naan|Lait, œuf et sésame : le naan en habit du dimanche.
🧄|N|Naan à l'ail|Beurre, ail, coriandre, et plus personne ne vous embrasse.
🥩|P|Keema naan|Farci de viande hachée épicée, il se suffit à lui-même.
🌰|P|Kulcha au sésame|Épais, moelleux, inséparable des pois chiches du matin.
@sheermal|N|Sheermal|Pain safrané, sucré, luisant de lait, venu de Perse et resté pour toujours.
@sheermal|S|Taftan|Levé, parfumé à la cardamome, doré comme une assiette de fête.
@sheermal|N|Bakarkhani|Feuilletage croustillant qui raconte sa présence à toute la table.
🧈|N|Paratha feuilleté|Du beurre clarifié et de la patience : on compte les couches en silence.
🥔|P|Aloo paratha|Farci de pommes de terre pimentées, posé sur un nuage de yaourt.
🌱|P|Paratha au radis blanc|L'hiver du Pendjab, roulé, farci, grillé.
🍬|N|Paratha au sucre|Il croque sous la dent et ramène tout droit à l'enfance.
🧅|P|Missi roti|Farine de pois chiche, oignon et grenade séchée, le pain des moissons.
🌽|P|Roti de maïs|Il s'effrite sans le saag, et le saag s'ennuie sans lui.
🌾|S|Roti de millet|Le pain du Thar, solide comme ceux qui le mangent.
🍳|P|Halwa puri|Pain gonflé, halwa orange, pois chiches : le dimanche matin en trois actes.
🍅|N|Khagina|Œufs brouillés aux tomates et au piment vert, terminés avant le café.
🥣|P|Naan chanay|Pois chiches mijotés depuis la veille, naan arraché à l'instant.
🪨|B|Kaak baloutche|Pâte enroulée sur une pierre brûlante, pain de berger dur comme la route.
🥙|G|Chapshuro|Galette de Hunza farcie de viande, la réponse des montagnes à la pizza.
🔥|G|Phitti de Hunza|Pain épais cuit toute la nuit sous la cendre, encore tiède à l'aube.
🍞|P|Papay|Biscotte à tremper dans le thé, deux secondes, pas trois.
☕|S|Bun maska|Brioche beurrée des vieux cafés iraniens de Karachi.
🧳|S|Koki sindhi|Galette à l'oignon qui voyage trois jours sans se plaindre.`,
  provenances: `
de six heures du matin|La file se forme avant le premier rayon, et personne ne triche.
du four de l'oncle Rehman|Il reconnaît une bonne pâte au bruit qu'elle fait en tombant.
dans son papier journal|On lit la moitié d'une nouvelle, on mange, on ne saura jamais la fin.
du vendredi|Double fournée, triple file d'attente.
de la cuisine d'été|Le feu est dehors, sous le neem, à cause de la chaleur et des voisins curieux.
de la vieille ville de Peshawar|Les fours y sont plus anciens que les titres de propriété.
au beurre blanc du Pendjab|Baratté à l'aube, posé en boule, disparu dans la minute.
des livreurs à vélo de Karachi|Klaxon à poire, équilibre parfait, fraîcheur garantie.
du dernier wagon-restaurant|Entre deux gares, tout a meilleur goût.
du sehri|Avant l'aube du jeûne, le tambour réveille la rue et la poêle se met à chanter.
à la pierre de Kalat|Le désert n'a pas de four, il a des pierres et de la mémoire.
du mariage de la cousine|Mille deux cents pièces, comptées deux fois, mangées une seule.
du maître boulanger Ustad Karim|Quarante ans de tandoor, et plus un seul poil sur l'avant-bras.
des provisions d'Arham|Dans sa besace, la plus grosse part était toujours celle du voisin.`
});

rayon({
  id: 'rickshaw', ic: '🛺', nom: 'Station de rickshaws', ur: 'رکشہ اسٹینڈ', rayon: 'La rue et ses trois roues', teinte: 3,
  d: "Négocier le prix, perdre, monter quand même, arriver avant tout le monde.",
  objets: `
🛺|N|Rickshaw à trois roues|Il passe là où l'eau elle-même hésiterait.
📯|N|Klaxon à poire|Un « pouêt » veut dire bonjour, deux « pouêt » veulent dire pardon.
🪞|N|Rétroviseur à franges|On n'y voit pas la route, mais on s'y voit très bien.
💺|P|Banquette en skaï rouge|Trois passagers prévus, six à bord, neuf les jours de fête.
🎨|N|Plaque peinte à la main|Les chiffres sont exacts, les fleurs sont obligatoires.
📢|N|Autocollant « Horn do, rasta lo »|Klaxonne et prends le passage : tout le code de la route en quatre mots.
📻|N|Autoradio à cassettes|Une seule cassette, coincée depuis longtemps, connue de toute la ville.
@khussa|N|Petite chaussure porte-bonheur|Pendue sous le pare-chocs, elle éloigne le mauvais œil.
🧶|P|Tresse à pompons de rétroviseur|Elle danse à chaque nid-de-poule, donc elle danse beaucoup.
⛽|N|Bidon d'essence cabossé|Deux litres de sans-plomb et vingt ans de souvenirs.
🔧|N|Clé de treize du mécano|La seule clé qui disparaît toujours au bon moment.
🧮|N|Compteur en panne|Officiellement réparé demain.
🎫|S|Ticket du W-11|Le minibus le plus décoré de Karachi, et le plus pressé.
🚌|S|Marchepied de minibus|La meilleure place pour l'air, la pire pour l'équilibre.
🏍️|N|Moto CD 70|Une famille de cinq, deux sacs de farine, soixante-dix centimètres cubes.
🚗|N|Suzuki Mehran|Petite, carrée, increvable, garée partout à la fois.
🐎|P|Tonga à cheval|Les grelots annoncent la rue bien avant le cheval.
🛵|P|Qingqi|Une moto devant, un salon derrière.
🚦|N|Feu tricolore décoratif|Rouge : suggestion. Vert : confirmation.
🦺|S|Gilet du gardien de parking|Un coup de sifflet et votre voiture entre dans sa famille.
💈|N|Tabouret du barbier de trottoir|Coupe, rasage, actualités, massage du crâne non demandé.
🧰|N|Boîte du cireur de chaussures|On s'y arrête avec des souliers, on repart avec des miroirs.
📰|N|Pile de journaux du matin|Lue à voix haute par un seul homme pour tout le trottoir.
🎈|N|Bouquet de ballons du vendeur|Il suffit d'un enfant pour vider la moitié du ciel.
🦜|P|Perroquet diseur de bonne aventure|Il tire une carte du bec, et la carte a toujours raison.`,
  provenances: `
de Saddar|Karachi, heure de pointe : tout klaxonne, rien n'avance, tout arrive.
de Raja Bazaar|Rawalpindi, ses ruelles, et ses négociations à trois heures la pièce.
du cousin mécanicien|Toujours une solution, jamais deux fois la même.
de la ligne de nuit|Les phares, la poussière, une chanson triste et la route à soi.
du carrefour sans feu|Quatre directions, six files, aucun accident : un miracle quotidien.
aux couleurs de Multan|Bleu cobalt, turquoise et blanc, comme les coupoles des saints.
à guirlandes lumineuses|Visible depuis l'espace, ou au moins depuis Faisalabad.
de première main|« Une seule main », jure le vendeur, sans préciser laquelle.
de la grève des transports|Trois jours d'arrêt, une semaine de célébrité.
du cortège nuptial de Sialkot|Pétales sur le capot, tambour sur le marchepied.
de la finale de 1992|Ce jour-là, toute la ville s'est garée pour écouter la radio.
de la vitrine du musée|Derrière la vitre, personne n'ose klaxonner.
du grand concours de Karachi|Premier prix de la catégorie « c'est trop », et le jury en redemande.
du convoi d'Arham|En 1947, tout ce qui roulait portait des réfugiés, et lui marchait devant.`
});

rayon({
  id: 'gawalmandi', ic: '🍢', nom: 'Étal de Gawalmandi', ur: 'گوالمنڈی', rayon: 'Cuisine de rue', teinte: 1,
  d: "Une rue entière qui fume, qui crie les prix et qui sent la coriandre.",
  objets: `
@samosa|N|Samoussa aux pommes de terre|Trois coins, trois bouchées, trois regrets de ne pas en avoir pris quatre.
@samosa|S|Samoussa à la viande|Plus fin, plus croustillant, plus vite disparu.
🌧️|N|Pakoras|Dès la première goutte de pluie, tout le pays en fait frire.
🥣|N|Dahi bhalla|Beignets de lentilles noyés dans le yaourt et le tamarin.
🥗|P|Chana chaat|Pois chiches, oignon, citron, et une poignée de masala qui réveille.
🍎|N|Salade de fruits au masala|Oui, du poivre sur une banane. Oui, c'est bon.
💧|N|Gol gappa|Une bouchée, un plongeon, aucune élégance possible.
🍔|S|Bun kebab|Le hamburger de Karachi, avec une omelette parce que pourquoi pas.
🌯|S|Paratha roll|Le kebab de Karachi roulé dans un paratha : idée simple, nuit sauvée.
🍢|P|Seekh kebab|Viande hachée serrée sur la broche, léchée par la braise.
🥩|K|Chapli kebab|Large et plat comme une sandale, d'où son nom, à ce qu'on dit.
🍗|P|Chicken tikka|Rouge dehors, tendre dedans, fumant partout.
🧀|P|Malai boti|Poulet mariné à la crème, pour ceux qui craignent le piment sans l'avouer.
🔪|S|Kebab bihari|Lanières marinées à l'huile de moutarde, fondantes jusqu'au silence.
🍢|P|Reshmi kebab|Reshmi veut dire soyeux, et pour une fois la carte ne ment pas.
🧆|N|Shami kebab|Viande et lentilles, toujours une assiette d'avance au congélateur.
🌽|N|Maïs grillé au citron|Frotté au sel pimenté, mangé en marchant.
🥜|N|Cacahuètes au sable chaud|L'hiver, elles réchauffent d'abord les mains.
🍠|P|Shakarkandi|Patate douce braisée, citron, masala, papier journal.
🍟|S|Frites au masala|Le cornet est trop petit, il l'est toujours.
🐟|P|Poisson frit de Lahore|Pâte de pois chiche, ajwain, et une file d'attente jusqu'au pont.
🥚|N|Œufs durs d'hiver|« Garam andey ! », crié dans la brume de janvier.
🍳|S|Kata-kat|Haché sur la plaque au rythme des spatules : on l'entend avant de le sentir.
🍲|S|Soupe de maïs au poulet|Une louche de Karachi un soir de janvier.
🫓|S|Kachori aux lentilles|Gonflée comme un ballon, éclatée d'un coup de pouce.`,
  provenances: `
de la sortie d'école|Trois pièces au fond d'une poche, et le monde devient juste.
du chariot de Nadeem|Il ferme à minuit, sauf quand il ferme à quatre heures.
dans un cornet de journal|Les mots croisés en prime, un peu gras.
au chutney vert|Menthe, coriandre, piment : le vert du drapeau, en plus nerveux.
du parc un jour de pique-nique|Une nappe, douze cousins, un corbeau très attentif.
de Food Street, à Fort Road|Table sur le toit, mosquée Badshahi en face, personne ne regarde son assiette.
de Boat Basin|Karachi, deux heures du matin, toutes les tables pleines.
au double piment|Le serveur a demandé « sûr ? ». Il fallait répondre non.
du stade Gaddafi|Une main pour manger, une main pour applaudir, aucune pour le score.
de l'iftar de rue|Nappes sur le trottoir, places gardées pour les inconnus.
de Namak Mandi|Peshawar, du sel, du feu, et rien qui ne se cache sous une sauce.
de la nuit de Chaand Raat|La lune est vue, la ville descend dans la rue, les étals ne dorment plus.
du roi de la braise|Un éventail, trois générations, aucune recette communiquée.
que réclamait Arham|Le seul ordre qu'il ait jamais donné sans dire « s'il vous plaît ».`
});

rayon({
  id: 'burns', ic: '🍛', nom: 'Marmites de Burns Road', ur: 'برنس روڈ', rayon: 'Plats mijotés', teinte: 0,
  d: "Des marmites grandes comme des baignoires et une seule consigne : ne pas les presser.",
  objets: `
🍛|S|Biryani sindhi|Riz, viande, pruneaux, piments, et une dispute familiale sur la dose.
🥔|S|Biryani à la pomme de terre|À Karachi, la pomme de terre est obligatoire et le débat est clos.
🍚|P|Yakhni pulao|Du riz cuit dans un bouillon qui a pris toute sa matinée.
🥕|K|Kabuli pulao|Carottes, raisins secs, agneau : la route de Kaboul en une assiette.
🌙|N|Nihari|Mijoté toute la nuit, mangé à l'aube, digéré le lendemain.
🥣|N|Haleem|Blé, lentilles, viande et douze heures de bras.
🔥|K|Shinwari karahi|Mouton, tomates, sel et feu vif. Rien d'autre, et surtout pas de question.
🍗|P|Poulet karahi|Il arrive dans sa poêle, encore en train de parler.
🧆|N|Koftay|Boulettes en sauce dont chaque tante possède la seule vraie version.
🥬|P|Saag|Feuilles de moutarde écrasées au pilon : le vert du Pendjab en hiver.
🍲|N|Daal chawal|Lentilles et riz, le plat qu'on réclame quand on rentre de loin.
🤍|P|Daal mash|Lentilles blanches, beurre, gingembre en allumettes.
🌼|S|Karhi pakora|Yaourt et pois chiche, jaune comme un champ de moutarde.
🍖|B|Sajji|Agneau entier planté autour du feu, assaisonné de patience.
🏺|B|Dumpukht|Viande cuite dans sa propre graisse, couvercle scellé, secret gardé.
🦴|P|Paye|Pieds de mouton, bouillon épais, matin d'hiver, doigts collants.
🥄|N|Khichdi|Riz et lentilles des convalescents, servis avec des reproches affectueux.
🥘|P|Aloo gosht|Pommes de terre et viande : l'alliance la plus stable du pays.
🫕|N|Aloo keema|Viande hachée et pommes de terre, prêt avant la fin du générique.
🍆|N|Baingan bharta|Aubergines brûlées sur la flamme, puis pardonnées.
🌶️|N|Bhindi masala|Des gombos qui croquent, ou un mariage remis en question.
🐟|S|Palla du fleuve|Le poisson de l'Indus, plein d'arêtes et de poésie.
🥟|G|Mantu|Raviolis à la vapeur venus d'Asie centrale avec les caravanes.
❄️|C|Harissa cachemirie|Viande et blé battus des heures durant, le luxe des matins glacés.
🍜|G|Daudo de Hunza|Soupe de nouilles épaisse, conçue contre le vent.`,
  provenances: `
du dimanche midi|Personne ne se lève avant la troisième assiette.
de la marmite en terre|L'argile garde le goût de tous les repas d'avant.
de la cantine des routiers|Portion simple pour un, c'est-à-dire pour trois.
du panier-repas en inox|Quatre étages, quatre parfums, un bureau jaloux.
de la maison d'en face|L'assiette passe par-dessus le mur et ne revient jamais vide.
de la cuisine de Burns Road|Les murs sont noirs, les tables collent, les gens reviennent.
au beurre de bufflonne|Le médecin a dit une cuillère. Il n'a pas précisé laquelle.
du feu de bois|La fumée signe chaque plat d'une main différente.
de Quetta sous la neige|Vitres embuées, bonnets de laine, silence de gens heureux.
du deg de mariage|Un chaudron, une pelle, huit cents convives.
de la cuisson toute une nuit|Quelqu'un est resté debout pour remuer. C'est ça, l'ingrédient.
de l'Aïd|La première part part chez les voisins, la deuxième chez ceux qui n'ont rien.
des cuisines du Shahi Qila|Le chef jure qu'Akbar en reprenait. Personne n'a pu vérifier.
de la veillée d'armes d'Arham|Il mangeait peu, mais il goûtait tout, pour rassurer le cuisinier.`
});

rayon({
  id: 'verger', ic: '🥭', nom: 'Verger de Multan', ur: 'آموں کا باغ', rayon: 'Fruits et récoltes', teinte: 1,
  d: "Ici, juin n'est pas un mois, c'est une odeur.",
  objets: `
🥭|P|Mangue Chaunsa|La reine de Multan, si juteuse qu'on la mange au-dessus de l'évier.
🥭|S|Mangue Sindhri|Longue, dorée, première arrivée, déjà regrettée.
🥭|P|Mangue Anwar Ratol|Petite, sans allure, et d'un parfum à faire taire une salle.
🥭|P|Mangue Langra|« La boiteuse » : verte même mûre, elle piège les débutants.
🥭|P|Mangue Dussehri|Elle se roule entre les paumes et se boit par un petit trou.
🥭|P|Mangue Fajri|Un kilo pièce. On ne la mange pas, on la reçoit.
🍊|P|Kinnow de Sargodha|L'hiver s'épluche avec les ongles et tache les cahiers.
🍊|K|Malta de Khanpur|L'orange sanguine qui surprend toujours celui qui la coupe.
🌴|S|Dattes Aseel de Khairpur|Sucrées jusqu'au noyau, elles ont voyagé avant les cartes.
🌴|B|Dattes Begum Jangi|La fierté de Turbat, et le prénom d'une dame qu'on n'oublie pas.
🍑|G|Abricots séchés de Hunza|Étalés sur les toits, ils peignent la vallée en orange.
🍒|G|Cerises de Gilgit|Trois semaines par an, et le reste de l'année pour en parler.
🍎|B|Pommes de Ziarat|Elles poussent à l'ombre de genévriers millénaires.
🍇|B|Raisin Sundar Khani|Des grains longs comme des perles, cueillis près de Quetta.
🍑|K|Pêches de Swat|La vallée les envoie par camions entiers, enveloppées de papier rose.
🍅|K|Kakis de Swat|L'arbre perd ses feuilles et garde ses lanternes.
🍈|S|Goyaves de Larkana|Avec du sel et du piment, sur un banc, sans parler.
🍉|N|Pastèques des bancs de l'Indus|Le vendeur tape dessus, écoute, hoche la tête comme un médecin.
🍈|B|Melon Garma|Une chair blanche et froide pour les après-midi sans ombre.
🍌|S|Bananes du Sindh|Des régiments de feuilles vertes le long des canaux.
🫐|N|Jamun|La prune noire qui teint la langue et dénonce les coupables.
🌳|P|Mûres de Changa Manga|Tombées de l'arbre, ramassées par des genoux verts.
🌺|K|Litchis de Haripur|Une coque de dragon, un cœur de rosée.
🌰|C|Noix du Cachemire|On les casse dans la charnière des portes, et tant pis pour les portes.
🌲|B|Pignons chilgoza|Cueillis en grimpant, vendus à prix d'or, mangés un par un.`,
  provenances: `
en caisse de bois|Paille, papier, ficelle : ça voyage mieux que nous.
du marché de gros de l'aube|Les prix se crient dans une langue que seuls les camions comprennent.
de l'arbre du fond|Celui que les enfants connaissent et que le gardien fait semblant d'oublier.
du bord de la route|On s'arrête pour un kilo, on repart avec le coffre plein.
au sel noir|Une pincée, et le fruit change d'histoire.
de la première récolte|Offerte aux voisins, comme le veut l'usage.
de la glacière du train|Le seul compartiment où tout le monde aurait voulu monter.
de juillet à minuit|La coupure de courant, la cour, le seau d'eau froide, le bonheur.
de l'oncle de Multan|Il téléphone pour demander si la caisse est arrivée. Elle est déjà vide.
en cadeau diplomatique|Chaque été, des caisses partent chez les présidents : ça marche mieux que les discours.
du verger sous les étoiles|On y dort sur un lit de cordes, pour surveiller et pour rêver.
de l'arbre centenaire|Il a vu passer quatre monnaies et n'a jamais changé de goût.
du vieux jardinier Baba Din|Il parle aux branches. Les branches, manifestement, répondent.
de l'arbre qu'Arham a planté|Trois villages affirment posséder le bon. Les trois ont raison.`
});

rayon({
  id: 'mithai', ic: '🍮', nom: 'Confiserie du bazar', ur: 'مٹھائی کی دکان', rayon: 'Douceurs', teinte: 4,
  d: "Une naissance, un examen, une réconciliation : tout passe par cette vitrine.",
  objets: `
🍮|N|Gulab jamun|Une boule de lait frite, noyée de sirop, avalée les yeux fermés.
@jalebi|N|Jalebi|Spirales orange, croquantes, collantes, parfaites avec du lait chaud.
🍯|P|Sohan halwa de Multan|Un disque ambré, des pistaches, et des dents solides.
🟩|N|Barfi à la pistache|Le petit carré vert qui annonce les bonnes nouvelles.
🟠|N|Motichoor ladoo|Mille perles frites, une seule boule, zéro partage spontané.
🥛|N|Ras malai|Des nuages de lait qui dorment dans la crème safranée.
🍦|N|Kulfi|Une glace au lait réduit, trop dure au début, trop courte à la fin.
🍧|P|Falooda de Kasur|Vermicelles, glace, sirop de rose : un dessert qui se boit, se mange et se dispute.
🥕|P|Gajar halwa|Des kilos de carottes, des litres de lait, un hiver entier de patience.
🍚|N|Zarda|Riz doré aux amandes, la couleur officielle des jours heureux.
🍜|N|Sheer khurma|Le bol de vermicelles qui réveille le matin de l'Aïd.
🥣|N|Kheer|Riz au lait remué si longtemps qu'on lui parle.
🏺|P|Firni en coupelle de terre|L'argile boit l'eau, le parfum reste.
🥄|N|Halwa de semoule|Semoule, beurre, sucre : trois mots, un silence.
👑|S|Shahi tukray|Du pain perdu élevé au rang de royaume.
🤼|P|Rewri de Chakwal|Petites pastilles de sésame que les lutteurs offrent aux vainqueurs.
🍪|P|Gajak|Sésame et mélasse en feuilles cassantes, le bruit de janvier.
🍯|K|Miel de Sidr de Karak|Des abeilles, un jujubier, et un parfum qu'on reconnaît de loin.
🧱|P|Gur|Sucre brut en bloc, cuit au champ dans une poêle immense.
🌈|S|Gola ganda|Glace pilée arc-en-ciel, langue bleue garantie.
🧈|P|Nankhatai|Le sablé qui fond avant qu'on ait fini de dire son nom.
🧵|N|Patisa|Du sucre tiré en fils, fin comme une chevelure d'ange.
🟤|N|Habshi halwa|Sombre, dense, noix et lait : le dessert qui ne plaisante pas.
🍏|P|Murabba de pomme|Un fruit entier confit, recommandé par toutes les grands-mères.
🌾|P|Andrassay de Kasur|Beignets de riz au sésame, nés avec la pluie.`,
  provenances: `
de la boîte en carton rose|La ficelle ne se coupe pas, elle se dénoue, par respect.
du kilo mélangé|Le vendeur choisit, le client proteste, le client a tort.
de la tante Farzana|Elle dit « goûte », elle veut dire « finis ».
de l'annonce des examens|Première division ou pas, toute la rue a droit à son morceau.
au papier d'argent|Une feuille si fine qu'un soupir l'emporte.
de la confiserie Shireen Mahal|Le même comptoir de marbre depuis quatre générations.
de la première naissance|On compte les grammes, puis on perd le compte.
au safran|Trois filaments, et la cuisine entière change de saison.
des pèlerins de Sehwan|On en donne à droite, on en donne à gauche, il en reste toujours.
de la nuit du henné|Les mains sont peintes, alors ce sont les autres qui vous nourrissent.
du lait de minuit|La dernière marmite, la plus épaisse, réservée à ceux qui veillent.
de la réconciliation|Deux familles, dix ans de silence, une seule assiette.
du confiseur Haji Mithu|On l'appelle « le doux ». Il est très strict sur la cuisson.
de la poche d'Arham|Il en gardait toujours une, pour le premier enfant croisé.`
});

rayon({
  id: 'truck', ic: '@truck', nom: 'Atelier de truck art', ur: 'ٹرک آرٹ', rayon: 'Truck art', teinte: 4,
  d: "Un camion nu est un camion triste. Ici, on soigne la tristesse au pinceau.",
  objets: `
@truck|N|Camion Bedford « Rocket »|Le nez rond, le cœur infatigable, la robe de mariée.
👑|N|Taj de cabine|La couronne de bois sculpté qui coiffe le camion comme un palais.
🦚|N|Paon peint|Un camion sans paon est un camion en cours de peinture.
🦅|N|Aigle peint|Les ailes ouvertes sur toute la largeur du hayon.
🐯|N|Tigre peint|Il sourit un peu. Le peintre aime les chats.
👁️|N|Yeux de khôl peints|Une paire de regards immenses pour surveiller la route.
🌹|N|Bouquet de roses phool patti|L'alphabet de base : une rose, trois feuilles, recommencer.
🐟|S|Poissons jumeaux|Ils nagent face à face et portent bonheur en virage.
🏞️|N|Paysage de lac et de chalet|Aucun camionneur ne l'a vu, tous savent y aller.
✈️|N|Avion de chasse peint|Il décolle chaque matin de la porte arrière.
🪞|N|Mosaïque de miroirs|Mille éclats de verre, mille routes à la fois.
✨|S|Chamakpatti|Bandes réfléchissantes découpées au ciseau, feu d'artifice dans les phares.
🔔|N|Chaînes à grelots de pare-chocs|On entend le camion danser bien avant de le voir.
🚪|K|Portes sculptées en shisham|Du bois ciselé à la main sur dix tonnes d'acier.
📜|N|Vers de poésie de pare-chocs|Une peine de cœur, deux rimes, et la route est moins longue.
🧿|N|Tissu noir anti-mauvais œil|Trop de beauté attire la jalousie. Voilà le remède.
🎨|N|Pot de peinture fluo|Rose, orange, vert : le gris n'existe pas dans cet atelier.
🖌️|P|Pinceau en poil d'écureuil|Pour les cils du paon, on retient son souffle.
⚙️|N|Enjoliveur martelé|Un soleil par roue, quatre soleils par essieu.
💡|N|Guirlande de phares|La nuit, le col entier croit voir passer une fête.
🎺|N|Klaxon musical|Sept notes, dont une fausse, reconnaissable entre mille.
🧶|N|Pompons de laine|Ils servent à être beaux, et c'est déjà beaucoup de travail.
🛡️|N|Plaque de métal repoussé|Fleurs et losanges frappés au marteau, un par un.
🎤|N|Portrait de star au hayon|Le chanteur préféré du chauffeur regarde la route s'éloigner.
🎨|N|Bavettes de roue peintes|Même la boue mérite un joli cadre.`,
  provenances: `
de l'arrêt des camions|On repeint pendant que le thé infuse, on infuse pendant que ça sèche.
du garage de Pir Wadhai|Odeur de diesel, de laque et de samoussa.
de l'apprenti Bilal|Son troisième paon ressemble enfin à un paon.
au pochoir|Une technique rapide, nette, et boudée par les anciens.
de la route de Sukkur|Six cents kilomètres de compliments à chaque station-service.
façon Karachi|Tout en ruban brillant, découpé plus vite que l'œil ne suit.
façon Rawalpindi|Plastique, miroirs, reliefs, et encore un peu de miroirs.
façon Peshawar|Le bois sculpté d'abord, la couleur ensuite, le bruit partout.
façon Swat|Des portes de vallée transportées à soixante à l'heure.
de la montée de Khunjerab|À 4 700 mètres, les couleurs ne pâlissent pas, elles prennent l'air.
du camion de noces|Le chauffeur s'est marié deux fois : avec elle, et avec lui.
de l'exposition de Londres|Un musée a demandé la permission. Le chauffeur a demandé un thé.
de l'Ustad Rangila|Le maître peint sans modèle, et c'est le modèle qui s'adapte.
du camion d'Arham|On dit que le premier portrait jamais peint sur un hayon était le sien.`
});
