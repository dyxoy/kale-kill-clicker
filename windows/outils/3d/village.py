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
    for k in range(5 if racines else 3): a = k * 2.1 + h.rand(); r = tronc * (.45 if k else .8); L.append(tige([(cos(a) * r * 1.5, -.25, sin(a) * r * 1.5), (cos(a) * r * .8, H * .10, sin(a) * r * .8), (cos(a + .6) * r * .5, tete * .6, sin(a + .6) * r * .5), (cos(a + 1.) * r * .7, tete, sin(a + 1.) * r * .7)], [tronc * .85, tronc * .62, tronc * .52, tronc * .42], 12 if racines else 15, 4, couleur=bois, genre=ECORCE))
    for k in range(branches):
        a = k / branches * 2 * pi + h.rand() * .5; l = R * (.62 + .34 * h.rand()); m = H * (.62 + .22 * h.rand()); e = np.array([cos(a) * l, m, sin(a) * l]); c = [np.array([0, tete * .8, 0]), np.array([cos(a) * l * .35, tete * 1.05 + (m - tete) * .3, sin(a) * l * .35]), np.array([cos(a + .15) * l * .7, tete + (m - tete) * .75, sin(a + .15) * l * .7]), e]; L.append(tige(c, [tronc * .42, tronc * .30, tronc * .18, tronc * .07], 10, 3, couleur=bois, genre=ECORCE)); A += [(*(e + [0, .15, 0]), R * .34), (*(c[2] + [0, H * .10, 0]), R * .34)]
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
    """L'enclume : socle évasé, taille étranglée, table d'acier poli, bigorne ronde, talon percé."""
    fer = dict(couleur='#474c51', genre=M); S = lambda y, l, a, b, r: np.insert(rectangle(l, b - a, r, 5) + [0, (a + b) / 2], 1, y, 1); T = lambda z, b, h, l, r: (lambda q: np.stack([-q[:, 0], q[:, 1] + (b + h) / 2, np.full(len(q), z)], 1))(rectangle(l, h - b, r, 5))
    pied = nappe([S(*q) for q in [(-.015, .184, -.171, .151, .010), (-.011, .196, -.178, .158, .012), (.020, .200, -.180, .160, .014), (.029, .192, -.175, .155, .016), (.046, .156, -.146, .124, .022), (.070, .114, -.102, .082, .028), (.100, .095, -.079, .059, .030), (.132, .096, -.080, .060, .028), (.158, .104, -.096, .078, .022), (.190, .110, -.125, .105, .014)]], bas=True, **fer)
    corps = nappe([T(*q) for q in [(-.302, .234, .248, .098, .006), (-.299, .230, .250, .108, .005), (-.24, .221, .250, .114, .005), (-.17, .200, .250, .115, .005), (-.11, .172, .250, .115, .005), (-.05, .150, .250, .115, .005), (.04, .150, .250, .115, .005), (.095, .166, .250, .115, .005), (.1175, .174, .250, .115, .005), (.1185, .174, .233, .107, .014), (.142, .172, .234, .102, .026), (.180, .173, .236, .093, .031), (.220, .180, .239, .079, .0295), (.260, .191, .243, .062, .026), (.300, .206, .247, .042, .0205), (.332, .222, .2505, .023, .0115), (.349, .233, .251, .012, .006), (.355, .240, .247, .004, .002)]], bas=True, haut=True, **fer).aretes(48)
    haut = corps.v[:, 1] > .2492; corps.c[haut & (corps.v[:, 2] < .119)] = hx('#949ca2'); corps.c[(corps.v[:, 2] > .1185) & (corps.v[:, 1] > .21)] = hx('#6d747a'); return unir(pied, corps, pave(0, .2503, -.236, .024, .0010, .024, '#0c0d0f', M), tour([(.0078, 0), (0, .0006)], 16, couleur='#0c0d0f', genre=M).va(.027, .2503, -.272)).salit(.22, 34)
@decor
def billot():
    """Un tronçon d'arbre : écorce crevassée, dessus scié où l'on lit les cernes, un cercle de fer."""
    n = 48; a = np.arange(n) / n * 2 * pi; d = np.stack([sin(a), 0 * a, cos(a)], 1); r = lambda y: .236 - .046 * y + .004 * sin(3 * a + 1) + .0016 * sin(16 * a + 3 * y) + .010 * (bruit(d * 2.6 + [0, y * 1.1, 0], 2.0) - .5) + .010 * np.exp(-y * 22); A = lambda y, k=1., q=None: d * (r(y if q is None else q) * k)[:, None] + [0, y, 0]
    cote = nappe([A(y) for y in (0, .03, .08, .14, .20, .26, .32, .38, .430)] + [A(.449, .984)], couleur='#6a5442', genre=ECORCE); K = np.concatenate([[.984], np.linspace(.955, .10, 18)]); h = np.random.RandomState(9); bout = nappe([A(.449 if i == 0 else .4585 + .003 * (1 - k), k, .449) for i, k in enumerate(K)], haut=True, couleur='#a88460'); bout.c *= np.concatenate([np.repeat([.60 if i == 0 else (.84 if i % 2 else 1.02) + .06 * h.randn() for i in range(len(K))], n), [.8]])[:, None]
    return unir(cote, bout.salit(.30, 16), tour([(.223, .366), (.2305, .369), (.2305, .400), (.223, .403)], n, couleur='#4a4643', genre=M).aretes(40))
@decor
def forge():
    """Le foyer : une table de brique, la hotte, la braise au creux."""
    F = [pave(0, .42, 0, 1.6, .84, 1.1, '#8a4a34', BRIQUE), pave(0, .87, 0, 1.7, .07, 1.2, '#5a4a40', P_), tour(galbe([(.35, 0), (.385, .06), (.375, .11), (.335, .118), (.27, .07), (.15, .035), (0, .03)], 3), 34, couleur='#3a302a', genre=P_).va(0, .90, .05), pave(0, 1.5, -.62, 1.7, 3.0, .16, '#7a4430', BRIQUE)]
    hot = tour([(.92, 1.72), (.90, 1.85), (.34, 2.7), (.30, 4.4)], 4, couleur='#5a3a2c', genre=BRIQUE).tourne('y', 45).franc(); F += [hot] + [pave(s * .78, 1.32, .42, .07, .90, .07, '#3a3634', M) for s in (1, -1)]; return unir(F)
@decor
def soufflet():
    """Le soufflet de forge : deux planches en poire, un cuir plissé, cloué tout autour, une tuyère de fer."""
    n = 40; a = np.arange(n) / n * 2 * pi; X, Z = .255 * sin(a) * (1 - .30 * np.maximum(0, cos(a)) ** 2), .40 * cos(a) * np.where(cos(a) > 0, 1.22, .92); C = np.stack([X, Z], 1); F = [plaque(C * 1.05, .032, 'y', rond=.006, couleur='#7a5232').va(0, s * .152, 0) for s in (1, -1)]
    pl = galbe([(.93, -.140), (1.03, -.105), (.91, -.070), (1.05, -.035), (.92, 0), (1.05, .035), (.91, .070), (1.03, .105), (.93, .140)], 3); peau = nappe([np.stack([X * k * (1 + .012 * sin(9 * a + y * 40)), np.full(n, y), Z * k], 1) for k, y in pl], couleur='#5a3420', genre=C_); peau.c *= np.repeat(np.interp(pl[:, 0], [.91, 1.05], [.62, 1.12]), n)[:, None]
    clou = [tour([(.0055, 0), (.0045, .003), (0, .0045)], 6, 'x', couleur='#b08a3c', genre=M).tourne('y', np.degrees(np.arctan2(-Z[i], X[i]))).va(X[i] * 1.052, s * .152, Z[i] * 1.052) for i in range(0, n, 2) for s in (1, -1)]
    return unir(F, peau, clou, tour(galbe([(.062, .455), (.058, .49), (.040, .60), (.029, .80), (.026, .95), (.018, .952), (.016, .85)], 3, [4, 5]), 20, 'z', couleur='#4a4f54', genre=M), tige([(0, .165, -.32), (.004, .188, -.52), (-.003, .200, -.72), (0, .206, -.86)], [.021, .019, .020, .023], 12, couleur='#6a4a2c'))
@decor
def charpoy():
    """Le lit de corde : quatre pieds tournés, un cadre, un tressage serré."""
    b = dict(couleur='#7a4a2a'); p = galbe([(.022, 0), (.027, .012), (.024, .035), (.032, .075), (.036, .14), (.031, .22), (.029, .27), (.036, .31), (.041, .345), (.041, .43), (.037, .452), (.024, .464), (0, .467)], 2, [8, 9]); F = [tour(p, 14, **b).va(x, 0, z) for x in (-.42, .42) for z in (-.92, .92)] + [tige([(x, .400, -.92), (x * 1.004, .397, 0), (x, .400, .92)], .026, 12, **b) for x in (-.42, .42)] + [tige([(-.42, .400, z), (0, .398, z), (.42, .400, z)], .026, 12, **b) for z in (-.92, .92)]
    c = dict(couleur='#cbb68a', genre=T_, bouts=False); y = lambda x, z: .4055 - .030 * (1 - (x / .42) ** 2) * (1 - (z / .92) ** 4); xs = np.linspace(-.42, .42, 9); zs = np.linspace(-.92, .92, 14)
    F += [tube([(x, y(x, z) + .0045 * (-1) ** (i + k), z + .010 * sin(k * 2.1) * x) for i, x in enumerate(xs)], .0062, 5, **c) for k, z in enumerate(np.linspace(-.865, .865, 31))] + [tube([(x + .004 * sin(z * 9 + k), y(x, z) - .0045 * (-1) ** (i + k), z) for i, z in enumerate(zs)], .0062, 5, **c) for k, x in enumerate(np.linspace(-.365, .365, 13))]; return unir(F).salit(.18, 30)
@decor
def table(): return unir(coffre(1.7, .05, .95, .008, 2, couleur='#6a4426').va(0, .76, 0), pave(0, .69, 0, 1.55, .08, .80, '#5a3820'), *[tour(galbe([(.022, 0), (.026, .02), (.024, .10), (.032, .40), (.034, .56), (.028, .60), (.038, .63), (.038, .74)], 3, [7]), 18, couleur='#5a3820').va(x, 0, z) for x in (-.75, .75) for z in (-.38, .38)])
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
def baril(): return unir(tour([(0, 0), (.280, 0), (.291, .008), (.294, .020), (.287, .034), (.285, .05), (.285, .270), (.292, .284), (.300, .300), (.292, .316), (.285, .33), (.285, .560), (.292, .574), (.300, .590), (.292, .606), (.285, .62), (.285, .84), (.291, .858), (.296, .872), (.292, .886), (.284, .888), (.276, .880), (.272, .866), (0, .866)], 44, couleur='#dfdbcc', genre=21).aretes(52), tour([(.028, .866), (.028, .874), (.018, .876), (0, .876)], 18, couleur='#b9b4a2', genre=21).va(.17, 0, .08)).salit(.25, 7)
@decor
def charrette():
    def roue(x): return [tour([(.60, -.035), (.66, -.035), (.66, .035), (.60, .035), (.60, -.035)], 22, 'x', couleur='#5a3c24').va(x, .66, 0), tour([(0, -.09), (.09, -.08), (.09, .08), (0, .09)], 10, 'x', couleur='#4a3220').va(x, .66, 0)] + [tube([(x, .66, 0), (x, .66 + .62 * sin(a), .62 * cos(a))], .024, 5, couleur='#6a4a2c') for a in np.arange(0, 2 * pi, pi / 5)]
    F = roue(-.78) + roue(.78) + [tube([(-.85, .66, 0), (.85, .66, 0)], .035, 7, couleur='#3a3634', genre=M)] + [pave(-.58 + .165 * k, .80, 0, .155, .04, 2.3, '#7a5836') for k in range(8)] + [pave(s * .64, 1.02, 0, .05, .06, 2.3, '#6a4a2c') for s in (1, -1)] + [tube([(s * .64, .8, z), (s * .64, 1.06, z)], .02, 5, couleur='#6a4a2c') for s in (1, -1) for z in np.linspace(-1.1, 1.1, 6)] + [tube([(s * .30, .74, 1.0), (s * .10, .78, 3.2)], .045, 7, couleur='#6a4a2c') for s in (1, -1)] + [tube([(-.75, .84, 3.15), (0, .90, 3.2), (.75, .84, 3.15)], .05, 7, couleur='#5a3c24')]; return unir(F)
@decor
def cruche():
    """La gharra, la cruche à eau du Pendjab : terre cuite peinte à la barbotine (les frises sont dessinées par le shader)."""
    return tour(galbe([(0, 0), (.070, .001), (.118, .022), (.160, .075), (.181, .145), (.170, .222), (.126, .286), (.082, .322), (.0705, .345), (.0735, .366), (.092, .384), (.0985, .391), (.0925, .3955), (.076, .384), (.060, .355), (.054, .331), (0, .330)], 3, [15]), 44, couleur='#a9633f', genre=POTERIE).salit(.22, 14)
@decor
def panier():
    """Un panier d'osier : des brins qui passent dessus, dessous, un bord roulé."""
    n, B = 52, 10; a = np.arange(n) / n * 2 * pi; d = np.stack([sin(a), 0 * a, cos(a)], 1); pr = galbe([(.150, .006), (.186, .030), (.214, .075), (.234, .125), (.242, .165)], 6); hs = np.linspace(.006, .165, 2 * B + 1); R = np.interp(hs, pr[:, 1], pr[:, 0]); P, C = [d * .02 + [0, .002, 0], d * .150 + [0, .002, 0]], [.7, .7]; st = np.where(np.arange(n) % 2 == 0, (-1.) ** (np.arange(n) // 2), 0)
    for i, (y, r) in enumerate(zip(hs, R)): b = i // 2; P.append(d * (r + (.0052 + .0042 * st * (-1) ** b if i % 2 else 0 * st))[:, None] + [0, y, 0]); C.append((1.12 if b % 3 else .80) if i % 2 else .50)
    for r, y in ((.226, .166), (.214, .120), (.186, .060), (.145, .020), (.02, .017)): P.append(d * r + [0, y, 0]); C.append(.62)
    o = nappe(P, bas=True, haut=True, couleur='#b5904f', genre=T_); o.c *= np.concatenate([np.repeat(C, n), [.7, .6]])[:, None]; bord = tube(d * .236 + [0, .172, 0], .0115, 8, ferme=True, couleur='#b5904f', genre=T_); bord.c *= np.repeat(np.where(np.arange(n) % 4 < 2, 1.1, .72), 8)[:, None]; return unir(o, bord).salit(.3, 60)
@decor
def ballot():
    """Un baluchon : un khes à carreaux noué par ses coins ; les plis montent au nœud, quatre oreilles retombent. `uv` : où l'on est sur la toile (le shader y trace les carreaux)."""
    n = 56; a = np.arange(n) / n * 2 * pi; d = np.stack([sin(a), 0 * a, cos(a)], 1); pr = galbe([(.03, -.034), (.17, -.034), (.262, -.008), (.322, .070), (.338, .160), (.312, .255), (.236, .345), (.140, .410), (.070, .446), (.040, .468), (.036, .482)], 3, [1]); ph = 11 * a + 1.1 * sin(2 * a + 1) + .8 * sin(3 * a + 2.2); P, C, U = [], [], []; rho = np.concatenate([[.03], .03 + np.cumsum(np.hypot(*np.diff(pr, axis=0).T))]); T = lambda x, z: np.stack([.5 + x / 1.9, .5 + z / 1.9], -1)
    for (r, y), q in zip(pr, rho):
        t = np.clip((y - .02) / .46, 0, 1); pli = 1 - 2.2 * np.abs(sin(ph / 2 + .25 * sin(5 * y))) ** .7; g = .016 + .150 * t ** 1.25; k = 1 - g * (pli + .55) + .06 * cos(4 * a + .8) * sin(pi * t) + .14 * (bruit(d * 1.6 + [0, y * 2.2, 4], 1.7) - .5) + .022 * (bruit(d * 3 + [0, y * 5, 9], 3.) - .5); P.append(d * [1.02, 1, .86] * (r * k)[:, None] + [0, y, 0] + np.outer(sin(a * 4 + 1) * .010 * (1 - t) * (y > 0), [0, 1, 0])); C.append(1 - .34 * np.clip(pli, 0, 1) * (.25 + .75 * t)); U.append(T(d[:, 0] * q, d[:, 2] * q))
    o = nappe(P, bas=True, haut=True, couleur='#b9a98a', genre=KHES); o.c *= np.concatenate([np.concatenate(C), [.6, .8]])[:, None]; F = [o]; U += [[[.5, .5], [.5, .9]]]; w5 = np.concatenate([np.linspace(-1, 1, 5), np.linspace(1, -1, 5)])
    for an, L, l in ((.35, .20, .066), (3.55, .185, .070), (1.95, .11, .050), (5.15, .12, .052)):
        Q, V = [], []
        for s in np.linspace(0, 1, 9): w = l * np.sin(pi * min(1, .10 + s * .62)) ** .9 * (1 - s ** 3.2) + .003; x = .018 + L * s; y = .486 + .085 * np.sin(s * 2.7) - .10 * s * s; e = np.repeat([.0035, -.0035], 5) * (1 - w5 ** 4); Q.append(np.stack([w5 * w, y + e + .020 * np.abs(w5) ** 1.5 * (1 - s) - .012 * cos(w5 * 5 + an) * s, np.full(10, x)], 1)); V.append(T(sin(an) * (.74 + x) + cos(an) * w5 * w, cos(an) * (.74 + x) - sin(an) * w5 * w)[::-1])
        f = nappe(np.array(Q)[:, ::-1], bas=True, haut=True, couleur='#b9a98a', genre=KHES); f.c *= np.concatenate([np.where(np.abs(np.tile(w5, 9)) > .9, .78, 1.02), [.8, .8]])[:, None]; U += V + [V[0][:1], V[-1][:1]]; F.append(f.tourne('y', np.degrees(an)))
    t = np.arange(18) / 18 * 2 * pi; N = [tube(np.stack([.036 * cos(t), .478 + .010 * sin(2 * t + q), .034 * sin(t)], 1), .0185, 8, ferme=True, couleur='#ab9b7c', genre=KHES).tourne('x', i) for q, i in ((0, 9), (2.2, -12))] + [caillou((.040, .026, .036), n=2, graine=3, force=.22, facettes=0, couleur='#b9a98a', genre=KHES).va(0, .497, 0)]; U += [T(f.v[:, 0] * 2 + .3, f.v[:, 2] * 2 + f.v[:, 1]) for f in N]
    o = unir(F, N).salit(.25, 14); o.uv = np.clip(np.concatenate([np.reshape(u, (-1, 2)) for u in U]), 0, 1); return o
@decor
def malle():
    """La malle de tôle peinte de tous les trains du Pendjab : couvercle emboîté, cerclages, cornières, rivets, moraillon, poignées."""
    L = dict(couleur='#b08a3c', genre=M); F = [coffre(.80, .34, .46, .018, 3, [(.086, .006, .005)], couleur='#3f5a62', genre=21).va(0, .19, 0)]; an = lambda x, e: (lambda q: np.stack([np.full(len(q), x), q[:, 1], q[:, 0]], 1))(rectangle(.46 + e, .34 + e, .018, 2)); F += [nappe([an(x + q, e) for q, e in ((-.018, .001), (-.016, .008), (.016, .008), (.018, .001))], **L).va(0, .19, 0).aretes(40) for x in (-.28, .28)]
    F += [coffre(.062, .052, .062, .010, 1, **L).va(sx * .3725, y, sz * .2025) for sx in (1, -1) for sz in (1, -1) for y in (.043, .337)] + [tour([(.0062, 0), (.0050, .0030), (0, .0046)], 8, 'z', couleur='#8f7030', genre=M).va(x, y, .234) for x in (-.28, .28) for y in (.06, .13, .22, .32)]
    F += [coffre(.074, .080, .008, .003, 1, **L).va(0, .272, .234), tige([(0, .252, .236), (0, .254, .252), (0, .238, .256), (0, .230, .238)], .0042, 8, **L), coffre(.044, .038, .015, .006, 2, couleur='#5a5f63', genre=M).va(0, .206, .250), tige([(-.013, .222, .250), (-.012, .243, .250), (0, .250, .250), (.012, .243, .250), (.013, .222, .250)], .0034, 8, couleur='#a9adb2', genre=M)]
    F += [pave(x, y, .2312, l, h, .0016, '#d2a63c', 21) for x, y, l, h in ((0, .055, .44, .007), (0, .232, .13, .007), (-.17, .232, .10, .007), (.17, .232, .10, .007), (-.2165, .1435, .007, .184), (.2165, .1435, .007, .184))]
    return unir(F, *[[tige([(s * .400, .220, -.058), (s * .424, .216, -.054), (s * .431, .200, -.030), (s * .433, .196, 0), (s * .431, .200, .030), (s * .424, .216, .054), (s * .400, .220, .058)], .0058, 9, couleur='#5a5f63', genre=M), pave(s * .401, .222, -.058, .006, .034, .026, '#5a5f63', M), pave(s * .401, .222, .058, .006, .034, .026, '#5a5f63', M)] for s in (1, -1)])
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
