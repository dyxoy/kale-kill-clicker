'use strict';
/* La mise à jour automatique du programme Windows.

   Le jeu est un seul fichier, ARHAM-CLICKER.exe, que Windows garde verrouillé tant qu'il tourne : il ne peut pas se remplacer lui-même.
   1. au lancement, on demande à GitHub la dernière version sortie ;
   2. si elle est plus récente, elle se télécharge à côté du jeu, sous le nom ARHAM-CLICKER.nouveau.exe ;
   3. son empreinte SHA-256 est comparée à celle que GitHub annonce : un fichier différent est jeté ;
   4. quand le jeu se ferme, le nouveau programme démarre sans fenêtre, attend que l'ancien fichier soit libre et prend sa place.
   Rien n'est installé pendant la partie. Les sauvegardes sont ailleurs (AppData) et ne sont jamais touchées. */
const fs = require('fs'), path = require('path'), crypto = require('crypto');

const DEPOT = 'dyxoy/kale-kill-clicker';
const SOURCE = `https://api.github.com/repos/${DEPOT}/releases?per_page=30`;
const PAGE = `https://github.com/${DEPOT}/releases`;
const FICHIER = 'ARHAM-CLICKER.exe', PREFIXE = `https://github.com/${DEPOT}/releases/download/`;
const attendre = ms => new Promise(r => setTimeout(r, ms));

/** La plus récente version Windows complète d'une liste de sorties GitHub, ou null. */
function choisir(sorties, prefixe = PREFIXE) {
  let mieux = null;
  for (const s of Array.isArray(sorties) ? sorties : []) {
    const n = /^windows-(\d+)$/.exec(s?.tag_name || ''); if (!n || s.draft || s.prerelease) continue;
    const f = (s.assets || []).find(a => a.name === FICHIER), h = /^sha256:([0-9a-f]{64})$/.exec(f?.digest || '');
    if (!h || f.state !== 'uploaded' || !(f.size > 0) || !String(f.browser_download_url).startsWith(prefixe)) continue;
    if (!mieux || +n[1] > mieux.numero) mieux = { numero: +n[1], url: f.browser_download_url, taille: f.size, sha256: h[1] };
  }
  return mieux;
}

const empreinte = fichier => new Promise((oui, non) => {
  const h = crypto.createHash('sha256'); fs.createReadStream(fichier).on('error', non).on('data', d => h.update(d)).on('end', () => oui(h.digest('hex')));
});

/** Prend la place de l'ancien programme. Il est verrouillé jusqu'à sa fermeture complète : on réessaie. */
async function prendreLaPlace(nouveau, ancien, { patience = 90000, pas = 500 } = {}) {
  const tmp = ancien + '.tmp', fin = Date.now() + patience;
  for (;;) {
    try {
      fs.copyFileSync(nouveau, tmp);
      if (fs.statSync(tmp).size !== fs.statSync(nouveau).size) throw new Error('copie incomplète');
      for (;;) { try { fs.renameSync(tmp, ancien); return true; } catch (e) { if (Date.now() > fin) throw e; await attendre(pas); } }      // d'un coup : jamais de moitié de fichier
    } catch (e) { if (Date.now() > fin) { fs.rmSync(tmp, { force: true }); return false; } await attendre(pas); }
  }
}

class Maj {
  /** @param o numero : version en cours ; exe : le fichier que la personne lance ; dossier : où noter ; fetch ; dire(etat) */
  constructor({ numero, exe, dossier, fetch, dire = () => {}, source = SOURCE, prefixe = PREFIXE, essaisReseau = 4, pause = 3000 }) {
    Object.assign(this, { numero, exe, fetch, dire, source, prefixe, essaisReseau, pause, carnet: path.join(dossier, 'maj.json'), occupe: null });
    this.nouveau = exe && exe.replace(/\.exe$/i, '') + '.nouveau.exe'; this.partiel = exe && this.nouveau + '.partiel';
    this.etat = { phase: numero > 0 && exe ? 'repos' : 'absente', numero, version: 0, part: 0 };
  }
  passer(phase, plus = {}) { this.etat = { ...this.etat, ...plus, phase }; this.dire(this.etat); return this.etat; }
  lire() { try { const n = JSON.parse(fs.readFileSync(this.carnet, 'utf8')); return n && typeof n === 'object' ? n : {}; } catch { return {}; } }
  noter(n) { try { fs.writeFileSync(this.carnet, JSON.stringify(n)); } catch { /* on s'en passera */ } }

  /** Au lancement : jette ce qui a servi, garde ce qui attend encore d'être posé. */
  async ranger(moi = this.exe) {
    if (this.etat.phase === 'absente' || path.resolve(moi) === path.resolve(this.nouveau)) return;             // on tourne encore depuis le fichier téléchargé
    const n = this.lire(); try { fs.rmSync(this.exe + '.tmp', { force: true }); } catch { /* une pose est en cours */ }
    if (n.numero > this.numero && !this.usee(n) && fs.existsSync(this.nouveau) && await empreinte(this.nouveau).catch(() => '') === n.sha256) { this.passer('prete', { version: n.numero, part: 1 }); return; }
    for (let k = 0; k < 20 && fs.existsSync(this.nouveau); k++) { try { fs.rmSync(this.nouveau, { force: true }); } catch { await attendre(500); } }     // il finit peut-être de se fermer
  }
  /** Cinq poses sans que la version change : Windows s'y oppose, on demandera de la prendre à la main. */
  usee(n) { return n.essais >= 5; }

  verifier() { return this.occupe ||= this._verifier().finally(() => { this.occupe = null; }); }
  async _verifier() {
    if (this.etat.phase === 'absente' || this.etat.phase === 'prete') return this.etat;
    try {
      this.passer('cherche');
      const r = await this.fetch(this.source, { headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'Arham-Clicker' }, cache: 'no-store' });
      if (!r.ok) throw new Error('réponse ' + r.status);
      const v = choisir(await r.json(), this.prefixe), n = this.lire();
      if (!v || v.numero <= this.numero) return this.passer('ajour', { version: this.numero });
      if (n.numero === v.numero && this.usee(n)) return this.passer('manuelle', { version: v.numero });
      try { fs.accessSync(path.dirname(this.exe), fs.constants.W_OK); fs.closeSync(fs.openSync(this.partiel, 'a')); }
      catch { return this.passer('manuelle', { version: v.numero }); }                                  // dossier protégé : on montrera où la prendre
      this.passer('telecharge', { version: v.numero, part: 0, taille: v.taille });
      if (n.numero !== v.numero) { fs.rmSync(this.partiel, { force: true }); this.noter({ numero: v.numero, sha256: v.sha256, essais: 0 }); }
      await this.telecharger(v);
      if (await empreinte(this.partiel) !== v.sha256) { fs.rmSync(this.partiel, { force: true }); throw new Error('fichier abîmé'); }
      fs.renameSync(this.partiel, this.nouveau);
      return this.passer('prete', { part: 1 });
    } catch (e) { return this.passer('echec', { raison: e.message }); }
  }
  /** Reprend là où la connexion s'est arrêtée, même après avoir quitté le jeu. */
  async telecharger(v) {
    for (let essai = 1; ; essai++) {
      let deja = 0; try { deja = fs.statSync(this.partiel).size; } catch { /* rien encore */ }
      if (deja > v.taille) { fs.rmSync(this.partiel, { force: true }); deja = 0; }
      if (deja === v.taille) return;
      let f;
      try {
        const r = await this.fetch(v.url, { headers: { 'User-Agent': 'Arham-Clicker', ...(deja ? { Range: `bytes=${deja}-` } : {}) }, cache: 'no-store' });
        if (!r.ok) throw new Error('réponse ' + r.status);
        if (r.status !== 206) deja = 0;
        f = fs.openSync(this.partiel, deja ? 'a' : 'w'); let dit = 0;
        for (const l = r.body.getReader(); ;) {
          let minuterie; const { done, value } = await Promise.race([l.read(), new Promise((_, non) => { minuterie = setTimeout(() => { l.cancel().catch(() => {}); non(new Error('connexion muette')); }, 60000); })]).finally(() => clearTimeout(minuterie));
          if (done) break;
          fs.writeSync(f, value); deja += value.length;
          if (deja > v.taille) throw new Error('fichier trop long');
          if (Date.now() - dit > 300) { dit = Date.now(); this.passer('telecharge', { part: deja / v.taille }); }
        }
        if (deja === v.taille) return;
        throw new Error('téléchargement coupé');
      } catch (e) { if (essai >= this.essaisReseau) throw e; } finally { if (f !== undefined) fs.closeSync(f); }
      await attendre(this.pause * essai);
    }
  }
  /** À la fermeture : note l'essai et donne la commande qui posera la mise à jour. `relancer` rouvre le jeu ensuite. */
  poser(relancer, pid = process.pid) {
    if (this.etat.phase !== 'prete' || !fs.existsSync(this.nouveau)) return null;
    const n = this.lire(); this.noter({ ...n, essais: (n.essais || 0) + 1 });
    return { fichier: this.nouveau, arguments: [`--maj-place=${this.exe}`, `--maj-pid=${pid}`, ...(relancer ? [] : ['--maj-muette'])] };
  }
}
module.exports = { Maj, choisir, prendreLaPlace, empreinte, PAGE, PREFIXE };
