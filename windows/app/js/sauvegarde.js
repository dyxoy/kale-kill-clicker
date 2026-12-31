'use strict';
/* Lecture et écriture des parties. Les 21 000 objets tiennent dans 2 625 octets, un bit chacun ;
   une partie d'avant le second tome n'en a que la moitié, le reste se lit comme « pas encore trouvé ». */

const CLE_SAUVEGARDE = 'arham_clicker_v1';
const ENTETE = 'ARHAM1:';

function versBase64(octets) {
  let s = '';
  for (let i = 0; i < octets.length; i += 4096) s += String.fromCharCode.apply(null, octets.subarray(i, i + 4096));
  return btoa(s);
}
const depuisBase64 = t => Uint8Array.from(atob(t), c => c.charCodeAt(0));

function serialiser(e) {
  const bits = new Uint8Array(Math.ceil(NB_OBJETS / 8));
  for (let id = 0; id < NB_OBJETS; id++) if (e.objets[id]) bits[id >> 3] |= 1 << (id & 7);
  return JSON.stringify({ ...e, objets: versBase64(bits), paliers: versBase64(Uint8Array.from(e.paliers)) });
}

/** Reconstruit une partie en ne gardant que des valeurs plausibles. Lève une erreur si le texte n'est pas une sauvegarde. */
function deserialiser(texte) {
  const lu = JSON.parse(texte);
  if (!lu || lu.v !== 1 || typeof lu.objets !== 'string') throw new Error('sauvegarde illisible');
  const e = nouvelEtat();
  const nombre = (x, defaut) => (typeof x === 'number' && isFinite(x) && x >= 0 ? x : defaut);
  for (const [cle, defaut] of Object.entries(e)) {
    const x = lu[cle];
    if (cle === 'objets' || cle === 'paliers' || x === undefined) continue;
    if (defaut instanceof Grand) e[cle] = Grand.lire(x);
    else if (typeof defaut === 'number') e[cle] = nombre(x, defaut);
    else if (typeof defaut === 'boolean') e[cle] = !!x;
    else if (Array.isArray(defaut)) e[cle] = defaut.map((d, i) => (d instanceof Grand ? Grand.lire(x[i] === undefined ? 0 : x[i]) : nombre(x[i], d)));
    else if (cle === 'marques' || cle === 'secrets') { for (const k in x) if (/^\w{1,30}$/.test(k)) e[cle][k] = nombre(x[k], 0); }
    else if (cle === 'options') { for (const k in defaut) if (typeof x[k] === typeof defaut[k]) defaut[k] = x[k]; }
  }
  e.niveaux = e.niveaux.map(n => Math.min(NIVEAUX, Math.floor(n)));
  const bits = depuisBase64(lu.objets);
  for (let id = 0; id < NB_OBJETS; id++) if (bits[id >> 3] & (1 << (id & 7))) e.objets[id] = 1;
  const paliers = lu.paliers ? depuisBase64(lu.paliers) : [];
  e.paliers = SERIES.map((s, i) => Math.min(paliers[i] || 0, s.seuils.length));
  return e;
}

/** Texte à copier d'un appareil à l'autre. */
const exporter = e => ENTETE + btoa(serialiser(e));
function importer(texte) {
  const t = texte.trim();
  return deserialiser(atob((t.startsWith(ENTETE) ? t.slice(ENTETE.length) : t).replace(/\s+/g, '')));
}
