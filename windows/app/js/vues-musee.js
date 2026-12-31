'use strict';
/* Watan (les ateliers), Bazar, Musée, Succès. */

/** Liste à hauteur de ligne fixe qui ne dessine que ce qu'on voit : indispensable pour 21 000 objets et 37 907 succès. */
class ListeVirtuelle {
  constructor(zone, { hauteur, ecart = 9, largeurMin = 9999, rendre }) {
    this.zone = zone; this.hauteur = hauteur; this.ecart = ecart; this.largeurMin = largeurMin; this.rendre = rendre; this.n = 0;
    this.rouleau = document.createElement('div'); this.rouleau.className = 'rouleau'; zone.append(this.rouleau);
    zone.addEventListener('scroll', () => this.dessiner(), { passive: true });
    this.observateur = new ResizeObserver(() => this.dessiner(true)); this.observateur.observe(zone);
  }
  fixer(n) { this.n = n; this.dessiner(true); }
  dessiner(force) {
    const l = this.rouleau.clientWidth; if (!l) return;
    const cols = Math.max(1, Math.floor((l + this.ecart) / (this.largeurMin + this.ecart))), pas = this.hauteur + this.ecart;
    const lignes = Math.ceil(this.n / cols), haut = Math.max(0, this.zone.scrollTop - this.rouleau.offsetTop);
    const a = Math.max(0, Math.floor(haut / pas) - 2), b = Math.min(lignes, Math.ceil((haut + this.zone.clientHeight) / pas) + 2);
    if (!force && a === this.a && b === this.b) return;
    this.a = a; this.b = b;
    this.rouleau.style.height = lignes * pas + 14 + 'px';
    const large = (l - this.ecart * (cols - 1)) / cols, s = [];
    for (let i = a * cols; i < Math.min(this.n, b * cols); i++) s.push(this.rendre(i, `left:${(i % cols) * (large + this.ecart)}px;top:${Math.floor(i / cols) * pas}px;width:${large}px;height:${this.hauteur}px`));
    this.rouleau.innerHTML = s.join('');
  }
  fermer() { this.observateur.disconnect(); }
}

/* ═══ Watan ═══ */
const LOTS = { 1: '×1', 10: '×10', 100: '×100', palier: 'Palier', max: 'Max' };
let lot = '1';
const quantite = i => (lot === 'palier' ? prochainPalier(jeu.e.nb[i]) - jeu.e.nb[i] : lot === 'max' ? Math.max(1, jeu.maxAtelier(i)) : +lot);

VUES.watan = {
  titre: 'Watan', ur: 'وطن', court: 'Watan',
  rendre(zone, outils) {
    outils.innerHTML = `<div class="choix" role="group" aria-label="Quantité par achat">${Object.entries(LOTS).map(([k, t]) => `<button data-lot="${k}">${t}</button>`).join('')}</div>`;
    outils.onclick = e => { const b = e.target.closest('[data-lot]'); if (b) { lot = b.dataset.lot; this.choisir(); this.vif(); } };
    zone.innerHTML = '<div class="grille"></div>';
    this.grille = zone.firstChild;
    this.grille.onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      const i = +b.closest('.atelier').dataset.i;
      if (b.classList.contains('tete')) return ouvrirAtelier(i);
      Son.ouvrir(); acheterAteliers(i, quantite(i));
    };
    this.choisir(); this.monter();
  },
  choisir() { $$('#outils [data-lot]').forEach(b => b.classList.toggle('ici', b.dataset.lot === lot)); },
  monter() {
    const visibles = ATELIERS.filter(a => jeu.ouvert(a.i)), suivant = ATELIERS[visibles.length];
    this.nb = visibles.length;
    this.grille.innerHTML = visibles.map(a => {
      const neuf = !jeu.e.record[a.i];
      return `<article class="atelier${neuf ? ' neuf' : ''}" data-i="${a.i}"><button class="tete" aria-label="${a.nom}, détails">${medaillon(a.ic, a.teinte, neuf ? 0 : 1, true)}<b></b></button>
        <div><h3>${a.nom}</h3><p class="prod"></p><div class="jauge"><i></i></div><p class="palier"><span></span><span class="ur" lang="ur" dir="rtl">${a.ur}</span></p></div><button class="payer"></button></article>`;
    }).join('') + (suivant ? `<article class="atelier ferme"><div class="tete">${medaillon('?', 0, 0, false)}</div><div><h3>Encore un métier</h3><p>Il s’installera après ${visibles.length ? ATELIERS[visibles.length - 1].nom : ''}. Il en reste ${NB_ATELIERS - visibles.length}.</p></div></article>` : '');
    this.cartes = $$('.atelier[data-i]', this.grille).map(c => ({ i: +c.dataset.i, c, nb: $('.tete b', c), prod: $('.prod', c), jauge: $('.jauge', c), palier: $('.palier span', c), payer: $('.payer', c) }));
  },
  vif() {
    if (ATELIERS.filter(a => jeu.ouvert(a.i)).length !== this.nb) this.monter();
    for (const k of this.cartes) {
      const n = jeu.e.nb[k.i], q = quantite(k.i), prix = jeu.prixAtelier(k.i, q), pal = prochainPalier(n), avant = n < 10 ? 0 : n < 25 ? 10 : pal - 25;
      ecrire(k.nb, n < 1e4 ? entier(n) : fmt(n)); k.nb.hidden = !n;
      ecrire(k.prod, n ? (petit.matches ? rs(jeu.debit[k.i]).replace(/\u00a0(?=Rs$)/, ' ') + '/s' : parSeconde(jeu.debit[k.i])) : jeu.e.record[k.i] ? 'À rouvrir' : ATELIERS[k.i].desc);
      k.jauge.style.setProperty('--part', n ? (n - avant) / (pal - avant) : Math.min(1, jeu.e.r.rapport(prix)));
      ecrire(k.palier, n ? `Production ×2 à ${entier(pal)}` : '');
      const texte = rs(prix); if (k.payer._t !== texte + q) { k.payer._t = texte + q; k.payer.innerHTML = `${texte}<small>${q > 1 ? '+' + entier(q) : n ? 'Agrandir' : 'Ouvrir'}</small>`; }
      k.payer.classList.toggle('oui', jeu.e.r.atteint(prix));
    }
  }
};

/** Secret : dépenser d'un coup presque toute sa bourse. */
function noterFolie(avant) { if (avant.depasse(1000) && jeu.e.r.rapport(avant) < 0.02) jeu.e.marques.folie = 1; }

function acheterAteliers(i, n) {
  const e = jeu.e, avant = e.r;
  const premierApresReleve = e.releves > 0 && e.nb.every(x => !x);
  if (!jeu.acheterAtelier(i, n)) return false;
  if (premierApresReleve && i === 0) e.marques.theDabord = 1;
  noterFolie(avant);
  return true;
}

/* ═══ Bazar ═══ */
const FILTRE_VIDE = { rayon: -1, effet: -1, rarete: -1, region: '', texte: '', chantier: -1 };
const nomsPlats = []; // noms sans accents, calculés à la première recherche
const nomPlat = id => (nomsPlats[id] ||= sansAccents(objet(id).nom));

VUES.bazar = {
  titre: 'Bazar', ur: 'بازار', court: 'Bazar', filtre: { ...FILTRE_VIDE }, etal: 'objets',
  passe(id) {
    const f = this.filtre;
    return (f.rayon < 0 || atelierDe(id) === f.rayon) && (f.effet < 0 || effetDe(id) === f.effet) && (f.rarete < 0 || rareteDe(id) === f.rarete) &&
      (!f.region || ATELIERS[atelierDe(id)].bases[baseDe(id)].region === f.region) && (!f.mots || f.mots.every(m => nomPlat(id).includes(m)));
  },
  rendre(zone, outils) {
    const f = this.filtre;
    outils.innerHTML = `<div class="choix" role="group" aria-label="Étal">${[['objets', 'Objets'], ['niveaux', 'Améliorations']].map(([k, t]) => `<button data-etal="${k}" class="${k === this.etal ? 'ici' : ''}" aria-pressed="${k === this.etal}">${t}</button>`).join('')}</div><button class="bouton" id="tout">Tout acheter</button>`;
    $('.choix', outils).onclick = e => { const b = e.target.closest('[data-etal]'); if (b && b.dataset.etal !== this.etal) { this.etal = b.dataset.etal; aller('bazar'); } };
    if (this.etal === 'niveaux') return this.rendreNiveaux(zone);
    $('#tout').onclick = () => { Son.ouvrir(); const avant = jeu.e.r, pris = jeu.toutAcheter(id => this.passe(id)); if (pris.length) noterFolie(avant); };
    zone.className = 'fixe';
    const options = (liste, val) => liste.map(([v, t]) => `<option value="${v}"${String(v) === String(val) ? ' selected' : ''}>${t}</option>`).join('');
    zone.innerHTML = `<div class="filtres"><input type="search" id="cherche" placeholder="Chercher" aria-label="Chercher un objet" value="${f.texte.replace(/[&"<]/g, '')}">
      <select id="f-rayon" aria-label="Rayon">${options([[-1, 'Tous rayons'], ...ATELIERS.filter(a => jeu.e.record[a.i]).map(a => [a.i, a.rayon])], f.rayon)}</select>
      <select id="f-effet" aria-label="Effet">${options([[-1, 'Tous effets'], [0, 'Pour un atelier'], [1, 'Pour toute la production'], [2, 'Pour le lever']], f.effet)}</select>
      <select id="f-rarete" aria-label="Rareté">${options([[-1, 'Toutes raretés'], ...RARETES.map((r, i) => [i, r.nom])], f.rarete)}</select>
      <select id="f-region" aria-label="Région">${options([['', 'Toutes régions'], ...Object.entries(REGIONS)], f.region)}</select></div><div class="defile"></div>`;
    for (const [id, cle] of [['f-rayon', 'rayon'], ['f-effet', 'effet'], ['f-rarete', 'rarete']]) $('#' + id).onchange = e => { f[cle] = +e.target.value; this.trier(true); };
    $('#f-region').onchange = e => { f.region = e.target.value; this.trier(true); };
    $('#cherche').oninput = e => {
      f.texte = e.target.value; const t = sansAccents(f.texte).trim(); f.mots = t ? t.split(/\s+/) : null;
      if (t === 'chai') jeu.e.marques.chercheChai = 1; if (t === 'arham') jeu.e.marques.chercheArham = 1;
      this.trier(true);
    };
    const defile = $('.defile', zone);
    this.liste = new ListeVirtuelle(defile, { hauteur: petit.matches ? 78 : 86, largeurMin: 400, rendre: (i, style) => {
      const o = objet(this.ids[i]);
      return `<article class="objet" data-id="${o.id}" style="${style}"><div class="ic">${medaillon(o.ic, o.atelier.teinte, o.rarete)}</div><div><h4>${o.nom}</h4><p class="r${o.rarete}">${texteEffet(o.id)}</p></div><button class="payer">${rs(jeu.prixObjet(o.id))}<small>Acheter</small></button></article>`;
    } });
    defile.onclick = e => {
      const c = e.target.closest('.objet'); if (!c) return;
      const id = +c.dataset.id;
      if (!e.target.closest('.payer')) return ouvrirObjet(id);
      Son.ouvrir();
      const avant = jeu.e.r;
      if (jeu.acheterObjet(id)) noterFolie(avant);
    };
    this.trier(true);
  },
  /* ── l'étal des améliorations : une ligne par chantier, toujours à son prochain niveau ── */
  passeNiveau(c) { const f = this.filtre; return (f.rayon < 0 || atelierChantier(c) === f.rayon) && (f.effet < 0 || chantierDe(c).effet === f.effet) && (f.chantier < 0 || c % NB_CHANTIERS === f.chantier); },
  rendreNiveaux(zone) {
    const f = this.filtre, options = (liste, val) => liste.map(([v, t]) => `<option value="${v}"${v === val ? ' selected' : ''}>${t}</option>`).join('');
    $('#tout').onclick = () => { Son.ouvrir(); const avant = jeu.e.r; if (jeu.toutAmeliorer(c => this.passeNiveau(c))) noterFolie(avant); };
    zone.className = 'fixe';
    zone.innerHTML = `<div class="filtres"><select id="f-rayon" aria-label="Atelier">${options([[-1, 'Tous les ateliers'], ...ATELIERS.filter(a => jeu.e.record[a.i]).map(a => [a.i, a.nom])], f.rayon)}</select>
      <select id="f-chantier" aria-label="Chantier">${options([[-1, 'Tous les chantiers'], ...CHANTIERS.map((c, i) => [i, c.court])], f.chantier)}</select>
      <select id="f-effet" aria-label="Effet">${options([[-1, 'Tous effets'], [0, 'Pour un atelier'], [1, 'Pour toute la production'], [2, 'Pour le lever']], f.effet)}</select></div><div class="defile"></div>`;
    for (const cle of ['rayon', 'chantier', 'effet']) $('#f-' + cle).onchange = e => { f[cle] = +e.target.value; this.trier(true); };
    const defile = $('.defile', zone);
    this.liste = new ListeVirtuelle(defile, { hauteur: petit.matches ? 88 : 92, largeurMin: 400, rendre: (i, style) => {
      const c = this.ids[i], a = ATELIERS[atelierChantier(c)], n = Math.min(NIVEAUX - 1, jeu.e.niveaux[c]), s = Math.floor(n / NIVEAUX_STADE);
      const crans = Array.from({ length: NIVEAUX }, (_, k) => `<i class="${k < jeu.e.niveaux[c] ? 'q' + Math.floor(k / NIVEAUX_STADE) : ''}"></i>`).join('');
      return `<article class="objet niveau" data-c="${c}" style="${style}"><div class="ic">${medaillon(chantierDe(c).ic, a.teinte, s)}</div><div><h4>${nomNiveau(c, n)}</h4><p class="r${s}">${texteNiveau(c, n)}</p><div class="crans" role="img" aria-label="Niveau ${jeu.e.niveaux[c]} sur ${NIVEAUX}">${crans}</div></div><button class="payer">${rs(jeu.prixNiveau(c))}<small>Niveau ${n + 1}</small></button></article>`;
    } });
    defile.onclick = e => {
      const l = e.target.closest('.niveau'); if (!l) return; const c = +l.dataset.c;
      if (!e.target.closest('.payer')) return ouvrirAtelier(atelierChantier(c));
      Son.ouvrir(); const avant = jeu.e.r; if (jeu.ameliorer(c)) noterFolie(avant);
    };
    this.trier(true);
  },
  trierNiveaux(haut) {
    this.ids = []; for (let c = 0; c < jeu.e.niveaux.length; c++) if (jeu.chantierOuvert(c) && this.passeNiveau(c)) this.ids.push(c);
    const prix = c => PRIX_NIVEAU[c * NIVEAUX + jeu.e.niveaux[c]]; this.ids.sort((a, b) => prix(a) - prix(b));
    const d = $('#vue .defile'); if (!d) return;
    if (haut) d.scrollTop = 0;
    this.liste.fixer(this.ids.length);
    d.querySelector('.vide')?.remove();
    if (!this.ids.length) d.insertAdjacentHTML('beforeend', `<p class="vide">${jeu.nbNiveaux === NB_AMELIORATIONS ? `Les ${entier(NB_AMELIORATIONS)} niveaux sont atteints. Il n’y a plus un clou à redresser dans tout le pays.` : jeu.e.record.some(Boolean) ? 'Plus rien à améliorer ici. Changez les filtres.' : 'Ouvrez un dhaba : il y aura tout à améliorer.'}</p>`);
    this.vif();
  },
  trier(haut) {
    if (this.etal === 'niveaux') return this.trierNiveaux(haut);
    this.ids = ORDRE_PRIX.filter(id => jeu.disponible(id) && this.passe(id));
    const d = $('#vue .defile'); if (!d) return;
    if (haut) d.scrollTop = 0;
    this.liste.fixer(this.ids.length);
    d.querySelector('.vide')?.remove();
    if (!this.ids.length) d.insertAdjacentHTML('beforeend', `<p class="vide">${jeu.nbObjets === NB_OBJETS ? `Les ${entier(NB_OBJETS)} objets sont au musée. Le marchand vous offre le thé, il n’a plus rien d’autre.` : jeu.nbObjets + jeu.e.record.filter(Boolean).length === 0 ? 'Ouvrez un dhaba pour que les marchands arrivent.' : 'Rien sur cet étal. Changez les filtres, ou ouvrez un nouveau métier.'}</p>`);
    this.vif();
  },
  vif() {
    const r = jeu.e.r, remise = jeu.remise * jeu.h.prixObjets;
    if (this._remise !== remise) { this._remise = remise; this.liste.dessiner(true); }
    if (this.etal === 'niveaux') {
      $$('.niveau', this.liste.rouleau).forEach(l => $('.payer', l).classList.toggle('oui', r.atteint(jeu.prixNiveau(+l.dataset.c))));
      const b = $('#tout'); b.disabled = !this.ids.some(c => r.atteint(jeu.prixNiveau(c))); ecrire(b, 'Tout améliorer'); return;
    }
    $$('.objet', this.liste.rouleau).forEach(c => $('.payer', c).classList.toggle('oui', r.atteint(jeu.prixObjet(+c.dataset.id))));
    let n = 0, reste = r.nombre;
    for (const id of this.ids) { const p = jeu.prixObjet(id); if (p > reste || n > 9998) break; reste -= p; n++; }
    const b = $('#tout'); b.disabled = !n; ecrire(b, n > 1 ? `Tout acheter (${entier(n)})` : 'Tout acheter');
  },
  quitter() { this.liste?.fermer(); }
};

/* ═══ Musée ═══ */
VUES.musee = {
  titre: 'Musée', ur: 'عجائب گھر', court: 'Musée',
  rendre(zone, outils, rayon) {
    if (rayon !== undefined) return this.salle(zone, outils, rayon);
    ecrire($('#titre'), 'Musée');
    zone.innerHTML = `<div class="bilan"><div><b>${entier(jeu.nbObjets)}</b><span>objets sur<br>${entier(NB_OBJETS)}</span></div>${RARETES.map((r, i) => `<div><b class="r${i}">${entier(jeu.parRarete[i])}</b><span>${r.nom}<br>${r.sens}</span></div>`).join('')}</div>
      <div class="salles">${ATELIERS.map(a => { const n = jeu.parAtelier[a.i], ouvert = jeu.e.record[a.i] > 0;
        return `<button class="salle${ouvert ? '' : ' close'}" data-i="${a.i}"${ouvert ? '' : ' disabled'}><div class="ic">${medaillon(ouvert ? a.ic : '?', a.teinte, n === PAR_ATELIER ? 4 : 0, ouvert)}</div><h4>${ouvert ? a.rayon : 'Salle fermée'}</h4><p>${ouvert ? `${n} / ${PAR_ATELIER}` : ' '}</p><div class="jauge" style="--part:${n / PAR_ATELIER}"><i></i></div></button>`; }).join('')}</div>`;
    $('.salles', zone).onclick = e => { const b = e.target.closest('.salle'); if (b) aller('musee', +b.dataset.i); };
  },
  salle(zone, outils, i) {
    const a = ATELIERS[i], ouvertes = ATELIERS.filter(x => jeu.e.record[x.i]).map(x => x.i), k = ouvertes.indexOf(i), autre = d => ouvertes[(k + d + ouvertes.length) % ouvertes.length];
    ecrire($('#titre'), a.rayon); ecrire($('#titre-ur'), ''); $('.entete').classList.add('etroit');
    outils.innerHTML = `<div class="choix"><button data-va="-1" aria-label="Salle précédente">‹</button><button data-va="0" aria-label="Toutes les salles">Salles</button><button data-va="1" aria-label="Salle suivante">›</button></div>`;
    outils.onclick = e => { const b = e.target.closest('[data-va]'); if (!b) return; +b.dataset.va ? aller('musee', autre(+b.dataset.va)) : aller('musee'); };
    zone.innerHTML = `<p class="vide" style="padding:6px 0 14px;text-align:left">${a.desc} ${jeu.parAtelier[i]} objets sur ${PAR_ATELIER}. Chaque ligne réunit les 14 provenances d’un même objet, de la plus courante à celle d’Arham.</p>` +
      a.bases.map((b, x) => `<div class="rang"><h4>${b.nom}<span>${jeu.parBase[i * NB_BASES + x]}/${NB_PROV}</span></h4><div class="cases">${a.provs.map((p, y) => { const id = idDe(i, x, y); return `<button data-id="${id}" class="${jeu.e.objets[id] ? 'q' + rareteDe(id) : ''}" title="${b.nom} ${p.nom}" aria-label="${b.nom} ${p.nom}${jeu.e.objets[id] ? '' : ', manquant'}">${b.ic}</button>`; }).join('')}</div></div>`).join('');
    zone.onclick = e => { const b = e.target.closest('[data-id]'); if (b) ouvrirObjet(+b.dataset.id); };
  },
  quitter() { $('#vue').onclick = null; }
};

/* ═══ Succès ═══ */
VUES.succes = {
  titre: 'Succès', ur: 'کامیابیاں', court: 'Succès', etat: 'cours', famille: '', texte: '',
  rendre(zone, outils) {
    outils.innerHTML = `<div class="choix" role="group" aria-label="Quels succès">${[['cours', 'À portée'], ['eus', 'Obtenus'], ['tous', 'Tous']].map(([k, t]) => `<button data-etat="${k}">${t}</button>`).join('')}</div>`;
    outils.onclick = e => { const b = e.target.closest('[data-etat]'); if (b) { this.etat = b.dataset.etat; this.lister(true); } };
    zone.className = 'fixe';
    zone.innerHTML = `<div class="filtres court"><input type="search" id="cherche-succes" placeholder="Chercher" aria-label="Chercher un succès"><select id="f-famille" aria-label="Famille"><option value="">Toutes familles</option>${FAMILLES.map(f => `<option value="${f.id}"${f.id === this.famille ? ' selected' : ''}>${f.nom}</option>`).join('')}</select><p id="bilan-succes" style="font-weight:700"></p></div><div class="defile"></div>`;
    this.texte = '';
    $('#f-famille').onchange = e => { this.famille = e.target.value; this.lister(true); };
    $('#cherche-succes').oninput = e => { clearTimeout(this.attente); this.attente = setTimeout(() => { this.texte = sansAccents(e.target.value).trim(); this.lister(true); }, 180); };
    this.liste = new ListeVirtuelle($('.defile', zone), { hauteur: 76, largeurMin: 400, rendre: (i, style) => {
      const [s, k] = this.items[i], x = SERIES[s], eu = k < (jeu.e.paliers[s] || 0), cache = x.secret && !eu;
      const seuil = x.seuils[k], v = eu ? seuil : x.val(jeu), p = Math.max(0, Math.min(1, seuil > 1e6 ? Math.log10(1 + v) / Math.log10(1 + seuil) : v / seuil));
      const rarete = Math.min(4, x.secret ? 4 : Math.floor(5 * k / x.seuils.length));
      return `<article class="succes${eu ? ' eu' : ''}" style="${style}"><div class="ic">${medaillon(cache ? '?' : x.drapeau ? ' ' : glyphe(x.ic), x.drapeau ? 2 : FAMILLES.findIndex(f => f.id === x.fam) % 5, rarete, eu)}${x.drapeau ? miniDrapeau() : ''}</div>
        <div><h4>${cache ? 'Secret' : nomSucces(s, k)}</h4><p>${cache ? x.indice : texteSucces(s, k)}</p>${eu ? '<div class="avance">Obtenu</div>' : x.secret ? '' : `<div class="avance"><div class="jauge" style="--part:${p}"><i></i></div>${(x.temps ? duree : fmt)(v)} / ${(x.temps ? duree : fmt)(seuil)}</div>`}</div></article>`;
    } });
    this.lister(true);
  },
  lister(haut) {
    $$('#outils [data-etat]').forEach(b => b.classList.toggle('ici', b.dataset.etat === this.etat));
    const p = jeu.e.paliers, items = [], mots = this.texte ? this.texte.split(/\s+/) : null;
    const garde = (s, k) => { if (!mots) return true; if (SERIES[s].secret && k >= (p[s] || 0)) return false; const n = sansAccents(nomSucces(s, k)); return mots.every(m => n.includes(m)); };
    SERIES.forEach((x, s) => {
      if (this.famille && x.fam !== this.famille) return;
      const eus = p[s] || 0, total = x.seuils.length;
      if (this.etat === 'eus') for (let k = eus - 1; k >= 0; k--) { if (garde(s, k)) items.push([s, k]); }
      else if (this.etat === 'tous') for (let k = 0; k < total; k++) { if (garde(s, k)) items.push([s, k]); }
      if (this.etat === 'cours' && eus < total && garde(s, eus)) { const v = x.val(jeu), seuil = x.seuils[eus]; items.push([s, eus, x.secret ? -1 : seuil > 1e6 ? Math.log10(1 + v) / Math.log10(1 + seuil) - 0.02 : v / seuil]); }
    });
    if (this.etat === 'cours') items.sort((a, b) => b[2] - a[2]);
    this.items = items;
    const d = $('#vue .defile'); if (!d) return;
    if (haut) d.scrollTop = 0;
    this.liste.fixer(items.length);
    d.querySelector('.vide')?.remove();
    if (!items.length) d.insertAdjacentHTML('beforeend', `<p class="vide">${this.etat === 'eus' && !mots ? 'Aucun succès pour l’instant. Le premier arrive avec le premier lever.' : 'Aucun succès ne correspond.'}</p>`);
    this.bilan();
  },
  bilan() { ecrire($('#bilan-succes'), `${entier(jeu.nbSucces)} sur ${entier(NB_SUCCES)}, production +${entier(jeu.nbSucces)}${NBSP}%`); },
  /* la liste « à portée » vieillit doucement : on la rafraîchit sans la réordonner sous le doigt */
  vif() { this._t = (this._t || 0) + 1; if (this._t % 12 === 0 && !fiche.open) { this.bilan(); if (this.etat === 'cours' && $('#vue .defile')?.scrollTop < 40) this.lister(); } },
  quitter() { this.liste?.fermer(); }
};
