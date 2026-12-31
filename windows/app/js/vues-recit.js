'use strict';
/* Scènes (les films, à revoir), Relève (l'héritage), Plus (chiffres, réglages, sauvegarde). */

/* ═══ Scènes : l'histoire se joue toute seule, au cinéma ; ici, on ne fait que revoir ═══ */
const LECTURE_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 1.800 22 12 4 22.200z"/></svg>';
VUES.recit = {
  titre: 'Les scènes', ur: 'داستان', court: 'Scènes',
  rendre(zone, outils) {
    const vues = SOIREES.filter((_, i) => Cinema.vu(i)).length; let i = 0;
    outils.innerHTML = `<p>${vues} sur ${SOIREES.length}</p>`;
    const carte = (k, date, plus = '') => (k < 0 || jeu.soireeOuverte(k)
      ? `<button class="chapitre${plus}" data-scene="${k}"><div class="vignette"><img src="${Cinema.affiche(k)}" alt="" loading="lazy"></div><span class="bobine${Cinema.vu(k) ? ' vue' : ''}">${LECTURE_SVG}</span><div class="legende"><h4>${Cinema.titre(k)}</h4><small>${typo(date)} · ${Cinema.duree(k)}</small></div>${Cinema.vu(k) ? '' : '<span class="neuf">À voir</span>'}</button>`
      : `<div class="chapitre close"><div class="vignette">Se joue à ${pluriel(SEUILS_SOIREES[k], 'objet')} au musée</div><div class="legende"><h4>${Cinema.titre(k)}</h4><small>${typo(date)}</small></div></div>`);
    zone.innerHTML = carte(-1, 'Avant tout le reste', ' grand') + LIVRES.map((l, n) => `<section class="livre"><h3>${typo(l.titre)}</h3><p>Acte ${romain(n + 1)}, ${typo(l.periode)}</p><div class="chapitres">${l.chapitres.map(c => carte(i++, c.date)).join('')}</div></section>`).join('');
    zone.onclick = e => { const c = e.target.closest('[data-scene]'); if (!c) return; const k = +c.dataset.scene, revoir = !!Cinema.vu(k); Son.ouvrir(); if (!revoir) Cinema.plusTard = false; Cinema.jouer(k, { revoir }).then(() => { if (vue === 'recit') { const y = zone.scrollTop; aller('recit'); zone.scrollTop = y; } }); };
  },
  quitter() { $('#vue').onclick = null; }
};

/* ═══ Relève ═══ */
VUES.releve = {
  titre: 'La Relève', ur: 'وراثت', court: 'Relève',
  rendre(zone, outils) {
    outils.innerHTML = '<p id="libres"></p>';
    const e = jeu.e;
    zone.innerHTML = `<div class="passage"><div><h3>Passer la main</h3><p>Une autre main prend la corde. Vos roupies et vos ateliers repartent de zéro. Votre musée, vos succès, vos scènes et votre héritage restent.</p></div><div class="gros"><span id="gain"></span><small id="gain-t"></small></div><div class="jauge"><i></i></div><button class="bouton" id="passer"></button></div>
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
    ecrire(p, g ? `Passer la main et recevoir ${pluriel(g, 'étoile')}` : e.total.atteint(Grand.PLAFOND) ? 'Toutes les étoiles sont à vous' : `Prochaine étoile à ${rs(b)} gagnées en tout`);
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
  ouvrirFiche(`<div class="affiche">${scene('ouverture')}</div><div class="corps"><h3>Générique</h3><p>${typo("L'histoire, les personnages, les décors, la mise en scène et la musique ont été faits pour ce jeu. Merci à ceux qui ont donné le reste.")}</p>
    <dl class="generique">${[['Les voix', 'ElevenLabs (elevenlabs.io), voix de synthèse, usage non commercial'], ['Les corps', 'MakeHuman, domaine public'], ['Les matières', 'ambientCG, domaine public'], ['Les gestes', 'De vrais acteurs, captés à l’université Carnegie Mellon : mocap.cs.cmu.edu, financé par NSF EIA-0196217'], ['La 3D', 'three.js'], ['Les bruits', 'ESC-50, VCSL, Sonic Pi, Wyzowl et Freedoom, découpés et superposés'], ['L’orchestre', 'MuseScore General, de S. Christian Collins, d’après Frank Wen'], ['Les lettres', 'Lalezar de Borna Izadpanah, Cairo, Amiri, Noto Nastaliq Urdu et Noto Emoji, licence libre SIL']].map(([t, d]) => `<dt>${t}</dt><dd>${typo(d)}</dd>`).join('')}</dl>
    ${typeof LICENCES_CINE === 'undefined' ? '' : `<details><summary>Texte des licences</summary><pre>${LICENCES_CINE.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</pre></details>`}<button class="bouton" id="merci-vu">Fermer</button></div>`, d => { $('#merci-vu', d).onclick = fermerFiche; });
}
VUES.plus = {
  titre: 'Plus', ur: 'مزید', court: 'Plus',
  rendre(zone) {
    const o = jeu.e.options, bascule = (cle, t, s, oui = o[cle]) => `<div class="reglage"><span>${t}${s ? `<small>${s}</small>` : ''}</span><button class="bascule" role="switch" data-cle="${cle}" aria-checked="${oui}" aria-label="${t}"></button></div>`;
    zone.innerHTML = `<section class="bloc"><h3>Vos chiffres</h3><div class="mesures" id="mesures"></div></section>
      <section class="bloc"><h3>Réglages</h3>${bascule('son', 'Sons', 'Tabla, clochettes, et les voix des scènes')}
        ${bascule('musique', 'Musique de fond', 'Doucement, entre les scènes')}
        <div class="reglage"><label for="volume">Volume</label><input type="range" id="volume" min="0" max="1" step="0.05" value="${o.volume}"></div>
        ${bascule('sousTitres', 'Sous-titres dans les scènes', 'Tout s’entend ; ceci l’écrit aussi')}
        ${bascule('effets', 'Vent, pétales et animations', 'À couper si l’appareil chauffe')}
        <div class="reglage"><label for="notation">Écriture des nombres</label><select id="notation">${Object.entries(NOTATIONS).map(([k, t]) => `<option value="${k}"${k === o.notation ? ' selected' : ''}>${t}</option>`).join('')}</select></div>
        ${jeu.h.autoObjets ? bascule('autoObjets', 'Le commis achète les objets') : ''}${jeu.h.autoAteliers ? bascule('autoAteliers', 'Le contremaître agrandit les ateliers') : ''}</section>
      ${MiseAJour.bloc(bascule)}
      <section class="bloc"><h3>Sauvegarde</h3><p id="ou"></p>
        <textarea id="code" spellcheck="false" aria-label="Code de sauvegarde" placeholder="Touchez « Copier ma partie », ou collez ici un code ARHAM1 puis touchez « Charger ce code »."></textarea>
        <div class="ligne"><button class="bouton" id="copier">Copier ma partie</button><button class="bouton clair" id="charger">Charger ce code</button><button class="bouton creux" id="effacer">Tout effacer</button></div></section>
      <section class="bloc"><h3>À propos</h3><p>Arham Clicker, version ${MiseAJour.etat.numero ? MiseAJour.nom(MiseAJour.etat.numero) : '3'}. ${entier(NB_OBJETS)} objets, ${entier(NB_AMELIORATIONS)} améliorations, ${entier(NB_SUCCES)} succès, un film d’ouverture et trente scènes en trois dimensions, toutes doublées. Les objets viennent de la culture pakistanaise ; certaines provenances sont des noms de fantaisie.</p><p>${typo(AVIS)}</p><div class="ligne"><button class="bouton creux" id="generique">Générique et licences</button><button class="bouton creux" id="reperes">Ce qui est vrai</button></div>${window.claude?.use ? '<div class="ligne"><claude-share></claude-share><claude-comment></claude-comment></div>' : ''}</section>`;
    zone.onclick = e => {
      const b = e.target.closest('.bascule');
      if (b) { const c = b.dataset.cle; o[c] = !o[c]; b.setAttribute('aria-checked', o[c]); appliquerOptions(); if (c === 'son') { Son.ouvrir(); setTimeout(() => Son.achat(), 60); } if (c === 'majAuto') MiseAJour.guetter(); }
    };
    $('#volume').oninput = e => { o.volume = +e.target.value; appliquerOptions(); };
    $('#volume').onchange = () => { Son.ouvrir(); Son.frappe && Son.pret && Son.frappe('dha', 0.7); };
    $('#notation').onchange = e => { o.notation = e.target.value; if (o.notation === 'desi') jeu.e.marques.desi = 1; appliquerOptions(); this.vif(); };
    direOuGarde(); MiseAJour.brancher();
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
    $('#reperes').onclick = () => ouvrirFiche(`<div class="corps" style="padding-top:62px"><h3>Ce qui est vrai</h3><p>${typo("L'histoire est inventée ; elle traverse de vrais événements. Les voici, à la connaissance des auteurs.")}</p><div class="fiches" style="margin-top:14px">${REPERES.map(([d, t]) => `<article><p class="date">${typo(d)}</p><p>${typo(t)}</p></article>`).join('')}</div></div>`);
    $('#effacer').onclick = () => confirmer('Tout effacer ?', 'Roupies, objets, succès, héritage : tout disparaît, sans retour possible.', 'Tout effacer', () => { remplacerPartie(nouvelEtat(), true); Nuage.envoyer(); aller('watan'); ouverture(); });
  },
  vif() {
    const e = jeu.e, m = $('#mesures'); if (!m) return;
    const l = [['Roupies gagnées en tout', rs(e.total)], ['Gagnées à la main', rs(e.parMain)], ['Dépensées', rs(e.depense)], ['Production', parSeconde(jeu.rps)], ['Meilleure production', parSeconde(e.meilleurDebit)], ['Levers du drapeau', entier(e.clics)], ['Coups de maître', entier(e.maitres)], ['Meilleur lever', rs(e.meilleurClic)], ['Plus long combo', pluriel(e.comboMax, 'lever')],
      ['Ateliers', entier(e.nb.reduce((a, b) => a + b, 0))], ['Objets au musée', `${entier(jeu.nbObjets)} sur ${entier(NB_OBJETS)}`], ['Améliorations', `${entier(jeu.nbNiveaux)} sur ${entier(NB_AMELIORATIONS)}`], ['Succès', `${entier(jeu.nbSucces)} sur ${entier(NB_SUCCES)}`], ['Scènes atteintes', `${e.lus.reduce((a, b) => a + b, 0)} sur ${SOIREES.length}`], ['Cerfs-volants attrapés', entier(e.cerfs.reduce((a, b) => a + b, 0))], ['Cerfs-volants manqués', entier(e.manques)], ['Relèves', entier(e.releves)], ['Étoiles', entier(e.etoiles)], ['Temps de jeu', duree(e.temps)], ['Temps d’absence', duree(e.absent)]];
    if (m.children.length !== l.length) m.innerHTML = l.map(([t]) => `<div><span>${t}</span><b></b></div>`).join('');
    l.forEach(([, v], i) => ecrire(m.children[i].lastElementChild, v));
  },
  quitter() { $('#vue').onclick = null; }
};
