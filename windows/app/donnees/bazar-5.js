'use strict';
/* Le Bazar, tome 2, première partie.
   Vingt-cinq objets de plus par rayon, dans les mêmes quatorze provenances : icône|région|nom|description. */
const TOME2 = {};
const suite = (id, objets) => { TOME2[id] = objets; };

suite('chai', `
🍵|P|Chai au gur|Sucré au sucre de canne brut, brun comme la terre après la pluie.
🍵|N|Elaichi chai|Une seule épice, la cardamome, et tout le quartier sait que l'eau bout.
🫚|N|Adrak chai|Du gingembre écrasé au fond du poêlon : le rhume renonce de lui-même.
🏺|N|Matka chai|Servi dans un gobelet d'argile, avec un arrière-goût de terre chaude.
🔥|P|Chai du tandoor|Le gobelet sort du four, le thé y bout une seconde fois et prend la fumée.
🫖|B|Thé vert de Quetta|Clair, brûlant, resservi tant que votre tasse n'est pas retournée.
🧂|C|Noon chai|Le thé salé des matins froids, avec un pain croustillant pour l'accompagner.
🌿|G|Thé de tumuru|Du thym sauvage cueilli très haut, là où même les chèvres s'arrêtent.
🟠|G|Jus d'argousier|Petites baies orange, grandes grimaces, et de l'énergie jusqu'au soir.
🫘|N|Sherbet de tukh malanga|Des graines de basilic gonflées d'eau, fraîches comme une sieste.
🌱|N|Sherbet de bazoori|Graines de melon, de concombre et de chicorée : l'ordonnance qui a bon goût.
🪵|N|Sherbet de santal|Le parfum d'un coffre ancien, versé sur de la glace pilée.
🧊|P|Gond katira|Une gomme végétale qui gonfle toute la nuit et rafraîchit tout le jour.
🍎|B|Jus de grenade|Un fruit entier par gorgée, et la chemise blanche à surveiller.
🍊|P|Jus de kinnow|Pressé en plein hiver, au bord de la route, à la manivelle.
🍋|P|Jus de mosambi|Citron doux, un peu de sel noir, et l'été devient négociable.
🍌|N|Milk-shake à la banane|Le mixeur couvre la conversation, personne ne s'en plaint.
🌴|S|Milk-shake aux dattes|Un verre et l'on tient jusqu'au dîner, deux et l'on tient jusqu'à demain.
🥛|P|Chaach au cumin|Le petit-lait du barattage, léger, salé, offert à qui passe la porte.
🌹|P|Eau de rose glacée|Distillée dans des alambics de cuivre, elle parfume même la conversation.
🥥|S|Noix de coco de Clifton|Ouverte à la machette en trois coups, face à la mer.
🌿|N|Margarita à la menthe|Sans une goutte d'alcool : menthe, citron, glace pilée, fierté des restaurants.
🌰|N|Lait chaud aux amandes|La boisson des veilles d'examen, montée sans bruit par une mère.
🫐|P|Sherbet de jamun|Violet comme l'orage, et la langue le reste jusqu'au lendemain.
☕|S|Café à la cardamome|Une habitude rapportée du Golfe dans la valise d'un oncle.`);

suite('tandoor', `
🫓|P|Kulcha amritsari farci|Une recette qui a traversé une frontière dans la mémoire d'une famille.
🫓|K|Naan long de Peshawar|Long comme l'avant-bras, strié du bout des doigts, porté sur l'épaule.
🫓|K|Naan afghan|Fin, immense, plié en quatre pour entrer dans la maison.
🌶️|N|Naan au kalonji|Des graines de nigelle semées à la volée, une par bouchée si tout va bien.
🧀|N|Naan au fromage|Une idée récente, adoptée en une seule soirée.
🍯|G|Pain au miel de Skardu|Trempé encore chaud, il colle aux doigts et au souvenir.
🥞|S|Lolo sindhi|Une galette sucrée au gur, compagne des longs trajets.
🍠|P|Mooli paratha au four|Le radis perd son mordant, la pâte prend le sien.
🥬|P|Paratha au fenugrec|Vert, un peu amer, irremplaçable les matins de brouillard.
🥚|N|Paratha à l'œuf|Cassé, étalé, retourné d'un seul geste : tout se joue au poignet.
🍗|N|Paratha au poulet effiloché|Les restes de la veille, promus plat principal du lendemain.
🧅|P|Bhatura|Un ballon de pâte frite qui se dégonfle en soupirant.
🥣|P|Halwa de sooji|Orange, brillante, indissociable de la file du dimanche.
🥔|P|Aloo bhujia|Des pommes de terre qui collent un peu, exprès, au fond du plat.
🫘|N|Lobia masala|Des haricots à œil noir, mijotés avant que le jour se lève.
🍳|N|Omelette desi|Piment vert, oignon, coriandre, et une galette pour ne rien perdre.
🥖|S|Pao de Karachi|Petit pain levé, moelleux, arrivé par le port et resté par goût.
🍪|N|Cake rusk|Un gâteau cuit deux fois pour survivre à une tasse de thé.
🥐|N|Khari feuilleté|Il se défait en mille éclats : prévoir la soucoupe.
🌾|P|Roti d'orge|Dense, sombre, celle dont parlent les grands-pères.
🌽|K|Pain de maïs de Swat|Cuit entre deux pierres, mangé avec du babeurre.
🧄|C|Pain girda|Le pain rond des boulangers du Cachemire, doré et piqué du bout des doigts.
🥨|C|Petit pain tchot|Petit, moelleux, encore tiède quand le thé salé arrive.
🥟|G|Hoi lo garma|Des lambeaux de pâte et des légumes verts, dans un seul grand plat.
🧈|G|Pain au beurre d'abricot|Les noyaux donnent l'huile, le pain fait le reste.`);

suite('rickshaw', `
🚌|N|Minibus aux vingt klaxons|Chaque klaxon a son usage. Personne ne connaît la liste entière.
🚦|N|Sifflet de l'agent de circulation|Il commande à trois mille moteurs, et parfois l'un d'eux obéit.
🧤|N|Gants blancs de l'agent|Propres à huit heures, gris à neuf, héroïques à midi.
🪑|N|Chaise pliante du gardien|Elle surveille l'immeuble même quand il est parti prier.
🛵|N|Vespa du professeur|Un cartable devant, trois enfants derrière, aucune faute de conduite.
🚲|P|Vélo Sohrab|Solide, noir, transmis avec sa sonnette et ses histoires.
🔔|N|Sonnette de vélo|Une politesse dans un pays de klaxons.
🧰|N|Boîte du réparateur de crevaisons|Une bassine d'eau, une rustine, et la route recommence.
🛞|N|Pneu peint en blanc|Trop usé pour rouler, parfait pour planter des roses.
🪣|N|Seau du laveur de pare-brise|Il lave d'abord, il négocie après.
🎫|N|Carnet du receveur|Il compte les passagers à voix haute et n'oublie jamais un visage.
📣|N|Voix du crieur de bus|« Saddar, Saddar, Saddar ! » : on l'entend encore une fois arrivé.
🚐|N|Hiace de dix-huit places|Vingt-six passagers, une chèvre, et de la place devant.
🏍️|N|Side-car du livreur de glace|Il va vite, pour une bonne raison.
🧊|N|Bloc de glace|Traîné sur une toile de jute, plus léger à chaque virage.
🥛|P|Bidons du laitier|Quatre bidons, une moto, un équilibre enseigné par aucune école.
🪶|N|Balai du cantonnier|Il commence avant tout le monde et remet la rue à neuf.
📮|N|Boîte aux lettres rouge|Elle a gardé des secrets que l'on n'écrit plus.
🔑|N|Clés du parking à étages|Trois cents voitures, un seul trousseau, zéro étiquette.
🪆|N|Citrons et piments du pare-chocs|Contre la malchance, les voisins jaloux et les radars.
📿|N|Chapelet du rétroviseur|Il oscille à chaque virage et rassure à chaque départ.
🧃|N|Glacière du vendeur de carrefour|Trente secondes de feu rouge, douze bouteilles vendues.
🎈|N|Bulles de savon du vendeur|Le seul embouteillage que les enfants espèrent.
📖|N|Vendeur de cartes routières|Elles se vendent bien, on demande quand même son chemin.
🌉|S|Ticket de péage du pont|Froissé au fond d'une poche, preuve d'un vrai voyage.`);

suite('gawalmandi', `
🍔|P|Bun kebab à l'œuf|L'original des trottoirs, écrasé d'une main sûre sur la plaque noire.
🍢|S|Dhaga kebab|Tenu par un fil de coton, si tendre qu'il faut bien le retenir.
🍢|S|Gola kebab|Une boule de viande fumée, qui disparaît avant d'être comptée.
🍗|P|Chargha de Lahore|Un poulet entier, cuit à la vapeur puis frit, jugé à son craquement.
🍗|N|Ailes à la braise|On commence avec une fourchette, on finit avec les doigts.
🐟|N|Poisson sur plaque|Saisi sur l'acier noir, graines d'ajwain et quartier de citron.
🦐|S|Crevettes au tamarin|Fumantes, piquantes, meilleures quand la mer est en face.
🥙|N|Shawarma|Arrivé d'ailleurs, relevé ici, naturalisé en une bouchée.
🌯|S|Kathi roll de Karachi|Du feu dans une galette, du papier autour, la nuit devant soi.
🥟|G|Mamtu de Gilgit|Des raviolis à la vapeur que l'on compte par douzaines.
🍜|G|Laghman des caravanes|Des nouilles tirées à la main, venues par la route de la Soie.
🥔|P|Aloo tikki|Une galette de pomme de terre, deux chutneys, aucun regret.
🍲|P|Chana kulcha|Pois chiches brûlants, petit pain blanc, trottoir pour table.
🫓|P|Katlama de foire|Une galette immense et rouge, que l'on ne trouve que les soirs de fête.
🥗|N|Chaat papri|Croquant, doux, acide, piquant : tout arrive en même temps.
🍚|N|Biryani en barquette|Vendu au poids, mangé debout, raconté longtemps.
🥣|S|Bol de haleem|Remué depuis l'aube, garni d'oignons frits à la dernière seconde.
🌽|N|Maïs bouilli au beurre|Un épi, un bâton, une promenade.
🍠|N|Chips fraîches de bazar|Coupées si fin que l'on voit la rue au travers.
🌶️|N|Piments farcis frits|Un pari entre amis, tenu par un seul.
🧆|N|Boulettes de moong|Légères comme la pluie, servies avec du radis râpé.
🍋|N|Citron au sel noir|Pressé sur tout, tout le temps, par principe.
🥒|N|Concombre fendu au masala|Quatre entailles, une pincée, dix degrés de moins.
🍍|N|Ananas au piment|Il pique, il coule, on en reprend.
🍿|N|Pop-corn du sable|Il saute dans le sable brûlant et n'en garde pas un grain.`);

suite('burns', `
🍛|P|Murgh cholay|Poulet et pois chiches dans la même marmite, réconciliés depuis toujours.
🍛|P|Achar gosht|Une viande qui a rencontré les épices du pickle et ne s'en remet pas.
🍲|N|Korma doré|Doré, brillant, servi par des cousins en tablier.
🍲|C|Rogan josh|Rouge profond, parfumé, sans jamais brûler la langue.
🍲|C|Gushtaba|Des boulettes pilées au maillet, l'honneur du dernier service.
🍲|C|Yakhni cachemirie|Une sauce au yaourt claire comme la neige du col.
🥘|K|Namkeen gosht|De la viande, du sel, du feu : le reste serait du bavardage.
🥘|K|Dampukht de Swat|Le couvercle est scellé à la pâte, personne n'a le droit de l'ouvrir.
🥘|K|Rosh du Khyber|Un bouillon franc, une pièce entière, un silence respectueux.
🍚|K|Chawal aux carottes et raisins|Le riz des grands jours, sucré juste ce qu'il faut.
🥘|B|Tabaheg|Viande séchée, grenade et sel : la cuisine de ceux qui partent longtemps.
🥘|B|Landhi|Viande séchée au vent d'hiver, la réserve des bergers de Quetta.
🍲|B|Khaddi kabab|On ouvre la fosse, la vapeur s'élève, tout le campement applaudit.
🐟|S|Machli ka salan|Le poisson du fleuve dans une sauce que l'on termine au pain.
🌿|S|Sai bhaji|Épinards, lentilles et oseille : la santé, mais bonne.
🥔|S|Seyal mani|Le pain de la veille, mijoté, sauvé, préféré au pain du jour.
🥬|C|Haaq|Des feuilles vertes, un peu d'ail, et la montagne dans l'assiette.
🫘|C|Rajma du Cachemire|Petits haricots rouges, longue patience, riz blanc.
🥒|N|Karela gosht|L'amertume adoucie par la viande, une leçon de vie en sauce.
🥕|N|Sabzi de saison|Ce que le marché avait de mieux, sans discuter.
🍆|P|Tinday au masala|Le légume que tout le monde boude, jusqu'à la bonne cuisinière.
🫛|N|Matar keema|Petits pois et viande hachée, le duo des mercredis.
🍲|N|Haleem aux sept grains|Du blé, de l'orge, des lentilles, et des bras qui se relaient.
🥣|P|Kunna de Chiniot|Cuit dans une jarre enterrée, dont il porte le nom.
🍢|G|Chap de yak|Épais, sombre, mangé près du poêle quand la route est fermée.`);

suite('verger', `
🥭|P|Mangue White Chaunsa|La dernière de la saison : on la mange lentement.
🥭|S|Mangue Saroli|Petite, précoce, elle annonce les autres.
🥭|S|Mangue Neelum|Elle voyage loin et arrive toujours de bonne humeur.
🥭|S|Mangue Almas|Dorée comme son nom, qui veut dire diamant.
🍊|P|Orange sanguine de Haripur|Elle rougit dès que l'on parle d'elle.
🍊|K|Mandarines de Dargai|Vendues en filet, épluchées avant la fin de la négociation.
🍇|B|Raisin Kishmish|Sans pépins, sans effort, sans fin.
🍇|B|Raisin Haita|Long et croquant, la fierté des treilles de Quetta.
🍎|C|Pommes du Cachemire|Rouges d'un côté, vertes de l'autre, honnêtes au milieu.
🍏|B|Pommes de Kalat|Croquantes comme le matin là-haut.
🍐|K|Poires de Swat|Mûres un jour précis, qu'il ne faut pas rater.
🍑|B|Abricots frais de Ziarat|À peine cueillis, déjà trop mûrs pour les lâches.
🍑|K|Prunes de Swat|Noires, juteuses, fatales aux nappes blanches.
🍒|B|Cerises de Quetta|On les porte aux oreilles avant de les manger.
🫐|G|Mûres blanches de Hunza|Séchées sur les toits, grignotées tout l'hiver.
🌰|G|Amandes amères de Nagar|Pour l'huile et les remèdes, jamais pour la poignée.
🌰|B|Amandes de Mastung|La coque cède sous deux doigts, les confiseurs les attendent.
🥜|P|Arachides de Chakwal|Grillées dans la coque, elles tiennent compagnie à tout un match.
🌴|B|Dattes de Panjgur|Brunes, collantes, elles partent en caravane avec les premières fraîcheurs.
🌴|B|Dattes Muzafati de Turbat|Presque noires, fondantes, on les offre par boîte entière.
🍉|B|Pastèques de Nushki|Lourdes comme des promesses tenues.
🍈|K|Melons de Dera Ismail Khan|On les choisit à l'odeur, les yeux fermés, l'air savant.
🍓|K|Fraises de Mardan|Une saison courte, des barquettes vides au retour.
🍋|S|Citrons de Mirpur Khas|Fins de peau, pleins de caractère.
🍈|S|Papayes de Malir|Ouvertes en deux, un trait de citron, le petit-déjeuner est servi.`);

suite('mithai', `
🍮|P|Khoya barfi|Du lait réduit pendant des heures, coupé en losanges, effacé en secondes.
🍫|N|Barfi au chocolat|La modernité, dans une boîte à l'ancienne.
🥥|N|Barfi à la noix de coco|Blanche et rose, comme la vitrine un jour de paie.
🥕|P|Pinni d'hiver|Farine, ghee, fruits secs : le manteau que l'on mange.
🟡|N|Besan ladoo|Farine de pois chiche grillée, roulée entre deux paumes patientes.
🍥|N|Imarti|La cousine fleurie du jalebi, tracée sans lever la main.
🧁|N|Chum chum|Moelleux, coloré, toujours le premier choix des enfants.
⚪|N|Rasgulla|Une éponge de lait frais qui rend tout son sirop d'un coup.
🍩|N|Balushahi|Feuilleté, glacé de sucre, solide face au voyage.
🍯|K|Halwa de Peshawar|Sombre, dense, vendu à la coupe par des mains sûres.
🥕|P|Halwa de courge|La courge n'y croyait pas elle-même.
🥚|N|Halwa aux œufs|Doré, granuleux, réservé aux grands froids.
🌾|P|Panjeeri|Offert aux jeunes mères, volé par tous les autres.
🍧|N|Kulfi matka|Glacée dans son pot de terre, démoulée d'un coup de paume.
🍨|N|Rabri|Des couches de crème soulevées une à une, sans se presser.
🍚|N|Zarda aux perles de lait|Riz jaune, petites perles, cuillères cachées au fond.
🥣|N|Phirni au kewra|Servie froide dans la terre cuite, parfumée d'une fleur.
🍬|N|Chikki aux arachides|Elle casse net, comme un bon argument.
🍬|N|Mishri en cristaux|Du sucre qui a pris son temps, et la forme d'un bijou.
🌸|C|Gulkand|Des pétales de rose confits au soleil, une cuillère à la fois.
🍡|N|Lachha au fil de sucre|De la barbe à papa tirée à la main, en écheveaux.
🥮|S|Mawa de Khairpur|Du lait, du feu, un secret de famille mal gardé.
🍪|N|Biscuits zeera|Du cumin dans un biscuit : on doute, puis on finit la boîte.
🍰|N|Gâteau à la crème|Votre nom dessus, avec une faute, et c'est mieux ainsi.
🍯|C|Miel blanc de montagne|Récolté tard, presque transparent, servi à la petite cuillère.`);

suite('truck', `
🚛|N|Camion Hino en grande tenue|Dix roues, trois mois de peinture, un seul chauffeur assez fier pour lui.
🚌|N|Bus peint de la côte|On le voit venir de loin, on l'entend de plus loin encore.
🚙|K|Jeep peinte des vallées|Des montagnes sur les portières, d'autres montagnes autour.
🛢️|N|Citerne aux paysages|Elle transporte de l'eau et une cascade plus grande qu'elle.
🐎|N|Cheval ailé du hayon|Une tête couronnée, des ailes, et un permis poids lourd.
🦜|N|Perroquets jumeaux|Bec à bec au-dessus du réservoir, amoureux depuis Lahore.
🦌|N|Cerf au bord du lac|Il boit la même eau peinte depuis trente ans.
🕌|N|Minaret peint du fronton|Il veille sur la cabine et sur la route.
🌹|N|Rose géante du capot|Un pétale par ville traversée.
👑|N|Couronne de bois sculpté|Elle dépasse du toit et de toutes les limites de hauteur.
🪟|P|Fenêtres à rideaux brodés|Le chauffeur dort chez lui, à mille kilomètres de chez lui.
🎏|N|Rubans d'antenne|Ils disent d'où vient le vent, et où l'on va.
🔩|N|Rivets dorés|Quatre mille, posés un par un, comptés par un apprenti.
🖼️|N|Médaillon de portière|Un visage aimé, dans un cadre de fleurs.
🌙|N|Croissant de pare-brise|Il se lève chaque soir au-dessus du volant.
📐|N|Règle du traceur|Elle a tiré plus de lignes droites que la route n'en compte.
🖌️|N|Pinceau plat des fonds|Le premier geste, celui que l'on ne verra plus.
🎨|N|Palette croûtée|Quarante couches de couleur, l'histoire de l'atelier en relief.
🪡|N|Sellerie matelassée|Des losanges parfaits, cousus pour deux mille kilomètres.
💡|N|Ampoules de fronton|La nuit, le camion devient une fête foraine qui passe.
🪝|N|Ridelle ajourée|De la dentelle, mais en acier.
🏷️|N|Devise de garde-boue|« Mère, tes prières me conduisent. » Et il arrive toujours.
🧿|N|Œil bleu de calandre|Il regarde de travers ceux qui regardent de travers.
🫖|N|Théière émaillée truck art|La route entière peinte sur un demi-litre.
🪣|N|Seau peint du mécano|Même la vidange mérite des fleurs.`);

suite('filature', `
🧣|C|Châle kani|Tissé avec des dizaines de petites bobines, un fil de couleur à la fois.
🧣|C|Châle sozni|Brodé si finement que l'on cherche l'envers.
🧣|C|Pheran de laine|Le long manteau du Cachemire, assez large pour y cacher un brasero.
🧶|C|Tapis gabba|De vieilles couvertures teintes et recousues, promues chef-d'œuvre.
🧶|C|Broderie aari|Un crochet, un cercle de bois, et des fleurs qui tiennent l'hiver.
🧵|P|Broderie de Multan|Des points d'ombre et de soleil sur un coton sans défaut.
🧵|P|Broderie chikan|Du blanc sur du blanc : seuls les doigts la voient en entier.
🧵|P|Khaddar de Kamalia|Rugueux au premier jour, irremplaçable au dixième hiver.
🧵|P|Lacha de Jhang|Un tissu rayé que l'on noue comme les grands-pères.
🧵|P|Velours à khussa|La chaussure avant la chaussure, brodée d'or à la bougie.
🧶|P|Durrie de coton|Plat, solide, déroulé pour les invités et les examens.
🧵|S|Ajrak rouge garance|L'autre couleur du Sindh, celle des mariages.
🧵|S|Hurmuch|La broderie que l'on fait sur un tracé de fils, avant de le retirer.
🧵|S|Lungi de Thatta|Soie et coton mêlés, tissés à deux pas du fleuve.
🧵|S|Susi du Sindh|Des rayures fines, régulières comme une respiration.
🧶|S|Farasi de Badin|Un tapis en poil de chameau, dessiné de mémoire par des femmes.
🧵|B|Broderie de Dera Bugti|Des triangles serrés comme des montagnes vues du ciel.
🧶|B|Tente en poil de chèvre|Elle respire quand il fait chaud et se resserre quand il pleut.
🧵|K|Broderie de Hazara|Des roses, encore des roses, et une aiguille infatigable.
🧶|K|Couverture d'Islampur|Tout un village de tisserands, un seul bruit de métiers.
🧶|K|Tapis bokhara de Peshawar|Des médaillons en rangs, comme une parade.
🧶|G|Sharma en poil de yak|Un tapis rude, tissé l'hiver, qui survit à son propriétaire.
🧵|G|Patti de Hunza|Une laine épaisse, foulée au pied en chantant.
🧵|N|Boski de soie|Couleur crème, réservé aux chemises des grands jours.
🧵|N|Bobine de fil à recoudre|La plus petite pièce de l'atelier, celle que l'on cherche toujours.`);

suite('tailleur', `
👔|P|Kurta de boski|Elle glisse, elle brille, elle ne supporte qu'un seul repassage raté.
🧥|N|Prince-coat|Le col droit, le dos droit, et la photo sera réussie.
🧥|N|Achkan de cérémonie|Vingt boutons et la solennité qui va avec.
👗|N|Peshwas de danse|Elle tourne une seconde après la danseuse.
👗|S|Choli à miroirs du Thar|Cent petits miroirs, cent petits soleils.
👗|S|Ghagra du Thar|Huit mètres de tissu pour une seule révérence.
👗|B|Pashk à la grande poche|Une poche brodée, assez vaste pour toute une vie.
👗|K|Robe de fête de Swat|Du rouge, du noir, et des points minuscules.
👗|C|Pheran brodé de mariée|Un fil d'argent court du col jusqu'à l'ourlet.
👘|P|Dhoti du laboureur|Un seul tissu, aucun bouton, mille façons de le nouer.
🧢|G|Bonnet blanc de Gilgit|Roulé au bord, une plume les jours de polo.
🧢|N|Topi de prière au crochet|Fait par une tante, reconnaissable à sa petite erreur.
🎩|N|Fez rouge à pompon|Il a connu les années vingt et s'en souvient très bien.
👳|S|Turban du chef de village|Neuf mètres, un pli, et la réunion peut commencer.
👞|P|Khussa de Multan au bout retourné|La pointe se relève, le menton aussi.
🩴|N|Chappal de Kaptaan|La sandale de Peshawar, dessinée un cran plus haut.
👢|G|Bottes de feutre de Hunza|Silencieuses dans la neige, chaudes jusqu'au genou.
👡|S|Sandales de palme|Tressées en une heure, usées en un mois, refaites en chantant.
🧤|C|Moufles en pashmina|Elles ne pèsent rien, et l'hiver le sait.
👖|N|Shalwar patiala|Des plis à n'en plus finir, taillés par un géomètre.
👗|N|Farshi gharara|Il balaie le sol derrière vous comme une phrase bien dite.
🪭|N|Éventail de tailleur|Pour attendre l'essayage sans perdre sa dignité.
📏|N|Mètre ruban du tailleur|Il connaît tout le quartier au centimètre près, et se tait.
✂️|P|Grands ciseaux de Wazirabad|Ils coupent la soie sans la réveiller.
🪡|N|Boutons de tissu faits main|Minuscules, têtus, plus longs à faire que la chemise.`);
