"""Le jeu d'échecs de Kale : cinq pièces tournées, et un cavalier sculpté. Hauteurs en mètres, le pied posé sur y = 0, le cavalier regarde +z.
python echecs.py <dossier> [vue.png]"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from finir import *
from formes import *
from skimage.measure import marching_cubes
from scipy.ndimage import map_coordinates
cos, sin, pi = np.cos, np.sin, np.pi

# ── le cavalier : un volume défini par des distances, en millimètres ──
def union(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h)
def creuse(a, b, k): return -union(-a, b, k)
def boule(P, c, r): q = (P - np.array(c)) / np.array(r); k0 = np.sqrt((q * q).sum(-1)); k1 = np.sqrt(((q / np.array(r)) ** 2).sum(-1)); return k0 * (k0 - 1) / np.maximum(k1, 1e-6)
def os_(P, a, b, ra, rb, plat=1.):
    """Un cône arrondi de a vers b ; `plat` : épaisseur en x par rapport au reste."""
    a, b = np.array(a, float), np.array(b, float); Q = P.copy(); Q[..., 0] = Q[..., 0] / plat; ba = b - a; ba[0] /= plat; h = np.clip(((Q - a) @ ba) / (ba @ ba), 0, 1); return (np.sqrt(((Q - a - h[..., None] * ba) ** 2).sum(-1)) - (ra + (rb - ra) * h)) * min(1, plat)
def courbe(L, n=40):
    """Une ligne lisse par des points (y, z, rayons…)."""
    L = np.array(L, float); t = np.linspace(0, 1, len(L)); from scipy.interpolate import CubicSpline; return CubicSpline(t, L)(np.linspace(0, 1, n))

def le_long(M, y, z):
    """Distance à une ligne brisée du plan (y, z), et où l'on en est : 0 au début, 1 au bout."""
    dd = np.full(y.shape, 1e9); s = np.zeros(y.shape); L = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(M[:, :2], axis=0).T))]); L /= L[-1]
    for i in range(len(M) - 1): a, u = M[i, :2], M[i + 1, :2] - M[i, :2]; h = np.clip(((y - a[0]) * u[0] + (z - a[1]) * u[1]) / (u @ u), 0, 1); q = (y - a[0] - h * u[0]) ** 2 + (z - a[1] - h * u[1]) ** 2; m = q < dd; dd[m] = q[m]; s[m] = (L[i] + h * (L[i + 1] - L[i]))[m]
    return np.sqrt(dd), s

def cavalier(pas=.29):
    g = [np.arange(-13, 13 + pas, pas), np.arange(12, 77 + pas, pas), np.arange(-20, 25 + pas, pas)]; P = np.stack(np.meshgrid(*g, indexing='ij'), -1).astype(np.float32); x, y, z = P[..., 0], P[..., 1], P[..., 2]; ax = np.abs(x); S = P.copy(); S[..., 0] = ax; Y, Z = np.meshgrid(g[1], g[2], indexing='ij')
    # l'encolure : une suite d'ellipses le long d'une courbe en S
    C = courbe([(12, -.5, 11.6, 11.6), (22, -1.8, 9.2, 12.2), (32, -4.2, 7.2, 11.4), (42, -5.0, 6.1, 9.8), (51, -2.6, 5.7, 8.2), (57.5, 1.0, 5.3, 6.4)], 30)
    for i in range(len(C)): q = boule(P, (0, C[i, 0], C[i, 1]), (C[i, 2], 4.2, C[i, 3])); d = q if i == 0 else union(d, q, 2.2)
    d = union(d, boule(P, (0, 24, 6.0), (7.6, 9.0, 7.0)), 4.0); d = union(d, boule(S, (4.6, 25, 6.2), (4.3, 8.5, 5.2)), 2.0); d = creuse(d, os_(P, (0, 34, 9.4), (0, 15, 14.6), 1.1, 1.6), 2.4)   # le poitrail, partagé en deux
    # la tête : crâne, joue, chanfrein, naseaux, mâchoire
    t = os_(P, (0, 58.4, 2.8), (0, 47.0, 17.2), 6.0, 3.5, .82); t = union(t, os_(P, (0, 55.2, 3.6), (0, 43.2, 14.2), 5.6, 2.6, .78), 2.4); t = union(t, boule(S, (2.6, 50.4, 5.2), (3.7, 6.9, 6.3)), 1.4)
    t = union(t, boule(P, (0, 45.2, 17.4), (3.7, 3.8, 4.1)), 1.8); t = union(t, boule(P, (0, 41.7, 14.5), (2.6, 2.3, 3.0)), 1.2); t = creuse(t, os_(S, (4.6, 52.2, 11.6), (3.9, 47.4, 16.0), 1.0, .6), 1.6)        # le creux de la joue
    t = union(t, os_(S, (3.7, 55.6, 8.2), (2.5, 49.6, 14.8), 1.15, .6), .9); t = union(t, os_(P, (0, 60.0, 8.6), (0, 49.4, 18.6), 2.0, 1.4, 1.1), 1.4)                                                             # l'os de la joue, le chanfrein
    d = union(d, t, 2.2); d = creuse(d, boule(S, (4.9, 45.6, .8), (3.0, 5.4, 2.6)), 1.8)
    # l'œil : une orbite, une bille, deux paupières
    d = creuse(d, boule(S, (5.7, 56.9, 7.7), (1.7, 2.1, 2.9)), .8); d = union(d, boule(S, (3.75, 56.8, 7.6), (1.5, 1.5, 1.95)), .12)
    for a, b, e in (((4.7, 58.2, 5.0), (4.55, 58.75, 7.6), .72), ((4.55, 58.75, 7.6), (3.8, 57.7, 10.4), .72), ((4.55, 55.4, 5.9), (3.9, 55.3, 9.6), .42)): d = union(d, os_(S, a, b, e, e * .75), .5)
    # la crinière : une crête épaisse, sculptée en longues mèches
    r2, s2 = le_long(courbe([(19, -12.6), (29, -14.9), (39, -14.6), (48.5, -11.6), (56.5, -6.4), (62.2, -.6)], 80), Y, Z); r = r2[None].astype(np.float32); s_ = s2[None].astype(np.float32)
    N = 9.; u = s_ * N + .055 * r + .16 * np.sin(r * .42 + 1.); k = np.floor(u); c = u - k; long_ = 9.6 + 1.5 * np.sin(k * 2.4) - 3.2 * np.clip(s_ - .8, 0, 1) * 5; bout = r - long_ * (1 - 1.05 * np.abs(c - .42) ** 1.8)
    ep = np.clip(1.75 - .040 * r, .5, 2) * np.clip(s_ / .14, 0, 1) ** .7 * np.clip((2.2 - Z[None].astype(np.float32) - .25 * np.clip(Y[None].astype(np.float32) - 58, 0, 9)) / 2.6, -.2, 1) * np.clip(1 - np.abs(c - .5) ** 2.6 * 5.2, -.4, 1) + .20 * np.cos(c * 6.2832 * 3) * np.clip(1 - np.abs(c - .5) * 2.2, 0, 1); nu = d.copy(); meche = np.maximum(d - ep, bout * .72); d = np.minimum(d, meche)
    crete = np.maximum(r - (3.6 * np.clip(s_ / .10, 0, 1) + .2) + .55 * np.abs(2 * c - 1) ** 2.4, ax - (3.0 - .06 * r)); d = union(d, crete.astype(np.float32), 1.2); rai = np.maximum(ax - .42, r - 5.2); d = creuse(d, rai.astype(np.float32), .5); del nu
    # le toupet, trois mèches entre les oreilles ; les oreilles, dressées
    for a, b, e in (((0, 64.4, 1.0), (0, 61.8, 6.6), 1.5), ((0, 61.8, 6.6), (.0, 56.6, 12.6), 1.3), ((1.5, 63.9, 1.4), (1.7, 60.8, 7.4), 1.15), ((1.7, 60.8, 7.4), (1.2, 57.6, 11.2), .95)): d = union(d, os_(S, a, b, e, e * (.95 if b[1] > 60 else .25)), .35)
    q = S - np.array([3.35, 61.0, .2], np.float32); u = np.array([.12, .97, .06]); u /= np.linalg.norm(u); w = np.array([.80, -.10, .59]); w -= u * (w @ u); w /= np.linalg.norm(w); h = (q @ u) / 10.6; a_ = q @ w; b_ = q @ np.cross(u, w); la = 2.55 * np.clip(h + .30, 0, 1) ** .45 * np.clip(1.02 - h, 0, 1) ** .62 + .10
    o = (np.sqrt((b_ / la) ** 2 + (a_ / (la * .50 + .25)) ** 2) - 1) * la * .55; o = np.maximum(o, (h - 1.02) * 10); o = creuse(o, (np.sqrt((b_ / (la * .62)) ** 2 + ((a_ - la * .55) / (la * .52)) ** 2 + (np.clip(.20 - h, 0, 1) * 4) ** 2) - 1) * la * .5, .35); d = union(d, o.astype(np.float32), .7)
    # le naseau, la bouche, la ganache : des creux nets
    d = union(d, boule(S, (2.55, 46.8, 19.2), (1.5, 1.9, 2.0)), .8); d = creuse(d, os_(S, (3.95, 47.0, 18.6), (3.25, 45.9, 20.2), .62, .85), .45); m = le_long(np.array([[43.0, 18.8], [43.9, 15.6], [45.6, 12.6]]), Y, Z)[0][None].astype(np.float32); d = creuse(d, m - .30, .5)
    d = creuse(d, np.abs(le_long(courbe([(58.0, 1.2), (52.0, -1.2), (46.0, 1.6), (43.6, 6.4)], 30), Y, Z)[0][None].astype(np.float32)) - .02, 1.1)
    d = np.maximum(d, 13.2 - y); v, f, _, _ = marching_cubes(d, 0., spacing=(pas,) * 3); v += [a[0] for a in g]; G = np.gradient(d, pas)
    def normales(V): q = ((V - [a[0] for a in g]) / pas).T; n = np.stack([map_coordinates(k, q, order=1, mode='nearest') for k in G], 1); return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
    return v, f, normales

def reduire(v, f, cible):
    vider(); o = ct.objet('c', v, f.tolist()); bpy.context.view_layer.objects.active = o; m = o.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, cible / len(f)); bpy.ops.object.modifier_apply(modifier='d'); me = o.data; V = np.zeros(len(me.vertices) * 3); me.vertices.foreach_get('co', V); V = V.reshape(-1, 3); return np.stack([V[:, 0], V[:, 2], -V[:, 1]], 1), [list(p.vertices) for p in me.polygons]

# ── les pièces tournées : (rayon, hauteur) en millimètres ──
PIED = [(0, 0), (17.2, 0), (18.4, .8), (18.4, 3.6), (17.6, 4.4), (16.9, 4.9), (17.2, 5.6), (17.0, 7.4), (15.6, 9.0), (13.2, 10.4), (12.2, 11.0), (12.4, 11.8), (12.0, 12.8), (10.6, 13.4)]
def pied(k): return [(r * k, y * (.55 + .45 * k)) for r, y in PIED]
def fut(k, y0, y1, r0, r1, n=9): return [(r1 + (r0 - r1) * (1 - i / n) ** 2.6, y0 + (y1 - y0) * i / n) for i in range(1, n + 1)]
def bague(r, y, h, saillie): return [(r, y), (r + saillie * .7, y + h * .10), (r + saillie, y + h * .35), (r + saillie, y + h * .62), (r + saillie * .6, y + h * .92), (r * .98, y + h)]
def rond(r, y, a0=-1.25, a1=pi / 2, n=12): return [(max(0, r * cos(a)), y + r * sin(a)) for a in np.linspace(a0, a1, n)]
def tourner_(L, n=64):
    L = [(a * .001, b * .001) for a, b in L]; return tour(L, n, couleur='#ffffff', genre=BOIS)
def pion(): return [tourner_(pied(.80) + fut(1, 11.6, 27.5, 8.2, 4.3) + bague(4.4, 27.8, 2.6, 4.0) + [(4.0, 30.8)] + rond(6.6, 36.4))]
def tour_():
    c = tourner_(pied(.92) + fut(1, 13.2, 36, 9.6, 7.0) + bague(7.0, 36.2, 2.6, 2.6) + [(7.6, 39.6), (9.6, 41.0), (10.4, 42.0), (10.4, 45.0), (7.4, 45.0), (7.4, 43.4), (0, 43.0)]); L = [c]
    for k in range(6):
        a = np.linspace(k * pi / 3 + .13, (k + 1) * pi / 3 - .13, 9); V, F = [], []
        for q in a:
            for r, y in ((10.4, 44.9), (10.4, 49.0), (7.4, 49.0), (7.4, 44.9)): V.append([r * cos(q) * .001, y * .001, r * sin(q) * .001])
        for i in range(8): F += [[i * 4 + j, i * 4 + (j + 1) % 4, i * 4 + 4 + (j + 1) % 4, i * 4 + 4 + j][::-1] for j in range(3)]
        F += [[0, 1, 2, 3][::-1], [32, 33, 34, 35]]; L.append(Forme(V, F, '#ffffff', BOIS))
    return L
def fou():
    corps = pied(.88) + fut(1, 12.6, 42, 8.8, 4.5) + bague(4.5, 42.2, 2.2, 4.6) + bague(4.4, 45.0, 1.5, 2.2) + [(4.3, 47.2), (6.6, 50.2), (7.3, 53.2), (6.9, 56.6), (5.2, 60.4), (2.9, 63.4), (1.5, 64.6)] + rond(2.3, 66.6, -.95); o = tourner_(corps)
    v = o.v * 1000; n = np.array([0, .62, .78]); k = (v - [0, 58.6, 5.2]) @ n; h = (v[:, 1] > 50) & (v[:, 1] < 64); r = np.hypot(v[:, 0], v[:, 2]); w = np.exp(-(k / .85) ** 2) * h * (v[:, 2] > -1.5); o.v = o.v - o.v * [1, 0, 1] * (w * .42)[:, None]; return [o]
def dame():
    corps = pied(1.0) + fut(1, 13.6, 56, 10.4, 5.0) + bague(5.0, 56.2, 2.6, 5.0) + bague(4.9, 59.4, 1.8, 2.8) + [(4.9, 62.2), (6.4, 67), (9.2, 74.2), (9.9, 75.4), (9.4, 76.2), (7.2, 75.6), (6.4, 76.6), (4.6, 78.9), (2.2, 80.0)] + rond(2.6, 82.2, -.95); o = tourner_(corps, 72); v = o.v * 1000; a = np.arctan2(v[:, 2], v[:, 0]); w = np.clip((v[:, 1] - 72.6) / 2.4, 0, 1) * (np.hypot(v[:, 0], v[:, 2]) > 7) * (v[:, 1] < 76.5); o.v[:, 1] -= .0024 * w * (np.abs(sin(a * 4.5)) < .55); return [o]
def roi():
    corps = pied(1.04) + fut(1, 14.0, 62, 10.8, 5.4) + bague(5.4, 62.2, 2.8, 5.2) + bague(5.2, 65.6, 2.0, 3.0) + [(5.2, 68.6), (6.6, 73), (9.0, 80.8), (9.3, 82.2), (8.6, 83.0), (7.4, 83.4), (4.4, 86.0), (2.4, 87.2), (2.0, 88.0)]; c = [(1.5, 0), (1.05, 3.6), (3.9, 3.1), (3.9, 6.9), (1.05, 6.4), (1.6, 10), (-1.6, 10), (-1.05, 6.4), (-3.9, 6.9), (-3.9, 3.1), (-1.05, 3.6), (-1.5, 0)]
    x = plaque([(a * .001, b * .001) for a, b in c], .0026, axe='z', rond=.0006, couleur='#ffffff', genre=BOIS); w = np.ptp(x.v, 0); x = x if w[0] > w[2] else x.tourne('y', 90); y0 = x.v[:, 1].min(); return [tourner_(corps, 72), x.va(0, .0872 - y0, 0)]

def cuire_(nom, L, d): p = unir(*L).piece(nom); return p

def faire(dossier, seul=False):
    v, f, nor = cavalier(); print('cavalier brut', len(v), len(f)); V, F = reduire(v, f, 13000); n = nor(V); C = Forme(V * .001, F, '#ffffff', BOIS); vol = sum(np.dot(C.v[t[0]], np.cross(C.v[t[1]], C.v[t[2]])) for t in F[:4000])
    if vol < 0: C.f = [q[::-1] for q in C.f]
    if ((ct.normales(C.v, C.f) * n).sum(1) < 0).mean() > .5: n = -n
    s = ''; import tempfile, re; vieux = re.findall(r'Cine\.recevoir\("[^\n]+\n', open(f'{dossier}/echecs.js').read()) if seul else []; s = ''.join(l for l in vieux if 'echec-cavalier' not in l)
    for nom, L in (('echec-pion', pion()), ('echec-tour', tour_()), ('echec-fou', fou()), ('echec-dame', dame()), ('echec-roi', roi()), ('echec-cavalier', None))[-1 if seul else 0:]:
        ps = [q.piece(nom) for q in (L or [tourner_(pied(.96) + [(0, 13.6)])])]
        if L is None: q = C.piece(nom); q.n = n; ps.append(q)
        ombres(ps, 40, .02)
        for q in ps: q.ao = .15 + .85 * q.ao
        r = assembler(ps); r['W'] = np.zeros((len(r['v']), 4))
        with tempfile.TemporaryDirectory() as t: empaqueter(nom, r, None, t); s += open(f'{t}/{nom}.js').read()
    open(f'{dossier}/echecs.js', 'w').write(s); print('echecs', len(s) // 1024, 'Ko')
if __name__ == '__main__': faire(sys.argv[1], 'cavalier' in sys.argv[2:])      # « cavalier » : ne refait que lui
