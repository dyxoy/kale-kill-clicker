/* La bande-annonce, seconde par seconde. 120 à la noire : un temps = 0,5 s, une mesure = 2 s ; toutes les coupes tombent sur un temps.
   Un plan : id, t (instant dans la bande-annonce), d (durée), f (film du jeu), r (instant réel dans ce film), v (vitesse, ou [[depuis, vitesse]…]), k (cadre resserré).
   Sans `f` : noir, ou carton (`carton`). Une réplique : t, id, [de, à] pour n'en garder qu'un morceau. */
const plans = [], paroles = []; let T = 0;
const P = (id, d, f, r, o = {}) => { plans.push({ id, t: T, d, f, r, ...o }); T += d; }, noir = (d, o = {}) => { plans.push({ id: 'n' + plans.length, t: T, d, ...o }); T += d; }, carton = (id, d, texte, o = {}) => { plans.push({ id, t: T, d, carton: texte, ...o }); T += d; };
/** Une réplique posée à l'instant t, ou calée sur les lèvres : `sur` = plan où le personnage la dit, `q` = instant réel de la réplique dans le film. */
const dit = (id, t, o = {}) => paroles.push({ id, t, ...o }), levres = (id, q, o = {}) => { const p = plans[plans.length - 1]; paroles.push({ id, t: p.t + (q - p.r) / (typeof p.v === 'number' ? p.v : 1), ...o }); };

/* I. L'échiquier (0 à 18) */
noir(1);
P('A1', 5.5, 0, .42, { v: [[0, 1], [4, .5]] }); dit('0.a', 1.5);
P('A2', 1.5, 0, 7.42);
P('A3', 2, 0, 9.15); dit('0.b', 8.4);
P('A4', 1, 0, 13.7);
P('A5', .5, 0, 16.36);
P('A6', .5, 0, 19.1);
P('A7', .5, 0, 22.74);
P('A8', 1, 0, 25.4);
P('A9', 1.5, 2, 29.48, { v: .85 }); dit('0.c', 13.8);
P('A10', 1, 2, 30.8, { v: .78 });
P('A11', 1.5, 2, 19.6);
noir(.5);
/* II. La légende (18 à 38) */
P('B1', 3.5, 1, 3.2); dit('1.a', 18.5);
P('B2', 2, 19, 53.9); dit('1.b', 21.9, { de: 2.45 });
P('B3', 2.5, 27, 14.95, { v: .96 }); dit('1.c', 24, { a: 1.5 });
P('C1', 1.5, 3, 5.55); dit('4.c', 26.2, { a: 2.6 });
P('C2', 1.5, 5, 16.35);
P('C3', 1.5, 7, 1.6);
P('C4', 1, 4, 17.2); dit('4.c', 30.7, { de: 2.93 });
P('C5', 1, 6, 13);
P('C6', 1.5, 7, 20.6);
P('C7', 3.5, 7, 34.3); levres('7.d', 35.14);
P('C8', .5, 7, 38.94);
/* la conscience (38 à 51,5) */
P('D1', 2, 9, 8.62); dit('9.b', 38.3);
P('D2', 2, 9, 11.3);
P('D3', 1.5, 9, 18.06, { v: .92 });
P('D4', 1.5, 9, 30.45); levres('9.c', 30.81);
P('D5', 2, 9, 32.65); levres('9.d', 33.19);
P('D6', 4.5, 9, 37.1); levres('9.e', 37.42);
/* III. L'amour, l'ami, la ligne (51,5 à 76) */
P('E1', 2, 5, 33); dit('5.d', 52);
P('E2', 1.5, 5, 40.72, { v: .93 });
P('E3', 1.5, 5, 47);
P('F1', 3.5, 6, 34.7, { v: .95 }); levres('6.d', 34.44);
P('G1', 2, 11, 11); dit('11.b', 60.4);
P('G2', 2.5, 11, 13.63);
P('G3', 2, 11, 17.6);
P('G4', 2, 11, 20.8);
carton('ligne', 1.5, 'Une ligne.');
P('H1', 2, 14, 20.3);
P('H2', 4, 14, 34.38, { v: .97 }); levres('14.d', 34.67);
/* IV. La guerre (76 à 109) */
P('I1', 4, 15, 47.55); levres('15.d', 47.75);
P('J1', 3, 18, 23.9); levres('18.c', 24.23);
P('J2', 2.75, 18, 27.62); levres('18.d', 27.73);
noir(.25);
P('W1', 1, 18, 60.38);
P('W2', 1, 17, 27.04);
P('W3', 1, 18, 68.73);
P('W3b', .5, 13, 30.2);
P('W4', .5, 22, 21.75);
P('W5', 1, 22, 38.69, { v: .82 });
P('W6', 1, 24, 10.75);
P('W7', 1, 24, 39.4);
P('W8', 1.5, 24, 47.81);
P('W9', 1.5, 19, 38.3);
P('W10', 1, 19, 48.6);
P('W11', 1, 21, 42.9);
P('W12', 2, 20, 20.4);
P('K1', 3, 18, 111.72); levres('18.h', 111.79);
P('K2', 2.5, 18, 87.6); dit('18.i', 103.4); dit('18.j', 105.05);
carton('homme', 1.5, 'Un homme.');
/* V. Les fils (107 à 130) */
P('L1', 1.5, 27, 10.6);
P('L2', 4.5, 27, 35.2); levres('27.c', 35.37);
P('L2b', 2.5, 27, 39.95); levres('27.d', 40.12);
P('L3', 2, 25, 18.6); dit('25.c', 116, { de: 2.5 });
carton('main', 1.5, 'Une main.', { rouge: true });
P('L4', 2, 1, 20.36, { v: .98 });
P('L5', 4, 25, 21.3); levres('25.d', 21.64);
P('L6', 5, 25, 27.5, { v: .98 }); levres('25.e', 27.96);
/* VI. Le col (130 à 148) */
P('M1', 1.5, 27, 52.55); levres('27.f', 52.83);
P('M1b', 1.5, 8, 27.2);
P('M2', 2.5, 28, 8.75); levres('28.a', 9.04);
noir(.5);
P('X1', 2, 28, 2.81);
P('X2', 1, 28, 19.77);
P('X3', 1, 28, 22.71);
P('X4', 1, 28, 25.31);
P('X5', 1, 28, 28.6);
P('X6', .5, 28, 38.2);
P('X7', 1, 28, 31.77);
P('X8', .5, 28, 39.05);
P('X9', 1.5, 28, 55);
P('X10', .5, 28, 40.33);
P('X12', 2, 26, 44.6);
/* VII. La main (148 à 164), le titre, et la partie suivante */
P('N1', 1, 28, 105.3);
P('N1b', 1.5, 28, 107.1); levres('28.e', 107.39);
P('N2', 3, 0, 36); levres('0.d', 36.3);
P('N3', 2, 0, 39.2, { v: .9 });
P('N4', 6, 0, 48.3); levres('0.e', 48.75);
noir(2.5);
carton('titre', 5, 'Arham Clicker');
P('Y1', 1.25, 30, 55.3);
P('Y2', 1.75, 30, 57.85); levres('30.j', 58.29);
noir(1);

/** Durée réelle de chaque réplique (voix seule), et le texte des morceaux. */
const DUREES = { '0.a': 4.64, '0.b': 2.66, '0.c': 1.73, '1.a': 2.67, '1.b': 1.08, '1.c': 1.38, '7.d': 2.55, '9.b': 2.69, '9.c': 1.01, '9.d': .85, '9.e': 3.79, '5.d': 3.65, '6.d': 3.69, '11.b': 3.18, '14.d': 3.34, '15.d': 3.36, '18.c': 1.93, '18.d': 2.27, '18.h': 2.6, '18.i': .64, '18.j': .4, '27.c': 4.02, '27.d': .59, '25.c': .74, '25.d': 2.44, '25.e': 3.38, '27.f': 2.18, '28.a': 2.46, '28.e': .55, '0.d': 2.55, '0.e': 1.21, '30.j': .85 };
const MORCEAUX = { '1.b': "Elle est faite d'un homme.", '1.c': "Il s'appelait Arham.", '25.c': "C'est la même main.", '7.d': "Ce n'est pas un homme… c'est un pilier." };
for (const q of paroles) { q.dure = q.id === '4.c' ? (q.de ? 1.38 : 2.37) : DUREES[q.id]; q.texte = q.id === '4.c' ? (q.de ? 'Elle servait à tenir.' : 'Il croyait que sa force servait à soulever.') : MORCEAUX[q.id]; }
const italien = paroles.find(q => q.id === '7.d');
/** L'image : fondus [début, fin, lumière au début, à la fin], éclairs [début, fin, blanc au début, à la fin], la phrase traduite et le bandeau du nom. */
const image = {
  voiles: [[1, 1.9, 0, 1], [17, 17.5, 1, 0], [18, 18.8, 0, 1], [38, 38.4, 0, 1], [51.1, 51.5, 1, .15], [51.5, 52, .15, 1], [69.75, 70, 1, 0], [70, 70.5, 0, 1], [75.6, 76, 1, .1], [76, 76.5, .1, 1], [79.6, 80, 1, 0], [80, 80.4, 0, 1], [106.7, 107, 1, 0], [107, 107.5, 0, 1], [118.7, 119, 1, 0], [119, 119.4, 0, 1], [129.6, 130, 1, .1], [130, 130.4, .1, 1], [147.5, 148, 1, 0], [148, 148.4, 0, 1], [169, 169.35, 0, 1]],
  blancs: [[12.5, 12.67, .55, .1], [63, 63.17, .4, 0], [100, 100.7, .85, 0], [136, 136.13, .45, 0], [142.5, 142.63, .3, 0], [155.5, 155.63, .35, 0]],
  traduction: [italien.t - .05, italien.t + 2.62],
  bandeau: [2.5, 6.25],   // le nom de Kale, quand sa main entre dans l'image
};
module.exports = { ...require('./habillage.js'), ...image, L: 1920, H: 804, ips: 24, plans, paroles, get duree() { return Math.max(...plans.map(p => p.t + p.d)); } };
