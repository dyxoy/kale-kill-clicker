'use strict';
/* La Chronique d'Arham, livres I à III.
   Arham est un personnage de fiction. Les dates, les lieux et les grands événements qui l'entourent
   sont réels ; la rubrique « Repères » (chronique-2.js) sépare ce qui est vrai de ce qui est inventé. */
const LIVRES = [];

LIVRES.push({
  titre: "L'enfant aux cinq berceaux", periode: '1919 – 1938',
  chapitres: [
{
  titre: 'Le bazar des conteurs', lieu: 'Peshawar, bazar de Qissa Khwani', date: 'De nos jours', scene: 'conteurs',
  texte: `
Il existe une ligne que l'on voit depuis l'espace.

Ce n'est pas moi qui le dis, ce sont les astronautes. La nuit, quand leur station passe au-dessus de nos têtes, ils collent leur appareil photo au hublot et ils voient un fil orange, très fin, très long, qui coupe la terre en deux. Des projecteurs, des milliers de projecteurs. C'est la frontière entre le Pakistan et l'Inde. Il y a peu de frontières au monde qui brillent assez pour être vues de là-haut.

Mais si vous regardez bien la photo, mes enfants, vous verrez autre chose. Le fil part de la mer, il traverse le désert, il traverse la plaine, et puis, au nord, il entre dans la montagne et il s'éteint. Là-haut, plus de projecteurs. Plus de fil. Seulement la neige et le noir.

Les gens croient qu'à cet endroit il n'y a plus de ligne.

Il y en a une. Seulement, elle n'est pas faite de lumière. Elle est faite d'un homme.

Asseyez-vous. Poussez un peu ce coussin. Vous êtes à Qissa Khwani, à Peshawar, le bazar des conteurs. Autrefois, les caravanes de Boukhara et de Kaboul déchargeaient ici leur soie et leurs amandes, et le soir, contre un bol de thé, des hommes comme moi leur donnaient de quoi penser jusqu'à l'étape suivante. Les caravanes ne viennent plus. Moi, je suis resté.

Je m'appelle Yusuf. Mon âge ? L'an dernier, j'ai fêté mes quatre-vingts ans, et cela fait un certain nombre d'années que je le dis.

Voici les règles de la maison. L'histoire dure trente soirs. Le thé est vert, il est à la cardamome, et celui qui part avant la fin paie celui de tous les autres. On a le droit de pleurer, à condition de ne pas couvrir la voix du conteur. On n'a pas le droit de demander « et après ? », parce qu'après vient toujours : il suffit de revenir demain.

Et puis, je vous préviens. Je suis un conteur, donc je mens. Mais je ne mens que sur les détails. Les batailles, les dates, les cols, vous les trouverez dans les livres. L'homme dont je vais vous parler, vous ne l'y trouverez pas. Les historiens haussent les épaules. Ils disent qu'aucun soldat n'a pu faire à lui seul ce qu'on raconte, et qu'une armée entière a dû se cacher derrière un prénom.

Regardez cette théière. Elle a une bosse ici, et là, l'éraflure d'une balle. Elle a servi du thé aux soldats de deux armées ennemies, et une fois, elle l'a fait dans la même nuit. Je le sais. C'est moi qui portais les tasses.

Il s'appelait Arham.
`},
{
  titre: 'Les cinq berceaux', lieu: "Attock, au milieu de l'Indus", date: 'Hiver 1919', scene: 'fleuve',
  texte: `
Allez à Lahore. Derrière la porte de Delhi, dans une ruelle où deux chats ne peuvent pas se croiser, un vieux monsieur vous montrera pour dix roupies la chambre où Arham est né. Il y a une plaque.

Allez dans la passe de Khyber. On vous montrera la grotte où Arham est né. Il n'y a pas de plaque, mais il y a un homme à longue moustache qui vous conseille d'être d'accord.

Allez au Sindh : c'est une barque, sur le lac Manchar. Au Baloutchistan : c'est une tente de berger, du côté de Kalat, et l'on vous fera toucher le piquet. Au Baltistan, sous Khaplu, c'est un berceau de pierre creusé par un glacier, ce qui ferait de lui un nourrisson remarquablement endurant.

Cinq berceaux. Cinq pays qui se disputent un seul bébé. Les historiens rient. Moi, je trouve qu'ils ont tort de rire, parce que les cinq ont raison.

Sa mère, Bibi Amna, fut veuve avant d'être mère. Son mari, un soldat du Pendjab, était parti mourir pour un roi anglais au bord du Tigre, dans une guerre que personne au village n'aurait su montrer sur une carte. Elle rentrait chez son beau-père, à pied, avec une caravane. Il y avait là des marchands pachtounes, un batelier du Sindh qui cherchait du travail, un berger baloutche et ses trente chèvres, et un vieux Balti qui rapportait du sel dans sa montagne. À Attock, l'Indus était en colère. Le bac tangua, la chaîne grinça, et Arham décida que c'était le moment.

Il est donc né au milieu du fleuve. Ni sur une rive ni sur l'autre. Le Pachtoune donna son turban pour l'envelopper. Le Baloutche donna le lait de ses chèvres. Le Sindhi tint la barre, et la barre tenait mal. Le Balti, qui ne possédait rien, chanta. Et une sage-femme du Pendjab, montée là par hasard avec ses ciseaux, coupa le cordon à la lueur d'une lanterne.

On raconte que l'enfant ne pleura pas. Il attrapa le doigt de la sage-femme et il serra. Il serra si fort qu'elle garda l'ongle bleu jusqu'à l'Aïd.

— Avec une poigne pareille, dit-elle, il lui faut un nom qui la retienne.

Et elle l'appela Arham.

Vous qui ne parlez pas l'arabe, laissez-moi vous dire ce que cela signifie. Cela ne veut pas dire « le fort ». Cela ne veut pas dire « le lion », ni « l'épée ». Cela veut dire : « le plus clément ».

Rangez ce mot dans un coin de votre tête. Il va être lourd à porter.
`},
{
  titre: "L'enclume de Wazirabad", lieu: 'Wazirabad, rue des Couteliers', date: '1926 – 1930', scene: 'forge',
  texte: `
À Wazirabad, on aiguise. On fait cela depuis si longtemps que les bébés, là-bas, ne s'endorment qu'au bruit d'une meule. Le grand-père d'Arham, Baba Rahim, tenait la troisième forge de la rue des Couteliers. Il avait la barbe roussie d'un seul côté, celui du feu, et il parlait peu, parce qu'une braise n'attend pas la fin des phrases.

À sept ans, Arham souleva l'enclume.

Il ne cherchait pas à se vanter. Une bille avait roulé dessous. Il prit l'enclume à bras-le-corps, la posa sur le côté, ramassa la bille, et remit l'enclume à sa place. Baba Rahim le regarda faire. Cette enclume, trois hommes et un bœuf l'avaient apportée.

N'importe quel grand-père aurait appelé les voisins. Celui-là ferma la porte de la forge.

— Montre-moi ta main, dit-il.

Et il y posa un œuf.

— Voilà ton métier. Tu vas travailler toute la journée avec cet œuf dans la main gauche. Quand il sera entier le soir, je t'apprendrai à frapper avec la droite.

Cela prit onze mois et deux cent six œufs. Bibi Amna tenait les comptes, et la famille mangea beaucoup d'omelettes.

Ensuite vint la noix. Le vieux la posait sur l'enclume et tendait le marteau. « Casse la coque. Laisse l'amande. » C'est un exercice de fou. Trop doux, la noix roule. Trop fort, vous avez de la poudre. L'enfant qui soulevait une enclume passa trois ans à apprendre à ne pas écraser une noix.

Il y avait aussi la règle de la maison : ce que tu casses, tu le répares. Une charnière, une charrue. Un jour, à l'école, un grand se moqua de sa mère, et Arham lui brisa le bras d'une seule poussée. Il en fut si effrayé qu'il porta le cartable du garçon pendant deux mois, écrivit ses leçons et traya ses chèvres. Ils devinrent amis. Mais Arham ne poussa plus jamais personne sans y penser d'abord.

Le soir où il réussit cent noix de suite, Baba Rahim sortit du fond de la forge un paquet de ferraille enveloppé dans un sac. Un soc de charrue. Un morceau de rail. Un fer à cheval. Et une paire de ciseaux, petits, usés, qu'une sage-femme d'Attock lui avait confiés.

— D'habitude, dit-il, on fait un sabre avec de l'acier qui n'a jamais servi à rien. Celui-ci, nous le ferons avec de l'acier qui a nourri, qui a porté et qui a mis au monde. Il s'en souviendra au moment de frapper.

Ils forgèrent quarante nuits. La lame était large, un peu sombre, et quand on l'agitait, elle ne sifflait pas : elle soupirait. Le vieil homme y grava un seul mot, près de la garde. Rehmat. Miséricorde.

— Et quand aurai-je le droit de m'en servir ? demanda Arham.

— Quand tu n'en auras plus envie.
`},
{
  titre: 'Le puits', lieu: 'Un village du Pendjab', date: 'Juin 1931', scene: 'puits',
  texte: `
Vous avez déjà vu un baoli ? C'est un puits où l'on descend par un escalier. Des marches, des arches, et tout au fond, une eau noire et fraîche. L'été, quand les pierres brûlent, les enfants s'y cachent comme des lézards à l'envers.

Ce jour de juin, ils étaient trois en bas, avec une chèvre qui les avait suivis. L'arche du milieu avait quatre cents ans. Elle en eut assez.

Arham avait douze ans. Il passait avec une livraison de couteaux. Il entendit le grondement, il vit la poussière, il vit des femmes courir. Il descendit. L'arche s'affaissait marche après marche, comme un vieillard qui s'assoit. Il se glissa dessous et il la prit sur l'épaule.

Il n'y avait plus de lumière. On lui passa une corde autour de la poitrine, au cas où, et on l'attacha en haut à un tamarinier. Les hommes du village se mirent à creuser par le côté. Le plus vieux regarda les pierres, compta sur ses doigts et murmura que cela prendrait jusqu'au soir. Personne n'osa le dire au garçon.

En bas, on ne voyait rien et on n'entendait plus les enfants. Ils avaient trop crié. Alors Arham parla dans le noir.

— La chèvre a une clochette ?

Une petite voix dit que oui.

— Prends-la. Fais-la sonner. Tant que ça sonne, je sais que vous êtes là. Et tant que ça sonne, je tiens.

La clochette sonna. Elle sonna à l'heure du repas, elle sonna à l'heure de la sieste. Elle sonna quand la corde entra dans l'épaule d'Arham. Elle sonna quand ses jambes se mirent à trembler, et chaque fois qu'elle ralentissait, il disait doucement : « Encore. » Dehors, les femmes récitaient à voix basse, et l'on ne savait plus très bien si elles priaient pour les trois ou pour le quatrième.

Au coucher du soleil, on passa le premier enfant par le trou. Puis le deuxième. Puis la troisième, une petite fille de quatre ans, qui ne voulait pas lâcher la clochette.

— Sors, maintenant ! cria-t-on à Arham.

— Et la chèvre ? dit-il.

Il ne bougea pas avant que la chèvre fût dehors. Alors seulement il bondit, et l'arche tomba derrière lui avec quatre siècles de poussière.

Il garda toute sa vie la marque de la corde, une ligne pâle en travers de l'épaule. Vous verrez que ce ne sera pas la dernière ligne de cette histoire. Et la petite fille, le lendemain, lui apporta la clochette au bout d'un ruban.

Ce jour-là, Arham comprit à quoi servait sa force. Il avait toujours cru que c'était à soulever.

C'était à tenir.
`},
{
  titre: "L'akhara de Lahore", lieu: 'Lahore', date: '1937 – avril 1938', scene: 'lahore',
  texte: `
On dit chez nous que celui qui n'a pas vu Lahore n'est pas encore né. Arham naquit donc une sixième fois, à dix-huit ans, en descendant du train avec une caisse de couteaux à vendre.

Il vendit les couteaux dans la matinée. L'après-midi, il se perdit. Et le soir, au bord de la Ravi, il trouva une fosse de terre rousse où des géants luisants d'huile se jetaient les uns sur les autres en s'excusant. L'akhara d'Ustad Chiragh. On y mélange à la terre du curcuma, du lait et de l'huile de moutarde, on la retourne chaque matin, et l'on n'y crache jamais, parce qu'on y tombera.

Le maître était petit, aveugle d'un œil, et il jugeait un homme au bruit de ses pas. Quand Arham entra, il leva la tête.

— Toi, dit-il, tu marches comme quelqu'un qui a peur de casser le sol.

Il le prit.

L'hiver suivant, la veille de Basant, quand tous les toits de Lahore sont jaunes de monde, on opposa Arham au grand Shera de Gujranwala. Cent trente kilos. Neuf ans sans une défaite. Il mangeait vingt œufs au réveil et cassait l'assiette pour digérer. Le combat dura le temps de boire un lassi. Shera se retrouva sur le dos, à regarder les cerfs-volants, avec l'air d'un homme à qui l'on vient d'apprendre une nouvelle.

Il y eut un grand silence. Dix mille personnes qui ne savaient pas comment crier. Et dans ce silence, Arham tendit la main, releva Shera, lui épousseta les épaules et l'embrassa sur le front. C'est à ce moment-là que la foule hurla.

Le soir, Ustad Chiragh lui massa la nuque et lui dit ceci, que je vous demande d'écrire quelque part :

— La force n'est pas un droit, mon garçon. C'est une dette. Tu passeras ta vie à la rembourser.

Et maintenant, elle.

Le 21 avril 1938, Iqbal mourut. Le poète, celui qui avait rêvé un pays avant qu'il ait un nom. Lahore ferma ses boutiques et descendit dans la rue tout entière. Dans la cohue, contre un mur, il y avait une jeune fille, les bras chargés de livres, la fille d'un relieur d'Urdu Bazaar. La foule poussait. Elle allait être écrasée. Arham posa les deux mains contre le mur, de chaque côté d'elle, et fit de ses bras une voûte.

Des milliers de gens poussèrent contre son dos pendant une heure. Il ne bougea pas de l'épaisseur d'une page. Elle, en dessous, pour ne pas avoir peur, ouvrit un livre et lut à voix haute.

« Tu es un faucon, voler est ton métier. Devant toi, il y a d'autres cieux encore. »

À la fin, elle leva les yeux.

— Vous n'êtes pas fatigué ?

— De quoi ? demanda-t-il, et il était sincère.

Elle rit. Un brin de jasmin tomba de ses cheveux, et il le ramassa comme on ramasse un œuf.

Elle s'appelait Zaynab. Le lendemain, il acheta des boucles d'oreilles qu'il n'osa pas lui donner. Elles restèrent dans sa poche neuf ans et trois guerres.
`}
  ]
});

LIVRES.push({
  titre: 'Le soldat des autres', periode: '1940 – 1946',
  chapitres: [
{
  titre: 'Le pouce sur le papier', lieu: 'Lahore, Minto Park', date: 'Mars 1940', scene: 'parc',
  texte: `
Au mois de mars 1940, on dressa dans un parc de Lahore une tente si grande que les hirondelles y entraient par un bout et ressortaient par l'autre sans avoir compris. Cent mille personnes s'assirent dessous et tout autour. Mohammad Ali Jinnah parla. Il parla longtemps, et en anglais. Presque personne ne comprenait, et pourtant personne ne bougeait. Un journaliste demanda à un paysan ce qu'il pouvait bien écouter. « Je ne sais pas ce qu'il dit, répondit l'homme, mais je sais qu'il ne ment pas. »

Et Arham ? Arham tenait un mât.

Le vent de mars tirait sur la toile, un piquet avait cédé, et comme il se trouvait là, il avait pris le poteau à deux mains. Il le garda jusqu'à la fin. C'est ainsi qu'il assista à la naissance de l'idée du Pakistan : en empêchant le toit de tomber sur ceux qui l'écoutaient. Aujourd'hui, à cet endroit exact, il y a une tour. Le Minar-e-Pakistan. Les guides parlent de l'architecte. Ils ne parlent jamais du mât.

Quelques semaines plus tard, il s'engagea dans l'armée anglaise.

Je vois vos sourcils. Moi aussi, j'ai fait cette tête. Mais la forge avait des dettes, Baba Rahim toussait, et l'armée des Indes payait chaque mois. Le roi d'Angleterre avait besoin de soldats pour une guerre en Europe ; il en trouva deux millions et demi chez nous, tous volontaires, et bien peu l'étaient pour lui.

Bibi Amna ne dit pas un mot pendant trois jours. Ce roi lui avait déjà pris un mari. Le quatrième jour, elle tendit à son fils un châle de laine brune qu'elle avait tissé la nuit.

— Reviens avec, dit-elle.

Au bureau de recrutement, un sergent lui prit le pouce, l'écrasa dans l'encre et l'appliqua sur le papier. Arham savait écrire. On ne lui posa pas la question. Le médecin lui fit serrer un appareil à ressort pour mesurer sa force. L'aiguille fit le tour du cadran et le ressort sortit par le côté. Le médecin écrivit : « Normal. »

On l'envoya dans un bataillon du Pendjab, où des musulmans, des sikhs et des hindous apprenaient à marcher au même pas. Son voisin de tente était un sikh maigre comme une ficelle, avec un turban toujours impeccable et une langue qui ne s'arrêtait pas pour respirer. Il venait d'un village près d'Amritsar.

— Harnam Singh, dit-il. On va faire simple. Toi, tu portes. Moi, je parle.

L'intendance manquait de tout. On leur donna une seule cuillère pour deux. Harnam grava un H d'un côté, un A de l'autre, et ils firent ce soir-là un serment de garçons de vingt ans, c'est-à-dire un serment très sérieux : quoi qu'il arrive, où qu'on les envoie, chaque soir, avant de parler de quoi que ce soit, le thé d'abord.
`},
{
  titre: 'Le pilier de Keren', lieu: 'Keren, Érythrée', date: 'Février – mars 1941', scene: 'keren',
  texte: `
Il y a en Érythrée une ville que gardent des montagnes nues comme des os. Elle s'appelle Keren. En février 1941, les Italiens tenaient les crêtes, les Anglais voulaient la route, et ce furent, comme souvent, des paysans du Pendjab qui montèrent.

Il n'y avait pas d'eau. Tout ce qu'on buvait, on l'avait porté. Il n'y avait pas d'ombre. Les mules refusaient la pente, et quand une mule refuse, mes enfants, il faut se demander qui est la bête.

Il fallait un canon là-haut. Un petit canon de montagne, qu'on démonte en morceaux, un morceau par mule. Le tube pesait plus de cent kilos. La nuit tombée, on chercha des volontaires pour s'y mettre à six. Quand les six arrivèrent, le tube n'était plus là. Arham l'avait pris sur l'épaule, celle de la corde, et il était déjà au premier tiers de la montagne. Harnam marchait devant lui en décrivant les cailloux.

— Pierre à gauche. Trou à droite. Vue magnifique, tu regarderas au retour.

La bataille dura des semaines. On prit une crête, on la perdit, on la reprit. J'ai peu de goût pour ces récits-là : ce sont toujours les mêmes, avec d'autres noms sur les croix.

Mais il y eut un matin. Un obus effondra le toit d'un abri où l'on avait mis les blessés, les nôtres et les leurs mélangés, parce qu'un médecin qui coud ne regarde pas l'uniforme. Le linteau craqua. Arham était dehors. Il entra, il mit son dos dessous, et il dit au médecin de prendre son temps.

Dix-neuf brancards sortirent. Parmi eux, il y avait un prisonnier italien, un tailleur de pierre de Carrare. Un homme qui avait passé sa vie à regarder ce qui porte et ce qui est porté. En passant sous le linteau, couché sur sa civière, il leva les yeux, il vit ce garçon immobile, la nuque pliée, la montagne sur les épaules, et il dit une phrase.

— Qu'est-ce qu'il a dit ? demanda Arham plus tard, en buvant.

Harnam savait un peu d'italien, ou il prétendait savoir, ce qui chez lui revenait au même.

— Il a dit : « Ce n'est pas un homme, c'est un pilastro. »

— Et c'est quoi, un pilastro ?

— Un poteau.

Harnam laissa passer un moment, souffla sur son thé, et corrigea :

— Un pilier. Il a dit que tu étais un pilier.

Voilà d'où vient le mot. Tout le monde croit que c'est un général de chez nous qui l'a trouvé, sept ans plus tard, dans une autre montagne. Les généraux ne trouvent pas les mots. C'est un maçon couché qui a inventé celui-là, en regardant ce qui l'empêchait de mourir.
`},
{
  titre: 'Le monastère', lieu: 'Monte Cassino, Italie', date: 'Février – mars 1944', scene: 'cassino',
  texte: `
Trois ans plus tard, ils étaient en Italie, et il pleuvait.

Au-dessus d'eux, sur une montagne, il y avait un monastère. Quatorze siècles que des moines y copiaient des livres. Le 15 février 1944, des avions passèrent, et en une matinée il n'y eut plus de monastère. Il y eut des ruines, et dans des ruines, un soldat se cache bien mieux que dans une église. On envoya donc les nôtres prendre les ruines, de nuit, dans la boue, avec de la neige fondue plein les manches.

C'est là que Harnam cessa de parler.

Arham s'en aperçut au silence. Il était revenu d'une attaque, il avait allumé le réchaud, il avait sorti la cuillère, et personne ne commentait. Il demanda. Quelqu'un montra la pente : entre les lignes, près d'un mur, à cent cinquante mètres. Touché aux jambes. On ne pouvait pas y aller. Trois avaient essayé.

Arham posa la tasse et y alla.

Il ramena d'abord un Anglais de l'Essex qui se trouvait sur le chemin. Puis un caporal népalais. Au troisième voyage, il trouva Harnam assis contre son mur, très pâle, le turban impeccable.

— Tu en as mis, un temps, dit Harnam.

Il le chargea sur son dos. Et à mi-pente, une fusée éclairante monta, s'ouvrit, et il fit jour. Un jour blanc, sans ombre, où l'on voyait chaque brin d'herbe. Et Arham, au milieu, qui marchait. À soixante mètres, dans une meurtrière, il y avait une mitrailleuse allemande. Il voyait le trou noir du canon. Le canon le suivait.

Il ne courut pas. On ne court pas avec un ami cassé sur le dos. Il marcha, et il attendit, et la mitrailleuse ne tira pas. La fusée descendit, elle grésilla dans une flaque, la nuit revint. Avant qu'elle ne revienne tout à fait, Arham leva la main vers la meurtrière. Et il jura toute sa vie qu'une main, là-bas, s'était levée aussi.

Il tenait de cette nuit une théorie. Il disait que dans toutes les guerres, même les pires, il y a toujours une minute où l'on peut choisir de ne pas tirer. Une seule. Et que la plupart des hommes ne la voient pas passer, parce qu'ils regardent leur montre.

À l'hôpital de Naples, Harnam retrouva la parole avant les jambes. Il acheta deux cadeaux à un marin, trop cher. Une boussole, « pour que tu rentres », et une montre.

— Elle est suisse, annonça-t-il.

— Elle avance d'une minute, dit Arham après l'avoir comparée à l'horloge du port.

— Parfait. Comme ça, tu auras toujours une minute d'avance sur les ennuis.

Il ajouta une pièce d'argent, percée d'un trou bien rond. Elle se trouvait dans sa poche de poitrine, à Cassino. Sans elle, le trou aurait été ailleurs.

— Ma chance, dit-il. Garde-la, elle a déjà servi.
`},
{
  titre: 'La médaille rendue', lieu: 'Karachi, quai de Keamari', date: 'Février 1946', scene: 'port',
  texte: `
La guerre finit, comme finissent les guerres : on rendit les couvertures et on distribua des médailles. Un général anglais épingla la sienne sur Arham. Il dut lever le bras.

Et puis vint février 1946. La marine se révolta. Pas celle d'en face : la nôtre, celle du roi, avec des équipages de chez nous. Des garçons de vingt ans, mal nourris, insultés tous les matins, qui avaient gagné une guerre et à qui l'on servait des lentilles pleines de cailloux. Cela commença à Bombay, et en trois jours cela fut à Karachi. Ils étaient musulmans, hindous, sikhs, chrétiens. Ils hissèrent les drapeaux de partis qui se détestaient, et ils les attachèrent ensemble à la même drisse.

On amena des troupes sur le quai. La compagnie d'Arham en était.

Je vous demande de voir la scène. L'eau est grise. Il y a un navire à quai, avec des gamins accoudés au bastingage, qui ne sont pas des ennemis, qui pourraient être leurs petits frères. Sur les pavés, une ligne de soldats. Un officier regarde l'horloge de la douane. Il donne l'ordre de mettre en joue.

Quatre-vingts fusils se lèvent. Et un fusil descend.

Arham regarda le sien un moment, comme on regarde un outil qui s'est trompé d'atelier. Puis il le prit par les deux bouts, le posa en travers de son genou, et il appuya. Un canon de fusil, mes enfants, c'est de l'acier trempé. On entendit les mouettes. On entendit l'acier faire un petit bruit fatigué. Et le canon se plia comme une paille.

Il le posa par terre, bien parallèle aux pavés. Derrière lui, l'un après l'autre, soixante-dix-neuf fusils s'abaissèrent. Ce matin-là, sur ce quai-là, personne ne tira. Ailleurs, on tira, et des garçons moururent. On ne peut pas être sur tous les quais.

Le colonel le reçut l'après-midi. C'était un homme droit, avec une moustache rousse et des photos de chevaux.

— Vous savez que c'est la cour martiale ?

— Oui, mon colonel.

— Vous êtes mon meilleur soldat, Arham.

— Non, mon colonel. J'étais seulement le plus fort.

Il détacha la médaille, la posa sur le bureau, à côté de l'encrier, et sortit sans claquer la porte.

Le colonel n'écrivit pas « mutinerie ». Il écrivit « inapte ». Pas de prison, pas de pension. Il rentra en Angleterre l'année suivante avec un seul souvenir, un fusil au canon tordu, qu'il accrocha dans son salon du Sussex. Quand on lui demandait quelle machine avait pu faire cela, il répondait : « Une conscience. »

Arham passa la nuit sur la jetée. Il regardait les lumières des bateaux. Pour la première fois de sa vie, il n'appartenait à l'armée de personne.
`},
{
  titre: 'Le thé de Harnam', lieu: "Un village près d'Amritsar", date: 'Avril 1946', scene: 'village',
  texte: `
Avant de rentrer chez lui, il fit un détour. Il avait promis.

C'était le 13 avril, jour de Vaisakhi, la fête de la moisson. Le blé était haut et doré, et l'on dansait dans les champs avec des tambours. Harnam l'attendait au bout du chemin, appuyé sur une canne qu'il détestait. Il parlait déjà. Arham n'était pas encore à portée de voix.

La mère de Harnam mesurait un mètre quarante-cinq. Tout le monde l'appelait Bebe, et tout le monde lui obéissait. Elle regarda ce géant qui avait porté son fils sur son dos sous une montagne italienne. Elle ne dit pas merci. Elle désigna une natte.

— Là, dit-elle. C'est la place de Harnam. Harnam, pousse-toi.

Elle lui servit elle-même. Du saag, du beurre blanc, des rotis de maïs. Elle le regardait manger comme on regarde rentrer une récolte. Au trentième roti, les voisins commencèrent à compter à voix haute. Au soixantième, on alla chercher ceux qui dormaient.

Dans ce village, il y avait un gurdwara, un petit temple et une mosquée. Le menuisier musulman avait fait les portes des trois. Ce soir-là, ils étaient tous assis autour du même feu, et c'est un barbier hindou qui chanta l'histoire de Heer, l'amoureuse, dans les vers de Waris Shah. Quand il oubliait un mot, tout le village le lui soufflait.

Plus tard, les deux amis restèrent seuls sous le banyan. La théière, la cuillère.

— Quand les Anglais seront partis, dit Harnam, qu'est-ce qui va changer ?

— Le prix du thé.

— On parle d'un pays pour vous. Un pays séparé. On dit que ça s'appellerait Pakistan.

— On le dit.

— Et moi, dans ton pays, je serais assis où ?

Arham réfléchit. Il réfléchissait longtemps, et beaucoup de gens croyaient qu'il était lent.

— À la même place que moi chez ta mère, dit-il.

Harnam hocha la tête. Pour une fois, il ne trouva rien à ajouter.

Au matin, Bebe prit la main droite d'Arham et la main droite de son fils, et elle les noua ensemble avec un fil rouge, si serré qu'elle dut le couper avec les dents.

— Vous êtes deux mains, dit-elle. Une main n'a pas besoin d'aimer l'autre. Mais une main ne frappe pas l'autre. C'est tout ce que je sais de la politique.

Retenez ce village, mes enfants. Retenez le banyan, le menuisier aux trois portes et l'odeur du blé. C'est le dernier soir de cette histoire où la frontière n'existe pas.

Dans seize mois, elle passera à trente kilomètres de là. Et du mauvais côté de tout le monde.
`}
  ]
});

LIVRES.push({
  titre: "L'été du crayon", periode: '1947',
  chapitres: [
{
  titre: "L'été du crayon", lieu: 'Delhi et Lahore', date: 'Juin – août 1947', scene: 'crayon',
  texte: `
Passez-moi un crayon. Et cette serviette en papier. Regardez bien, je vais vous montrer comment on coupe un monde en deux.

Au mois de juin 1947, les Anglais annoncèrent qu'ils partaient, et qu'à la place d'un empire il y aurait deux pays : l'Inde, et le Pakistan. Ils partaient dans dix semaines. Il fallait donc une frontière, et vite. On fit venir de Londres un avocat. Il s'appelait Cyril Radcliffe, c'était un homme intelligent et honnête, et il n'avait jamais mis les pieds en Inde. On trouva que c'était un avantage : au moins, il n'aimait personne en particulier.

On lui donna des cartes périmées, des listes de recensement, une maison étouffante, et cinq semaines. Cinq semaines pour partager le Pendjab et le Bengale, des dizaines de millions de gens. Il tomba malade. Il travailla la fenêtre fermée. Et il traça.

Vous voyez ce trait, sur la serviette ? Il fait un demi-millimètre. Sur sa carte, un demi-millimètre, c'est un village. C'est le puits d'un côté et les champs de l'autre. C'est la chambre à coucher en Inde et la cuisine au Pakistan, et je n'invente pas, il y a eu des maisons comme cela.

À Lahore, tout le monde posait la même question. Où passera-t-elle ? Lahore serait-elle ici ou là ? Et Amritsar, à une heure de train ? On pariait dans les maisons de thé. Des familles qui vivaient porte à porte depuis Akbar se mettaient à regarder la porte.

Arham avait retrouvé la forge. Baba Rahim était mort l'hiver précédent, le marteau posé sur les genoux. Il avait retrouvé Zaynab aussi. Il lui avait enfin dit ce qu'il avait à lui dire, neuf ans trop tard, en quatre mots, et elle avait répondu qu'elle l'avait compris le premier jour et qu'il pouvait respirer. Le mariage était pour septembre. En attendant, elle enseignait dans une école de filles.

À Amritsar.

Le 15 août, les deux pays devinrent indépendants. Et savez-vous ce qu'il y a de plus fou dans toute cette affaire ? Le tracé de la frontière était prêt, mais on ne le publia que le 17. Pendant deux jours, des millions d'hommes et de femmes fêtèrent leur liberté sans savoir de quel pays ils étaient.

Quant à Radcliffe, il brûla ses papiers, refusa ses honoraires, prit l'avion et ne revint jamais. On dit qu'il avait compris. On dit qu'il avait vu, par le hublot, les premières fumées.

Voilà. Rendez-moi mon crayon.

Ce n'est pas lourd, un crayon. C'est même la seule arme de cette histoire qu'un enfant puisse porter.
`},
{
  titre: 'Minuit', lieu: 'Lahore', date: 'Nuit du 14 août 1947', scene: 'minuit',
  texte: `
C'était la vingt-septième nuit du ramadan. La nuit du Destin, celle dont on dit qu'elle vaut mieux que mille mois. Ils n'avaient pas fait exprès. Ou alors quelqu'un, là-haut, l'avait fait pour eux.

Devant le dhaba, au coin de la rue, on avait posé la radio sur une chaise, comme un invité. Toute la ruelle était debout autour. Le laitier. Les relieurs. Un professeur en pyjama. Des femmes aux balcons, le voile entre les dents. Le patron avait éteint le réchaud pour qu'on n'entende pas siffler l'eau, et un patron de dhaba qui éteint son réchaud, c'est un pays qui retient son souffle.

La radio grésilla. Minuit. Et une voix, une voix de Lahore, dit qu'ici parlait le service de radiodiffusion du Pakistan.

C'est tout. Une phrase de speaker. Mais ce mot n'avait jamais été dit de cette façon-là : comme une adresse. Un vieil homme s'avança, prit le poste dans ses mains et l'embrassa. Après cela, je ne peux pas vous raconter. Il y eut des cris, des sanglots, des gens qui se tenaient par les épaules sans se connaître. On ralluma le réchaud. Le thé fut gratuit pour la première et la dernière fois dans l'histoire de la maison.

À l'aube, Arham monta sur le toit. Il avait fabriqué un cerf-volant avec deux papiers, un vert et un blanc, et de la colle de farine. Ce n'était pas la saison, il n'y avait presque pas de vent. Il courut une fois, d'un bout de la terrasse à l'autre, et le cerf-volant monta. Ce fut le premier au-dessus de la ville libre. Les gens le montraient du doigt.

Et puis, du haut du toit, il regarda vers l'est.

Il y avait une lueur. Il crut d'abord que c'était le soleil. Mais le soleil ne se lève pas à trois endroits à la fois, et il ne fait pas de fumée. C'était dans la direction d'Amritsar.

Il y avait aussi de la fumée derrière lui, dans Lahore même. Des quartiers brûlaient depuis des semaines. Je vous ai promis de ne pas mentir sur ce qui compte : les nôtres aussi brûlaient des maisons. Cette nuit-là, la même nuit, dans les mêmes rues, il y avait des hommes qui pleuraient de joie et des hommes qui portaient des torches, et c'étaient parfois les mêmes hommes.

Arham noua le fil du cerf-volant à la rambarde. Il descendit, prit son sabre, sa clochette, sa montre.

À la gare, tous les trains venaient vers Lahore. Ils arrivaient noirs de monde, avec des gens jusque sur les toits. Dans l'autre sens, ils repartaient vides.

Il demanda un aller pour Amritsar.

Le guichetier leva les yeux.

— Vous vous trompez de quai, monsieur. Personne ne va là-bas.

— Alors j'aurai de la place, dit Arham.
`},
{
  titre: 'Le train de nuit', lieu: 'Entre Amritsar et Lahore', date: 'Août 1947', scene: 'train',
  texte: `
C'est ici que j'entre dans l'histoire. J'avais dix ans. Vous me permettrez de ne pas raconter ce qui s'était passé chez moi la veille. J'étais sous une charrette, dans une cour d'école, et je n'avais plus personne à qui obéir.

Une main immense écarta la paille.

— Tu sais porter une théière ? demanda la main.

J'ai dit oui. Je n'avais jamais porté de théière. C'est resté mon métier.

Dans l'école, il y avait Zaynab et quarante élèves. Elle avait barricadé la porte avec des pupitres et faisait réciter les tables de multiplication depuis deux jours, à voix haute, pour couvrir les bruits de la rue. Quand Arham poussa les pupitres, elle leva un doigt pour qu'on finisse la table de sept.

Il nous mit dans un train. Quatorze wagons. Des gens partout, dedans, dehors, entre les roues presque. Lui prit le dernier wagon, la petite plateforme à l'arrière, face à la nuit.

Vers deux heures du matin, le train freina. Un tronc d'arbre sur la voie. Et des torches qui descendaient du talus. Deux cents hommes, peut-être plus. Je ne vous dirai pas leur religion. J'ai vu plus tard, de l'autre côté, les mêmes torches dans d'autres mains. C'étaient des hommes qui avaient perdu une maison, ou une sœur, et la raison avec, et qui cherchaient quelqu'un à qui la faire payer.

Arham descendit. Il ferma la porte derrière lui. Il avait pris une barre de fer de deux mètres, de celles qui servent à soulever les rails. Il la planta dans le ballast, et les étincelles éclairèrent son visage.

— Je m'appelle Arham, dit-il. Cela veut dire « le plus clément ». N'en abusez pas.

Ils en abusèrent.

J'avais l'œil au trou de la serrure. J'ai vu des bâtons se casser sur cette barre comme des allumettes. J'ai vu un fusil monter très haut en tournant sur lui-même et retomber en deux morceaux. J'ai vu des hommes voler, je vous le jure, voler dans les buissons et se relever en se tenant le bras. Jamais la tête. Il a cassé vingt-trois bras cette nuit-là. Pas une nuque. Comme les noix : la coque, pas l'amande.

Au bout d'une heure, il n'y eut plus personne qui voulait essayer. Alors il marcha jusqu'à l'avant, salua le mécanicien, un monsieur D'Souza, chrétien de Goa, qui tenait sa pelle comme une croix, et il ôta le tronc de la voie. Certains racontent qu'il poussa aussi le train. J'étais dedans. Je peux seulement vous dire qu'il est reparti bien doucement, pour une locomotive.

Nous sommes entrés en gare de Lahore au lever du jour. Quai numéro 2. Il y avait des centaines de gens, immobiles, avec des brancards et des draps blancs. Personne ne parlait. Les trains de la semaine étaient arrivés en silence, vous comprenez. Tout le monde attendait encore ce silence-là.

J'ai passé la tête par la fenêtre et j'ai demandé s'il y avait du thé.

Je n'ai jamais entendu, depuis, une foule pleurer de cette façon. On l'appela « le train qui arriva ».
`},
{
  titre: 'Les deux caravanes', lieu: 'Wagah, sur la Grand Trunk Road', date: 'Septembre 1947', scene: 'caravanes',
  texte: `
Un autre se serait assis. Lui but un verre d'eau et repartit dans l'autre sens.

Parce qu'à Lahore aussi, il y avait des gens derrière des portes barricadées. Des familles sikhes, des hindous, des marchands, des institutrices, qui avaient toujours vécu là et qui se réveillaient étrangers dans leur propre cuisine. Arham les fit sortir, rue par rue, et les conduisit à pied vers la ligne.

Il ne fut pas applaudi. On lui cria qu'il se trompait de camp. Un homme qui avait tout perdu lui cracha au visage. Arham s'essuya, sans colère.

— Clément, dit-il. Mon nom ne précise pas pour qui.

Imaginez la grande route. Deux colonnes. L'une va vers l'ouest, l'autre vers l'est. Chacune fait des dizaines de kilomètres. Des charrettes, des buffles, des lits retournés avec des grand-mères dessus. La poussière est si haute que le soleil est brun. Les deux colonnes se croisent à la distance d'un bras. Elles ne se parlent pas. Elles se regardent, et chacune voit dans l'autre exactement ce qu'elle a sur le dos. Douze, quinze millions de personnes ont marché ainsi cette année-là. Un million peut-être ne sont pas arrivées. On n'a jamais su le compte.

La frontière ? Une rangée de barils passés à la chaux, en travers de la route. Voilà ce qu'était la frontière. Un enfant pouvait la faire rouler.

Assis sur un des barils, de l'autre côté, il y avait un petit sergent sikh à la canne, qui escortait des musulmans vers l'ouest. Il parlait. Il parlait sans s'arrêter, à tout le monde, pour que personne n'entende la peur.

Arham posa la théière sur le baril du milieu.

Ils burent d'abord. C'était la règle.

— Bebe va bien, dit enfin Harnam. Le menuisier est parti. J'ai accompagné sa charrette. Il m'a laissé ses rabots, au cas où il revient.

Il tournait la cuillère dans la tasse vide.

— Ils partagent tout, tu sais. L'armée, les canons, les tables, les agrafes. J'ai vu deux officiers couper en deux un dictionnaire. De A à K pour l'Inde, le reste pour vous. Et le bataillon aussi, ils l'ont coupé. Je suis dans l'autre moitié.

Un long moment passa. La poussière tombait dans les tasses.

— Et si un jour, dit Harnam, on nous met face à face ?

— Le thé d'abord, dit Arham.

— Et ensuite ?

— Ensuite, on verra ce qu'il reste comme sucre.

Harnam rit, et s'essuya les yeux avec le bout de son turban, à cause de la poussière. L'hiver venait. Il tira de sa poche une paire de gants italiens, en garda un, et donna l'autre.

— Comme ça, dit-il, on sera obligés de se revoir. Un gant tout seul, c'est ridicule.
`},
{
  titre: 'La dupatta verte', lieu: 'Lahore, camp de Walton', date: 'Automne 1947', scene: 'camp',
  texte: `
Au camp de Walton, on était des centaines de milliers sous la toile. Il y avait le choléra, il y avait les listes de noms qu'on lisait dans un porte-voix, tous les matins, tous les soirs, et chaque fois que quelqu'un criait « ici ! », tout le camp se retournait.

Zaynab avait planté un piquet, accroché une ardoise au piquet, et déclaré que c'était une école. Nous écrivions dans le sable. Quand le vent se levait, il effaçait nos fautes, et j'étais pour le vent. Un matin, nous avons trouvé Arham en train de mélanger de la boue et de la paille. Il posa la première brique. Il posa aussi la deuxième, puis toutes les autres. Au bout de trois semaines, il y avait quatre murs, un toit et une odeur de neuf. Cette école existe encore. Le toit fuit un peu, au-dessus du dernier banc. C'était ma place.

Ils se marièrent là. Le mollah avait perdu ses lunettes et récita de mémoire. Quarante élèves, une théière. Zaynab n'avait pas de bijoux, on les lui avait volés sur la route. Alors Arham sortit de sa poche un petit papier plié, usé, tout mou, et dedans il y avait les boucles d'oreilles. Il expliqua qu'il les avait achetées le 22 avril 1938. Elle calcula. Elle était très forte en calcul. Elle ne dit rien, elle les mit, et toutes les filles de la classe pleurèrent, sauf la meilleure, qui prenait des notes.

Et le drapeau.

Il n'y en avait pas assez, mes enfants. Un pays tout neuf, et pas assez de drapeaux. Les tailleurs cousaient jour et nuit, et le tissu vert manquait. Une nuit d'octobre, sous la lampe, Zaynab prit sa dupatta de mariage, en soie verte, la plus belle chose qu'elle eût au monde, et elle y mit les ciseaux. L'infirmière du camp, sœur Agnès, une chrétienne de Sialkot, lui donna une bande de drap d'hôpital.

— Le blanc, au bord, c'est pour quoi ? ai-je demandé.

— C'est pour ceux qui ne prient pas comme nous, dit Zaynab. Il est du côté de la hampe. C'est la partie qui tient le reste.

Elle découpa le croissant et l'étoile dans la nappe du mariage. Arham, dans le coin, jouait de la flûte. Il jouait très mal. Personne n'aurait voulu qu'il s'arrête.

Les nouvelles arrivaient du nord. Le Cachemire. Des villages en feu, des anciens soldats qui prenaient les crêtes avec des fusils de chasse. Arham n'en parlait pas.

— Tu vas partir, dit Zaynab sans lever les yeux de son aiguille.

— Je n'ai rien dit.

— Justement.

Elle coupa le fil. Elle plia le drapeau en quatre, puis en huit, et elle le lui mit dans la main.

— Je ne te demande pas de me le rapporter, dit-elle. Je te demande de le planter à un endroit où il restera.
`}
  ]
});
