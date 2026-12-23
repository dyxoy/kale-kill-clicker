"""Exporte les mouvements captés (CMU) sur le squelette du jeu.   python mouvements.py <dossier> <paquet> [clip…]"""
import sys, os, json, zlib, base64
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, mh, squelette as sq
from bvh import Bvh
from scipy.spatial.transform import Rotation as R
from clips import PAQUETS
IPS = 20; ANIMES = [i for i, n in enumerate(sq.NOMS) if n in sq.SOURCE]; _P = None

def repos():
    global _P
    if _P is None:
        b = mh.Base(); v = mh.modeler(b, genre=1, age=.56, muscle=.92, poids=.56, taille=.6, proportions=.85, race=(.12, .25, .63)); c = np.unique(b.faces['body'][:, :4]); _P = sq.positions(mh.articulations(b, v * (1.93 / v[c, 1].max())))
    return _P

def cycle(b, debut, fin, mini=16):
    """Les deux images les plus semblables (pose et vitesse) : le cycle se referme presque tout seul."""
    L = b.P[:, debut:fin] - b.P[:1, debut:fin] * [1, 0, 1]; h = b.G[0, debut:fin] @ np.array([0, 0, 1.]); a = np.arctan2(h[:, 0], h[:, 2]); c, s = np.cos(a), np.sin(a)
    X = np.stack([L[..., 0] * c - L[..., 2] * s, L[..., 1], L[..., 0] * s + L[..., 2] * c], -1).transpose(1, 0, 2).reshape(fin - debut, -1); V = np.gradient(X, axis=0) * 4; Z = np.concatenate([X, V], 1); n = len(Z); best = (1e18, 0, n - 1)
    for i in range(n - mini):
        d = ((Z[i + mini:] - Z[i]) ** 2).sum(1) / (1 + .0025 * np.arange(mini, n - i)); j = int(d.argmin())
        if d[j] < best[0]: best = (d[j], i, i + mini + j)
    return debut + best[1], debut + best[2] + 1

def clip(fichier, debut, fin, miroir=False, place=False, boucle=False, cap=None, vitesse=1., lisser=0, hauteur=None):
    """Extrait un mouvement, le fait partir de l'origine en regardant vers +z. `boucle` raccorde la fin au début."""
    P = repos(); b = Bvh(fichier, 4); fin = min(fin, b.n)
    if boucle: debut, fin = cycle(b, debut, fin)
    q, r = sq.reporter(b, P, debut, fin, miroir=miroir)
    f0 = R.from_quat(q[:max(2, len(q) // 12), 0]).apply([0, 0, 1.]).mean(0) if cap is None else None; a = -np.degrees(np.arctan2(f0[0], f0[2])) if cap is None else cap
    ry = R.from_euler('y', a, degrees=True); q[:, 0] = (ry * R.from_quat(q[:, 0])).as_quat(); r = ry.apply(r); r[:, [0, 2]] -= r[0, [0, 2]]
    if place: r[:, [0, 2]] -= np.outer(np.linspace(0, 1, len(r)), r[-1, [0, 2]] - r[0, [0, 2]])
    if hauteur is not None: r[:, 1] += hauteur
    n = max(2, int(round((len(q) - 1) / b.ips * IPS / vitesse)) + 1); t = np.linspace(0, len(q) - 1, n); i = np.minimum(t.astype(int), len(q) - 2); f = t - i; q = sq.continu(q)
    Q = q[i] * (1 - f)[:, None, None] + q[i + 1] * f[:, None, None]; Q /= np.linalg.norm(Q, axis=-1, keepdims=True); rr = r[i] * (1 - f)[:, None] + r[i + 1] * f[:, None]
    if boucle:                                           # fondu de la fin vers le début
        k = max(3, n // 5); g = np.linspace(0, 1, k) ** 2 * (3 - 2 * np.linspace(0, 1, k))
        for j in range(k):
            a_, w = n - k + j, g[j]; c = Q[0].copy(); s = np.sign((c * Q[a_]).sum(-1, keepdims=True)); s[s == 0] = 1; Q[a_] = Q[a_] * (1 - w) + c * s * w; Q[a_] /= np.linalg.norm(Q[a_], axis=-1, keepdims=True); rr[a_, 1] = rr[a_, 1] * (1 - w) + rr[0, 1] * w
    return Q, rr, float(P[0, 1])

def ecrire(paquet, dossier, seulement=None):
    out, blocs = {}, []
    for nom, (fichier, d, f, *o) in PAQUETS[paquet].items():
        if seulement and nom not in seulement: continue
        o = o[0] if o else {}; Q, r, h = clip(fichier, d, f, **o); q = Q[:, ANIMES]; q = q * np.where(q[..., 3:] < 0, -1, 1); m = max(np.abs(r / h).max(), .1); er = m / 32000
        blocs += [np.round(q[..., :3] * 32767).astype(np.int16).tobytes(), np.round(r / h / er).astype(np.int16).tobytes()]; out[nom] = dict(n=len(q), ips=IPS, er=float(f'{er:.4e}'), **({'place': 1} if o.get('place') else {}), **({'tourne': 1} if o.get('tourne') else {}))
    # delta entre images : se compresse mieux ? non : les quaternions 16 bits passent mieux tels quels, rangés par octet
    z = zlib.compress(b''.join(blocs), 9); s = f"Cine.brut[{json.dumps(paquet)}]=[{json.dumps(dict(os=ANIMES, clips=out), separators=(',', ':'))},'{base64.b64encode(z).decode()}'];\n"
    open(f'{dossier}/{paquet}.js', 'w').write(s); print(paquet, len(out), 'mouvements', sum(c['n'] for c in out.values()) / IPS, 's', len(s) // 1024, 'Ko')

if __name__ == '__main__': ecrire(sys.argv[2], sys.argv[1], sys.argv[3:] or None)
