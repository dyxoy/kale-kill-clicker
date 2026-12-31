'use strict';
/* Le cadre de l'interface : navigation, compteur, annonces, fiches, cerfs-volants, clics. */

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
/** Écrit un texte seulement s'il a changé : appelé des dizaines de fois par seconde. */
const ecrire = (el, texte) => { if (el && el._t !== texte) { el._t = texte; el.textContent = texte; } };
const picto = c => `<span class="picto" aria-hidden="true">${c}</span>`;
const rs = x => fmt(x) + NBSP + 'Rs';
const parSeconde = x => rs(x) + ' par seconde';

let jeu, col;
const reduit = matchMedia('(prefers-reduced-motion: reduce)');
const petit = matchMedia('(max-width: 899px)');
const couche = matchMedia('(max-width: 899px) and (orientation: landscape) and (max-height: 520px)');
/** Sur téléphone debout, hors du Watan et du bazar, la scène se replie en une barre. */
const replie = () => petit.matches && !couche.matches && vue !== 'watan' && vue !== 'bazar';
const anime = () => jeu.e.options.effets && !reduit.matches;

/* ── navigation ── */
const ICONES = {
  watan: '<path d="M.8 20.500 8.400 8l3.700 6 2.500-3.900 6.500 10.400zM17.600 1.800l1.150 2.330 2.570.37-1.860 1.810.44 2.560-2.300-1.210-2.300 1.210.44-2.560L13.880 4.500l2.570-.37z"/>',
  bazar: '<path d="M3.200 3h17.600L23 9.500a3.300 3.300 0 0 1-5.600 2.300 3.700 3.700 0 0 1-5.400 0 3.700 3.700 0 0 1-5.400 0A3.300 3.300 0 0 1 1 9.500z"/><path d="M3.500 14.200h2.200V19h6.100v-4.800h8.700V22h-17zm10.300 2V19h4.500v-2.800z" fill-rule="evenodd"/>',
  musee: '<path d="M2 2h20v2.600H2z"/><path fill-rule="evenodd" d="M3 6h18v16h-4.200v-6.200c0-2.700-3.100-3.700-4.800-6.300-1.700 2.600-4.800 3.600-4.800 6.300V22H3z"/>',
  succes: '<path fill-rule="evenodd" d="M12 1l2.300 2.100 3-.6 1 2.900 2.900 1-.6 3L22.700 12l-2.100 2.300.6 3-2.900 1-1 2.900-3-.6L12 23l-2.300-2.400-3 .6-1-2.900-2.900-1 .6-3L1.300 12l2.100-2.600-.6-3 2.900-1 1-2.900 3 .6zm0 5.400l-1.700 3.700-4 .4 3 2.700-.9 4 3.600-2.100 3.600 2.100-.9-4 3-2.700-4-.4z"/>',
  recit: '<path d="M1.900 6.500 20.600 1.500l.9 3.400L2.800 9.900z"/><path fill-rule="evenodd" d="M2 11h20v10a1.500 1.500 0 0 1-1.500 1.500h-17A1.500 1.500 0 0 1 2 21zm7.800 2.700v6l5.400-3z"/>',
  releve: '<path d="M3 1.500h2.400v21H3zM6.600 3H22l-3.600 5.200L22 13.400H6.600z"/>',
  plus: '<path d="M2 5h10v2.600H2zM18.500 5H22v2.600h-3.500zM13 2.800h4.500v7H13zM2 16.400h4.500V19H2zM13 16.400h9V19h-9zM7.500 14.200H12v7H7.500z"/>'
};
const VUES = {};
let vue = 'watan';

function installerNav() {
  $('#nav').innerHTML = Object.keys(ICONES).map(id => `<button data-vue="${id}"><svg viewBox="0 0 24 24" aria-hidden="true">${ICONES[id]}</svg>${VUES[id].court}<em hidden></em></button>`).join('');
  $('#nav').addEventListener('click', e => { const b = e.target.closest('button'); if (b) aller(b.dataset.vue); });
}

function aller(id, ...args) {
  VUES[vue]?.quitter?.();
  vue = id;
  const v = VUES[id], zone = $('#vue'), pliee = document.body.classList.contains('replie');
  document.body.dataset.vue = id; document.body.classList.toggle('replie', replie());
  ecrire($('#titre'), v.titre); ecrire($('#titre-ur'), v.ur); $('.entete').classList.remove('etroit');
  $$('#nav button').forEach(b => { b.classList.toggle('ici', b.dataset.vue === id); b.setAttribute('aria-current', b.dataset.vue === id ? 'page' : 'false'); });
  $('#outils').innerHTML = ''; zone.innerHTML = ''; zone.className = ''; zone.scrollTop = 0;
  v.rendre(zone, $('#outils'), ...args);
  v.vif?.();
  if (pliee !== replie()) tailler();
}

function pastille(id, texte) {
  const em = $(`#nav [data-vue=${id}] em`);
  if (em) { em.hidden = texte === null; ecrire(em, texte || ''); }
}

/* ── le compteur ── */
const hud = {};
function installerHud() {
  Object.assign(hud, { r: $('#roupies'), s: $('#suffixe'), d: $('#debit'), c: $('#par-clic'), g: $('#grade'), combo: $('#combo'), effets: $('#effets'), elans: $('#elans') });
  $('#mini').innerHTML = `<svg viewBox="0 0 150 100">${DRAPEAU_SVG}</svg>`;
  hud.elans.innerHTML = ELANS.map((x, i) => `<button data-i="${i}" hidden aria-label="${x.nom}" title="${x.nom} : ${x.t}">${picto(glyphe(x.ic))}<small></small></button>`).join('');
  hud.elans.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    Son.ouvrir();
    const i = +b.dataset.i;
    if (!jeu.elancer(i)) annoncer({ ic: ELANS[i].ic, teinte: 3, titre: ELANS[i].nom, texte: `Prêt dans ${duree(jeu.attenteElan(i))}. ${ELANS[i].t}.` });
  });
}

/* Le haut-parleur : le son se coupe et se remet depuis l'écran principal. */
const HAUT_PARLEUR = ['<path d="M3 9v6h4l5.500 4.500v-15L7 9z"/><path d="M15.300 9.200l5.500 5.600m0-5.600l-5.500 5.600" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/>',
  '<path d="M3 9v6h4l5.500 4.500v-15L7 9z"/><path d="M15.200 8.700a4.700 4.700 0 0 1 0 6.600M17.900 6a8.500 8.500 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/>'];
function majHautParleur() {
  const b = $('#haut-parleur'), o = jeu.e.options, oui = o.son && o.volume > 0;
  b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${HAUT_PARLEUR[+oui]}</svg>`;
  b.classList.toggle('muet', !oui); b.setAttribute('aria-pressed', oui); b.title = oui ? 'Couper le son' : 'Remettre le son';
}
function installerHautParleur() {
  $('#haut-parleur').onclick = () => {
    const o = jeu.e.options, oui = !(o.son && o.volume > 0);
    o.son = oui; if (oui && !o.volume) o.volume = 0.6;
    appliquerOptions();
    if (oui) { Son.ouvrir(); setTimeout(() => Son.palier(), 80); }
    if (vue === 'plus') aller('plus');
  };
}

function majHud() {
  const [n, s = ''] = fmt(jeu.e.r).split(/\u00a0(?=\D)/);
  document.body.classList.toggle('geant', jeu.base.e > 1e5);        // des montants à huit chiffres d'exposant : on serre un peu
  ecrire(hud.r, n); ecrire(hud.s, s);
  ecrire(hud.d, parSeconde(jeu.rps)); ecrire(hud.c, '+' + fmt(jeu.parClic) + ' par lever');
  const part = (jeu.multCombo - 1) / (jeu.h.combo - 1);
  hud.combo.classList.toggle('vif', part > 0.12);
  hud.combo.style.setProperty('--part', part.toFixed(3));
  ecrire(hud.combo.lastElementChild, '×' + jeu.multCombo.toFixed(1).replace('.', ','));
}

function majEffets() {
  const cle = jeu.effets.map(f => f.id).join();
  if (hud._cle !== cle) {
    hud._cle = cle;
    hud.effets.innerHTML = jeu.effets.map(f => { const x = CERFS.find(c => c.id === f.id) || ELANS.find(c => c.id === f.id); return `<p>${picto(glyphe(x.ic))}${x.nom} <b></b></p>`; }).join('');
    col.nuit(jeu.effets.some(f => f.id === 'delestage'));
  }
  [...hud.effets.children].forEach((p, i) => { const f = jeu.effets[i]; p.style.setProperty('--part', Math.max(0, (f.fin - jeu.t) / f.duree).toFixed(3)); ecrire(p.lastElementChild, Math.ceil(f.fin - jeu.t) + NBSP + 's'); });
  [...hud.elans.children].forEach((b, i) => {
    const attente = jeu.attenteElan(i);
    b.hidden = !jeu.elanOuvert(i);
    b.classList.toggle('repos', attente > 0);
    b.style.setProperty('--part', (100 - 100 * attente / (ELANS[i].repos * jeu.h.repos)).toFixed(1) + '%');
    const m = b.lastElementChild; m.hidden = attente <= 0;
    ecrire(m, attente > 60 ? Math.ceil(attente / 60) + NBSP + 'min' : Math.ceil(attente) + NBSP + 's');
  });
  const e = jeu.e;
  const g = `<b>${jeu.grade}</b>${e.etoiles ? NBSP + '· ' + (e.etoiles < 1e7 ? pluriel(e.etoiles, 'étoile') : fmt(e.etoiles) + NBSP + 'étoiles') : ''}`;
  if (hud._g !== g) { hud._g = g; hud.g.innerHTML = g; }
}

/* ── ce qui s'envole : pétales de jasmin et de rose, roupies ── */
const Envol = {
  p: [], textes: [],
  tailler(l, h) { const c = $('#envol'), k = Math.min(devicePixelRatio || 1, 2); c.width = l * k; c.height = h * k; this.c = c.getContext('2d'); this.k = k; this.l = l; this.h = h; },
  petales(x, y, n) {
    if (this.p.length > 140) return;
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = 40 + Math.random() * 130; this.p.push({ x, y, vx: Math.cos(a) * v + 25, vy: Math.sin(a) * v - 70, r: 3 + Math.random() * 4.5, a, w: (Math.random() - 0.5) * 9, t: 0, d: 1.1 + Math.random() * 0.9, c: ['#fffdf3', '#fffdf3', '#f48fb8', '#e0206e', '#f5b21b'][Math.floor(Math.random() * 5)] }); }
  },
  texte(x, y, s, fort) { this.textes.push({ x: Math.max(50, Math.min(this.l - 50, x + (Math.random() - 0.5) * (fort ? 20 : 90))), y: y + (Math.random() - 0.5) * 20, s, fort, t: 0 }); if (this.textes.length > 14) this.textes.shift(); },
  dessiner(dt) {
    const { c, k } = this; if (!c || (!this.p.length && !this.textes.length && this.net)) return;
    c.setTransform(k, 0, 0, k, 0, 0); c.clearRect(0, 0, this.l, this.h);
    this.net = !this.p.length && !this.textes.length;
    this.p = this.p.filter(p => (p.t += dt) < p.d);
    for (const p of this.p) {
      p.vy += 210 * dt; p.vx *= 1 - 0.8 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.w * dt;
      c.save(); c.translate(p.x, p.y); c.rotate(p.a); c.scale(1, 0.45 + 0.4 * Math.sin(p.a * 2)); c.globalAlpha = Math.min(1, (p.d - p.t) * 2.5);
      c.fillStyle = p.c; c.beginPath(); c.moveTo(0, -p.r * 1.5); c.quadraticCurveTo(p.r * 1.2, 0, 0, p.r); c.quadraticCurveTo(-p.r * 1.2, 0, 0, -p.r * 1.5); c.fill(); c.restore();
    }
    this.textes = this.textes.filter(p => (p.t += dt) < (p.fort ? 1.5 : 1));
    c.textAlign = 'center'; c.lineJoin = 'round';
    for (const p of this.textes) {
      const d = p.fort ? 1.5 : 1, q = p.t / d, y = p.y - 26 - 78 * (1 - Math.pow(1 - q, 2));
      c.globalAlpha = q < 0.6 ? 1 : (1 - q) / 0.4;
      c.font = `400 ${p.fort ? 34 : 24}px Lalezar`; c.lineWidth = p.fort ? 7 : 5; c.strokeStyle = 'rgba(1,27,15,.75)'; c.strokeText(p.s, p.x, y);
      c.fillStyle = p.fort ? '#ffce55' : '#fffdf3'; c.fillText(p.s, p.x, y);
    }
    c.globalAlpha = 1;
  }
};

/* ── lever le drapeau ── */
const BRAVOS = ['Wah !', 'Shabash !', 'Zabardast !', 'Wah wah !', 'Kya baat hai !'];
const derniersClics = [];
function lever(x, y) {
  Son.ouvrir();
  const { gain, maitre, combo } = jeu.cliquer(), e = jeu.e, part = (combo - 1) / Math.max(0.01, jeu.h.combo - 1);
  marquerClic();
  if (maitre) Son.maitre(); else Son.clic(part);
  col.lever();
  if (anime()) {
    const g = col.g;
    if (g) col.drapeau.toucher((x - g.px) / g.fl, (y - g.ft) / g.fh, maitre ? 1.8 : 1);
    Envol.petales(x, y, maitre ? 22 : 4);
  }
  Envol.texte(x, y, '+' + fmt(gain), maitre);
  if (maitre) Envol.texte(x, y - 42, typo(BRAVOS[Math.floor(Math.random() * BRAVOS.length)]), true);
  if (e.clics === 1) $('#invite')?.remove();
}

function installerClics() {
  const b = $('#drapeau'), scene = $('#scene');
  b.addEventListener('pointerdown', ev => { if (ev.button) return; const r = scene.getBoundingClientRect(); lever(ev.clientX - r.left, ev.clientY - r.top); });
  /* au clavier, un « clic » arrive sans pointeur ; la répétition automatique ne compte pas */
  const auClavier = ev => { if (ev.detail === 0 && col.g) lever(col.g.px + col.g.fl * 0.6, col.g.ft + col.g.fh * 0.5); };
  b.addEventListener('click', auClavier);
  b.addEventListener('keydown', ev => { if (ev.repeat) ev.preventDefault(); });
  const m = $('#mini');
  m.addEventListener('pointerdown', ev => { if (ev.button) return; const r = scene.getBoundingClientRect(); lever(ev.clientX - r.left, ev.clientY - r.top + 40); });
  m.addEventListener('click', auClavier);
}

/* ── annonces ── */
function annoncer({ ic, teinte = 2, rarete = 0, svg, titre, texte, temps = 4200, action }) {
  const zone = $('#annonces'), b = document.createElement(action ? 'button' : 'div');
  b.className = 'annonce';
  b.innerHTML = `<span class="ic">${svg || medaillon(glyphe(ic), teinte, rarete)}</span><span class="dit"><b></b><span class="suite"></span></span>`;
  const partir = () => { if (!b.isConnected) return; b.classList.add('part'); setTimeout(() => b.remove(), 300); };
  if (action) b.addEventListener('click', () => { action(); partir(); });
  b.maj = (t, s) => { $('b', b).textContent = t; $('.suite', b).textContent = s; clearTimeout(b.minuteur); b.minuteur = setTimeout(partir, temps); };
  b.maj(titre, texte || '');
  zone.append(b);
  const max = petit.matches ? 2 : 4;
  while (zone.children.length > max) zone.firstElementChild.remove();
  return b;
}

/* Les succès tombent parfois par dizaines : une seule annonce qui compte. */
let lotSucces = null;
function annoncerSucces(liste) {
  const [s, k] = liste[liste.length - 1], serie = SERIES[s];
  if (!lotSucces || !lotSucces.b.isConnected || lotSucces.b.classList.contains('part')) lotSucces = { n: 0, b: null };
  lotSucces.n += liste.length;
  const n = lotSucces.n, titre = n === 1 ? nomSucces(s, k) : `${entier(n)} succès`;
  const texte = n === 1 ? texteSucces(s, k) : `Dont « ${nomSucces(s, k)} »`.replace('« ', '«' + NBSP).replace(' »', NBSP + '»');
  if (lotSucces.b) lotSucces.b.maj(titre, texte);
  else lotSucces.b = annoncer({ ic: serie.drapeau ? '⭐' : serie.ic, teinte: 1, rarete: serie.secret ? 4 : 2, titre, texte, action: () => aller('succes') });
  Son.succes();
}

/* ── fiches ── */
const fiche = $('#fiche');
function ouvrirFiche(html, apres) {
  fiche.innerHTML = `<button class="fermer" aria-label="Fermer">×</button>${html}`;
  if (!fiche.open) fiche.showModal();
  $('.bouton:not(:disabled)', fiche)?.focus({ focusVisible: false });
  fiche.scrollTop = 0;
  apres?.(fiche);
}
const fermerFiche = () => { if (fiche.open) fiche.close(); };
fiche.addEventListener('click', e => { if (e.target === fiche || e.target.closest('.fermer')) fermerFiche(); });

function confirmer(titre, texte, oui, faire, grave = true) {
  ouvrirFiche(`<div class="corps" style="padding-top:62px"><h3>${titre}</h3><p>${texte}</p><button class="bouton ${grave ? 'grave' : ''}" id="oui">${oui}</button><button class="bouton creux" id="non">Annuler</button></div>`, f => {
    $('#oui', f).onclick = () => { fermerFiche(); faire(); }; $('#non', f).onclick = fermerFiche;
  });
}

function ouvrirObjet(id) {
  const o = objet(id), r = RARETES[o.rarete], eu = !!jeu.e.objets[id], ouvert = jeu.e.record[o.atelier.i] > 0;
  ouvrirFiche(`<div class="haut"><span class="ur" lang="ur" dir="rtl">${r.ur}</span><div class="ic">${medaillon(o.ic, o.atelier.teinte, o.rarete)}</div></div>
    <div class="corps"><h3>${o.nom}</h3><p>${o.desc}</p>
    <dl><dt>Rareté</dt><dd>${r.nom}, ${r.sens}</dd><dt>Effet</dt><dd>${texteEffet(id)}</dd><dt>Rayon</dt><dd>${o.atelier.rayon}</dd><dt>Région</dt><dd>${o.region}</dd></dl>
    <button class="bouton" id="prendre"></button><button class="bouton creux" id="voir">Voir le rayon au musée</button></div>`, f => {
    const b = $('#prendre', f), maj = () => {
      if (!f.contains(b)) return clearInterval(t);
      const prix = jeu.prixObjet(id), pris = !!jeu.e.objets[id];
      b.disabled = pris || !ouvert || !jeu.e.r.atteint(prix);
      ecrire(b, pris ? 'Au musée' : !ouvert ? `Ouvrez d’abord l’atelier ${o.atelier.nom}` : `Acheter pour ${rs(prix)}`);
    };
    const t = setInterval(maj, 250); maj();
    b.onclick = () => { if (jeu.acheterObjet(id)) { maj(); setTimeout(fermerFiche, 380); } };
    $('#voir', f).onclick = () => { fermerFiche(); aller('musee', o.atelier.i); };
    if (eu) b.hidden = false;
  });
}

function ouvrirAtelier(i) {
  const a = ATELIERS[i], e = jeu.e;
  ouvrirFiche(`<div class="haut"><span class="ur" lang="ur" dir="rtl">${a.ur}</span><div class="ic">${medaillon(a.ic, a.teinte, Math.min(4, Math.floor(doublements(e.record[i]) / 3)))}</div></div>
    <div class="corps"><h3>${a.nom}</h3><p>${a.desc}</p>
    <dl><dt>Possédés</dt><dd>${entier(e.nb[i])}${e.record[i] > e.nb[i] ? ` (record ${entier(e.record[i])})` : ''}</dd><dt>Production</dt><dd>${parSeconde(jeu.debit[i])}${jeu.base.m ? `, ${pct(jeu.part[i])} du pays` : ''}</dd>
    <dt>Prochain ×2</dt><dd>à ${entier(prochainPalier(e.nb[i]))}</dd><dt>Produit en tout</dt><dd>${rs(e.prod[i])}</dd><dt>${a.rayon}</dt><dd>${jeu.parAtelier[i]} objets sur ${PAR_ATELIER}</dd><dt>Améliorations</dt><dd>${jeu.niveauxAtelier[i]} niveaux sur ${NB_CHANTIERS * NIVEAUX}</dd></dl>
    <button class="bouton" id="ameliorer">Améliorer cet atelier</button><button class="bouton creux" id="bazar">Voir ses objets au bazar</button><button class="bouton creux" id="musee">Voir son rayon au musée</button></div>`, f => {
    const etal = nom => () => { fermerFiche(); VUES.bazar.etal = nom; VUES.bazar.filtre = { ...FILTRE_VIDE, rayon: i }; aller('bazar'); };
    $('#bazar', f).onclick = etal('objets'); $('#ameliorer', f).onclick = etal('niveaux');
    $('#musee', f).onclick = () => { fermerFiche(); aller('musee', i); };
  });
}

/* ── cerfs-volants d'or ── */
const COULEURS_CERF = [['#E0206E', '#a8104c'], ['#17A8A6', '#0c6f6d'], ['#E4431F', '#a32608'], ['#F6F2E4', '#cbbf95'], ['#2F62C4', '#1c3f8a'], ['#8e44c9', '#5c2391'], ['#0E8A4C', '#075a30'], ['#3a4a5a', '#1f2a36'], ['#fff6d0', '#ffd45a']];
let dernierCerf = -1;
function lancerCerf(type) {
  const b = document.createElement('button'), [a, c] = COULEURS_CERF[type];
  b.setAttribute('aria-label', 'Cerf-volant d’or : ' + CERFS[type].nom);
  b.style.top = 18 + Math.random() * 46 + '%';
  b.innerHTML = `<svg viewBox="-56 -60 112 150"><g>${guddi(COULEURS.souci, '#d98d0a', a)}<path d="M0 74q-14 10 0 20t0 20" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round"/></g></svg>`;
  $('#cerfs').append(b);
  Son.cerf();
  let fini = false;
  const manque = setTimeout(() => { if (!fini) { fini = true; b.remove(); jeu.manquer(); } }, 13000);
  const prendre = () => {
    if (fini) return; fini = true; clearTimeout(manque);
    Son.ouvrir();
    const r = b.getBoundingClientRect(), s = $('#scene').getBoundingClientRect();
    b.remove();
    jeu.attraper(type);
    Envol.petales(Math.max(20, Math.min(s.width - 20, r.left + r.width / 2 - s.left)), Math.max(20, Math.min(s.height, r.top + r.height / 2 - s.top)), 30);
  };
  b.addEventListener('pointerdown', prendre); b.addEventListener('click', prendre); // le clic sert au clavier
}

/* ── la chèvre du puits ── */
function sortirChevre() {
  const zone = $('#chevre'), g = col.g;
  if (!g || zone.firstChild || replie()) return;
  const l = Math.max(46, 100 * g.k * 1.05), h = l * 0.92, droite = Math.random() < 0.5, b = document.createElement('button');
  zone.classList.toggle('vers-droite', droite);
  zone.style.bottom = g.H - g.sol - 5 * g.k + 'px';
  b.style.cssText = `width:${l}px;height:${h}px;--de:${droite ? -l : g.bord(g.sol) - l * 0.4}px;--a:${droite ? g.bord(g.sol) - l * 0.6 : -l}px`;
  b.setAttribute('aria-label', 'La chèvre du puits');
  b.innerHTML = `<svg viewBox="-8 -92 108 92" width="${l}" height="${h}">${CHEVRE}</svg>`;
  const toucher = () => { if (!b.isConnected) return; marquer('chevre'); Son.ouvrir(); Son.chevre(); Envol.texte(b.getBoundingClientRect().left - $('#scene').getBoundingClientRect().left + l / 2, g.sol - h * 0.6, typo('Tant que ça sonne…'), false); b.remove(); };
  b.addEventListener('pointerdown', toucher); b.addEventListener('click', toucher);
  b.addEventListener('animationend', e => { if (e.target === b) b.remove(); });
  zone.append(b);
}

/* ── les secrets ── */
const marquer = (cle, n = 1) => { jeu.e.marques[cle] = (jeu.e.marques[cle] || 0) + n; };
let bougieClics = 0;
function marquerClic() {
  const t = performance.now(), e = jeu.e;
  derniersClics.push(t); while (derniersClics[0] < t - 1000) derniersClics.shift();
  if (derniersClics.length >= 12) e.marques.vitesse = 1;
  if (e.clics === 100 && !e.depense.m) e.marques.avantAchat = 1;
  if (jeu.effets.some(f => f.id === 'delestage')) { if (++bougieClics >= 60) e.marques.bougie = 1; } else bougieClics = 0;
}
