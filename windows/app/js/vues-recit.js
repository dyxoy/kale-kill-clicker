'use strict';
/* Récit (la Chronique d'Arham), Relève (l'héritage), Plus (chiffres, réglages, sauvegarde). */

/* ═══ Récit ═══ */
const LECTURE_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 1.800 22 12 4 22.200z"/></svg>';
let luesIci = 0; // chapitres lus depuis l'ouverture du jeu
VUES.recit = {
  titre: 'La Chronique', ur: 'داستان', court: 'Récit', onglet: 'chapitres',
  rendre(zone, outils, i) {
    if (i !== undefined) return this.lecture(zone, outils, i);
    if (petit.matches) { ecrire($('#titre'), 'Récit'); ecrire($('#titre-ur'), ''); }
    outils.innerHTML = `<div class="choix">${[['chapitres', 'Chapitres'], ['gens', 'Personnages'], ['reperes', 'Repères']].map(([k, t]) => `<button data-o="${k}"${k === this.onglet ? ' class="ici"' : ''}>${t}</button>`).join('')}</div>`;
    outils.onclick = e => { const b = e.target.closest('[data-o]'); if (b) { this.onglet = b.dataset.o; aller('recit'); } };
    zone.innerHTML = this[this.onglet]();
    zone.onclick = e => {
      const c = e.target.closest('[data-chapitre]'); if (c) return aller('recit', +c.dataset.chapitre);
      if (e.target.closest('#tout-lire')) { jeu.e.toutLire = !jeu.e.toutLire; jeu._ouvertes = jeu.soireesOuvertes; aller('recit'); }
    };
    /* les illustrations se dessinent quand elles arrivent à l'écran */
    this.oeil?.disconnect();
    this.oeil = new IntersectionObserver(vus => vus.forEach(x => { if (x.isIntersecting) { this.oeil.unobserve(x.target); x.target.innerHTML = scene(x.target.dataset.scene); } }), { root: zone, rootMargin: '300px' });
    $$('.vignette[data-scene]', zone).forEach(v => this.oeil.observe(v));
  },
  chapitres() {
    let i = 0;
    const lus = jeu.e.lus.reduce((a, b) => a + b, 0);
    return `<p class="note">Arham est un personnage de fiction. Les dates, les lieux et les grands événements autour de lui sont réels, et la rubrique Repères sépare le vrai de l’inventé.</p>
      <div class="reglage" style="margin-bottom:18px"><span>Tout lire maintenant<small>Sinon, un chapitre s’ouvre chaque fois que votre musée grandit. ${lus} sur ${SOIREES.length} lus, ${pct(lus * 0.05)} de production en plus.</small></span><button class="bascule" id="tout-lire" role="switch" aria-checked="${jeu.e.toutLire}" aria-label="Tout lire maintenant"></button></div>` +
      LIVRES.map((l, n) => `<section class="livre"><h3>${typo(l.titre)}</h3><p>Livre ${n + 1}, ${typo(l.periode)}</p><div class="chapitres">${l.chapitres.map(c => {
        const k = i++, ouvert = jeu.soireeOuverte(k);
        return ouvert ? `<button class="chapitre" data-chapitre="${k}">${Cinema.a(k) ? `<div class="vignette"><img src="${Cinema.affiche(k)}" alt="" loading="lazy"></div><span class="bobine${Cinema.vu(k) ? ' vue' : ''}" title="Ce chapitre a sa scène en film">${LECTURE_SVG}</span>` : `<div class="vignette" data-scene="${c.scene}"></div>`}<div class="legende"><h4>${typo(c.titre)}</h4><small>${typo(c.date)}</small></div>${jeu.e.lus[k] ? '' : '<span class="neuf">À lire</span>'}</button>`
          : `<div class="chapitre close"><div class="vignette">S’ouvre à ${pluriel(SEUILS_SOIREES[k], 'objet')} au musée</div><div class="legende"><h4>${typo(c.titre)}</h4><small>${typo(c.date)}</small></div></div>`;
      }).join('')}</div></section>`).join('');
  },
  gens: () => `<div class="fiches" style="margin-top:6px">${PERSONNAGES.map(([n, t, v]) => `<article><h4>${typo(n)}</h4><p>${typo(t)}</p><small style="font-weight:700;color:var(--doux)">Personnage ${v}</small></article>`).join('')}</div>`,
  reperes: () => `<p class="note">Ce qui suit est vrai, à la connaissance des auteurs. Le reste de la Chronique, Arham, ses proches, ses combats et le col de Sitara La, est inventé.</p><div class="fiches">${REPERES.map(([d, t]) => `<article><p class="date">${typo(d)}</p><p>${typo(t)}</p></article>`).join('')}</div>`,

  lecture(zone, outils, i) {
    const c = SOIREES[i], fin = i === SOIREES.length - 1;
    ecrire($('#titre'), petit.matches ? 'Chapitre ' + (i + 1) : `Livre ${c.livre + 1}, chapitre ${i + 1}`); ecrire($('#titre-ur'), '');
    zone.className = 'uni';
    outils.innerHTML = '<button class="bouton clair" id="sommaire">Tous les chapitres</button>';
    $('#sommaire').onclick = () => aller('recit');
    const paragraphes = c.texte.trim().split(/\n\s*\n/).map(p => `<p>${typo(p.replace(/\s*\n\s*/g, ' '))}</p>`).join('');
    zone.innerHTML = `<article class="lecture"><div class="scene-recit">${Cinema.a(i) ? `<img src="${Cinema.affiche(i)}" alt=""><button class="projeter" id="projeter"><i>${LECTURE_SVG}</i><b>${Cinema.vu(i) ? 'Revoir la scène' : 'Voir la scène'}</b><small>${Cinema.duree(i)}<span>, avec le son</span></small></button><button class="enchainer" id="enchainer" hidden>Scène suivante</button>` : scene(c.scene)}</div><h3>${typo(c.titre)}</h3><p class="ou">${typo(c.lieu)}. ${typo(c.date)}.</p><div class="page">${paragraphes}</div>
      <p class="merci" id="merci"></p><div class="suite">${i ? '<button class="bouton creux" data-aller="-1">Chapitre précédent</button>' : '<span></span>'}${fin ? '' : '<button class="bouton" data-aller="1">Chapitre suivant</button>'}</div></article>`;
    zone.onclick = e => {
      if (e.target.closest('#projeter')) return this.projeter(i);
      if (e.target.closest('#enchainer')) { aller('recit', i + 1); return this.projeter(i + 1); }
      const b = e.target.closest('[data-aller]'); if (!b) return;
      if (b.dataset.aller === '1') this.finir(i);
      const j = i + +b.dataset.aller;
      if (jeu.soireeOuverte(j)) aller('recit', j);
      else annoncer({ ic: '📖', teinte: 2, titre: 'Yusuf souffle sur son thé', texte: `La suite s’ouvre à ${pluriel(SEUILS_SOIREES[j], 'objet')} au musée. Ou touchez « Tout lire maintenant ».`.replace('« ', '«' + NBSP).replace(' »', NBSP + '»') });
    };
    this.suite(i);
    this.oeil?.disconnect();
    this.oeil = new IntersectionObserver(([x]) => { if (x.isIntersecting) this.finir(i); }, { root: zone, threshold: 0.6 });
    setTimeout(() => { const m = $('#merci'); if (m) this.oeil.observe(m); }, 1200);
  },
  /** Une scène vue mène à la suivante, si le chapitre est ouvert. */
  suite(i) { const b = $('#enchainer'); if (!b) return; b.hidden = !(Cinema.vu(i) && Cinema.a(i + 1) && jeu.soireeOuverte(i + 1)); b.parentElement.classList.toggle('deux', !b.hidden); },
  projeter(i) {
    Cinema.jouer(i, (fini, gain, f) => {
      const b = $('#projeter b'); if (b && Cinema.vu(i)) ecrire(b, 'Revoir la scène'); this.suite(i);
      if (gain) annoncer({ ic: '🗡️', teinte: 4, rarete: 3, titre: pluriel(f.justes, 'geste juste', 'gestes justes'), texte: `${rs(gain)} pour la main sûre.`, temps: 6000 }); else if (fini && f.gestesN) annoncer({ ic: '🎞', teinte: 2, titre: 'Fin de la bobine', texte: 'Touchez quand les deux cercles se rejoignent : le coup est parfait.', temps: 6000 });
      sauvegarder();
    });
  },
  finir(i) {
    if (jeu.lire(i)) {
      luesIci++; const h = new Date().getHours();
      if (h >= 22 || h < 4) jeu.e.marques.lectureTard = 1;
      if (luesIci >= 10) jeu.e.marques.lectureLongue = 1;
      Son.cloche(980, 0.08);
    }
    const m = $('#merci'); if (m) ecrire(m, `Chapitre lu, production +5${NBSP}%, pour toujours.`);
  },
  quitter() { this.oeil?.disconnect(); $('#vue').onclick = null; }
};

/* ═══ Relève ═══ */
VUES.releve = {
  titre: 'La Relève', ur: 'وراثت', court: 'Relève',
  rendre(zone, outils) {
    outils.innerHTML = '<p id="libres"></p>';
    const e = jeu.e;
    zone.innerHTML = `<div class="passage"><div><h3>Passer la main</h3><p>Une autre main prend la corde. Vos roupies et vos ateliers repartent de zéro. Votre musée, vos succès, vos lectures et votre héritage restent.</p></div><div class="gros"><span id="gain"></span><small id="gain-t"></small></div><div class="jauge"><i></i></div><button class="bouton" id="passer"></button></div>
      <div class="passage col" id="col"><div><h3>Les nuits du col</h3><p id="col-t"></p></div><div class="gros"><span id="nuits"></span><small id="nuits-t"></small></div><div class="jauge"><i></i></div><button class="bouton" id="tenir"></button></div>
      <h3 style="font-size:25px;margin-bottom:4px">L’héritage d’Arham</h3><p style="color:var(--doux);font-weight:600;margin-bottom:12px">Chaque étoile rapporte 2 % de production, même dépensée. Dépensez-les ici pour des dons qui restent.</p>
      <div class="branches">${HERITAGE.map((b, i) => `<section class="branche"><h3>${picto(glyphe(b.ic))}${typo(b.nom)}</h3>${b.noeuds.map((n, j) => { const k = i * 6 + j, x = NOEUDS[k]; return `<button class="noeud" data-n="${k}"><i>${glyphe('⭐')}</i><div><b>${x.nom}</b><span>${x.texte}</span></div><em></em></button>`; }).join('')}</section>`).join('')}</div>
      <h3 style="font-size:25px;margin:24px 0 2px">Grades</h3><p style="color:var(--doux);font-weight:600">${pluriel(e.releves, 'relève')}. Le dernier grade, Pilier, demande cinquante relèves.</p>
      <div class="echelle">${GRADES.map(([n, t]) => `<span class="${t === jeu.grade ? 'ici' : e.releves >= n ? 'eu' : ''}">${t}</span>`).join('')}</div>`;
    $('#tenir').onclick = () => { if (jeu.tenirNuit()) this.vif(); };
    $('.branches', zone).onclick = ev => { const b = ev.target.closest('.noeud'); if (b && jeu.acheterNoeud(+b.dataset.n)) this.vif(); };
    $('#passer').onclick = () => {
      const g = jeu.etoilesEnAttente; if (!g) return;
      confirmer('Passer la relève ?', `Vous recevez ${pluriel(g, 'étoile')}. Vos roupies et vos ateliers repartent de zéro, tout le reste demeure.`, 'Passer la main', () => {
        const ecart = jeu.e.temps - (this.derniere ?? -1e9); this.derniere = jeu.e.temps;
        if (ecart < 300) jeu.e.marques.releveVite = 1;
        jeu.relever();
      }, false);
    };
  },
  vif() {
    const e = jeu.e, g = jeu.etoilesEnAttente, zone = $('#vue');
    ecrire($('#libres'), pluriel(e.libres, 'étoile') + ' à dépenser');
    const suivante = Math.max(1, e.etoiles + g + 1), a = Partie.totalPour(suivante - 1), b = Partie.totalPour(suivante);
    ecrire($('#gain'), entier(g)); $('#gain').parentNode.classList.toggle('long', g >= 1e9); ecrire($('#gain-t'), g < 2 ? 'étoile à recevoir' : 'étoiles à recevoir');
    $('.passage .jauge', zone).style.setProperty('--part', Math.max(0, Math.min(1, suivante === 1 ? Math.log10(1 + e.total.nombre) / 9 : e.total.moins(a).rapport(b.moins(a)))));
    const p = $('#passer'); p.disabled = !g;
    ecrire(p, g ? `Passer la main et recevoir ${pluriel(g, 'étoile')}` : `Prochaine étoile à ${rs(b)} gagnées en tout`);
    this.col(e);
    $$('.noeud', zone).forEach(n => { const k = +n.dataset.n, pris = !!e.arbre[k], libre = !pris && jeu.noeudOuvert(k) && e.libres >= NOEUDS[k].prix; n.classList.toggle('pris', pris); n.classList.toggle('libre', libre); n.disabled = !libre; ecrire(n.lastElementChild, pris ? '' : pluriel(NOEUDS[k].prix, 'étoile')); });
  },
  /** Après le dernier objet : une minute de travail achète une nuit, qui la multiplie. */
  col(e) {
    const b = $('#tenir'), ouvert = jeu.nuitsOuvertes, prix = ouvert && jeu.prixNuit, fini = ouvert && jeu.derniereNuit;
    ecrire($('#nuits'), entier(e.nuits)); ecrire($('#nuits-t'), e.nuits < 2 ? 'nuit tenue' : 'nuits tenues');
    ecrire($('#col-t'), !ouvert ? `Quand les ${entier(NB_OBJETS)} objets seront au musée, il restera à tenir, une nuit après l’autre, aussi loin que vont les nombres.`
      : fini ? `Le col est tenu jusqu’au bout. Votre trésor ne peut plus grandir${NBSP}: il compte ${entier(Grand.PLAFOND.log + 1)} chiffres.`
        : `La prochaine nuit multiplie toute la production par ${fmt(forceNuits(1, e.nuits))}. Les suivantes, toujours davantage.`);
    $('#col .jauge').style.setProperty('--part', !ouvert ? jeu.nbObjets / NB_OBJETS : fini ? 1 : Math.min(1, e.r.rapport(prix)));
    b.disabled = !ouvert || fini || !e.r.atteint(prix);
    ecrire(b, !ouvert ? `Encore ${pluriel(NB_OBJETS - jeu.nbObjets, 'objet')} à trouver` : fini ? 'Il n’y a plus de nuit' : `Tenir la nuit ${entier(e.nuits + 1)} pour ${rs(prix)}`);
  }
};

/* ═══ Plus ═══ */
function direOuGarde() {
  const p = $('#ou'); if (!p) return;
  const compte = Nuage.etat === 'ouvert';
  ecrire(p, typo(!stockage && !compte ? "Cet appareil refuse d'enregistrer la partie. Copiez le code ci-dessous avant de partir : il la rendra telle quelle."
    : `La partie s'enregistre toute seule ${[stockage && 'sur cet appareil', compte && 'sur votre compte Claude'].filter(Boolean).join(' et ')}. Le code ci-dessous la transporte ailleurs.`));
}
async function generique() {
  try { if (typeof LICENCES_CINE === 'undefined') await Cinema._script('cine/licences.js'); } catch (e) { /* la fiche se passe du texte long */ }
  ouvrirFiche(`<div class="affiche">${scene('ouverture')}</div><div class="corps"><h3>Générique</h3><p>${typo("Les textes, les personnages, les décors, la mise en scène et les mélodies ont été faits pour ce jeu. Merci à ceux qui ont donné le reste.")}</p>
    <dl class="generique">${[['Les corps', 'MakeHuman, domaine public'], ['Les gestes', 'De vrais acteurs, captés à l’université Carnegie Mellon : mocap.cs.cmu.edu, financé par NSF EIA-0196217'], ['La 3D', 'three.js'], ['Les bruits', 'ESC-50, VCSL, Sonic Pi, Wyzowl et Freedoom, découpés et superposés'], ['L’orchestre', 'MuseScore General, de S. Christian Collins, d’après Frank Wen'], ['Les lettres', 'Lalezar de Borna Izadpanah, Cairo, Amiri, Noto Nastaliq Urdu et Noto Emoji, licence libre SIL']].map(([t, d]) => `<dt>${t}</dt><dd>${typo(d)}</dd>`).join('')}</dl>
    ${typeof LICENCES_CINE === 'undefined' ? '' : `<details><summary>Texte des licences</summary><pre>${LICENCES_CINE.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</pre></details>`}<button class="bouton" id="merci-vu">Fermer</button></div>`, d => { $('#merci-vu', d).onclick = fermerFiche; });
}
VUES.plus = {
  titre: 'Plus', ur: 'مزید', court: 'Plus',
  rendre(zone) {
    const o = jeu.e.options, bascule = (cle, t, s, oui = o[cle]) => `<div class="reglage"><span>${t}${s ? `<small>${s}</small>` : ''}</span><button class="bascule" role="switch" data-cle="${cle}" aria-checked="${oui}" aria-label="${t}"></button></div>`;
    zone.innerHTML = `<section class="bloc"><h3>Vos chiffres</h3><div class="mesures" id="mesures"></div></section>
      <section class="bloc"><h3>Réglages</h3>${bascule('son', 'Sons', 'Tabla, clochettes et bansuri')}
        <div class="reglage"><label for="volume">Volume</label><input type="range" id="volume" min="0" max="1" step="0.05" value="${o.volume}"></div>
        ${bascule('effets', 'Vent, pétales et animations', 'À couper si l’appareil chauffe')}
        <div class="reglage"><label for="notation">Écriture des nombres</label><select id="notation">${Object.entries(NOTATIONS).map(([k, t]) => `<option value="${k}"${k === o.notation ? ' selected' : ''}>${t}</option>`).join('')}</select></div>
        ${jeu.h.autoObjets ? bascule('autoObjets', 'Le commis achète les objets') : ''}${jeu.h.autoAteliers ? bascule('autoAteliers', 'Le contremaître agrandit les ateliers') : ''}</section>
      <section class="bloc"><h3>Sauvegarde</h3><p id="ou"></p>
        <textarea id="code" spellcheck="false" aria-label="Code de sauvegarde" placeholder="Touchez « Copier ma partie », ou collez ici un code ARHAM1 puis touchez « Charger ce code »."></textarea>
        <div class="ligne"><button class="bouton" id="copier">Copier ma partie</button><button class="bouton clair" id="charger">Charger ce code</button><button class="bouton creux" id="effacer">Tout effacer</button></div></section>
      <section class="bloc"><h3>À propos</h3><p>Arham Clicker, version 2. ${entier(NB_OBJETS)} objets, ${entier(NB_SUCCES)} succès, trente chapitres et ${NB_FILMS === 30 ? 'trente' : NB_FILMS} scènes en trois dimensions. Arham est une fiction. Les objets viennent de la culture pakistanaise ; certaines provenances sont des noms de fantaisie.</p><div class="ligne"><button class="bouton creux" id="generique">Générique et licences</button></div>${window.claude?.use ? '<div class="ligne"><claude-share></claude-share><claude-comment></claude-comment></div>' : ''}</section>`;
    zone.onclick = e => {
      const b = e.target.closest('.bascule');
      if (b) { const c = b.dataset.cle; o[c] = !o[c]; b.setAttribute('aria-checked', o[c]); appliquerOptions(); if (c === 'son') { Son.ouvrir(); setTimeout(() => Son.achat(), 60); } }
    };
    $('#volume').oninput = e => { o.volume = +e.target.value; appliquerOptions(); };
    $('#volume').onchange = () => { Son.ouvrir(); Son.frappe && Son.pret && Son.frappe('dha', 0.7); };
    $('#notation').onchange = e => { o.notation = e.target.value; if (o.notation === 'desi') jeu.e.marques.desi = 1; appliquerOptions(); this.vif(); };
    direOuGarde();
    const code = $('#code');
    $('#copier').onclick = async () => {
      code.value = exporter(jeu.e); code.select(); jeu.e.marques.copie = 1;
      let ok = false; try { await navigator.clipboard.writeText(code.value); ok = true; } catch (e) { try { ok = document.execCommand('copy'); } catch (f) { /* le texte reste sélectionné */ } }
      annoncer({ ic: '💾', teinte: 2, titre: ok ? 'Partie copiée' : 'Code prêt', texte: ok ? 'Collez-la où vous voulez.' : 'Copiez le texte sélectionné.' });
    };
    $('#charger').onclick = () => {
      let e2; try { e2 = importer(code.value); } catch (x) { return annoncer({ ic: '❓', teinte: 0, titre: 'Code illisible', texte: 'Il doit commencer par ARHAM1 et être complet.' }); }
      confirmer('Charger cette partie ?', `Elle compte ${pluriel(e2.objets.reduce((a, b) => a + b, 0), 'objet')} et ${pluriel(e2.etoiles, 'étoile')}. La partie en cours sera remplacée.`, 'Charger', () => { remplacerPartie(e2); Nuage.envoyer(); });
    };
    $('#generique').onclick = generique;
    $('#effacer').onclick = () => confirmer('Tout effacer ?', 'Roupies, objets, succès, héritage : tout disparaît, sans retour possible.', 'Tout effacer', () => { remplacerPartie(nouvelEtat()); Nuage.envoyer(); aller('watan'); accueillir(); });
  },
  vif() {
    const e = jeu.e, m = $('#mesures'); if (!m) return;
    const l = [['Roupies gagnées en tout', rs(e.total)], ['Gagnées à la main', rs(e.parMain)], ['Dépensées', rs(e.depense)], ['Production', parSeconde(jeu.rps)], ['Meilleure production', parSeconde(e.meilleurDebit)], ['Levers du drapeau', entier(e.clics)], ['Coups de maître', entier(e.maitres)], ['Meilleur lever', rs(e.meilleurClic)], ['Plus long combo', pluriel(e.comboMax, 'lever')],
      ['Ateliers', entier(e.nb.reduce((a, b) => a + b, 0))], ['Objets au musée', `${entier(jeu.nbObjets)} sur ${entier(NB_OBJETS)}`], ['Succès', `${entier(jeu.nbSucces)} sur ${entier(NB_SUCCES)}`], ['Chapitres lus', `${e.lus.reduce((a, b) => a + b, 0)} sur ${SOIREES.length}`], ['Cerfs-volants attrapés', entier(e.cerfs.reduce((a, b) => a + b, 0))], ['Cerfs-volants manqués', entier(e.manques)], ['Relèves', entier(e.releves)], ['Étoiles', entier(e.etoiles)], ['Temps de jeu', duree(e.temps)], ['Temps d’absence', duree(e.absent)]];
    if (m.children.length !== l.length) m.innerHTML = l.map(([t]) => `<div><span>${t}</span><b></b></div>`).join('');
    l.forEach(([, v], i) => ecrire(m.children[i].lastElementChild, v));
  },
  quitter() { $('#vue').onclick = null; }
};
