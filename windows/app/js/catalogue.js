'use strict';
/* Le catalogue : 30 ateliers × 25 objets × 14 provenances = 10 500 objets.
   Un objet est désigné par un entier : id = atelier × 350 + base × 14 + provenance. */

const NB_BASES = 25, NB_PROV = 14, PAR_ATELIER = NB_BASES * NB_PROV;
const NB_ATELIERS = RAYONS.length, NB_OBJETS = NB_ATELIERS * PAR_ATELIER;

const REGIONS = {
  P: 'Pendjab', S: 'Sindh', K: 'Khyber Pakhtunkhwa', B: 'Baloutchistan',
  G: 'Gilgit-Baltistan', C: 'Cachemire', N: 'Tout le pays'
};

/* La rareté vient de la provenance : les quatorze sont rangées de la plus courante à celle d'Arham. */
const RARETES = [
  { nom: 'Aam', sens: 'courant', ur: 'عام', prix: 1 },
  { nom: 'Khaas', sens: 'soigné', ur: 'خاص', prix: 1.25 },
  { nom: 'Nayab', sens: 'rare', ur: 'نایاب', prix: 1.7 },
  { nom: 'Shahkar', sens: 'chef-d’œuvre', ur: 'شاہکار', prix: 2.6 },
  { nom: 'Virsa', sens: 'héritage d’Arham', ur: 'ورثہ', prix: 4 }
];
const RARETE_PROV = [0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 3, 4];

/* L'effet vient de l'objet : trois sur cinq aident leur atelier, un le pays entier, un la main qui clique. */
const EFFETS = [
  { id: 'atelier', nom: 'Atelier', valeurs: [0.25, 0.40, 0.60, 1, 2] },
  { id: 'pays', nom: 'Pays', valeurs: [0.01, 0.015, 0.02, 0.03, 0.05] },
  { id: 'main', nom: 'Main', valeurs: [0.01, 0.02, 0.03, 0.05, 0.10] }
];
const EFFET_BASE = [0, 0, 1, 0, 2];

/** Pictogramme sans sélecteur de variante : c'est la police du jeu qui le dessine, en une seule couleur. */
/* Les émojis n'ont ni pakol, ni dhol, ni Minar-e-Pakistan : ces signes-là sont dessinés dans outils/pictos.py
   et rangés dans la police Pictos, à la zone privée, dans cet ordre. Dans les données, on écrit @pakol. */
const MAISON = 'pakol topi karakul turra calot kameez sherwani shalwar khussa chappal choori hansli gurya surahi samosa jalebi sheermal truck charpoy rilli tapis lanterne gilli balle tabla dhol sitar daf qila faisal minar phare baltit makli khyber quaid horloge gurdwara roi sceau markhor grue talwar billet fanions noori jezail fusil'.split(' ');
const glyphe = s => (s[0] === '@' ? String.fromCodePoint(0xE000 + MAISON.indexOf(s.slice(1))) : s.replace(/\uFE0F/g, ''));

const ATELIERS = RAYONS.map((r, i) => ({
  i, id: r.id, ic: glyphe(r.ic), teinte: r.teinte, ur: r.ur,
  nom: typo(r.nom), rayon: typo(r.rayon), desc: typo(r.d),
  bases: r.objets.trim().split('\n').map(l => {
    const [ic, region, nom, desc] = l.split('|');
    return { ic: glyphe(ic), region, nom: typo(nom), desc: typo(desc) };
  }),
  provs: r.provenances.trim().split('\n').map(l => {
    const [nom, desc] = l.split('|');
    return { nom: typo(nom), desc: typo(desc) };
  })
}));

const atelierDe = id => Math.floor(id / PAR_ATELIER);
const baseDe = id => Math.floor((id % PAR_ATELIER) / NB_PROV);
const provDe = id => id % NB_PROV;
const rareteDe = id => RARETE_PROV[id % NB_PROV];
const effetDe = id => EFFET_BASE[baseDe(id) % 5];
const bonusDe = id => EFFETS[effetDe(id)].valeurs[rareteDe(id)];

/** Tout ce qu'il faut pour afficher un objet. */
function objet(id) {
  const a = ATELIERS[atelierDe(id)], b = a.bases[baseDe(id)], p = a.provs[provDe(id)];
  return {
    id, ic: b.ic, nom: b.nom + ' ' + p.nom, desc: b.desc + ' ' + p.desc,
    atelier: a, region: REGIONS[b.region], rarete: rareteDe(id), effet: effetDe(id), bonus: bonusDe(id)
  };
}

function texteEffet(id) {
  const v = '+' + pct(bonusDe(id));
  return [v + ' pour ' + ATELIERS[atelierDe(id)].nom, v + ' pour toute la production', v + ' par lever'][effetDe(id)];
}

/* ── L'ordre d'arrivée ──
   Chaque atelier étale ses 350 objets entre son ouverture et la fin de la partie, les raretés plutôt
   vers la fin, avec assez de désordre pour que deux achats de suite ne se ressemblent pas. */
const OUVERTURE = ATELIERS.map((_, r) => 0.36 * Math.pow(r / (NB_ATELIERS - 1), 1.3));

const ORDRE = (() => {
  const tous = [];
  for (let r = 0; r < NB_ATELIERS; r++) {
    const ids = [];
    for (let k = 0; k < PAR_ATELIER; k++) {
      const id = r * PAR_ATELIER + k;
      const cle = k === 0 ? -1 : 0.6 * (provDe(id) + bruit(id)) / NB_PROV + 0.4 * bruit(id + 50000);
      ids.push([cle, id]);
    }
    ids.sort((a, b) => a[0] - b[0]);
    for (let j = 1; j < ids.length - 1; j++) {
      if (baseDe(ids[j][1]) === baseDe(ids[j - 1][1])) [ids[j], ids[j + 1]] = [ids[j + 1], ids[j]];
    }
    ids.forEach(([, id], j) => tous.push([OUVERTURE[r] + (1 - OUVERTURE[r]) * (j + 0.35) / PAR_ATELIER, id]));
  }
  return tous.sort((a, b) => a[0] - b[0]).map(x => x[1]);
})();

/** Rang d'arrivée de chaque objet, de 0 à 10 499. */
const RANG = (() => { const t = new Uint16Array(NB_OBJETS); ORDRE.forEach((id, k) => { t[id] = k; }); return t; })();
