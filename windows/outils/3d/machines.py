"""Rail, fleuve, guerre et petites choses.   python machines.py <dossier> [nom…]   (écrit machines.js)"""
from math import sqrt
from village import *
D = {}
def decor(f): D[f.__name__.replace('_', '-')] = f; return f
ACIER, FER, NOIR, LAITON, OR = '#aeb9bf', '#4a4f54', '#23262a', '#c39a45', '#e0ad3c'
def cyl(r, l, x=0, y=0, z=0, axe='x', c=FER, g=METAL, n=16, creux=0.):
    p = [(0, -l / 2), (r * .94, -l / 2), (r, -l / 2 + r * .06), (r, l / 2 - r * .06), (r * .94, l / 2), (0, l / 2)] if not creux else [(creux, -l / 2), (r, -l / 2), (r, l / 2), (creux, l / 2), (creux, -l / 2)]; return tour(p, n, axe, couleur=c, genre=g).va(x, y, z)
def roue_fer(r, x, y, z, rayons=12, ep=.11, c='#2b2d30', s=1):
    return [cyl(r, ep, x, y, z, c='#6d7276', n=26, creux=r * .90), cyl(r * .92, ep * .8, x, y, z, c=c, n=26, creux=r * .80), cyl(r * .20, ep * 1.4, x, y, z, c=c, n=12)] + [pave(x, y + r * .5 * cos(a), z + r * .5 * sin(a), ep * .45, r * .72, r * .075, c, M, pe=np.degrees(a)) for a in np.arange(rayons) / rayons * 2 * pi]
@decor
def rail():
    """Douze mètres de voie : ballast, traverses, deux rails."""
    n = 25; X = [-2.3, -1.55, -.75, 0, .75, 1.55, 2.3]; Y = [-.30, .02, .06, .05, .06, .02, -.30]; h = np.random.RandomState(4); V = [[x + h.randn() * .05, y + h.randn() * .028 * (abs(x) < 2), z] for z in np.linspace(-6, 6, n) for x, y in zip(X, Y)]; m = len(X); F = [[i * m + j, (i + 1) * m + j, (i + 1) * m + j + 1, i * m + j + 1] for i in range(n - 1) for j in range(m - 1)]
    P = [Forme(V, F, couleur='#6b6257', genre=P_).salit(.6, 14)] + [pave(0, .115, -6 + .6 * (k + .5), 2.65, .14, .25, '#4a3526') for k in range(20)] + [caillou((.07, .05, .07), n=1, graine=k, force=.3, couleur='#7a7064', genre=P_).va(h.uniform(-1.7, 1.7), .07, h.uniform(-6, 6)) for k in range(46)]
    for s in (1, -1): P += [pave(s * .838, .20, 0, .14, .022, 12.0, '#6a4030', M), pave(s * .838, .26, 0, .022, .11, 12.0, '#6a4030', M), pave(s * .838, .325, 0, .070, .042, 12.0, '#a9afb2', M)]
    return unir(P)
@decor
def loco():
    """La locomotive à vapeur, avant vers +z : chaudière, cheminée, dômes, abri, roues motrices, bielles, tender."""
    y = 2.05; F = [cyl(.86, 6.0, 0, y, 1.2, 'z', '#1f2a26', n=26), cyl(.93, 1.35, 0, y, 4.85, 'z', NOIR, n=26), tour([(0, 0), (.90, 0), (.84, .08), (.45, .16), (.12, .19), (.10, .26), (0, .27)], 22, 'z', couleur='#2b2d30', genre=M).va(0, y, 5.52)]
    F += [cyl(.88, .07, 0, y, z, 'z', '#b08a3c', n=26) for z in (-1.6, .3, 2.2, 4.1)] + [tour([(.30, 0), (.24, .10), (.22, .62), (.31, .80), (.33, .86), (.26, .88), (.20, .80), (.20, .3)], 18, couleur=NOIR, genre=M).va(0, y + .86, 4.9), tour([(.36, -.1), (.34, .18), (.30, .36), (.18, .47), (0, .50)], 18, couleur='#b08a3c', genre=M).va(0, y + .84, 2.0), tour([(.30, -.1), (.29, .20), (.18, .34), (0, .36)], 18, couleur='#1f2a26', genre=M).va(0, y + .84, .2)]
    F += [cyl(.045, .22, .12, y + 1.32, -1.3, 'y', LAITON, n=8), cyl(.045, .22, -.12, y + 1.32, -1.3, 'y', LAITON, n=8)] + [tube([(s * .97, y + .52, 5.3), (s * .97, y + .52, -1.6)], .022, 6, couleur=LAITON, genre=M) for s in (1, -1)]
    F += [pave(0, 1.12, 1.6, 2.7, .06, 8.2, '#8a2f24', M), pave(0, .95, 5.72, 2.75, .36, .10, '#a8352a', M), pave(0, 1.0, 1.4, 1.2, .3, 8.0, NOIR, M)] + [cyl(.22, .10, s * .88, .98, 6.12, 'z', '#8d9296', n=16) for s in (1, -1)] + [cyl(.06, .36, s * .88, .98, 5.92, 'z', '#8d9296', n=8) for s in (1, -1)]
    F += [pave((k - 4) * .30, .48, 5.98 - abs(k - 4) * .10, .06, .62, .06, '#a8352a', M, pe=18) for k in range(9)] + [pave(0, .22, 6.0, 2.2, .06, .10, '#a8352a', M)]
    F += [cyl(.22, .30, 0, y + 1.05, 5.62, 'z', '#2b2d30', n=16), cyl(.18, .02, 0, y + 1.05, 5.785, 'z', '#ffd9a0', LUMIERE, n=16)]
    for s in (1, -1):
        F += [q for z in (-.9, .85, 2.6) for q in roue_fer(.80, s * .84, .345 + .80, z, 14)] + [q for z in (4.35, 5.25) for q in roue_fer(.44, s * .84, .345 + .44, z, 10)]
        F += [cyl(.27, .95, s * 1.18, 1.02, 4.8, 'z', '#1f2a26', n=16), pave(s * 1.12, .92, 1.0, .05, .11, 3.7, '#b9bec2', M), tube([(s * 1.20, 1.02, 4.3), (s * 1.20, .95, .85)], .035, 6, couleur='#c6cbce', genre=M), pave(s * 1.30, 1.32, 3.1, .04, .10, 2.4, '#8d9296', M)]
    F += [pave(s * 1.32, 2.10, -2.6, .06, 1.95, 1.7, '#1f2a26', M) for s in (1, -1)] + [pave(0, 2.1, -1.78, 2.7, 1.95, .06, '#1f2a26', M), pave(0, 3.14, -2.75, 3.0, .08, 2.3, NOIR, M), pave(s_ := 0, 1.25, -2.8, 2.6, .10, 2.0, NOIR, M)] + [pave(s * 1.355, 2.55, -2.45, .02, .62, .75, '#ffb45a', LUMIERE) for s in (1, -1)] + [pave(s * .78, 2.62, -1.742, .46, .52, .02, '#ffb45a', LUMIERE) for s in (1, -1)]
    F += [pave(0, 1.75, -6.4, 2.6, 1.5, 4.6, '#1f2a26', M), pave(0, .92, -6.4, 2.2, .22, 5.0, NOIR, M), caillou((1.15, .55, 1.9), n=3, graine=3, force=.35, couleur='#17181a', genre=P_).va(0, 2.45, -6.2), pave(0, 1.75, -6.4, 2.64, .07, 4.64, '#b08a3c', M)] + [q for s in (1, -1) for z in (-4.9, -6.4, -7.9) for q in roue_fer(.48, s * .84, .345 + .48, z, 10)]
    return unir(F)
@decor
def wagon():
    """Une voiture de voyageurs, quinze mètres, fenêtres à barreaux."""
    L, W = 14.6, 2.9; c = '#5b2f28'; F = [pave(0, 1.06, 0, W - .3, .22, L, NOIR, M), pave(0, 1.55, 0, W, .80, L, c, B), pave(0, 2.98, 0, W, .46, L, c, B), pave(0, 1.98, 0, W + .05, .06, L + .04, '#c9a45a', B), pave(0, 2.74, 0, W + .05, .05, L + .04, '#c9a45a', B)]; N = 11
    F += [pave(0, 2.35, s * (L / 2 - .04), W, .84, .08, c, B) for s in (1, -1)] + [pave(s * (W / 2 - .05), 2.35, -L / 2 + L * k / N, .10, .84, .30 if k % 5 else .62, c, B) for s in (1, -1) for k in range(N + 1)] + [pave(s * (W / 2 - .14), 2.35, 0, .03, .82, L - .3, '#ff9d45', LUMIERE) for s in (1, -1)]
    F += [pave(s * (W / 2 - .03), 2.35, -L / 2 + L * (k + u) / N, .022, .84, .022, '#2b2a28', M) for s in (1, -1) for k in range(N) for u in (.3, .5, .7)]
    m = 13; V, Q = [], []
    for z in (-L / 2 - .18, L / 2 + .18):
        for k in range(m): a = pi * k / (m - 1); V.append([cos(a) * (W / 2 + .10), 3.18 + .46 * sin(a) ** .8, z])
    Q = [[k, k + 1, m + k + 1, m + k] for k in range(m - 1)]; F += [Forme(V, Q, couleur='#8f8a7c', genre=B, fil=(0, 0, 1)).franc(), Forme(V, [list(range(m))[::-1], list(range(m, 2 * m))], couleur=c, genre=B).franc()] + [cyl(.13, .22, 0, 3.72, z, 'y', '#6d6a60', n=10) for z in np.linspace(-5.6, 5.6, 6)]
    F += [pave(s * (W / 2 + .02), 2.05, z, .05, 1.95, .78, '#4a241e', B) for s in (1, -1) for z in (-L / 2 + .62, L / 2 - .62)] + [pave(s * (W / 2 + .16), .82 - .28 * k, z, .30, .05, .80, NOIR, B) for s in (1, -1) for z in (-L / 2 + .62, L / 2 - .62) for k in range(2)]
    for z0 in (-4.9, 4.9): F += [pave(0, .80, z0, 1.9, .16, 2.9, NOIR, M)] + [q for s in (1, -1) for z in (-.95, .95) for q in roue_fer(.46, s * .84, .345 + .46, z0 + z, 9)] + [pave(s * 1.02, .84, z0, .10, .26, 2.5, '#33363a', M) for s in (1, -1)]
    F += [cyl(.2, .09, s * .88, 1.02, e * (L / 2 + .42), 'z', '#8d9296', n=12) for s in (1, -1) for e in (1, -1)] + [cyl(.05, .4, s * .88, 1.02, e * (L / 2 + .2), 'z', '#8d9296', n=7) for s in (1, -1) for e in (1, -1)]; return unir(F)
@decor
def fourgon():
    """Le dernier wagon : une fenêtre ouverte de chaque côté, une plateforme et des marches à l'arrière (−z). Plancher à y = 1.22."""
    L, W = 8.4, 2.9; c = '#5b2f28'; o = '#c9a45a'; zb = -2.6; zm, lb = (zb + L / 2) / 2, L / 2 - zb; F = [pave(0, 1.06, 0, W - .3, .22, L, NOIR, M), pave(0, 1.195, 0, W - .1, .05, L, '#6a4a30', B)]
    for s in (1, -1):
        x = s * (W / 2 - .04); F += [pave(x, 1.62, zm, .08, .84, lb, c, B), pave(x, 2.95, zm, .08, .50, lb, c, B), pave(x, 2.37, (zb + .7) / 2, .08, .66, .7 - zb, c, B), pave(x, 2.37, (1.7 + L / 2) / 2, .08, .66, L / 2 - 1.7, c, B), pave(x + s * .03, 2.02, zm, .05, .06, lb, o, B), pave(x + s * .03, 2.73, zm, .05, .05, lb, o, B), pave(x + s * .05, 2.05, 1.2, .16, .04, 1.1, o, B)]
        F += [cyl(.028, 2.0, s * 1.30, 2.18, -4.08, 'y', '#8d9296', n=8), pave(s * 1.30, 1.72, -3.35, .04, .05, 1.5, '#8d9296', M), pave(s * 1.30, 2.12, -3.35, .05, .06, 1.5, o, B), pave(s * .88, 1.72, -4.08, .86, .05, .04, '#8d9296', M), pave(s * .88, 2.12, -4.08, .86, .06, .05, o, B), cyl(.022, .95, s * .46, 1.66, -4.08, 'y', '#8d9296', n=8)] + [cyl(.012, .9, s * 1.30, 1.66, -4.0 + .23 * k, 'y', '#5a5f63', n=6) for k in range(1, 6)] + [cyl(.012, .9, s * (.46 + .21 * k), 1.66, -4.08, 'y', '#5a5f63', n=6) for k in range(1, 4)]
    F += [pave(0, 2.2, L / 2 - .04, W, 2.0, .08, c, B), pave(0, 3.13, zb, .94, .16, .08, c, B)] + [pave(s * (.46 + W / 2) / 2, 2.2, zb, W / 2 - .46, 2.0, .08, c, B) for s in (1, -1)] + [pave(s * .47, 2.14, zb - .05, .05, 1.90, .05, o, B) for s in (1, -1)] + [pave(0, 3.12, .9, 1.3, .03, 2.4, '#ffb45a', LUMIERE)]
    F += [pave(0, .86, -4.36, .86, .05, .30, '#6a4a30', B), pave(0, .54, -4.60, .86, .05, .30, '#6a4a30', B)] + [pave(s * .41, .80, -4.46, .03, .66, .05, NOIR, M, pe=32) for s in (1, -1)] + [cyl(.075, .16, 1.12, 2.62, -4.16, 'z', NOIR, n=12), cyl(.055, .02, 1.12, 2.62, -4.25, 'z', '#ff3a20', LUMIERE, n=14)]
    m = 13; V = []
    for z in (-L / 2 - .10, L / 2 + .18):
        for k in range(m): a = pi * k / (m - 1); V.append([cos(a) * (W / 2 + .10), 3.18 + .46 * sin(a) ** .8, z])
    Q = [[k, k + 1, m + k + 1, m + k] for k in range(m - 1)]; T = np.array(V); T[:, 1] -= .05; F += [Forme(V, Q, couleur='#8f8a7c', genre=B, fil=(0, 0, 1)).franc(), Forme(T, [q[::-1] for q in Q], couleur='#6a4a30', genre=B, fil=(0, 0, 1)).franc(), Forme(V, [list(range(m))[::-1], list(range(m, 2 * m))], couleur=c, genre=B).franc()]
    for z0 in (-2.4, 2.6): F += [pave(0, .80, z0, 1.9, .16, 1.0, NOIR, M)] + [q for s in (1, -1) for q in roue_fer(.46, s * .84, .345 + .46, z0, 9)] + [pave(s * 1.02, .84, z0, .10, .26, 1.1, '#33363a', M) for s in (1, -1)]
    F += [cyl(.2, .09, s * .88, 1.02, L / 2 + .42, 'z', '#8d9296', n=12) for s in (1, -1)] + [cyl(.05, .4, s * .88, 1.02, L / 2 + .2, 'z', '#8d9296', n=7) for s in (1, -1)]; return unir(F)
@decor
def portiere():
    """Porte de wagon, gonds en x = 0, serrure à .80 du gond et .92 du bas."""
    return unir([pave(.45, .92, 0, .90, 1.84, .045, '#4a241e', B)] + [pave(.45, y, s * .03, .78, .10, .02, '#6a372c', B) for y in (.22, .92, 1.62) for s in (1, -1)] + [pave(.80, .92, s * .040, .09, .20, .010, LAITON, M) for s in (1, -1)] + [cyl(.012, .012, .80, .945, s * .044, 'z', '#080606', B, n=10) for s in (1, -1)] + [pave(.80, .918, s * .044, .010, .045, .012, '#080606', B) for s in (1, -1)] + [cyl(.022, .09, .72, .99, s * .06, 'x', LAITON, n=8) for s in (1, -1)])
@decor
def pelle():
    """Une pelle de chauffeur, manche de z = 0 à 1.05."""
    b, m = dict(couleur='#8a5c30', genre=B), dict(couleur='#5a5f63', genre=M); K = np.concatenate([np.linspace(-1, 1, 11), np.linspace(1, -1, 11)]); e = np.repeat([.0022, -.0022], 11); fer = nappe([np.stack([-K * .128 * w, .004 + e + .044 * np.abs(K) ** 3.2 * np.clip((1.47 - z) / .22, 0, 1) + r * (1 - K ** 2 * .35), np.full(22, z)], 1) for z, w, r in ((1.085, .80, .046), (1.095, .93, .034), (1.115, 1.0, .014), (1.15, 1.02, .002), (1.24, 1.02, 0), (1.34, 1.02, 0), (1.42, 1.0, 0), (1.450, .97, 0))], bas=True, haut=True, **m).aretes(50)
    fer.c *= (.80 + .55 * lisse(1.30, 1.45, fer.v[:, 2]))[:, None]; return unir(tige([(0, 0, 0), (0, .003, .35), (0, -.002, .75), (0, 0, 1.10)], [.0165, .0175, .0170, .0180], 16, **b), tour(galbe([(0, -.064), (.010, -.062), (.0135, -.050), (.0145, 0), (.0135, .050), (.010, .062), (0, .064)], 2), 16, 'x', **b), tour([(.0185, 1.00), (.0215, 1.01), (.0225, 1.10), (.0150, 1.16), (0, 1.18)], 18, 'z', **m).va(0, .008, 0), fer)
@decor
def gourdin():
    """Un gourdin de bois, le long de z, la main en z = 0."""
    n = 14; h = np.random.RandomState(11); P = []; R = []
    for i in range(n + 1): t = i / n; P.append((.010 * sin(t * 5.1), .012 * sin(t * 3.7 + 1), -.24 + 1.24 * t)); R.append(.0175 + .010 * t ** 1.6 + .0022 * h.randn())
    F = [tige(P, R, 14, 2, couleur='#6e4c2c', genre=B)] + [caillou((.012, .010, .016), n=2, graine=k, force=.3, couleur='#59391f', genre=B).va(*(np.array(P[4 + 3 * k]) + [.020 * (-1) ** k, .010, 0])) for k in range(3)]; return unir(F)
@decor
def tronc():
    """Le tronc couché en travers de la voie, le long de x."""
    n, m = 30, 16; h = np.random.RandomState(5); V, F, C = [], [], []
    for i in range(n + 1):
        t = i / n; r = .56 - .16 * t + .16 * np.exp(-t * 9); 
        for j in range(m): a = j / m * 2 * pi; q = r * (1 + .10 * sin(3 * a + t * 5) + .07 * sin(8 * a + t * 9) + .05 * h.randn()); V.append([-3.7 + 7.4 * t, .0 + q * sin(a) + .10 * sin(t * 4), q * cos(a) + .12 * sin(t * 3)]); C.append(hx('#5e4631') * (.7 + .5 * h.rand()))
    F = [[i * m + j, i * m + (j + 1) % m, (i + 1) * m + (j + 1) % m, (i + 1) * m + j] for i in range(n) for j in range(m)]; f = Forme(V, F, genre=B, fil=(1, 0, 0)); f.c = np.array(C)
    if np.dot(ct.normales(f.v, f.f)[m * 5], f.v[m * 5] - f.v[m * 5:m * 6].mean(0)) < 0: f.f = [q[::-1] for q in f.f]
    P = [f] + [tour([(0, 0), (.37, 0), (.38, .04), (0, .05)], 16, 'x', couleur='#c49a62', genre=B).va(3.68, .07, .02), tour([(0, 0), (.70, 0), (.66, .10), (0, .12)], 14, 'x', couleur='#6a4a30', genre=B).va(-3.8, .0, .0)]
    for k in range(9): a = h.rand() * 6.28; x = -2.4 + .62 * k; r = .42; b = np.array([x, r * sin(a), r * cos(a)]); d = np.array([.5, sin(a), cos(a)]); l = .5 + .7 * h.rand(); P.append(tube([b * [1, .8, .8], b + d * l * .5, b + d * l + h.randn(3) * .08], [.085, .06, .035], 7, couleur='#5e4631'))
    for k in range(10): a = k * .628; d = np.array([-.8, sin(a), cos(a)]); P.append(tube([[-3.6, .4 * sin(a), .4 * cos(a)], [-3.95, .75 * sin(a), .75 * cos(a)], [-4.15 - .3 * h.rand(), 1.05 * sin(a) + h.randn() * .1, 1.05 * cos(a)]], [.13, .08, .02], 6, couleur='#54402c'))
    return unir(P)
@decor
def barque():
    """Le bac de l'Indus : neuf mètres, plat, l'avant relevé vers +z."""
    n, m = 25, 11; V, F = [], []
    for i in range(n):
        t = i / (n - 1); z = -4.5 + 9 * t; w = 1.35 * (1 - abs(2 * t - 1) ** 3.4) ** .7 + .12; f = .95 * abs(2 * t - 1) ** 2.6 * (1.15 if t > .5 else .75)
        for j in range(m): a = pi * j / (m - 1); s = np.sign(cos(a)) * abs(cos(a)) ** .55; V.append([-s * w, f + .62 * (1 - sin(a) ** .5) - .12, z])
    F = [[i * m + j, i * m + j + 1, (i + 1) * m + j + 1, (i + 1) * m + j] for i in range(n - 1) for j in range(m - 1)]; V = np.array(V); bord = np.gradient(V.reshape(n, m, 3), axis=0).reshape(-1, 3); ext = Forme(V, [q[::-1] for q in F], couleur='#5a4028', fil=bord); inte = Forme(V * [.94, 1, .985] + [0, .06, 0], F, couleur='#7a5a3a', fil=bord)
    if ct.normales(ext.v, ext.f)[12 * m + 5][1] > 0: ext.f, inte.f = [q[::-1] for q in ext.f], [q[::-1] for q in inte.f]
    P = [ext.salit(.4, 6), inte.salit(.35, 7)] + [tube([V[i * m + j] + [0, .03, 0] for i in range(n)], .055, 6, couleur='#4a3320') for j in (0, m - 1)] + [pave(0, .10, z, 2.3 * (1 - abs(z / 4.6) ** 4), .05, .30, '#80603e') for z in np.linspace(-3.2, 3.2, 20)] + [pave(0, .46, z, 2.5, .06, .28, '#6a4a2e') for z in (-2.2, 2.5)]
    P += [tube([(0, 0, .9), (.02, 5.2, .85)], [.085, .05], 8, couleur='#7a5a3a'), tube([(0, .75, -4.3), (.35, 1.5, -5.0), (-.2, .4, -3.3)][::-1], .05, 6, couleur='#6a4a2e'), tube([(0, 1.05, -4.0), (0, -.45, -6.6)], .04, 6, couleur='#6a4a2e'), pave(0, -.42, -6.6, .05, .5, .9, '#6a4a2e', pe=-30)]
    A = [[x * 1.05, 1.55 + .35 * cos(x * 1.5) , z] for z in np.linspace(-2.4, -.4, 6) for x in np.linspace(-1, 1, 9)]; nat = Forme(A, [[i * 9 + j, (i + 1) * 9 + j, (i + 1) * 9 + j + 1, i * 9 + j + 1] for i in range(5) for j in range(8)], couleur='#b09a62', genre=T_); P += [nat, Forme(np.array(A) - [0, .03, 0], [q[::-1] for q in nat.f], couleur='#6a5a3a', genre=T_)] + [tube([(s * 1.02, .4, z), (s * 1.02, 1.58, z)], .03, 6, couleur='#6a4a2e') for s in (1, -1) for z in (-2.35, -.45)]
    return unir(P)
def chenille(x, patins=True):
    """Chenille : galets, barbotin, patins."""
    P = []; C = []
    for a in np.linspace(-pi / 2, pi / 2, 9): C.append((1.62 + .36 * cos(a) * .9, .72 + .34 * sin(a)))
    for z in np.linspace(1.3, -1.3, 14): C.append((z, 1.07 - .03 * sin((z + 1.3) * 2.4)))
    for a in np.linspace(pi / 2, 3 * pi / 2, 9): C.append((-1.60 + .36 * cos(a) * .9, .46 + .44 * sin(a) + .10 * (sin(a) > 0) * 0))
    for z in np.linspace(-1.35, 1.35, 16): C.append((z, .04 if z < 1.0 else .04 + (z - 1.0) * .5))
    C = np.array(C); d = np.roll(C, -1, 0) - C
    for (z, y), (dz, dy) in zip(C, d) if patins else []: l = np.hypot(dz, dy); P.append(pave(x, y + dy / 2, z + dz / 2, .30, .055, l * .90, '#3d3b38', M, pe=-np.degrees(np.arctan2(dy, dz)))); P.append(pave(x, y + dy / 2, z + dz / 2, .31, .085, l * .22, '#565350', M, pe=-np.degrees(np.arctan2(dy, dz))))
    P += [cyl(.27, .20, x, .33, z, c='#544f3e', n=16) for z in (-1.0, -.42, .30, .88)] + [cyl(.30, .20, x, .72, 1.62, c='#544f3e', n=14), cyl(.36, .20, x, .44, -1.60, c='#544f3e', n=16)] + [cyl(.09, .24, x, .33, z, c='#2b2d30', n=8) for z in (-1.0, -.42, .30, .88, )] + [cyl(.09, .22, x, .92, z, c='#2b2d30', n=8) for z in (-.7, .5)] + [pave(x, .62, z, .16, .42, .55, '#4c4839', M) for z in (-.7, .6)]; return P
@decor
def stuart(patins=True):
    """Un char léger Stuart, avant vers +z (sans sa tourelle)."""
    c = '#625d49'; prof = [(-2.05, .55), (-2.10, 1.05), (-1.95, 1.62), (.62, 1.72), (1.30, 1.18), (1.98, 1.02), (2.05, .70), (1.70, .42), (-1.8, .42)]; F = [plaque(prof, 1.46, 'x', rond=.02, couleur=c, genre=M).franc(), plaque([(-1.95, 1.10), (-1.90, 1.60), (.58, 1.68), (1.10, 1.24), (1.10, 1.10)], 2.24, 'x', rond=.02, couleur=c, genre=M).franc()] + chenille(.98, patins) + chenille(-.98, patins)
    F += [pave(s * .98, 1.14, .15, .36, .035, 3.9, c, M) for s in (1, -1)] + [pave(s * .42, 1.52, .92, .40, .05, .42, '#544f3e', M, pe=39) for s in (1, -1)] + [cyl(.075, .08, s * .62, 1.22, 1.72, 'z', '#2b2d30', n=12) for s in (1, -1)] + [cyl(.062, .02, s * .62, 1.22, 1.77, 'z', '#ffd9a0', LUMIERE, n=12) for s in (1, -1)]
    F += [cyl(.035, .5, .45, 1.45, 1.35, 'z', '#2b2d30', n=8), pave(0, 1.72, -1.3, 1.5, .10, 1.0, '#544f3e', M), pave(.75, 1.78, -.9, .5, .28, .8, '#7a6f4e', T_), caillou((.35, .16, .5), n=2, graine=4, force=.2, couleur='#7a6f4e', genre=T_).va(-.7, 1.80, -.9), tube([(-.6, 1.70, -1.7), (-.6, 2.0, -1.72)], .05, 8, couleur='#3a2a22', genre=M), tube([(.6, 1.70, -1.7), (.6, 2.0, -1.72)], .05, 8, couleur='#3a2a22', genre=M)]
    F += [pave(s * 1.0, 1.24, -1.1, .20, .16, .7, '#544f3e', M) for s in (1, -1)] + [tour([(.016, 0), (.03, .01), (.016, .02)], 6, 'z', couleur='#4c4839', genre=M).va(x, y, z) for x in (-.6, -.3, 0, .3, .6) for y, z in ((1.05, 1.99), (.80, 2.06))]; return unir(F).salit(.35, 3)
@decor
def char_caisse():
    """Le même char, chenilles nues : les patins sont posés un à un par `f.char`."""
    return stuart(False)
@decor
def maillon():
    """Un patin de chenille, le long de z."""
    return unir([pave(0, 0, 0, .30, .055, .132, '#3d3b38', M), pave(0, .006, 0, .31, .085, .030, '#565350', M)] + [cyl(.018, .32, 0, 0, s * .066, 'x', '#6d7276', n=8) for s in (1, -1)])
@decor
def stuart_tourelle():
    """Origine : centre du chemin de roulement."""
    c = '#625d49'; prof = [(x * .74, z) for x, z in [(cos(a) * (1.0 if sin(a) > -.2 else .86), sin(a) * .80) for a in np.linspace(0, 2 * pi, 13)[:-1]]]; F = [plaque([(z, x) for x, z in prof], .52, 'y', rond=.04, couleur=c, genre=M).franc().va(0, .27, 0)]
    F += [pave(0, .28, .80, .52, .36, .18, '#544f3e', M), tube([(0, .28, .85), (0, .28, 1.05), (0, .28, 2.25)], [.075, .055, .042], 12, couleur='#3c392d', genre=M), cyl(.03, .3, .16, .30, 1.0, 'z', '#2b2d30', n=8), cyl(.27, .08, .22, .58, -.20, 'y', '#544f3e', n=16), cyl(.24, .05, -.26, .56, -.16, 'y', '#544f3e', n=16), pave(-.5, .50, -.62, .5, .3, .24, '#544f3e', M), tube([(-.55, .5, -.6), (-.58, 1.9, -.75)], .008, 4, couleur='#2b2d30', genre=M)]; return unir(F).salit(.3, 3)
def roue_bois(r, x, y, z, c='#4b5136', n=12, ep=.07): return [cyl(r, ep, x, y, z, c='#4a4642', n=24, creux=r * .93), cyl(r * .93, ep * .9, x, y, z, c=c, g=B, n=24, creux=r * .82), cyl(r * .16, ep * 2.4, x, y, z, c='#4a4642', n=12)] + [tube([(x, y, z), (x, y + r * .86 * cos(a), z + r * .86 * sin(a))], .021, 5, couleur=c) for a in np.arange(n) / n * 2 * pi]
@decor
def canon():
    """L'obusier de montagne, bouche vers +z."""
    c = '#59603e'; F = roue_bois(.48, .62, .48, 0) + roue_bois(.48, -.62, .48, 0) + [cyl(.045, 1.3, 0, .48, 0, c='#3a3f2c', n=10), pave(0, .60, -.12, .34, .18, .95, c, M), tube([(0, .72, -.75), (0, .74, .95)], .06, 10, couleur='#3a3f2c', genre=M)]
    F += [pave(s * .36, .86, .22, .56, .78, .02, c, M, a=s * 12) for s in (1, -1)] + [tube([(s * .10, .50, -.1), (s * .16, .30, -1.2), (s * .20, .08, -2.1)], [.06, .055, .05], 7, couleur=c, genre=M) for s in (1, -1)] + [pave(0, .10, -2.12, .56, .22, .06, '#3a3f2c', M, pe=-20), cyl(.10, .03, -.30, .82, -.25, 'x', '#2b2d30', n=14), tube([(-.32, .82, -.25), (-.38, .86, -.25)], .012, 5, couleur=LAITON, genre=M)]; return unir(F + [canon_tube().va(0, .88, -.55)]).salit(.25, 5)
@decor
def canon_tube(): return unir(tour([(0, 0), (.10, 0), (.115, .02), (.115, .30), (.095, .34), (.088, .80), (.075, 1.5), (.080, 1.53), (.080, 1.60), (.058, 1.61), (.050, 1.58), (.050, 1.0), (0, .98)], 20, 'z', couleur='#4f5557', genre=M), pave(0, .02, .12, .30, .16, .22, '#3f4446', M))
@decor
def jeep():
    c = '#5f6340'; W = '#2a2927'; F = [plaque([(-1.55, .55), (-1.55, .98), (-.30, .98), (-.22, .72), (.30, .72), (.42, 1.02), (1.42, .96), (1.48, .60), (1.3, .52), (-1.4, .50)], 1.38, 'x', rond=.02, couleur=c, genre=M).franc(), pave(0, 1.32, .40, 1.34, .58, .04, '#4b5136', M, pe=8), pave(0, 1.34, .43, 1.22, .46, .03, '#26333a', VERRE_ := 5, pe=8)]
    F += [q for x in (-.68, .68) for z in (-1.02, 1.02) for q in [cyl(.36, .17, x, .36, z, c=W, g=C_, n=20), cyl(.20, .18, x, .36, z, c=c, n=14)]] + [pave(s * .70, .78, 1.0, .30, .04, 1.0, c, M) for s in (1, -1)] + [pave(0, .78, 1.47, .80, .40, .03, '#4b5136', M)] + [pave((k - 3) * .10, .78, 1.49, .03, .36, .02, '#23261a', M) for k in range(7)] + [cyl(.09, .03, s * .50, .84, 1.49, 'z', '#ffe2b0', LUMIERE, n=12) for s in (1, -1)]
    F += [pave(s * .33, .86, -.42, .50, .14, .46, '#6d6746', T_) for s in (1, -1)] + [pave(s * .33, 1.12, -.66, .50, .48, .10, '#6d6746', T_, pe=-8) for s in (1, -1)] + [pave(0, .94, -1.15, 1.1, .14, .42, '#6d6746', T_), tour([(.17, -.012), (.185, 0), (.17, .012), (.155, 0), (.17, -.012)], 18, 'z', couleur='#23261a', genre=M).tourne('x', -35).va(-.33, 1.06, .02), pave(0, .55, 1.58, 1.5, .14, .10, '#4b5136', M), cyl(.36, .16, 0, .95, -1.66, 'z', W, C_, n=20)]; return unir(F).salit(.3, 4)
@decor
def camion():
    c = '#6a6d4a'; W = '#2a2927'; F = [pave(0, .78, -.4, .9, .18, 5.6, '#2b2d30', M), pave(0, 1.55, 1.35, 1.9, 1.25, 1.2, c, M), pave(0, 2.35, 1.3, 1.85, .40, 1.15, c, M), pave(0, 2.12, 1.965, 1.6, .50, .03, '#26333a', 5), pave(0, 1.30, 2.45, 1.35, .75, 1.1, c, M), pave(0, 1.28, 3.02, 1.0, .62, .05, '#3a3f2c', M)] + [cyl(.13, .05, s * .72, 1.25, 3.0, 'z', '#ffe2b0', LUMIERE, n=12) for s in (1, -1)] + [pave(s * .82, 1.12, 2.45, .42, .05, 1.2, c, M) for s in (1, -1)] + [q for x in (-.88, .88) for z in (-2.0, 2.4) for q in [cyl(.50, .28, x, .50, z, c=W, g=C_, n=20), cyl(.26, .30, x, .50, z, c=c, n=12)]]
    F += [pave(0, 1.05, -1.45, 2.2, .10, 3.7, '#5a4a34'), *[pave(s * 1.08, 1.45, -1.45, .06, .7, 3.7, '#5a5a3c', B) for s in (1, -1)], pave(0, 1.45, .38, 2.2, .7, .06, '#5a5a3c', B)]; m = 11; V = [[cos(pi * k / (m - 1)) * 1.12, 1.8 + 1.15 * sin(pi * k / (m - 1)) ** .6, z] for z in (.42, -3.3) for k in range(m)]; Q = [[k, m + k, m + k + 1, k + 1] for k in range(m - 1)]; F += [Forme(V, Q, couleur='#8d835c', genre=T_), Forme(np.array(V) * [.985, .992, 1], [q[::-1] for q in Q], couleur='#5d5638', genre=T_), Forme(V[:m], [list(range(m))], couleur='#8d835c', genre=T_)]; return unir(F).salit(.3, 4)
@decor
def porte_wagah():
    """La porte de la frontière : deux piliers de brique, un fronton blanc, le croissant."""
    BL = '#e9e4d4'; F = []
    for s in (1, -1): F += [pave(s * 5.2, 5.0, 0, 2.5, 10, 2.4, '#a8543c', BRIQUE), pave(s * 5.2, 10.2, 0, 2.9, .5, 2.8, BL, P_), pave(s * 5.2, .35, 0, 2.8, .7, 2.7, BL, P_)] + [plaque(ogive(1.3, h, b), .14, 'z', couleur=BL, genre=P_).va(s * 5.2, y, 1.22) for y, h, b in ((1.4, 3.2, 1.9), (5.4, 3.4, 2.1))] + [plaque(ogive(1.0, h - .25, b), .16, 'z', couleur='#1f6b45', genre=P_).va(s * 5.2, y + .1, 1.24) for y, h, b in ((1.4, 3.2, 1.9), (5.4, 3.4, 2.1))]
    F += [pave(0, 9.2, 0, 8.2, 1.7, 1.5, BL, P_), pave(0, 10.2, 0, 8.6, .35, 1.9, '#a8543c', BRIQUE), pave(0, 9.2, .77, 7.4, 1.15, .05, '#1f6b45', P_)]; a = np.linspace(.55, 2 * pi - .55, 26); cr = [(1.05 * cos(t), 1.05 * sin(t)) for t in a] + [(.32 + .86 * cos(t), .86 * sin(t)) for t in np.linspace(2 * pi - .72, .72, 24)]; F += [plaque(cr, .12, 'z', couleur=OR, genre=M).tourne('z', 40).va(0, 11.7, 0), plaque([(.42 * (1 if k % 2 else .40) * sin(k * pi / 5), .42 * (1 if k % 2 else .40) * cos(k * pi / 5)) for k in range(10)], .12, 'z', couleur=OR, genre=M).tourne('z', 20).va(.38, 12.05, 0)]
    return unir(F)
@decor
def grille():
    """Un battant de fer, 3,8 m, gonds à x = 0."""
    F = [pave(1.9, y, 0, 3.8, .10, .06, '#1f6b45', M) for y in (.18, 1.3, 2.6)] + [pave(x, 1.45, 0, .10, 2.7, .08, '#1f6b45', M) for x in (.05, 3.75)] + [tube([(x, .15, 0), (x, 2.75, 0), (x, 2.95, 0)], [.018, .018, .002], 6, couleur='#1a5a3a', genre=M) for x in np.linspace(.3, 3.5, 17)]; return unir(F + [cyl(.42, .05, 1.9, 1.95, 0, 'z', OR, n=22, creux=.36)])
@decor
def navire():
    """L'aviso gris du port, 70 m : tôles, hublots, passerelle, canots sous leurs bossoirs, tourelles jumelées."""
    G, G2, GS, NO, LA, VI = '#93a0a6', '#a7b1b4', '#5f6b72', '#1f2327', '#a07c3e', '#14222b'
    def bau(z, y):
        k = min(1, max(0, (y + 1.5) / 5.9)); t = min(1, max(0, (z + 34) / (66.5 + 3.5 * k))); return max(.04, (4.6 * (1 - max(0, (t - .55) / .45) ** 2.1) * (1 - .34 * max(0, (.15 - t) / .15) ** 2)) * (.82 + .18 * k ** .8))
    def pont(z): return 4.4 + 5.2 * max(0, (z + 34) / 70 - .5) ** 1.6
    Z = np.concatenate([np.linspace(-34, 14, 19), np.linspace(16, 35.6, 16)]); K = [-1.5, -.6, .28, .52, 1.98, 3.32, None]; S = []
    for s in (1, -1):
        V, C = [], []
        for z in Z:
            for y in K: y = pont(z) + .16 if y is None else y; k = min(1, max(0, (y + 1.5) / 5.9)); zz = z - (1 - k) * 3.4 * max(0, (z - 14) / 21.6) ** 2; V.append([s * bau(z, y), y, zz])
        F = []; m = len(K)
        for i in range(len(Z) - 1):
            for j in range(m - 1): F.append([i * m + j, (i + 1) * m + j, (i + 1) * m + j + 1, i * m + j + 1]); C.append('#5e2a22' if j < 2 else NO if j == 2 else G)
        for c in (G, NO, '#5e2a22'): S.append(Forme(V, [q for q, d in zip(F, C) if d == c], couleur=c, genre=PEINT))
        for y in (1.55, 2.45, 3.55): S.append(tube([(s * (bau(z, y) + .004), y, z - (1 - min(1, (y + 1.5) / 5.9)) * 3.4 * max(0, (z - 14) / 21.6) ** 2) for z in Z[:-2]], .011, 4, couleur=GS, genre=PEINT))
        for z in (Z[:-6:2] + Z[1:-5:2]) / 2: S.append(tube([(s * (bau(z, y) + .004), y, z - (1 - min(1, (y + 1.5) / 5.9)) * 3.4 * max(0, (z - 14) / 21.6) ** 2) for y in np.linspace(.6, pont(z), 5)], .010, 4, couleur=GS, genre=PEINT))
        S.append(tube([(s * (bau(z, pont(z)) + .02), pont(z) + .10, z) for z in Z], .055, 5, couleur=GS, genre=PEINT))
        for i, z in enumerate(np.arange(-28.5, 24, 2.35)): x = s * bau(z, 2.95); zz = z - .25 * max(0, (z - 14) / 21.6) ** 2 * 3.4; S += [cyl(.215, .07, x, 2.95, zz, 'x', GS, PEINT, n=16, creux=.15), cyl(.155, .05, x, 2.95, zz, 'x', '#ffc070' if i % 5 == 2 else VI, LUMIERE if i % 5 == 2 else 5, n=16)]
        R_ = [z for z in np.linspace(-32.5, 33, 42)]; P = lambda z, h_: (s * (bau(z, pont(z)) - .13), pont(z) + h_, z)
        S += [tube([P(z, 0), P(z, 1.06)], .022, 5, couleur=G2, genre=M) for z in R_] + [tube([P(z, h_) for z in R_], .016 if h_ < 1 else .026, 5, couleur=G2, genre=M) for h_ in (.38, .72, 1.05)]
        # roufs : portes, hublots, bouées, descentes d'eau
        for z in (-14.2, -6.8, 1.6, 8.4): S += [pave(s * 3.12, 5.42, z, .07, 1.90, .80, GS, PEINT), pave(s * 3.15, 5.42, z, .05, 1.74, .66, G, PEINT), cyl(.10, .06, s * 3.18, 5.95, z, 'x', VI, 5, n=12), cyl(.05, .05, s * 3.20, 5.35, z + .24, 'x', LA, M, n=10)]
        for i, z in enumerate((-12.2, -10.2, -4.6, -2.6, -.6, 3.8, 5.8)): S += [cyl(.20, .06, s * 3.11, 5.95, z, 'x', GS, PEINT, n=16, creux=.145), cyl(.15, .05, s * 3.11, 5.95, z, 'x', '#ffc070' if i in (1, 4) else VI, LUMIERE if i in (1, 4) else 5, n=16)]
        for z in (-8.5, 7.1): S += [tube([(s * 3.17, 5.62 + .33 * cos(a), z + .33 * sin(a)) for a in np.linspace(q, q + pi / 2, 6)], .065, 7, couleur='#c8532c' if j % 2 else '#eae6da', genre=PEINT) for j, q in enumerate(np.arange(4) * pi / 2)]
        for z in (-15.6, -3.6, 9.8): S.append(tube([(s * 3.16, 4.4, z), (s * 3.16, 6.9, z)], .035, 6, couleur=GS, genre=PEINT))
        S += [pave(s * 2.62, 8.75, z, .05, .42, .62, '#ffc070' if z == 4.4 else VI, LUMIERE if z == 4.4 else 5) for z in (1.6, 3.0, 4.4, 5.8, 7.2)]
        # canots et bossoirs
        for z0 in (-9.6, -1.6):
            c = [];
            for t in np.linspace(-1, 1, 13): b = .92 * (1 - abs(t) ** 2.6) + .02; c += [[b * sin(a), -.72 * (1 - .35 * t * t) * cos(a) ** .8 + .25 * t * t, t * 2.75] for a in np.linspace(-pi / 2, pi / 2, 9)]
            S += [Forme(c, [[i * 9 + j, i * 9 + j + 1, (i + 1) * 9 + j + 1, (i + 1) * 9 + j] for i in range(12) for j in range(8)], couleur='#d6d8d2', genre=PEINT).va(s * 3.35, 7.95, z0), Forme(np.array(c) * [1.03, 0, 1.01] + [[0, .24 * (1 - abs(np.arcsin(np.clip(q[0] / .95, -1, 1))) / 1.6) + .22 * (q[2] / 2.75) ** 2, 0] for q in c], [[i * 9 + j, i * 9 + j + 1, (i + 1) * 9 + j + 1, (i + 1) * 9 + j] for i in range(12) for j in range(8)], couleur='#8d9284', genre=PEINT).va(s * 3.35, 7.98, z0)]
            S += [tube([(s * 2.6, 6.95, z0 + q), (s * 2.55, 8.6, z0 + q), (s * 2.9, 9.35, z0 + q), (s * 3.4, 9.45, z0 + q)], [.075, .07, .06, .05], 7, couleur=G2, genre=PEINT) for q in (-2.0, 2.0)] + [tube([(s * 3.38, 9.42, z0 + q), (s * 3.36, 8.1, z0 + q)], .018, 5, couleur='#7a6a4a', genre=PEINT) for q in (-2.0, 2.0)] + [pave(s * 3.3, 7.12, z0 + q, .9, .35, .12, GS, PEINT) for q in (-1.3, 1.3)]
        S += [pave(s * 3.55, 9.30, 7.6, 1.8, .10, 2.4, GS, PEINT), pave(s * 4.42, 9.85, 7.6, .06, 1.05, 2.4, G2, PEINT), pave(s * 3.6, 9.85, 8.78, 1.7, 1.05, .06, G2, PEINT), pave(s * 2.82, 10.62, 6.6, .05, .62, 4.2, VI, 5)] + [pave(s * 2.84, 10.62, z, .06, .64, .07, G2, PEINT) for z in (4.6, 5.6, 6.6, 7.6, 8.6)]
        S += [tube([(s * 3.35, 7.0, z), (s * 3.35, 7.95, z)], .02, 5, couleur=G2, genre=M) for z in np.arange(-16, 11, 2.1)] + [tube([(s * 3.35, h_, -16.2), (s * 3.35, h_, 10.6)], .018, 5, couleur=G2, genre=M) for h_ in (7.5, 7.95)]
        S += [tour([(.24, 0), (.24, 1.5), (.26, 1.7), (.36, 1.95)], 12, couleur=G2, genre=PEINT).va(s * 1.9, 6.95, z) for z in (-13.5, -6.2)] + [cyl(.17, .45, s * 1.6, pont(z) + .24, z, 'y', NO, PEINT, n=12) for z in (27.5, 28.4, -30, -29.1)]
        S += [cyl(.30, .10, s * (bau(27.4, 4.2) - .02), 4.3, 26.6, 'x', NO, PEINT, n=14), pave(s * (bau(27.4, 3.6) + .10), 3.5, 26.5, .16, 1.5, .20, NO, PEINT), pave(s * (bau(27.4, 2.9) + .10), 2.78, 26.5, .18, .22, 1.15, NO, PEINT)]
        S += [tube([(s * 2.6, 20.2, 1.95), (s * 3.0, 7.0, .6)], .012, 4, couleur=NO, genre=PEINT), tube([(s * .1, 21.5, 1.9), (s * 3.2, 7.0, -3.5)], .013, 4, couleur=NO, genre=PEINT)]
    d = [(s * (bau(z, pont(z)) - .02), pont(z), z) for z in Z for s in (1, -1)]; S.append(Forme(d, [[i * 2, i * 2 + 1, i * 2 + 3, i * 2 + 2] for i in range(len(Z) - 1)], couleur='#7d7565', genre=B)); S.append(Forme([[s * bau(-34, y if y is not None else 4.56), y if y is not None else 4.56, -34] for s in (1, -1) for y in K], [[j, j + 1, j + 1 + len(K), j + len(K)] for j in range(len(K) - 1)], couleur=G, genre=PEINT))
    S += [pave(0, 5.65, -3, 6.2, 2.5, 27, G2, PEINT), pave(0, 6.94, -3, 7.0, .10, 27.6, GS, PEINT), pave(0, 8.1, 5, 5.2, 2.3, 10, G2, PEINT), pave(0, 9.27, 5, 5.8, .10, 10.6, GS, PEINT), pave(0, 10.25, 6.6, 5.6, 1.9, 4.8, G2, PEINT), pave(0, 10.62, 9.02, 5.3, .62, .05, VI, 5), pave(0, 11.24, 6.6, 6.1, .12, 5.4, GS, PEINT), pave(0, 9.75, 1.6, 3.4, .9, 2.6, G2, PEINT)] + [pave(x, 10.62, 9.04, .07, .64, .06, G2, PEINT) for x in (-2.0, -1.0, 0, 1.0, 2.0)]
    S += [tour([(1.28, 0), (1.22, 6.1)], 22, couleur=G2, genre=PEINT).mesure(1, 1, 1.45).tourne('x', -7).va(0, 6.9, -5.2), tour([(1.235, 4.7), (1.225, 6.1), (1.33, 6.15), (1.33, 6.42), (1.12, 6.42), (1.05, 5.4), (0, 5.4)], 22, couleur=NO, genre=PEINT).mesure(1, 1, 1.45).tourne('x', -7).va(0, 6.9, -5.2), tube([(0, 7, -2.9), (0, 12.6, -3.7)], .11, 8, couleur=GS, genre=PEINT)]
    S += [tube([(0, 9.2, 2.2), (0, 16, 2.0), (0, 26.5, 1.7)], [.26, .20, .07], 10, couleur=G2, genre=PEINT), tube([(-3.1, 20.3, 1.9), (3.1, 20.3, 1.9)], [.05, .05], 7, couleur=G2, genre=PEINT), tube([(-1.5, 23.4, 1.8), (1.5, 23.4, 1.8)], .04, 6, couleur=G2, genre=PEINT), tour([(.0, 0), (.62, 0), (.70, .95), (.64, .95), (.56, .08)], 16, couleur=G2, genre=PEINT).va(0, 15, 2.0), tube([(0, 25.8, 1.75), (0, 7.2, 34)], .014, 4, couleur=NO, genre=PEINT), tube([(0, 25.8, 1.75), (0, 12.6, -8), (0, 7.0, -31)], .014, 4, couleur=NO, genre=PEINT), cyl(.42, .5, 0, 11.7, 5.6, 'y', G2, PEINT, n=16), tube([(-1.1, 12.2, 5.6), (1.1, 12.2, 5.6)], .13, 10, couleur=GS, genre=PEINT)]
    for z, y, s in ((18.2, pont(18.2), 1), (-23, 4.4, -1)): S += [cyl(1.65, .5, 0, y + .25, z, 'y', GS, PEINT, n=22), bloc(2.7, 1.75, 2.7, biseau=.32, couleur=G2, genre=PEINT).va(0, y + 1.35, z), pave(0, y + 1.75, z + s * 1.36, 1.5, .5, .06, NO, PEINT)] + [tube([(x, y + 1.75, z + s * 1.2), (x, y + 2.15, z + s * 4.7)], [.10, .075], 10, couleur=GS, genre=PEINT) for x in (-.36, .36)]
    S += [tube([(0, 4.4, -32.6), (0, 8.2, -34.2)], .035, 6, couleur='#c8b48a'), pave(0, pont(23.5) + .35, 23.5, 1.7, .7, 1.0, GS, PEINT), cyl(.45, 1.9, 0, pont(23.5) + .6, 23.5, 'x', NO, PEINT, n=14)]
    return unir(*S)
@decor
def grue():
    F = [tube([(s * 2, 0, t * 2), (s * .9, 14, t * .9)], .16, 5, couleur='#5a4a3a', genre=M) for s in (1, -1) for t in (1, -1)] + [tube([(0, 14, 0), (0, 24, 13)], .22, 5, couleur='#5a4a3a', genre=M), tube([(0, 19, -1), (0, 24, 13)], .06, 4, couleur='#3a3634', genre=M), pave(0, 15, -1, 3, 2.6, 3.4, '#6a5a44', M), tube([(0, 24, 13), (0, 9, 13)], .05, 4, couleur='#3a3634', genre=M)] + [tube([(2 - 1.1 * k / 6, 14 * k / 6, 2 - 1.1 * k / 6), (-2 + 1.1 * (k + 1) / 6, 14 * (k + 1) / 6, 2 - 1.1 * (k + 1) / 6)], .07, 4, couleur='#5a4a3a', genre=M) for k in range(6)]; return unir(F)
@decor
def brancard():
    """La civière : deux perches, une toile clouée, des pieds de fer."""
    X, Z = np.linspace(-1, 1, 11), np.linspace(-.92, .92, 15); y = lambda x, z: -.016 - .052 * (1 - x * x) + .004 * sin(z * 9 + x * 4); P = lambda e: [[[x * .283, y(x, z) + e, z] for x in X] for z in Z]; n = 11; g = [[i * n + j, (i + 1) * n + j, (i + 1) * n + j + 1, i * n + j + 1] for i in range(14) for j in range(10)]
    return unir([tige([(x, 0, -1.15), (x, .003, -.40), (x, -.002, .45), (x, 0, 1.15)], [.0215, .0245, .0245, .0215], 14, couleur='#7a5a3a') for x in (-.28, .28)], Forme(P(0), g, couleur='#8d835c', genre=T_), Forme(P(-.008), [q[::-1] for q in g], couleur='#6d6544', genre=T_), [nappe([[[s * .28 + (.0275 * sin(b)), .0275 * cos(b), z] for b in (np.arange(14) / 14 * 2 * pi if True else 0)] for z in (-.92, .92)][::-1], couleur='#8d835c', genre=T_) for s in (1, -1)], [tige([(s * .28, -.020, z), (s * .282, -.075, z), (s * .285, -.105, z + .012), (s * .280, -.112, z + .040)], .0085, 9, couleur='#3a3f44', genre=M) for s in (1, -1) for z in (-.70, .70)], [tige([(-.28, -.022, z), (0, -.080, z), (.28, -.022, z)], .0080, 8, couleur='#3a3f44', genre=M) for z in (-.88, .88)])
@decor
def torche(): return unir(tube([(0, -.42, 0), (.01, .30, 0)], [.019, .024], 7, couleur='#5a4028'), caillou((.052, .085, .052), n=2, graine=2, force=.2, couleur='#241a14', genre=T_).va(0, .33, 0))
@decor
def barre(): return tube([(0, 0, z) for z in (-1.0, -.994, -.6, -.2, .2, .6, .994, 1.0)], [.0165, .021, .021, .021, .021, .021, .021, .0165], 22, couleur='#6d6a66', genre=M).salit(.4, 9)
@decor
def masse():
    """La masse du forgeron : tête d'acier aux faces matées, manche de frêne."""
    t = nappe([np.insert(rectangle(c, c, r, 3), 1, y, 1) for y, c, r in ((-.076, .034, .014), (-.0735, .043, .015), (-.067, .050, .013), (-.056, .053, .010), (-.030, .049, .007), (0, .050, .006), (.030, .049, .007), (.056, .053, .010), (.067, .050, .013), (.0735, .043, .015), (.076, .034, .014))], bas=True, haut=True, couleur='#4c5156', genre=M); t.c *= (1 + .75 * lisse(.058, .072, np.abs(t.v[:, 1])))[:, None]
    return unir(tige([(0, 0, -.122), (0, 0, -.112), (0, .001, -.04), (0, 0, .10), (0, 0, .24), (0, 0, .34), (0, 0, .376)], [.0125, .0172, .0168, .0148, .0136, .0140, .0125], 16, couleur='#8a5f38').mesure(.88, 1.12, 1), t.va(0, 0, .34).salit(.3, 30))
@decor
def pince():
    """La pince de forge : deux branches croisées sur leur rivet."""
    return unir([tige([(s * .014, 0, -.300), (s * .021, 0, -.200), (s * .019, 0, -.080), (s * .006, s * .003, -.018), (-s * .010, s * .003, .018), (-s * .021, 0, .055), (-s * .019, 0, .095), (-s * .0065, 0, .125), (-s * .0060, 0, .145)], [.0062, .0068, .0076, .0098, .0100, .0084, .0074, .0076, .0064], 14, couleur='#3a3f44', genre=M) for s in (1, -1)], tour([(0, -.0150), (.0066, -.0146), (.0082, -.0115), (.0082, .0115), (.0066, .0146), (0, .0150)], 16, couleur='#7b8085', genre=M))
@decor
def dhol():
    """Le dhol : un fût de bois galbé, deux peaux, un laçage serré, des anneaux."""
    G = galbe([(.180, -.300), (.187, -.262), (.214, -.180), (.236, -.090), (.244, 0), (.236, .090), (.214, .180), (.187, .262), (.180, .300)], 3); r = lambda x: np.interp(x, G[:, 1], G[:, 0]); F = [tour(np.vstack([[0, -.300], G, [0, .300]]), 42, 'x', couleur='#8a4a28', genre=B)]
    F += [tour(galbe([(.172, s * .3035), (.190, s * .3030), (.199, s * .296), (.2005, s * .276), (.198, s * .2620), (.186, s * .2600)][::s], 2), 42, 'x', couleur='#d2bd96', genre=C_) for s in (1, -1)] + [tour([(0, s * .3015), (.080, s * .3015), (.168, s * .3010), (0, s * .3030)][::s], 40, 'x', couleur='#e2d6ba', genre=C_) for s in (1, -1)]
    N = 16; xs = np.linspace(-.270, .270, 11)
    for k in range(N):
        for s in (1, -1): a = lambda x: 2 * pi * (k + .5 * s * (x / .270) * .5 + .25) / N; F.append(tube([(x, (r(x) + .0052) * cos(a(x)), (r(x) + .0052) * sin(a(x))) for x in xs], .0040, 6, couleur='#e2d2ab', genre=T_, bouts=False))
        b = 2 * pi * (k + .25) / N; F.append(tour([(.0072, -.011), (.0088, -.009), (.0088, .009), (.0072, .011)], 9, 'x', couleur='#b08a3c', genre=M).va(-.02, (r(-.02) + .0052) * cos(b), (r(-.02) + .0052) * sin(b)))
    return unir(F)
@decor
def cerf_volant(): 
    f = [[0, .42, 0], [.36, .06, .0], [0, -.38, 0], [-.36, .06, .0], [0, .05, .05]]; P = [Forme([f[4], f[3], f[0]], [[0, 2, 1]], couleur='#e9e4d4', genre=T_), Forme([f[4], f[2], f[3]], [[0, 2, 1]], couleur='#e9e4d4', genre=T_), Forme([f[4], f[0], f[1]], [[0, 2, 1]], couleur='#128a4a', genre=T_), Forme([f[4], f[1], f[2]], [[0, 2, 1]], couleur='#128a4a', genre=T_)]; P += [Forme(q.v - [0, 0, .004], [r[::-1] for r in q.f], couleur=c, genre=T_) for q, c in zip(P, ['#e9e4d4', '#e9e4d4', '#128a4a', '#128a4a'])]
    return unir(P + [tube([f[0], f[4], f[2]], .004, 4, couleur='#8a6a3c'), tube([f[1], f[4], f[3]], .004, 4, couleur='#8a6a3c')] + [pave(.05 * sin(k * 1.3), -.44 - .11 * k, 0, .05, .06, .004, ('#128a4a', '#e9e4d4')[k % 2], T_, ro=35 * sin(k * 2.)) for k in range(8)] + [tube([(0, -.38, 0), (.04, -.8, 0), (-.03, -1.25, 0)], .002, 3, couleur='#e9e4d4', genre=T_)])
def _boitier():
    """Le boîtier d'une montre d'homme de 1940 : fond, carrure, lunette, quatre cornes cambrées, barrettes, couronne cannelée à trois heures. Le cadran se dessine à l'écran."""
    A = dict(couleur='#c4c8cc', genre=M)
    corps = tour(galbe([(0, -.0072), (.0128, -.0072), (.0146, -.0070), (.0158, -.0060), (.0166, -.0044), (.0168, -.0026), (.0167, -.0006), (.0163, .0004), (.0166, .0006), (.0167, .0012), (.0163, .0022), (.0156, .0029), (.0150, .0031), (.0145, .0028), (.0143, .0018)], 3, vifs=(1, 7, 14)), 72, 'z', **A)
    P = []
    for s_ in (1, -1):
        for c_ in (1, -1):
            g = tige([(.0084 * c_, .0128 * s_, -.0030), (.0088 * c_, .0158 * s_, -.0029), (.0091 * c_, .0190 * s_, -.0038), (.0092 * c_, .0216 * s_, -.0060), (.0092 * c_, .0226 * s_, -.0078), (.0092 * c_, .0228 * s_, -.0086)], [.0024, .0024, .0021, .0017, .0012, .0002], 14, 4, **A); x0 = .0090 * c_; g.v[:, 0] = x0 + (g.v[:, 0] - x0) * .72; P.append(g)
        P.append(tige([(x, .0213 * s_, -.0066) for x in (-.0086, 0, .0086)], .00055, 8, **A))
    k = tour(galbe([(0, -.0008), (.0017, -.0008), (.0021, -.0003), (.0021, .0016), (.0018, .0022), (0, .0025)], 3, vifs=(1,)), 72, 'x', **A); r = np.hypot(k.v[:, 1], k.v[:, 2]); q = 1 - .055 * (cos(np.arctan2(k.v[:, 2], k.v[:, 1]) * 18) < 0) * (r > .0019); k.v[:, 1:] *= q[:, None]
    return unir(corps, P, k.va(.0172, 0, -.0016))
def _cuir(rangs, larg, ep, **o):
    """Une bande de cuir le long de `rangs` [(centre, normale)] : tranche arrondie, bord teint, deux coutures claires."""
    n = len(rangs); prof = [(-.97, .10), (-1, .45), (-.955, .86), (-.86, 1.0), (-.80, .90), (-.74, 1.04), (-.35, 1.16), (0, 1.20), (.35, 1.16), (.74, 1.04), (.80, .90), (.86, 1.0), (.955, .86), (1, .45), (.97, .10), (.60, 0), (0, 0), (-.60, 0)]
    g = nappe([[[x * larg[i], *(np.asarray(c) + np.asarray(nn) * z * ep[i])] for x, z in prof] for i, (c, nn) in enumerate(rangs)], couleur='#4a2c1a', genre=2, **o); m = len(prof); J = np.arange(n * m) % m; I = np.arange(n * m) // m; g.c[:n * m][(J == 4) | (J == 10)] = hx('#23130b'); g.c[:n * m][((J == 4) | (J == 10)) & (I % 4 < 2)] = hx('#c9a878'); g.c[:n * m][(J <= 2) | ((J >= 12) & (J <= 14))] = hx('#2c1810'); return g
def _boucle(y, z, a):
    """La boucle d'acier et son ardillon, à plat dans le repère (x, y), puis posée."""
    A = dict(couleur='#b9bdc2', genre=M); w, h = .0108, .0062; Q = [(w * np.sign(cos(t)) * abs(cos(t)) ** .45, h * np.sign(sin(t)) * abs(sin(t)) ** .45, 0) for t in np.linspace(0, 2 * pi, 41)[:-1]]
    return unir(tube(Q, .00095, 9, ferme=True, **A), tige([(0, -h, .0002), (0, -.001, .0016), (0, h + .0006, .0012)], [.0008, .0007, .0005], 8, **A)).tourne('x', a).va(0, y, z)
@decor
def montre():
    """La montre au poignet : boîtier, bracelet de cuir cousu fermé en anneau (son centre est à z = -.0277), boucle et passants dessous."""
    n = 132; ry, rz = .0272, .0205; E = [(sin(t) * ry, -.0277 + cos(t) * rz) for t in np.linspace(1.30, 2 * pi - 1.30, 15)]; Q = galbe([(.0204, -.0061), (.0222, -.0072), (.0252, -.0126), *E, (-.0252, -.0126), (-.0222, -.0072), (-.0204, -.0061)], 12); c = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(Q, axis=0).T))]); u = np.linspace(0, 1, n); Q = np.stack([np.interp(u * c[-1], c, Q[:, k]) for k in (0, 1)], 1); d = np.gradient(Q, axis=0); d /= np.hypot(d[:, 0], d[:, 1])[:, None]; r = [(q, np.array([-t[1], t[0]])) for q, t in zip(Q, d)]
    B = _cuir(r, .0086 - .0012 * lisse(.05, .42, np.minimum(u, 1 - u)), [.0021] * n, bas=True, haut=True); i = [int(np.argmin(abs(Q[:, 0] - y) + 9 * (Q[:, 1] > -.03))) for y in (-.0130, -.0190)]
    passant = [_cuir([r[k + d] for d in (-2, -1, 0, 1, 2)], [.0086] * 5, [.0036, .0040, .0041, .0040, .0036], bas=True, haut=True) for k in i]
    return unir(B, _boitier(), _boucle(-.0030, -.0277 - rz - .0026, 180), passant)
@decor
def montre_posee():
    """La même, défaite et posée à plat sur une table (z = -.0086) : les deux brins gardent un peu la courbe du poignet."""
    def brin(s_, L, pointe):
        n = 90; u = np.linspace(0, 1, n); y = .0212 + L * u; z = np.maximum(-.0086, -.0066 - .0020 * lisse(0, .10, u)) + .0105 * u ** 2.4 * (L / .10); dy, dz = np.gradient(y), np.gradient(z); nn = np.stack([-dz, dy], 1) / np.hypot(dy, dz)[:, None]; w = .0087 - .0012 * lisse(.05, .7, u)
        if pointe: w = w * np.sqrt(np.clip(1 - np.clip((u - .93) / .072, 0, 1) ** 2, .003, 1))
        g = _cuir([((y[i], z[i]), nn[i]) for i in range(n)], w, [.0021] * n, bas=True, haut=True)
        if s_ < 0: g.v[:, 0] *= -1; g.v[:, 1] *= -1
        return g, (y, z, nn)
    a, (ya, za, na) = brin(1, .072, False); b, (yb, zb, nb) = brin(-1, .110, True); trous = [tour([(0, .0002), (.00095, .0002), (.0011, 0), (.0011, -.0006)], 12, 'z', couleur='#120a06', genre=2).va(0, -yb[k], zb[k] + .0027) for k in (46, 52, 58, 64, 70)]
    pa = _cuir([((ya[k], za[k] - .0004), na[k]) for k in range(66, 71)], [.0086] * 5, [.0036, .0040, .0041, .0040, .0036], bas=True, haut=True)
    return unir(a, b, _boitier(), trous, pa, _boucle(ya[-1] + .0038, za[-1] + .0012, np.degrees(np.arctan2(za[-1] - za[-6], ya[-1] - ya[-6]))))
@decor
def aiguille(): return unir(plaque([(-.0006, -.0035), (-.0008, .004), (0, .0150), (.0008, .004), (.0006, -.0035)], .0003, 'z', couleur='#17181c', genre=M), cyl(.0013, .0005, 0, 0, 0, 'z', '#17181c', n=10))
@decor
def piece_percee(): return unir(cyl(.0107, .0016, c='#b06a3c', axe='z', n=32, creux=.0043), tour([(.0098, -.0011), (.0107, -.0011), (.0107, .0011), (.0098, .0011), (.0098, -.0011)], 32, 'z', couleur='#c07a48', genre=M))
@decor
def boussole(): return unir(tour([(0, -.010), (.034, -.010), (.036, -.007), (.036, .004), (.033, .006), (.031, .003), (0, .003)], 32, 'z', couleur='#b08a3c', genre=M), cyl(.0305, .001, 0, 0, .0035, 'z', '#efe9d8', P_, n=32), plaque([(-.003, 0), (0, .024), (.003, 0)], .001, 'z', couleur='#a8352a', genre=M).va(0, 0, .0055), plaque([(-.003, 0), (.003, 0), (0, -.024)], .001, 'z', couleur='#23262a', genre=M).va(0, 0, .0055))
@decor
def crayon(): return unir(tube([(0, 0, 0), (0, 0, .006)], [.0004, .0014], 6, couleur='#23262a', genre=P_), tube([(0, 0, .006), (0, 0, .020)], [.0014, .0040], 6, couleur='#d2a66a'), tube([(0, 0, .020), (0, 0, .165)], .0040, 6, couleur='#a8352a', bouts=False), tube([(0, 0, .165), (0, 0, .172)], .0042, 8, couleur=LAITON, genre=M))
@decor
def cuillere():
    b = tour([(0, -.0062), (.010, -.0052), (.0165, -.0015), (.0180, .0006), (.0165, 0), (.010, -.0038), (0, -.0050)], 18, couleur=ACIER, genre=M).mesure(1, 1, 1.45); return unir(b.va(0, 0, .105), tube([(0, .001, .081), (0, .006, .05), (0, .004, 0), (0, .002, -.055)], [.0034, .0026, .0030, .0052], 7, couleur=ACIER, genre=M).mesure(1, .7, 1))
@decor
def sucrier(): return unir(tour(galbe([(0, .0002), (.0385, .0002), (.0430, .0035), (.0465, .0090), (.0585, .0260), (.0655, .0450), (.0640, .0610), (.0585, .0715), (.0598, .0760), (.0565, .0772), (.0540, .0725), (.0575, .0580), (.0555, .0380), (.0400, .0135), (0, .0100)], 3, [1]), 44, couleur='#e8e2d2', genre=5), *[tige([(s * .0615, .0620, 0), (s * .0740, .0665, 0), (s * .0860, .0610, 0), (s * .0890, .0480, 0), (s * .0800, .0350, 0), (s * .0590, .0290, 0)], [.0052, .0043, .0040, .0040, .0042, .0050], 13, couleur='#e8e2d2', genre=5) for s in (1, -1)])
@decor
def sucre(): return bloc(.016, .012, .016, biseau=.10, couleur='#f2eee4', genre=NEIGE)
@decor
def radio(): return unir(plaque(ogive(.46, .36, .20), .22, 'z', couleur='#6a3f22', rond=.008), plaque(ogive(.34, .29, .19, 7), .01, 'z', couleur='#b89a5c', genre=T_).va(0, .055, .112), *[pave(x, .20, .120, .012, .24 - abs(x) * .7, .008, '#5a341c') for x in (-.09, 0, .09)], pave(0, .045, .114, .22, .036, .006, '#ffb45a', LUMIERE), *[tour([(.016, 0), (.016, .016), (.012, .018), (0, .018)], 12, 'z', couleur='#2a1a10').va(s * .165, .05, .112) for s in (1, -1)])
@decor
def couseuse():
    """La machine à coudre à manivelle : bois verni, fonte noire, filets d'or. Roue et aiguille à part."""
    N, O = '#17181c', '#c9a24a'; k = dict(couleur=N, genre=M)
    bras = tube([(.135, .06, 0), (.135, .19, 0), (.118, .232, 0), (.06, .246, 0), (-.05, .236, 0), (-.118, .222, 0)], [.040, .034, .036, .031, .027, .026], 14, **k); tete_ = plaque(ogive(.066, .150, .10, 7), .058, 'z', couleur=N, genre=M, rond=.006).va(-.130, .118, 0)
    return unir(pave(0, .022, 0, .46, .044, .21, '#6a3a1c', B), pave(0, .046, 0, .475, .008, .222, '#7a4522', B), pave(0, .058, 0, .37, .018, .165, N, M), pave(-.13, .0685, 0, .085, .004, .120, '#a9adb2', M), bras, tete_, tour([(0, 0), (.046, 0), (.050, .006), (.050, .016), (0, .018)], 18, 'x', **k).va(.158, .205, 0),
        *[pave(x, .0676, z, l_, .0012, p_, O, M) for x, z, l_, p_ in ((.02, .076, .32, .003), (.02, -.076, .32, .003), (.178, 0, .003, .150))], tube([(.10, .262, .036), (.02, .264, .033), (-.06, .250, .029)], .0022, 5, couleur=O, genre=M), tube([(.10, .226, .040), (.02, .230, .036), (-.06, .220, .031)], .0016, 5, couleur=O, genre=M),
        cyl(.0055, .055, -.130, .100, 0, 'y', '#c4c8cc', M, 8), pave(-.130, .074, .012, .020, .004, .038, '#c4c8cc', M), tube([(-.130, .118, .008), (-.130, .078, .008)], .0032, 6, couleur='#c4c8cc', genre=M), cyl(.0035, .055, .04, .295, 0, 'y', '#c4c8cc', M, 6), cyl(.017, .040, .04, .297, 0, 'y', '#e9e4d2', T_, 12))
@decor
def couseuse_roue(): return unir(tour([(.050, -.008), (.062, -.010), (.066, 0), (.062, .010), (.050, .008), (.050, -.008)], 26, 'x', couleur='#22242a', genre=M), *[tube([(0, 0, 0), (0, .054 * cos(t), .054 * sin(t))], .0055, 6, couleur='#22242a', genre=M) for t in (0, 2.094, 4.189)], cyl(.012, .03, 0, 0, 0, 'x', '#a9adb2', M, 10), tube([(.006, .050, 0), (.030, .062, 0)], .0045, 6, couleur='#a9adb2', genre=M), tour([(0, 0), (.009, .002), (.011, .020), (.008, .042), (0, .046)], 12, 'x', couleur='#6a3a1c').va(.030, .062, 0))
@decor
def couseuse_aiguille(): return unir(cyl(.0036, .07, 0, .035, 0, 'y', '#d6dade', M, 8), tube([(0, .002, 0), (0, -.026, 0)], [.0013, .0005], 5, couleur='#e8ecf0', genre=M))
@decor
def capot():
    """Le couvercle de bois bombé de la machine à coudre, poignée dessus."""
    C = [(-.115, 0), (-.115, .15)] + [(-.115 * cos(t), .15 + .085 * sin(t)) for t in np.linspace(.2, pi - .2, 9)] + [(.115, .15), (.115, 0)]; I = [(x * .90, y * .95 if y else 0) for x, y in C][::-1]
    return unir(plaque(C + I, .47, 'x', couleur='#7a4522', rond=.0).salit(.35, 20), *[plaque(C, .012, 'x', couleur='#6a3a1c').va(s * .235, 0, 0) for s in (1, -1)], tube([(-.06, .236, 0), (-.05, .262, 0), (.05, .262, 0), (.06, .236, 0)], .006, 7, couleur='#b99a4e', genre=M))
@decor
def casserole(): return unir(tour(galbe([(0, 0), (.088, 0), (.0985, .0030), (.1045, .0120), (.1080, .0600), (.1088, .0905), (.1120, .0940), (.1110, .0962), (.1050, .0935), (.1035, .0560), (.0985, .0140), (.090, .0080), (0, .0080)], 2, [1, 5, 8]), 48, couleur='#8d8a84', genre=M).salit(.5, 24), tige([(0, .0820, .1060), (0, .0900, .140), (0, .0965, .200), (0, .0985, .285), (0, .0980, .292)], [.0085, .0072, .0085, .0098, .0060], 14, couleur='#3a3634', genre=M), *[tour([(.0045, 0), (.0040, .002), (0, .003)], 9, 'z', couleur='#6d6a66', genre=M).va(x, .080, .1075) for x in (-.013, .013)])
@decor
def clairon():
    a = np.linspace(0, 2 * pi, 26); L = [(0, 0, .02), (0, 0, -.02)] + [(0, -.045 + .045 * cos(t), -.06 - .10 * sin(t) * (1.4 if sin(t) > 0 else 1.2)) for t in a] + [(0, 0, -.24), (0, 0, -.40)]; return unir(tube([(0, 0, .03), (0, 0, .38)], [.007, .009], 10, couleur=LAITON, genre=M, bouts=False), tour([(.009, .36), (.013, .44), (.024, .50), (.052, .545), (.054, .546), (.024, .505), (.012, .44)], 24, 'z', couleur=LAITON, genre=M), tube([(0, 0, .05), (0, -.03, .12), (0, -.075, .10), (0, -.085, 0), (0, -.075, -.10), (0, -.03, -.13), (0, .012, -.10), (0, .014, 0), (0, .012, .08), (0, -.012, .15), (0, -.070, .13), (0, -.080, 0), (0, -.06, -.13), (0, -.02, -.17), (0, 0, -.22)], .0065, 8, couleur=LAITON, genre=M, bouts=False), tour([(.007, -.27), (.006, -.235), (.011, -.225), (.012, -.22), (.007, -.22)][::-1], 14, 'z', couleur=ACIER, genre=M))
@decor
def cahier(): return unir(bloc(.13, .014, .19, biseau=.05, couleur='#e9e0c6', genre=P_), pave(0, .008, 0, .136, .002, .196, '#5a2f22', C_), pave(0, -.008, 0, .136, .002, .196, '#5a2f22', C_), pave(-.068, 0, 0, .002, .017, .196, '#5a2f22', C_))
@decor
def oeuf(): t = np.linspace(0, pi, 19); return tour(np.stack([.02155 * sin(t) * (1 + .11 * cos(t)), .02675 * (1 - cos(t))], 1), 34, couleur='#eadcc4', genre=P_)
@decor
def noix():
    """Une noix : deux coques, la couture en relief, des sillons."""
    c = caillou((.018, .021, .018), n=4, graine=8, force=.05, facettes=0, couleur='#8a6238', genre=B); d = c.v / np.maximum(np.linalg.norm(c.v, axis=1, keepdims=True), 1e-9); s = np.abs(bruit(d * 2.3 + 5, 2.4) - .5) * 2; k = .055 * np.exp(-(d[:, 0] / .085) ** 2) - .085 * np.exp(-(s / .10) ** 2) * (np.abs(d[:, 0]) > .12); c.v = c.v * (1 + k)[:, None]; c.c *= (1 - .45 * np.exp(-(s / .12) ** 2))[:, None]; return c
@decor
def bille(): t = np.linspace(0, pi, 15); o = tour(np.stack([.0080 * sin(t), -.0080 * cos(t)], 1), 28, couleur='#3a8a6a', genre=5); a = np.arctan2(o.v[:, 0], o.v[:, 2]) + o.v[:, 1] * 260; o.c *= np.where((sin(a) > .55)[:, None], [1.7, 1.15, .75], [1., 1., 1.]); return o
@decor
def patin(): return bloc(.30, .055, .14, biseau=.2, couleur='#565350', genre=M).salit(.4, 14)
def chevre_(couleur, tache):
    """La chèvre : un corps de boules fondues, puis cornes, barbiche et sabots."""
    import bpy
    from mathutils import Vector
    vider(); mb = bpy.data.metaballs.new('c'); mb.resolution = .022; mb.threshold = .1; ob = bpy.data.objects.new('c', mb); bpy.context.collection.objects.link(ob)
    def b(x, y, z, r, st=1.): e = mb.elements.new(); e.co = (x, y, z); e.radius = r; e.stiffness = st
    def tronc_(p, q, r0, r1, n): [b(*(np.array(p) * (1 - t) + np.array(q) * t), r0 * (1 - t) + r1 * t) for t in np.linspace(0, 1, n)]
    tronc_((0, .56, -.26), (0, .555, .22), .185, .175, 6); tronc_((0, .60, .24), (0, .84, .40), .125, .085, 5); tronc_((0, .87, .41), (0, .80, .56), .088, .050, 5); b(0, .60, -.36, .10)
    for s in (1, -1):
        tronc_((s * .075, .46, .22), (s * .080, .24, .23), .080, .046, 5); tronc_((s * .080, .24, .23), (s * .080, .03, .23), .044, .034, 6); tronc_((s * .080, .50, -.28), (s * .085, .30, -.36), .100, .055, 4); tronc_((s * .085, .30, -.36), (s * .085, .03, -.32), .044, .034, 7)
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg)); v = np.array([x.co[:] for x in me.vertices]); f = [list(p.vertices) for p in me.polygons]; o = Forme(v, f, genre=LAINE)
    n = bruit(v + 5, 4.5)[:, None]; o.c = np.where(n > .56, hx(tache), hx(couleur)) * (.80 + .35 * bruit(v, 45)[:, None]); o.c = np.where(v[:, 1:2] < .05, hx('#2a2320'), o.c); P = [o]
    for s in (1, -1):
        P += [tube([(s * .030, .93, .39), (s * .045, 1.02, .36), (s * .060, 1.09, .28), (s * .072, 1.10, .19)], [.017, .014, .010, .003], 7, couleur='#5a4e42', genre=B), plaque([(0, -.02), (.05, -.026), (.115, 0), (.05, .022), (0, .02)], .010, 'z', couleur=couleur, genre=LAINE).mesure(s, 1, 1).tourne('z', -s * 22).va(s * .055, .875, .40), caillou((.009, .009, .010), n=2, graine=1, force=0, facettes=0, couleur='#1a1410', genre=5).va(s * .047, .862, .470)]
        if s < 0: P[-2].f = [q[::-1] for q in P[-2].f]
    P += [tube([(0, .775, .53), (0, .72, .54), (0, .655, .525)], [.016, .013, .002], 6, couleur=couleur, genre=LAINE), tube([(0, .62, -.42), (0, .70, -.47), (0, .72, -.52)], [.028, .024, .006], 6, couleur=tache, genre=LAINE)]; vider(); return unir(P)
@decor
def chevre(): return chevre_('#d9cdb4', '#7a5232')
@decor
def chevreau(): return chevre_('#3a2c24', '#cdbf9f').mesure(.62)
@decor
def mule():
    """La mule, à l'échelle de la chèvre (on la grandit de 1,72) : robe sombre, bout du nez pâle, crinière rase, couverture et licol."""
    import bpy
    vider(); mb = bpy.data.metaballs.new('c'); mb.resolution = .021; mb.threshold = .1; ob = bpy.data.objects.new('c', mb); bpy.context.collection.objects.link(ob)
    def b(x, y, z, r): e = mb.elements.new(); e.co = (x, y, z); e.radius = r; e.stiffness = 1.
    def suite(p, q, r0, r1, n): [b(*(np.array(p) * (1 - t) + np.array(q) * t), r0 * (1 - t) + r1 * t) for t in np.linspace(0, 1, n)]
    suite((0, .585, -.30), (0, .575, .22), .178, .170, 7); b(0, .625, -.34, .130); b(0, .60, .27, .140); suite((0, .665, .29), (0, .905, .455), .118, .074, 6); suite((0, .925, .470), (0, .845, .600), .082, .058, 5); suite((0, .845, .600), (0, .800, .690), .056, .048, 4)
    for s in (1, -1):
        suite((s * .072, .47, .22), (s * .072, .27, .235), .080, .044, 5); suite((s * .072, .27, .235), (s * .072, .035, .235), .036, .028, 7); b(s * .072, .265, .238, .044); b(s * .072, .075, .240, .036); suite((s * .075, .53, -.31), (s * .080, .32, -.375), .112, .052, 5); suite((s * .080, .32, -.375), (s * .080, .035, -.335), .038, .030, 8); b(s * .080, .30, -.372, .048); b(s * .080, .075, -.335, .037)
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg)); v = np.array([x.co[:] for x in me.vertices]); f = [list(q.vertices) for q in me.polygons]; o = Forme(v, f, genre=LAINE); y, z = v[:, 1], v[:, 2]
    pale = np.clip(np.maximum((.50 - y) / .10 * (np.abs(v[:, 0]) < .075) * (np.abs(z) < .24), (z - .625) / .04), 0, 1)[:, None] * .75; noir = np.clip((.30 - y) / .12, 0, 1)[:, None] * .8; c = hx('#5a3d28') * (1 - pale) + hx('#b59a7c') * pale; c = c * (1 - noir) + hx('#1e1815') * noir; o.c = np.where(v[:, 1:2] < .045, hx('#15110e'), c * (.82 + .32 * bruit(v, 40)[:, None])); P = [o]
    for s in (1, -1):
        P += [plaque([(-.016, 0), (-.024, .055), (-.017, .125), (0, .175), (.017, .125), (.024, .055), (.016, 0)], .011, 'z', couleur='#4c3322', genre=LAINE).tourne('x', -10).tourne('z', -s * 19).va(s * .030, .965, .452), plaque([(-.008, .01), (-.013, .055), (-.009, .115), (0, .150), (.009, .115), (.013, .055), (.008, .01)], .004, 'z', couleur='#a88a70', genre=LAINE).tourne('x', -10).tourne('z', -s * 19).va(s * .030, .966, .4595), caillou((.0085, .0095, .0095), n=2, graine=1, force=0, facettes=0, couleur='#0e0a08', genre=5).va(s * .056, .900, .528), caillou((.006, .004, .005), n=2, graine=2, force=0, facettes=0, couleur='#2a1f1a', genre=LAINE).va(s * .019, .812, .722)]
    for t in np.linspace(0, 1, 15): P.append(pave(.004 * sin(t * 40), .735 + .235 * t + .016, .285 + .155 * t - .038 + .028 * t, .020, .058, .030, '#1c1512', LAINE, pe=-34 + 5 * sin(t * 31)))
    P += [tube([(0, .665, -.385), (0, .665, -.435), (0, .60, -.470), (0, .48, -.480), (0, .37, -.470), (0, .29, -.455)], [.020, .019, .018, .024, .028, .006], 8, couleur='#231a15', genre=LAINE)]
    ici = np.abs(z + .02) < .20; RX, YT = np.abs(v[ici, 0]).max(), v[ici, 1].max(); YC = .585; RY = YT - YC; q = lambda r: r - .186 + .007
    arc = lambda r, z, a0=-.10, a1=3.2416, n=19: [((RX + q(r)) * cos(a), YC + (RY + q(r)) * sin(a), z) for a in np.linspace(a0, a1, n)]
    def drap(r, z0, z1, c, a0=-.10):
        A, B = arc(r, z0, a0, pi - a0), arc(r, z1, a0, pi - a0); n = len(A); V = A + B; return Forme(V + [(x * 1.02, h + .002, z) for x, h, z in V], [[k, k + 1, n + k + 1, n + k] for k in range(n - 1)] + [[2 * n + k, 3 * n + k, 3 * n + k + 1, 2 * n + k + 1] for k in range(n - 1)], couleur=c, genre=TISSU)
    P += [drap(.186, -.205, .165, '#8c2a22'), drap(.190, -.190, -.170, '#e2b23c'), drap(.190, .130, .150, '#e2b23c'), drap(.190, -.120, -.108, '#1f5a44'), drap(.190, .068, .080, '#1f5a44'), drap(.200, -.115, .085, '#c9b48c', .55), drap(.206, -.100, .070, '#7a4a2c', .85)]
    for a in np.linspace(-.10, pi + .10, 21):
        for z in (-.212, .172): P.append(tube([((RX + .007) * cos(a), YC + (RY + .007) * sin(a), z), ((RX + .010) * cos(a), YC - .012 + (RY + .008) * sin(a), z + (.018 if z > 0 else -.018))], [.0035, .0015], 4, couleur='#e2b23c', genre=TISSU))
    P += [tour([(.0585, -.006), (.0625, 0), (.0585, .006)], 18, 'z', couleur='#6a2a1c', genre=CUIR).tourne('x', 33).va(0, .838, .628), tour([(.081, -.006), (.086, 0), (.081, .006)], 18, 'z', couleur='#6a2a1c', genre=CUIR).tourne('x', 74).va(0, .905, .478), *[tube([(s * .060, .838, .628), (s * .074, .880, .548), (s * .080, .915, .485)], .0055, 5, couleur='#6a2a1c', genre=CUIR) for s in (1, -1)], caillou((.011, .012, .006), n=2, graine=3, force=0, facettes=0, couleur='#c8a040', genre=METAL).va(.064, .838, .628), tube([(0, .585 - (YT - .585) * 1.0, -.02), (RX * .72, .585 - (YT - .585) * .72, -.02), (RX + .006, .575, -.02)], .009, 5, couleur='#6a2a1c', genre=CUIR), tube([(0, .585 - (YT - .585) * 1.0, -.02), (-RX * .72, .585 - (YT - .585) * .72, -.02), (-RX - .006, .575, -.02)], .009, 5, couleur='#6a2a1c', genre=CUIR)]; vider(); print('mule : flanc', RX, 'dos', YT, 'nez', v[:, 2].max(), 'croupe', v[:, 2].min()); return unir(P)
def gant_():
    """Un gant de cuir vide, posé à plat, doigts vers +z, paume vers le bas : la main de travail d'un homme, sans ongles ni plis de peau, aplatie, puis une longue manchette évasée qui bâille sur sa doublure de laine, trois nervures piquées sur le dos, une patte et sa boucle. L'origine est au poignet, la manchette derrière."""
    import mh
    from persos import Corps, membres
    c = Corps(mh.Base(), 1.80, {}, genre=1, age=.5, muscle=.62, poids=.5, taille=.5, proportions=.6, race=(.10, .28, .62)); m = membres(c, '#ffffff', tm=5200)[0]; u = lambda v: v / np.linalg.norm(v); w = c.p('mainG'); pres = np.linalg.norm(m.v - w, axis=1) < .26; ff = [q for q in m.f if all(pres[i] for i in q)]; g_ = np.unique([i for q in ff for i in q]); n_ = {k: i for i, k in enumerate(g_)}; m.v = m.v[g_]; m.f = [[n_[i] for i in q] for q in ff]; pr = c.prises()['G']; y = -np.array(pr['paume']); bout = m.v[np.argsort(((m.v - w) ** 2).sum(1))[-40:]].mean(0); z = u(bout - w); z = u(z - y * (z @ y)); x = np.cross(y, z)
    v = (m.v - w) @ np.array([x, y, z]).T; un = np.ones(len(v))
    for _ in range(34): v = ct.adoucir_maille(v, m.f, un, 1); v = ct.adoucir_maille(v, m.f, -1.04 * un, 1)      # la peau s'efface, la forme reste
    v = ct.adoucir_maille(v, m.f, lisse(.115, .15, v[:, 2]) + .35, 5)
    v = v + ct.normales(v, m.f) * .0050; garde = v[:, 2] > .0035; ff = [q for q in m.f if all(garde[i] for i in q)]; g_ = np.unique([i for q in ff for i in q]); n_ = {k: i for i, k in enumerate(g_)}; v = v[g_]; F = [[n_[i] for i in q] for q in ff]; k = lisse(.02, .10, v[:, 2]); v[:, 1] = v[:, 1] * (.62 - .10 * k); v[:, 1] -= v[:, 1].min()
    v[:, 1] += .011 * lisse(.10, .20, v[:, 2]) * (.5 + .5 * np.sin(v[:, 0] * 118 + 1.1)); v[:, 1] += .0022 * (bruit(v + 3, 46) - .5) + .0016 * (bruit(v + 7, 95) - .5); o = Forme(v, F, couleur='#6f4627', genre=C_); o.c = o.c * (.80 + .42 * bruit(v, 38)[:, None]) * (1 - .30 * np.clip(1 - v[:, 1] / .010, 0, 1))[:, None]
    b = v[v[:, 2] < .010]; cx, hx_ = (b[:, 0].min() + b[:, 0].max()) / 2, np.ptp(b[:, 0]) / 2; hy = b[:, 1].max() / 2; N = 40; a_ = np.arange(N) / N * 2 * np.pi; L = .098
    def coupe(t, e=0., y0=0.):      # une section de la manchette : du poignet (t = 0) à l'ouverture (t = 1), posée sur son ventre
        rx, ry = hx_ + .0025 + .021 * t ** 1.25 + e, hy + .0025 + .010 * t + e; X = cx + rx * np.sign(np.cos(a_)) * np.abs(np.cos(a_)) ** .86; Y = ry * np.sin(a_); Y = np.where(Y > 0, Y * (1 - .34 * t * np.exp(-((X - cx - .010) / .020) ** 2)), Y); return np.stack([X, Y - Y.min() - e + y0 + .0010 * np.sin(X * 210) * t, np.full(N, .008 - L * t)], 1)
    tt = np.linspace(0, 1, 10); dehors = np.concatenate([coupe(t) for t in tt]); dedans = np.concatenate([coupe(t, -.0035) for t in tt]); n = len(tt)
    qd = [[i * N + j, (i + 1) * N + j, (i + 1) * N + (j + 1) % N, i * N + (j + 1) % N] for i in range(n - 1) for j in range(N)]; man = Forme(dehors, qd, couleur='#65401f', genre=C_); vol = np.mean([(np.cross(man.v[q[1]] - man.v[q[0]], man.v[q[2]] - man.v[q[0]]) @ (man.v[q[0]] - [cx, hy, man.v[q[0], 2]])) for q in qd]); man.f = qd if vol > 0 else [q[::-1] for q in qd]; man.c = man.c * (.80 + .42 * bruit(man.v + 2, 34)[:, None]); doub = Forme(dedans, [q[::-1] for q in man.f], couleur='#3b2f22', genre=LAINE); doub.c = doub.c * np.repeat(np.linspace(.25, 1.5, n), N)[:, None]
    def bague(t, e, r, coul, g=C_, nn=6): return tube([tuple(q) for q in coupe(t, e)], r, nn, ferme=True, couleur=coul, genre=g)
    fond = Forme(np.concatenate([coupe(.06, -.0030), [[cx, hy, .020]]]), [[j, (j + 1) % N, N] for j in range(N)], couleur='#0c0907', genre=LAINE); q = fond.f[3]; fond.f = fond.f if np.cross(fond.v[q[1]] - fond.v[q[0]], fond.v[q[2]] - fond.v[q[0]])[2] < 0 else [q[::-1] for q in fond.f]; laine = bague(1., -.0004, .0058, '#e2d6bc', LAINE, 8).tremble(.0016, 160, 4); P = [o, man, doub, fond, laine, bague(.90, .0004, .0010, '#d9b27a'), bague(.84, .0004, .0010, '#d9b27a')]
    from scipy.spatial import cKDTree
    dos = o.v[ct.normales(o.v, o.f)[:, 1] > .2]; ar = cKDTree(dos[:, [0, 2]]); haut = lambda X, Z: float(dos[ar.query([X, Z], k=5)[1], 1].max())
    bouts_ = o.v[(o.v[:, 2] > .085) & (o.v[:, 2] < .100)]; x0, x1 = np.percentile(bouts_[:, 0], [6, 94])
    for t in (.27, .52, .77): X1 = x0 + (x1 - x0) * t; X0 = cx + (X1 - cx) * .62; Q_ = np.linspace(0, 1, 13); H_ = np.polyval(np.polyfit(Q_, [haut(X0 + (X1 - X0) * q, .032 + .054 * q) for q in Q_], 3), Q_); P.append(tube([(X0 + (X1 - X0) * q, h + .0002, .032 + .054 * q) for q, h in zip(Q_, H_)], [.0004, .0012] + [.0019] * 9 + [.0012, .0004], 8, couleur='#7d5230', genre=C_)); P += [tube([(X0 + (X1 - X0) * q + d, h + .0007, .032 + .054 * q) for q, h in zip(Q_[1:-1], H_[1:-1])], .0004, 4, couleur='#d9b27a', genre=T_) for d in (-.0021, .0021)]
    # la patte serre le poignet : une bande plate et sa boucle
    A, B = coupe(.02, .0016), coupe(.02, .0016); A[:, 2], B[:, 2] = .017, -.001; sang = Forme(np.concatenate([A, B]), [[j, N + j, N + (j + 1) % N, (j + 1) % N] for j in range(N)], couleur='#4a2b17', genre=C_); sang.f = sang.f if (np.cross(sang.v[sang.f[0][1]] - sang.v[sang.f[0][0]], sang.v[sang.f[0][2]] - sang.v[sang.f[0][0]]) @ (sang.v[0] - [cx, hy, .008])) > 0 else [q[::-1] for q in sang.f]; P += [sang, bague(.02, .0012, .0011, '#3a2111').va(0, 0, .0112), bague(.02, .0012, .0011, '#3a2111').va(0, 0, -.0070)]
    bx = cx + hx_ * .30; by = float(A[np.argmin(np.abs(A[:, 0] - bx) + (A[:, 1] < hy) * 9), 1]) + .0018; P += [tube([(bx + sx * .0085, by, .008 + sz * .0125) for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))], .0015, 6, ferme=True, couleur=LAITON, genre=M), tube([(bx - .0085, by + .0008, .008), (bx + .0095, by + .0012, .008)], .0011, 5, couleur=LAITON, genre=M)]
    return unir(P)
@decor
def gant(): return gant_()
@decor
def gant2(): return gant_().miroir()
@decor
def lunettes():
    """Celles de Tariq : deux verres ronds cerclés d'acier. L'origine est entre les deux yeux, les branches partent vers -z."""
    x, r, c = .031, .0225, '#2a2320'; o = lambda s: tube([(s * x + r * cos(a), r * .9 * sin(a), 0) for a in np.linspace(0, 2 * np.pi, 21)[:-1]], .0014, 6, ferme=True, couleur=c, genre=M)
    return unir(o(1), o(-1), tube([(-x + r, .004, 0), (0, .009, .003), (x - r, .004, 0)], .0014, 6, couleur=c, genre=M), *[tube([(s * (x + r), .004, 0), (s * .073, .006, -.012), (s * .078, .004, -.095)], .0013, 5, couleur=c, genre=M) for s in (1, -1)])
def voilure(S, n=9, **k):
    """Une aile par ses coupes : (x, y, bord d'attaque, corde, épaisseur). Elle va vers +x ; `n` points par face."""
    t = (1 - np.cos(np.linspace(0, np.pi, n))) / 2; e = 2.6 * (.2969 * np.sqrt(t) - .126 * t - .3516 * t ** 2 + .2843 * t ** 3 - .1036 * t ** 4); V = []
    for x, y, z, c, ep in S: V += [[x, y + ep * a * .95, z - c * u] for u, a in zip(t, e)] + [[x, y - ep * a * .55, z - c * u] for u, a in list(zip(t, e))[-2:0:-1]]
    m = 2 * n - 2; F = [[i * m + j, i * m + (j + 1) % m, (i + 1) * m + (j + 1) % m, (i + 1) * m + j] for i in range(len(S) - 1) for j in range(m)] + [[(len(S) - 1) * m + j for j in range(m)][::-1], [j for j in range(m)]]; v = np.array(V); vol = sum(v[q[0]] @ np.cross(v[q[i]], v[q[i + 1]]) for q in F for i in range(1, len(q) - 1)); return Forme(V, F if vol > 0 else [q[::-1] for q in F], **k)
@decor
def dakota():
    """Un bimoteur de transport, avant vers +z, en ligne de vol : les deux roues touchent y = 0 en z = 0. Au sol il se penche de 11° en arrière. Sans ses hélices."""
    H, B_, S_ = '#5b6048', '#8b9297', '#23282b'; Z = [6.05, 5.92, 5.6, 5.0, 4.2, 3.2, 2.0, .5, -2, -4.2, -6.2, -8.2, -10.2, -11.9, -13.0, -13.5]; Y = [2.42, 2.43, 2.46, 2.52, 2.58, 2.62, 2.64, 2.64, 2.64, 2.66, 2.72, 2.82, 2.94, 3.05, 3.12, 3.15]; R_ = [.05, .28, .56, .86, 1.09, 1.22, 1.27, 1.28, 1.28, 1.26, 1.16, .97, .70, .42, .20, .05]
    co = tube([(0, y, z) for y, z in zip(Y, Z)], R_, 22, couleur=H, genre=PEINT); yc = np.interp(-co.v[:, 2], -np.array(Z), Y); rc = np.interp(-co.v[:, 2], -np.array(Z), R_); co.c = np.where((co.v[:, 1] < yc - .28 * rc)[:, None], hx(B_), co.c); P = [co]
    d = lambda s, o: o if s > 0 else o.miroir()
    for s in (1, -1):
        A = voilure([(.6, 1.92, 2.05, 4.45, .62), (2.9, 1.98, 1.95, 4.30, .60), (5.0, 2.16, 1.62, 3.70, .48), (9.0, 2.52, .98, 2.72, .32), (12.8, 2.86, .36, 1.75, .18), (14.1, 2.98, .06, 1.20, .10), (14.5, 3.02, -.30, .45, .03)], couleur=H, genre=PEINT); y0 = np.interp(A.v[:, 0], [.6, 2.9, 14.5], [1.92, 1.98, 3.02]); A.c = np.where((A.v[:, 1] < y0 - .01)[:, None], hx(B_), A.c); P += [d(s, A), d(s, voilure([(.05, 3.16, -10.6, 2.5, .22), (2.6, 3.20, -11.25, 1.75, .15), (3.75, 3.22, -11.75, 1.0, .08), (4.0, 3.22, -12.05, .4, .03)], 7, couleur=H, genre=PEINT))]
        x = s * 2.82; P += [tube([(x, 2.12, z) for z in (3.62, 3.55, 3.2, 2.5, 1.6)], [.60, .70, .73, .72, .66], 20, couleur=H, genre=PEINT), cyl(.56, .10, x, 2.12, 3.60, 'z', '#1c1f20', PEINT, 20), cyl(.20, .30, x, 2.12, 3.72, 'z', '#3a3f42', M, 12), tube([(x, 2.10, 1.7), (x, 1.98, .3), (x, 1.92, -1.2), (x, 2.02, -2.6)], [.64, .56, .42, .05], 14, couleur='#535841', genre=PEINT), tube([(x + s * .52, 1.72, 2.0), (x + s * .60, 1.62, 1.1)], .10, 8, couleur='#2c2623', genre=M)] + [cyl(.045, .30, x + .40 * cos(a), 2.12 + .40 * sin(a), 3.62, 'z', '#565b5e', M, 6) for a in np.arange(9) / 9 * 2 * pi]
        P += [tube([(x + u, 1.75, .25), (x + u, .57, 0)], .055, 8, couleur='#9aa0a4', genre=M) for u in (-.26, .26)] + [tube([(x, 1.8, -.9), (x, .75, -.05)], .035, 6, couleur='#9aa0a4', genre=M), tour([(.24, -.14), (.44, -.17), (.55, -.10), (.57, 0), (.55, .10), (.44, .17), (.24, .14)], 22, 'x', couleur='#1d1c1b', genre=C_).va(x, .57, 0), cyl(.24, .26, x, .57, 0, 'x', '#7d8488', M, 14), pave(x + s * .34, 1.35, -.05, .03, .75, .8, B_, PEINT)]
        P += [pave(s * 1.245, 2.92, 2.4 - 1.05 * k, .05, .34, .44, S_, 5, 0) for k in range(7)] + [pave(s * .36, 3.36, 4.50, .66, .50, .07, S_, 5, s * 24, 36), pave(s * .92, 3.24, 3.86, .06, .42, .62, S_, 5, s * 11)]
    P += [voilure([(.0, 0, -10.3, 3.2, .20), (.9, 0, -11.0, 2.55, .17), (1.7, 0, -11.75, 1.85, .13), (2.2, 0, -12.35, 1.15, .07), (2.38, 0, -12.8, .4, .02)], 8, couleur=H, genre=PEINT).tourne('z', 90).va(0, 3.25, 0), pave(1.235, 2.55, -5.6, .06, 1.62, 1.9, '#14120f', PEINT, a=2)] + [pave(s * .11, 4.35, -13.25 + .26 * k, .02, .62, .25, c, PEINT) for s in (1, -1) for k, c in enumerate(('#2f7a4a', '#efe9d8', '#d9822b'))]
    P += [tube([(0, 2.55, -11.0), (0, 2.45, -11.25)], .05, 6, couleur='#9aa0a4', genre=M), tour([(.08, -.07), (.18, -.08), (.21, 0), (.18, .08), (.08, .07)], 14, 'x', couleur='#1d1c1b', genre=C_).va(0, 2.44, -11.27), tube([(0, 3.9, 3.0), (0, 4.45, 2.85)], .025, 5, couleur=S_, genre=M), tube([(0, 4.42, 2.86), (0, 5.55, -12.4)], .008, 4, couleur=S_, genre=M)]; return unir(P).salit(.16, 1.4)
@decor
def helice():
    """Trois pales noires au bout jaune, axe z."""
    def pale(a): return voilure([(.10, 0, .10, .20, .16), (.5, 0, .14, .28, .10), (1.1, 0, .15, .30, .07), (1.55, 0, .12, .24, .045), (1.74, 0, .05, .10, .02)], 5, couleur='#17191a', genre=PEINT).tourne('x', 58).tourne('z', a)
    P = [pale(a) for a in (90, 210, 330)]
    for q in P: r = np.linalg.norm(q.v[:, :2], axis=1); q.c = np.where((r > 1.6)[:, None], hx('#d8b23a'), q.c)
    return unir(P + [tour([(.17, -.12), (.17, .05), (.12, .20), (0, .27)], 14, 'z', couleur='#3a3f42', genre=M)])
if __name__ == '__main__': ecrire(D, 'machines')
