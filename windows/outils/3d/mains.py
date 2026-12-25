"""Les mains : chaque main est dépliée à plat, doigts tendus, puis sa peau est peinte comme sur un patron (dos et paume)."""
import json
import numpy as np
import mh, couture as ct

_plans = {}
def plans():
    if not _plans: _plans.update(json.load(open(mh.DATA + '/rigs/default.mhskel'))['planes'])
    return _plans

un = lambda v: v / np.linalg.norm(v)
ECART = {1: 40., 2: 6., 3: .5, 4: -5., 5: -13.}          # degrés entre chaque doigt et l'axe de la main, une fois à plat

class Main:
    """x vers le pouce, y vers le bout des doigts, z sort de la paume. En mètres. Les deux mains se déplient pareil : une seule peau suffit."""
    def __init__(s, c, cote='G'):
        s.c = c; s.k = k = {'G': 'L', 'D': 'R'}[cote]; J = c.j; e = s.e = c.e; H = lambda n, b=1, q='head': J[f'finger{n}-{b}.{k}____{q}']; s.o = o = J[f'wrist.{k}____head']
        base = (H(2) + H(3) + H(4) + H(5)) / 4; y = un(base - o); a = H(2) - H(5); x = un(a - y * (a @ y)); z = np.cross(x, y); z = z * np.sign(z @ ((H(3, 3, 'tail') - H(3)) - y * ((H(3, 3, 'tail') - H(3)) @ y))); s.R = np.stack([x, y, z]); s.droit = np.sign(np.linalg.det(s.R))
        s.os = {}; s.doigts = {}
        for n in range(1, 6):
            p0, p1, p2 = (J[q] for q in plans()[f'finger{n}-1.{k}____plane']); t = np.radians(ECART[n]); d = np.array([np.sin(t), np.cos(t), 0]); ici = s.R @ (H(n) - o); L = []; bosse = (p1 - p0) - un(p2 - p0) * ((p1 - p0) @ un(p2 - p0))
            for b in (1, 2, 3):
                D = un(H(n, b, 'tail') - H(n, b)); dos = np.cross(un(np.cross(p0 - p1, p2 - p1)), D); dos = un(dos) * np.sign(dos @ bosse); A = np.stack([D, dos, np.cross(D, dos)]); f_ = np.cross(d, [0, 0, -1.]) * s.droit; B = np.stack([d, [0, 0, -1.], f_])      # os réel → os à plat
                s.os[f'finger{n}-{b}.{k}'] = (B.T @ A, H(n, b), ici.copy()); L.append(np.linalg.norm(H(n, b, 'tail') - H(n, b))); ici = ici + d * L[-1]
            s.doigts[n] = dict(p=s.R @ (H(n) - o), d=d, L=np.array(L))
    def plat(s, i):
        """Les sommets `i` de la base, à plat."""
        v = s.c.v[i]; P = s.c.b.poids; place = -np.ones(len(s.c.v), int); place[i] = np.arange(len(i)); out = np.zeros((len(i), 3)); tot = np.zeros(len(i))
        for b, (R, h, q) in s.os.items():
            j, w = P[b]; m = place[j] >= 0; j, w = place[j[m]], w[m]; out[j] += w[:, None] * ((v[j] - h) @ R.T + q); tot[j] += w
        r = np.clip(1 - tot, 0, 1)[:, None]; return out + r * ((v - s.o) @ s.R.T)
    def droite(s, p, n):
        """Dans le repère d'un doigt : le long du doigt depuis sa racine, et de côté (vers le pouce)."""
        q = s.doigts[n]; d = q['d']; r = p[..., :2] - q['p'][:2]; return r @ d[:2], r @ np.array([d[1], -d[0]])

# les faces des ongles dans la base (main gauche) : la plaque, puis le bord libre
ONGLES = {1: ([9037, 9036, 9038, 9039], [9034, 9035]), 2: ([8363, 8362, 9084, 8365, 8364, 9085], [8360, 8361]), 3: ([8546, 8547, 8549, 8548, 9122, 8551, 8550, 9123], [9274, 9275]),
          4: ([8732, 8733, 8735, 8734, 9160, 8737, 8736, 9161], [9312, 9313]), 5: ([8918, 8919, 8921, 8920, 9198, 8923, 8922, 9199], [9350, 9351])}

def choisir(c, cote):
    """Les sommets et les faces d'une main, avec un bout de poignet."""
    from persos import I
    a, m = c.p('avantbras' + cote), c.p('main' + cote); L = np.linalg.norm(m - a); d = (m - a) / L; fc = np.array([q + [q[-1]] * (4 - len(q)) for q in c.faces]); bras = c.W[:, [I[x + cote] for x in ('avantbras', 'torsion', 'main', 'doigts', 'bouts', 'pouce')]].sum(1)
    return ct.sous_maillage(c.v, fc, ((c.v - a) @ d > L - .045 * c.e) & (np.sign(c.v[:, 0]) == np.sign(m[0])) & (bras > .5))

def cadre(p, e): return p[:, 0].min() - .004 * e, p[:, 0].max() + .004 * e, p[:, 1].min() - .004 * e, p[:, 1].max() + .004 * e

def peindre_mains(c, peau, cote=512, age=0., veines=.6, soin=1., N=None, voir=None):
    """Le dos et la paume, côte à côte : [dos | paume], chacun `cote` pixels. Plis des jointures, ongles, lignes de la main, veines."""
    from persos import hx, lisse, bruit
    from PIL import Image, ImageDraw, ImageFilter
    from scipy.interpolate import splprep, splev
    from scipy.ndimage import distance_transform_edt
    N = N or max(640, 2 * cote); M = Main(c, 'G'); u, f = choisir(c, 'G'); e = c.e; p = M.plat(u); x0, x1, y0, y1 = cadre(p, e); X, Y = np.meshgrid(x0 + (np.arange(N) + .5) / N * (x1 - x0), y1 - (np.arange(N) + .5) / N * (y1 - y0)); G = np.stack([X, Y, X * 0], -1); r_ = np.random.RandomState(11)
    pix = lambda q: [((a - x0) / (x1 - x0) * N, (y1 - b) / (y1 - y0) * N) for a, b in np.asarray(q)[:, :2]]; flou = lambda m, s: np.asarray(m.filter(ImageFilter.GaussianBlur(s))) / 255.; mm = .001 * e
    p0 = hx(peau) * .97; rouge = p0 * [1.10, .83, .78]; sombre = p0 * [.60, .46, .42]; clair = np.clip(p0 * [1.07, 1.05, 1.03], 0, 1); mix = lambda a, b, m: a * (1 - m[..., None]) + np.asarray(b) * m[..., None]; lum = p0 @ [.3, .59, .11]
    n1, n2, n3 = bruit(G + [0, 0, .31], 70 / e), bruit(G + [0, 0, .77], 260 / e), bruit(G + [0, 0, .13], 700 / e)
    plein = Image.new('L', (N, N), 0); dp = ImageDraw.Draw(plein)
    for q in f: dp.polygon(pix(p[list(q)]), fill=255)
    bord = distance_transform_edt(np.asarray(plein) > 0) * (x1 - x0) / N      # la distance au contour de la main : les lignes s'effacent avant d'y arriver
    # chaque pixel connaît son doigt : t le long du doigt, s de côté (en part de la demi-largeur)
    T, S, q_ = {}, {}, np.full((N, N), 9.); ou = np.zeros((N, N), int)
    for n, d in M.doigts.items():
        t, s = M.droite(G, n); tv, sv = M.droite(p, n); L = d['L'].sum(); a = np.linspace(.012 * e, L + .004 * e, 14); g = [np.abs(sv[(np.abs(tv - k) < .004 * e) & (np.abs(sv) < .016 * e)]).max(initial=.004 * e) for k in a]; ra = np.interp(t, a, g); T[n] = t; S[n] = s / ra; d['bout'] = tv[np.abs(sv) < .006 * e].max(); d['r'] = lambda k, a=a, g=g: np.interp(k, a, g)
        k = np.where((t > (.010 if n > 1 else .030) * e) & (t < d['bout'] + .006 * e), np.abs(S[n]), 9.); m = k < q_; q_[m] = k[m]; ou[m & (k < 1.6)] = n
    t = np.zeros((N, N)); s = np.zeros((N, N))
    for n in T: t[ou == n] = T[n][ou == n]; s[ou == n] = S[n][ou == n]
    gr = np.linspace(-1.7, 1.7, 400); b1 = lambda f_, k, x=None: np.interp(s if x is None else x, gr, bruit(np.stack([gr * f_ + k * 3.7, gr * 0 + k * 1.9 + .4, gr * 0 + k * .77], -1)))      # du bruit le long d'un pli

    def raies(n, centre, L, larg, forme, a0=1.):
        """Des plis en travers du doigt n, autour de `centre` : L = [(écart, force, part de la largeur)] ; forme(écart, s) : le dessin de la ligne."""
        out = np.zeros((N, N)); g = ou == n
        for k, (dt, fo, pa) in enumerate(L): z = n * 17 + k * 5 + centre * 900 / e; w = larg * mm * (.70 + .6 * b1(5., z)); i = g & (np.abs(t - centre) < 9 * mm); out[i] = np.maximum(out[i], (a0 * fo * (.75 + .4 * b1(3., z + 2)) * np.exp(-((t - centre - forme(dt * mm, s) - (b1(4.6, z + 1) - .5) * .9 * mm) / w) ** 2) * lisse(pa, pa * .72, np.abs(s)))[i])
        return out
    trait = lambda pts, l0, l1, force=1., n=70: trait_(pts, l0, l1, force, n)
    def trait_(pts, l0, l1, force, n):
        """Une ligne de la main : une courbe souple qui s'amincit."""
        k = splprep(np.array(pts, float).T, s=0, k=min(3, len(pts) - 1))[0]; q = np.stack(splev(np.linspace(0, 1, n), k), 1); q += (np.stack([bruit(np.stack([q[:, 0] * 160 / e, q[:, 1] * 160 / e, q[:, 0] * 0 + 3.3 + j], -1)) for j in (0, 5)], 1) - .5) * 1.1 * mm; im = Image.new('L', (N, N), 0); d = ImageDraw.Draw(im); P = pix(q); kx = N / (x1 - x0)
        for i in range(n - 1): w = l0 + (l1 - l0) * i / (n - 1); d.line([P[i], P[i + 1]], fill=int(255 * force * min(1, .15 + 5 * i / n) * (1 if i < n * .8 else 1 - .7 * (i / n - .8) / .2)), width=max(1, int(round(w * mm * kx))))
        return np.asarray(im, float) / 255.

    # ── le dos ──
    dos = np.ones((N, N, 3)) * p0; dos *= (.905 + .11 * n1 + .055 * n2 + .025 * n3)[..., None]; reseau = np.ones((N, N))
    for an in (32, -35, 85):
        a = np.radians(an + 12 * (n1 - .5)); w = np.stack([(X * np.cos(a) + Y * np.sin(a)) * 1000 / e, (Y * np.cos(a) - X * np.sin(a)) * 210 / e, X * 0 + an], -1); reseau = np.minimum(reseau, np.abs(bruit(w) - .5) * 2)
    dos = mix(dos, sombre, (.13 + .10 * age) * lisse(.22, .0, reseau) * (.4 + .6 * n1))
    for n, d in M.doigts.items():
        j = np.cumsum(d['L']); g = ou == n; racine = np.exp(-(((X - d['p'][0]) ** 2 + (Y - d['p'][1] - .001 * e) ** 2) / (.0085 * e) ** 2)); dos = mix(dos, rouge, .30 * racine * (n > 1)); dos = mix(dos, clair, .16 * racine ** 3 * (n > 1))
        for k, (c_, fo) in enumerate(((j[0] + .001 * e, 1.), (j[1] + .0005 * e, .75)) if n > 1 else ((j[0], .55), (j[1] + .0005 * e, .95))):
            dos = mix(dos, rouge, g * .42 * fo * np.exp(-((t - c_) / (.0075 * e)) ** 2 - (s / .95) ** 4)); ovale = lambda q, s_: q * (1 - .52 * np.clip(np.abs(s_), 0, 1.1) ** 2); LL = [(-5.0, .45, .75), (-3.5, .7, .88), (-2.2, .9, .95), (-1.0, .8, .9), (.2, 1., .97), (1.4, .75, .85), (2.6, .9, .95), (3.9, .6, .85), (5.2, .35, .7)] if k == 0 else [(-2.3, .5, .8), (-1.1, .8, .92), (0., 1., .95), (1.2, .7, .9), (2.4, .45, .75)]
            pl = raies(n, c_, LL, .42, ovale, fo); dos = mix(dos, sombre, pl * (.46 + .16 * age)); dos = mix(dos, clair, .10 * np.roll(pl, 5, 0) * (1 - pl))
        dos = mix(dos, rouge, g * .34 * lisse(d['bout'] - .020 * e, d['bout'] - .006 * e, t))
    if veines:
        v_ = np.zeros((N, N)); w_ = [p for p in ((-.010, -.030), (-.004, .012), (-.016, .040), (-.022, .070), (-.023, .092))], [(-.004, .012), (.006, .038), (.001, .066), (-.002, .096)], [(.016, -.030), (.017, .010), (.024, .044), (.022, .076), (.023, .098)], [(.006, .038), (.016, .058), (.022, .076)], [(-.016, .040), (-.030, .058), (-.034, .080)]
        for L in w_: v_ = np.maximum(v_, flou(Image.fromarray((trait([(a * e, b * e) for a, b in L], 2.6, 1.5) * 255).astype(np.uint8)), 4 * N / 1024))
        dos = dos * (1 - veines * v_[..., None] * np.array([.115, .045, .020])); dos = dos * (1 + veines * .035 * (np.roll(v_, 7, 1) - v_))[..., None]
    F = c.b.faces['body'][:, :4]; place = -np.ones(len(c.v), int); place[u] = np.arange(len(u)); on = Image.new('L', (N, N), 0); D = ImageDraw.Draw(on)
    for n, (pl, bo) in ONGLES.items():
        for k in pl + bo: D.polygon(pix([p[place[i]] for i in dict.fromkeys(F[k].tolist())]), fill=255)
    on = lisse(.42, .58, flou(on, 7 * N / 1024)); tour_ = flou(Image.fromarray((on * 255).astype(np.uint8)), 3.2 * N / 1024); fosse = np.clip(4 * tour_ * (1 - tour_), 0, 1) * (1 - .55 * on); rose = np.clip(mix(np.ones((N, N, 3)) * p0, p0 ** .72 * [1.08, .92, .88], np.full((N, N), .85)), 0, 1)
    for n, d in M.doigts.items():
        g = (ou == n) & (on > .01); 
        if not g.any(): continue
        ti = t[(ou == n) & (on > .5)]; a, b = ti.min(), ti.max(); h = np.clip((t - a) / (b - a), 0, 1); stries = b1(26., n); ong = rose * (.95 + .07 * stries + .06 * (h - .5))[..., None]
        ong = mix(ong, np.clip(p0 ** .55 * [1.03, 1.0, .97], 0, 1), .55 * lisse(.27, .19, h + .20 * s ** 2) * (n != 5)); li = b - (1.15 if soin else .8) * mm - .9 * mm * np.clip(1 - s ** 2, 0, 1) * 0; ong = mix(ong, [.93, .90, .84], .80 * lisse(li - .25 * mm, li + .25 * mm, t)); ong = mix(ong, rouge, .30 * np.exp(-((t - li + .5 * mm) / (.45 * mm)) ** 2)); dos = np.where(g[..., None], mix(dos, ong, on), dos)
    dos = mix(dos, sombre * .85, .48 * fosse); dos = mix(dos, clair, .22 * np.clip(np.roll(tour_, -9, 0) - tour_, 0, 1) * (1 - on))

    # ── la paume : plus claire et plus rose que le dos ──
    pm = p0 * (1 - .52 * (1 - lum)) + np.array([.90, .66, .55]) * .52 * (1 - lum); pr = pm * [1.05, .80, .76]; pj = np.clip(pm * [1.02, 1.02, .93], 0, 1); po = pm * [.70, .45, .40]; pau = np.ones((N, N, 3)) * pm; pau *= (.93 + .07 * n1 + .05 * n2 + .02 * n3)[..., None]; D_ = {n: d['p'] for n, d in M.doigts.items()}
    bosse = lambda x_, y_, rx, ry: np.exp(-((X - x_ * e) / (rx * e)) ** 2 - ((Y - y_ * e) / (ry * e)) ** 2); pau = mix(pau, pr, np.clip(.42 * bosse(.034, .045, .017, .026) + .40 * bosse(-.030, .042, .013, .030) + .36 * lisse(.45, .8, bruit(G + [0, 0, .5], 150 / e)) * .6, 0, 1)); pau = mix(pau, pj, .35 * bosse(.002, .058, .016, .026)); pau = mix(pau, pr, np.clip(sum(.30 * bosse(D_[n][0] / e, D_[n][1] / e - .001, .0075, .0065) for n in (2, 3, 4, 5)), 0, 1))
    for n, d in M.doigts.items():
        g = ou == n; j = np.cumsum(d['L']); pau = mix(pau, pr, g * .55 * lisse(d['bout'] - .024 * e, d['bout'] - .004 * e, t)); pau = mix(pau, pj, g * .22 * np.exp(-((t - (j[1] + d['bout']) / 2 * 1.0) / (.006 * e)) ** 2) * 0); droit = lambda q, s_: q + .5 * mm * s_ ** 2; arc = lambda q, s_: q - 1.1 * mm * np.clip(np.abs(s_), 0, 1.2) ** 2
        if n > 1: LL = [(j[0] + .0005 * e, [(-1.2, 1., 1.25), (.9, .85, 1.2), (-2.9, .35, .7), (2.7, .3, .6)], .55, droit), (j[1] - .0005 * e, [(0., 1., 1.25), (1.6, .35, .7), (-1.7, .25, .5)], .52, droit), (.0125 * e, [(-.9, .9, 1.3), (1.2, .75, 1.2)], .60, arc)]
        else: LL = [(j[1] - .0005 * e, [(-.8, 1., 1.25), (1.1, .7, 1.1), (-2.6, .3, .6)], .55, droit), (j[0] + .002 * e, [(-1., .8, 1.1), (1.4, .6, 1.)], .6, arc)]
        for c_, L, w, fo in LL: pau = mix(pau, pr, g * .30 * np.exp(-((t - c_) / (.004 * e)) ** 2)); pau = mix(pau, po, raies(n, c_, L, w, fo) * .74)
    P2, P3, P4, P5 = ((D_[n] / e)[:2] for n in (2, 3, 4, 5)); m_ = lambda *L: [(a * e, b * e) for a, b in L]; li = np.zeros((N, N))
    for L, a, b, fo in ((m_((P5[0] - .015, P5[1] - .012), (P5[0] + .004, P5[1] - .020), (P4[0], P4[1] - .024), (P3[0], P3[1] - .021), ((P2[0] + P3[0]) / 2 - .001, P3[1] - .006)), 1.0, .5, 1.),
                        (m_((P2[0] + .013, P2[1] - .027), (P2[0] - .004, P2[1] - .035), (P3[0], P3[1] - .046), (P4[0] - .003, P4[1] - .055), (P5[0] + .004, P5[1] - .066)), 1.0, .45, .95),
                        (m_((P2[0] + .012, P2[1] - .029), (P2[0] - .010, P2[1] - .042), (.013, .058), (.0065, .036), (.010, .012)), 1.05, .6, 1.),
                        (m_((.001, .020), (.002, .050), (.006, .086)), .5, .35, .50), (m_((-.026, -.0035), (-.004, -.006), (.026, -.0025)), .75, .7, .85), (m_((-.026, -.0105), (-.002, -.0125), (.025, -.0095)), .6, .5, .6),
                        (m_((-.030, .066), (-.018, .060), (-.010, .050)), .45, .3, .45), (m_((.020, .096), (.010, .098), (.000, .094)), .45, .3, .40)):
        li = np.maximum(li, trait(L, a, b, fo))
    for _ in range(46):                                  # les petites rides, au hasard, plus nombreuses au creux
        a = r_.uniform(-.034, .036), r_.uniform(.012, .094); an = r_.choice([.5, 1.2, 2.0, 2.7]) + r_.randn() * .25; l = r_.uniform(.004, .013); li = np.maximum(li, trait(m_(a, (a[0] + np.cos(an) * l * .5 + r_.randn() * .0008, a[1] + np.sin(an) * l * .5), (a[0] + np.cos(an) * l, a[1] + np.sin(an) * l)), .34, .28, r_.uniform(.12, .34), 14))
    li = flou(Image.fromarray((np.clip(li, 0, 1) * 255).astype(np.uint8)), .9 * N / 1024) * lisse(1.5 * mm, 8 * mm, bord); creux = flou(Image.fromarray((np.clip(li, 0, 1) * 255).astype(np.uint8)), 5 * N / 1024); pau = mix(pau, pr, .55 * creux); pau = mix(pau, po, .80 * li); pau *= (1 + .10 * (np.roll(creux, 6, 0) - creux))[..., None]
    fond = lisse(-.018 * e, -.030 * e, Y); pau = mix(pau, p0 * (.95 + .08 * n1[..., None]), .0 + fond); dos = mix(dos, p0 * (.95 + .08 * n1[..., None]), fond)      # au poignet, la peau rejoint celle du bras
    if voir: Image.fromarray((np.clip(np.concatenate([dos, pau], 1), 0, 1) * 255).astype(np.uint8)).save(voir)
    im = Image.fromarray((np.clip(np.concatenate([dos, pau], 1), 0, 1) * 255).astype(np.uint8)).resize((cote * 2, cote), Image.LANCZOS); return im, on

def mains(c, peau, tris=3000, niveau=1, cote=256, **k):
    """Les deux mains : lissées, avec leur place sur la peinture (dos à gauche, paume à droite) et l'éclat des ongles. La peinture reste dans `c.peinture`."""
    import bpy
    from persos import Piece, PEAU, hx, I
    c.peinture, ongles = peindre_mains(c, peau, cote, **k); out = []
    for s in 'GD':
        M = Main(c, s); u, f = choisir(c, s); p = M.plat(u); n = ct.normales(p, f) * M.droit; x0, x1, y0, y1 = cadre(p, c.e); a = (p[:, 0] - x0) / (x1 - x0); b = (y1 - p[:, 1]) / (y1 - y0); o = ct.objet('main', c.v[u], f, c.W[u])
        for nom, g in (('ma', a), ('mb', b), ('mc', .5 + .5 * n[:, 2])):
            q = o.vertex_groups.new(name=nom)
            for i, x in enumerate(g): q.add([i], float(np.clip(x, 0, 1)), 'REPLACE')
        if niveau: m = o.modifiers.new('s', 'SUBSURF'); m.levels = m.render_levels = niveau
        total = sum(len(q) - 2 for q in f) * 4 ** niveau
        if total > tris: m = o.modifiers.new('d', 'DECIMATE'); m.ratio = tris / total; m.use_collapse_triangulate = True
        v, f, W, x = ct.lire(o); bpy.data.objects.remove(o); q = Piece('main', v, f, W, hx(peau) * .97, PEAU, uv=np.stack([.5 * x['ma'], 2 / 3 + x['mb'] / 3], 1), couche=.04 + .42 * x['mc'])
        N = len(ongles); q.s = ongles[np.clip((x['mb'] * N).astype(int), 0, N - 1), np.clip((x['ma'] * N).astype(int), 0, N - 1)] * (x['mc'] < .45)
        out.append(q)
    return out

def planche(visage, pieces, c):
    """La peinture d'un personnage : le visage en haut (deux tiers), les mains dessous (dos, paume). Les pièces du visage suivent."""
    from persos import PEAU
    from PIL import Image
    n = visage.size[0]; im = Image.new('RGB', (n, n * 3 // 2)); im.paste(visage, (0, 0)); im.paste(c.peinture if c.peinture.size == (n, n // 2) else c.peinture.resize((n, n // 2), Image.LANCZOS), (0, n))
    for p in pieces: m = (p.m == PEAU) & (p.k > .5); p.uv[m, 1] = np.clip(p.uv[m, 1], 0, 1) * 2 / 3
    return im
