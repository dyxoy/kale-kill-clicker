"""Assemble les pièces d'un personnage : visage peint, ombres creuses (AO), fichier binaire compact."""
import json, zlib, base64, io, os
import numpy as np, bpy
from PIL import Image, ImageDraw, ImageFilter
from mathutils import Vector
import squelette as sq, couture as ct
from persos import *
from details import *
from mains import planche
import assises as As
from scipy.spatial.transform import Rotation as Ro
from assises import SUIT

def peindre_visage(c, F, peau, style, cote=512):
    """Texture du visage, en coordonnées uv_tete. Poils, sourcils et lèvres sont dessinés poil par poil."""
    N = cote * 2; e = F['e']; g = 128; t = arbre(Piece('x', c.v, c.faces, 0, 1, 0)); us = (np.arange(g) + .5) / g; X = np.zeros((g, g)); Y = np.zeros((g, g)); Z = np.zeros((g, g))
    for a, u in enumerate(us):
        s = u - .5; k = abs(s); an = np.sign(s) * (k / .375 if k < .375 else 1 + (k - .375) / .125) * np.pi / 2; d = np.array([np.sin(an), 0, np.cos(an)])
        for b, v in enumerate(us):
            y = F['menton'] - .12 * e + v * .40 * e; o = np.array([0, y, F['axe'][2]]); h = t.ray_cast(Vector(o + d * .4), Vector(-d))[0]; q = np.array(h) if h is not None else o + d * .09
            X[b, a], Y[b, a], Z[b, a] = q
    gr = lambda M: np.asarray(Image.fromarray(M.astype(np.float32)).resize((N, N), Image.BICUBIC))
    x, y, z = gr(X), gr(Y), gr(Z); P = np.stack([x, y, z], -1); ax = np.abs(x) / e; av = lisse(-.01, .03, (z - F['axe'][2]) / e)
    p0 = hx(peau); col = np.ones((N, N, 3)) * p0; rouge = p0 * [1.12, .84, .80]; sombre = p0 * [.70, .62, .60]
    mix = lambda col, c2, m: col * (1 - m[..., None]) + c2 * m[..., None]
    n1 = bruit(P, 42); n2 = bruit(P, 210); col *= (.90 + .13 * n1 + .10 * n2)[..., None]
    dy = (y - F['yeux']) / e; by = (y - F['bouche'][1]) / e; ny = (y - F['nez'][1]) / e; ec = F['ecart'] / e
    col = mix(col, rouge, av * .45 * np.exp(-((ax - .042) / .020) ** 2 - ((dy + .040) / .020) ** 2)); col = mix(col, rouge, av * .55 * np.exp(-(ax / .014) ** 2 - (ny / .014) ** 2)); col = mix(col, rouge, .5 * lisse(.070, .082, ax) * (dy > -.05) * (dy < .03))
    yo = ((ax - ec) / .021) ** 2; col = mix(col, sombre, av * .60 * np.exp(-yo - ((dy + .012) / .010) ** 2)); col = mix(col, sombre, av * .50 * np.exp(-yo * .8 - ((dy - .008) / .008) ** 2)); col = mix(col, hx('#1a0e08'), av * style.get('khol', .75) * np.exp(-((ax - ec) / .0165) ** 4 - ((np.abs(dy) - .0052 + ((ax - ec) / .0165) ** 2 * .0040) / .0016) ** 2))
    # lèvres
    R = anneaux(c.b)[0]; i_ = np.arange(20); rg = np.where(i_ < 12, 7.3 - 6.0 * lisse(4, 11.5, i_), 1.3 + 5.4 * lisse(12, 18, i_)); k_ = np.floor(rg).astype(int); w_ = (rg - k_)[:, None]; bord = c.v[R[k_, i_]] * (1 - w_) + c.v[R[np.minimum(k_ + 1, len(R) - 1), i_]] * w_      # leur bord suit les boucles du modèle, jusqu'au coin
    pix = lambda q: [tuple(z * N) for z in uv_tete(q, F)]; miroir = lambda q: q[-2:0:-1] * [-1, 1, 1]; im = Image.new('L', (N, N), 0); ImageDraw.Draw(im).polygon(pix(np.concatenate([bord, miroir(bord)])), fill=255); lev = np.asarray(im.filter(ImageFilter.GaussianBlur(N / 1024 * 1.7))) / 255. * av
    fente = c.v[R[0]]; ys = np.interp(ax * e, fente[:13, 0], fente[:13, 1]); dessus = lisse(-.0004, .0006, (y - ys) / e); rides = bruit(np.stack([x * 1., y * .16, z * .2], -1), 900); lc = hx(style.get('levres', '#7a4236'))
    col = mix(col, lc * [.92, .88, .88], lev * dessus * .80); col = mix(col, lc * [1.03, .96, .95], lev * (1 - dessus) * .84); col *= (1 - lev * (.16 * (rides - .5) + .02))[..., None]
    im = Image.new('L', (N, N), 0); ImageDraw.Draw(im).line(pix(np.concatenate([fente[:13], fente[:13][::-1] * [-1, 1, 1]])[np.r_[13:26, 0:13]]), fill=255, width=max(1, round(N / 1024 * 1.6))); col *= (1 - .42 * av * np.asarray(im.filter(ImageFilter.GaussianBlur(N / 1024 * .9))) / 255.)[..., None]
    if style.get('age', 0) > 0:
        a = style['age']; ri = np.zeros((N, N))
        for k in range(4): ri += np.exp(-((dy - .052 - .0085 * k - .003 * np.cos(ax * 60 + k)) / .0011) ** 2) * lisse(.052, .03, ax)
        ri += np.exp(-((ax - .020 - .55 * np.clip(-(by - .028), 0, .05)) / .0016) ** 2) * lisse(-.030, -.012, by) * lisse(.032, .020, by)
        for k in range(3): ri += np.exp(-((dy + .002 + (k - 1) * .010 * np.clip((ax - .050) / .02, 0, 1)) / .0010) ** 2) * lisse(.047, .052, ax) * lisse(.072, .062, ax)
        col = mix(col, sombre * .8, np.clip(ri, 0, 1) * av * .6 * a)
    # poils
    b, m = barbe_densite(x, y, F, style); b = b * av * sous_menton(x, y, z, F); m = m * av; pc = hx(style.get('poil', '#1c110b')); col = mix(col, pc * .9 + .06 * p0, np.clip(b * style.get('fond', .72), 0, 1)); col = mix(col, pc, np.clip(m * .85, 0, 1))
    img = Image.fromarray((np.clip(col, 0, 1) * 255).astype(np.uint8)); d = ImageDraw.Draw(img); r = np.random.RandomState(5); pas = lambda k: r.randint(0, N, (k, 2))
    def tracer(nb, dens, direction, L, larg=1):
        for i, j in pas(nb):
            if r.rand() < dens[j, i]:
                dx, dy_ = direction(x[j, i], y[j, i], i - N / 2); l = L * (.6 + .8 * r.rand()); t_ = .5 + .9 * r.rand(); cc = tuple(int(255 * v_) for v_ in np.clip(pc * t_ + .02, 0, 1)); d.line([(i, j), (i + dx * l, j + dy_ * l)], fill=cc, width=larg)
    if b.max() > .05: tracer(26000, b, lambda X_, Y_, s: (np.sign(s) * .25 + r.randn() * .25, -1), 15 * N / 1024, 2)
    if m.max() > .05: tracer(9000, m, lambda X_, Y_, s: (np.sign(s) * .9, -.45), 14 * N / 1024, 2)
    if style.get('implant', 1) == 'M':                   # cheveux longs tirés en arrière : la racine suit une ligne en M, poil par poil
        T_ = (y - F['yeux']) / e; zr = (z - F['axe'][2]) / e; hh_ = T_ - LIGNE_M(x / e, zr) + .005 * (bruit(P, 210) - .5); den_ = np.clip(lisse(-.003, .010, hh_), 0, 1) * (T_ > -.080); col0 = np.asarray(img).astype(float); m_ = (lisse(.35, 1., den_) * .90)[..., None]; img = Image.fromarray((col0 * (1 - m_) + (pc * .9 + .03 * p0) * 255 * m_).astype(np.uint8)); d = ImageDraw.Draw(img); tracer(90000, den_ * (1 - .6 * den_), lambda X_, Y_, s: (np.sign(s) * .35 + r.randn() * .25, 1), 13 * N / 1024, 1)
    elif style.get('implant', 1) and not style.get('degrade'):     # la racine des cheveux : une ligne douce, pas un casque
        T_ = (y - F['yeux']) / e; zr = (z - F['axe'][2]) / e; hh_ = T_ - LIGNE(zr); den_ = np.clip(np.where(zr > .055, lisse(.060, .074, T_ + .004 * (bruit(P, 160) - .5)), lisse(-.004, .012, hh_ + .006 * (bruit(P, 160) - .5))), 0, 1) * (T_ > -.080); col0 = np.asarray(img).astype(float); m_ = (den_ * .86)[..., None]; img = Image.fromarray((col0 * (1 - m_) + (pc * .9 + .04 * p0) * 255 * m_).astype(np.uint8)); d = ImageDraw.Draw(img); tracer(30000, den_ * .9, lambda X_, Y_, s: (np.sign(s) * .5 + r.randn() * .3, 1), 9 * N / 1024, 1)
    if style.get('degrade'):                             # tempes rasées de près, fondues vers le haut
        T_ = (y - F['yeux']) / e; zr = (z - F['axe'][2]) / e; hh_ = T_ - LIGNE(zr); co = lisse(.040, .052, ax) + (zr < .02); den_ = np.clip(lisse(-.003, .034 + .020 * lisse(.0, -.05, zr), hh_) * np.clip(co, 0, 1) + lisse(.066, .080, T_) * (1 - np.clip(co, 0, 1)), 0, 1) * (T_ > -.075); col0 = np.asarray(img).astype(float); m_ = (den_ * .74)[..., None]; img = Image.fromarray((col0 * (1 - m_) + (pc * .9 + .05 * p0) * 255 * m_).astype(np.uint8)); d = ImageDraw.Draw(img); tracer(60000, den_ * .9, lambda X_, Y_, s: (r.randn() * .3, 1), 7 * N / 1024, 1)
    # sourcils
    so = style.get('sourcils', 1.); arc = .0185 + .0045 * np.sin(np.clip((ax - .010) / .046, 0, 1) * 2.2) - .0055 * style.get('fronce', .5) * lisse(.030, .008, ax); ep = .0042 * so * lisse(.058, .040, ax) * lisse(.006, .013, ax); den = np.exp(-((dy - arc) / np.maximum(ep, 1e-4)) ** 2) * (ax > .007) * (ax < .058) * av; den = den * (1 - lisse(.0016, .0008, np.abs(x / e - style.get('cicatrice', 0) * (.043 + (dy - .018) * .45))) * (style.get('cicatrice', 0) != 0))
    col0 = np.asarray(img).astype(float); m_ = np.clip(den * 1.1, 0, 1)[..., None] * .72; img = Image.fromarray((col0 * (1 - m_) + pc * 255 * m_).astype(np.uint8)); d = ImageDraw.Draw(img)
    tracer(140000, np.clip(den, 0, 1), lambda X_, Y_, s: (np.sign(s) * .85, .42 - 9 * max(0, abs(X_) / e - .030)), 13 * N / 1024, 1)
    img = img.filter(ImageFilter.GaussianBlur(.6)).resize((cote, cote), Image.LANCZOS); return img.transpose(Image.FLIP_TOP_BOTTOM) if False else img

ETOFFES = {'haut', 'pantalon', 'gilet', 'chale', 'dupatta', 'voile', 'maille', 'tete', 'torse', 'nu', 'main', 'pied', 'langot', 'manche', 'jupe'}
def ombres_ratees(v, f, r, n, dist):
    """La cuisson rend parfois un noir complet en un point bien dégagé : une tache au milieu de l'étoffe. On y relance treize rayons ; s'ils passent, le point prend la lumière de ses voisins."""
    T = BVHTree.FromPolygons([Vector(x) for x in v], f); louche = np.nonzero(r < .20)[0]; V_ = [[] for _ in range(len(v))]; k = 0
    for q in f:
        for a, b in zip(q, q[1:] + q[:1]): V_[a].append(b); V_[b].append(a)
    rate = np.zeros(len(v), bool)
    for i in louche:
        m = n[i]; t = np.cross(m, [0, 1., 0] if abs(m[1]) < .8 else [1., 0, 0]); t /= np.linalg.norm(t) + 1e-9; b = np.cross(m, t); o = Vector(v[i] + m * 6e-4); L = [m] + [m * .82 + (t * np.cos(a) + b * np.sin(a)) * .57 for a in np.arange(6) * np.pi / 3] + [m * .5 + (t * np.cos(a) + b * np.sin(a)) * .866 for a in np.arange(6) * np.pi / 3 + .5]
        rate[i] = sum(T.ray_cast(o, Vector(d), dist)[0] is None for d in L) >= 6
    r = r.copy(); vu = ~rate
    for _ in range(12):
        z = [i for i in np.nonzero(~vu)[0] if any(vu[j] for j in V_[i])]
        if not z: break
        x = [np.mean([r[j] for j in V_[i] if vu[j]]) for i in z]; r[z] = x; vu[z] = True
    if rate.any(): print('ombres ratées :', int(rate.sum()))
    return r

def decouvrir(dur, v, f, r):
    """Un sommet caché sous une autre pièce (sous une poche, dans un ourlet) est noir, et son noir déborderait sur l'étoffe visible d'à côté. Il prend la lumière de ses voisins que l'on voit. Les petites pièces cousues dessus gardent leur liseré d'ombre."""
    T = BVHTree.FromPolygons([Vector(x) for x in v], f); de = np.repeat(np.arange(len(dur)), [len(p.f) for p in dur]); qui = np.repeat(np.arange(len(dur)), [len(p.v) for p in dur]); n = np.concatenate([ct.normales(p.v, p.f) for p in dur]); cache = np.zeros(len(v), bool)
    for i in np.nonzero(r < .72)[0]:
        if dur[qui[i]].nom not in ETOFFES: continue
        m = n[i]; t = np.cross(m, [0, 1., 0] if abs(m[1]) < .8 else [1., 0, 0]); t /= np.linalg.norm(t) + 1e-9; b = np.cross(m, t); loin = .006 if (dur[qui[i]].m[0] if np.ndim(dur[qui[i]].m) else dur[qui[i]].m) == PEAU else .028; k = 0
        for d in (m, m * .82 + t * .57, m * .82 - t * .57, m * .82 + b * .57, m * .82 - b * .57):
            o = Vector(v[i] + m * 2e-4); d = Vector(d)
            for _ in range(3):
                h, g, q, z = T.ray_cast(o, d, loin)
                if h is None: break
                if de[q] != qui[i]: k += g.dot(d) > 0; break
                o = h + d * 1e-4
        cache[i] = k >= 3
    if not cache.any(): return r
    from scipy.sparse import coo_matrix
    I_, J_ = np.array([(q[k - 1], q[k]) for q in f for k in range(len(q))]).T; A = coo_matrix((np.ones(2 * len(I_)), (np.concatenate([I_, J_]), np.concatenate([J_, I_]))), (len(v), len(v))).tocsr(); A.data[:] = 1; r = r.copy(); su = ~cache; vu = su.copy()
    for tour in range(80):
        w = A @ vu.astype(float); x = np.divide(A @ (r * vu), w, out=np.zeros(len(r)), where=w > 0); z = cache & (w > 0); r[z] = x[z] if tour else x[z] * .94; nv = vu | z
        if tour > 14 and (nv == vu).all(): break
        vu = nv
    return r

COUSUES = {'colcarre', 'galon', 'patte', 'poche', 'zip', 'sangle', 'baudrier', 'ceinture', 'ceinturon', 'poignet', 'liseré', 'brode', 'genou', 'epaulette', 'medaille', 'ruban', 'insigne', 'bandage', 'molletieres', 'cote', 'pattes', 'filet', 'pankou', 'passepoil'}
def oublier_dessous(pieces, bord=.009, loin=.036):
    """L'étoffe entièrement cachée par une poche n'existe plus : ses plis ne percent pas la toile."""
    sacs = [Piece('sac', *p.plein, 0, 1, 0) for p in pieces if hasattr(p, 'plein')]
    if not sacs: return
    a = arbre(*sacs); B = cKDTree(np.concatenate([s.v[np.unique(np.concatenate(ct.bords(s.f)))] for s in sacs])); T = cKDTree(np.concatenate([s.v for s in sacs]))
    for p in pieces:
        if p.nom not in ('haut', 'pantalon', 'gilet'): continue
        n = ct.normales(p.v, p.f) if p.n is None else p.n; cache = np.zeros(len(p.v), bool)
        def couvert(x, m): h = a.ray_cast(Vector(x - m * .004), Vector(m), loin + .004)[0]; return h is not None and B.query(np.array(h))[0] > bord and B.query(x)[0] > bord
        for i in np.nonzero(T.query(p.v)[0] < .05)[0]: cache[i] = couvert(p.v[i], n[i])
        def cachee(q): m = n[list(q)].mean(0); m = m / max(np.linalg.norm(m), 1e-9); return all(cache[i] for i in q) and all(couvert(x, m) for x in points_de(p.v, q))      # ses coins ET son milieu
        F = [q for q in p.f if not cachee(q)]
        if len(F) == len(p.f): continue
        p.entier = p.copie()                              # la version des foules n'a pas de poches : il lui faut l'étoffe qu'elles cachent
        u = np.unique(np.concatenate(F)); ou = np.zeros(len(p.v), int); ou[u] = np.arange(len(u)); print('sous les poches :', p.nom, len(p.f), '→', len(F)); N = len(p.v)
        for k, x in list(vars(p).items()):
            if isinstance(x, np.ndarray) and len(x) == N: setattr(p, k, x[u])
        p.f = [[int(ou[i]) for i in q] for q in F]

def coucher_sous(pieces, marge=.0016, loin=.011):
    """Sous une bande cousue, une poche, une ceinture, l'étoffe se couche : elle ne traverse rien."""
    oublier_dessous(pieces)
    cou = [p for p in pieces if p.nom in COUSUES and len(p.f)]
    if not cou: return
    a = arbre(*cou); pts = cKDTree(np.concatenate([p.v for p in cou]))
    for p in pieces:
        if p.nom not in ('haut', 'pantalon', 'gilet', 'langot'): continue
        n = ct.normales(p.v, p.f) if p.n is None else p.n; k = 0
        for i in np.nonzero(pts.query(p.v)[0] < .035)[0]:
            h, m, _, d = a.find_nearest(Vector(p.v[i]))
            if h is None or d > loin: continue
            h, m = np.array(h), np.array(m); m = m if m @ n[i] > 0 else -m; s = (p.v[i] - h) @ m
            if m @ n[i] < .6 or (d > .0012 and abs(s) < .8 * d) or s < -marge: continue
            p.v[i] = h - m * marge; k += 1
        if k: print('couché :', p.nom, k, 'sommets')

def ombres(pieces, ech=48, dist=.22, sol=False, nu=None):
    """Occlusion ambiante par sommet, calculée par Cycles sur l'ensemble du personnage (barbe exclue). nu=(corps, noms) : là où la peau se voit d'une pièce à l'autre, ces pièces sont mesurées d'un seul tenant, sans se faire d'ombre entre elles."""
    coucher_sous(pieces); dedans = {'gorge', 'dents', 'langue'}; peau = set(nu[1]) if nu else set(); dur = [p for p in pieces if p.nom != 'barbe' and p.nom not in dedans | peau]
    if nu: g = np.zeros(len(nu[0].v), bool); g[np.unique(np.concatenate([np.array(q) for q in nu[0].faces]))] = True; u, f = ct.sous_maillage(nu[0].v, np.array([q + [q[-1]] * (4 - len(q)) for q in nu[0].faces]), g); dur.append(Piece('nu', nu[0].v[u], f, 0, 1, PEAU))
    v = np.concatenate([p.v for p in dur]); f, d = [], 0
    for p in dur: f += [[i + d for i in q] for q in p.f]; d += len(p.v)
    vider(); o = ct.objet('tout', v, f); me = o.data; a = me.color_attributes.new('ao', 'FLOAT_COLOR', 'POINT'); me.color_attributes.active_color = a
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = ech; w = bpy.data.worlds.new('m'); sc.world = w; w.light_settings.distance = dist
    m = bpy.data.materials.new('m'); m.use_nodes = True; me.materials.append(m); bpy.context.view_layer.objects.active = o; o.select_set(True)
    bpy.ops.object.bake(type='AO', target='VERTEX_COLORS'); r = np.zeros(len(v) * 4); me.color_attributes['ao'].data.foreach_get('color', r); r = r.reshape(-1, 4)[:, 0]
    r = ombres_ratees(v, f, r, np.concatenate([ct.normales(p.v, p.f) for p in dur]), dist)
    if len(dur) > 1: r = decouvrir(dur, v, f, r)
    k = 0; t = cKDTree(v)
    for p in pieces:
        if p.nom in dedans: p.ao = (np.asarray(p.ao) - .15) / .85      # la bouche connaît déjà son ombre
        elif p.nom in peau: q = len(dur[-1].v); z, i = cKDTree(v[-q:]).query(p.v, k=3); w = 1 / (z + 2e-4); p.ao = (r[-q:][i] * w).sum(1) / w.sum(1)
        elif p.nom != 'barbe': p.ao = r[k:k + len(p.v)]; k += len(p.v)
        else: p.ao = np.clip(r[t.query(p.v)[1]] * (.45 + .55 * p.k), 0, 1)

def refermer(p, n):
    """Derrière la tête, l'image fait le tour : une maille à cheval sur la couture la comprimerait tout entière dans une fente. Ses sommets y sont dédoublés."""
    A = dict(v=p.v, n=n, c=p.c, m=p.m, s=p.s, k=p.k, uv=p.uv, ao=p.ao, W=p.W); F = [list(q) for q in p.f]; u = p.uv[:, 0]; ou = {}
    if p.nom != 'tete': return A, F
    for q in F:
        if u[q].max() - u[q].min() > .5:
            for z, i in enumerate(q):
                if u[i] > .5: q[z] = ou.setdefault(int(i), len(u) + len(ou))
    if ou: L = list(ou); A = {k: np.concatenate([a, a[L]]) for k, a in A.items()}; A['uv'][-len(L):, 0] = np.maximum(0, A['uv'][-len(L):, 0] - 1)
    return A, F

def reserve_a(pieces):
    """La réserve (le haut du pantalon, caché debout) vient en dernier : où commencent ses triangles."""
    return dict(reserve=sum(p.tris() for p in pieces[:-1])) if pieces and pieces[-1].nom == 'dessous' else {}

def assembler(pieces):
    """Une seule soupe de triangles, normales lissées pièce par pièce."""
    out = {k: [] for k in 'v n c m s k uv ao W'.split()}; T, d, suit = [], 0, []
    for p in pieces:
        A, F = refermer(p, ct.normales(p.v, p.f) if p.n is None else p.n); suit.append(np.full(len(A['v']), getattr(p, 'suit', SUIT.get(p.nom, 0))))
        for k, x in A.items(): out[k].append(x)
        for q in F:
            for i in range(1, len(q) - 1): T.append([q[0] + d, q[i] + d, q[i + 1] + d])
        d += len(A['v'])
    r = {k: np.concatenate(x) for k, x in out.items()}; r['t'] = np.array(T, np.uint32); r['suit'] = np.concatenate(suit); return r

def affiner(r, P):
    """Carrure d'homme et non d'armoire : épaules rentrées, bras plus fins, tête un rien plus grande. Les enfants gardent leurs proportions."""
    P = np.array(P, float); V = r['v'].copy(); W = r['W']; k = float(np.clip((P[I['tete']][1] - 1.30) / .22, 0, 1)); e = P[I['tete']][1] / 1.60
    if k <= 0: return V, P
    t = P[I['tete']]; w = np.clip(W[:, I['tete']] + W[:, I['machoire']], 0, 1)[:, None]; V += (V - t) * w * .045 * k
    P[I['machoire']] = t + (P[I['machoire']] - t) * (1 + .045 * k)
    for s, z in (('G', 1), ('D', -1)):
        cl, br, av, ma = (P[I[n + s]] for n in ('clavicule', 'bras', 'avantbras', 'main')); suite = [i for n, i in I.items() if n.endswith(s) and n[:-1] in ('bras', 'avantbras', 'main', 'doigts', 'doigtsB', 'bouts', 'pouce', 'phalanges')]
        a = np.clip(W[:, suite].sum(1), 0, 1); c_ = W[:, I['clavicule' + s]]; d = .024 * e * k; q = np.zeros(len(V))
        for A, B, g0, g1, os_ in ((br, av, .135, .10, 'bras'), (av, ma, .10, .02, 'avantbras')):
            u = (B - A) / np.linalg.norm(B - A); L = np.linalg.norm(B - A); h = (V - A) @ u; g = (g0 + (g1 - g0) * np.clip(h / L, 0, 1)) * k * W[:, I[os_ + s]]; V -= ((V - A) - np.outer(h, u)) * g[:, None]
        q = a + c_ * np.clip((V[:, 0] * z - cl[0] * z) / max(1e-3, (br[0] - cl[0]) * z), 0, 1); V[:, 0] -= z * d * np.clip(q, 0, 1)
        for i in suite: P[i][0] -= z * d
    return V, P

def poses_assises(A, r):
    """Ce que le fichier garde de chaque façon de s'asseoir : les sommets de la jupe, leur place, leur normale, et l'ombre des jambes et de l'étoffe."""
    T = r['t'].astype(int); i, a, out = A.sur(r['v'], r['W'], r['suit'], T); V = A.c.pose(r['v'], r['W'], 1, True); Tj = T[r['suit'][T].all(1)]; X = np.concatenate(list(out.values())); lo = X.min(0); e = float((X.max(0) - lo).max()); L, O = [], []; n = len(r['v']); part = np.zeros(n); part[i] = a; jambe = (r['W'][:, As.JAMBE].sum(1) > .004) & (r['suit'] == 0); ou = np.nonzero((part > 0) | jambe)[0]; mele = np.where(jambe, 1., part)[ou]; c = A.c; H = c.P[I['bassin']][1]
    def normales(W, T):
        N = np.zeros_like(W); g = np.cross(W[T[:, 1]] - W[T[:, 0]], W[T[:, 2]] - W[T[:, 0]])
        for k in range(3):
            for q in range(3): N[:, q] += np.bincount(T[:, k], g[:, q], n)
        return N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12)
    for nom, x in out.items():
        S = As.POSES[nom]; W = V.copy(); W[i] = x; N = normales(W, Tj); W = As.Jambes(c.P, c.poses_, S).poser(r['v'], r['W'], 1.); W[i] = x; Y = Ro.from_rotvec([S['droit'], 0, 0]).as_matrix().T @ np.array([0, 1., 0]); ao = As.ombrer(W, T, normales(W, T), ou, Y, c.P[I['bassin']] @ Y - S['h'] * H / .98 if nom not in As.SIEGE else -9.); ao = r['ao'][ou] * (1 - mele) + ao * mele
        O += [np.round((x - lo) / e * 65535).astype(np.uint16).tobytes(), np.round(N[i] * 127).astype(np.int8).tobytes(), np.clip(np.round(ao * 255), 0, 255).astype(np.uint8).tobytes()]; L.append(dict(nom=nom, **{k: S[k] for k in ('cuisse', 'ecart', 'tourne', 'tibia', 'pas') if k in S}))
    ent = np.uint16 if n < 65536 else np.uint32; return dict(n=len(i), o=len(ou), lo=lo.round(5).tolist(), e=round(e, 6), poses=L), [i.astype(ent).tobytes(), np.round(a * 255).astype(np.uint8).tobytes(), ou.astype(ent).tobytes(), *O]

def empaqueter(nom, r, P, dossier, extra=None, image=None, qualite=88, assis=None):
    """Écrit nom.js : en-tête JSON et octets compressés, en base64. Décodé par cine/decoder.js."""
    if assis is not None: extra = dict(extra or {}); extra['assis'], plus = poses_assises(assis, r)
    else: plus = []
    if P is not None: r = dict(r); r['v'], P = affiner(r, P)
    n = len(r['v']); lo, hi = r['v'].min(0), r['v'].max(0); e = (hi - lo).max(); q = np.round((r['v'] - lo) / e * 65535).astype(np.uint16)
    lie = P is not None                                  # sans squelette : un objet, un décor
    i4 = np.argsort(-r['W'], 1)[:, :4]; w4 = np.take_along_axis(r['W'], i4, 1); w4 /= np.maximum(w4.sum(1, keepdims=True), 1e-9); w8 = np.floor(w4 * 255).astype(int); w8[:, 0] += 255 - w8.sum(1)
    lin = np.clip(r['c'], 0, 1.6); u = lambda x, m=255: np.clip(np.round(x * m), 0, m).astype(np.uint8)
    # ordre des triangles rangé pour bien se compresser et tenir dans le cache
    blocs = [q.tobytes(), np.round(r['n'] * 127).astype(np.int8).tobytes(), np.concatenate([u(lin / 1.6), u(r['ao'])[:, None]], 1).tobytes(),
      *([i4.astype(np.uint8).tobytes(), w8.astype(np.uint8).tobytes()] if lie else []), np.stack([r['m'].astype(np.uint8), u(r['s']), u(r['k'])], 1).tobytes(), np.round(np.clip(r['uv'], 0, 1) * 65535).astype(np.uint16).tobytes(), r['t'].astype(np.uint16 if n < 65536 else np.uint32).tobytes()]
    tete = dict(n=n, t=len(r['t']), lo=lo.round(5).tolist(), e=float(e), **(dict(P=np.round(P, 4).ravel().tolist()) if lie else {}), **(extra or {}))
    z = zlib.compress(b''.join(blocs + plus), 9); im = ''
    if image is not None: b = io.BytesIO(); image.save(b, 'JPEG', quality=qualite); im = base64.b64encode(b.getvalue()).decode()
    os.makedirs(dossier, exist_ok=True); s = f"Cine.recevoir({json.dumps(nom)},{json.dumps(tete, separators=(',', ':'))},'{base64.b64encode(z).decode()}'{',' + chr(39) + im + chr(39) if im else ''});\n"
    open(f'{dossier}/{nom}.js', 'w').write(s); print(f'{nom}: {n} sommets, {len(r["t"])} triangles, {len(s) // 1024} Ko')

def lointain(nom, pieces, c, dossier, image, cible=2600, res=None, assis=None):
    """La même personne pour les foules : peu de triangles, un petit visage."""
    FINS = {'boucle', 'oeil', 'jugulaire', 'galon', 'bouton', 'lunettes', 'insigne', 'cocarde', 'crocs', 'cils', 'ourlet', 'couture', 'lacet', 'curseur', 'zip', 'brode', 'passepoil', 'filet', 'liseré', 'pankou', 'ruban', 'medaille', 'cordon', 'aiguillette', 'poignet', 'epaulette', 'pattes', 'bague', 'patte', 'poche', 'sangle', 'languette', 'cote', 'roule', 'maille', 'gorge', 'dents', 'langue'}
    L = [p for p in pieces if p.nom not in FINS and not (p.nom == 'barbe' and p.k.max() > .5)]; tot = sum(p.tris() for p in L); out = []
    for p in L:
        q = p.loin if hasattr(p, 'loin') else simplifier(getattr(p, 'entier', p), max(24, int(p.tris() * cible / tot * (.8 if p.nom == 'tete' else .35 if p.nom in ('meches', 'main', 'gant', 'pied') else 1.5 if p.nom in ('haut', 'pantalon', 'voile') else 1)))); q.ao = p.ao[cKDTree(p.v).query(q.v)[1]]; q.k = np.where(q.m == POIL, 0, q.k); out.append(q); print('  loin', p.nom, p.tris(), '→', q.tris())
    if res is not None: q = simplifier(res, 170); q.ao = res.ao[cKDTree(res.v).query(q.v)[1]]; out.append(q)
    empaqueter(nom + '-loin', assembler(out), c.P, dossier, dict(prise=c.prises(), **reserve_a(out)), image=image.resize((128, 128 * image.size[1] // image.size[0]), Image.LANCZOS), qualite=80, assis=assis)
