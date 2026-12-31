'use strict';
/* Mise en route : lecture de la partie, boucle du temps, événements du moteur, sauvegarde. */

function lireSauvegarde() {
  try { const t = localStorage.getItem(CLE_SAUVEGARDE); return t ? deserialiser(t) : null; }
  catch (e) { console.warn('Sauvegarde ignorée :', e.message); return null; }
}
let stockage = true, averti = false;                              // stockage : faux si l'appareil refuse d'enregistrer
function sauvegarder(tout) {
  if (!jeu) return;
  jeu.e.vu = Date.now();
  try { localStorage.setItem(CLE_SAUVEGARDE, serialiser(jeu.e)); stockage = true; }
  catch (e) { stockage = false; avertirStockage(); }
  Nuage.suivre(tout === true);
}
/** Ni l'appareil ni le compte ne gardent la partie : on le dit, une seule fois. */
function avertirStockage() {
  if (averti || stockage || Nuage.etat === 'ouvert' || (Nuage.etat === 'attente' && performance.now() < 25000)) return;
  averti = true;
  annoncer({ ic: '💾', teinte: 0, rarete: 0, titre: 'Rien ne s’enregistre ici', texte: 'Copiez votre partie dans « Plus » avant de partir.', temps: 9000, action: () => aller('plus') });
}
/** `neuve` : tout recommence, l'ouverture comprise ; sinon, celui qui l'a déjà vue ici ne la revoit pas. */
function remplacerPartie(etat, neuve = false) {
  if (!neuve && jeu?.e.marques.scene0) etat.marques.scene0 ||= 1;
  brancher(new Partie(etat)); sauvegarder(); appliquerOptions();
  col.allumer(jeu.e.record); col.poserPierres(jeu.e.marques.cairn || 0);
  VUES.bazar.filtre = { ...FILTRE_VIDE }; majHud(); majEffets(); majPastilles(); aller(vue);
}

function appliquerOptions() {
  const o = jeu.e.options;
  Son.actif = o.son; Son.regler(o.volume); Musique.actif = o.musique; Musique.veiller(); majHautParleur(); choisirNotation(o.notation);
  document.body.classList.toggle('calme', !o.effets);
  col.drapeau.fait = 0;
}

/* ── ce que le moteur raconte ── */
function brancher(partie) {
  jeu = partie;
  const vif = () => VUES[vue].vif?.();
  jeu.sur('atelier', ({ i, premier, palier }) => {
    col.allumer(jeu.e.record);
    if (premier) { Son.palier(); annoncer({ ic: ATELIERS[i].ic, teinte: ATELIERS[i].teinte, rarete: 1, titre: ATELIERS[i].nom + ' ouvre ses portes', texte: `Une lumière de plus dans la vallée, et ${PAR_ATELIER} objets au bazar.`, action: () => ouvrirAtelier(i) }); }
    else if (palier) Son.palier(); else Son.achat();
    if (vue === 'watan') { if (premier) VUES.watan.monter(); vif(); }
    if (vue === 'bazar' && premier) VUES.bazar.trier();
  });
  jeu.sur('objet', ({ id }) => { Son.objet(rareteDe(id)); if (vue === 'bazar') VUES.bazar.trier(); });
  jeu.sur('objets', ({ ids }) => {
    Son.objet(ids.reduce((m, id) => Math.max(m, rareteDe(id)), 0));
    if (vue === 'bazar') VUES.bazar.trier();
    if (ids.length > 1 && !jeu.h.autoObjets) annoncer({ ic: '🛍', teinte: 4, rarete: 2, titre: `${pluriel(ids.length, 'objet')} de plus`, texte: `Dont ${objet(ids[ids.length - 1]).nom}.` });
  });
  jeu.sur('niveau', ({ n }) => { if (n % NIVEAUX_STADE) Son.achat(); else Son.palier(); if (vue === 'bazar') VUES.bazar.trier(); });
  jeu.sur('niveaux', ({ n }) => {
    Son.achat(); if (vue === 'bazar') VUES.bazar.trier();
    if (n > 1 && !jeu.h.autoObjets) annoncer({ ic: '🔧', teinte: 1, rarete: 2, titre: `${pluriel(n, 'amélioration')} de plus`, texte: 'Le pays tourne plus vite.' });
  });
  jeu.sur('soiree', () => { Son.chapitre(); Cinema.plusTard = false; });                       // Cinema.guetter la lance dès que la place est libre
  jeu.sur('cerf', ({ type }) => (Cinema.ouvert ? Cinema.cerf = type : lancerCerf(type)));   // un cerf-volant attend la fin du film
  jeu.sur('attrape', ({ type, gain, duree: d }) => {
    Son.attrape();
    if (dernierCerf === type) jeu.e.marques.doublon = 1; dernierCerf = type;
    const c = CERFS[type];
    annoncer({ ic: c.ic, teinte: 4, rarete: 4, titre: c.nom, texte: gain ? `${c.t} : ${rs(gain)}.` : `${c.t} pendant ${duree(d)}.`, temps: 5200 });
    majEffets();
  });
  jeu.sur('elan', ({ i, gain, duree: d }) => { Son.attrape(); if (ELANS[i].id !== 'toit') annoncer({ ic: ELANS[i].ic, teinte: 3, rarete: 2, titre: ELANS[i].nom, texte: gain ? `${rs(gain)} d’un coup.` : `${ELANS[i].t}.` }); majEffets(); });
  jeu.sur('noeud', ({ i }) => { Son.objet(4); annoncer({ ic: '⭐', teinte: 1, rarete: 4, titre: NOEUDS[i].nom, texte: NOEUDS[i].texte }); });
  jeu.sur('nuit', ({ n }) => { Son.cloche(); annoncer({ ic: '🌙', teinte: 1, rarete: 3, titre: `Nuit ${entier(n)} tenue`, texte: `La cloche a sonné. Production ×${fmt(forceNuits(1, n - 1))}.` }); });
  let pleinDit = false;                                         // au plafond, chaque achat vide puis remplit la bourse : on ne le dit qu'une fois
  jeu.sur('plein', () => pleinDit || (pleinDit = true, annoncer({ ic: '👑', teinte: 4, rarete: 4, titre: 'La bourse est pleine', texte: `Elle compte ${entier(Grand.PLAFOND.log + 1)} chiffres. Le jeu ne sait pas compter plus loin.`, temps: 9000 })));
  jeu.sur('releve', ({ gain }) => {
    Son.releve(); col.allumer(jeu.e.nb); setTimeout(() => col.allumer(jeu.e.record), 2600);
    ouvrirFiche(`<div class="affiche">${scene('ligne')}</div><div class="corps"><h3>La relève est faite</h3><p>${pluriel(gain, 'étoile')} de plus. Vous voilà ${jeu.grade}. Le drapeau n’a pas touché terre.</p><button class="bouton" id="suite">Lever le drapeau</button></div>`, f => { $('#suite', f).onclick = () => { fermerFiche(); aller('watan'); }; });
    if (vue === 'releve') aller('releve');
    sauvegarder(true);
  });
  jeu.sur('lu', () => { majPastilles(); majHud(); });
  jeu.sur('succes', liste => { if (muet) return; annoncerSucces(liste); if (vue === 'succes') VUES.succes.bilan(); });
}
let muet = false;

function majPastilles() {
  const e = jeu.e;
  const neufs = SOIREES.filter((_, i) => jeu.soireeOuverte(i) && !Cinema.vu(i)).length;
  pastille('recit', neufs ? String(neufs) : null);
  let n = 0; for (const id of ORDRE_PRIX) { const p = jeu.prixObjet(id); if (!e.r.atteint(p)) break; if (jeu.disponible(id) && ++n > 98) break; }
  for (let c = 0; c < e.niveaux.length && n < 99; c++) if (jeu.chantierOuvert(c) && e.r.atteint(jeu.prixNiveau(c))) n++;
  pastille('bazar', n ? (n > 98 ? '99+' : String(n)) : null);
  const heritage = NOEUDS.some((x, i) => !e.arbre[i] && jeu.noeudOuvert(i) && e.libres >= x.prix), g = jeu.etoilesEnAttente;
  pastille('releve', heritage || g > Math.max(0, e.etoiles * 0.25) ? '' : null);
}

/* ── taille du décor ── */
function tailler() {
  const s = $('#scene'), W = s.clientWidth, H = s.clientHeight;
  if (replie()) { Envol.tailler(W, H); return; }
  if (!W || !H) return;
  const hudBas = $('.debits').getBoundingClientRect().bottom - s.getBoundingClientRect().top + 6;
  Envol.tailler(W, H);
  col.dimensionner(W, H, hudBas, petit.matches ? Math.max(34, H * 0.1) : Math.max(92, Math.min(120, H * 0.12)));
}

/* ── les secrets du paysage ── */
function installerPaysage() {
  $('#scene').addEventListener('click', e => {
    const s = e.target.closest('[data-secret]')?.dataset.secret; if (!s) return;
    Son.ouvrir();
    const r = $('#scene').getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    if (s === 'etoile') { marquer('etoile'); Son.melodie([12, 16, 19, 24], 0.12, 0.1); Envol.petales(x, y, 8); Envol.texte(x, y, 'Sitara La', true); }
    if (s === 'cairn') { marquer('cairn'); col.poserPierres(jeu.e.marques.cairn); if (Son.pret) Son.frappe('ka', 0.8); Envol.texte(x, y - 10, 'Une pierre de plus', false); }
    if (s === 'theiere') { marquer('theiere'); if (Son.pret) Son.cloche(2100, 0.06); const n = jeu.e.marques.theiere; Envol.texte(x, y - 20, n === 14 ? 'Quatorze tasses' : n < 14 ? typo("Le thé d'abord") : pluriel(n, 'tasse'), n === 14); }
  });
  $('#logo').addEventListener('click', () => { marquer('titre'); Son.ouvrir(); Son.klaxon(); });
}

/* ── le premier lancement : l'avertissement, le film d'ouverture, puis le drapeau ── */
async function ouverture() {
  if (!Cinema.vu(-1)) await Cinema.jouer(-1);
  if (!jeu.e.clics && !fiche.open) { Son.chapitre(); annoncer({ ic: '🇵🇰', teinte: 2, rarete: 3, titre: 'Levez le drapeau', texte: 'Touchez-le, encore et encore.', temps: 9000 }); }
}
/** Ce que les ateliers ont rapporté depuis la dernière fois : [durée, gain]. */
function rattraper(vu) {
  const s = (Date.now() - vu) / 1000;
  let gain = Grand.ZERO;
  if (s > 60) { gain = jeu.absence(s); if (s >= 86400) jeu.e.marques.retour = 1; }
  muet = true; jeu.verifierSucces(); muet = false;                 // rien à annoncer au chargement
  return [s, gain];
}
function raconterAbsence(s, gain, revenue) {
  const texte = [revenue && 'Votre compte l’avait gardée.', gain.m > 0 && `Pendant ${duree(s)} d’absence, vos ateliers ont rapporté ${rs(gain)}.`].filter(Boolean).join(' ');
  ouvrirFiche(`<div class="affiche">${scene('retour')}</div><div class="corps"><h3>${revenue ? 'Votre partie est revenue' : 'Le thé est encore chaud'}</h3><p>${texte}</p><button class="bouton" id="debuter">Reprendre la corde</button></div>`, f => { $('#debuter', f).onclick = () => { Son.ouvrir(); fermerFiche(); }; });
}

/* ── le temps ── */
let dernierT = 0, tHud = 0, tVue = 0, tSec = 0, tSauve = 0, tChevre = 45, dernierGeste = performance.now();
function ecouler(dt) {
  if (dt > 60) { jeu.absence(dt, true); return; }
  while (dt > 0) { const p = Math.min(dt, 0.5); jeu.avancer(p); dt -= p; }
}
function boucle(ms) {
  requestAnimationFrame(boucle);
  const dt = Math.max(0, (ms - dernierT) / 1000); if (!dernierT) { dernierT = ms; return; }
  dernierT = ms;
  ecouler(dt);
  const d = Math.min(dt, 0.1);
  if (!Cinema.ouvert) { if (!replie()) col.dessiner(ms / 1000, d, anime()); Envol.dessiner(d); }   // pendant un film, la carte graphique est à lui
  if ((tHud += dt) > 0.09) { tHud = 0; majHud(); }
  if ((tVue += dt) > 0.24) { tVue = 0; if (!document.hidden) { majEffets(); VUES[vue].vif?.(); } }
  if ((tSec += dt) > 1) {
    tSec = 0; Son.veiller(); jeu.verifierSucces(); majPastilles(); Cinema.guetter();
    if (ms - dernierGeste > 300000) jeu.e.marques.silence = 1;
  }
  if ((tSauve += dt) > 15) { tSauve = 0; sauvegarder(); }
  if ((tChevre -= dt) < 0 && !Cinema.ouvert) { tChevre = 90 + Math.random() * 150; sortirChevre(); }
}

function noterJour() {
  const d = new Date(), jour = d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(), m = jeu.e.marques;
  if (m.dernierJour !== jour) { m.dernierJour = jour; m.jours = (m.jours || 0) + 1; }
}

function demarrer(garde) {
  let etat = null;
  try { if (garde && garde.partie) etat = deserialiser(garde.partie); } catch (e) { etat = null; }
  etat ||= lireSauvegarde();
  const nouvelle = !etat;
  col = new Col($('#scene'));
  brancher(new Partie(etat || nouvelEtat()));
  installerNav(); installerHud(); installerHautParleur(); installerClics(); installerPaysage();
  appliquerOptions();
  col.allumees = jeu.e.record; col.pierres = Math.min(7, jeu.e.marques.cairn || 0);
  noterJour();
  const [s, gain] = rattraper(jeu.e.vu);
  majHud(); majEffets(); aller('watan'); majPastilles(); tailler();
  ouverture().then(() => { if (!nouvelle && gain.m && !fiche.open) raconterAbsence(s, gain); });
  new ResizeObserver(() => { clearTimeout(tailler.t); tailler.t = setTimeout(tailler, 60); }).observe($('#scene'));
  for (const m of [petit, couche]) m.addEventListener('change', () => { aller(vue); tailler(); });
  document.fonts?.ready.then(tailler);
  requestAnimationFrame(boucle);

  for (const t of ['pointerdown', 'keydown', 'wheel']) addEventListener(t, () => { dernierGeste = performance.now(); }, { passive: true });
  for (const t of ['pointerup', 'keydown']) addEventListener(t, () => { if (!Cinema.ouvert) Son.ouvrir(); }, { passive: true });   // n'importe quel geste rouvre un son endormi
  try { navigator.mediaDevices?.addEventListener('devicechange', () => { clearTimeout(Son._t); Son._t = setTimeout(() => Son.renouer(), 600); }); } catch (e) { /* l'appareil ne le dit pas */ }
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || fiche.open || Cinema.ouvert) return;
    const id = Object.keys(ICONES)[+e.key - 1]; if (id) aller(id);
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) sauvegarder(true); else noterJour(); });
  addEventListener('pagehide', () => sauvegarder(true));
  addEventListener('beforeunload', () => sauvegarder());
  addEventListener('contextmenu', e => { if (!/INPUT|TEXTAREA/.test(e.target.tagName)) e.preventDefault(); });
  window.claude?.hot?.snapshot?.(() => ({ partie: serialiser(jeu.e) }));
  Nuage.ouvrir(nouvelle); MiseAJour.ouvrir();
}
if (window.claude?.hot?.ready) window.claude.hot.ready(demarrer); else demarrer(window.claude?.hot?.data);
