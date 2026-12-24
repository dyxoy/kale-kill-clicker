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
    """Le genévrier mort de la crête : un tronc vrillé, des bras nus."""
    h = np.random.RandomState(8); L = []
    def pousse(p, d, l, r, prof):
        ch = [p]; q = p.copy(); dd = d.copy(); n = 7
        for i in range(n): dd = dd + h.randn(3) * .30 + np.array([.10, .05 if prof else .10, 0]); dd /= np.linalg.norm(dd); q = q + dd * l / n; ch.append(q.copy())
        L.append(tube(ch, np.linspace(r, r * (.45 if prof < 3 else .15), n + 1), 7 if prof < 2 else 5, couleur='#6a6058' if prof < 2 else '#59504a', genre=BOIS))
        if prof < 3:
            for i in range(3 if prof else 5): k = 2 + int(h.rand() * (n - 2)); e = h.randn(3); e[1] = abs(e[1]) * .6 + .15; e /= np.linalg.norm(e); pousse(ch[k], e, l * (.45 + .25 * h.rand()), r * (.55 - .06 * prof), prof + 1)
    pousse(np.array([0, -.25, 0.]), np.array([.12, 1, .05]), 3.6, .20, 0); L.append(tour([(.42, -.2), (.30, .05), (.20, .35), (.14, .7)], 9, couleur='#6a6058', genre=BOIS).tremble(.05, 5)); return unir(L)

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

@decor
def cabane():
    """La cabane au-dessus d'Uri : pierre et mélèze, toit plat, une porte, une lucarne."""
    L, P, H = 4.6, 3.6, 2.15; w = '#4d3522'; M = [mur(L, H, .34, 1, trous=[(-1.55, -.55, -1, 1.92), (.75, 1.35, 1.0, 1.55)]).va(0, 0, P / 2), mur(L, H, .34, 2).va(0, 0, -P / 2), mur(P, H, .34, 3).tourne('y', 90).va(-L / 2, 0, 0), mur(P, H, .34, 4).tourne('y', 90).va(L / 2, 0, 0)]
    M += [bloc(1.34, .15, .42, couleur=w).va(-1.05, 1.98, P / 2), bloc(.10, 1.92, .34, couleur=w).va(-1.55, .96, P / 2), bloc(.10, 1.92, .34, couleur=w).va(-.55, .96, P / 2), bloc(.82, .10, .40, couleur=w).va(1.05, 1.60, P / 2), bloc(.82, .09, .40, couleur=w).va(1.05, .97, P / 2)]
    M += [tube([(x, H + .10, -P / 2 - .55), (x, H + .06, P / 2 + .62)], .085, 8, couleur='#4a3424') for x in np.linspace(-L / 2 + .1, L / 2 - .1, 8)]; T = bloc(L + .8, .20, P + .8, biseau=.4, couleur='#4e4238', genre=PIERRE).va(0, H + .27, 0); M += [T]
    n = 22; X, Z = np.meshgrid(np.linspace(-1, 1, n), np.linspace(-1, 1, n)); e = np.clip((1 - np.maximum(np.abs(X), np.abs(Z)) ** 7), 0, 1) ** .5; q = np.stack([X * (L / 2 + .46), H + .30 + e * (.30 + .10 * bruit(np.stack([X * 3, Z * 3, X * 0], -1), 1.)), Z * (P / 2 + .46)], -1).reshape(-1, 3); M.append(Forme(q, [[a * n + b, (a + 1) * n + b, (a + 1) * n + b + 1, a * n + b + 1] for a in range(n - 1) for b in range(n - 1)], '#dfe8f4', NEIGE))
    M += [bloc(.17, 1.86, .06, couleur='#5a3f28').va(-1.98 + .175 * k * 0 - .10, .95, P / 2 + .30 + k * .175) for k in range(5)]; M += [tour([(.10, H + .3), (.12, H + .62), (.09, H + .95), (0, H + .95)], 9, couleur='#54504e', genre=PIERRE).va(1.4, 0, -.8)]; return unir(M)

@decor
def muret(): return mur(3.2, .95, .55, 7, cote=.30, n=2)
@decor
def caisse():
    p = [bloc(.62, .055, .40, couleur='#6b5236').va(0, .03 + .115 * k, 0) for k in (0, 3)] + [bloc(.62, .105, .03, couleur='#75593a').va(0, .06 + .115 * k + .02, s * .19) for k in range(3) for s in (1, -1)] + [bloc(.03, .105, .38, couleur='#6b5236').va(s * .30, .08 + .115 * k, 0) for k in range(3) for s in (1, -1)] + [bloc(.05, .34, .045, couleur='#4e3a24').va(s * .24, .19, z * .21) for s in (1, -1) for z in (1, -1)]; return unir(p).salit(.4, 14)
@decor
def sacs():
    h = np.random.RandomState(4); P = []
    for y in range(4):
        for x in range(5 - y % 2): s = caillou((.30, .12, .19), n=2, graine=x + 9 * y, force=.16, facettes=0, couleur='#8c7d5c', genre=TISSU); P.append(s.tourne('y', h.randn() * 6).va(-1.16 + .56 * x + .28 * (y % 2), .10 + .185 * y, h.randn() * .03))
    return unir(P).salit(.3, 8)
@decor
def foyer():
    h = np.random.RandomState(2); P = [caillou((.12, .10, .12), n=1, graine=k, couleur='#55524f', genre=PIERRE).va(.38 * np.sin(k * .7), .05, .38 * np.cos(k * .7)) for k in range(9)]; P += [tube([(.30 * np.sin(a), .03, .30 * np.cos(a)), (-.02 * np.sin(a), .20, -.02 * np.cos(a))], [.040, .030], 7, couleur='#2c1c12') for a in np.arange(6) * 1.05 + .2]; return unir(P)
@decor
def mat(): return tube([(0, -.4, 0), (.02, 1.6, .01), (-.02, 3.4, -.01), (.01, 5.4, 0)], [.055, .050, .042, .030], 8, couleur='#7a6552')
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
