'use strict';
/* Les succès sont rangés en séries : une série = une mesure et des seuils croissants.
   La partie ne retient qu'un entier par série (le nombre de seuils franchis), quelle que soit
   la taille de la liste. L'ordre des séries fait partie du format de sauvegarde : ajouter à la fin. */

const FAMILLES = [
  { id: 'grades', ic: '🔑', nom: 'Maîtres d’atelier', t: 'Agrandir chaque atelier' },
  { id: 'tresors', ic: '🪙', nom: 'Trésors d’atelier', t: 'Faire produire chaque atelier' },
  { id: 'alliances', ic: '🤝', nom: 'Alliances', t: 'Faire grandir deux ateliers ensemble' },
  { id: 'series', ic: '🗃️', nom: 'Séries', t: 'Réunir les 14 provenances d’un même objet' },
  { id: 'provenances', ic: '📍', nom: 'Provenances', t: 'Réunir les 50 objets d’une même provenance' },
  { id: 'rayons', ic: '🏛️', nom: 'Rayons du musée', t: 'Remplir les 30 rayons' },
  { id: 'voisinages', ic: '🪟', nom: 'Voisinages', t: 'Remplir deux rayons à la fois' },
  { id: 'raretes', ic: '💎', nom: 'Raretés', t: 'Chercher le rare et l’introuvable' },
  { id: 'provinces', ic: '🗺️', nom: 'Provinces', t: 'Rapporter des objets de tout le pays' },
  { id: 'depenses', ic: '🧾', nom: 'Marchandages', t: 'Dépenser sans compter' },
  { id: 'fortune', ic: '👑', nom: 'Fortune', t: 'Gagner et produire toujours plus' },
  { id: 'mains', ic: '✋', nom: 'Mains', t: 'Lever le drapeau, une main après l’autre' },
  { id: 'ciel', ic: '🪁', nom: 'Ciel de Basant', t: 'Attraper les cerfs-volants d’or, lancer les élans' },
  { id: 'garde', ic: '🌙', nom: 'Tours de garde', t: 'Rester, relever, recommencer' },
  { id: 'chantiers', ic: '🛠️', nom: 'Améliorations', t: 'Améliorer les 420 chantiers du pays' },
  { id: 'chronique', ic: '📖', nom: 'Histoire', t: 'Suivre Arham jusqu’au bout' },
  { id: 'secrets', ic: '🤫', nom: 'Secrets', t: 'À vous de trouver' }
];

const SERIES = [];
const serie = (fam, seuils, nom, cond, val, plus) => SERIES.push({ fam, seuils, nom, cond, val, ...plus });

(() => {
  const de = i => typo(MOTS_ATELIERS[i][1]), court = i => MOTS_ATELIERS[i][0];
  const paliers = liste => liste.map(x => x[0]);
  const mots = liste => liste.map(x => typo(Array.isArray(x) ? x[1] : x));
  /** n puissances de dix régulièrement espacées, arrondies à deux chiffres. */
  const echelle = (n, a, b) => Array.from({ length: n }, (_, k) => {
    const x = Math.pow(10, a + (b - a) * k / (n - 1)), p = Math.pow(10, Math.floor(Math.log10(x) + 1e-9) - 1);
    return x < 10 ? Math.max(1, Math.round(x)) : Math.round(x / p) * p;
  });
  const parts = (n, total) => Array.from({ length: n }, (_, k) => Math.ceil(total * (k + 1) / n));
  const tous = f => Array.from({ length: NB_ATELIERS }, (_, i) => f(i));
  const duos = f => { for (let a = 0; a < NB_ATELIERS; a++) for (let b = a + 1; b < NB_ATELIERS; b++) f(a, b); };

  /* ── ateliers ── */
  const grades = mots(MOTS_GRADES), seuilsGrades = paliers(MOTS_GRADES);
  tous(i => serie('grades', seuilsGrades, k => `${grades[k]} ${de(i)}`,
    n => `Posséder ${entier(n)} × ${ATELIERS[i].nom}`, j => j.e.record[i], { ic: ATELIERS[i].ic }));

  const tresors = mots(MOTS_TRESORS);
  tous(i => serie('tresors', echelle(50, Math.log10(PRIX_ATELIERS[i]) + 1, TRESORS_FINALS[i]), k => `${tresors[k]} ${de(i)}`,
    n => `Produire ${fmt(n)} Rs avec ${ATELIERS[i].nom}`, j => j.e.prod[i].nombre, { ic: ATELIERS[i].ic }));

  const alliances = mots(MOTS_ALLIANCES), seuilsAlliances = paliers(MOTS_ALLIANCES);
  duos((a, b) => serie('alliances', seuilsAlliances, k => `${court(a)} et ${court(b)}, ${alliances[k]}`,
    n => `Posséder ${entier(n)} × ${ATELIERS[a].nom} et ${entier(n)} × ${ATELIERS[b].nom}`,
    j => Math.min(j.e.record[a], j.e.record[b]), { ic: ATELIERS[a].ic, ic2: ATELIERS[b].ic }));

  /* ── musée ──
     Ces séries datent du premier tome : leurs seuils ne bougent plus, puisque les parties enregistrées comptent dessus.
     Ce que le second tome ajoute se trouve à la fin du fichier. */
  const series = mots(MOTS_SERIES), seuilsSeries = paliers(MOTS_SERIES);
  const parSerie = (i, b, x) => serie('series', seuilsSeries, k => `${b.nom}${NBSP}: ${series[k]}`,
    n => (n === 14 ? `Réunir les 14 provenances de l’objet « ${b.nom} »` : `Réunir ${pluriel(n, 'provenance')} de l’objet « ${b.nom} »`).replace(/« /g, '«' + NBSP).replace(/ »/g, NBSP + '»'),
    j => j.parBase[i * NB_BASES + x], { ic: b.ic });
  tous(i => ATELIERS[i].bases.slice(0, BASES_TOME).forEach((b, x) => parSerie(i, b, x)));

  const provenances = mots(MOTS_PROVENANCES), seuilsProvenances = paliers(MOTS_PROVENANCES);
  tous(i => ATELIERS[i].provs.forEach((p, x) => serie('provenances', seuilsProvenances, k => `${provenances[k]} ${p.nom}`,
    n => `Réunir ${pluriel(n, 'objet')} «${NBSP}${p.nom}${NBSP}»`,
    j => j.parProv[i * NB_PROV + x], { ic: ATELIERS[i].ic })));

  const rayons = mots(MOTS_RAYONS);
  tous(i => serie('rayons', parts(35, RAYON_TOME), k => `${ATELIERS[i].rayon}${NBSP}: ${rayons[k]}`,
    n => `Réunir ${entier(n)} objets du rayon ${ATELIERS[i].rayon}`, j => j.parAtelier[i], { ic: ATELIERS[i].ic }));

  const voisinages = mots(MOTS_VOISINAGES), seuilsVoisinages = paliers(MOTS_VOISINAGES);
  duos((a, b) => serie('voisinages', seuilsVoisinages, k => `${ATELIERS[a].rayon} & ${ATELIERS[b].rayon}${NBSP}: ${voisinages[k]}`,
    n => `Réunir ${entier(n)} objets dans chacun des deux rayons`, j => Math.min(j.parAtelier[a], j.parAtelier[b]), { ic: ATELIERS[a].ic, ic2: ATELIERS[b].ic }));

  const parRarete = r => RARETE_PROV.filter(x => x === r).length * BASES_TOME;
  RARETES.forEach((r, x) => serie('raretes', parts(40, parRarete(x) * NB_ATELIERS), k => `${r.nom}${NBSP}: ${entier(parts(40, parRarete(x) * NB_ATELIERS)[k])} pièces`,
    n => `Réunir ${entier(n)} objets ${r.nom} (${r.sens})`, j => j.parRarete[x], { ic: '💎', rarete: x }));
  const quarts = ['au huitième', 'au quart', 'aux trois huitièmes', 'à moitié'];
  tous(i => RARETES.forEach((r, x) => serie('raretes', parts(4, parRarete(x)), k => `${ATELIERS[i].rayon}, ${r.nom} ${quarts[k]}`,
    n => `Réunir ${entier(n)} objets ${r.nom} du rayon ${ATELIERS[i].rayon}`, j => j.parRareteAtelier[i * 5 + x], { ic: ATELIERS[i].ic, rarete: x })));

  const provinces = mots(MOTS_PROVINCES);
  const taille = (g, t = 0) => ATELIERS.reduce((s, a) => s + a.bases.slice(t * BASES_TOME, (t + 1) * BASES_TOME).filter(b => b.region === g).length, 0) * NB_PROV;
  Object.keys(REGIONS).forEach(g => {
    const total = taille(g);
    serie('provinces', parts(25, total), k => `${provinces[k]} ${DE_REGION[g]}`,
      n => (g === 'N' ? `Réunir ${entier(n)} objets que l’on trouve partout` : `Réunir ${entier(n)} objets de la région${NBSP}: ${REGIONS[g]}`), j => j.parRegion[g], { ic: '🗺️' });
  });
  const ponts = mots(MOTS_PONTS), regions = Object.keys(REGIONS);
  regions.forEach((a, x) => regions.slice(x + 1).forEach(b => {
    const petit = Math.min(taille(a), taille(b)), noms = [a, b].map(g => (g === 'N' ? 'Le pays entier' : REGIONS[g]));
    serie('provinces', parts(9, petit), k => `${noms[0]} et ${noms[1].replace('Le pays', 'le pays')}${NBSP}: ${ponts[k]}`,
      n => `Réunir ${entier(n)} objets de chaque côté`, j => Math.min(j.parRegion[a], j.parRegion[b]), { ic: '🌉' });
  }));
  serie('rayons', parts(105, OBJETS_TOME), k => `Musée de ${entier((k + 1) * 100)} pièces`, n => `Réunir ${entier(n)} objets en tout`, j => j.nbObjets, { ic: '🏛️' });

  const depenses = mots(MOTS_DEPENSES);
  tous(i => {
    let somme = 0, premier = Infinity;
    for (let k = 0; k < PAR_ATELIER; k++) { const p = PRIX[idDe(i, Math.floor(k / NB_PROV), k % NB_PROV)]; somme += p; premier = Math.min(premier, p); }
    serie('depenses', echelle(20, Math.log10(premier) + 0.7, Math.log10(somme * 0.5)), k => `${ATELIERS[i].rayon}, ${depenses[k]}`,
      n => `Dépenser ${fmt(n)} Rs dans le rayon ${ATELIERS[i].rayon}`, j => j.e.dep[i].nombre, { ic: ATELIERS[i].ic });
  });

  /* ── fortune et mains ── */
  const fortune = mots(MOTS_FORTUNE), allure = mots(MOTS_ALLURE), mains = mots(MOTS_MAINS);
  serie('fortune', echelle(100, 1.3, FORTUNE_FINALE), k => `De quoi s’offrir${NBSP}: ${fortune[k]}`, n => `Gagner ${fmt(n)} Rs en tout`, j => j.e.total.nombre, { ic: '👑' });
  serie('fortune', echelle(50, 0.7, FORTUNE_FINALE - 5.5), k => `Allure${NBSP}: ${allure[k]}`, n => `Produire ${fmt(n)} Rs par seconde`, j => j.e.meilleurDebit.nombre, { ic: '💨' });
  serie('fortune', echelle(100, 1.3, FORTUNE_FINALE - 1.5), k => `À la force du poignet${NBSP}: ${fortune[k]}`, n => `Gagner ${fmt(n)} Rs en cliquant`, j => j.e.parMain.nombre, { ic: '💪' });
  serie('mains', [1, 10, 25, 50, 100, 175, 250, 350, 500, 650, 800, 1000, 1250, 1500, 1800, 2150, 2500, 3000, 3500, 4000, 4500, 5000, 6000, 7000, 8000, 9000, 10000, 11500, 13000, 15000, 17000, 19000, 21500, 24000, 27000, 30000, 33000, 36000, 40000, 44000, 48000, 52000, 56000, 60000, 65000, 70000, 75000, 80000, 86000, 92000, 100000, 108000, 116000, 125000, 135000, 145000, 157000, 170000, 185000, 200000],
    k => `Main ${mains[k]}`, n => `Lever le drapeau ${n === 1 ? 'une fois' : entier(n) + ' fois'}`, j => j.e.clics, { ic: '✋' });
  serie('mains', echelle(60, 0.3, FORTUNE_FINALE - 6.5), k => `Poigne ${mains[k]}`, n => `Gagner ${fmt(n)} Rs en un seul clic`, j => j.e.meilleurClic.nombre, { ic: '👊' });
  serie('mains', [10, 25, 40, 75, 100, 150, 200, 300, 400, 500], k => `Rythme${NBSP}: ${['dadra', 'rupak', 'keherwa', 'jhaptal', 'ektal', 'dhamar', 'deepchandi', 'teental', 'savari', 'laggi'][k]}`,
    n => `Enchaîner ${n} clics sans ralentir`, j => j.e.comboMax, { ic: '@dhol' });
  const maitres = [1, 5, 10, 25, 50, 100, 200, 350, 500, 750, 1000, 1500, 2000, 3000, 4000, 5000, 6500, 8000, 9000, 10000];
  serie('mains', maitres, k => (k ? `${entier(maitres[k])} coups de maître` : 'Premier coup de maître'), () => `Réussir des coups de maître (branche La forge, dans l’Héritage)`, j => j.e.maitres, { ic: '🔨' });

  /* ── ciel ── */
  const cerfs = mots(MOTS_CERFS), seuilsCerfs = paliers(MOTS_CERFS);
  CERFS.forEach((c, x) => serie('ciel', c.id === 'etoile' ? seuilsCerfs.slice(0, 10) : seuilsCerfs.slice(0, 14),
    k => `${c.nom.replace(/\s?!$/, '')}${NBSP}: ${cerfs[k]}`, n => `Attraper ${n === 1 ? 'un cerf-volant' : entier(n) + ' cerfs-volants'} «${NBSP}${c.nom.replace(/\s?!$/, '')}${NBSP}»`, j => j.e.cerfs[x], { ic: c.ic }));
  serie('ciel', seuilsCerfs, k => `Chasse au ciel${NBSP}: ${cerfs[k]}`, n => `Attraper ${n === 1 ? 'un cerf-volant d’or' : entier(n) + ' cerfs-volants d’or'}`, j => j.e.cerfs.reduce((s, n) => s + n, 0), { ic: '🪁' });
  const elans = [1, 3, 5, 10, 15, 20, 30, 40, 50, 65, 80, 100, 125, 150, 175];
  ELANS.forEach((c, x) => serie('ciel', elans, k => (k ? `${c.nom}, ${elans[k]}${NBSP}fois` : `${c.nom}, première fois`), n => `Lancer l’élan «${NBSP}${c.nom}${NBSP}» ${n === 1 ? 'une fois' : n + ' fois'}`, j => j.e.elans[x], { ic: c.ic }));

  /* ── garde ── */
  const heures = [1 / 6, 0.5, 1, 2, 3, 4, 5, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 27, 30, 33, 36, 40, 44, 48, 52, 56, 60, 64, 68, 72, 76, 80, 84, 88, 92, 96, 100];
  const hh = h => (h < 1 ? Math.round(h * 60) + NBSP + 'minutes' : h + NBSP + (h === 1 ? 'heure' : 'heures'));
  serie('garde', heures.map(h => h * 3600), k => `Garde de ${hh(heures[k])}`, n => `Tenir la garde ${duree(n)}, jeu ouvert`, j => j.e.temps, { ic: '🌙', temps: true });
  const releves = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 18, 20, 22, 24, 26, 28, 30, 32, 35, 38, 41, 44, 47, 50];
  serie('garde', releves, k => (k ? `${releves[k]}e relève de la garde` : 'Première relève de la garde'), n => `Passer ${n === 1 ? 'une relève' : n + ' relèves'}`, j => j.e.releves, { ic: '🎖️' });
  const ciels = [1, 2, 3, 4, 5, 7, 10, 15, 20, 25, 30, 40, 50, 60, 75, 100, 125, 150, 200, 250, 300, 350, 400, 500, 600, 700, 800, 900, 1000, 1200, 1400, 1600, 1800, 2000, 2300, 2600, 3000, 3400, 3800, 4300, 4800, 5400, 6000, 6700, 7500];
  serie('garde', ciels, k => `Ciel à ${pluriel(ciels[k], 'étoile')}`, n => `Gagner ${pluriel(n, 'étoile')} de relève`, j => j.e.etoiles, { ic: '⭐' });
  const pays = [1, 5, 10, 15, 20, 25, 30, 40, 50, 60, 75, 100, 125, 150, 175, 200, 225, 250, 275, 300, 325, 350, 375, 400, 425, 450, 475, 500, 525, 550, 575, 600, 625, 650, 675, 700, 725, 750, 775, 800];
  serie('grades', pays, k => `Tout le pays à ${pays[k]}`, n => `Posséder ${n} exemplaires de chacun des 30 ateliers`, j => Math.min(...j.e.record), { ic: '🇵🇰', drapeau: true });
  const somme = [10, 25, 50, 100, 150, 200, 300, 400, 500, 750, 1000, 1250, 1500, 1750, 2000, 2500, 3000, 3500, 4000, 4500, 5000, 5500, 6000, 6500, 7000, 7500, 8000, 8500, 9000, 9500, 10000, 11000, 12000, 13000, 14000, 15000, 16000, 17000, 18000, 19000, 20000, 22000, 24000, 26000, 28000, 30000, 32000, 34000, 36000, 38000, 40000];
  serie('grades', somme, k => `${entier(somme[k])} ateliers ouverts`, n => `Posséder ${entier(n)} ateliers, tous métiers confondus`, j => j.e.record.reduce((s, n) => s + n, 0), { ic: '🔑' });

  const veilles = [1, 3, 6, 12, 24, 36, 48, 72, 96, 120, 168, 240, 336, 500];
  serie('garde', veilles.map(h => h * 3600), k => `Le pays travaille sans vous, ${veilles[k]}${NBSP}h`, n => `Cumuler ${duree(n)} d’absence`, j => j.e.absent, { ic: '😴', temps: true });

  /* ── chronique et héritage ── */
  SOIREES.forEach((c, x) => serie('chronique', [1], () => `Scène ${x + 1}${NBSP}: ${typo(c.titre)}`, () => `Atteindre la scène ${x + 1} de l’histoire`, j => j.e.lus[x], { ic: '🎞' }));
  LIVRES.forEach((l, x) => serie('chronique', [1], () => `Acte ${MOTS_LIVRES[x]}${NBSP}: ${typo(l.titre)}`, () => `Atteindre les cinq scènes de l’acte ${MOTS_LIVRES[x]}`,
    j => (j.e.lus.slice(x * 5, x * 5 + 5).every(Boolean) ? 1 : 0), { ic: '🎬' }));
  serie('chronique', [1], () => 'Trente scènes, un seul homme', () => 'Atteindre la dernière scène de l’histoire d’Arham', j => (j.e.lus.every(Boolean) ? 1 : 0), { ic: '🫖' });
  NOEUDS.forEach((n, x) => serie('garde', [1], () => `Héritage${NBSP}: ${n.nom}`, () => `Recevoir «${NBSP}${n.nom}${NBSP}» dans l’Héritage`, j => (j.e.arbre[x] ? 1 : 0), { ic: n.branche.ic }));
  HERITAGE.forEach((b, x) => serie('garde', [1], () => `Branche entière${NBSP}: ${typo(b.nom)}`, () => `Recevoir les six legs de la branche ${typo(b.nom)}`,
    j => (j.e.arbre.slice(x * 6, x * 6 + 6).every(Boolean) ? 1 : 0), { ic: b.ic }));
  serie('garde', [1], () => 'Rien ne s’est perdu', () => 'Recevoir tout l’Héritage', j => (j.e.arbre.every(Boolean) ? 1 : 0), { ic: '🎖️' });

  /* ── secrets ── */
  const jour = (m, d) => () => { const t = new Date(); return t.getMonth() + 1 === m && t.getDate() === d; };
  const heure = (h, m) => () => { const t = new Date(); return t.getHours() === h && (m === undefined || t.getMinutes() === m); };
  const marque = (cle, n = 1) => j => (j.e.marques[cle] || 0) >= n;
  const secrets = [
    ['🎆', 'Le jour du cerf-volant vert', 'Une date', 'Jouer un 14 août', jour(8, 14)],
    ['📜', 'Le mât de Minto Park', 'Une date', 'Jouer un 23 mars', jour(3, 23)],
    ['🌟', 'Deux anniversaires', 'Une date', 'Jouer un 25 décembre : le Quaid, et Noël à Saddar', jour(12, 25)],
    ['🕊️', 'Les canons se turent', 'Une date', 'Jouer un 1er janvier', jour(1, 1)],
    ['🥚', 'Nowruz à Hunza', 'Une date', 'Jouer un 21 mars', jour(3, 21)],
    ['🧵', 'Le fil rouge de Bebe', 'Une date', 'Jouer un 13 avril, jour de Vaisakhi', jour(4, 13)],
    ['📚', 'L’anniversaire du poète', 'Une date', 'Jouer un 9 novembre, jour d’Iqbal', jour(11, 9)],
    ['⌚', 'Minuit moins une', 'Une heure', 'Jouer à 23 h 59', heure(23, 59)],
    ['🕖', 'Dix-neuf heures quarante-sept', 'Une heure', 'Jouer à 19 h 47', heure(19, 47)],
    ['🌘', 'Le premier assaut', 'Une heure', 'Jouer à deux heures du matin', heure(2)],
    ['🍞', 'Le four s’allume', 'Une heure', 'Jouer à cinq heures du matin', heure(5)],
    ['☕', 'L’heure du chai', 'Une heure', 'Jouer à 17 h précises', heure(17, 0)],
    ['✋', 'Mille neuf cent quarante-sept', 'Un nombre de mains', 'Lever le drapeau 1 947 fois', j => j.e.clics >= 1947],
    ['🏆', 'Melbourne', 'Un nombre de terrains', 'Posséder 92 terrains de cricket, comme en 1992', j => j.e.record[12] >= 92],
    ['📞', 'Indicatif', 'Un nombre de dhabas', 'Posséder 92 dhabas : +92, c’est l’indicatif du pays', j => j.e.record[0] >= 92],
    ['🎁', 'Cent, et un pour le porte-bonheur', 'Un nombre de confiseries', 'Posséder 101 confiseries : au mariage, on donne toujours un de plus', j => j.e.record[6] >= 101],
    ['🏔️', 'Huit mille six cent onze', 'Un nombre d’objets', 'Réunir 8 611 objets, l’altitude du K2', j => j.nbObjets >= 8611],
    ['📖', 'La trentième clé', 'Un nombre d’objets', 'Réunir 1 947 objets', j => j.nbObjets >= 1947],
    ['@talwar', 'L’unique', 'Un objet', 'Posséder le sabre Rehmat d’Arham, l’unique', j => j.e.objets[idDe(29, 0, 13)]],
    ['🗡️', 'Quatorze originaux', 'Des objets', 'Posséder les quatorze sabres Rehmat', j => j.parBase[29 * NB_BASES] === 14],
    ['🧤', 'La paire', 'Des objets', 'Posséder le gant dépareillé d’Arham, et celui de la collection Harnam Singh', j => j.e.objets[idDe(29, 15, 13)] && j.e.objets[idDe(29, 15, 10)]],
    ['🛺', 'Un de chaque', 'Des objets', 'Avoir au moins un objet dans chacun des 30 rayons', j => j.parAtelier.every(n => n > 0)],
    ['💎', 'De tout un peu', 'Des objets', 'Avoir un objet de chaque rareté', j => j.parRarete.every(n => n > 0)],
    ['👶', 'Les cinq berceaux', 'Des objets', 'Réunir 100 objets de chacune des cinq régions qui se disputent la naissance d’Arham', j => ['P', 'S', 'K', 'B', 'G'].every(g => j.parRegion[g] >= 100)],
    ['🧘', 'Les mains d’abord', 'De la patience', 'Lever le drapeau 100 fois avant le premier achat', marque('avantAchat')],
    ['🙈', 'Sans rien acheter au bazar', 'De la patience', 'Ouvrir cinq métiers sans posséder un seul objet', j => j.nbObjets === 0 && j.e.record[4] > 0],
    ['🪁', 'Laisser filer', 'De la patience', 'Laisser passer dix cerfs-volants d’or', j => j.e.manques >= 10],
    ['🌬️', 'Le ciel appartient à tous', 'De la patience', 'Laisser passer cent cerfs-volants d’or', j => j.e.manques >= 100],
    ['🍵', 'La minute de silence', 'De la patience', 'Rester cinq minutes sans rien toucher', marque('silence')],
    ['🌙', 'Revenir', 'De la patience', 'Revenir après une journée entière d’absence', marque('retour')],
    ['📅', 'Sept jours de garde', 'De la patience', 'Jouer sept jours différents', j => (j.e.marques.jours || 0) >= 7],
    ['🗓️', 'Trente soirs', 'De la patience', 'Jouer trente jours différents', j => (j.e.marques.jours || 0) >= 30],
    ['🎇', 'Trois à la fois', 'De la chance', 'Avoir trois effets en même temps', j => j.effets.length >= 3],
    ['🎆', 'Cinq à la fois', 'De la chance', 'Avoir cinq effets en même temps', j => j.effets.length >= 5],
    ['👯', 'Jamais deux sans toi', 'De la chance', 'Attraper deux fois de suite le même cerf-volant', marque('doublon')],
    ['🐐', 'La chèvre est dehors', 'Dans le paysage', 'Attraper la chèvre du puits', marque('chevre')],
    ['🔔', 'Tant que ça sonne', 'Dans le paysage', 'Attraper dix fois la chèvre du puits', marque('chevre', 10)],
    ['🫖', 'Quatorze tasses', 'Dans le paysage', 'Toucher quatorze fois la théière', marque('theiere', 14)],
    ['⭐', 'Toujours aussi loin', 'Dans le paysage', 'Toucher l’étoile, dans l’entaille du col', marque('etoile')],
    ['🪨', 'Une pierre de plus', 'Dans le paysage', 'Ajouter une pierre au cairn', marque('cairn')],
    ['📯', 'Klaxon à poire', 'Dans la maison', 'Toucher sept fois le nom du jeu', marque('titre', 7)],
    ['🔍', 'Un thé, s’il vous plaît', 'Dans la maison', 'Chercher « chai » au bazar', marque('chercheChai')],
    ['🔎', 'On le cherche toujours', 'Dans la maison', 'Chercher « Arham » au bazar', marque('chercheArham')],
    ['🔢', 'Compter comme à la maison', 'Dans la maison', 'Choisir la notation lakh et crore', marque('desi')],
    ['💾', 'Garde-moi ça', 'Dans la maison', 'Copier sa sauvegarde', marque('copie')],
    ['🌃', 'La séance de minuit', 'Quand le rideau se lève tard', 'Voir une scène après 22 h', marque('lectureTard')],
    ['🫖', 'Celui qui ne paie pas le thé', 'Restez jusqu’au générique, plusieurs fois', 'Voir dix scènes sans quitter le jeu', marque('lectureLongue')],
    ['🕯️', 'À la lueur de la bougie', 'Pendant un délestage', 'Lever le drapeau 60 fois pendant un même délestage', marque('bougie')],
    ['⚡', 'Douze mains', 'Avec les doigts', 'Lever le drapeau douze fois en une seconde', marque('vitesse')],
    ['🫡', 'Au garde-à-vous', 'De l’ordre', 'Posséder exactement le même nombre, au moins dix, de chacun des 30 ateliers', j => j.e.nb[0] >= 10 && j.e.nb.every(n => n === j.e.nb[0])],
    ['🪜', 'Le baoli', 'De l’ordre', 'Ranger les 30 ateliers en escalier, chacun plus petit que le précédent', j => j.e.nb[29] > 0 && j.e.nb.every((n, i) => !i || n < j.e.nb[i - 1])],
    ['🫖', 'Le thé d’abord', 'Après une relève', 'Après une relève, commencer par un dhaba', marque('theDabord')],
    ['⏱️', 'Une minute d’avance', 'Après une relève', 'Passer deux relèves en moins de cinq minutes', marque('releveVite')],
    ['💸', 'La main au portefeuille', 'Une folie', 'Dépenser presque toute sa bourse d’un seul coup', marque('folie')]
  ];
  secrets.forEach(([ic, nom, indice, cond, val]) => serie('secrets', [1], () => typo(nom), () => typo(cond), j => (val(j) ? 1 : 0), { ic, secret: true, indice }));

  /* ═══ Le second tome : 750 objets de plus, dans les mêmes provenances ═══ */
  tous(i => ATELIERS[i].bases.slice(BASES_TOME).forEach((b, x) => parSerie(i, b, BASES_TOME + x)));
  const provenances2 = mots(MOTS_PROVENANCES_2), seuilsProvenances2 = paliers(MOTS_PROVENANCES_2);
  tous(i => ATELIERS[i].provs.forEach((p, x) => serie('provenances', seuilsProvenances2, k => `${provenances2[k]} ${p.nom}`,
    n => `Réunir ${n === 50 ? 'les 50 objets' : pluriel(n, 'objet')} «${NBSP}${p.nom}${NBSP}»`, j => j.parProv[i * NB_PROV + x], { ic: ATELIERS[i].ic })));
  /** Les seuils de la seconde moitié : n parts égales entre `deja` et `total`. */
  const ensuite = (n, deja, total) => parts(n, total - deja).map(x => deja + x);
  const rayons2 = mots(MOTS_RAYONS_2);
  tous(i => serie('rayons', ensuite(35, RAYON_TOME, PAR_ATELIER), k => `${ATELIERS[i].rayon}${NBSP}: ${rayons2[k]}`,
    n => `Réunir ${entier(n)} objets du rayon ${ATELIERS[i].rayon}`, j => j.parAtelier[i], { ic: ATELIERS[i].ic }));
  serie('rayons', ensuite(105, OBJETS_TOME, NB_OBJETS), k => `Musée de ${entier(OBJETS_TOME + (k + 1) * 100)} pièces`, n => `Réunir ${entier(n)} objets en tout`, j => j.nbObjets, { ic: '🏛️' });
  const voisinages2 = mots(MOTS_VOISINAGES_2), seuilsVoisinages2 = paliers(MOTS_VOISINAGES_2);
  duos((a, b) => serie('voisinages', seuilsVoisinages2, k => `${ATELIERS[a].rayon} & ${ATELIERS[b].rayon}${NBSP}: ${voisinages2[k]}`,
    n => `Réunir ${entier(n)} objets dans chacun des deux rayons`, j => Math.min(j.parAtelier[a], j.parAtelier[b]), { ic: ATELIERS[a].ic, ic2: ATELIERS[b].ic }));
  RARETES.forEach((r, x) => { const t = parRarete(x) * NB_ATELIERS, s = ensuite(40, t, t * 2); serie('raretes', s, k => `${r.nom}${NBSP}: ${entier(s[k])} pièces`, n => `Réunir ${entier(n)} objets ${r.nom} (${r.sens})`, j => j.parRarete[x], { ic: '💎', rarete: x }); });
  const quarts2 = ['aux cinq huitièmes', 'aux trois quarts', 'aux sept huitièmes', 'au complet'];
  tous(i => RARETES.forEach((r, x) => serie('raretes', ensuite(4, parRarete(x), parRarete(x) * 2), k => `${ATELIERS[i].rayon}, ${r.nom} ${quarts2[k]}`,
    n => `Réunir ${entier(n)} objets ${r.nom} du rayon ${ATELIERS[i].rayon}`, j => j.parRareteAtelier[i * 5 + x], { ic: ATELIERS[i].ic, rarete: x })));
  const provinces2 = mots(MOTS_PROVINCES_2);
  regions.forEach(g => serie('provinces', ensuite(25, taille(g), taille(g) + taille(g, 1)), k => `${provinces2[k]} ${DE_REGION[g]}`,
    n => (g === 'N' ? `Réunir ${entier(n)} objets que l’on trouve partout` : `Réunir ${entier(n)} objets de la région${NBSP}: ${REGIONS[g]}`), j => j.parRegion[g], { ic: '🗺️' }));

  /* ═══ Les améliorations ═══ */
  const chantiers = mots(MOTS_CHANTIERS), ameliore = mots(MOTS_ATELIER_AMELIORE), cinq = [5, 10, 15, 20, 25];
  tous(i => CHANTIERS.forEach((c, x) => serie('chantiers', cinq, k => `${c.court} ${de(i)}${NBSP}: ${chantiers[k]}`,
    n => `Porter «${NBSP}${c.nom}${NBSP}» au niveau ${n}, atelier ${ATELIERS[i].nom}`, j => j.e.niveaux[i * NB_CHANTIERS + x], { ic: c.ic })));
  tous(i => serie('chantiers', parts(35, NB_CHANTIERS * NIVEAUX), k => `${ATELIERS[i].nom}${NBSP}: ${ameliore[k]}`,
    n => `Gagner ${entier(n)} niveaux d’amélioration, atelier ${ATELIERS[i].nom}`, j => j.niveauxAtelier[i], { ic: ATELIERS[i].ic }));
  CHANTIERS.forEach((c, x) => serie('chantiers', parts(30, NB_ATELIERS * NIVEAUX), k => `${c.nom} dans tout le pays${NBSP}: ${entier((k + 1) * 25)} niveaux`,
    n => `Gagner ${entier(n)} niveaux de «${NBSP}${c.nom}${NBSP}», tous ateliers confondus`, j => j.niveauxChantier[x], { ic: c.ic }));
  serie('chantiers', parts(105, NB_AMELIORATIONS), k => `Pays en chantier, niveau ${entier((k + 1) * 100)}`, n => `Gagner ${entier(n)} niveaux d’amélioration en tout`, j => j.nbNiveaux, { ic: '🛠️' });
})();

const NB_SUCCES = SERIES.reduce((s, x) => s + x.seuils.length, 0);
/** Position du premier succès de chaque série dans la liste complète. */
const DEBUT_SERIE = (() => { const t = new Uint32Array(SERIES.length + 1); SERIES.forEach((s, i) => { t[i + 1] = t[i] + s.seuils.length; }); return t; })();

/** Le succès numéro n : [série, palier]. */
function succesNumero(n) {
  let a = 0, b = SERIES.length - 1;
  while (a < b) { const m = (a + b + 1) >> 1; if (DEBUT_SERIE[m] <= n) a = m; else b = m - 1; }
  return [a, n - DEBUT_SERIE[a]];
}
const nomSucces = (s, k) => SERIES[s].nom(k);
const texteSucces = (s, k) => SERIES[s].cond(SERIES[s].seuils[k]);
