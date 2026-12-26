"""Les personnages : corps, vêtements simulés, turbans, barbes. Chaque pièce porte sommets, faces, poids, couleur, matière, souplesse."""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, bpy, bmesh
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from scipy.spatial import cKDTree
import mh, squelette as sq, couture as ct
from squelette import I

PEAU, TISSU, CUIR, METAL, POIL, OEIL, LAINE, BOIS = range(8)
hx = lambda h: np.array([int(h[k:k + 2], 16) for k in (1, 3, 5)]) / 255.0
lisse = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
_h = np.random.RandomState(1947)
_T = _h.rand(32, 32, 32)
def bruit(p, f=1.0):
    """Bruit de valeurs lissé, dans [0,1]."""
    q = np.asarray(p) * f; i = np.floor(q).astype(int); t = q - i; t = t * t * (3 - 2 * t); r = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1):
                w = (t[..., 0] if a else 1 - t[..., 0]) * (t[..., 1] if b else 1 - t[..., 1]) * (t[..., 2] if c else 1 - t[..., 2])
                r = r + w * _T[(i[..., 0] + a) % 32, (i[..., 1] + b) % 32, (i[..., 2] + c) % 32]
    return r

class Piece:
    def __init__(s, nom, v, f, W, couleur, matiere, souple=0., uv=None, couche=0.):
        s.nom = nom; s.v = np.asarray(v, float); s.f = f; n = len(s.v)
        if isinstance(W, (int, str)): k = I[W] if isinstance(W, str) else W; W = np.zeros((n, len(sq.OS))); W[:, k] = 1
        s.W = W; s.c = np.broadcast_to(np.asarray(couleur, float), (n, 3)).copy(); s.m = np.broadcast_to(np.asarray(matiere), (n,)).copy()
        s.s = np.broadcast_to(np.asarray(souple, float), (n,)).copy(); s.uv = np.full((n, 2), -1.) if uv is None else uv; s.k = np.broadcast_to(np.asarray(couche, float), (n,)).copy()
        s.n = None                                       # normales d'un maillage plus fin, quand la pièce en vient
    def tris(s): return sum(len(q) - 2 for q in s.f)
    def copie(s): r = Piece(s.nom, s.v.copy(), [list(q) for q in s.f], s.W.copy(), s.c, s.m, s.s, s.uv.copy(), s.k); r.n = None if s.n is None else s.n.copy(); return r

class Corps:
    def __init__(s, base, stature, details=None, **m):
        s.b = base; v = mh.modeler(base, details, **m); c = np.unique(base.faces['body'][:, :4]); s.v = v * (stature / (v[c, 1].max()))
        s.j = mh.articulations(base, s.v); s.P = sq.positions(s.j); s.W = sq.poids(base, len(s.v)); s.faces = [list(dict.fromkeys(q)) for q in base.faces['body'][:, :4]]
        s.tights = base.faces['helper-tights'][:, :4]; s.p = lambda n: s.P[I[n]]
        s.e = stature / 1.93                              # tout le reste suit la taille
    def objet(s): return ct.objet('corps', s.v, s.faces)
    def pose(s, v, W, sens=1, jambes=False):
        """Bras baissés, coudes souples : la pose où l'on essaie les vêtements. jambes : les pieds sous les hanches, comme on se tient dans les films. sens=-1 : retour au patron."""
        if jambes not in s.__dict__.setdefault('poses_', {}):
            G_, T = [None] * len(sq.OS), np.zeros((len(sq.OS), 3)); u = lambda a, b: s.P[I[b]] - s.P[I[a]]
            for k, q in enumerate(sq.PARENT):
                n = sq.NOMS[k]; g = np.eye(3) if q < 0 else G_[q]; T[k] = s.P[k] if q < 0 else T[q] + G_[q] @ (s.P[k] - s.P[q]); z = 1 if n[-1] == 'G' else -1
                if n[:-1] in ('bras', 'avantbras'): g = sq.vers(u(n, ('avantbras' if n[:-1] == 'bras' else 'main') + n[-1]), np.array([z * .27, -1, .02] if n[:-1] == 'bras' else [z * .14, -1, .26])).as_matrix()
                if jambes and n[:-1] in ('cuisse', 'tibia'): d = u(n, ('tibia' if n[:-1] == 'cuisse' else 'pied') + n[-1]); hx_ = abs(s.P[I['cuisseG']][0]); g = sq.vers(d, np.array([z * hx_ * (.045 if n[:-1] == 'cuisse' else .185), d[1], d[2]])).as_matrix()
                if jambes and n[:-1] == 'pied': g = np.eye(3)
                G_[k] = g
            s.poses_[jambes] = np.array(G_), np.array([T[k] - G_[k] @ s.P[k] for k in range(len(sq.OS))])
        A_, B_ = s.poses_[jambes]; M = np.einsum('ij,jkl->ikl', W, A_); b = W @ B_
        return np.einsum('ikl,il->ik', M, v) + b if sens > 0 else np.linalg.solve(M, (v - b)[..., None])[..., 0]
    def sans_mains(s):
        """Le corps qui porte l'étoffe pendant l'essayage : sans les mains, pour que rien ne s'y accroche."""
        m = s.W[:, [I[x + c] for x in ('main', 'doigts', 'bouts', 'pouce') for c in 'GD']].sum(1); u, f = ct.sous_maillage(s.v, np.array([q + [q[-1]] * (4 - len(q)) for q in s.faces]), m < .5); return s.v[u], f, s.W[u]
    def prises(s):
        """Dans chaque main : où passe un manche, dans quel sens, et comment les doigts se ferment (repère de l'os de la main)."""
        J, out = s.j, {}; u = lambda v: v / np.linalg.norm(v)
        for c, k in (('G', 'L'), ('D', 'R')):
            t = lambda n, b='head': J[f'finger{n}.{k}____{b}']; main = s.p('main' + c); base = (t('2-1') + t('3-1') + t('4-1') + t('5-1')) / 4; f = u(base - main); axe = u(t('2-1') - t('5-1')); bout = t('3-3', 'tail') - t('3-1'); pa = u(np.cross(axe, f)); pa = pa * np.sign(pa @ (bout - f * (bout @ f)))
            po = u(t('1-3', 'tail') - t('1-1')); out[c] = dict(p=((base - main) + pa * .026 * s.e + f * .012 * s.e).round(4).tolist(), axe=axe.round(4).tolist(), paume=pa.round(4).tolist(), plie=u(np.cross(f, pa)).round(4).tolist(), pouce=u(np.cross(po, u(pa - axe * .55))).round(4).tolist(), doigts=[(t(f'{n}-{q}') - main).round(4).tolist() for n in range(2, 6) for q in (1, 2)])      # doigts : les deux jointures de chacun, de l'index à l'auriculaire
        return out

def vider(): bpy.ops.wm.read_factory_settings(use_empty=True)

def simplifier(p, cible, fines=False):
    """Réduit une pièce à `cible` triangles, poids et souplesse conservés. fines : elle garde les normales du maillage serré."""
    if p.tris() <= cible: return p
    N = ct.normales(p.v, p.f) if fines else None
    o = ct.objet(p.nom, p.v, p.f, p.W); g = o.vertex_groups.new(name='souple')
    for i in np.nonzero(p.s > 1e-3)[0]: g.add([int(i)], float(p.s[i]), 'REPLACE')
    m = o.modifiers.new('d', 'DECIMATE'); m.ratio = cible / p.tris(); m.use_collapse_triangulate = True
    v, f, W, x = ct.lire(o); bpy.data.objects.remove(o)
    d, i = cKDTree(p.v).query(v)
    r = Piece(p.nom, v, f, W, p.c[i], p.m[i], x.get('souple', 0), p.uv[i], p.k[i])
    if fines: d, j = cKDTree(p.v).query(v, k=4); w = 1 / (d + 4e-4); n = (N[j] * w[..., None]).sum(1); r.n = n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
    return r

# ── vêtements ──
def coucher(c, patron, v, f, a, m, zone, fin, loin=.135, pres=.057, tire=.17, colle=None, nom='manche'):
    """En tombant, l'étoffe d'une manche ou d'une jambe s'entasse contre le poignet ou la cheville, qui la retient. On allonge le patron, de l'articulation `a` à l'articulation `m`, jusqu'au bout voulu (`fin` : où il s'arrête, 0 en `m`) ; puis le drapé y revient peu à peu, de `loin` à `pres` de ce bout : ses plis se couchent, rien ne se chiffonne dessous. colle=(hauteur, épaisseur) : sur cette hauteur, l'étoffe est tenue contre la peau par des bandes. Change `v` sur place."""
    e = c.e; L = np.linalg.norm(m - a); E = L + fin * e; d = (m - a) / L; x = np.cross(d, [0, 0, 1.]); x /= np.linalg.norm(x); y = np.cross(d, x); g = np.nonzero(zone)[0]; r = patron[g] - a; q = r @ d; k = q > E - max(.25, loin + .06) * e; g, r, q = g[k], r[k], q[k]; r = r - q[:, None] * d; h = np.arctan2(r @ y, r @ x); ro = np.linalg.norm(r, axis=1)
    bord = min((np.array(b) for b in ct.bords(f)), key=lambda b: np.linalg.norm(patron[b].mean(0) - m)); o = patron[bord] - a; qb = o @ d; hb = np.arctan2(o @ y, o @ x); k = np.argsort(hb); hb, qb = hb[k], qb[k]; bout = np.interp(h, np.concatenate([hb - 2 * np.pi, hb, hb + 2 * np.pi]), np.tile(qb, 3)); q1 = q + (E - bout) * lisse(bout - tire * e, bout, q)
    nu = arbre(Piece('nu', c.v, c.faces, c.W, 1, 0)); u = np.cos(h)[:, None] * x + np.sin(h)[:, None] * y; R = np.array([[(lambda z: np.nan if z is None else z)(nu.ray_cast(Vector(a + d * min(t, L)), Vector(u[i]), .14 * e)[3]) for t in (q[i], q1[i])] for i in range(len(g))]); dr = R[:, 1] - R[:, 0]; dr[~np.isfinite(dr)] = np.nanmedian(dr); ro = ro + dr
    if colle: z = R[:, 1].copy(); z[~np.isfinite(z)] = np.nanmedian(z); k = lisse(E - (colle[0] + .12) * e, E - colle[0] * e, q1); ro = ro * (1 - k) + (z + colle[1] * e) * k
    net = a + d * q1[:, None] + u * ro[:, None]; t = lisse(E - loin * e, E - pres * e, q1)[:, None]; print(nom, 'fin du patron', ((qb - E) * 1000).round().min(), ((qb - E) * 1000).round().max(), 'mm, écart au drapé', (np.linalg.norm(v[g] - net, axis=1) * (t[:, 0] > 0)).max().round(3)); v[g] = v[g] + (net - v[g]) * t

def manches_sages(c, patron, v, W, f, fin):
    v = v.copy(); bras = W[:, [I[x + s] for x in ('bras', 'avantbras', 'torsion', 'main') for s in 'GD']].sum(1) > .5
    for s in 'GD': a, m = c.p('avantbras' + s), c.p('main' + s); coucher(c, patron, v, f, a, m, (np.sign(patron[:, 0]) == np.sign(m[0])) & bras, fin, nom='manche ' + s)
    return v

def jambes_sages(c, patron, v, W, f, bas, bandes=None):
    v = v.copy()
    for s in 'GD': a, m = c.p('tibia' + s), c.p('pied' + s); L = np.linalg.norm(m - a); fin = ((a[1] - bas) / ((a[1] - m[1]) / L) - L) / c.e; coucher(c, patron, v, f, a, m, (np.sign(patron[:, 0]) == np.sign(m[0])) & (W[:, [I[x + s] for x in ('cuisse', 'tibia', 'pied')]].sum(1) > .5), fin, *((.160, .078) if not bandes else (bandes[0] + .15, bandes[0] + .035)), colle=bandes, nom='jambe ' + s)
    return v

def points_de(v, q):
    """Le milieu d'une facette et ceux de ses côtés : trois coins cachés sous deux poches ne la cachent pas."""
    P = v[list(q)]; return [P.mean(0)] + [(P[k - 1] + P[k]) / 2 for k in range(len(P))]

def enlever_dessous(dedans, *dessus, bord=.045, loin=.08, rentre=0):
    """Ce qu'une étoffe recouvre n'a pas à exister : on l'enlève de `dedans`, sauf près des bords de ce qui couvre, où l'œil peut se glisser. Ce qui n'existe plus ne perce pas."""
    a = arbre(*dessus); B = cKDTree(np.concatenate([x.v[np.unique(np.concatenate(ct.bords(x.f)))] for x in dessus])); cache = np.zeros(len(dedans.v), bool); n = len(dedans.v)
    def sous(q):
        p, m, _, d = a.find_nearest(Vector(q))
        if p is None or d > loin: return None
        p, m = np.array(p), np.array(m); s = (q - p) @ m
        return None if s > .012 or (abs(s) < .7 * d and d > .003) else (p, m, s)      # il dépasse pour de bon, ou bien ce n'est pas dessous
    couvert = lambda q: (lambda h: h is not None and B.query(h[0])[0] > bord)(sous(q)); vieux = dedans.v.copy()
    for i, q in enumerate(vieux):
        h = sous(q)
        if h is None: continue
        cache[i] = B.query(h[0])[0] > bord
        if rentre and h[2] > -rentre: dedans.v[i] = h[0] - h[1] * rentre
    F = [q for q in dedans.f if not all(cache[i] for i in q) or not all(couvert(x) for x in points_de(vieux, q))]; u = np.unique(np.concatenate(F)); ou = np.zeros(n, int); ou[u] = np.arange(len(u)); print('caché :', dedans.nom, len(dedans.f), '→', len(F))
    for k, x in list(vars(dedans).items()):
        if isinstance(x, np.ndarray) and len(x) == n: setattr(dedans, k, x[u])
    dedans.f = [[int(ou[i]) for i in q] for q in F]; return dedans

def bas_de(v, f, o, n=72):
    """Le bas d'une étoffe, direction par direction autour de l'axe `o` : θ → hauteur du bord."""
    b = min((np.array(q) for q in ct.bords(f) if len(q) > 24), key=lambda q: v[q, 1].min()); th = np.arctan2(v[b, 0] - o[0], v[b, 2] - o[2]); i = (th / (2 * np.pi) * n).round().astype(int) % n; y = np.array([v[b[i == k], 1].min() if (i == k).any() else np.nan for k in range(n)]); g = np.isfinite(y); y = np.interp(np.arange(n), np.nonzero(g)[0], y[g], period=n); return y, lambda t, z=None: np.interp((np.asarray(t) / (2 * np.pi) * n) % n, np.arange(n), y if z is None else z, period=n)

def aplomb(v, f, o, e, garde=3):
    """Un ourlet tombe droit : on efface ses dents, on garde sa pente et ses grands mouvements."""
    y, ou = bas_de(v, f, o); s = np.fft.rfft(y); s[garde:] = 0; s = np.fft.irfft(s, len(y)); th = np.arctan2(v[:, 0] - o[0], v[:, 2] - o[2]); d = np.clip(ou(th, s) - ou(th), -.05 * e, .05 * e) * lisse(.17 * e, .015 * e, v[:, 1] - ou(th)); v = v.copy(); v[:, 1] += d; print('ourlet : redressé de', np.abs(s - y).max().round(3)); return v

def voisins(f, n):
    """Pour lisser une étoffe : au milieu, tous les voisins ; le long d'un bord, seulement ceux du bord. Un ourlet ne remonte pas, une fente ne s'effiloche pas."""
    k = {}
    for q in f:
        for a, b in zip(q, q[1:] + q[:1]): i = (a, b) if a < b else (b, a); k[i] = k.get(i, 0) + 1
    E = np.array(list(k)); m = np.array(list(k.values())); bo = np.zeros(n, bool); bo[E[m == 1].ravel()] = True; A = np.concatenate([E, E[:, ::-1]]); s = np.concatenate([m, m]) == 1; A = A[s | ~bo[A[:, 0]]]
    return A, np.maximum(np.bincount(A[:, 0], minlength=n), 1), bo

def lisser_etoffe(v, A, N, poids, fois):
    v = np.array(v, float)
    for _ in range(fois): m = np.stack([np.bincount(A[:, 0], v[A[:, 1], k], len(v)) for k in range(v.shape[1])], 1) / N[:, None]; v = v + (m - v) * (poids * .5)[:, None]
    return v

def jupe_nette(c, v, f, W, rang, tour, fois=44):
    """Le bas d'une tunique, une fois drapé : debout, on détend les plis pincés, on écarte l'étoffe des jambes, on coupe l'ourlet droit, pan par pan. rang : 0 à la hanche, 1 à l'ourlet ; tour : la direction autour du corps."""
    e = c.e; f = [[int(i) for i in q] for q in f]; n = len(v); P = c.pose(v, W, 1, True); A, N, bo = voisins(f, n); po = lisse(.06, .34, rang); a = corps_debout(c); J = np.nonzero(rang > .04)[0]
    for tr in range(3):
        P = lisser_etoffe(P, A, N, po, max(1, fois // 3)); de = np.zeros(n); M = np.zeros_like(P)
        for i in J: p, m, _, d = a.find_nearest(Vector(P[i])); m = np.array(m); M[i] = m; de[i] = max(0., (.013 + .006 * rang[i]) * e - (P[i] - np.array(p)) @ m) if d < .12 else 0.
        M = lisser_etoffe(M, A, N, np.ones(n), 6); M /= np.maximum(np.linalg.norm(M, axis=1, keepdims=True), 1e-9); d1 = np.maximum(de, lisser_etoffe(de[:, None], A, N, np.ones(n), 8)[:, 0]); P = P + M * (d1 * lisse(.04, .16, rang))[:, None]
    r0 = .42; pans = pans_de(f, rang, n, r0)
    for q in pans:
        h = q[(rang[q] > .985) & bo[q]]
        if len(h) < 12: continue
        mi = np.arctan2(np.sin(tour[q]).mean(), np.cos(tour[q]).mean()); ferme = len(pans) == 1 and np.histogram(tour[h], 24, (-np.pi, np.pi))[0].min() > 0 and not (bo[q] & (rang[q] < .9)).any(); t = np.angle(np.exp(1j * (tour - (0 if ferme else mi)))); th, yh = t[h], P[h, 1]
        B = (lambda x: np.stack([x * 0 + 1, np.cos(x), np.sin(x), np.cos(2 * x), np.sin(2 * x)], 1)) if ferme else (lambda x, L=np.abs(th).max(): np.stack([x * 0 + 1, x / L, (x / L) ** 2], 1))
        k = np.linalg.lstsq(B(th), yh, rcond=None)[0]; k[1:] *= .45; k[0] += np.median(yh - B(th) @ k); o = np.argsort(th); X = th[o]; Y = (B(th) @ k - yh)[o]; X, i = np.unique(X.round(4), return_index=True); Y = Y[i]
        P[q, 1] += np.interp(t[q], X, Y, **(dict(period=2 * np.pi) if ferme else {})) * lisse(r0, 1., rang[q]) ** 1.5
        print('pan :', 'fermé' if ferme else 'ouvert', len(h), 'points, ourlet redressé de', np.abs(Y).max().round(3))
    P = lisser_etoffe(P, A, N, po * lisse(.80, .97, rang) * bo, 6); return c.pose(P, W, -1, True)

def corps_debout(c):
    """Le corps debout, sans les bras : ce sur quoi tombe une jupe."""
    jb = c.W[:, [I[x + z] for x in ('bras', 'avantbras', 'torsion', 'main', 'doigts', 'doigtsB', 'bouts', 'pouce', 'phalanges') if x + 'G' in I for z in 'GD']].sum(1) < .5; return arbre(Piece('x', c.pose(c.v, c.W, 1, True), [q for q in c.faces if all(jb[i] for i in q)], c.W, 1, 0))

def pans_de(f, rang, n, r0):
    """Les pans d'une jupe fendue, comptés sous le départ des fentes."""
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    g = np.array([q for q in f if min(rang[i] for i in q) > r0]); a = np.concatenate([g[:, k] for k in range(g.shape[1])]); b = np.concatenate([g[:, (k + 1) % g.shape[1]] for k in range(g.shape[1])]); _, qui = connected_components(coo_matrix((np.ones(len(a)), (a, b)), (n, n)), directed=False); return [np.nonzero(qui == k)[0] for k in np.unique(qui[np.unique(g)])]

def jupe_tombee(c, v, f, W, patron, rang, ample=.045, plis=.012, graine=1, prise=.26):
    """La jupe d'une tunique : elle tombe d'aplomb du plus large des hanches, s'évase un peu, et fait des plis verticaux de plus en plus creux vers l'ourlet. Debout, puis rendue au patron."""
    from scipy.spatial import ConvexHull; from scipy.ndimage import gaussian_filter
    e = c.e; f = [[int(i) for i in q] for q in f]; n = len(v); P = c.pose(v, W, 1, True); A, N, bo = voisins(f, n); a = corps_debout(c); o = c.p('bassin'); h = np.random.RandomState(graine).rand(12) * 2 * np.pi; J = rang > 1e-3; y = patron[:, 1]; ph = np.arctan2(patron[:, 0], patron[:, 2] - o[2]); NA, NY = 180, 48; TH = np.arange(NA) / NA * 2 * np.pi; YS = np.linspace(y[J].max() + .02 * e, y[J].min() - .02 * e, NY); D = np.stack([np.sin(TH), np.cos(TH)], 1); R = np.zeros((NY, NA)); dy = YS[0] - YS[1]
    for j, yy in enumerate(YS):
        L = np.array([np.nan if q is None else .55 - q for q in (a.ray_cast(Vector((s_ * .55, yy, o[2] + k_ * .55)), Vector((-s_, 0, -k_)), .53)[3] for s_, k_ in D)]); g = np.isfinite(L); H = ConvexHull(D[g] * L[g, None]).equations; m = D @ H[:, :2].T; hu = np.where(m > 1e-6, -H[:, 2] / np.maximum(m, 1e-6), 9).min(1) + (.012 + .010 * j / NY) * e
        R[j] = hu if j == 0 else np.maximum(hu, R[j - 1] - .10 * dy)
    R = gaussian_filter(np.pad(np.pad(R, ((0, 0), (12, 12)), mode='wrap'), ((6, 6), (0, 0)), mode='edge'), (1.5, 2.5))[6:-6, 12:-12]
    pans = pans_de(f, rang, n, .30); S_ = lisser_etoffe(np.stack([np.sin(ph), np.cos(ph)], 1), A, N, lisse(.0, .12, rang) * ~(np.asarray(bo, bool) & (rang < .97)), 40); ph = np.where(J, np.arctan2(S_[:, 0], S_[:, 1]), ph)      # les mailles serrées au creux des fesses se répartissent autour
    i = (ph % (2 * np.pi)) / (2 * np.pi) * NA; i0 = np.floor(i).astype(int) % NA; i1 = (i0 + 1) % NA; u = i - np.floor(i); k = np.clip((YS[0] - y) / dy, 0, NY - 1.001); k0 = k.astype(int); w = k - k0; Rv = (R[k0, i0] * (1 - u) + R[k0, i1] * u) * (1 - w) + (R[k0 + 1, i0] * (1 - u) + R[k0 + 1, i1] * u) * w
    p1 = np.sin(9 * ph + h[0] + .9 * np.sin(2 * ph + h[1]) + .5 * rang * np.sin(5 * ph + h[2])); p2 = np.sin(15 * ph + h[3] + .8 * np.sin(3 * ph + h[4]) - .4 * rang); p3 = np.sin(23 * ph + h[5] + 1.2 * np.sin(2 * ph + h[6])); mo = .70 + .30 * np.sin(4 * ph + h[7]); pli = mo * (.56 * p1 + .30 * p2 + .14 * p3); pli = pli - .22 * (1 - pli * pli)
    Rv = Rv + (ample * rang ** 1.4 + plis * rang ** 1.1 * (pli + .35)) * e; yv = y + (.004 * np.sin(3 * ph + h[8]) - .005 * pli) * e * rang ** 2; ph2 = ph.copy()
    if len(pans) > 1:                                    # les fentes s'entrouvrent : chaque pan recule un peu de son bord
        for q in pans: mi = np.arctan2(np.sin(ph[q]).mean(), np.cos(ph[q]).mean()); t = np.angle(np.exp(1j * (ph[q] - mi))); L = np.abs(t).max(); ph2[q] -= np.sign(t) * .030 * lisse(.30, 1., rang[q]) * np.exp(-((L - np.abs(t)) / .30) ** 2)
    T_ = np.stack([o[0] + np.sin(ph2) * Rv, yv, o[2] + np.cos(ph2) * Rv], 1); w = lisse(.0, prise, rang)[:, None]; P = P * (1 - w) + T_ * w; P = lisser_etoffe(P, A, N, lisse(.0, .05, rang) * lisse(.60, .34, rang), 16)
    for tr in range(2):
        de = np.zeros(n); M = np.zeros_like(P)
        for i in np.nonzero((rang > .02) & (rang < .36))[0]: p, m, _, d = a.find_nearest(Vector(P[i])); m = np.array(m); r_ = (P[i] - o) * [1, 0, 1]; k_ = r_ @ m / max(np.linalg.norm(r_), 1e-6); M[i] = m; de[i] = max(0., .0095 * e - (P[i] - np.array(p)) @ m) * lisse(.36, .26, rang[i]) * lisse(.35, .75, k_) if d < .06 else 0.
        P = P + lisser_etoffe(M * np.maximum(de, lisser_etoffe(de[:, None], A, N, np.ones(n), 6)[:, 0])[:, None], A, N, np.ones(n), 2)
    print('jupe tombée :', int(J.sum()), 'sommets,', len(pans), 'pans, poussée', (de.max() * 1000).round(1), 'mm'); return c.pose(P, W, -1, True)

def ourlet_court(c, v, f, W, patron, tombe):
    """Une chemise ou une vareuse qui s'arrête aux hanches : sous la taille, elle tombe comme une jupe courte, et son ourlet est d'aplomb."""
    e = c.e; o = c.p('bassin'); an = np.arctan2(patron[:, 0] - o[0], patron[:, 2] - o[2]); B = min((np.array(q) for q in ct.bords(f) if len(q) > 24), key=lambda q: patron[q, 1].mean()); k = B[np.argsort(an[B])]; yh = np.interp(an, an[k], patron[k, 1], period=2 * np.pi); b = np.median(patron[k, 1]); y0 = b + .24 * e
    br = W[:, [I[x + s] for x in ('bras', 'avantbras', 'torsion', 'main') for s in 'GD']].sum(1); rang = np.clip((y0 - patron[:, 1]) / np.maximum(y0 - yh, .04), 0, 1) * (br < .15); rang[B] = 1; p2 = patron.copy(); p2[:, 1] = np.where(rang > 0, y0 - rang * (y0 - b), patron[:, 1])
    return jupe_tombee(c, v, f, W, p2, rang, *tombe, graine=7, prise=.80)

def haut(c, corps, couleur, jeu=(.014, .016), bas=None, evase=(.30, .55), col=.035, poignet=-.015, fentes=True, images=40, cintre=None, matiere=TISSU, tris=9000, masse=.3, flexion=.12, dessous=0., plis=1.0, ample=.045, niveau=2, devant=None, dos=None, serre_col=.010, manches=None, ondes=11, raideur=14, echancre=0., lissage=44, tombe=None):
    """Tunique, manteau, chemise : du col au bas `bas` (hauteur en mètres), manches longues. cintre=(hauteur, serrage).
       fentes : ouvertures sur les côtés sous la hanche ; devant, dos : hauteur sous laquelle l'étoffe est ouverte au milieu ; manches : part de l'avant-bras couverte."""
    v, P, W, e = c.v, c.P, c.W, c.e; hanche = c.p('cuisseG')[1] - .02 * e; cou = c.p('cou')
    garder = (v[:, 1] > hanche) & ~((np.abs(v[:, 0]) < .12 * e) & (v[:, 1] > cou[1] + col * e)); bout_ = np.zeros(len(v), bool)
    for s in 'GD':
        a, m = c.p('avantbras' + s), c.p('main' + s); L = np.linalg.norm(m - a); d = (m - a) / L; l = L + poignet * e if manches is None else L * manches; cote = np.sign(v[:, 0]) == np.sign(m[0])
        garder &= ~(((v - a) @ d > l) & cote); bout_ |= ((v - a) @ d > l - .030 * e) & cote
    u, f = ct.sous_maillage(v, c.tights, garder); w = v[u].copy(); n = ct.normales(w, f); Wu = W[u]; bout_ = bout_[u]
    bras = Wu[:, [I[x + s] for x in ('bras', 'avantbras', 'torsion', 'main') for s in 'GD']].sum(1)
    serre_ = np.zeros(len(w))
    for s in 'GD': a, m = c.p('avantbras' + s), c.p('main' + s); L = np.linalg.norm(m - a); d = (m - a) / L; l = L + poignet * e if manches is None else L * manches; q = (w - a) @ d; serre_ = np.maximum(serre_, lisse(l - .11 * e, l - .012 * e, q) * (np.sign(w[:, 0]) == np.sign(m[0])) * (bras > .5))
    w += n * ((jeu[0] + dessous + jeu[1] * bras) * (1 - serre_) + .0075 * serre_)[:, None] * e      # la manche finit serrée au poignet
    if cintre:                                           # ceinture : on serre l'anneau, il sera épinglé
        yc, fort = cintre; k = np.exp(-((w[:, 1] - yc) / (.05 * e)) ** 2) * (1 - bras); w[:, [0, 2]] -= n[:, [0, 2]] * (k * fort)[:, None]
    bo = [l for l in ct.bords(f) if len(l) > 20]; B = min(bo, key=lambda l: w[l, 1].mean()); souple = list(np.zeros(len(w)))
    V, Q, F = [*w], [*Wu], [list(q) for q in f]
    if bas is not None and bas < hanche - .03:
        c0 = w[B].mean(0); N = max(3, int(round((c0[1] - bas) / (.045 * e)))); prec = list(B); prec2 = list(B); x = w[B, 0]; g, d_ = int(np.argmax(x)), int(np.argmin(x)); M = len(B)
        for k in range(1, N + 1):
            r = k / N; yk = c0[1] + (bas - c0[1]) * r; l, l2 = [], []
            for z, i in enumerate(B):
                q = w[i] - c0; p = np.array([c0[0] + q[0] * (1 + evase[0] * r), yk + q[1] * (1 - r), c0[2] + q[2] * (1 + evase[1] * r)])
                p[[0, 2]] += q[[0, 2]] / max(np.linalg.norm(q[[0, 2]]), 1e-6) * .012 * plis * r * np.sin(z / M * 2 * np.pi * ondes) * e
                a = np.zeros(len(sq.OS)); t = lisse(-.09 * e, .09 * e, p[0]); j = .97 * min(1, r * 2.2); a[I['cuisseG']] = j * t; a[I['cuisseD']] = j * (1 - t); a[0] = 1 - j
                l.append(len(V)); V.append(p); Q.append(a); souple.append(r * r)
                if fentes and z in (g, d_) and k > 1: l2.append(len(V)); V.append(p.copy()); Q.append(a); souple.append(r * r)
                else: l2.append(l[-1])
            for a in range(M):
                b = (a + 1) % M; F.append([prec[b], prec2[a], l2[a], l[b]])
            prec, prec2 = l, l2
    w, Q, souple = np.array(V), np.array(Q), np.array(souple); jupe_ = bas is not None and bas < hanche - .03
    for lim, sens in ((devant, 1), (dos, -1)):           # une fente au milieu : les sommets de l'axe sont dédoublés
        if lim is None: continue
        ax = (np.abs(w[:, 0]) < .002) & (w[:, 2] * sens > c0[2] * sens if bas is not None else w[:, 2] * sens > 0) & (w[:, 1] < lim); ou = {}
        for i in np.nonzero(ax)[0]: ou[int(i)] = len(w) + len(ou)
        L = list(ou); w = np.concatenate([w, w[L]]); Q = np.concatenate([Q, Q[L]]); souple = np.concatenate([souple, souple[L]]); bout_ = np.concatenate([bout_, np.zeros(len(w) - len(bout_), bool)]) if len(bout_) < len(w) else bout_
        for q in F:
            if w[q][:, 0].mean() < 0:
                for z, i in enumerate(q):
                    if i in ou: q[z] = ou[i]
        if echancre and sens > 0:                        # les pans s'écartent : on voit marcher les jambes
            dehors = np.array([w[q][:, 0].mean() for q in F]); cote = np.sign(w[:, 0]); cote[L] = 1; cote[[ou[i] for i in L]] = -1; ph = np.arctan2(np.abs(w[:, 0]), w[:, 2] - c0[2]); r_ = np.clip((lim - w[:, 1]) / (lim - bas), 0, 1); th = echancre * r_ ** .8 * np.exp(-(ph / .95) ** 2) * cote * (w[:, 1] < lim) * (np.abs(w[:, 0]) < .35 * e)
            x0, z0 = w[:, 0].copy(), w[:, 2] - c0[2]; w[:, 0] = x0 * np.cos(th) + z0 * np.sin(th); w[:, 2] = c0[2] + z0 * np.cos(th) - x0 * np.sin(th)
        for i in L: k = .22 * souple[i]; Q[i] = Q[i] * (1 - k); Q[i][I['cuisseG']] += k; k2 = ou[i]; Q[k2] = Q[k2] * (1 - k); Q[k2][I['cuisseD']] += k
    bout_ = np.concatenate([bout_, np.zeros(len(w) - len(bout_), bool)]); brasT = np.concatenate([bras, np.zeros(len(w) - len(bras))])
    fixe = ((w[:, 1] > cou[1] + serre_col * e) & (np.abs(w[:, 0]) < .12 * e)).astype(float); fixe[bout_] = .85
    if cintre: fixe[(np.abs(w[:, 1] - cintre[0]) < .022 * e) & (brasT < .2)] = .96
    tour_ = np.arctan2(w[:, 0] - c.p('bassin')[0], w[:, 2] - c.p('bassin')[2]); kv, kf, kW, x = ct.subdiviser(w, F, Q, dict(fixe=fixe, souple=souple, tour_c=(np.cos(tour_) + 1) / 2, tour_s=(np.sin(tour_) + 1) / 2), niveau)
    patron = kv; kv = ct.draper(kv, kf, kW, x, c.sans_mains(), c.pose, images, masse=masse, flexion=flexion, ample=ample, raideur=raideur)
    if manches is None: kv = manches_sages(c, patron, kv, kW, kf, poignet)
    if dos is None: kv = ct.adoucir_maille(kv, kf, np.exp(-(kv[:, 0] / (.030 * e)) ** 2) * (kv[:, 2] < c.p('bassin')[2]) * lisse(c.p('ventre')[1] - .03 * e, c.p('ventre')[1] - .09 * e, kv[:, 1]), 40)      # entre les fesses, l'étoffe passe tout droit
    if jupe_ and devant is None and dos is None: kv = jupe_tombee(c, kv, kf, kW, patron, np.sqrt(np.clip(x['souple'], 0, 1)), *(tombe or (.050, .021)), graine=int(abs(bas) * 1000) % 97)
    elif jupe_: kv = jupe_nette(c, kv, kf, kW, np.sqrt(np.clip(x['souple'], 0, 1)), np.arctan2(x['tour_s'] * 2 - 1, x['tour_c'] * 2 - 1), fois=lissage)
    if jupe_ and devant is None: A_, N_, _ = voisins([[int(i) for i in q] for q in kf], len(kv)); br_ = kW[:, [I[x + s] for x in ('bras', 'avantbras') for s in 'GD']].sum(1); kv = c.pose(lisser_etoffe(c.pose(kv, kW, 1, True), A_, N_, lisse(.25, .05, br_) * lisse(c.p('poitrine')[1] + .02 * e, c.p('poitrine')[1] - .06 * e, patron[:, 1]) * lisse(.10, .0, np.sqrt(np.clip(x['souple'], 0, 1))), 26 if cintre else 12), kW, -1, True)      # à la taille, les plis pincés se détendent
    if dos is None: kv = ct.adoucir_maille(kv, kf, np.exp(-(kv[:, 0] / (.016 * e)) ** 2) * (kv[:, 2] < c.p('dos')[2]) * lisse(cou[1] + .02 * e, cou[1] - .05 * e, kv[:, 1]), 16)      # la gouttière du dos ne pince pas l'étoffe
    court_ = tombe is not None and not jupe_ and devant is None and dos is None
    if court_: kv = ourlet_court(c, kv, kf, kW, patron, tombe)
    if bas is not None and devant is None and dos is None and not jupe_ and not court_:
        kv = aplomb(kv, kf, c.p('bassin'), e); ou = bas_de(kv, kf, c.p('bassin'))[1]; o = c.p('bassin'); kv = ct.adoucir_maille(kv, kf, lisse(.045 * e, .004 * e, kv[:, 1] - ou(np.arctan2(kv[:, 0] - o[0], kv[:, 2] - o[2]))) * (.5 if evase[0] > .2 else 1.), 26); kv = aplomb(kv, kf, o, e)
    p = Piece('haut', kv, kf, kW, couleur, matiere, x['souple'] * (.78 if jupe_ else 1.)); p = simplifier(p, tris, True); p.dense = (kv, kf, kW); return p

def pantalon(c, corps, couleur, ample=.030, serre=.004, bas=None, images=34, tris=4200, matiere=TISSU, plus=.045, niveau=2, genou=.36, haut_=.10, bandes=None):
    """Du haut des hanches à la cheville ; ample aux cuisses, serré en bas (shalwar) ou droit. plus : étoffe en trop, qui fait les plis ; bandes=(hauteur, épaisseur) : le bas est tenu contre la jambe."""
    v, e = c.v, c.e; hanche = c.p('cuisseG')[1] + haut_ * e; chev = c.p('piedG')[1] + .045 * e if bas is None else bas
    garder = (v[:, 1] < hanche) & (v[:, 1] > chev - .02 * e) & (np.abs(v[:, 0]) < .36 * e); u, f = ct.sous_maillage(v, c.tights, garder); w = v[u].copy(); n = ct.normales(w, f)
    t = (w[:, 1] - chev) / (hanche - chev); g = ample * (.25 * lisse(1, .8, t) + .75 * np.exp(-((t - genou) / .20) ** 2)) * lisse(0, .10, t) + serre;      # large au genou, discret sous la tunique
    w += n * (g * e)[:, None]; fixe = ((t > .93) | (t < .035)).astype(float); kv, kf, kW, x = ct.subdiviser(w, f, c.W[u], dict(fixe=fixe), niveau)
    patron = kv; kv = ct.draper(kv, kf, kW, x, c.sans_mains(), c.pose, images, masse=.35, flexion=.15, ample=plus); kv = jambes_sages(c, patron, kv, kW, kf, chev - .012 * e, bandes)
    return simplifier(Piece('pantalon', kv, kf, kW, couleur, matiere, .0), tris, True)

def sous(dedans, dessus, marge=.007, jusque=None, plus=.045, sur_=.28):
    """Rentre une étoffe sous une autre : aucun point de `dedans` ne dépasse `dessus`."""
    a = arbre(dessus); v = dedans.v
    for i in range(len(v)):
        if jusque is not None and v[i, 1] < jusque: continue
        p, n, _, d = a.find_nearest(Vector(v[i])); m = marge + (0 if jusque is None else plus * min(1, (v[i, 1] - jusque) / sur_))
        if p is None or d > .12: continue
        p, n = np.array(p), np.array(n); s = (v[i] - p) @ n
        if s > -m: v[i] = p - n * m
    return dedans

def encolure(v, f, n, m, *dessous, marge=.009, rangs=7, garde=5):
    """Le haut d'une couverture jetée sur les épaules : les derniers rangs (n directions, m rangs) suivent une courbe souple, sans dents, partout au-dessus de ce qu'ils couvrent."""
    a = arbre(*dessous); R = np.array(v, float).reshape(n, m, 3); w = lisse(m - rangs - 1, m - 2.5, np.arange(m))[None, :, None]
    def net(X): s = np.fft.rfft(X, axis=0); s[garde:] = 0; return np.fft.irfft(s, n, axis=0)
    for _ in range(5):
        R = R * (1 - w) + net(R) * w; d = np.zeros((n, m)); N = np.zeros_like(R)
        for i in range(n):
            for k in range(m - rangs - 1, m): p, q, _, _ = a.find_nearest(Vector(R[i, k])); q = np.array(q); N[i, k] = q; d[i, k] = max(0, marge - (R[i, k] - np.array(p)) @ q)
        h = np.max([np.roll(d, s, 0) for s in range(-7, 8)], 0)
        for _ in range(10): h = h * .5 + .25 * (np.roll(h, 1, 0) + np.roll(h, -1, 0))
        N = net(N); R = R + N / np.maximum(np.linalg.norm(N, axis=2, keepdims=True), 1e-6) * h[..., None] * (d.max() > 1e-4)
    return R.reshape(-1, 3)

def couvrir(v, f, W, marge, *dessous):
    """Pose une étoffe par-dessus d'autres pour de bon : elle s'écarte de ce qu'elle recouvre, et ce qu'elle recouvre se rentre et prend ses poids, pour bouger avec elle."""
    a = arbre(*dessous); A = [set() for _ in v]
    for q in f:
        for i, k in enumerate(q): A[k] |= {q[i - 1], q[(i + 1) % len(q)]}
    A = [list(x) for x in A]; v = np.array(v, float)
    for tour in range(8):
        d = np.zeros(len(v)); N = np.zeros_like(v)
        for i in range(len(v)): p, n, _, _ = a.find_nearest(Vector(v[i])); n = np.array(n); N[i] = n; d[i] = max(0, marge - (v[i] - np.array(p)) @ n)
        if d.max() < 1e-4: break
        for _ in range(2): d = np.maximum(d, .5 * np.array([d[x].mean() for x in A]))      # le pli suit, sans marche
        v += N * d[:, None]
    dehors = Piece('x', v, f, W, 1, 0); b = arbre(dehors); bo = v[np.unique(np.concatenate(ct.bords(f)))]; bord = cKDTree(bo)
    for x in dessous:
        if x.nom == 'x': continue
        cache = np.zeros(len(x.v), bool)
        for i in range(len(x.v)):
            p, n, _, d = b.find_nearest(Vector(x.v[i]))
            if p is None or d > .09: continue
            p, n = np.array(p), np.array(n); e = x.v[i] - p; s = e @ n
            if abs(s) < .8 * d: continue                     # au-delà de l'ourlet : visible, on n'y touche pas
            l = bord.query(p)[0]; t = min(1, l / .035); m = marge * (.35 + .65 * t); cache[i] = l > .055
            if s > -m: x.v[i] = p - n * m
            x.W[i] = x.W[i] * (1 - t) + poids_proches(p[None], dehors)[0] * t
        f_ = [q for q in x.f if not all(cache[i] for i in q)]; u = np.unique(np.concatenate(f_)); ou = np.zeros(len(x.v), int); ou[u] = np.arange(len(u)); n = len(x.v)      # ce que personne ne verra jamais n'existe plus : rien ne peut percer
        for k, a_ in list(vars(x).items()):
            if isinstance(a_, np.ndarray) and len(a_) == n: setattr(x, k, a_[u])
        x.f = [[int(ou[i]) for i in q] for q in f_]
    return v

def rentrer(dedans, dessus, marge=.007, pente=.45, loin=.10, bord=.020, fuite=.55):
    """Un pantalon sous une veste : dessous, il s'éloigne d'autant plus qu'il monte (ses grandes facettes couperaient les plis) ; passé l'ourlet, il part du bord et ne s'évase que peu à peu. Ce que personne ne verra n'existe plus."""
    a = arbre(dessus); v = dedans.v.copy(); g = np.zeros(len(v)); B = cKDTree(dessus.v[np.unique(np.concatenate(ct.bords(dessus.f)))])
    for i, q in enumerate(dedans.v):
        p, m, _, d = a.find_nearest(Vector(q))
        if p is None or d > loin: continue
        p, m = np.array(p), np.array(m); s = (q - p) @ m; t = p[1] - q[1]
        if abs(s) >= .7 * d or d < .003: lim = -marge - min(.024, fuite * B.query(p)[0])
        elif t > .5 * d: lim = -marge + pente * t
        else: continue
        g[i] = lisse(loin, loin * .6, t)
        if s > lim: v[i] = q - m * (s - lim)
    v = ct.adoucir_maille(v, dedans.f, g * .8, 2)
    if dedans.n is not None: k = np.clip(np.linalg.norm(dedans.v - v, axis=1) / .004, 0, 1)[:, None]; n = dedans.n * (1 - k) + ct.normales(v, dedans.f) * k; dedans.n = n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
    dedans.v = v; return enlever_dessous(dedans, dessus, bord=bord, rentre=marge)

def par_dessus(p, dessous, haut_, marge=.006, bord=.040):
    """Une veste sur un pantalon : sous la hauteur `haut_`, elle s'écarte de ce qu'elle recouvre ; ce qui reste dessous se rentre, et ce que personne ne verra n'existe plus."""
    a = arbre(dessous); A = [set() for _ in p.v]; v = p.v.copy()
    for q in p.f:
        for i, k in enumerate(q): A[k] |= {q[i - 1], q[(i + 1) % len(q)]}
    A = [list(x) for x in A]; z = np.nonzero((v[:, 1] < haut_) & (p.W[:, [I[x + s] for x in ('bras', 'avantbras', 'torsion', 'main') for s in 'GD']].sum(1) < .3))[0]
    for tour in range(8):
        d = np.zeros(len(v)); N = np.zeros_like(v)
        for i in z:
            q, n, _, D = a.find_nearest(Vector(v[i]))
            if q is None or D > .08: continue
            N[i] = n; s = (v[i] - np.array(q)) @ N[i]
            if abs(s) > .8 * D or D < .003: d[i] = max(0, marge - s)
        if d.max() < 1e-4: break
        for _ in range(2): d = np.maximum(d, .5 * np.array([d[x].mean() for x in A]))      # le pli suit, sans marche
        v += N * d[:, None]
    print('écarté :', p.nom, 'de', np.linalg.norm(v - p.v, axis=1).max().round(3))
    if p.n is not None: g = np.clip(np.linalg.norm(p.v - v, axis=1) / .004, 0, 1)[:, None]; n = p.n * (1 - g) + ct.normales(v, p.f) * g; p.n = n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
    p.v = v; enlever_dessous(dessous, p, bord=bord, rentre=marge); return p

def bottes(c, couleur, haut_=.30, epais=.009, tris=1300, semelle='#1a100a'):
    v, e = c.v, c.e; u, f = ct.sous_maillage(v, c.tights, (v[:, 1] < haut_ * e) & (np.abs(v[:, 0]) < .42 * e)); w = v[u].copy()
    for _ in range(3):                                   # efface les orteils
        A = [set() for _ in w]
        for q in f:
            for a, b in zip(q, q[1:] + q[:1]): A[a].add(b); A[b].add(a)
        bas = w[:, 1] < .10 * e; m = np.array([w[list(a)].mean(0) if a else w[i] for i, a in enumerate(A)]); w[bas] = w[bas] * .4 + m[bas] * .6
    n = ct.normales(w, f); w += n * epais * e; w[:, 1] = np.maximum(w[:, 1], -.012 * e); bord = w[:, 1] < .012 * e; w[bord, 1] = -.012 * e
    w[bord, 0] += n[bord, 0] * .004 * e; w[bord, 2] += n[bord, 2] * .004 * e
    haut2 = w[:, 1] > (haut_ - .03) * e; w[haut2] += n[haut2] * .004 * e
    col = np.where(bord[:, None], hx(semelle), hx(couleur) if isinstance(couleur, str) else couleur) * (0.82 + .36 * bruit(w, 38)[:, None])
    return simplifier(Piece('bottes', w, f, c.W[u], col, CUIR), tris)

def anneau(bvh, centre, normale, avant, hauteur, epais, n=56, ecart=.004, rang=3, decale=None, portee=.55, dedans=False, tendu=0., creux=0.):
    """Bande plaquée sur la surface : boucle dans le plan (centre, normale). Rend sommets et faces d'une bande épaisse."""
    normale = normale / np.linalg.norm(normale); a = avant - normale * (avant @ normale); a /= np.linalg.norm(a); b = np.cross(normale, a)
    V, F = [], []; R_ = rang; G = np.full((n, R_), np.nan)
    if dedans:                                           # d'abord les vraies mesures ; ce qui manque se déduit des voisines
        for i in range(n):
            t = 2 * np.pi * i / n; d = a * np.cos(t) + b * np.sin(t)
            for k in range(R_):
                o = centre + normale * (k / (R_ - 1) - .5) * hauteur; p = bvh.ray_cast(Vector(o), Vector(d), portee)[0]
                if p is not None: G[i, k] = np.dot(np.array(p) - o, d)
        if np.isfinite(G).any():
            me = np.nanmedian(G); G[(G > me * 1.75) | (G < me * .45)] = np.nan; K_ = np.arange(R_)
            for i in range(n):
                g = np.isfinite(G[i])
                if g.any(): G[i] = np.interp(K_, K_[g], G[i, g])
            g = np.isfinite(G[:, 0]); I_ = np.arange(n)
            if not g.all(): J_ = np.concatenate([I_[g] - n, I_[g], I_[g] + n]); G = np.stack([np.interp(I_, J_, np.tile(G[g, k], 3)) for k in K_], 1)
            for _ in range(2): G = G * .5 + .25 * (np.roll(G, 1, 0) + np.roll(G, -1, 0))
    if tendu:                                            # du cuir tiré : il suit l'enveloppe de la section et passe au-dessus des plis, d'au plus `tendu` mètres
        from scipy.spatial import ConvexHull
        al = 2 * np.pi * np.arange(n) / n; D = np.stack([np.cos(al), np.sin(al)], 1); K_ = np.arange(R_)
        for i in range(n):
            d = a * D[i, 0] + b * D[i, 1]
            for k in range(R_):
                if np.isfinite(G[i, k]): continue
                o = centre + normale * (k / (R_ - 1) - .5) * hauteur; p = bvh.ray_cast(Vector(o + d * portee), Vector(-d))[0]
                if p is not None: G[i, k] = np.dot(np.array(p) - o, d)
        me = np.nanmedian(G); G[(G > me * 2.2) | (G < me * .3)] = np.nan; bon = [k for k in K_ if np.isfinite(G[:, k]).sum() > n // 3]
        for k in K_:
            if k not in bon: G[:, k] = G[:, min(bon, key=lambda q: abs(q - k))]      # au-delà du bord de l'étoffe : comme la rangée d'à côté
        for k in K_: g = np.isfinite(G[:, k]); J_ = np.nonzero(g)[0]; G[:, k] = np.interp(np.arange(n), np.concatenate([J_ - n, J_, J_ + n]), np.tile(G[g, k], 3))
        T_ = np.zeros_like(G)
        for k in K_:
            q = ConvexHull(D * G[:, k:k + 1]).equations; m_ = D @ q[:, :2].T; T_[:, k] = np.where(m_ > 1e-6, -q[:, 2] / np.maximum(m_, 1e-6), 9).min(1)
        T_ = np.minimum(T_, G + tendu); x = K_ - K_.mean(); L_ = T_.mean(1, keepdims=True) + (T_ @ x)[:, None] / (x @ x) * x; L_ += np.maximum(0, (T_ - L_).max(1, keepdims=True)) * .8      # raide sur sa hauteur
        for _ in range(4): L_ = L_ * .5 + .25 * (np.roll(L_, 1, 0) + np.roll(L_, -1, 0))
        G = np.maximum(L_, G); dedans = True
    for i in range(n):
        t = 2 * np.pi * i / n; d = a * np.cos(t) + b * np.sin(t)
        for k in range(R_):
            h = (k / (R_ - 1) - .5) * hauteur; o = centre + normale * h; best = None
            p = None if dedans else bvh.ray_cast(Vector(o + d * portee), Vector(-d))[0]; r = (G[i, k] if np.isfinite(G[i, k]) else min(.16, portee * .7)) if p is None else np.dot(np.array(p) - o, d)
            r += ecart + (epais if 0 < k < R_ - 1 or R_ == 2 else epais * .55) + (0 if decale is None else decale(t, k / (R_ - 1))) - creux * abs(2 * k / (R_ - 1) - 1) ** 3      # les bords rentrent, l'étoffe s'arrondit
            V.append(o + d * r)
    for i in range(n):
        j = (i + 1) % n
        for k in range(R_ - 1): F.append([i * R_ + k, j * R_ + k, j * R_ + k + 1, i * R_ + k + 1])
    return np.array(V), F

def arbre(*pieces):
    v = np.concatenate([p.v for p in pieces]); f, d = [], 0
    for p in pieces: f += [[i + d for i in q] for q in p.f]; d += len(p.v)
    return BVHTree.FromPolygons([Vector(x) for x in v], f)

def poids_proches(v, *pieces):
    W = np.concatenate([p.W for p in pieces]); d, i = cKDTree(np.concatenate([p.v for p in pieces])).query(v, k=4); w = 1 / (d + 1e-4); w /= w.sum(1, keepdims=True)
    return (W[i] * w[..., None]).sum(1)

def ceinture(c, sur, y, couleur, hauteur=.05, boucle='#EDB83F', epais=.004, incline=0.):
    e = c.e; ctr = np.array([0, y, c.p('ventre')[2] + .02]); v, f = anneau(arbre(sur), ctr, np.array([0, 1, incline]), np.array([0, 0, 1.]), hauteur * e, epais * e, rang=4)
    out = [Piece('ceinture', v, f, poids_proches(v, sur), hx(couleur) * (.85 + .3 * bruit(v, 60)[:, None]), CUIR)]
    if boucle:
        z = v[np.abs(v[:, 0]) < .03][:, 2].max(); bv, bf = boite([0, y + incline * 0, z + .004 * e], [.034 * e, .032 * e, .005 * e]); out.append(Piece('boucle', bv, bf, 'ventre', hx(boucle), METAL))
        bv, bf = boite([0, y, z + .010 * e], [.018 * e, .016 * e, .003 * e]); out.append(Piece('boucle', bv, bf, 'ventre', hx(couleur) * .6, CUIR))
    return out

def col_droit(c, sur, couleur, haut_=.038, epais=.0035, matiere=TISSU, ecart=.006):
    """Un col : une bande autour du cou, un peu plus haute derrière."""
    e = c.e; k = c.p('cou'); corps = Piece('x', c.v, c.faces, c.W, 1, 0); v, f = anneau(arbre(corps), k + np.array([0, .012, .004]) * e, np.array([0, 1, .30]), np.array([0, 0, 1.]), haut_ * e, epais * e, n=40, ecart=ecart * e, rang=4, portee=.10 * e, dedans=True)
    return Piece('col', v, f, poids_proches(v, corps), couleur if not isinstance(couleur, str) else hx(couleur), matiere)

def sangle(c, sur, couleur, cote=1, largeur=.045, epais=.004, ecart=.004, matiere=CUIR, bas=None, n=64, rang=3, decale=None, tendu=0.):
    """Bandoulière : de l'épaule `cote` à la hanche opposée, dans un plan incliné."""
    e = c.e; ep = c.p('bras' + ('G' if cote > 0 else 'D')) * [.60, 1, 1] + [0, .03 * e, 0]; ha = np.array([-cote * .17 * e, c.p('bassin')[1] + (.10 if bas is None else bas) * e, 0]); m = (ep + ha) / 2; m[2] = c.p('dos')[2] + .03 * e
    d = ep - ha; d[2] = 0; nrm = np.cross(d, [0, 0, 1.]); nrm = nrm if nrm[1] > 0 else -nrm
    return anneau(arbre(sur), m, nrm, d, largeur * e, epais * e, n=n, ecart=ecart * e, rang=rang, decale=decale, tendu=tendu)

def boite(centre, demi, rot=None, biseau=.18):
    """Pavé aux arêtes adoucies."""
    x, y, z = demi; b = min(demi) * biseau * 2; P, F = [], []
    for sx in (-1, 1):
        for sy in (-1, 1):
            for sz in (-1, 1): P += [[sx * x, sy * (y - b), sz * (z - b)], [sx * (x - b), sy * y, sz * (z - b)], [sx * (x - b), sy * (y - b), sz * z]]
    P = np.array(P); from scipy.spatial import ConvexHull
    h = ConvexHull(P); 
    for s, q in zip(h.simplices, h.equations): a, b_, c_ = P[s]; F.append([int(i) for i in (s if np.cross(b_ - a, c_ - a) @ q[:3] > 0 else s[::-1])])
    if rot is not None: P = P @ np.asarray(rot).T
    # sommets séparés par face pour des arêtes franches
    V = P[np.array(F).ravel()] + np.asarray(centre); return V, [[3 * k, 3 * k + 1, 3 * k + 2] for k in range(len(F))]

def ruban(chemin, dehors, largeur, epais, plis=3):
    """Bande de tissu posée le long d'un chemin ; `dehors` : direction de l'extérieur à chaque point. Profil bombé, avec des plis en long."""
    n = len(chemin); K = 2 * plis + 3; V, F = [], []
    for i in range(n):
        t = chemin[min(i + 1, n - 1)] - chemin[max(i - 1, 0)]; t /= np.linalg.norm(t) + 1e-9; o = dehors[i] / np.linalg.norm(dehors[i]); w = np.cross(t, o); w /= np.linalg.norm(w)
        la = largeur[i] if np.ndim(largeur) else largeur
        for k in range(K):
            s = k / (K - 1) * 2 - 1; h = np.sqrt(max(0, 1 - s ** 4)) * epais * (1 + .32 * np.cos(s * np.pi * plis)); V.append(chemin[i] + w * s * la / 2 + o * h)
    for i in range(n - 1):
        for k in range(K - 1): F.append([i * K + k, i * K + k + 1, (i + 1) * K + k + 1, (i + 1) * K + k])
    return np.array(V), F

# ── tête, mains, pieds ──
def cadre_visage(c):
    J, e = c.j, c.e; yg, yd = J['eye.L____head'], J['eye.R____head']; T = c.v[np.unique(c.b.faces['body'][:, :4])]; f = T[(np.abs(T[:, 0]) < .012 * e) & (T[:, 1] > c.p('tete')[1] - .10 * e)]
    nez = f[np.argmax(f[:, 2] - 2 * np.abs(f[:, 1] - (yg[1] - .045 * e)))]; levres = c.v[_levres(c)]
    return dict(yeux=yg[1], ecart=yg[0], nez=nez, bouche=levres.mean(0), lh=levres[:, 1].max(), lb=levres[:, 1].min(), lx=np.abs(levres[:, 0]).max(), menton=f[:, 1][f[:, 2] > nez[2] - .05 * e].min(), axe=np.array([0, 0, (T[T[:, 1] > yg[1]][:, 2].max() + T[T[:, 1] > yg[1]][:, 2].min()) / 2]))

def _levres(c):
    w = np.zeros(len(c.v))
    for b in ('oris02', 'oris01', 'oris05', 'oris06', 'oris03.L', 'oris03.R', 'oris04.L', 'oris04.R', 'oris06.L', 'oris06.R', 'oris07.L', 'oris07.R'):
        if b in c.b.poids: i, x = c.b.poids[b]; w[i] += x
    corps = np.zeros(len(c.v), bool); corps[np.unique(c.b.faces['body'][:, :4])] = True
    return np.nonzero((w > .82) & corps)[0]

def uv_tete(p, F):
    """Cylindre autour de la tête : le visage prend les trois quarts de la largeur."""
    t = np.arctan2(p[:, 0], p[:, 2] - F['axe'][2]); a = np.abs(t) / (np.pi / 2); g = np.where(a < 1, .375 * a, .375 + .125 * (a - 1))
    return np.stack([.5 + np.sign(t) * g, (p[:, 1] - (F['menton'] - .12 * F['e'])) / (.40 * F['e'])], 1)

def sous_menton(x, y, z, F):
    """Le cou est en retrait du menton : la barbe s'arrête à la mâchoire."""
    e = F['e']; return np.where(y < F['menton'] + .012 * e, lisse(-.046 * e, -.026 * e, z - (F['nez'][2] - .018 * e) + .55 * np.abs(x)), 1.)

def barbe_densite(x, y, F, style):
    """Où pousse la barbe : 0 à 1, en coordonnées du visage (x de côté, y de haut), mètres."""
    e = F['e']; ax = np.abs(x) / e; yb = (y - F['bouche'][1]) / e
    joue = np.interp(ax, [0, .022, .036, .052, .066, .08], [-.006, -.004, .004, .022, .046, .060]) + style.get('joue', 0)
    b = lisse(.078, .070, ax) * lisse(joue + .008, joue - .010, yb) * lisse(F['menton'] / e - F['bouche'][1] / e - .038, F['menton'] / e - F['bouche'][1] / e - .014, yb)
    lev = (ax / .029) ** 2 + ((yb + .003) / .0125) ** 2; b = b * lisse(.75, 1.25, lev)
    mou = np.interp(ax, [0, .012, .030, .040], [.0165, .0165, .010, .001]); m = lisse(mou + .003, mou - .002, yb) * lisse(np.interp(ax, [0, .024, .040], [.0045, .0025, -.012]) - .002, np.interp(ax, [0, .024, .040], [.0045, .0025, -.012]) + .002, yb) * lisse(.044, .036, ax)
    return np.clip(b * style.get('barbe', 1), 0, 1), np.clip(m * style.get('moustache', 1), 0, 1)

def tete(c, peau, style, tris=6500, col=.030):
    """Visage, cou, oreilles. Renvoie la pièce et le cadre du visage."""
    v, e = c.v, c.e; F = cadre_visage(c); F['e'] = e; cou = c.p('cou')[1]
    g = (v[:, 1] > cou - col * e) & (np.abs(v[:, 0]) < .13 * e); u, f = ct.sous_maillage(v, np.array([q + [q[-1]] * (4 - len(q)) for q in c.faces]), g); w = v[u]
    p = Piece('tete', w, f, c.W[u], 1., PEAU, uv=None)
    p = simplifier(p, tris); p.uv = uv_tete(p.v, F); p.k[:] = 1; return p, F      # couche 1 : la couleur vient de l'image

def poils(p, F, c, style, couleur, couches=5):
    """Barbe : la peau du visage recopiée en couches de plus en plus écartées, percées par le shader."""
    x, y, z = p.v.T; b, m = barbe_densite(x, y, F, style); av = z > F['axe'][2] - .015 * F['e']; b = b * av * sous_menton(x, y, z, F); m = m * av; d = np.maximum(b, m); n = ct.normales(p.v, p.f); e = F['e']; out = []
    garde = d > .02; f = [t for q in p.f for t in ([list(q)] if len(q) < 4 else [[q[0], q[1], q[2]], [q[0], q[2], q[3]]]) if garde[t].any()]
    if not f: return out
    u = np.unique(np.concatenate(f)); r = -np.ones(len(p.v), int); r[u] = np.arange(len(u)); f = [[int(r[i]) for i in q] for q in f]
    bas = lisse(F['bouche'][1], F['menton'], y[u]); L = (style.get('long', .010) * b[u] * (1 + style.get('menton', 1.) * bas) + style.get('mlong', .008) * m[u]) * e
    touffu = 1 + 1.1 * lisse(.012, .030, style.get('long', .010) * (1 + style.get('menton', 1.))); couches = round(couches * (1 + .5 * (touffu - 1)))      # une longue barbe est pleine jusqu'aux pointes
    for k in range(1, couches + 1):
        t = k / couches; q = p.v[u] + (n[u] * [1, .5, 1] + [0, -.75 * t, .12]) * (L * t)[:, None]
        out.append(Piece('barbe', q, f, p.W[u], hx(couleur) * (.55 + .75 * t), POIL, 0, couche=np.where(d[u] > .02, np.clip(t ** touffu * (1.25 - .55 * d[u] - .28 * (touffu - 1)) + 1 - lisse(.0, .13, d[u]), .02, .98), .99)))
    return out

def crocs(c, F, couleur, L=1.0, relever=1.0, n=54):
    """Moustache en crocs : des poils peignés du nez vers les pointes, qui se rejoignent et se relèvent."""
    e = F['e']; t = arbre(Piece('x', c.v, c.faces, 0, 1, 0)); al = np.random.RandomState(8); V, Q, UV, C, S = [], [], [], [], []; hc = hx(couleur); d0 = 0; y0 = F['bouche'][1]
    def sur(x, y, s): h = t.ray_cast(Vector((s * x + s * x * .6, y, F['axe'][2] + .3)), Vector(np.array([-s * x * .6, 0, -.3]) / np.hypot(x * .6, .3)))[0]; return None if h is None else np.array(h)
    for s in (1, -1):
        for i in range(n):
            u = (i + al.rand()) / n; a = u * .026; ha = al.rand(); b = L * (.050 + .012 * (1 - u) * (.5 + .5 * al.rand())); m = 9; ch = []; ec = (.0012 + .0050 * ha) * e
            for q in range(m):
                k = q / (m - 1); x = (a + .0015) * (1 - k) + b * k; y = (.0125 - .0045 * u) * (1 - k) ** 1.4 + (ha - .5) * .0085 * (1 - k) ** .8 * min(1, .4 + k * 3) - .0035 * np.sin(np.pi * min(1, k * 1.15)) + .0135 * relever * max(0, (x / L - .040) / .022) ** 1.6; h = sur(min(x, .046) * e, y0 + min(y, .012) * e, s)
                if h is None: h = np.array([s * min(x, .046) * e, y0 + y * e, ch[-1][2] if ch else F['axe'][2] + .09])
                p = np.array([s * x * e, y0 + y * e, h[2] + ec * (1 - .4 * k) + .0010 * e]); ch.append(p if x <= .046 else np.array([p[0], p[1], ch[-1][2] - .0022 * e]))
            ch = np.array(ch); la = (.0011 + .0009 * al.rand()) * e; br = .74 + .52 * al.rand(); g = al.rand()
            for q in range(m):
                k = q / (m - 1); d = ch[min(q + 1, m - 1)] - ch[max(q - 1, 0)]; d /= np.linalg.norm(d); w = np.cross(d, [0, .25, 1.]); w /= np.linalg.norm(w); w *= la * np.interp(k, [0, .15, .7, 1], [.5, 1., .8, .15])
                for z in (-1, 0, 1): V.append(ch[q] + w * z + np.array([0, 0, .0006 * e * (z == 0)])); UV.append([.02 + .90 * k, .02 + .96 * (z + 1) / 2]); C.append(hc * br * (.86 + .30 * k)); S.append(.02 + .96 * g)
            for q in range(m - 1):
                for z in range(2): f = [d0 + q * 3 + z, d0 + q * 3 + z + 1, d0 + q * 3 + z + 4, d0 + q * 3 + z + 3]; Q.append(f if s > 0 else f[::-1])
            d0 += m * 3
    V = np.array(V); n_ = ct.normales(V, Q)
    if n_[:, 2].mean() < 0: Q = [q[::-1] for q in Q]
    return [Piece('crocs', V, Q, 'tete', np.array(C), 22, 0., np.array(UV), np.array(S))]

def yeux(c, iris='#3a2212', K=14):
    out = []; e = c.e
    for s in 'LR':
        g = np.unique(c.b.faces[f'helper-{s.lower()}-eye'][:, :4]); q = c.v[g]; ctr = (q.max(0) + q.min(0)) / 2; r = (q[:, 0].max() - q[:, 0].min()) / 2 * 1.0; V = [ctr + [0, 0, r]]; C = [hx('#050302')]; F = []
        an = [(.20, '#050302'), (.205, iris), (.40, iris), (.47, '#160b05'), (.475, '#d9cfc4'), (.9, '#c9b9ac'), (1.5, '#8a6a5c')]
        for t, co in an:
            for k in range(K): a = 2 * np.pi * k / K; V.append(ctr + r * np.array([np.sin(t) * np.cos(a), np.sin(t) * np.sin(a), np.cos(t)])); C.append(hx(co))
        F += [[0, 1 + k, 1 + (k + 1) % K] for k in range(K)]
        for i in range(len(an) - 1): F += [[1 + i * K + k, 1 + (i + 1) * K + k, 1 + (i + 1) * K + (k + 1) % K, 1 + i * K + (k + 1) % K] for k in range(K)]
        out.append(Piece('oeil', V, F, 'tete', np.array(C), OEIL))
    return out

def membres(c, peau, mains=True, pieds=False, tm=1500, tp=900, **k):
    """Les mains (peintes : voir mains.py) et les pieds nus."""
    out = []; v, e = c.v, c.e; fc = np.array([q + [q[-1]] * (4 - len(q)) for q in c.faces]); rouge = hx(peau) * [1.10, .86, .80]
    if mains: import mains as mm; out += mm.mains(c, peau, tm, **k)
    if pieds:
        u, f = ct.sous_maillage(v, fc, v[:, 1] < c.p('piedG')[1] + .11 * e); bout = c.W[u][:, [I['orteilsG'], I['orteilsD']]].sum(1); out.append(simplifier(Piece('pied', v[u], f, c.W[u], hx(peau) * .95 + (rouge - hx(peau)) * bout[:, None], PEAU), tp * 2))
    return out

def cheveux(c, F, couleur, epais=.010, tris=1200, recul=.012):
    """Calotte de cheveux courts : le crâne au-dessus d'une ligne frontale, un peu épaissi."""
    v, e = c.v, c.e; T = (v[:, 1] - F['yeux']) / e; z = (v[:, 2] - F['axe'][2]) / e; ligne = np.interp(z, [-.10, -.04, .0, .03, .06, .10], [-.075, -.045, .0, .035, .062, .066]); h = T - ligne - recul; g = (h > -.05) & (np.abs(v[:, 0]) < .1 * e)
    from details import couper; u, f = ct.sous_maillage(v, np.array([q + [q[-1]] * (4 - len(q)) for q in c.faces]), g); (w, W, h), f = couper(v[u], f, c.W[u], h[u], h[u]); zz = (w[:, 2] - F['axe'][2]) / e; h = h[:, 0]; w = w + ct.normales(w, f) * (.0006 * e + epais * e * (.35 + 1.0 * bruit(w, 55)) * lisse(-.004, .024 + .038 * lisse(.0, -.045, zz), h))[:, None]      # couché sur la peau à la racine ; la nuque s'épaissit peu à peu, comme sous des ciseaux
    p = simplifier(Piece('cheveux', w, f, W, hx(couleur) * (.6 + .8 * bruit(w * [2, 1, 1], 120)[:, None]), POIL), tris); p.k = .92 * lisse(.018, .002, (p.v[:, 1] - F['yeux']) / e - np.interp((p.v[:, 2] - F['axe'][2]) / e, [-.10, -.04, .0, .03, .06, .10], [-.075, -.045, .0, .035, .062, .066]) - recul); return p
