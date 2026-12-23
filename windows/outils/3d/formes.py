"""Tourner, extruder, tordre : de quoi bâtir les objets et les décors. Une `Forme` porte sommets, faces, couleur et genre de matière."""
import numpy as np
from persos import Piece, hx, bruit, lisse, PEAU, TISSU, CUIR, METAL, POIL, OEIL, LAINE, BOIS
import couture as ct
from scipy.spatial.transform import Rotation as R

class Forme:
    def __init__(s, v, f, couleur='#ffffff', genre=BOIS, souple=0.): s.v = np.asarray(v, float).reshape(-1, 3); s.f = [list(map(int, q)) for q in f]; n = len(s.v); s.c = np.broadcast_to(hx(couleur) if isinstance(couleur, str) else np.asarray(couleur, float), (n, 3)).copy(); s.g = np.full(n, genre); s.s = np.broadcast_to(np.asarray(souple, float), (n,)).copy()
    def va(s, x=0, y=0, z=0): s.v = s.v + [x, y, z]; return s
    def tourne(s, axe, deg, centre=(0, 0, 0)): c = np.asarray(centre, float); s.v = R.from_euler(axe, deg, degrees=True).apply(s.v - c) + c; return s
    def mesure(s, x, y=None, z=None): s.v = s.v * [x, x if y is None else y, x if z is None else z]; return s
    def miroir(s): s.v = s.v * [-1, 1, 1]; s.f = [q[::-1] for q in s.f]; return s
    def copie(s): o = Forme(s.v.copy(), s.f); o.c, o.g, o.s = s.c.copy(), s.g.copy(), s.s.copy(); return o
    def salit(s, force=.25, freq=9, graine=0): s.c = s.c * (1 - force / 2 + force * bruit(s.v + graine, freq))[:, None]; return s
    def tremble(s, a, freq=6, graine=0): n = ct.normales(s.v, s.f); s.v = s.v + n * ((bruit(s.v + graine, freq) - .5) * 2 * a)[:, None]; return s
    def piece(s, nom, os=0): p = Piece(nom, s.v, s.f, os, s.c, s.g, s.s); return p
    def franc(s):
        """Arêtes vives : chaque face a ses propres sommets."""
        i = np.array([a for q in s.f for a in q]); k = 0; f = []
        for q in s.f: f.append(list(range(k, k + len(q)))); k += len(q)
        s.v, s.c, s.g, s.s, s.f = s.v[i], s.c[i], s.g[i], s.s[i], f; return s

def unir(*l):
    L = []
    for x in l: L += x if isinstance(x, (list, tuple)) else [x]
    f, d = [], 0
    for x in L: f += [[a + d for a in q] for q in x.f]; d += len(x.v)
    o = Forme(np.concatenate([x.v for x in L]), f); o.c = np.concatenate([x.c for x in L]); o.g = np.concatenate([x.g for x in L]); o.s = np.concatenate([x.s for x in L]); return o

def tour(profil, n=20, axe='y', **k):
    """Solide de révolution : profil = [(rayon, hauteur)…] de bas en haut."""
    p = np.array(profil, float); m = len(p); a = np.arange(n) / n * 2 * np.pi; v = np.stack([np.outer(p[:, 0], np.sin(a)), np.repeat(p[:, 1:2], n, 1), np.outer(p[:, 0], np.cos(a))], -1).reshape(-1, 3); f = []
    for i in range(m - 1):
        for j in range(n): b = (j + 1) % n; q = [i * n + j, i * n + b, (i + 1) * n + b, (i + 1) * n + j]; f.append([q[0], q[2], q[3]] if p[i, 0] < 1e-6 else [q[0], q[1], q[3]] if p[i + 1, 0] < 1e-6 else q)
    if axe == 'z': v = v[:, [0, 2, 1]] * [-1, 1, 1]
    if axe == 'x': v = v[:, [1, 0, 2]] * [1, -1, 1]
    return Forme(v, f, **k)

def tube(chemin, rayon, n=8, ferme=False, bouts=True, **k):
    """Tuyau le long d'un chemin ; rayon constant ou un par point."""
    c = np.array(chemin, float); m = len(c); r = np.broadcast_to(np.asarray(rayon, float), (m,)); t = np.roll(c, -1, 0) - np.roll(c, 1, 0) if ferme else np.gradient(c, axis=0); t /= np.maximum(np.linalg.norm(t, axis=1, keepdims=True), 1e-9)
    u = np.cross(t[0], [0, 1, 0]); u = u if np.linalg.norm(u) > .1 else np.cross(t[0], [1, 0, 0]); V, F = [], []
    for i in range(m):
        u = u - t[i] * (u @ t[i]); u /= np.linalg.norm(u); w = np.cross(t[i], u); a = np.arange(n) / n * 2 * np.pi; V.append(c[i] + (np.outer(np.cos(a), u) + np.outer(np.sin(a), w)) * r[i])
    for i in range(m if ferme else m - 1):
        e = (i + 1) % m
        for j in range(n): b = (j + 1) % n; F.append([i * n + j, i * n + b, e * n + b, e * n + j])
    if bouts and not ferme: F += [list(range(n))[::-1], [(m - 1) * n + j for j in range(n)]]
    return Forme(np.concatenate(V), F, **k)

def bloc(x, y, z, biseau=.12, **k):
    """Pavé centré, arêtes légèrement adoucies."""
    from persos import boite
    v, f = boite([0, 0, 0], [x / 2, y / 2, z / 2], biseau=biseau); return Forme(v, f, **k)

def plaque(contour, epaisseur, axe='x', rond=0., **k):
    """Contour fermé (a, b) extrudé, bords adoucis. axe x : contour dans le plan (z, y)."""
    p = np.array(contour, float); n = len(p); A = (np.roll(p, -1, 0)[:, 0] * p[:, 1] - np.roll(p, -1, 0)[:, 1] * p[:, 0]).sum(); p = p if A < 0 else p[::-1]
    c = p.mean(0); t = np.roll(p, -1, 0) - np.roll(p, 1, 0); t /= np.maximum(np.linalg.norm(t, axis=1, keepdims=True), 1e-9); nn = np.stack([-t[:, 1], t[:, 0]], 1); e = epaisseur / 2; couches = [(-e, rond), (-e + rond, 0), (e - rond, 0), (e, rond)] if rond else [(-e, 0), (e, 0)]
    V = [np.column_stack([np.full(n, h), (p - nn * r)[:, 1], (p - nn * r)[:, 0]]) for h, r in couches]; m = len(V); F = []
    for i in range(m - 1):
        for j in range(n): b = (j + 1) % n; F.append([i * n + j, i * n + b, (i + 1) * n + b, (i + 1) * n + j])
    v = np.concatenate(V); o = Forme(v, F, **k); T = _oreilles(p)
    d = len(o.v); o2 = Forme(np.concatenate([V[0], V[-1]]), [[a, c_, b] for a, b, c_ in T] + [[a + n, b + n, c_ + n] for a, b, c_ in T], **k); o = unir(o, o2)
    # chaque face regarde vers l'extérieur
    def sens(q, d): return q if np.cross(o.v[q[1]] - o.v[q[0]], o.v[q[2]] - o.v[q[0]]) @ d > 0 else q[::-1]
    ns = len(F); o.f = [sens(q, np.array([0, nn[k % n][1] + nn[(k + 1) % n][1], nn[k % n][0] + nn[(k + 1) % n][0]])) for k, q in enumerate(o.f[:ns])] + [sens(q, np.array([1. if o.v[q[0]][0] > 0 else -1., 0, 0])) for q in o.f[ns:]]
    if axe == 'y': o.v = o.v[:, [2, 0, 1]]
    if axe == 'z': o.v = o.v[:, [2, 1, 0]] * [1, 1, -1]
    return o

def _oreilles(p):
    """Triangulation d'un contour simple."""
    i = list(range(len(p))); T = []; s = np.sign((np.roll(p, -1, 0)[:, 0] * p[:, 1] - np.roll(p, -1, 0)[:, 1] * p[:, 0]).sum()); x = lambda a, b, c: ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) * -s; garde = 0
    while len(i) > 3 and garde < 9999:
        garde += 1
        for k in range(len(i)):
            a, b, c = i[k - 1], i[k], i[(k + 1) % len(i)]
            if x(p[a], p[b], p[c]) <= 1e-12: continue
            if any(x(p[a], p[b], p[q]) >= 0 and x(p[b], p[c], p[q]) >= 0 and x(p[c], p[a], p[q]) >= 0 for q in i if q not in (a, b, c)): continue
            T.append((a, b, c)); i.pop(k); break
        else: break
    T.append(tuple(i[:3])); return T

def caillou(r, n=3, graine=0, force=.35, plat=1., facettes=6, **k):
    """Rocher : une boule rognée par des plans, puis bosselée."""
    import bpy, bmesh
    b = bmesh.new(); bmesh.ops.create_icosphere(b, subdivisions=n, radius=1); v = np.array([x.co[:] for x in b.verts]); f = [[q.index for q in z.verts] for z in b.faces]; b.free(); h = np.random.RandomState(graine)
    for _ in range(facettes): d = h.randn(3); d /= np.linalg.norm(d); c = .55 + .35 * h.rand(); s = v @ d; v = v - np.outer(np.maximum(s - c, 0), d) * .92
    v = v * (1 + force * (bruit(v + graine * 3.1, 1.6) - .5) + force * .35 * (bruit(v + graine, 5) - .5))[:, None]; v = v * np.asarray(r) * [1, plat, 1]; return Forme(v, f, **k)
