"""Le décor des cols : sapins, genévrier mort, rochers, cabane, murets.   python montagne.py <dossier> [nom…]"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from finir import *
from formes import *
from objets import cuire, ligne
FEUILLE, PIERRE, NEIGE = 8, 9, 10
D = {}
def decor(f): D[f.__name__.replace('_', '-')] = f; return f

def _sapin(H, etages, rameaux, graine, segs=3, envergure=.30, bas=.10):
    """Étages de rameaux tombants ; le bord en aiguilles est découpé par le shader grâce aux uv (travers, longueur)."""
    h = np.random.RandomState(graine); V, F, U, C, S = [], [], [], [], []
    for k in range(etages):
        t = k / (etages - 1); y0 = H * (bas + (1 - bas) * t ** .92 * .985); R_ = H * envergure * (1 - t) ** .82 * (.88 + .24 * h.rand()) + .06; n = max(4, int(round(rameaux * (1 - .5 * t)))); a0 = h.rand() * 6.28
        for r in range(n):
            a = a0 + 2 * np.pi * (r + .55 * (h.rand() - .5)) / n; y = y0 + (h.rand() - .5) * H * 1.15 / etages * (1 - .5 * t); L = R_ * (.70 + .46 * h.rand()); d = np.array([np.sin(a), 0, np.cos(a)]); w = np.array([np.cos(a), 0, -np.sin(a)]); la = L * (.33 + .10 * h.rand()) + .05; chute = .16 + .42 * (1 - t) + .30 * h.rand(); o = len(V)
            for s in range(segs + 1):
                u = s / segs; p = np.array([0, y, 0]) + d * L * u + np.array([0, .10 * L * np.sin(u * 2.2) - chute * L * u ** 1.6, 0]); l = la * (np.sin(np.pi * min(1, u * .82 + .14)) ** .8)
                for x, dy in ((-1, -.30), (0, 0), (1, -.30)): V.append(p + w * l * x + [0, dy * l, 0]); U.append([(x + 1) / 2, u]); C.append(hx('#1f3a2c') * (.55 + .75 * u) * (.85 + .3 * h.rand())); S.append(.25 * u * (1 - .3 * t))
            for s in range(segs):
                for x in (0, 1): i = o + s * 3 + x; F.append([i, i + 1, i + 4, i + 3])
    f = Forme(V, F, genre=FEUILLE); f.c = np.array(C); f.s = np.array(S); f.uv = np.array(U); tr = tube([(0, -.4, 0), (.01 * H, H * .35, 0), (0, H * .97, .005 * H)], [H * .020, H * .013, H * .003], 6, couleur='#5a4a3c', genre=ECORCE); return f, tr

def arbre_(H, e, r, g, **k):
    f, t = _sapin(H, e, r, g, **k); n = len(t.v); o = unir(f, t); o.uv = np.concatenate([f.uv, coder_fil(t.fil)]); return o
@decor
def sapin1(): return arbre_(9.5, 17, 10, 3)
@decor
def sapin2(): return arbre_(6.8, 14, 9, 11, envergure=.27)
@decor
def sapin3(): return arbre_(3.4, 10, 8, 23, envergure=.34, bas=.05)
@decor
def sapin_loin(): return arbre_(8.5, 13, 7, 5, segs=1, envergure=.31)

@decor
def genevrier():
    """Le genévrier mort de la crête : un tronc vrillé qui s'évase en racines, des bras nus aux bouts cassés, l'écorce en lanières."""
    h = np.random.RandomState(8); L = []
    def pousse(p, d, l, r, prof):
        ch = [p]; q = p.copy(); dd = d.copy(); n = 7
        for i in range(n): dd = dd + h.randn(3) * .30 + np.array([.10, .05 if prof else .10, 0]); dd /= np.linalg.norm(dd); q = q + dd * l / n; ch.append(q.copy())
        R = np.linspace(r, r * (.45 if prof < 3 else .15), n + 1); e = R[-1]; c = np.array(ch + [q + dd * e * k for k in (1.6, 2.8, 3.4)]); R = np.concatenate([R, e * np.array([.72, .34, .05])]); N, K = [(26, 4), (14, 3), (8, 2), (5, 1)][prof]
        if prof == 0: s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(c, axis=0), axis=1))]); R = R * (1 + 1.15 * np.exp(-(s / .34) ** 1.5))
        g = tige(c, R, N, K, couleur='#6a6058' if prof < 2 else '#59504a', genre=ECORCE)
        if prof < 2:
            m = len(g.v) // N; v = g.v[:m * N].reshape(m, N, 3); o = v.mean(1, keepdims=True); s = np.linspace(0, l, m)[:, None]; a = np.arange(N)[None] / N * 2 * np.pi; pied = np.exp(-(s / .5) ** 2) if prof == 0 else 0 * s
            k = 1 + (.085 + .20 * pied) * np.cos(5 * a + 3.1 * s + 1.) + .05 * np.cos(3 * a - 2.2 * s + prof) + .03 * np.cos(9 * a + 6 * s); g.v[:m * N] = (o + (v - o) * k[..., None]).reshape(-1, 3); g.c[:m * N] *= (.72 + .30 * lisse(.88, 1.10, k)).reshape(-1, 1)
        L.append(g)
        if prof < 3:
            for i in range(3 if prof else 5): k = 2 + int(h.rand() * (n - 2)); e = h.randn(3); e[1] = abs(e[1]) * .6 + .15; e /= np.linalg.norm(e); pousse(ch[k], e, l * (.45 + .25 * h.rand()), r * (.55 - .06 * prof), prof + 1)
    pousse(np.array([0, -.25, 0.]), np.array([.12, 1, .05]), 3.6, .20, 0)
    # ce qu'on voit quand on l'arrache : des racines tordues, cassées au bout, et la motte de terre qu'elles serrent
    for i in range(10):
        a = (i + .5 * h.rand()) / 10 * 2 * np.pi; o = np.array([np.cos(a), 0, np.sin(a)]); q = o * .17 + [0, -.16, 0]; dd = o * .9 + [0, -.55, 0]; l = .62 + .42 * h.rand(); r = .058 + .030 * h.rand(); ch = [o * .05 + [0, -.02, 0], q]
        for k in range(6): dd = dd + h.randn(3) * .34 + [0, -.16, 0]; dd /= np.linalg.norm(dd); q = q + dd * l / 6; ch.append(q.copy())
        L.append(tige(np.array(ch), r * np.array([1.05, 1, .84, .70, .54, .40, .26, .10]), 9, 2, couleur='#5a4c40', genre=ECORCE))
        for j in range(3):
            p = ch[3 + j].copy(); e = h.randn(3) + [0, -.5, 0]; e /= np.linalg.norm(e); c = [p]
            for k in range(4): e = e + h.randn(3) * .4; e /= np.linalg.norm(e); p = p + e * (.05 + .05 * h.rand()); c.append(p.copy())
            L.append(tige(np.array(c), r * np.array([.36, .28, .20, .13, .05]), 5, 1, couleur='#54473c', genre=ECORCE))
    m = caillou(.31, 4, 12, .5, .66, 3, couleur='#4a3a2c', genre=TERRE); m.va(0, -.32, 0); L.append(m); return unir(L)

for i, (r, p, g) in enumerate([((1.0, 1.0, .85), .80, 1), ((.62, .62, .80), .95, 2), ((1.9, 1.9, 1.5), 1.0, 3)]): D[f'rocher{i + 1}'] = lambda r=r, p=p, g=g: bloc_roche((r[0], r[1] * p, r[2]), graine=g + 40, couleur='#6e6f73', genre=PIERRE).aretes(30).va(0, r[1] * p * .45, 0).salit(.35, 1.6)

def moellon(l, hh, e, graine, n=2):
    """Une pierre de mur : une boule presque carrée, usée, un peu de travers."""
    import bpy, bmesh
    b = bmesh.new(); bmesh.ops.create_icosphere(b, subdivisions=n, radius=1); v = np.array([x.co[:] for x in b.verts]); f = [[q.index for q in z.verts] for z in b.faces]; b.free(); h = np.random.RandomState(graine)
    v = np.sign(v) * np.abs(v) ** .62; v /= np.abs(v).max(0)
    for _ in range(4): d = h.randn(3); d /= np.linalg.norm(d); c = .86 + .30 * h.rand(); q = v @ d; v = v - np.outer(np.maximum(q - c, 0), d) * .85
    v = v * (1 + .22 * (bruit(v * [1, .8, 1] + graine * 1.7, 1.3) - .5) + .10 * (bruit(v + graine, 3.7) - .5))[:, None]; v[:, 1] += .10 * v[:, 0] * h.randn(); return Forme(v * [l / 2, hh / 2, e / 2], f, couleur='#615f60', genre=PIERRE)

def mur(L, H, E, graine=0, cote=.24, trous=(), n=1):
    """Mur de pierres sèches : des moellons empilés, chacun un peu de travers, de petites cales dans les vides."""
    h = np.random.RandomState(graine); P = []; y = 0; tons = np.array([[1, 1, 1], [1.10, 1.0, .88], [.86, .90, .98], [1.18, 1.14, 1.06], [.74, .74, .76]])
    while y < H:
        hh = cote * (.62 + .46 * h.rand()); x = -L / 2 - h.rand() * cote * .6
        while x < L / 2:
            l = cote * (.85 + 1.35 * h.rand() ** 1.5); cx = x + l / 2
            if not any(a < cx < b and c < y + hh / 2 < d for a, b, c, d in trous):
                k = 1 + .30 * h.rand(); b = moellon(l * 1.10, hh * k * 1.10, E * (.84 + .34 * h.rand()), h.randint(9999), n); b.c *= (.70 + .55 * h.rand()) * tons[h.randint(5)]; P.append(b.tourne('zyx', (h.randn(3) * [3.5, 5, 4]).tolist()).va(cx, y + hh / 2 + (k - 1) * hh * .3, h.randn() * .03))
                if h.rand() < .45: c_ = moellon(cote * .34, cote * .22, E * .8, h.randint(9999), 1); c_.c *= .8 + .4 * h.rand(); P.append(c_.va(x + l + h.randn() * .02, y + hh * h.rand(), 0))
            x += l
        y += hh
    return unir(P)

def sac(l, h, p, graine=0, couleur='#8c7d5c', n=18, m=11):
    """Un sac de toile plein de terre, couché le long de x : le ventre mou, le dessous aplati, une couture plate à chaque bout et des plis qui tirent vers elle."""
    r = np.random.RandomState(graine); u = np.concatenate([[-1, -.95], np.sin(np.linspace(-1, 1, m) * 1.25) / np.sin(1.25) * .885, [.95, 1]])[:, None]; a = np.arange(n) / n * 2 * np.pi; co, si = np.cos(a), np.sin(a); Y, Z = np.sign(co) * np.abs(co) ** .74, np.sign(si) * np.abs(si) ** .74; b = np.abs(u); q = r.rand(4) * 6.28
    e = np.sqrt(np.clip(1 - (b / .955) ** 3.4, 0, 1)); w = .80 + .20 * np.clip(1 - b ** 4, 0, 1) ** .7; pl = np.sin(6 * a + q[0]) + .7 * np.sin(10 * a + q[1]); g = 1 + .055 * b ** 2.2 * (b < .94) * pl + .20 * (bruit(np.stack([u * 1.5 + 0 * a, e * Y, e * Z], -1).reshape(-1, 3) + graine * 3.7, 1.8).reshape(len(u), n) - .5)
    y = (h / 2 * e + .0055) * Y * g; y = np.where(y < 0, y * .84, y) - .014 * (1 - b ** 2) - .10 * h * b ** 8; z = p / 2 * w * Z * (1 + .5 * (g - 1)) + .016 * np.sin(u * 1.7 + q[2]); x = l / 2 * u * (1 + .03 * np.abs(Z) ** 2 * (b > .9)); s = nappe(np.stack([x + 0 * z, y, z], -1), bas=True, haut=True, couleur=couleur, genre=TISSU)
    s.c *= (.84 + .30 * r.rand()) * np.array([1, 1 - .05 * r.rand(), 1 - .12 * r.rand()]) * np.append(((1 - .16 * np.clip(-pl, 0, 2) * b ** 2.2) * np.where(b > .94, .74, 1)).reshape(-1), [.7, .7])[:, None]; return s

@decor
def cabane():
    """La cabane au-dessus d'Uri : pierre et mélèze, toit plat, une porte, une lucarne."""
    L, P, H = 4.6, 3.6, 2.15; w = '#4d3522'; M = [mur(L, H, .34, 1, trous=[(-1.55, -.55, -1, 1.92), (.75, 1.35, 1.0, 1.55)]).va(0, 0, P / 2), mur(L, H, .34, 2).va(0, 0, -P / 2), mur(P, H, .34, 3).tourne('y', 90).va(-L / 2, 0, 0), mur(P, H, .34, 4).tourne('y', 90).va(L / 2, 0, 0)]
    n_ = dict(couleur='#1d1a17', genre=PIERRE); M += [bloc(b - a, d - c, .13, **n_).va((a + b) / 2, (c + d) / 2, P / 2) for a, b, c, d in ((-2.24, -1.56, .04, 2.12), (-.54, .74, .04, 2.12), (1.36, 2.24, .04, 2.12), (-1.56, -.54, 2.00, 2.12), (.74, 1.36, .04, .95), (.74, 1.36, 1.62, 2.12))] + [bloc(L - .20, 2.08, .13, **n_).va(0, 1.08, -P / 2)] + [bloc(.13, 2.08, P - .10, **n_).va(s * L / 2, 1.08, 0) for s in (1, -1)]  # le noir dans l'épaisseur des murs : aucun jour entre les pierres
    M += [bloc(1.34, .15, .42, couleur=w).va(-1.05, 1.98, P / 2), bloc(.10, 1.92, .34, couleur=w).va(-1.55, .96, P / 2), bloc(.10, 1.92, .34, couleur=w).va(-.55, .96, P / 2), bloc(.82, .10, .40, couleur=w).va(1.05, 1.60, P / 2), bloc(.82, .09, .40, couleur=w).va(1.05, .97, P / 2)]
    M += [tube([(x, H + .10, -P / 2 - .55), (x, H + .06, P / 2 + .62)], .085, 8, couleur='#4a3424') for x in np.linspace(-L / 2 + .1, L / 2 - .1, 8)]; T = bloc(L + .8, .20, P + .8, biseau=.4, couleur='#4e4238', genre=PIERRE).va(0, H + .27, 0); M += [T]
    n = 22; X, Z = np.meshgrid(np.linspace(-1, 1, n), np.linspace(-1, 1, n)); e = np.clip((1 - np.maximum(np.abs(X), np.abs(Z)) ** 7), 0, 1) ** .5; q = np.stack([X * (L / 2 + .46), H + .30 + e * (.30 + .10 * bruit(np.stack([X * 3, Z * 3, X * 0], -1), 1.)), Z * (P / 2 + .46)], -1).reshape(-1, 3); M.append(Forme(q, [[a * n + b, (a + 1) * n + b, (a + 1) * n + b + 1, a * n + b + 1] for a in range(n - 1) for b in range(n - 1)], '#dfe8f4', NEIGE))
    M += [bloc(.17, 1.86, .06, couleur='#5a3f28').va(-1.98 + .175 * k * 0 - .10, .95, P / 2 + .30 + k * .175) for k in range(5)]; M += [tour([(.10, H + .3), (.12, H + .62), (.09, H + .95), (0, H + .95)], 9, couleur='#54504e', genre=PIERRE).va(1.4, 0, -.8)]; return unir(M)

@decor
def muret(): return unir(mur(3.2, .95, .55, 7, cote=.30, n=2), bloc(2.86, .74, .20, couleur='#26231f', genre=PIERRE).va(0, .42, 0))
@decor
def treteau():
    """Un tréteau de chantier : une lisse, quatre pieds écartés, deux entretoises."""
    P = [bloc(.82, .075, .095, couleur='#7d6040').va(0, .7225, 0)]
    for s in (1, -1):
        for z in (1, -1): P.append(bloc(.062, .765, .042, couleur='#745839').tourne('x', -15.5 * z).va(s * .32, .369, z * .133))
        P.append(bloc(.040, .070, .330, couleur='#6b5034').va(s * .362, .300, 0))
    return unir(P).tremble(.002, 9)
@decor
def caisse():
    p = [bloc(.62, .055, .40, couleur='#6b5236').va(0, .03 + .115 * k, 0) for k in (0, 3)] + [bloc(.62, .105, .03, couleur='#75593a').va(0, .06 + .115 * k + .02, s * .19) for k in range(3) for s in (1, -1)] + [bloc(.03, .105, .38, couleur='#6b5236').va(s * .30, .08 + .115 * k, 0) for k in range(3) for s in (1, -1)] + [bloc(.05, .34, .045, couleur='#4e3a24').va(s * .24, .19, z * .21) for s in (1, -1) for z in (1, -1)]; return unir(p).salit(.4, 14)
@decor
def sacs():
    """Quatre rangs de sacs de terre, en quinconce ; un fond sombre bouche les jours."""
    h = np.random.RandomState(4); P = [bloc(2.36, .60, .15, couleur='#241f17', genre=TERRE).va(-.04, .36, 0)]
    for y in range(4):
        for x in range(5 - y % 2): P.append(sac(.615, .232, .39, x + 9 * y).tourne('zyx', (h.randn(3) * [1.6, 5, 2]).tolist()).va(-1.16 + .56 * x + .28 * (y % 2), .104 + .185 * y, h.randn() * .022))
    return unir(P).salit(.3, 8)
@decor
def foyer():
    """Des pierres noircies, un lit de cendre, des bûches à demi brûlées qui se rejoignent au milieu."""
    h = np.random.RandomState(2); P = []
    for k in range(9): c = caillou((.12, .10, .12), n=3, graine=k + 20, force=.30, facettes=5, couleur='#5d5a56', genre=PIERRE).tourne('y', k * 77); c.c *= (.45 + .55 * lisse(-.09, .03, c.v[:, 0]))[:, None]; P.append(c.tourne('y', np.degrees(k * .7) - 90).va(.38 * np.sin(k * .7), .05, .38 * np.cos(k * .7)))
    n = 26; a = np.arange(n) / n * 2 * np.pi; ce = nappe([np.stack([np.sin(a) * r * (1 + .10 * np.sin(3 * a + 1)), np.maximum(.004, y + .012 * (bruit(np.stack([np.sin(a) * r * 9, 0 * a, np.cos(a) * r * 9], 1), 1.4) - .5)), np.cos(a) * r * (1 + .10 * np.sin(3 * a + 1))], 1) for r, y in ((.33, .004), (.28, .012), (.21, .026), (.13, .038), (.05, .045))], haut=True, couleur='#7a746c', genre=TERRE); ce.c *= (.30 + .70 * lisse(.05, .26, np.hypot(ce.v[:, 0], ce.v[:, 2])))[:, None]; P.append(ce)
    for i, b in enumerate(np.arange(6) * 1.05 + .2):
        e = h.randn(3) * .012; s, c = np.sin(b), np.cos(b); q = tige([(.315 * s, .040, .315 * c), (.21 * s + e[0], .092 + e[1], .21 * c + e[2]), (.10 * s, .150, .10 * c), (-.02 * s, .200, -.02 * c)], [.043, .041, .036, .024], 12, couleur='#5b4331', genre=ECORCE).tremble(.006, 22, i); d = np.hypot(q.v[:, 0], q.v[:, 2]); q.c = q.c * (.13 + .87 * lisse(.12, .27, d))[:, None]; f = d > .305; q.c[f] = hx('#a5835a'); P.append(q)
    return unir(P)
@decor
def mat():
    h = np.random.RandomState(5); y = np.linspace(-.4, 5.4, 13); t = (y + .4) / 5.8; return tube(np.stack([.018 * np.sin(y * 1.3), y, .012 * np.sin(y * 1.9 + 1)], 1), .056 - .026 * t + .0016 * h.randn(13), 16, couleur='#7a6552').tremble(.0022, 9)
@decor
def congere():
    n = 26; X, Z = np.meshgrid(np.linspace(-1, 1, n), np.linspace(-1, 1, n)); r = np.sqrt(X ** 2 + Z ** 2); t = np.clip(1 - r, 0, 1); y = t * t * (3 - 2 * t) * (.75 + .6 * bruit(np.stack([X * 2.4, Z * 2.4, X * 0 + 3], -1), 1.)); return Forme(np.stack([X * 1.7, y * .52 - .04, Z * 1.25], -1).reshape(-1, 3), [[a * n + b, (a + 1) * n + b, (a + 1) * n + b + 1, a * n + b + 1] for a in range(n - 1) for b in range(n - 1)], '#dfe8f4', NEIGE)

if __name__ == '__main__':
    d = sys.argv[1]; v = sys.argv[2:] or list(D); s = ''
    for n in v:
        f = D[n](); p = f.piece(n); 
        if hasattr(f, 'uv'): p.uv = f.uv
        ombres([p], 24, .9 if n.startswith('sapin') else .5); p.ao = .12 + .88 * p.ao; r = assembler([p]); r['W'] = np.zeros((len(r['v']), 4)); s += ligne(n, r)
    open(f'{d}/montagne.js', 'w').write(s); print('montagne', len(s) // 1024, 'Ko')
