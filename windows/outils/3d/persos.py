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

class Corps:
    def __init__(s, base, stature, details=None, **m):
        s.b = base; v = mh.modeler(base, details, **m); c = np.unique(base.faces['body'][:, :4]); s.v = v * (stature / (v[c, 1].max()))
        s.j = mh.articulations(base, s.v); s.P = sq.positions(s.j); s.W = sq.poids(base, len(s.v)); s.faces = [list(dict.fromkeys(q)) for q in base.faces['body'][:, :4]]
        s.tights = base.faces['helper-tights'][:, :4]; s.p = lambda n: s.P[I[n]]
        s.e = stature / 1.93                              # tout le reste suit la taille
    def objet(s): return ct.objet('corps', s.v, s.faces)
    def pose(s, v, W, sens=1):
        """Bras baissés, coudes souples : la pose où l'on essaie les vêtements. sens=-1 : retour au patron."""
        if not hasattr(s, 'A'):
            G_, T = [None] * len(sq.OS), np.zeros((len(sq.OS), 3)); u = lambda a, b: s.P[I[b]] - s.P[I[a]]
            for k, q in enumerate(sq.PARENT):
                n = sq.NOMS[k]; g = np.eye(3) if q < 0 else G_[q]; T[k] = s.P[k] if q < 0 else T[q] + G_[q] @ (s.P[k] - s.P[q])
                if n[:-1] in ('bras', 'avantbras'): z = 1 if n[-1] == 'G' else -1; g = sq.vers(u(n, ('avantbras' if n[:-1] == 'bras' else 'main') + n[-1]), np.array([z * .27, -1, .02] if n[:-1] == 'bras' else [z * .14, -1, .26])).as_matrix()
                G_[k] = g
            s.A = np.array(G_); s.B = np.array([T[k] - G_[k] @ s.P[k] for k in range(len(sq.OS))])
        A = np.einsum('nk,kij->nij', W, s.A); B = W @ s.B
        return np.einsum('nij,nj->ni', A, v) + B if sens > 0 else np.linalg.solve(A, (v - B)[..., None])[..., 0]
    def sans_mains(s):
        """Le corps qui porte l'étoffe pendant l'essayage : sans les mains, pour que rien ne s'y accroche."""
        m = s.W[:, [I[x + c] for x in ('main', 'doigts', 'bouts', 'pouce') for c in 'GD']].sum(1); u, f = ct.sous_maillage(s.v, np.array([q + [q[-1]] * (4 - len(q)) for q in s.faces]), m < .5); return s.v[u], f, s.W[u]
    def prises(s):
        """Dans chaque main : où passe un manche, dans quel sens, et comment les doigts se ferment (repère de l'os de la main)."""
        J, out = s.j, {}; u = lambda v: v / np.linalg.norm(v)
        for c, k in (('G', 'L'), ('D', 'R')):
            t = lambda n, b='head': J[f'finger{n}.{k}____{b}']; main = s.p('main' + c); base = (t('2-1') + t('3-1') + t('4-1') + t('5-1')) / 4; f = u(base - main); axe = u(t('2-1') - t('5-1')); bout = t('3-3', 'tail') - t('3-1'); pa = u(np.cross(axe, f)); pa = pa * np.sign(pa @ (bout - f * (bout @ f)))
            po = u(t('1-3', 'tail') - t('1-1')); out[c] = dict(p=((base - main) + pa * .026 * s.e + f * .012 * s.e).round(4).tolist(), axe=axe.round(4).tolist(), paume=pa.round(4).tolist(), plie=u(np.cross(f, pa)).round(4).tolist(), pouce=u(np.cross(po, u(pa - axe * .55))).round(4).tolist())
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
def haut(c, corps, couleur, jeu=(.014, .016), bas=None, evase=(.30, .55), col=.035, poignet=-.015, fentes=True, images=40, cintre=None, matiere=TISSU, tris=9000, masse=.3, flexion=.12, dessous=0., plis=1.0, ample=.045, niveau=2, devant=None, dos=None, serre_col=.010, manches=None, ondes=11, raideur=14, echancre=0.):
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
    w, Q, souple = np.array(V), np.array(Q), np.array(souple)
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
    kv, kf, kW, x = ct.subdiviser(w, F, Q, dict(fixe=fixe, souple=souple), niveau)
    kv = ct.draper(kv, kf, kW, x, c.sans_mains(), c.pose, images, masse=masse, flexion=flexion, ample=ample, raideur=raideur)
    if bas is not None and bas < hanche - .03: b_ = np.array(sum([l for l in ct.bords(kf)], [])); d_, _ = cKDTree(kv[b_]).query(kv); kv = ct.adoucir_maille(kv, kf, np.exp(-(d_ / (.030 * e)) ** 2) * lisse(.15, .5, x['souple']), 14)
    p = Piece('haut', kv, kf, kW, couleur, matiere, x['souple']); p.dense = (kv, kf); return simplifier(p, tris, True)

def pantalon(c, corps, couleur, ample=.030, serre=.004, bas=None, images=34, tris=4200, matiere=TISSU, plus=.045, niveau=2, genou=.36, haut_=.10):
    """Du haut des hanches à la cheville ; ample aux cuisses, serré en bas (shalwar) ou droit. plus : étoffe en trop, qui fait les plis."""
    v, e = c.v, c.e; hanche = c.p('cuisseG')[1] + haut_ * e; chev = c.p('piedG')[1] + .045 * e if bas is None else bas
    garder = (v[:, 1] < hanche) & (v[:, 1] > chev - .02 * e) & (np.abs(v[:, 0]) < .36 * e); u, f = ct.sous_maillage(v, c.tights, garder); w = v[u].copy(); n = ct.normales(w, f)
    t = (w[:, 1] - chev) / (hanche - chev); g = ample * (.25 * lisse(1, .8, t) + .75 * np.exp(-((t - genou) / .20) ** 2)) * lisse(0, .10, t) + serre;      # large au genou, discret sous la tunique
    w += n * (g * e)[:, None]; fixe = ((t > .93) | (t < .035)).astype(float); kv, kf, kW, x = ct.subdiviser(w, f, c.W[u], dict(fixe=fixe), niveau)
    kv = ct.draper(kv, kf, kW, x, c.sans_mains(), c.pose, images, masse=.35, flexion=.15, ample=plus)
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

def anneau(bvh, centre, normale, avant, hauteur, epais, n=56, ecart=.004, rang=3, decale=None, portee=.55, dedans=False):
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
    for i in range(n):
        t = 2 * np.pi * i / n; d = a * np.cos(t) + b * np.sin(t)
        for k in range(R_):
            h = (k / (R_ - 1) - .5) * hauteur; o = centre + normale * h; best = None
            p = None if dedans else bvh.ray_cast(Vector(o + d * portee), Vector(-d))[0]; r = (G[i, k] if np.isfinite(G[i, k]) else min(.16, portee * .7)) if p is None else np.dot(np.array(p) - o, d)
            r += ecart + (epais if 0 < k < R_ - 1 or R_ == 2 else epais * .55) + (0 if decale is None else decale(t, k / (R_ - 1)))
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

def sangle(c, sur, couleur, cote=1, largeur=.045, epais=.004, ecart=.004, matiere=CUIR, bas=None, n=64, rang=3, decale=None):
    """Bandoulière : de l'épaule `cote` à la hanche opposée, dans un plan incliné."""
    e = c.e; ep = c.p('bras' + ('G' if cote > 0 else 'D')) * [.60, 1, 1] + [0, .03 * e, 0]; ha = np.array([-cote * .17 * e, c.p('bassin')[1] + (.10 if bas is None else bas) * e, 0]); m = (ep + ha) / 2; m[2] = c.p('dos')[2] + .03 * e
    d = ep - ha; d[2] = 0; nrm = np.cross(d, [0, 0, 1.]); nrm = nrm if nrm[1] > 0 else -nrm
    return anneau(arbre(sur), m, nrm, d, largeur * e, epais * e, n=n, ecart=ecart * e, rang=rang, decale=decale)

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

def turban(c, couleur, tours=7, ample=1.0, pan=True, crete=False, cocarde=None, hauteur=1.0, sikh=False, sombre=.72, graine=3, fin=True):
    """Une vraie bande qui tourne : chaque tour passe un peu plus haut, incliné d'un côté puis de l'autre."""
    e = c.e; h = np.random.RandomState(graine); v = c.v[np.unique(c.b.faces['body'][:, :4])]; T = v[v[:, 1] > c.p('tete')[1] + .06 * e]; haut_ = T[:, 1].max(); yeux = c.j['eye.L____head'][1]
    ligne = yeux + .040 * e; cz = (T[:, 2].max() + T[:, 2].min()) / 2 - .004 * e; rx = np.abs(T[T[:, 1] > ligne][:, 0]).max() + .008 * e; rz = (T[T[:, 1] > ligne][:, 2].max() - T[T[:, 1] > ligne][:, 2].min()) / 2 + .008 * e; H = (haut_ - ligne)
    col = hx(couleur); out = []; N, PL = (40, 3) if fin else (24, 1)
    # la calotte sous les tours
    V, F = [], []; A, B = 24, 8
    for b in range(B + 1):
        ph = b / B * np.pi / 2
        for a in range(A): t = a / A * 2 * np.pi; r_ = max(0, np.cos(ph)) ** .5 * 1.10; V.append([np.sin(t) * rx * r_, ligne + .012 * e + (H * 1.13 * hauteur) * np.sin(ph) ** 1.1, cz + np.cos(t) * rz * r_])
    for b in range(B):
        for a in range(A): a2 = (a + 1) % A; F.append([b * A + a, b * A + a2, (b + 1) * A + a2, (b + 1) * A + a])
    V = np.array(V); out.append(Piece('calotte', V, F, 'tete', col * .86, TISSU))
    for k in range(tours):
        r = k / max(1, tours - 1); sens = 1 if k % 2 else -1; incl = sens * (.30 if sikh else .24) * (1 - .25 * r); base = ligne + .012 * e + H * (.10 + .58 * r) * hauteur; gros = 1 + (.10 + .10 * r) * ample * (1 - .35 * r); ph0 = sens * .35 + h.rand() * .3
        ch, de = [], []
        for i in range(N + 1):
            t = np.pi - .05 + i / N * (2 * np.pi + .10); montee = incl * .5 * H * np.cos(t - ph0) * 1.25 + (.020 * e * (np.cos(t) if sikh else .35 * np.cos(t)))
            y = base + montee; q = np.clip((y - ligne) / (H * 1.25 * hauteur), 0, .93); s = np.sqrt(1 - q * q) * gros + .02
            p = np.array([np.sin(t) * rx * s, y, cz + np.cos(t) * rz * s]); ch.append(p); de.append(np.array([np.sin(t) * rz, .55 * q * rx * 1.4, np.cos(t) * rx]))
        vv, ff = ruban(np.array(ch), np.array(de), (.050 + .010 * h.rand()) * e * ample ** .5, .013 * e * ample, plis=PL)
        out.append(Piece('tour', vv, ff, 'tete', col * (.93 + .09 * h.rand()) * (.90 + .2 * bruit(vv, 45)[:, None]), TISSU))
    if crete:                                            # la turra, en éventail
        A, B = 13, 5; V, F = [], []; c0 = np.array([.008 * e, haut_ + .012 * e, cz + .012 * e])
        for a in range(A):
            t = (a / (A - 1) - .5) * 1.5; z = (.007 if a % 2 else -.007) * e
            for b in range(B): r = b / (B - 1); L = (.085 + .012 * np.cos(t * 2)) * e; V.append(c0 + [np.sin(t) * L * r * 1.1, np.cos(t) * L * r + .006 * e, z * (.3 + r)])
        for a in range(A - 1):
            for b in range(B - 1): F.append([a * B + b, (a + 1) * B + b, (a + 1) * B + b + 1, a * B + b + 1])
        n = len(V); F += [[i + n for i in q[::-1]] for q in F]; V = np.array(V + [p - [0, 0, .002 * e] for p in V]); out.append(Piece('turra', V, F, 'tete', col * .97, TISSU, np.tile(np.tile(np.linspace(0, .25, B), A), 2)))
    if pan:                                              # le pan qui flotte dans le dos
        n = 14; d0 = np.array([-.045 * e, ligne + .03 * e, cz - rz * 1.10]); ch = np.array([d0 + [(-.02 * i / n) * e, -.030 * i * e * (1 - .012 * i), -(.045 * np.sin(i / n * 1.7)) * e] for i in range(n)]); de = np.array([[0, .12, -1.]] * n)
        vv, ff = ruban(ch, de, np.linspace(.06, .135, n) * e, .006 * e, plis=2); K = len(vv) // n; so = np.repeat(np.linspace(0, 1, n) ** 1.4, K); W = np.zeros((len(vv), len(sq.OS))); r = np.repeat(lisse(.1, .7, np.linspace(0, 1, n)), K); W[:, I['tete']] = 1 - r; W[:, I['poitrine']] = r
        m = len(vv); vv = np.concatenate([vv, vv + [0, 0, .003 * e]]); out.append(Piece('pan', vv, ff + [[i + m for i in q[::-1]] for q in ff], np.concatenate([W, W]), col * .95, TISSU, np.concatenate([so, so])))
    if cocarde:
        z = max(p.v[(np.abs(p.v[:, 0]) < .02 * e) & (p.v[:, 1] < ligne + H * .8) & (p.v[:, 1] > ligne + H * .3)][:, 2].max() for p in out if p.nom == 'tour' and ((np.abs(p.v[:, 0]) < .02 * e) & (p.v[:, 1] < ligne + H * .8) & (p.v[:, 1] > ligne + H * .3) & (p.v[:, 2] > cz)).any())
        for r, dz, co, ma in ((.017, 0, cocarde[1], METAL), (.0125, .004, cocarde[0], OEIL)):
            t = np.linspace(0, 2 * np.pi, 19)[:-1]; ctr = np.array([0, ligne + H * .52, z + dz * e]); V = np.concatenate([[ctr + [0, 0, .006 * e]], ctr + np.stack([np.cos(t) * r * .8 * e, np.sin(t) * r * .8 * e, t * 0 + .004 * e], 1), ctr + np.stack([np.cos(t) * r * e, np.sin(t) * r * e, t * 0 - .004 * e], 1)])
            out.append(Piece('cocarde', V, [[0, 1 + i, 1 + (i + 1) % 18] for i in range(18)] + [[1 + i, 19 + i, 19 + (i + 1) % 18, 1 + (i + 1) % 18] for i in range(18)], 'tete', hx(co), ma))
    return out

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
    garde = d > .02; f = [q for q in p.f if garde[q].any()]
    if not f: return out
    u = np.unique(np.concatenate(f)); r = -np.ones(len(p.v), int); r[u] = np.arange(len(u)); f = [[int(r[i]) for i in q] for q in f]
    bas = lisse(F['bouche'][1], F['menton'], y[u]); L = (style.get('long', .010) * b[u] * (1 + style.get('menton', 1.) * bas) + style.get('mlong', .008) * m[u]) * e
    for k in range(1, couches + 1):
        t = k / couches; q = p.v[u] + (n[u] * [1, .5, 1] + [0, -.75 * t, .12]) * (L * t)[:, None]
        out.append(Piece('barbe', q, f, p.W[u], hx(couleur) * (.55 + .75 * t), POIL, 0, couche=np.where(d[u] > .02, np.clip(t * (1.25 - .55 * d[u]), .02, .98), .99)))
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

def membres(c, peau, mains=True, pieds=False, tm=1500, tp=900):
    out = []; v, e = c.v, c.e; fc = np.array([q + [q[-1]] * (4 - len(q)) for q in c.faces]); rouge = hx(peau) * [1.10, .86, .80]
    if mains:
        for s in 'GD':
            a, m = c.p('avantbras' + s), c.p('main' + s); L = np.linalg.norm(m - a); d = (m - a) / L; u, f = ct.sous_maillage(v, fc, ((v - a) @ d > L - .045 * e) & (np.sign(v[:, 0]) == np.sign(m[0])) & (np.abs(v[:, 0]) > .2 * e)); W = c.W[u]
            bout = W[:, [I['doigts' + s], I['bouts' + s], I['pouce' + s]]].sum(1); out.append(simplifier(Piece('main', v[u], f, W, hx(peau) * .97 + (rouge - hx(peau)) * bout[:, None] * .8, PEAU), tm))
    if pieds:
        u, f = ct.sous_maillage(v, fc, v[:, 1] < c.p('piedG')[1] + .11 * e); bout = c.W[u][:, [I['orteilsG'], I['orteilsD']]].sum(1); out.append(simplifier(Piece('pied', v[u], f, c.W[u], hx(peau) * .95 + (rouge - hx(peau)) * bout[:, None], PEAU), tp * 2))
    return out

def cheveux(c, F, couleur, epais=.010, tris=1200, recul=.012):
    """Calotte de cheveux courts : le crâne au-dessus d'une ligne frontale, un peu épaissi."""
    v, e = c.v, c.e; T = (v[:, 1] - F['yeux']) / e; z = (v[:, 2] - F['axe'][2]) / e; ligne = np.interp(z, [-.10, -.04, .0, .03, .06, .10], [-.075, -.045, .0, .035, .062, .066]); g = (T > ligne + recul) & (np.abs(v[:, 0]) < .1 * e)
    u, f = ct.sous_maillage(v, np.array([q + [q[-1]] * (4 - len(q)) for q in c.faces]), g); w = v[u] + ct.normales(v[u], f) * (epais * e * (.35 + 1.0 * bruit(v[u], 55)))[:, None] * lisse(0, .02, T[u] - ligne[u])[:, None] + 0
    return simplifier(Piece('cheveux', w, f, c.W[u], hx(couleur) * (.6 + .8 * bruit(w * [2, 1, 1], 120)[:, None]), POIL), tris)
