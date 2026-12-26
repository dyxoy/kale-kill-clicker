'use strict';
/* Le réalisateur : une scène, une caméra, un temps qu'on ralentit ou qu'on fige, et des coups que l'on sent.
   Une cinématique est une fonction qui reçoit le film `f`, pose le décor, les acteurs, les plans et les répliques. */
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
/** Un point, quelle que soit la façon de le dire : [x, y, z], vecteur, fonction, acteur (sa tête) ou objet. */
function enV(p, k = 0, t = 0) {
  if (typeof p === 'function') p = p(k, t);
  if (Array.isArray(p)) return new THREE.Vector3(p[0], p[1], p[2]);
  if (p.isVector3) return p.clone(); if (p.tetePos) return p.tetePos(); return p.getWorldPosition(new THREE.Vector3());
}
const lin = h => new THREE.Color(h);

class Film {
  /** Ne dessiner que ce que la caméra voit, et plus léger au loin (voir `Tri`). */
  static trier = true;
  constructor(toile, l, h, { qualite = 1, ratio = 1, fige = false, calme = false, mix = null, ihm = {} } = {}) {
    const T = THREE; this.fige = fige; this.calme = calme; this.mix = mix; this.ihm = ihm; this.qualite = qualite; this.ratio = ratio; this.l = l; this.h = h;
    Cine.leger = qualite < 1; Cine.oublier(Cine.leger ? new Set(['arham', 'kale']) : Cine.demandes); Cine.demandes = new Set(); Cine.preparerActeurs(); Cine.preparerPantins(); this.U = Cine.U = Cine.reglages(); Textures.vus.clear();
    const r = this.rendu = new T.WebGLRenderer({ canvas: toile, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: fige });
    r.setPixelRatio(1); r.setSize(l * ratio, h * ratio, false); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.toneMapping = T.NoToneMapping; r.info.autoReset = true;
    this.scene = new T.Scene(); this.camera = new T.PerspectiveCamera(35, l / h, .08, 1200); this.pellicule = new Pellicule(r, Math.round(l * ratio), Math.round(h * ratio), { qualite });
    const k = this.cle = new T.DirectionalLight(0xbcd0ff, 2); k.position.set(-30, 50, -40); k.castShadow = true; const c = qualite >= 1 ? 2048 : 1024; k.shadow.mapSize.set(c, c); k.shadow.bias = -.0004; k.shadow.normalBias = .02; this.scene.add(k, k.target); this.cleDir = V3(-.45, .7, -.55).normalize(); this.ombreR = 11; this.ombreA = null;
    this.contre = new T.DirectionalLight(0x9fc4ff, 0); this.scene.add(this.contre, this.contre.target); this.face = new T.DirectionalLight(0xb9cdf5, 0); this.faceDir = V3(-.8, .55, .6); this.scene.add(this.face, this.face.target); this.ambiance = new T.HemisphereLight(0x5a78b0, 0x20242e, 1); this.scene.add(this.ambiance);
    this.lampes = [0, 1].map(() => { const p = new T.PointLight(0xffa552, 0, 26, 1.8); this.scene.add(p); return p; }); this.eclair = new T.PointLight(0xffc27a, 0, 60, 1.6); this.scene.add(this.eclair); this.eclairF = 0; this.eclairV = 14;
    Object.assign(this.U, this.pellicule.prof); this.nuees = new Nuees(this.scene, this.U); this.t = 0; this.tr = 0; this.n = 0; this.sol = () => 0; this.acteurs = []; this.boucles = []; this.suites = []; this.reperes = []; this.plans = []; this.textes = []; this.restes = []; this.sillages = []; this.gestes = [];
    this.arret = 0; this.lent = null; this.vit = 1; this.secousse = 0; this.pousse = V3(); this.pousseV = V3(); this.kf = 0; this.kfV = 0; this.blanc = 0; this.noir = 1; this.noirVers = 1; this.noirD = 1; this.h1 = des(9); this.duree = 30; this.finie = false; this.lampeVie = [0, 0]; this.neigeQui = null; this.traces = null;
    this.paroles = []; this.parleFin = -9; this.cotes = [];
    this.brume(0x0b1424, .012);
  }

  /* ── le lieu ── */
  brume(c, d) { this.scene.fog = new THREE.FogExp2(c, d); this.scene.background = null; return this; }
  ciel(o) { if (this.dome) this.scene.remove(this.dome); this.dome = cielDome(o); this.scene.add(this.dome); return this.dome; }
  /** Lumières : clé (lune ou soleil), contre-jour, ambiance. */
  eclairer({ cle, cleC, cleI, contre, contreC, contreI, haut, bas, amb, ciel, sol, face, faceC }) {
    if (face !== undefined) this.faceI = this.face.intensity = face; if (faceC !== undefined) this.face.color.set(faceC);
    if (cle) this.cleDir.set(...cle).normalize(); if (cleC !== undefined) this.cle.color.set(cleC); if (cleI !== undefined) this.cle.intensity = cleI;
    if (contre) this.contre.position.set(...contre).normalize().multiplyScalar(50); if (contreC !== undefined) this.contre.color.set(contreC); if (contreI !== undefined) this.contre.intensity = contreI;
    if (haut !== undefined) this.ambiance.color.set(haut); if (bas !== undefined) this.ambiance.groundColor.set(bas); if (amb !== undefined) this.ambiance.intensity = amb;
    if (ciel) this.U.uCiel.value.set(ciel); if (sol) this.U.uSol.value.set(sol); return this;
  }
  neiger(force = 1, vent = [1.2, -1.1, .4], n = 3600) { if (!this.neigeQui) { this.neigeQui = chuteDeNeige(this.qualite >= 1 ? n : n >> 1); this.scene.add(this.neigeQui); } const u = this.neigeQui.material.uniforms; u.uForce.value = force; u.uVent.value.set(...vent); return this; }
  /** Une lampe à flamme : 0 ou 1. `ou` : point ou fonction. */
  lampe(i, ou, force = 6, c = 0xffa552, portee = 26, vie = .12) { const p = this.lampes[i]; p.color.set(c); p.distance = portee; p.userData = { ou, force, vie }; return p; }
  empreintes(max = 420) { return this.traces = new Traces(this.scene, this.sol, this.cleDir, max); }

  /* ── les acteurs et les objets ── */
  async acteur(nom, { x = 0, z = 0, a = 0, ajouts = [], clip = null, o = {}, pas = true, buee = false, arme = null, pose = 'port', baionnette = false, teinte, ech = nom === 'arham' ? 1.07 : 1 } = {}) {
    await Promise.all(['gestes', 'combat', 'vie'].map(p => Cine.paquet(p))); const m = await Promise.all([nom, ...ajouts].map(n => Cine.modele(n))), A = new Acteur(m[0], this.scene, this.U, { ajouts: m.slice(1), teinte, ech });
    A.sol = (x, z) => this.sol(x, z); A.placer(x, z, a); A.pas = pas; A.buee = buee; A.bueeT = this.h1() * 3; A.auSol = { G: true, D: true }; A.souffle = 1.5 + this.h1() * .5; A.t = this.h1() * 9; if (clip) A.jouer(clip, { boucle: true, ...o }); this.acteurs.push(A);
    if (/^(soldat2?|sikh|garde-inde|ranger|marin|paysan|paysanne|montagnard|citadin|gamin|gamine)$/.test(nom)) { const n = (this.sosies ||= {})[nom] = (this.sosies[nom] ?? -1) + 1; if (n) Acteur.traits(A.trait.value, n); }      // deux soldats ne sont pas jumeaux
    if (arme) { const g = new THREE.Group(), e = await this.objet(arme, { seul: true }); g.add(e); g.userData.entier = e; if (baionnette) { const b = g.userData.baionnette = await this.objet('baionnette', { seul: true }); g.add(b); } A.arme = new ArmeLongue(A, g, this.scene, pose); } return A;
  }
  async objet(nom, { x = 0, y = null, z = 0, a = 0, t = 1, seul = false, source = 'objets', neige = 0, decor = false, ombre = true, coupe = null, teinte } = {}) {
    if (!Cine.brut[nom]) await Cine.script(`modeles/${source}.js`); const m = await Cine.modele(nom), g = new THREE.Mesh(m.g, decor ? matiereDecor(this.U, { neige, ...(/^rocher/.test(nom) ? { roche: 'falaise' } : {}) }) : matierePerso(m.visage || null, this.U, { coupe, teinte })); if (decor) Textures.noter(m);
    g.castShadow = ombre; g.receiveShadow = true; g.frustumCulled = false; if (!seul) { g.position.set(x, y ?? this.sol(x, z), z); g.rotation.y = a; g.scale.setScalar(t); this.scene.add(g); } return g;
  }
  async decor(nom, o = {}) { return this.objet(nom, { source: 'montagne', decor: true, neige: 1, ...o }); }
  /** Un objet lancé : vole, rebondit, s'arrête. */
  jeter(m, v, w = [0, 0, 0], { rebond = .3, rayon = .05, choc = null, g = 9.81 } = {}) { const r = { m, v: enV(v), w: enV(w), rebond, rayon, choc, g, n: 0 }; if (m.parent !== this.scene) this.scene.attach(m); this.restes.push(r); return r; }
  /** Un mouvement : une boucle qui a une fin. Une coupe le fait avancer du temps qu'elle saute, pour qu'il ne se joue pas en retard au plan suivant. */
  mouvement(fn) { fn.passager = true; this.boucles.push(fn); return this; }
  chaque(fn) { this.boucles.push(fn); return fn; }
  sillage(acteur, objet, z0 = .22, z1 = .92) { const s = new Sillage(this.scene); s.actif = false; const a = V3(), b = V3(); this.sillages.push({ s, maj: dt => { objet.updateWorldMatrix(true, false); a.set(0, 0, z0).applyMatrix4(objet.matrixWorld); b.set(0, 0, z1).applyMatrix4(objet.matrixWorld); s.maj(a, b, dt, s.actif); } }); return s; }

  /** Un point près d'un acteur, dans son repère à lui : x à sa gauche, y au-dessus du sol, z devant. */
  pres(A, x, y, z) { return () => { const a = A.lieu.a, p = A.pos; return V3(p.x + x * Math.cos(a) + z * Math.sin(a), this.sol(p.x, p.z) + y, p.z - x * Math.sin(a) + z * Math.cos(a)); }; }

  /* ── le montage ── */
  a(t, fn) { this.reperes.push({ t, fn, i: this.reperes.length }); this.trie = false; return this; }
  /** Un plan de caméra, de t0 à t1. `face` : force du réflecteur qui éclaire les visages ; `de`/`vers` : trajet ; `cible`/`cibleVers` : regard ; `f`/`fVers` : focale (angle) ; `sur` : repère mobile ajouté aux deux. */
  /** Téléphone tenu droit : le cadre étroit perdait un visage dans ces plans ; on élargit et on tourne un peu la caméra. */
  portrait(n) { for (const [t, haut, a, b] of PORTRAITS[n] || []) { const P = this.plans.find(p => Math.abs(p.t0 - t) < .006); if (P && !P.haut_) { P.haut_ = haut; P.pan_ = [a, b]; } } return this; }
  plan(t0, t1, o) { this.plans.push({ t0, t1, aise: 'doux', main: .35, ...o }); this.plans.sort((a, b) => a.t0 - b.t0); return this; }
  /** Retire du film ce qui se passe entre a et b : les gestes sont faits d'un coup, sans bruit, et l'on se retrouve à b. */
  coupe(a, b) { (this.coupes ||= []).push({ a, b }); this.retire = (this.retire || 0) + b - a; return this.a(a, () => { const m = this.mix, passer = T => { const d = T - this.t; if (d <= 0) return; this.t = T; for (const g of [...this.boucles]) if (g.passager && this.boucles.includes(g) && !this._sur(g, d, T)) retirer(this.boucles, g); }; this.mix = null; this.attente = null; for (;;) { const r = this.reperes[0]; if (!r || r.t >= b) break; this.reperes.shift(); passer(r.t); this._sur(r.fn, this); if (!this.trie) { this.reperes.sort((x, y) => x.t - y.t || x.i - y.i); this.trie = true; } } passer(b); this.mix = m; this.t = b; for (const f of [...this.boucles]) if (!this._sur(f, .001, this.t)) retirer(this.boucles, f); for (const A of this.acteurs) for (let i = 0; i < 12; i++) this._sur(() => A.maj(.05)); this.planActif = null; }); }
  /** Noir d'un coup, sans fondu : la dernière image est coupée net. */
  couper(t) { return this.a(t, () => { this.noir = this.noirVers = 1; this.mix?.taire?.(.02); }); }
  dit(t0, t1, texte, qui = '') { this.textes.push({ t0, t1, texte, qui }); return this; }
  /** Une réplique enregistrée, à l'instant t du récit. `A` : celui qui la dit à l'écran, sinon c'est une voix hors champ. */
  voix(t, id, o) { return this.a(t, () => this.parler(id, o)); }
  /** Si quelqu'un parle encore, la réplique attend son tour. La voix et son texte suivent la vraie horloge : un ralenti ne les étire pas. `part: [a, b]` : n'en dire qu'un morceau, de la seconde a à la seconde b, coupé dans un silence ; `dis` : le texte de ce morceau. */
  parler(id, { A = null, vol = 1, silence = .30, salle = A ? .10 : 0, fort = 1, suite = null, part = null, dis = null } = {}) {
    const D = Cine.dialogues[id]; if (!D) { (this.casses ||= []).push('réplique absente : ' + id); return this; } const quand = Math.max(this.tr + .02, this.parleFin + silence), [qui, toute, tout, ouvre, forme = ''] = D, [de, a = toute] = part || [0], duree = a - de, texte = dis || tout, env = ouvre.slice(Math.round(de * 20)), ronde = forme.slice(Math.round(de * 20)); this.parleFin = quand + duree;
    this.paroles.push({ id, qui, texte, env, ronde, A, fort, suite, t0: quand, t1: quand + duree, muet: !Cine.voixPretes.has(id) }); this.mix?.dire?.(id, { quand, vol, salle, ...(part ? { de, duree } : {}) }); return this;
  }
  /** Le nom de quelqu'un, à l'écran, la première fois qu'on le voit. */
  presenter(t, nom, sous = '', o = {}) { return this.a(t, () => this.ihm.carte?.(nom, sous, o)); }
  /** Un aparté : l'histoire se fige, et l'on passe `T` secondes ailleurs, avec ses propres plans et ses propres acteurs.
      `L` : { entrer(f), sortir(f), maj(dt, t), acteurs, plans, reperes } ; les temps partent de 0. `seul` : les objets qu'on y voit, tout le reste
      est caché ; `coupe` : on en sort sur un écran noir, d'un coup. */
  aparte(t, T, L) { this.apartes = (this.apartes || 0) + T; return this.a(t, () => { this.cote = { ...L, T, t: 0, reperes: [...(L.reperes || [])].sort((a, b) => a.t - b.t) }; this.cote.garde = this._etat(); this.noir = this.noirVers = 0; if (L.seul) this._isoler(this.cote); this._sur(() => L.entrer?.(this)); this.arret = 0; this.secousse = 0; }); }
  _isoler(K) { const G = new Set(typeof K.seul === 'function' ? K.seul() : K.seul); K.caches = this.scene.children.filter(o => o.visible && !G.has(o) && (o.isMesh || o.isGroup || o.isPoints || o.isLineSegments)); for (const o of K.caches) o.visible = false; }
  _etat() { const u = this.pellicule.u, k = this.cle, c = x => x.clone(); return { fog: this.scene.fog, cle: [c(k.color), k.intensity, c(this.cleDir)], contre: [c(this.contre.color), this.contre.intensity, c(this.contre.position)], face: [c(this.face.color), this.face.intensity, this.faceI], amb: [c(this.ambiance.color), c(this.ambiance.groundColor), this.ambiance.intensity], ciel: [c(this.U.uCiel.value), c(this.U.uSol.value)], expo: this.expo, u: ['uContraste', 'uSat', 'uLueur', 'uGrain', 'uVignette'].map(n => [n, u[n].value]), ombre: c(u.uOmbre.value), clair: c(u.uClair.value), seuil: this.pellicule.seuil.uniforms.s.value, dome: this.dome?.visible, neige: this.neigeQui?.visible, lampes: this.lampes.map(p => [c(p.color), p.distance, p.userData]), ombreA: this.ombreA, ombreR: this.ombreR, noir: [this.noir, this.noirVers, this.noirD] }; }
  _rendre(e) { const u = this.pellicule.u, k = this.cle; this.scene.fog = e.fog; k.color.copy(e.cle[0]); k.intensity = e.cle[1]; this.cleDir.copy(e.cle[2]); this.contre.color.copy(e.contre[0]); this.contre.intensity = e.contre[1]; this.contre.position.copy(e.contre[2]); this.face.color.copy(e.face[0]); this.face.intensity = e.face[1]; this.faceI = e.face[2]; this.ambiance.color.copy(e.amb[0]); this.ambiance.groundColor.copy(e.amb[1]); this.ambiance.intensity = e.amb[2]; this.U.uCiel.value.copy(e.ciel[0]); this.U.uSol.value.copy(e.ciel[1]); this.expo = e.expo; for (const [n, v] of e.u) u[n].value = v; u.uOmbre.value.copy(e.ombre); u.uClair.value.copy(e.clair); this.pellicule.seuil.uniforms.s.value = e.seuil; if (this.dome) this.dome.visible = e.dome; if (this.neigeQui) this.neigeQui.visible = e.neige; e.lampes.forEach(([c, d, q], i) => { this.lampes[i].color.copy(c); this.lampes[i].distance = d; this.lampes[i].userData = q; }); this.ombreA = e.ombreA; this.ombreR = e.ombreR; [this.noir, this.noirVers, this.noirD] = e.noir; this.planActif = this.planLu = null; }
  /** Un fondu très court couvre un changement de lieu : le noir tombe tout de suite, sinon le lieu suivant s'aperçoit avant lui. */
  fondu(vers, duree = 1, c = 0x000000) { this.noirVers = vers; this.noirD = duree; if (vers === 1 && duree <= .1) this.noir = 1; this.pellicule.u.uVoileC.value.set(c); return this; }
  ralenti(v, duree = .6, retour = .5) { this.lent = { v, t: duree, r: retour, R: retour }; return this; }
  /** Le doigt frappe : le temps se suspend jusqu'au toucher, ou `delai` secondes. Le bon moment est au milieu. */
  geste(t, texte, delai = 2.4) { this.gestesN = (this.gestesN || 0) + 1; this.a(t, () => { this.attente = { texte, t: 0, delai: this.fige ? .5 : delai }; this.ihm.geste?.(texte, this.attente.delai); if (!this.fige) { this.son('coeur', { vol: 1 }); if (delai > 1.2) this.son('coeur', { vol: 1, retard: delai / 2 }); } }); return this; }
  /** Rend 0 s'il n'y avait rien à faire, sinon la justesse du geste (1 : parfait). */
  toucher(seul = false) { const a = this.attente; if (!a) return 0; this.attente = null; const q = seul ? .01 : Math.max(.2, 1 - Math.abs(a.t / a.delai - .5) * 2), bien = q > .7; if (bien) { this.justes = (this.justes || 0) + 1; this.prime = 1.3; } this.ihm.geste?.(null, q, seul); return q; }

  /* ── le son ── */
  son(nom, { vol = 1, ou = null, haut = 1, vary = .05, echo = 0, sourd = 0, retard = 0, ...reste } = {}) {
    if (!this.mix) return; let pan = 0, v = vol, s = sourd; const r = haut * (1 + (this.h1() - .5) * 2 * vary);
    if (ou) { const p = enV(ou), c = this.camera, d = p.distanceTo(c.position), x = V3(1, 0, 0).applyQuaternion(c.quaternion); pan = borne(p.sub(c.position).normalize().dot(x) * .8, -1, 1); v *= 1 / (1 + Math.pow(d / 9, 1.35)); s = Math.max(s, borne((d - 12) / 90)); }
    return this.mix.son(nom, { vol: v, pan, haut: r * (.72 + .28 * Math.min(1, this.vit + .15)), echo, sourd: s, quand: this.tr + retard, ...reste });
  }
  musique(nom, o = {}) { this.mix?.musique(nom, { quand: this.tr, ...o }); return this; }
  ambiance_(nom, o = {}) { this.mix?.boucle(nom, { quand: this.tr, ...o }); return this; }

  /* ── les coups ── */
  /** Un choc : arrêt sur image, tremblement dans le sens du coup, coup de focale, éclat, vibration, puis ralenti. */
  impact({ force = 1, ou = null, dir = null, arret = null, lent = .32, duree = .35, eclat = 1, retour = .45, vibre = true, victime = null, corps = false } = {}) {
    if (this.prime && force > .4) { force *= this.prime; this.prime = 0; }
    this.arret = Math.max(this.arret, arret ?? (.045 + .065 * force)); if (lent < 1) this.ralenti(lent, duree, retour); if (victime) { victime.tremble = { t: .22 + .1 * force, f: .02 * force, d: dir ? enV(dir) : V3(1, 0, 0) }; }
    if (!this.calme) { this.secousse = Math.min(1.25, this.secousse + .62 * force); if (dir) this.pousseV.addScaledVector(enV(dir).normalize(), 1.5 * force); this.kfV -= 44 * force; this.choc = Math.min(1, (this.choc || 0) + .75 * force); if (eclat) this.blanc = Math.max(this.blanc, .10 * force * eclat); }
    if (ou && eclat) { const p = enV(ou), g = borne(p.distanceTo(this.camera.position) / 4.5, .3, 1); this.nuees.un({ feu: true, p, v: V3(), t: corps ? .10 : .08, d: .08 * force * g, f: (corps ? .50 : .26) * force * g, c: corps ? [.8, .95, 1.3] : [4, 3.6, 3], a: corps ? .5 : 1 }); this.eclairer_(p, (corps ? 1.6 : 3.2) * force * eclat, 22, corps ? 0xcfe0ff : 0xffd9a8); if (corps) this.fumee(p, { n: 7, v: dir ? enV(dir).multiplyScalar(2.4) : [0, .4, 0], t: .42, d: .08, f: .40 * g, a: .13, etale: 1.8, c: [.40, .46, .58] }); }
    if (vibre) this.ihm.vibrer?.(Math.round(18 + 34 * force)); return this;
  }
  eclairer_(p, i, vite = 14, c = 0xffc27a) { this.eclair.position.copy(enV(p)); this.eclair.color.set(c); if (i > this.eclairF) { this.eclairF = i; this.eclairV = vite; } }
  trembler(f) { if (!this.calme) this.secousse = Math.min(1.25, this.secousse + f); return this; }

  etincelles(p, dir = [0, 1, 0], n = 26, f = 1, c = [6, 3.1, 1.1]) { p = enV(p); const d = enV(dir).normalize(); this.nuees.gerbe(n, h => ({ feu: true, p, v: V3(h() - .5, h() - .35, h() - .5).multiplyScalar(7 * f).addScaledVector(d, (2 + h() * 7) * f), t: .18 + h() * .5, d: .006 + h() * .007, c, a: 1, g: 9, x: 1.6, long: .030, sol: this.sol(p.x, p.z) + .01 })); return this; }
  neige(p, dir = [0, 1, 0], n = 24, f = 1, t = 1) { p = enV(p); const d = enV(dir); if (d.lengthSq()) d.normalize(); const c = this.poudre || [.62, .72, .92], s = this.sol(p.x, p.z);
    this.nuees.gerbe(n, h => ({ p: p.clone().add(V3((h() - .5) * .25 * t, h() * .06, (h() - .5) * .25 * t)), v: V3(h() - .5, h() * .6, h() - .5).multiplyScalar(2.6 * f).addScaledVector(d, h() * 3 * f), t: .5 + h() * .9, d: .05 * t, f: (.16 + h() * .34) * t, c, a: .34 + .22 * h(), g: 1.6, x: 2.4, grain: .2 + h() * .8 }));
    this.nuees.gerbe(n >> 1, h => ({ p, v: V3(h() - .5, h() * .9 + .2, h() - .5).multiplyScalar(5 * f).addScaledVector(d, h() * 3.4 * f), t: .35 + h() * .6, d: .012 + .014 * h(), c: this.poudre && this.poudre[0] > this.poudre[2] ? c.map(x => x * .8) : [.85, .92, 1.05], a: .95, g: 9, x: .8, sol: s })); return this; }
  eclats(p, dir = [0, 1, 0], n = 18, c = [.20, .12, .06], f = 1) { p = enV(p); const d = enV(dir).normalize(), s = this.sol(p.x, p.z) + .01; this.nuees.gerbe(n, h => ({ p, v: V3(h() - .5, h() * .8, h() - .5).multiplyScalar(5 * f).addScaledVector(d, h() * 4 * f), t: .7 + h() * .8, d: .008 + h() * .012, c, a: 1, g: 9.8, x: .5, long: .014, sol: s })); return this; }
  fumee(p, { n = 8, v = [0, .6, 0], t = 1.6, d = .08, f = .5, c = [.30, .32, .36], a = .3, etale = .5, monte = .1 } = {}) { p = enV(p); const V = enV(v); this.nuees.gerbe(n, h => ({ p, v: V.clone().multiplyScalar(.5 + h()).add(V3(h() - .5, h() - .5, h() - .5).multiplyScalar(etale)), t: t * (.6 + .8 * h()), d, f: f * (.6 + .8 * h()), c, a: a * (.6 + .6 * h()), g: -.12, x: 1.7, grain: .1 + .9 * h(), monte })); return this; }
  /** Départ de coup de feu. */
  feu(p, dir, { force = 1, trait = 0, son = 'fusil', vol = 1, echo = .5 } = {}) {
    p = enV(p); const d = enV(dir).normalize(), N = this.nuees, h = this.h1; this.eclairer_(p.clone().addScaledVector(d, .45), 13 * force, 26, 0xffb766);
    N.un({ feu: true, p: p.clone().addScaledVector(d, .10 * force), v: d.clone().multiplyScalar(.01), t: .055, d: .16 * force, f: .22 * force, c: [9, 6, 2.6], a: 1 }); for (let i = 0; i < 5; i++) N.un({ feu: true, p: p.clone().addScaledVector(d, .05), v: d.clone().multiplyScalar(9 + 7 * h()).add(V3(h() - .5, h() - .5, h() - .5).multiplyScalar(4)), t: .05 + .03 * h(), d: .035 * force, f: .02, c: [8, 4.6, 1.6], a: 1, long: .05 * force });
    this.etincelles(p, d, 7, .8 * force); this.fumee(p.clone().addScaledVector(d, .15), { n: 5, v: d.clone().multiplyScalar(2.2), t: 1.1, d: .05, f: .42 * force, a: .20, etale: .6 });
    if (trait) N.un({ feu: true, p: p.clone().addScaledVector(d, .6), v: d.clone().multiplyScalar(170), t: trait / 170, d: .012, f: .012, c: [5, 4, 2.4], a: 1, long: .022 }); if (son) this.son(son, { ou: p, vol, echo }); return this;
  }
  explosion(p, { force = 1, neige = true, son = 'explosion', vol = 1.4 } = {}) {
    p = enV(p); const N = this.nuees, d = p.distanceTo(this.camera.position), pres = borne(1.35 - d / 60, .12, 1.2); this.eclairer_(p.clone().add(V3(0, 1.2, 0)), 420 * force, 5.5, 0xffa24a); if (!this.calme) { this.blanc = Math.max(this.blanc, .28 * force * pres); } this.trembler(.95 * force * pres); this.kfV -= 40 * pres * (this.calme ? 0 : 1); this.ihm.vibrer?.([40, 30, 90]);
    N.un({ feu: true, p, v: V3(), t: .14, d: 1.2 * force, f: 3.6 * force, c: [5, 3.4, 1.8], a: 1 }); N.gerbe(24, h => ({ feu: true, p, v: V3(h() - .5, h() * .9, h() - .5).multiplyScalar(13 * force), t: .35 + h() * .75, d: .35 * force, f: (1 + 1.4 * h()) * force, c: [2.6 + h(), .8 + .5 * h(), .16], a: .62, x: 3.2, grain: .1 + .9 * h() }));
    N.gerbe(30, h => ({ p, v: V3(h() - .5, h() * 1.2, h() - .5).multiplyScalar(9 * force), t: 1.8 + h() * 2.2, d: .5 * force, f: (1.8 + 2.4 * h()) * force, c: [.16 + .08 * h(), .11, .10], a: .50, x: 2.1, g: -.5, grain: .1 + .9 * h(), monte: .06 })); this.etincelles(p, [0, 1, 0], 50, 2.4 * force); if (neige) this.neige(p, [0, 1, 0], 44, 3.4 * force, 4 * force); this.eclats(p, [0, 1, 0], 26, [.05, .05, .06], 2.6 * force); if (son) this.son(son, { ou: p, vol, echo: .8 }); return this;
  }

  /* ── l'horloge ── */
  /** Un détail qui casse n'arrête pas la projection : il est noté, retiré, et le film continue. */
  _sur(fn, ...a) { try { fn(...a); return true; } catch (e) { (this.casses ||= []).push(`${this.t.toFixed(2)} s : ${e.message}`); if (this.casses.length < 6) console.warn('Film,', this.t.toFixed(2), 's :', e); return false; } }
  avancer(dt, dessiner = true) {
    this.tr += dt; this.n++; let v = 1; const K = this.cote;
    if (K) { K.t += dt; v = 0; if (K.t >= K.T && this.tr >= this.parleFin + (K.reste ?? .35)) { this._sur(() => K.sortir?.(this)); for (const o of K.caches || []) o.visible = true; this._rendre(K.garde); this.cote = null; if (K.coupe) { this.noir = this.noirVers = 1; this.mix?.taire?.(.02); } } }
    else if (this.attente) { this.attente.t += dt; v = .035; if (this.attente.t > this.attente.delai) this.toucher(true); }
    else if (this.arret > 0) { this.arret -= dt; v = .012; }
    else if (this.lent) { const L = this.lent; if (L.t > 0) { L.t -= dt; v = L.v; } else { L.r -= dt; v = mele(L.v, 1, AISANCES.doux(1 - Math.max(0, L.r) / L.R)); if (L.r <= 0) this.lent = null; } }
    this._levres(); this.vit = K ? 1 : v; const d = dt * v; this.t += d; this.U.uTemps.value += d; this.mix?.allure?.(v, this.tr);
    if (!this.trie) { this.reperes.sort((a, b) => a.t - b.t || a.i - b.i); this.trie = true; }
    /* un aparté qui commence retient la suite : les repères du même instant attendront qu'il soit fini */
    while (!this.cote && this.reperes.length && this.reperes[0].t <= this.t) { const r = this.reperes.shift(); this._sur(r.fn, this); if (!this.trie) { this.reperes.sort((a, b) => a.t - b.t || a.i - b.i); this.trie = true; } }
    this._coupe(); for (const A of this.acteurs) this._sur(() => A.prendrePlace());
    for (const f of [...this.boucles]) if (!this._sur(f, d, this.t)) retirer(this.boucles, f);
    for (const A of this.acteurs) if (!this._sur(() => { A.maj(d); this._vivre(A, d, dt); })) { A.ik = {}; A.avant.length = 0; }
    for (const f of [...this.suites]) if (!this._sur(f, d, this.t)) retirer(this.suites, f);
    for (const s of this.sillages) s.maj(d);
    if (this.cote) { const K = this.cote; while (K.reperes.length && K.reperes[0].t <= K.t) this._sur(K.reperes.shift().fn, this); for (const A of K.acteurs || []) this._sur(() => A.prendrePlace()); if (K.maj) this._sur(K.maj, dt, K.t); for (const A of K.acteurs || []) this._sur(() => { A.maj(dt); this._vivre(A, dt, dt); }); }
    this._restes(d); this._camera(d, dt); this._lumieres(d, dt); this.nuees.maj(d, this.scene.fog.color, this.scene.fog.density); this._textes();
    if (this.noir !== this.noirVers) { const p = dt / Math.max(.01, this.noirD); this.noir = this.noir < this.noirVers ? Math.min(this.noirVers, this.noir + p) : Math.max(this.noirVers, this.noir - p); }
    if (this.t >= this.duree && !this.cote && this.tr >= this.parleFin + (this.reste ?? .5)) this.finie = true; if (dessiner) this.dessiner();
  }
  /** Un plan commence : ce qui a changé pendant la coupe n'a pas à se rattraper sous nos yeux (voir Acteur._regarder et Acteur._buste). */
  _coupe() { const K = this.cote, T = K ? K.t : this.t, L = K ? K.plans : this.plans; let P = L[0]; for (const p of L) if (p.t0 <= T) P = p; if (P !== this.planVu) { const neuf = !this.planVu || !this._suite(P); this.planVu = P; if (neuf) this.trCoupe = this.tr; } Acteur.frais = this.tr - this.trCoupe < .07 || this.noir > .97; }
  /** Ce plan reprend-il là où la caméra se trouve déjà ? Alors ce n'est pas une coupe. */
  _suite(P) { const o = enV(P.de, 0, 0), c = enV(P.cible, 0, 0), C = this.camera; if (P.sur) { const s = enV(P.sur, 0, 0); o.add(s); c.add(s); } return o.distanceTo(C.position) < .16 && C.getWorldDirection(V3()).angleTo(c.sub(o).normalize()) < .07; }
  _vivre(A, d, dt) {
    if (!A.actif) return;
    if (A.tremble) { const q = A.tremble; q.t -= dt; if (q.t <= 0) A.tremble = null; else { const k = q.f * Math.sin(this.tr * 160) * Math.min(1, q.t * 6); A.racine.position.addScaledVector(q.d, k); A.racine.updateMatrixWorld(true); } }
    if (A.mou) { for (const [p, f] of A.mou.chocs) { if (f > 2.2) { this.neige(p, [0, 1, 0], Math.min(26, 6 + f * 3 | 0), .35 + f * .09, 1.4); this.son(this.chute || 'chute', { ou: p, vol: borne(f / 7, .15, 1) }); } } A.mou.chocs.length = 0; return; }
    if (A.pas) for (const c of 'GD') { const p = A.point('pied' + c), y = p.y - this.sol(p.x, p.z), b = y < .135; if (b && !A.auSol[c] && A.t - (A.dernier || 0) > .12) { A.dernier = A.t; const L = A.point('orteils' + c), a = Math.atan2(L.x - p.x, L.z - p.z); this.traces?.poser(mele(p.x, L.x, .45), mele(p.z, L.z, .45), a); if (this.poudre !== null && this.pasPoudre !== false) this.neige([p.x, p.y - .08, p.z], [Math.sin(a) * .4, .4, Math.cos(a) * .4], 5, .28, .5); if (A.pas !== 'muet') this.son(this.pasSon || 'pas', { ou: p, vol: .42 * (A.lourd || 1), vary: .12 }); A.auPas?.(c, p); } if (y > .165 || b) A.auSol[c] = b; }
    if (A.buee) { A.bueeT -= d; if (A.bueeT <= 0) { A.bueeT = 1.9 + this.h1() * 1.1; A.expire = .5; } if (A.expire > 0) { A.expire -= d; A.bouffee = (A.bouffee || 0) + d * 28; if (A.bouffee >= 1) { A.bouffee %= 1; /* le souffle part de la bouche, vers le bas, et se voit moins quand il passe entre l'œil et le visage */
      const Y = Acteur.yeuxDe(A.modele), p = A.point('tete', 0, Y ? Y.y - A.P[5].y - .070 : .02, .135), v = V3(0, -.34, 1).transformDirection(A.os[5].matrixWorld), L = V3().copy(this.camera.position).sub(p), l = L.length(), face = Math.max(0, v.dot(L) / (l || 1)); this.nuees.un({ p, v: v.multiplyScalar(.80), t: 1.15, d: .022, f: .20, c: [.5, .58, .72], a: (.082 * doux(.55, 2.2, l) + .008) * (1 - .72 * face * face), x: 1.9, grain: this.h1(), monte: .09 }); } } }
  }
  _restes(d) {
    const q = Acteur.Q1; if (d <= 0) return;
    for (const r of this.restes) { if (r.fini) continue; r.v.y -= r.g * d; r.m.position.addScaledVector(r.v, d); const w = r.w.length(); if (w > .01) { q.setFromAxisAngle(Acteur.V1.copy(r.w).divideScalar(w), w * d); r.m.quaternion.premultiply(q); }
      const p = r.m.position, y = this.sol(p.x, p.z) + r.rayon; if (p.y < y) { const f = -r.v.y; p.y = y; if (f > 1.2) { r.choc?.(p, f, r.n++); this.neige(p, [0, 1, 0], Math.min(12, 3 + f * 2 | 0), .25 + f * .05, .7); } r.v.y = f > .7 ? f * r.rebond : 0; r.v.x *= .55; r.v.z *= .55; r.w.multiplyScalar(.45); if (r.v.lengthSq() < .06) r.fini = true; } }
  }
  _camera(d, dt) {
    const K = this.cote, T = K ? K.t : this.t, L = K ? K.plans : this.plans; if (K) d = dt;
    let P = null; for (const p of L) if (p.t0 <= T) P = p; if (!P) P = L[0]; if (!P) return; const C = this.camera, brut = borne((T - P.t0) / Math.max(.01, P.t1 - P.t0)), k = AISANCES[P.aise || 'doux'](brut), t = T - P.t0, neuf = P !== this.planActif; this.planActif = P;
    const o = enV(P.de, k, t), c = enV(P.cible, k, t); if (P.vers) o.lerp(enV(P.vers, k, t), k); if (P.cibleVers) c.lerp(enV(P.cibleVers, k, t), k);
    if (P.sur) { const s = enV(P.sur, k, t); if (neuf || !this.surL) this.surL = s.clone(); else this.surL.lerp(s, 1 - Math.exp(-d * (P.colle ?? 9))); o.add(this.surL); c.add(this.surL); }
    if (P.mou) { if (neuf || !this.cibL) this.cibL = c.clone(); else this.cibL.lerp(c, 1 - Math.exp(-d * P.mou)); c.copy(this.cibL); } else this.cibL = null;
    /* ressort du choc */
    const R = this.pousse, W = this.pousseV; W.addScaledVector(R, -170 * dt); W.multiplyScalar(Math.exp(-11 * dt)); R.addScaledVector(W, dt); this.kfV += (-210 * this.kf) * dt; this.kfV *= Math.exp(-12 * dt); this.kf += this.kfV * dt; if (!d && !dt) return;
    this.secousse = Math.max(0, this.secousse - dt * 1.7); const s = this.secousse * this.secousse, x = this.tr, m = (P.main ?? .35) * (this.calme ? .2 : 1), tt = T;
    const b = V3(0, 0, 0).set(onde(tt * .55, 1) + .3 * onde(tt * 1.9, 4), onde(tt * .62, 2) + .3 * onde(tt * 2.2, 5), onde(tt * .5, 3)).multiplyScalar(.022 * m); o.add(b).addScaledVector(R, 1).add(V3(onde(x * 24, 11), onde(x * 26, 12), onde(x * 23, 13)).multiplyScalar(s * .11));
    if (!P.libre) o.y = Math.max(o.y, this.sol(o.x, o.z) + .18); const D = c.distanceTo(o); c.add(V3(onde(x * 21, 21), onde(x * 25, 22), onde(x * 22, 23)).multiplyScalar(s * .05 * D)).addScaledVector(b, D * .10);
    C.position.copy(o); C.up.set(0, 1, 0); C.lookAt(c); if (P.pan_ && C.aspect < 1) C.rotateY(-Math.atan(typeof P.pan_ === 'number' ? P.pan_ : mele(P.pan_[0], P.pan_[1], brut)) * borne((.8 - C.aspect) / .33)); C.rotateZ((P.roulis || 0) * (P.roulisVers !== undefined ? 1 : 1) + (P.roulisVers !== undefined ? (P.roulisVers - (P.roulis || 0)) * k : 0) + onde(x * 19, 31) * s * .05 + onde(tt * .4, 6) * .004 * m);
    const vert = C.aspect < 1 ? P.haut_ ?? 1.55 : 1; C.fov = borne((P.fVers !== undefined ? mele(P.f ?? 35, P.fVers, k) : P.f ?? 35) * vert + this.kf, 6, 110); C.near = P.pres ?? .08; C.updateProjectionMatrix(); C.updateMatrixWorld(true); if (this.apresCamera) for (const g of this.apresCamera) g();
    const u = this.pellicule.u; u.uFlou.value = this.qualite > 0 ? P.flou ?? .5 : 0; u.uNet.value = P.net ? (typeof P.net === 'number' ? P.net : enV(P.net, k, t).distanceTo(o)) : D; u.uNetF.value = P.netF ?? Math.max(.35, u.uNet.value * .28);
  }
  _lumieres(d, dt) {
    const u = this.pellicule.u, foyer = this.ombreA ? enV(this.ombreA) : this.cibleOmbre(), r = this.ombreR, k = this.cle, pas = r * 2 / k.shadow.mapSize.x * 4; foyer.set(Math.round(foyer.x / pas) * pas, Math.round(foyer.y / pas) * pas, Math.round(foyer.z / pas) * pas); k.target.position.copy(foyer); k.position.copy(foyer).addScaledVector(this.cleDir, 60); const c = k.shadow.camera; if (c.right !== r) { c.left = -r; c.right = r; c.top = r; c.bottom = -r; c.near = 1; c.far = 130; c.updateProjectionMatrix(); }
    this.contre.target.position.set(0, 0, 0); this.face.target.position.copy(this.camera.position); if (this.planActif) this.face.intensity = mele(this.face.intensity, (this.faceI || 0) * (this.planActif.face ?? 1), this.planActif === this.planLu ? 1 - Math.exp(-dt * 6) : 1); this.planLu = this.planActif; this.face.position.copy(this.faceDir).applyQuaternion(this.camera.quaternion).multiplyScalar(20).add(this.camera.position);
    this.lampes.forEach(p => { const q = p.userData; if (!q.force) { p.intensity = 0; return; } p.position.copy(enV(q.ou)); p.intensity = q.force * (1 + q.vie * (onde(this.t * 7, 1) + .5 * onde(this.t * 17, 2))); });
    this.eclairF *= Math.exp(-this.eclairV * dt); if (this.eclairF < .02) this.eclairF = 0; this.eclair.intensity = this.eclairF;
    if (this.neigeQui) { const n = this.neigeQui.material.uniforms; n.uTemps.value = this.t; n.uOeil.value.copy(this.camera.position); n.uTaille.value = this.h * this.ratio / (2 * Math.tan(this.camera.fov * Math.PI / 360)); const L = this.lampes[0]; n.uLampe.value.set(L.position.x, L.position.y, L.position.z, L.intensity * .12); n.uLampeC.value.copy(L.color); }
    if (this.dome) this.dome.material.uniforms.uTemps.value = this.t;
    this.blanc *= Math.exp(-dt * 13); this.choc = (this.choc || 0) * Math.exp(-dt * 8); u.uExpo.value = (this.expo ?? 1) * (1 + this.blanc * 3); u.uChoc.value = this.choc; u.uAberration.value = .006 + .09 * this.choc; u.uVoile.value = this.noir;
  }
  cibleOmbre() { const c = this.camera, v = V3(0, 0, -1).applyQuaternion(c.quaternion); v.y = 0; if (v.lengthSq() < .01) v.set(0, 0, 1); return c.position.clone().addScaledVector(v.normalize(), this.ombreR * .72).setY(this.sol(c.position.x, c.position.z)); }
  /** Les lèvres suivent la voix enregistrée, vingt fois par seconde : leur ouverture, et leur forme, ronde sur « ou », étirée sur « i ». */
  _levres() {
    for (const p of this.paroles) { if (p.suite && this.tr >= p.t1) { const g = p.suite; p.suite = null; this._sur(g, this); } const A = p.A; if (!A) continue; const k = (this.tr - p.t0) * 20; if (k < 0) continue; if (this.tr >= p.t1) { A.machoire = A.mots.value = 0; p.A = null; continue; }
      const i = Math.floor(k), lu = (s, vide) => { const n = j => j < s.length ? parseInt(s[j], 36) : vide; return mele(n(i), n(i + 1), k - i); }, o = p.env ? lu(p.env, 0) / 35 : .6 * Math.abs(Math.sin(k * .46 + Math.sin(k * .2) * 1.4)) * Math.min(1, (p.t1 - this.tr) * 5), r = p.ronde ? lu(p.ronde, 17.5) / 17.5 - 1 : 0; A.machoire = p.fort * .44 * o; A.mots.value = r * (r > 0 ? .85 : .6); }
    if (this.paroles.length && this.paroles.every(p => this.tr > p.t1 + 1)) this.paroles.length = 0;
  }
  _textes() { let q = null; for (const p of this.paroles) if (this.tr >= p.t0 - .04 && this.tr < p.t1 + .40) q = p; if (!q && !this.cote) for (const x of this.textes) if (this.t >= x.t0 && this.t < x.t1) q = x; if (q !== this.texteActif) { this.texteActif = q; this.ihm.texte?.(q); } }
  dessiner() { this.rendu.setClearColor(this.scene.fog.color, 1); if (Film.trier) this._sur(Tri.tour, this); this.pellicule.rendre(this.scene, this.camera, this.tr); }
  taille(l, h, ratio = this.ratio) { this.l = l; this.h = h; this.ratio = ratio; this.rendu.setSize(l * ratio, h * ratio, false); this.camera.aspect = l / h; this.pellicule.taille(Math.round(l * ratio), Math.round(h * ratio)); }
  /** Étalonnage : exposition, contraste, saturation, teinte des ombres et des clairs, lueurs, grain, vignettage. */
  etalonner({ expo, contraste, sat, ombre, clair, lueur, grain, vignette, seuil } = {}) { const u = this.pellicule.u; if (expo !== undefined) this.expo = expo; if (contraste !== undefined) u.uContraste.value = contraste; if (sat !== undefined) u.uSat.value = sat; if (ombre) u.uOmbre.value.setRGB(...ombre); if (clair) u.uClair.value.setRGB(...clair); if (lueur !== undefined) u.uLueur.value = lueur; if (grain !== undefined) u.uGrain.value = grain; if (vignette !== undefined) u.uVignette.value = vignette; if (seuil !== undefined) this.pellicule.seuil.uniforms.s.value = seuil; return this; }
  fermer() { if (this.fermee) return; this.fermee = true; this.pellicule.jeter(); this.scene.traverse(o => { o.material?.dispose?.(); if (o.isInstancedMesh) o.dispose(); }); for (const t of this.textures || []) t.dispose(); this.rendu.dispose(); this.rendu.forceContextLoss?.(); this.mix?.fermer?.(); }
}
/* film : [début du plan, élargissement, tangente de l'angle au début et à la fin du plan] */
const PORTRAITS = {
  2: [[4.8, 1.83, -.093, -.166], [17.35, 2.07, .077, .238], [28.2, 2.1, 0, .028]],
  3: [[0, 1.73, -.019, -.073], [7.55, 2.22, 0, .188], [12.3, 1.87, -.213, -.286], [32.5, 1.93, .135, .22]],
  4: [[27.2, 1.69, .127, 0], [32.8, 2.02, .032, 0]],
  5: [[38.6, 2.01, .072, .209], [49.2, 1.92, -.038, -.018]],
  6: [[5, 1.55, -.067, -.021], [8.2, 1.68, .095, .047], [13, 1.66, .336, .3], [14.2, 1.55, .112, .188]],
  7: [[31.3, 1.72, 0, -.085]],
  8: [[37.6, 1.55, -.163, -.201]],
  9: [[14.8, 1.55, .077, .113], [18.3, 1.55, -.113, -.095]],
  10: [[3, 1.55, .048, .062], [10.2, 1.55, .038, .068]],
  11: [[23.9, 1.72, -.112, -.209]],
  12: [[8.7, 1.55, .033, .144], [12.4, 1.67, -.106, -.071]],
  13: [[37, 1.55, -.061, -.073]],
  14: [[0, 2.01, .18, .308], [6.8, 1.89, -.149, -.189], [19.5, 1.59, 0, -.104], [26.4, 1.73, .142, .266], [48.6, 2.25, 0, -.003]],
  16: [[19, 1.55, 0, -.054], [23.6, 2.23, -.024, -.064], [29.6, 1.55, .131, .145], [56.2, 1.96, -.056, -.089]],
  17: [[45.7, 1.67, .039, .106]],
  18: [[15.3, 1.69, .03, .108], [22.8, 2.01, 0, -.214], [31.6, 2.02, -.098, 0], [39.3, 2.21, -.148, -.203], [46.9, 1.55, -.013, -.118], [50.4, 1.55, -.037, 0], [97, 1.55, .164, 0]],
  19: [[4.8, 1.72, .276, .28], [54.1, 1.55, .123, .144], [66.2, 1.86, -.082, -.115], [67.5, 1.55, 0, .025], [83.4, 2.19, .027, .031], [104.2, 1.55, -.03, -.02]],
  20: [[30.3, 2.16, .071, .124]],
  21: [[4.1, 1.9, .184, .224], [5.9, 1.55, -.21, -.25], [32.6, 1.55, -.104, -.14], [50, 1.55, .095, .127], [72.5, 1.92, .276, .333], [80.2, 1.7, -.185, -.215]],
  22: [[21.6, 2.03, -.286, -.295]],
  23: [[3.5, 2.02, .315, .315], [64, 1.55, -.149, -.189]],
  24: [[0, 1.55, -.052, -.095], [35.2, 1.55, .108, .037]],
  26: [[5.4, 1.55, -.144, -.145], [9.8, 1.55, -.041, -.073], [13, 2.18, .13, .174], [55.2, 2.21, 0, .041], [67.6, 2.06, .071, .071], [70, 1.55, 0, -.167], [82.6, 1.79, -.041, -.05]],
  27: [[0, 1.72, -.169, -.172], [20.4, 1.77, .201, 0], [89, 2.01, -.122, -.174], [101.8, 1.75, -.104, -.15]],
  28: [[8.6, 1.64, -.11, -.173], [12.4, 1.75, .135, .152], [24.6, 1.59, .165, .169], [72.4, 1.55, .15, .158], [77, 2.05, .145, .178], [104.8, 1.9, -.001, -.151], [113.6, 2.09, -.182, -.132]],
  29: [[9, 1.55, .043, .121], [18.6, 1.85, .108, .238], [23.6, 1.75, -.048, 0]],
  30: [[23.1, 1.59, .103, .14]]
};
