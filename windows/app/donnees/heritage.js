'use strict';
/* L'Héritage : ce que chaque relève laisse à la suivante. Six branches, une par livre de la Chronique.
   Les clés de `e` sont lues par le moteur (Partie.recalculer). */

const PRIX_HERITAGE = [1, 5, 20, 75, 280, 1000];

const HERITAGE = [
  { id: 'forge', ic: '🔨', nom: 'La forge', livre: "L'enfant aux cinq berceaux", noeuds: [
    { nom: "L'œuf", e: { clic: 2 }, t: "Clics ×2. Tenir sans casser." },
    { nom: 'La noix', e: { chance: 0.05 }, t: "5 % de chances de coup de maître : le clic vaut ×10." },
    { nom: 'Le soc', e: { part: 0.01 }, t: "Chaque clic ajoute 1 % de plus de la production." },
    { nom: 'Le rail', e: { chance: 0.05 }, t: "Encore 5 % de chances de coup de maître." },
    { nom: 'Les ciseaux', e: { clic: 2 }, t: "Clics ×2." },
    { nom: 'Rehmat', e: { force: 25 }, t: "Les coups de maître valent ×25." } ] },
  { id: 'the', ic: '🫖', nom: "Le thé d'abord", livre: 'Le soldat des autres', noeuds: [
    { nom: 'La cuillère partagée', e: { prod: 1.25 }, t: "Production ×1,25." },
    { nom: 'Le châle de laine', e: { prod: 1.5 }, t: "Production ×1,5." },
    { nom: 'La pièce trouée', e: { prod: 2 }, t: "Production ×2." },
    { nom: 'Le fil rouge', e: { prod: 2.5 }, t: "Production ×2,5." },
    { nom: 'La natte réservée', e: { prod: 3 }, t: "Production ×3." },
    { nom: 'Le banyan', e: { prod: 5 }, t: "Production ×5." } ] },
  { id: 'caravanes', ic: '🐪', nom: 'Les deux caravanes', livre: "L'été du crayon", noeuds: [
    { nom: 'Le marchandage', e: { prixAteliers: 0.95 }, t: "Ateliers 5 % moins chers." },
    { nom: 'Le commis', e: { autoObjets: 1 }, t: "Un commis achète les objets pour vous dès que vous pouvez les payer." },
    { nom: 'Le gant', e: { prixObjets: 0.9 }, t: "Objets 10 % moins chers." },
    { nom: 'Le contremaître', e: { autoAteliers: 1 }, t: "Un contremaître agrandit les ateliers pour vous." },
    { nom: 'Le train qui arriva', e: { depart: 25 }, t: "Après une relève, 25 de chaque atelier déjà ouvert." },
    { nom: "L'école", e: { prixAteliers: 0.85 }, t: "Ateliers encore 15 % moins chers." } ] },
  { id: 'burzil', ic: '🏔️', nom: 'La cloche du Burzil', livre: 'La guerre des cols', noeuds: [
    { nom: 'La couverture', e: { absence: 0.25 }, t: "En votre absence, 75 % de la production." },
    { nom: 'La sentinelle', e: { garde: 1 }, t: "Une sentinelle lève le drapeau une fois par seconde." },
    { nom: 'La cordée', e: { absence: 0.25 }, t: "En votre absence, 100 % de la production." },
    { nom: 'Les onze chapeaux', e: { garde: 3 }, t: "La sentinelle fait trois levers de plus par seconde." },
    { nom: "La météo d'en face", e: { absence: 0.5 }, t: "En votre absence, 150 % de la production." },
    { nom: "L'armée d'un seul homme", e: { garde: 6 }, t: "La sentinelle fait six levers de plus par seconde." } ] },
  { id: 'lanternes', ic: '@lanterne', nom: 'Les cinq lanternes', livre: 'Le pilier', noeuds: [
    { nom: 'Le vent du sud', e: { vent: 1.2 }, t: "Les cerfs-volants d'or passent 20 % plus souvent." },
    { nom: 'La mèche longue', e: { dureeEffets: 1.5 }, t: "Leurs effets durent 50 % plus longtemps." },
    { nom: "Le nœud d'Arham", e: { cadeaux: 1.5 }, t: "Leurs cadeaux valent 50 % de plus." },
    { nom: "Le vent d'avril", e: { vent: 1.3 }, t: "Ils passent encore 30 % plus souvent." },
    { nom: 'Les cinq voix', e: { cadeaux: 2 }, t: "Leurs cadeaux valent le double." },
    { nom: "L'étoile du col", e: { etoile: 4 }, t: "L'étoile du col passe quatre fois plus souvent." } ] },
  { id: 'cloche', ic: '🔔', nom: 'La clochette', livre: 'Sitara La', noeuds: [
    { nom: 'Le ruban', e: { combo: 1 }, t: "Combo maximum ×3." },
    { nom: 'Les boîtes de conserve', e: { repos: 0.75 }, t: "Les élans se préparent 25 % plus vite." },
    { nom: 'Le sac de farine', e: { fenetre: 1.75 }, t: "Le combo patiente presque deux fois plus longtemps." },
    { nom: 'La tasse de trop', e: { dureeElans: 1.5 }, t: "Les élans durent 50 % plus longtemps." },
    { nom: 'La corde du puits', e: { combo: 2 }, t: "Combo maximum ×5." },
    { nom: 'Tant que ça sonne', e: { socle: 1 }, t: "Le combo ne retombe jamais sous la moitié." } ] }
];

const NOEUDS = HERITAGE.flatMap((b, i) => b.noeuds.map((n, j) => ({
  i: i * 6 + j, branche: b, rang: j, nom: typo(n.nom), texte: typo(n.t), e: n.e, prix: PRIX_HERITAGE[j]
})));

/* Les grades, selon le nombre de relèves. */
const GRADES = [
  [0, 'Recrue'], [1, 'Sipahi'], [2, 'Lance-naik'], [3, 'Naik'], [5, 'Havildar'], [7, 'Naib-subedar'],
  [10, 'Subedar'], [13, 'Subedar-major'], [16, 'Lieutenant'], [20, 'Capitaine'], [25, 'Major'],
  [30, 'Lieutenant-colonel'], [35, 'Colonel'], [40, 'Brigadier'], [45, 'Général'], [50, 'Pilier']
];
