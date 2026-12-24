"""Villes, plaines et maisons.   python village.py <dossier> [nom…]   (écrit village.js)"""
from montagne import *
D = {}; B, P_, M, T_, C_ = BOIS, PIERRE, METAL, TISSU, CUIR; BRIQUE, ENDUIT, LUMIERE, FEUILLU, HERBES = 11, 12, 13, 14, 15; cos, sin, pi = np.cos, np.sin, np.pi
def decor(f): D[f.__name__.replace('_', '-')] = f; return f
def pave(x, y, z, l, h, p, couleur='#8a7a60', g=BOIS, a=0, pe=0, ro=0):
    """Pavé à arêtes vives, centré en (x, y, z)."""
    v = np.array([[sx * l / 2, sy * h / 2, sz * p / 2] for sx in (-1, 1) for sy in (-1, 1) for sz in (-1, 1)], float); f = [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]]; o = Forme(v, f, couleur=couleur, genre=g, fil=np.eye(3)[int(np.argmax([l, h, p]))]).franc()
    if ro: o.tourne('z', ro)
    if pe: o.tourne('x', pe)
    if a: o.tourne('y', a)
    return o.va(x, y, z)
def ogive(l, h, pied, n=9, pointe=.35):
    """Le bord d'une arche brisée, de gauche à droite : largeur l, hauteur h, départ de l'arc à `pied`."""
    t = np.linspace(0, 1, n); g = [(-l / 2 * cos(k * pi / 2) ** (1 - pointe * .4), pied + (h - pied) * sin(k * pi / 2) ** 1.15) for k in t]; return [(-l / 2, 0)] + g + [(-x, y) for x, y in g[-2::-1]] + [(l / 2, 0)]
def paroi(L, H, E, trou=None, couleur='#a58a66', g=ENDUIT, x0=0):
    """Mur percé d'une arche ou d'une porte (trou : (largeur, hauteur, départ de l'arc, décalage))."""
    if not trou: return pave(0, H / 2, 0, L, H, E, couleur, g)
    l, h, pied, d = trou; c = [(-L / 2, 0)] + [(x + d, y) for x, y in (ogive(l, h, pied) if pied is not None else [(-l / 2, 0), (-l / 2, h), (l / 2, h), (l / 2, 0)])] + [(L / 2, 0), (L / 2, H), (-L / 2, H)]; return plaque(c, E, 'z', couleur=couleur, genre=g).franc()
def fenetre(l, h, y, z, x=0, bois='#4a3320', lum='#ffb45a', volets=True, grille=False):
    """Une fenêtre posée contre un mur qui regarde +z : cadre, fond (allumé la nuit), croisillons, volets."""
    P = [pave(x, y, z + .012, l, h, .03, lum, LUMIERE), pave(x, y + h / 2 + .04, z + .05, l + .20, .09, .13, bois), pave(x, y - h / 2 - .04, z + .06, l + .24, .08, .16, bois)] + [pave(x + s * (l / 2 + .035), y, z + .05, .08, h, .11, bois) for s in (1, -1)] + [pave(x, y, z + .045, .035, h, .03, bois), pave(x, y + h * .12, z + .045, l, .035, .03, bois)]
    if volets: P += [pave(x + s * (l * .5 + .07 + l * .235), y, z + .075, l * .47, h, .035, bois, a=s * -9) for s in (1, -1)]
    if grille: P += [pave(x + (k - 2) * l / 5, y, z + .055, .014, h, .014, '#2b2a28', M) for k in range(5)]
    return P
def porte(l, h, z, x=0, bois='#5a3d24', ouvert=0):
    P = [pave(x + s * (l / 2 + .06), h / 2, z + .04, .13, h, .16, '#3f2b1a') for s in (1, -1)] + [pave(x, h + .07, z + .05, l + .34, .16, .19, '#3f2b1a')]; k = 5
    for i in range(k): P.append(pave(x - l / 2 + l * (i + .5) / k, h / 2, z + .02, l / k - .012, h, .045, bois, ro=0)); P[-1].c *= .82 + .09 * ((i * 7) % 5)
    P += [pave(x, h * u, z + .055, l * .94, .10, .03, '#48301c') for u in (.2, .55, .86)] + [tour([(0, -.02), (.02, -.015), (.028, 0), (.02, .015), (0, .02)], 8, 'z', couleur='#3a3a3a', genre=M).va(x + l * .36, h * .5, z + .07)]; return P

def feuillage(amas, n, t, couleur, graine=0, plat=.55):
    """Des bouquets de feuilles autour de quelques centres : [(x, y, z, rayon)]."""
    h = np.random.RandomState(graine); V, F, U, C = [], [], [], []; tot = sum(a[3] ** 2 for a in amas); k0 = hx(couleur)
    for x, y, z, r in amas:
        for _ in range(max(3, int(n * r * r / tot))):
            d = h.randn(3); d /= np.linalg.norm(d); p = np.array([x, y, z]) + d * r * [1, plat, 1] * (h.rand() ** .45); s = t * (.75 + .5 * h.rand()); nn = d * .8 + h.randn(3) * .55 + [0, .45, 0]; nn /= np.linalg.norm(nn); u = np.cross(nn, h.randn(3)); u /= np.linalg.norm(u); w = np.cross(nn, u); o = len(V)
            for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1)): V.append(p + (u * a + w * b) * s / 2); U.append([(a + 1) / 2, (b + 1) / 2])
            F.append([o, o + 1, o + 2, o + 3]); q = (.55 + .55 * np.clip((d[1] + 1) / 2, 0, 1)) * (.85 + .3 * h.rand()); C += [k0 * q * [1 + .12 * (h.rand() - .5), 1, 1]] * 4
    f = Forme(V, F, genre=FEUILLU); f.c = np.array(C); f.uv = np.array(U); return f
def avec(f, *autres):
    n = sum(len(o.v) for o in autres); u = unir(*autres, f); u.uv = np.concatenate([coder_fil(o.fil) for o in autres] + [f.uv]); return u

def feuillu(H, R, graine, racines=0, cartes=230, couleur='#3f5a24', tronc=.30, t=1.0, bois='#5b4a3a', branches=8):
    h = np.random.RandomState(graine); L, A = [], []; tete = H * .40
    for k in range(5 if racines else 3): a = k * 2.1 + h.rand(); r = tronc * (.45 if k else .8); L.append(tube([(cos(a) * r * 1.5, -.25, sin(a) * r * 1.5), (cos(a) * r * .8, H * .10, sin(a) * r * .8), (cos(a + .6) * r * .5, tete * .6, sin(a + .6) * r * .5), (cos(a + 1.) * r * .7, tete, sin(a + 1.) * r * .7)], [tronc * .85, tronc * .62, tronc * .52, tronc * .42], 9, couleur=bois, genre=ECORCE))
    for k in range(branches):
        a = k / branches * 2 * pi + h.rand() * .5; l = R * (.62 + .34 * h.rand()); m = H * (.62 + .22 * h.rand()); e = np.array([cos(a) * l, m, sin(a) * l]); c = [np.array([0, tete * .8, 0]), np.array([cos(a) * l * .35, tete * 1.05 + (m - tete) * .3, sin(a) * l * .35]), np.array([cos(a + .15) * l * .7, tete + (m - tete) * .75, sin(a + .15) * l * .7]), e]; L.append(tube(c, [tronc * .42, tronc * .30, tronc * .18, tronc * .07], 7, couleur=bois, genre=ECORCE)); A += [(*(e + [0, .15, 0]), R * .34), (*(c[2] + [0, H * .10, 0]), R * .34)]
        for j in range(racines): u = .45 + .5 * h.rand(); q = c[1] * (1 - u) + e * u; q = q + h.randn(3) * [.35, 0, .35]; s = h.randn(3) * .12; L.append(tube([q, q * [1, .55, 1] + s, [q[0] + s[2], -.1 if h.rand() < .55 else q[1] * .35, q[2] + s[0]]], [.05, .032, .045 + .05 * h.rand()], 5, couleur='#6b5a46', genre=ECORCE))
    A += [(0, H * .84, 0, R * .42)]; tr = unir(L).salit(.4, 5).tremble(.02, 7); return avec(feuillage(A, cartes, t, couleur, graine), tr)
@decor
def banian(): return feuillu(10.5, 9.5, 4, racines=4, cartes=560, couleur='#3d5524', tronc=.62, t=1.55, branches=11)
@decor
def arbre1(): return feuillu(7.2, 3.4, 9, cartes=300, couleur='#4a6428', t=.98)
@decor
def arbre2(): return feuillu(5.4, 2.6, 21, cartes=230, couleur='#5a6b2c', tronc=.2, t=.84)
@decor
def buisson(): return avec(feuillage([(0, .45, 0, .62), (.5, .35, .1, .45), (-.45, .32, -.12, .5)], 90, .34, '#55622c', 6), tube([(0, -.1, 0), (.1, .5, 0)], .03, 5, couleur='#5b4a3a'))
@decor
def palmier():
    h = np.random.RandomState(3); H = 8.6; ch = [(0, -.3, 0), (.12, 2.2, .05), (.34, 4.6, .10), (.62, 6.9, .12), (.80, H, .12)]; L = [tube(ch, [.27, .19, .165, .155, .15], 9, couleur='#7a6248', genre=ECORCE)] + [tour([(.18, 0), (.205, .05), (.17, .12)], 9, couleur='#6a5440', genre=ECORCE).va(np.interp(y, [p[1] for p in ch], [p[0] for p in ch]), y, np.interp(y, [p[1] for p in ch], [p[2] for p in ch])) for y in np.arange(.5, H - .1, .34)]; V, F, U, C = [], [], [], []; c = np.array(ch[-1]) + [0, .1, 0]
    for k in range(22):
        a = k * 2.399; lev = 1.05 - 1.55 * (k / 22) ** .8; d = np.array([cos(a), 0, sin(a)]); w = np.array([-sin(a), 0, cos(a)]); l = 3.1 + .5 * h.rand(); o = len(V)
        for s in range(8):
            u = s / 7; p = c + d * l * (u * cos(lev * .8) + .12 * u * u) + np.array([0, l * (sin(lev) * u - .75 * u ** 2.1), 0]); la = .46 * (sin(pi * min(1, u * .9 + .10)) ** .6)
            for x, dy in ((-1, -.34), (0, 0), (1, -.34)): V.append(p + w * la * x + [0, dy * la, 0]); U.append([(x + 1) / 2, u]); C.append(hx('#4f6a2c') * (.6 + .6 * u) * (.85 + .3 * h.rand()))
        F += [[o + s * 3 + x, o + s * 3 + x + 1, o + s * 3 + x + 4, o + s * 3 + x + 3] for s in range(7) for x in (0, 1)]
    f = Forme(V, F, genre=FEUILLE); f.c = np.array(C); f.uv = np.array(U); return avec(f, *L)
def touffe(l, h_, n, couleur, epi, graine):
    h = np.random.RandomState(graine); V, F, U = [], [], []
    for k in range(n):
        a = k * pi / n + h.rand() * .4; d = np.array([cos(a), 0, sin(a)]) * l / 2; c = np.array([h.randn() * .06, 0, h.randn() * .06]); o = len(V); H = h_ * (.9 + .2 * h.rand())
        for x in (-1, 1):
            for j in range(4): V.append(c + d * x + [0, H * j / 3, 0]); U.append([(x + 1) / 2, j / 3])
        F += [[o + j, o + 4 + j, o + 5 + j, o + 1 + j] for j in range(3)]
    f = Forme(V, F, couleur=couleur, genre=HERBES, souple=epi); f.uv = np.array(U); return f
@decor
def ble(): return touffe(1.05, .98, 3, '#c9a14a', 1., 2)
@decor
def herbe(): return touffe(.85, .48, 3, '#8a8a4a', 0., 5)
@decor
def roseaux(): return touffe(1.1, 2.1, 3, '#7d8a4e', 0., 8)

def adobe(L, P, H, porte_x=-1.1, fen=(1.2,), graine=0, couleur='#a4855f', escalier=False):
    """Maison de terre : murs épais, toit plat bordé, poutres qui dépassent."""
    F = [pave(0, H / 2, 0, L, H, P, couleur, ENDUIT)]; F += [pave(0, H + .16, s * (P / 2 - .11), L + .06, .36, .24, couleur, ENDUIT) for s in (1, -1)] + [pave(s * (L / 2 - .11), H + .16, 0, .24, .36, P - .4, couleur, ENDUIT) for s in (1, -1)]
    F += [tube([(x, H - .22, P / 2 - .2), (x, H - .24, P / 2 + .34)], .065, 7, couleur='#4b3725') for x in np.linspace(-L / 2 + .4, L / 2 - .4, int(L / .8))]; F += porte(1.0, 1.95, P / 2, porte_x) + [pave(porte_x, .07, P / 2 + .30, 1.5, .14, .55, '#8a7a64', P_)]
    for x in fen: F += fenetre(.62, .72, 1.55, P / 2, x)
    if escalier: F += [pave(L / 2 + .42, (k + .5) * H / 11 / 1, P / 2 - .25 - k * .30, .80, (k + 1) * H / 11 if k < 10 else H, .30, couleur, ENDUIT).va(0, 0, 0) for k in range(0)] + [pave(L / 2 + .42, (k + 1) * H / 22, P / 2 - .25 - k * .30, .80, (k + 1) * H / 11, .30, couleur, ENDUIT) for k in range(11)]
    return unir(F)
@decor
def maison(): return adobe(6.2, 4.6, 2.9, fen=(1.1, 2.3), escalier=True)
@decor
def maison2(): return adobe(4.6, 4.0, 2.6, porte_x=.6, fen=(-1.1,), couleur='#b0926c')
def etage(L, P, n, brique, bois, graine, balcon=1, echoppe=True, H=3.1):
    h = np.random.RandomState(graine); F = []; Z = P / 2
    F.append(paroi(L, H, .30, (L * .62, 2.5, 1.55, 0) if echoppe else (1.2, 2.2, 1.6, -L * .22), '#b79a72', ENDUIT).va(0, 0, Z - .15)); F += [pave(s * (L / 2 - .15), H / 2, -.15, .30, H, P - .3, '#a5875f', ENDUIT) for s in (1, -1)] + [pave(0, H / 2, -P / 2 + .1, L, H, .2, '#a5875f', ENDUIT), pave(0, H + .06, 0, L + .24, .16, P + .3, '#c9b48e', ENDUIT)]
    if echoppe:                                          # l'échoppe : fond, étagères, sacs, auvent rayé
        F += [pave(0, 1.3, Z - 1.5, L - .5, 2.6, .1, '#6a4c32'), pave(0, .28, Z - .55, L * .60, .56, .75, '#5a3d26')] + [pave(0, 1.0 + .5 * k, Z - 1.32, L * .7, .04, .3, '#7a5636') for k in range(3)] + [tour([(0, 0), (.09, .01), (.10, .12), (.06, .19), (.07, .21), (0, .21)], 8, couleur=c, genre=M if k % 3 == 0 else B).va(-L * .3 + k * L * .085, 1.03 + .5 * (k % 3), Z - 1.32) for k, c in enumerate(['#b5652f', '#c9a24a', '#2f6a78', '#a83a2c', '#c9a24a', '#5f7a3a', '#b5652f', '#8d6b46'])]
        F += [caillou((.26, .30, .24), n=2, graine=k, force=.14, couleur=c, genre=T_).va(-L * .24 + k * L * .16, .70, Z - .5) for k, c in enumerate(['#b98a4a', '#a4482f', '#c9a24a', '#8a6a3c'])]; N = 9
        for k in range(N): x0 = -L * .36 + L * .72 * k / N; q = pave(x0 + L * .36 / N, 2.62, Z + .55, L * .72 / N, .02, 1.35, ('#a8402f', '#e2d2ab')[k % 2], T_, pe=19); F.append(q)
        F += [tube([(s * L * .35, 2.40, Z + 1.16), (s * L * .35, 0, Z + 1.20)], .028, 6, couleur='#6a4a2c') for s in (1, -1)]
    for e in range(1, n):
        y = H * e + .1; hh = H - .1; F.append(pave(0, y + hh / 2, 0, L, hh, P, brique, BRIQUE)); F.append(pave(0, y + hh, 0, L + .20, .14, P + .24, '#c9b48e', ENDUIT))
        if e == balcon:                                  # le balcon de bois ouvragé
            w = L * .62; F += [pave(0, y + .05, Z + .45, w + .1, .12, .95, bois), pave(0, y + 2.45, Z + .48, w + .34, .12, 1.10, bois), pave(0, y + 1.6, Z + .02, w, 1.5, .06, '#ffb45a', LUMIERE)] + [pave(-w / 2 + w * k / 6, y + 1.25, Z + .86, .075, 2.4, .075, bois) for k in range(7)] + [pave(0, y + u, Z + .87, w, .06, .06, bois) for u in (.95, 1.0 + 1.15)] + [pave(-w / 2 + w * (k + .5) / 26, y + .53, Z + .87, .030, .82, .030, bois) for k in range(26)]
            F += [pave(s * w / 2, y + .53, Z + .45, .05, .86, .85, bois) for s in (1, -1)] + [plaque([(x, yy) for x, yy in ogive(w / 6 * .84, .38, .02, 6)], .03, 'z', couleur=bois).va(-w / 2 + w * (k + .5) / 6, y + 2.05, Z + .87).miroir() for k in range(0)] + [pave(s * w * .36, y - .22, Z + .38, .10, .55, .10, bois, pe=-40) for s in (1, -1)]
        else:
            for x in ((-L * .27, L * .27) if L > 4 else (0,)): F += fenetre(.78, 1.35, y + 1.35, Z, x, bois=bois) + [plaque(ogive(.98, .42, .05, 6), .10, 'z', couleur='#c9b48e', genre=ENDUIT).va(x, y + 2.12, Z + .03)]
    y = H * n + .08; F += [pave(0, y + .32, Z - .10, L, .62, .2, brique, BRIQUE)] + [pave(s * (L / 2 - .1), y + .32, 0, .2, .62, P, brique, BRIQUE) for s in (1, -1)] + [pave(-L / 2 + L * (k + .5) / 7, y + .72, Z - .10, .28, .22, .22, '#c9b48e', ENDUIT) for k in range(7)]; return unir(F)
@decor
def immeuble(): return etage(5.4, 5.5, 3, '#a55f43', '#5a3a22', 1)
@decor
def immeuble2(): return etage(4.4, 5.5, 4, '#9a5a40', '#3f5a4a', 2, balcon=2)
@decor
def immeuble3(): return etage(6.4, 5.5, 2, '#b06a48', '#6a4426', 3, balcon=1)
@decor
def porte_ville():
    """La porte de la vieille ville : deux tours, une grande arche brisée, des merlons."""
    F = [paroi(7.0, 8.2, 1.6, (3.6, 5.8, 3.4, 0), '#a8654a', BRIQUE), plaque(ogive(4.5, 6.6, 3.5) + ogive(3.7, 5.9, 3.4)[::-1], 1.75, 'z', couleur='#d2bd96', genre=ENDUIT).franc()]
    for s in (1, -1): F += [tour([(1.75, 0), (1.65, 1.2), (1.55, 8.4), (1.75, 8.6), (1.75, 9.0), (1.6, 9.1), (1.6, 9.9), (0, 9.9)], 12, couleur='#a05c42', genre=BRIQUE).va(s * 4.7, 0, 0), tour([(1.72, 6.0), (1.72, 6.25)], 12, couleur='#d2bd96', genre=ENDUIT).va(s * 4.7, 0, 0)] + [pave(s * 4.7 + 1.45 * cos(a), 10.15, 1.45 * sin(a), .5, .6, .3, '#a8654a', BRIQUE, a=-np.degrees(a) + 90) for a in np.arange(0, 2 * pi, pi / 5)]
    F += [pave(-3.1 + k * 1.03, 8.55, .45, .55, .75, .4, '#a8654a', BRIQUE) for k in range(7)] + [pave(0, 7.3, .84, 6.4, .16, .1, '#d2bd96', ENDUIT), pave(0, 8.15, .84, 6.8, .14, .12, '#d2bd96', ENDUIT)]; return unir(F)
@decor
def mosquee():
    """Trois dômes blancs, quatre minarets de grès : la silhouette de Lahore, pour le fond."""
    G, W = '#a8513c', '#e6dfd0'; F = [paroi(46, 11, 6, (8, 9, 5, 0), G, P_).va(0, 0, 0), pave(0, 7.5, 1, 14, 15, 7, G, P_), plaque(ogive(8.5, 12, 6.5), .5, 'z', couleur='#7a3a2c', genre=P_).va(0, 0, 4.6), pave(0, 11.3, 0, 47, .7, 7, W, MARBRE)]
    dome = lambda r, x, y: tour([(r * .96, 0), (r * 1.0, r * .18), (r * 1.12, r * .55), (r * 1.06, r * .95), (r * .74, r * 1.42), (r * .34, r * 1.76), (r * .10, r * 2.0), (r * .05, r * 2.3), (0, r * 2.5)], 36, couleur=W, genre=MARBRE).va(x, y, -4); F += [dome(5.4, 0, 14), dome(4.1, -14, 11), dome(4.1, 14, 11)]
    for x in (-27, 27): F.append(tour([(2.1, 0), (1.9, 10), (2.3, 10.2), (1.8, 10.8), (1.6, 21), (2.2, 21.3), (1.5, 22), (1.35, 30), (2.0, 30.4), (1.2, 31), (1.1, 34), (1.5, 35.2), (1.1, 36.8), (.2, 38.6), (0, 40)], 10, couleur=G, genre=P_).va(x, 0, 0))
    return unir(F)
@decor
def minaret(): return unir(tour([(1.1, 0), (1.0, 5), (1.3, 5.2), (.92, 5.6), (.85, 11), (1.25, 11.3), (1.25, 11.7), (.7, 11.8), (.7, 13.6), (1.0, 13.8), (.95, 14.3), (.6, 15.1), (.12, 15.8), (0, 16.6)], 12, couleur='#dcd0b4', genre=ENDUIT), *[tour([(1.02, y), (1.06, y + .12), (1.02, y + .24)], 12, couleur='#2f7a5a', genre=ENDUIT) for y in (3, 8.4)])
@decor
def arche_puits():
    """L'arche du puits à degrés : piédroits de brique, voussoirs apparents."""
    F = [paroi(4.6, 3.5, .62, (2.0, 2.25, 1.15, 0), '#a0583e', BRIQUE)]; o = ogive(2.0, 2.25, 1.15, 8); h = np.random.RandomState(1)
    for i in range(1, len(o) - 2): a, b = np.array(o[i]), np.array(o[i + 1]); m = (a + b) / 2; d = m - [0, 1.0]; d /= np.linalg.norm(d); q = m + d * .17; k = pave(0, 0, 0, np.linalg.norm(b - a) * 1.02, .34, .74, '#b57a56', P_, ro=np.degrees(np.arctan2(*(b - a)[::-1]))); k.c *= .8 + .35 * h.rand(); F.append(k.va(*q, 0))
    return unir(F + [pave(0, 3.6, 0, 4.9, .22, .8, '#b8926a', P_)])
@decor
def brique(): return bloc(.23, .075, .11, biseau=.2, couleur='#a55f43', genre=P_).salit(.3, 12)
@decor
def enclume():
    P = [(-.30, .0), (-.10, -.02), (.12, -.02), (.12, -.10), (.06, -.13), (.05, -.20), (.13, -.27), (-.15, -.27), (-.07, -.20), (-.08, -.13), (-.14, -.09)]
    return unir(plaque(P, .115, rond=.008, couleur='#5a6066', genre=M), tour([(.055, .10), (.050, .17), (.036, .26), (.010, .35), (0, .355)], 12, 'z', couleur='#666d73', genre=M).mesure(1, .8, 1).va(0, -.045, 0), pave(0, -.27, -.01, .20, .03, .34, '#4c5257', M)).va(0, .27, 0)
@decor
def billot(): return tour([(.24, 0), (.235, .10), (.225, .44), (.21, .46), (0, .462)], 14, couleur='#6a4c30').tremble(.012, 7).salit(.35, 14)
@decor
def forge():
    """Le foyer : une table de brique, la hotte, la braise au creux."""
    F = [pave(0, .42, 0, 1.6, .84, 1.1, '#8a4a34', BRIQUE), pave(0, .87, 0, 1.7, .07, 1.2, '#5a4a40', P_), tour([(.34, 0), (.38, .10), (.30, .12), (.24, .04), (0, .03)], 12, couleur='#3a302a', genre=P_).va(0, .90, .05), pave(0, 1.5, -.62, 1.7, 3.0, .16, '#7a4430', BRIQUE)]
    hot = tour([(.92, 1.72), (.90, 1.85), (.34, 2.7), (.30, 4.4)], 4, couleur='#5a3a2c', genre=BRIQUE).tourne('y', 45).franc(); F += [hot] + [pave(s * .78, 1.32, .42, .07, .90, .07, '#3a3634', M) for s in (1, -1)]; return unir(F)
@decor
def soufflet():
    F = []; n = 7
    for s in (1, -1): F.append(plaque([(.42 * cos(a) * (1.25 if cos(a) > 0 else .9), .26 * sin(a)) for a in np.linspace(0, 2 * pi, 19)[:-1]], .03, 'y', couleur='#7a5232').va(0, s * .15, 0))
    F += [tour([(.86, -.14), (.96, -.10), (.86, -.05), (.96, 0), (.86, .05), (.96, .10), (.86, .14)], 18, couleur='#5a3420', genre=C_).mesure(.27, 1, .44), tube([(0, 0, .48), (0, 0, .95)], [.05, .025], 8, couleur='#4a4f54', genre=M), tube([(0, .16, -.35), (0, .20, -.85)], .022, 7, couleur='#6a4a2c')]; return unir(F)
@decor
def charpoy():
    F = [tube([(x, 0, z), (x, .46, z)], [.030, .038], 8, couleur='#7a4a2a') for x in (-.42, .42) for z in (-.92, .92)] + [tube([(x, .40, -.92), (x, .40, .92)], .026, 7, couleur='#7a4a2a') for x in (-.42, .42)] + [tube([(-.42, .40, z), (.42, .40, z)], .026, 7, couleur='#7a4a2a') for z in (-.92, .92)]
    F += [tube([(-.41, .405 + .01 * (k % 2), z), (0, .375, z + .02), (.41, .405, z)], .006, 4, couleur='#cbb68a', genre=T_, bouts=False) for k, z in enumerate(np.linspace(-.86, .86, 27))] + [tube([(x, .40, -.9), (x, .372, 0), (x, .40, .9)], .006, 4, couleur='#cbb68a', genre=T_, bouts=False) for x in np.linspace(-.36, .36, 11)]; return unir(F)
@decor
def table(): return unir(pave(0, .76, 0, 1.7, .05, .95, '#6a4426'), pave(0, .69, 0, 1.55, .08, .80, '#5a3820'), *[tube([(x, 0, z), (x, .74, z)], [.026, .036], 8, couleur='#5a3820') for x in (-.75, .75) for z in (-.38, .38)])
@decor
def chaise(): return unir(pave(0, .45, 0, .44, .04, .42, '#6a4426'), *[pave(x, .45 if z < 0 else .22, z, .045, .90 if z < 0 else .44, .045, '#5a3820') for x in (-.19, .19) for z in (-.18, .18)], pave(0, .80, -.19, .40, .16, .025, '#6a4426'), pave(0, .58, -.19, .40, .05, .02, '#6a4426'))
def toile(L, W, H, bandes, creux=.12, murs=0, n=14, couleurs=('#a8402f', '#e2d2ab')):
    """Une toile à deux pentes, un peu creuse entre ses attaches."""
    V, F, C = [], [], []; m = bandes * 2 + 1
    for i in range(m):
        for j in range(n + 1): u, v = i / (m - 1) - .5, j / n * 2 - 1; y = H - (H - murs) * abs(v) - creux * sin(pi * abs(v)) - creux * .4 * cos(u * 6.28 * 2) * (1 - abs(v)) * .5; V.append([u * L, y, v * W / 2]); C.append(hx(couleurs[(i // 2) % len(couleurs)]))
    F = [[i * (n + 1) + j, i * (n + 1) + j + 1, (i + 1) * (n + 1) + j + 1, (i + 1) * (n + 1) + j] for i in range(m - 1) for j in range(n)]; f = Forme(V, F, genre=T_); f.c = np.array(C); g = Forme(np.array(V) - [0, .012, 0], [q[::-1] for q in F], genre=T_); g.c = f.c * .8; return [f, g]
@decor
def tente():
    K = '#8d835c'; F = toile(3.2, 3.0, 2.1, 6, .10, .25, couleurs=(K,)) + [tube([(x, 0, 0), (x, 2.14, 0)], .03, 6, couleur='#6a4a2c') for x in (-1.6, 1.6)] + [tube([(x, .30, s * 1.48), (x * 1.05, -.02, s * 2.1)], .008, 4, couleur='#b8a87a', genre=T_) for x in (-1.55, 0, 1.55) for s in (1, -1)] + [pave(-1.58, .8, s * .62, .02, 1.5, 1.0, '#7d7350', T_) for s in (1, -1)]; return unir(F)
@decor
def shamiana():
    """La grande toile de fête, à bandes, sur ses mâts."""
    F = toile(16, 11, 4.6, 12, .35, 2.7, 16, ('#b03a2c', '#e8d9ae', '#1f7a4a', '#e8d9ae', '#d99a2c', '#e8d9ae')); 
    for x in np.linspace(-7.8, 7.8, 5): F += [tube([(x, 0, s * 5.4), (x, 2.75, s * 5.4)], .045, 7, couleur='#8a6a3c') for s in (1, -1)]
    for s in (1, -1): F += [pave(-7.7 + 15.4 * (k + .5) / 22, 2.52, s * 5.45, .66, .34, .02, ('#b03a2c', '#e2b23c', '#1f7a4a')[k % 3], T_) for k in range(22)]
    return unir(F)
@decor
def mat_blanc(): return unir(tour([(.32, 0), (.32, .22), (.22, .24), (.22, .42), (.05, .44), (.045, 6), (.03, 11.6), (.07, 11.66), (.085, 11.75), (.05, 11.84), (0, 11.86)], 14, couleur='#e8e4d6', genre=22))
@decor
def baril(): return unir(tour([(0, 0), (.285, 0), (.295, .02), (.285, .05), (.285, .28), (.30, .30), (.285, .32), (.285, .57), (.30, .59), (.285, .61), (.285, .84), (.295, .87), (.285, .89), (.27, .87), (0, .87)], 22, couleur='#dfdbcc', genre=21)).salit(.25, 7)
@decor
def charrette():
    def roue(x): return [tour([(.60, -.035), (.66, -.035), (.66, .035), (.60, .035), (.60, -.035)], 22, 'x', couleur='#5a3c24').va(x, .66, 0), tour([(0, -.09), (.09, -.08), (.09, .08), (0, .09)], 10, 'x', couleur='#4a3220').va(x, .66, 0)] + [tube([(x, .66, 0), (x, .66 + .62 * sin(a), .62 * cos(a))], .024, 5, couleur='#6a4a2c') for a in np.arange(0, 2 * pi, pi / 5)]
    F = roue(-.78) + roue(.78) + [tube([(-.85, .66, 0), (.85, .66, 0)], .035, 7, couleur='#3a3634', genre=M)] + [pave(-.58 + .165 * k, .80, 0, .155, .04, 2.3, '#7a5836') for k in range(8)] + [pave(s * .64, 1.02, 0, .05, .06, 2.3, '#6a4a2c') for s in (1, -1)] + [tube([(s * .64, .8, z), (s * .64, 1.06, z)], .02, 5, couleur='#6a4a2c') for s in (1, -1) for z in np.linspace(-1.1, 1.1, 6)] + [tube([(s * .30, .74, 1.0), (s * .10, .78, 3.2)], .045, 7, couleur='#6a4a2c') for s in (1, -1)] + [tube([(-.75, .84, 3.15), (0, .90, 3.2), (.75, .84, 3.15)], .05, 7, couleur='#5a3c24')]; return unir(F)
@decor
def cruche(): return tour([(0, 0), (.09, .005), (.15, .06), (.18, .15), (.15, .25), (.075, .32), (.07, .36), (.095, .39), (.08, .39), (.055, .35), (0, .33)], 16, couleur='#a4603c', genre=22).salit(.25, 14)
@decor
def panier(): return tour([(0, 0), (.16, .005), (.24, .16), (.25, .18), (.23, .18), (.15, .03), (0, .03)], 16, couleur='#b08a4c', genre=T_).salit(.4, 60)
@decor
def ballot(): return unir(caillou((.34, .26, .28), n=2, graine=4, force=.18, couleur='#b9a98a', genre=T_).va(0, .22, 0), tube([(-.02, .47, -.02), (.05, .55, .03), (.10, .50, .10)], [.05, .035, .02], 6, couleur='#b9a98a', genre=T_)).salit(.25, 14)
@decor
def malle(): return unir(bloc(.80, .34, .46, biseau=.12, couleur='#3f5a62', genre=M).va(0, .19, 0), *[pave(x, .19, 0, .035, .355, .475, '#b08a3c', M) for x in (-.28, .28)], pave(0, .27, .235, .10, .08, .02, '#c9a24a', M))
@decor
def borne(): return unir(plaque(ogive(.44, .92, .55), .20, 'z', couleur='#d8cfb8', genre=P_).va(0, -.05, 0), pave(0, .60, .105, .34, .03, .01, '#3a3a36', P_), pave(0, .46, .105, .26, .03, .01, '#3a3a36', P_)).salit(.25, 9)
@decor
def poteau(): return unir(tube([(0, -.4, 0), (0, 7.4, 0)], [.13, .09], 8, couleur='#6a543c'), pave(0, 6.8, 0, 1.7, .10, .10, '#5a4430'), pave(0, 6.2, 0, 1.3, .10, .10, '#5a4430'), *[tour([(.02, 0), (.045, .03), (.03, .06), (.045, .09), (0, .12)], 8, couleur='#cfd8d4', genre=P_).va(x, 6.86, 0) for x in (-.75, -.3, .3, .75)], *[tour([(.02, 0), (.045, .03), (.03, .06), (.045, .09), (0, .12)], 8, couleur='#cfd8d4', genre=P_).va(x, 6.26, 0) for x in (-.55, .55)])
@decor
def cairn():
    h = np.random.RandomState(6); return unir([caillou((.34, .20, .30) if k < 26 else (.26, .16, .24), n=2, graine=k, force=.3, plat=.7, couleur='#6a6862', genre=P_).va((h.rand() * 2 - 1) * 1.15 * (1 - k / 90), .10 + .55 * (k / 52) ** .9 * (.7 + .3 * h.rand()), (h.rand() * 2 - 1) * .62 * (1 - k / 70)) for k in range(52)])
@decor
def pont():
    """Pont de bois sur chevalets, 12 m, étroit."""
    F = [tube([(s * 1.05, 0, -6.2), (s * 1.05, .02, 6.2)], .13, 8, couleur='#5a4430') for s in (1, 0, -1)] + [pave(0, .17, -6 + .24 * (k + .5), 2.7, .07, .222, '#7a6248') for k in range(50)]; h = np.random.RandomState(2)
    for q in F[3:]: q.c *= .78 + .4 * h.rand()
    for z in np.linspace(-6, 6, 7): F += [tube([(s * 1.25, .1, z), (s * 1.28, 1.15, z)], .045, 6, couleur='#5a4430') for s in (1, -1)]
    F += [tube([(s * 1.28, 1.12, -6.1), (s * 1.28, 1.10, 6.1)], .04, 6, couleur='#6a543c') for s in (1, -1)] + [tube([(s * 1.27, .65, -6.1), (s * 1.27, .65, 6.1)], .025, 6, couleur='#6a543c') for s in (1, -1)]
    for z in (-3.1, 3.1): F += [tube([(s * .9, -.1, z), (s * 1.8, -6, z)], [.13, .16], 7, couleur='#4a3828') for s in (1, -1)] + [tube([(-1.45, -2.6, z), (1.45, -2.6, z)], .08, 6, couleur='#4a3828'), tube([(-1.0, -.4, z), (1.5, -3.4, z)], .06, 6, couleur='#4a3828')]
    return unir(F)
@decor
def planche(): return bloc(2.7, .07, .222, biseau=.1, couleur='#7a6248').salit(.4, 9)

def ecrire(D, sortie):
    d = sys.argv[1]; v = sys.argv[2:] or list(D); s = ''
    for n in v:
        f = D[n](); p = f.piece(n)
        if hasattr(f, 'uv'): p.uv = f.uv
        t = np.ptp(f.v, axis=0).max(); ombres([p], 20, float(np.clip(t * .16, .02, 1.1))); p.ao = .20 + .80 * p.ao; r = assembler([p]); r['W'] = np.zeros((len(r['v']), 4)); s += ligne(n, r)
    open(f'{d}/{sortie}.js', 'w').write(s); print(sortie, len(s) // 1024, 'Ko')
if __name__ == '__main__': ecrire(D, 'village')
