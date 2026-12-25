"""Les tenues, avec tout ce qu'on oublie : cols, pattes, boutons, poches, ourlets, ceinturons, rubans. Chaque fonction rend une liste de pièces."""
from finir import *
from scipy.ndimage import median_filter

AV, HAUT_Y = np.array([0, 0, 1.]), np.array([0, 1., 0])
def sous_le_col(v, k0, e, T, Rb, yb, c=None):
    """Le corps du vêtement rentre sous son col : il vient mourir contre le cou, et rien ne remonte devant."""
    d = v.v - k0; th = np.arctan2(d[:, 0], -d[:, 2]); r = np.hypot(d[:, 0], d[:, 2]); rb = np.interp(th, T, Rb); y = d[:, 1] - yb(th); w = lisse(-.045 * e, -.002 * e, y) * lisse(rb + .045 * e, rb + .016 * e, r); r1 = r * (1 - w) + (rb + .0020 * e) * w; sur_ = (y > -.002 * e) & (r < rb + (.012 + .022 * lisse(.012 * e, .030 * e, y)) * (1 - .75 * np.sin(th) ** 4) * e); r1 = np.where(sur_, rb - .006 * e, r1); y1 = np.where(sur_, np.minimum(y, .004 * e), y)
    pente = .002 * e + .30 * np.maximum(r1 - rb, 0); y1 = np.where((r1 < rb + .055 * e) & (y1 > pente) & ~sur_, pente, y1); q = np.stack([k0[0] + np.sin(th) * r1, k0[1] + yb(th) + y1, k0[2] - np.cos(th) * r1], 1); loin = (np.abs(y) > .12 * e) | (r > rb + .12 * e); q[loin] = v.v[loin]
    if c is not None:                                    # les épaules montent vers le cou : l'étoffe passe toujours par-dessus la peau
        an = arbre(Piece('x', c.v, c.faces, c.W, 1, 0)); de = np.zeros(len(q)); M_ = np.zeros_like(q); pr = np.nonzero(~loin & (np.abs(y) < .10 * e))[0]
        for i in pr: p, m, _, d_ = an.find_nearest(Vector(q[i])); m = np.array(m); s_ = (q[i] - np.array(p)) @ m; M_[i] = m; de[i] = max(0, .0045 * e * lisse(rb[i] - .004 * e, rb[i] + .006 * e, r1[i]) + .0010 - s_) if d_ < .04 else 0
        dl = ct.adoucir_maille(np.stack([de, de * 0, de * 0], 1), v.f, np.ones(len(q)), 3)[:, 0]; q = q + M_ * np.maximum(de, dl)[:, None]
    if v.n is not None: k = np.clip(np.linalg.norm(q - v.v, axis=1) / .003, 0, 1)[:, None]; n = v.n * (1 - k) + ct.normales(q, v.f) * k; v.n = n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
    v.v = q; return v

def col_profil(c, sur, dos_, dev, h=(.040, .036), ouvre=2.95, biais=0., couleur='#ffffff', doublure=None, genre=TISSU, y0=(.010, -.014), ecart=.006, n=52, nom='col', rentre=0.):
    """Un col autour du cou. Profils : (écart, hauteur relative, 1 si l'on voit la doublure), du bas du dehors au bas du dedans ; `dos_` derrière, `dev` devant."""
    e = c.e; k0 = c.p('cou') + np.array([0, -.004, .005]) * e; nu = arbre(Piece('x', c.v, c.faces, 0, 1, 0)); V, C = [], []; m = len(dos_); ex, do = (hx(q) if isinstance(q, str) else np.asarray(q) for q in (couleur, doublure or couleur))
    R_ = np.full(n, np.nan); TH = -ouvre + biais + np.arange(n) / (n - 1) * 2 * ouvre
    for i, th in enumerate(TH):
        q = nu.ray_cast(V3(k0), V3([np.sin(th), 0, -np.cos(th)]), .16)[0]
        if q is not None: R_[i] = np.linalg.norm((np.array(q) - k0) * [1, 0, 1])
    g_ = np.isfinite(R_); R_ = np.interp(np.arange(n), np.arange(n)[g_], R_[g_]) if g_.any() else np.full(n, .060 * e)
    for _ in range(4): R_[1:-1] = .5 * R_[1:-1] + .25 * (R_[:-2] + R_[2:])
    if rentre: T_ = np.linspace(-np.pi, np.pi, 145); kd = lambda th: lisse(ouvre, ouvre - 1.9, np.abs(th - biais)); sous_le_col(sur, k0, e, T_, np.interp(T_, TH, R_) + ecart * e, lambda th: (y0[0] * kd(th) + y0[1] * (1 - kd(th)) + rentre) * e, c)
    for i, th in enumerate(TH):
        d = np.array([np.sin(th), 0, -np.cos(th)]); k = lisse(ouvre, ouvre - 1.9, abs(th - biais)); r = R_[i] + ecart * e
        for a, b in zip(dos_, dev): x, y = a[0] * k + b[0] * (1 - k), a[1] * k + b[1] * (1 - k); V.append(k0 + d * (r + x * e) + [0, (y * (h[0] * k + h[1] * (1 - k)) + y0[0] * k + y0[1] * (1 - k)) * e, 0]); C.append(do if a[2] else ex)
    V = np.array(V); F = [[i * m + j, i * m + j + 1, (i + 1) * m + j + 1, (i + 1) * m + j] for i in range(n - 1) for j in range(m - 1)]; g = ct.normales(V, F); s = int(np.argmax([a[1] for a in dos_]))
    if (g[s::m] @ HAUT_Y).mean() < 0: F = [q[::-1] for q in F]
    W = (poids_proches(V, sur) * .6 + poids_proches(V, Piece('x', c.v, c.faces, c.W, 1, 0)) * .4).reshape(n, m, -1); W[..., I['cou']] += W[..., I['tete']] + W[..., I['machoire']]; W[..., I['tete']] = W[..., I['machoire']] = 0
    for _ in range(40): W[1:-1] = .5 * W[1:-1] + .25 * (W[:-2] + W[2:]); W[0], W[-1] = .5 * (W[0] + W[1]), .5 * (W[-1] + W[-2])      # une étoffe raide : d'un point au suivant, rien ne saute
    W = W * .45 + W.mean(1, keepdims=True) * .55; return Piece(nom, V, F, W.reshape(n * m, -1), np.array(C), genre)
OFFICIER = [(.000, .0, 1), (.001, .55, 1), (.0025, .96, 1), (.006, 1.08, 0), (.011, 1.02, 0), (.0155, .55, 0), (.019, -.02, 0), (.0165, -.06, 1), (.013, .30, 1)]
OFFICIER_DEV = [(.000, .0, 1), (.001, .55, 1), (.0025, .96, 1), (.007, 1.06, 0), (.013, .92, 0), (.0205, .28, 0), (.027, -.52, 0), (.0235, -.56, 1), (.018, .1, 1)]
MONTANT = [(.0, .0, 0), (.0012, .5, 0), (.0022, .93, 0), (.001, 1.02, 0), (-.0016, .95, 1), (-.0028, .4, 1)]

def unir_(*q): return Piece('x', np.concatenate([x.v for x in q]), [[i + d for i in f] for x, d in zip(q, np.cumsum([0] + [len(x.v) for x in q])) for f in x.f], np.concatenate([x.W for x in q]), 1, 0)

def rond(c, sur, y, h, couleur, genre, ep=.0036, n=96, incline=0., nom='ceinture', rang=6, ecart=.0015, dedans=False, portee=.55, tendu=.026, poids=None, creux=0.):
    """Une ceinture : une bande qui fait le tour, avec ses piqûres."""
    e = c.e; v, f = anneau(arbre(sur), np.array([0, y, c.p('ventre')[2] + .02]), np.array([0, 1, incline]), AV, h * e, ep * e, n=n, rang=rang, ecart=ecart, portee=portee, dedans=dedans, tendu=tendu, creux=creux); uv = np.stack([.01 + np.repeat(np.arange(n) / n * .95 / 2.6, rang), .02 + .96 * np.tile(np.linspace(0, 1, rang), n)], 1); return Piece(nom, v, f, poids_proches(v, poids or sur), hx(couleur) if isinstance(couleur, str) else couleur, genre, uv=uv)

def travers(c, sur, cote, l, couleur, genre, ep=.0036, n=80, rang=5, ecart=.002, nom='baudrier', taille=None):
    """La bretelle : de l'épaule à la ceinture (`taille`), sous laquelle elle finit."""
    v, f = sangle(c, sur, 1, cote=cote, largeur=l, epais=ep, n=n, rang=rang, ecart=ecart, bas=None if taille is None else (taille - c.p('bassin')[1]) / c.e, tendu=.014); uv = np.stack([.01 + np.repeat(np.arange(n) / n * 1.7 / 2.6, rang), .02 + .96 * np.tile(np.linspace(0, 1, rang), n)], 1); return Piece(nom, v, f, poids_proches(v, sur), hx(couleur) if isinstance(couleur, str) else couleur, genre, uv=uv)

def poignets(c, sur, h, couleur, genre, ep=.0022, recul=.030, bouton_=None):
    out = []; a = arbre(sur); e = c.e
    for s, z in (('G', 1), ('D', -1)):
        k, m = c.p('avantbras' + s), c.p('main' + s); d = u_(m - k); r, f = anneau(a, m - d * recul * e, d, AV, h * e, ep * e, n=30, rang=5, ecart=.0012, portee=.10 * e, dedans=True); uv = np.stack([.01 + np.repeat(np.arange(30) / 30 * .25 / 2.6, 5), .02 + .96 * np.tile(np.linspace(0, 1, 5), 30)], 1); out.append(Piece('poignet', r, f, poids_proches(r, sur), hx(couleur) if isinstance(couleur, str) else couleur, genre, uv=uv))
        if bouton_: N = u_(np.array([z, .1, -.4]) - d * (np.array([z, .1, -.4]) @ d)); out += boutons(sur, a, [m - d * (recul + g) * e + N * .05 for g in (0, .020)], bouton_[0] * e, bouton_[1], bouton_[2], N, sort=ep * e + .002)
    return out

def patte_devant(c, sur, y1, y0, l, couleur, genre, n_boutons=0, bout=(.0055, '#cdb06a', METAL), x=.0, ep=.0026):
    """La patte de boutonnage et ses boutons, du haut `y1` au bas `y0`."""
    e = c.e; a = arbre(sur); P_ = [[x * e, y, .28] for y in np.linspace(y1, y0, 12)]; out = [bande(sur, a, P_, l * e, ep * e, couleur, genre, 'patte', vers=AV, lisse_=3)] if l else []
    if n_boutons: out += boutons(sur, a, [[x * e, y, .28] for y in np.linspace(y1 - .022 * e, y0 + .02 * e, n_boutons)], bout[0] * e, bout[1], bout[2], AV, sort=(ep if l else 0) * e + .0022)
    return out

def tunique(c, v, col, Q, femme):
    """Les finitions d'un kameez."""
    e = c.e; cou = c.p('cou')[1]; out = []; col_ = None if femme else col_profil(c, v, MONTANT, MONTANT, h=(.032, .028), ouvre=3.0, couleur=col * 1.05, genre=TISSU, rentre=.006); bo = ourlets(v, .014, .0026, garder=None if femme else lambda m, q: m[1] < cou - .07 * e); out += [bo] if bo else []
    if femme:                                            # encolure, plastron et poignets brodés
        b = Q.get('brode', Q['coiffe'][2]); a = arbre(v); out.append(bande(v, a, [[x * e, cou + y * e, .28] for x, y in ((-.055, .004), (-.050, -.020), (-.038, -.046), (-.020, -.064), (0, -.070), (.020, -.064), (.038, -.046), (.050, -.020), (.055, .004))], .026 * e, .0022 * e, b, BRODERIE, 'galon', vers=AV)); out.append(bande(v, a, [[0, y, .28] for y in np.linspace(cou - .066 * e, cou - .235 * e, 10)], .036 * e, .0020 * e, b, BRODERIE, 'galon', vers=AV)); out += poignets(c, v, .034, b, BRODERIE, recul=.034)
    else:
        out.append(col_); out += patte_devant(c, v, cou - .020 * e, cou - .215 * e, .034, col * 1.04, TISSU, 4 if 'gilet' not in Q else 2, (.0050, '#e9e2d0', GOMME)); out += poignets(c, v, .040, col * 1.04, TISSU, bouton_=(.0045, '#e9e2d0', GOMME))
        if 'gilet' not in Q and Q['st'] > 1.5: out += poche(v, arbre(v), [.085 * e, c.p('poitrine')[1] + .0 * e, .1], u_([.25, 0, 1]), HAUT_Y, .095 * e, .105 * e, col, TISSU, rabat=0, ep=.0016, bombe=.0015)
    return out

def gilet_fini(c, g, couleur):
    e = c.e; a = arbre(g); out = [g]; bo = ourlets(g, .012, .0034, couleur=couleur); out += [bo] if bo else []; y = c.p('dos')[1]
    for z in (1, -1): out.append(bande(g, a, [poser_sur(a, np.array([z * x * e, y - (.040 - .004 * k) * e, .3]), AV)[0] for k, x in enumerate((.070, .086, .102, .118, .130))], .016 * e, .0030 * e, hx(couleur) * .82, LAINE, 'poche', vers=u_([z * .62, 0, 1]), pas=.008))
    return out + boutons(g, a, [[.037 * e, yy, .3] for yy in np.linspace(c.p('poitrine')[1] - .02 * e, y - .10 * e, 4)], .0062 * e, '#3a2a1a', GOMME, AV, sort=.0024)

def rubans(c, v, y, x, couleurs, cols=4, l=.030, h=.0095):
    """Des barrettes de décorations, chacune avec ses rayures."""
    e = c.e; a = arbre(v); out = []; r = np.random.RandomState(3); m = len(couleurs)
    for k in range(m):
        i, j = k % cols, k // cols; C = np.array([(x + (i - (cols - 1) / 2) * l * 1.03) * e, y - j * h * 1.12 * e, .1]); V, F = plaquer(a, C, u_([x * 3, .02, 1]), HAUT_Y, l * e, h * e, .0022, nx=9, ny=3, ecart=.004); n = 11; col = np.tile([hx(couleurs[k][(abs(q - 5)) * len(couleurs[k]) // 6]) for q in range(n)], (5, 1)); out.append(Piece('ruban', V, F, poids_proches(V, v), np.array(col), TISSU))
    return out

def medaille(c, v, C, ruban_, metal='#d9b04a', r=.016):
    e = c.e; a = arbre(v); C = np.asarray(C, float); p, n = poser_sur(a, C, AV); out = []; V, F = plaquer(a, C, AV, HAUT_Y, .026 * e, .034 * e, .002, nx=7, ny=5, ecart=.005); out.append(Piece('ruban', V, F, poids_proches(V, v), np.tile([hx(ruban_[abs(i - 4) * len(ruban_) // 5]) for i in range(9)], (7, 1)), TISSU)); q = p - np.array([0, .017 + r, 0]) * e + n * .009; w = poids_proches(p[None], v); K = 16
    V = [q + n * .003]; [V.append(q + np.array([np.cos(t) * rr, np.sin(t) * rr, 0]) * e + n * z) for i, (rr, z) in enumerate(((r * .42, .0028), (r * .5, .0012), (r, .0010), (r * .98, -.0015))) for t in np.arange(K) / K * 2 * np.pi]; V = np.array(V); o = 1 + 2 * K; et = np.tile([1., .62], K // 2); V[o:o + K] = q + (V[o:o + K] - q) * et[:, None]; V[o + K:o + 2 * K] = q + (V[o + K:o + 2 * K] - q) * et[:, None]
    return out + [Piece('medaille', V, [[0, 1 + k, 1 + (k + 1) % K] for k in range(K)] + [[1 + i * K + k, 1 + (i + 1) * K + k, 1 + (i + 1) * K + (k + 1) % K, 1 + i * K + (k + 1) % K] for i in range(3) for k in range(K)], np.tile(w, (len(V), 1)), hx(metal), METAL)]

def bord_cote(c, v0, h, couleur, ep=.0030, e_=None, n=72, K=7, sous=None):
    """Le bord-côte d'un sweat : il prolonge l'étoffe et resserre un peu les hanches."""
    e = e_ or c.e; o = c.p('bassin'); a = arbre(v0); y, ou = bas_de(v0.v, v0.f, o); t = np.arange(n) / n * 2 * np.pi; y1 = np.fft.rfft(ou(t)); y1[4:] = 0; y1 = np.fft.irfft(y1, n); y1 = y1 + max(0, (ou(t) - y1).max()) + .006 * e; R = np.zeros(n)
    for i in range(n): d = np.array([np.sin(t[i]), 0, np.cos(t[i])]); q = a.ray_cast(V3(np.array([o[0], y1[i], o[2]]) + d * .5), V3(-d), .5)[0]; R[i] = np.nan if q is None else (np.array(q) - o) @ d
    g = np.isfinite(R); R = np.interp(np.arange(n), np.nonzero(g)[0], R[g], period=n); f = np.fft.rfft(R); f[9:] = 0; R = np.maximum(np.fft.irfft(f, n), R - .004 * e); u = np.linspace(0, 1, K); pr = np.array([.0, .9, 1.05, 1.0, .95, .8, -1.6]); mi = np.zeros((K, n))
    if sous is not None:
        b_ = arbre(sous)
        for k in range(K):
            for i in range(n): d = np.array([np.sin(t[i]), 0, np.cos(t[i])]); q = b_.ray_cast(V3(np.array([o[0], y1[i] + .004 * e - u[k] * h * e, o[2]]) + d * .5), V3(-d), .5)[0]; mi[k, i] = 0 if q is None else (np.array(q) - o) @ d + .0045 * e
        for _ in range(3): mi = np.maximum(mi, .5 * mi + .25 * (np.roll(mi, 1, 1) + np.roll(mi, -1, 1)))
    V = np.stack([np.stack([o[0] + np.sin(t) * r, y1 + .004 * e - z * h * e, o[2] + np.cos(t) * r], 1) for z, r in ((z, np.maximum(R + (.0012 + ep * p) * e - .005 * e * z * z, m_ - .004 * e * (z == 1))) for z, p, m_ in zip(u, pr, mi))], 1).reshape(-1, 3); F = [[i * K + k, i * K + k + 1, (i + 1) % n * K + k + 1, (i + 1) % n * K + k] for i in range(n) for k in range(K - 1)]
    if (ct.normales(V, F) * (V - o) * [1, 0, 1]).sum() < 0: F = [q[::-1] for q in F]
    return Piece('cote', V, F, poids_proches(V, v0), hx(couleur), TRICOT)

def paquetage(c, v, toile='#6e6541', laine='#5b5136', cuir='#4a3a22'):
    """Le havresac et sa couverture roulée : un sac de toile bombé, son rabat, deux sangles à boucle. Il suit d'un bloc le dos qu'il touche."""
    e = c.e; a = arbre(v); yp = c.p('poitrine')[1] - .035 * e; dos = lambda y: a.ray_cast(V3((.03, y, -.7)), V3((0, 0, 1)))[0][2]; zi = min(dos(yp), dos(yp + .10 * e), dos(yp - .10 * e)) - .004 * e; hw, hh, hd = .134 * e, .146 * e, .052 * e; o = np.array([0, yp, zi - hd]); W = poids_proches(np.array([[0, yp, zi + .01 * e]]), v)[0]; bloc_ = lambda n: np.tile(W, (n, 1)); out = []; A, B = 44, 17; po_ = lambda x, k: np.sign(x) * np.abs(x) ** k
    ph = np.linspace(-np.pi / 2, np.pi / 2, B); th = np.arange(A) / A * 2 * np.pi; V = np.array([[hw * po_(np.cos(p), .30) * po_(np.cos(t), .34), hh * po_(np.sin(p), .36), hd * po_(np.cos(p), .30) * po_(np.sin(t), .42)] for p in ph for t in th]); ex = V[:, 2] < 0; V[:, 2] -= ex * (.012 * e * (1 - (V[:, 0] / hw) ** 2) * (1 - (V[:, 1] / hh) ** 2) + .010 * e * lisse(.3, -1, V[:, 1] / hh) * (np.abs(V[:, 0]) < hw * .98)); V = V + (bruit(V, 24)[:, None] - .5) * .010 * e * np.sign(V) * [1, .6, 1]
    F = [[b * A + i, b * A + (i + 1) % A, (b + 1) * A + (i + 1) % A, (b + 1) * A + i] for b in range(B - 1) for i in range(A)]
    if (ct.normales(V, F) * V).sum() < 0: F = [q[::-1] for q in F]
    V = V + o; col = hx(toile) * (.86 + .26 * bruit(V, 26)[:, None]); out.append(Piece('musette', V, F, bloc_(len(V)), col, SERGE)); sac = arbre(out[0]); V = []; na, nx = 26, 19
    for i in range(na):                                  # le rabat : du dos, par-dessus, jusqu'à mi-hauteur
        al = np.radians(-28 + 118 * i / (na - 1)); d = np.array([0, np.cos(al), -np.sin(al) * .62]); d /= np.linalg.norm(d)
        for x in np.linspace(-1, 1, nx): h = sac.ray_cast(V3(o + [np.clip(x, -.94, .94) * hw, 0, 0] + d * .5), V3(-d), .6)[0]; h = o + d * hh if h is None else np.array(h); V.append(h + d * .0078 * e + [(x - np.clip(x, -.94, .94)) * hw * 1.5, -.004 * e * lisse(.90, 1, abs(x)), 0])
    F = [[i * nx + k, i * nx + k + 1, (i + 1) * nx + k + 1, (i + 1) * nx + k] for i in range(na - 1) for k in range(nx - 1)]; V = np.array(V)
    if (ct.normales(V, F) * (V - o)).sum() < 0: F = [q[::-1] for q in F]
    r = Piece('musette', V, F, bloc_(len(V)), hx(toile) * 1.05 * (.88 + .22 * bruit(V, 26)[:, None]), SERGE); ens = arbre(out[0], r); out += [r, ourlets(r, .010, .0030)]; plein = out[0]
    for x in (-.062, .062):
        s = bande(plein, ens, [[x * e, yp + y * e, zi - .4] for y in np.linspace(.105, -.128, 16)], .022 * e, .0026 * e, '#7a7048', SANGLE, 'sangle', vers=np.array([0, 0, -1.])); s.W = bloc_(len(s.v)); k = boucle(plein, arbre(plein, r, s), [x * e, yp - .046 * e, zi - .3], [0, 0, -1.], HAUT_Y, .032 * e, .024 * e, '#8d7a45', ep=.0022, sort=.003); k.W = bloc_(len(k.v)); out += [s, k]
    ry = .050 * e; ro = np.array([0, yp + hh + ry * .80, zi - ry - .006 * e]); L = .176 * e; sp = [(0, -1.0), (.20, -1.01), (.24, -.985), (.44, -1.0), (.48, -.975), (.68, -.99), (.72, -.965), (.90, -.975), (1.0, -.95), (1.03, -.80), (1.02, -.52), (.93, -.44), (1.02, -.36), (1.04, 0)]; sp = sp + [(r_, -x) for r_, x in sp[-2::-1]]; m = tour([(r_ * ry, x * L) for r_, x in sp], 30, 'x', couleur=laine, genre=LAINE).salit(.30, 30).tremble(.0030 * e, 26).va(*ro).piece('couverture', 0); m.W = bloc_(len(m.v)); out.append(m)
    for x in (-.44, .44): t = np.arange(24) / 24 * 2 * np.pi; s = tube([ro + [x * L, np.cos(q) * ry * 1.00, np.sin(q) * ry * 1.00] for q in t], .0042 * e, 6, ferme=True, couleur=cuir, genre=CUIR).piece('sangle', 0); s.W = bloc_(len(s.v)); out.append(s)
    return out

def uniforme(c, v, col, Q, taille, sangles=()):
    """Vareuse d'officier ou de troupe : col rabattu, patte, quatre poches, pattes d'épaule, ceinturon."""
    e = c.e; cou = c.p('cou')[1]; po = c.p('poitrine')[1]; G_ = Q.get('etoffe', SERGE); out = []; bo = ourlets(v, .016, .0032); out += [bo] if bo else []; a = arbre(v); ae = arbre(v, *sangles); laiton = Q.get('laiton', '#c9a24a'); revers = Q.get('revers')
    out.append(col_profil(c, v, OFFICIER, OFFICIER_DEV, h=(.036, .034), ouvre=2.98, couleur=Q.get('col_c', col * 1.04), genre=G_, n=60)); out += patte_devant(c, v, cou - .028 * e, v.v[:, 1].min() + .02, .040, col * 1.03, G_, 6, (.0082, laiton, METAL), ep=.0030)
    for z in (1, -1):
        out += poche(v, a, [z * .090 * e, po - .002 * e, .1], u_([z * .28, .04, 1]), HAUT_Y, .108 * e, .118 * e, col, G_, rabat=.36, ep=.0030, bombe=.004, pointe=.010 * e, bout=(.0068 * e, laiton), soufflet=True)
        if taille - v.v[:, 1].min() > .20 * e: out += poche(v, a, [z * .118 * e, taille - .125 * e, .1], u_([z * .55, .10, 1]), HAUT_Y, .130 * e, .130 * e, col, G_, rabat=.34, ep=.0040, bombe=.007, bout=(.0068 * e, laiton))
    for s, z in (('G', 1), ('D', -1)):                   # pattes d'épaule
        o = c.p('bras' + s); C = np.array([o[0] - z * .040 * e, o[1] + .1, o[2] - .004]); V, F = plaquer(ae, C, u_([z * .22, 1, 0]), u_([0, 0, -1.]), .118 * e, .046 * e, .0030, nx=13, ny=5, raide=.6, forme=lambda s_, t: ((-z * .010 * e * (1 - abs(t))) * (s_ * z < 0) * abs(s_), 0), ecart=.0014); aq = arbre(Piece('x', V, F, 0, 1, 0)); out.append(Piece('epaulette', V, F, poids_proches(V, v), hx(Q['epaule']) if 'epaule' in Q else col * .86, G_)); K = Q.get('grade', 0)
        for k in range(K): out += boutons(v, aq, [[o[0] - z * (.000 + .024 * k) * e, o[1] + .1, o[2] - .004]], .0078 * e, laiton, METAL, HAUT_Y, sort=.0016)
        out += boutons(v, aq, [[o[0] - z * .088 * e, o[1] + .1, o[2] - .004]], .0055 * e, laiton, METAL, HAUT_Y, sort=.0014)
    out += poignets(c, v, .055, col * .95, G_, bouton_=(.0055, laiton, METAL)); bc = Q.get('ceinture', '#4a2f1b'); sg = list(sangles)
    if Q.get('baudrier', True): sg.append(travers(c, unir_(v, *[x for x in out if x.nom == 'patte']), -1, .026, bc if not Q.get('brelage') else '#6d6440', CUIR if not Q.get('brelage') else SANGLE, taille=taille))
    ce = rond(c, unir_(v, *sg), taille, .052, bc, CUIR if not Q.get('brelage') else SANGLE, ep=.0042, poids=v); out += sg + [ce, boucle(v, arbre(v, ce), [0, taille, .3], AV, HAUT_Y, .052 * e, .050 * e, laiton, ep=.0040, sort=.0040)]
    if 'pattes_col' in Q:
        for z in (1, -1): V, F = plaquer(arbre(*[x for x in out if x.nom == 'col']), np.array([z * .052, cou - .030 * e, c.p('cou')[2] + .070]), u_([z * .75, .35, .8]), u_([z * .55, .75, -.2]), .017 * e, .034 * e, .0018, nx=5, ny=7, ecart=.0012); out.append(Piece('pattes', V, F, poids_proches(V, v), hx(Q['pattes_col']), TISSU))
    return out

def pied_de_col(c, sur, k0, T, Rb, yb, couleur, genre, pas=.0095, rangs=6, sort=.0030, n=128):
    """Sous le col, une bande couchée sur la peau rejoint le vêtement : aucun jour ne laisse voir le cou."""
    e = c.e; u, f = ct.sous_maillage(c.v, c.faces, c.W[:, [I['tete'], I['machoire']]].sum(1) < .5); a = arbre(Piece('x', c.v[u], f, 0, 1, 0)); V = np.zeros((n, rangs, 3)); M = np.zeros_like(V); th = np.linspace(-np.pi, np.pi, n, endpoint=False)
    for i, t in enumerate(th):
        d = np.array([np.sin(t), 0, -np.cos(t)]); p = k0 + d * np.interp(t, T, Rb) + [0, yb(t) + .014 * e, 0]
        for k in range(rangs): q, m, _, _ = a.find_nearest(V3(p)); q, m = np.array(q), np.array(m); V[i, k] = q; M[i, k] = m; s = d * .8 - HAUT_Y * .6; s = s - m * (s @ m); p = q + s / max(np.linalg.norm(s), 1e-6) * pas * e
    for _ in range(3): V = V * .5 + .25 * (np.roll(V, 1, 0) + np.roll(V, -1, 0)); M = M * .5 + .25 * (np.roll(M, 1, 0) + np.roll(M, -1, 0))
    for i in np.ndindex(n, rangs): q, m, _, _ = a.find_nearest(V3(V[i])); V[i] = np.array(q) + np.array(m) * sort * e      # lissée, elle repasse au-dessus de la peau
    F = [[i * rangs + k, i * rangs + k + 1, (i + 1) % n * rangs + k + 1, (i + 1) % n * rangs + k] for i in range(n) for k in range(rangs - 1)]; V, M = V.reshape(-1, 3), M.reshape(-1, 3)
    if (ct.normales(V, F) * M).sum(1).mean() < 0: F = [q[::-1] for q in F]
    w = np.tile(np.linspace(.5, 1, rangs), n)[:, None]; W = poids_proches(V, sur) * w + poids_proches(V, Piece('x', c.v, c.faces, c.W, 1, 0)) * (1 - w); W[:, I['cou']] += W[:, I['tete']] + W[:, I['machoire']]; W[:, I['tete']] = W[:, I['machoire']] = 0
    return Piece('piedcol', V, F, W, np.asarray(couleur), genre, uv=np.stack([np.repeat(th * .07, rangs), np.tile(np.arange(rangs) * pas, n)], 1))

def col_mao(c, v, couleur, fil, h=(.047, .040), y0=(.016, -.034), ouvre=3.03, n=88):
    """Un col droit de soie : il part de la base du cou, plus bas devant que derrière, suit le cou, s'arrondit aux deux pointes ; un liseré court sur son bord. Le corps de la veste rentre dessous."""
    e = c.e; k0 = c.p('cou') + np.array([0, -.004, .005]) * e; nu = arbre(Piece('x', c.v, c.faces, 0, 1, 0)); TH = np.linspace(-ouvre, ouvre, n); av = lambda th: .5 - .5 * np.cos(th)
    yb = lambda th: (y0[0] * (1 - av(th)) + y0[1] * av(th)) * e; hh = lambda th: (h[0] * (1 - av(th)) + h[1] * av(th)) * (.55 + .45 * np.sqrt(np.clip((ouvre - np.abs(th)) / .16, 0, 1))) * e
    def rayon(TH, Y):
        R = np.full(len(TH), np.nan)
        for i, (t, y) in enumerate(zip(TH, Y)):
            q = nu.ray_cast(V3(k0 + [0, y, 0]), V3([np.sin(t), 0, -np.cos(t)]), .16)[0]
            if q is not None: R[i] = np.linalg.norm((np.array(q) - k0) * [1, 0, 1])
        g = np.isfinite(R); R = np.interp(np.arange(len(R)), np.arange(len(R))[g], R[g])
        for _ in range(8): R[1:-1] = .5 * R[1:-1] + .25 * (R[:-2] + R[2:])
        return R
    T = np.linspace(-np.pi, np.pi, 181); Rb, Rh = rayon(T, yb(T)), rayon(T, yb(T) + .8 * hh(np.clip(T, -ouvre, ouvre))); Rb = np.minimum(Rb, Rh * 1.16 + .004 * e)
    sous_le_col(v, k0, e, T, Rb, yb, c)
    PR = [(.0050, -.10, 0), (.0056, .02, 0), (.0054, .45, 0), (.0056, .90, 0), (.0068, .925, 1), (.0074, .965, 1), (.0060, 1.01, 1), (.0036, 1.01, 1), (.0024, .96, 1), (.0022, .45, 1), (.0020, .0, 1)]; V, C = [], []; a, b = np.interp(TH, T, Rb), np.interp(TH, T, Rh)
    for i, t in enumerate(TH):
        for x, u, k in PR: V.append(k0 + np.array([np.sin(t), 0, -np.cos(t)]) * (a[i] + (b[i] - a[i]) * u / .8 + x * e) + [0, yb(t) + u * hh(t), 0]); C.append(hx(fil) if k else np.asarray(couleur))
    V, C, m = np.array(V), np.array(C), len(PR); F = [[i * m + j, i * m + j + 1, (i + 1) * m + j + 1, (i + 1) * m + j] for i in range(n - 1) for j in range(m - 1)]; F += [[j, j + 1, m - 2 - j, m - 1 - j] for j in range(m // 2)] + [[(n - 1) * m + q for q in (m - 1 - j, m - 2 - j, j + 1, j)] for j in range(m // 2)]
    if (ct.normales(V, F)[6::m] @ HAUT_Y).mean() < 0: F = [q[::-1] for q in F]
    W = (poids_proches(V, v) * .5 + poids_proches(V, Piece('x', c.v, c.faces, c.W, 1, 0)) * .5).reshape(n, m, -1); W[..., I['cou']] += W[..., I['tete']] + W[..., I['machoire']]; W[..., I['tete']] = W[..., I['machoire']] = 0
    for _ in range(40): W[1:-1] = .5 * W[1:-1] + .25 * (W[:-2] + W[2:])
    W = W * .3 + W.mean(1, keepdims=True) * .7; uv = np.stack([np.repeat(np.linspace(0, .16, n), m), np.tile(np.linspace(0, .05, m), n)], 1); return [Piece('col', V, F, W.reshape(n * m, -1), C, SOIE, uv=uv), pied_de_col(c, v, k0, T, Rb, yb, couleur, SOIE)]
def manteau_soie(c, v, col, Q, taille):
    """La veste de Kale : col droit, passepoil rouge sombre, brandebourgs noués."""
    e = c.e; cou = c.p('cou')[1]; a = arbre(v); fil = Q.get('fil', '#6e1420'); out = []; bo = ourlets(v, .016, .0030, couleur=fil, garder=lambda m, q: m[1] < cou - .10 * e); out += [bo] if bo else []; out += col_mao(c, v, col * 1.1, fil); a = arbre(v); bas = v.v[:, 1].min()
    out.append(bande(v, a, [[.004 * e, y, .3] for y in np.linspace(cou - .046 * e, bas + .034 * e, 26)], .010 * e, .0026 * e, fil, SOIE, 'liseré', vers=AV, lisse_=4))
    for y in np.linspace(cou - .066 * e, taille - .06 * e, 5):    # nœuds « pankou »
        for z in (1, -1): out.append(bande(v, a, [[(.004 + z * x) * e, y + dy * e, .3] for x, dy in ((.006, 0), (.018, .0), (.030, .0045), (.041, .0), (.030, -.0045), (.020, -.0008))], .0052 * e, .0036 * e, fil, SOIE, 'pankou', vers=AV, pas=.004, K=4))
        out += boutons(v, a, [[.004 * e, y, .3]], .0058 * e, fil, SOIE, AV, sort=.0056)
    out += poignets(c, v, .050, col * 1.25, SOIE, recul=.034, ep=.0026); return out

def bague(c, s='G', doigt=3, couleur='#3f9a6c', genre=HUMIDE):
    """Un anneau de jade."""
    L = 'L' if s == 'G' else 'R'; p, q = c.j[f'finger{doigt}-1.{L}____head'], c.j[f'finger{doigt}-2.{L}____head']; d = u_(q - p); C = p + (q - p) * .62; a = u_(np.cross(d, [0, 1., .1])); b = np.cross(d, a); A = np.linspace(0, 2 * np.pi, 33)[:-1]; peau = arbre(Piece('nu', c.v, c.faces, c.W, 1, 0)); e = c.e
    for _ in range(3): R = np.array([(lambda h: h[3] if h[0] is not None and h[3] < .024 * e else .009 * e)(peau.ray_cast(V3(C), V3(a * np.cos(t) + b * np.sin(t)))) for t in A]); z = np.sum(R ** 3 * np.exp(1j * A)) / np.sum(R ** 2) * 2 / 3; C = C + a * z.real + b * z.imag      # l'os n'est pas au milieu du doigt : on se recentre
    F = np.fft.rfft(R); F[3:] = 0; R = np.fft.irfft(F, len(A)) + .0013 * e      # le tour du doigt, sans ses facettes
    f = tube([C + (a * np.cos(t) + b * np.sin(t)) * r for t, r in zip(A, R)], .0021 * e, 10, ferme=True, couleur=couleur, genre=genre); print('bague', (R * 1000).round(1).min(), (R * 1000).round(1).max()); n = bruit(f.v, 160)[:, None]; f.c = np.clip(f.c * (.72 + .5 * n) + .10 * np.clip(n - .55, 0, 1), 0, 1); f = f.piece('bague', I['doigts' + s]); f.k = np.full(len(f.v), .8); return f

# ── coiffures ──
def coupe_courte(F, e, raie=-.022, L=.034, avant=.0):
    """Cheveux courts, raie de côté."""
    def f(q, h):
        y, z, x = (q[1] - F['yeux']) / e, (q[2] - F['axe'][2]) / e, q[0] / e
        if h < .003 + .006 * lisse(.03, -.02, y) or y < -.038: return None
        haut_ = lisse(.040, .080, y); k = lisse(.0, .085, z); nq = lisse(-.02, -.06, z) * (1 - haut_); d = u_([(1 if x > raie else -1) * (.9 * haut_ + .02) + x * 4 * haut_, -.95 * (1 - haut_), (.35 * k - .45 * (1 - k)) * haut_ - .22 * (1 - haut_) + .40 * nq]); return L * (.34 + .66 * haut_ - .14 * nq), d, .02 + .38 * haut_ * k - .015 * nq, .22 * (1 - nq)      # sur la nuque : courts, tournés vers la peau
    return f
def coupe_arriere(F, e, L=.105):
    """Longs, plaqués vers l'arrière ; deux mèches fines échappées sur les tempes."""
    def f(q, h):
        y, z, x = (q[1] - F['yeux']) / e, (q[2] - F['axe'][2]) / e, q[0] / e
        if h < .0005 + .011 * np.exp(-((abs(x) - .040) / .014) ** 2) - .003 * np.exp(-(x / .012) ** 2) or y < -.048 or (abs(x) > .055 and z > .010 and y < .030): return None
        k = lisse(.02, .085, z) * lisse(.045, .070, y); cote_ = lisse(.052, .066, abs(x)); r = (np.sin(q[0] * 9173.1 + q[2] * 5791.7) * 43758.5453) % 1
        if k > .45 and r < .035 and .020 < x < .040: return .082, u_([.62, .10, .75]), .62, .50
        return L * (1 - .60 * cote_) * (1 - .45 * lisse(.03, -.03, y)), u_([x * 1.2 + .10 * np.sin(x * 90), .16 * k - .42 * (1 - k), -1.]), .46 * k + .02, .08 + .14 * (1 - k)
    return f
def coiffe_lisse(c, F, couleur, N=289, M=78):
    """Des cheveux longs lissés vers l'arrière : une nappe peignée, qui sort de la peau à la racine et gonfle au-dessus du front."""
    e = c.e; h_ = np.random.RandomState(11); fc = np.array([q + [q[-1]] * (4 - len(q)) for q in c.faces]); u, f = ct.sous_maillage(c.v, fc, (c.v[:, 1] > F['yeux'] - .10 * e) & (np.abs(c.v[:, 0]) < .135 * e)); a = arbre(Piece('x', c.v[u], f, 0, 1, 0)); C = np.array([0, F['yeux'] + .026 * e, F['axe'][2] + .004 * e])
    ph = np.radians(np.linspace(-180, 180, N)); th = np.radians(np.linspace(17, 179.4, M)); P = np.full((N, M, 3), np.nan); D_ = np.zeros((N, M, 3))
    for i, p in enumerate(ph):
        for j, t in enumerate(th):
            d = np.array([np.sin(t) * np.sin(p), np.sin(t) * np.cos(p), np.cos(t)]); D_[i, j] = d; h = a.ray_cast(V3(C), V3(d), .3)[0]
            if h is not None: P[i, j] = np.array(h)
    r = np.linalg.norm(P - C, axis=2); r = np.where(np.isfinite(r), r, np.nanmedian(r))
    m = median_filter(r, size=(25, 13), mode='nearest'); r = np.where(np.abs(D_[..., 0]) > .55, np.minimum(r, m * 1.015), r)      # l'oreille ne compte pas : on garde le crâne
    for _ in range(6): m = .25 * (np.roll(r, 1, 0) + np.roll(r, -1, 0) + np.roll(r, 1, 1) + np.roll(r, -1, 1)); m[0] = m[-1] = .5 * (r[1] + r[-2]); m[:, 0], m[:, -1] = r[:, 0], r[:, -1]; r = r * .4 + m * .6; r[0] = r[-1] = .5 * (r[0] + r[-1])
    q = C + D_ * r[..., None]; X, T, Z = q[..., 0] / e, (q[..., 1] - F['yeux']) / e, (q[..., 2] - F['axe'][2]) / e; H = T - np.maximum(LIGNE_M(X, Z), np.where((Z > -.004) & (Z < .012), .004, -9.)); w = lisse(.045, .088, T)      # la patte devant l'oreille est peinte sur la peau
    # le peigne : des sillons qui filent d'avant en arrière et se déplacent un peu
    val = [h_.rand(4096) for _ in range(3)]; pr = lambda k, x: val[k][np.floor(x).astype(int) % 4096] * (1 - lisse(0, 1, x % 1)) + val[k][(np.floor(x).astype(int) + 1) % 4096] * lisse(0, 1, x % 1); f_ = ph[:, None] + .05 * np.sin(th[None] * 2.3 + ph[:, None] * 5) + .02 * np.sin(th[None] * 6 + ph[:, None] * 11); s1, s2, s3 = (pr(k, f_ * n_ + 900) for k, n_ in enumerate((14, 34, 90))); co_ = lisse(.0, .10, np.pi - np.abs(ph))[:, None]; s1, s2, s3 = (.5 + (q_ - .5) * co_ for q_ in (s1, s2, s3))
    ep = (.0050 + .0105 * w) * (1 + .38 * np.exp(-((Z - .052) / .026) ** 2) * w) + (.0042 * (s1 - .5) + .0026 * (s2 - .5) + .0013 * (s3 - .5)) * lisse(.006, .03, H) * (.55 + .6 * w); ep = ep * (1 - .12 * lisse(.050, .066, np.abs(X)) * lisse(.062, .035, T)); dec = -.0016 + (.0016 + ep) * lisse(-.0015, .027, H); n = np.stack([X, T * .55, Z * .85], -1); n = D_ * .6 + .4 * n / np.linalg.norm(n, axis=2, keepdims=True); n /= np.linalg.norm(n, axis=2, keepdims=True); V = q + n * (dec * e)[..., None]
    g = H > -.006; F_ = [[i * M + j, (i + 1) * M + j, (i + 1) * M + j + 1, i * M + j + 1] for i in range(N - 1) for j in range(M - 1) if g[i:i + 2, j:j + 2].all()]; long = np.where(H < .008, .03 + .13 * np.clip(H / .008, 0, 1), .16 + .34 * (th[None] - th[0]) / (th[-1] - th[0])); trav = np.array([.34, .447, .553, .66, .553, .447])[np.arange(N) % 6]; UV = np.stack([long, np.repeat(trav[:, None], M, 1)], -1); col = hx(couleur) * (.62 + .42 * s2 + .34 * s3)[..., None]
    k = np.unique(np.concatenate(F_)); rk = -np.ones(N * M, int); rk[k] = np.arange(len(k)); V, UV, col = V.reshape(-1, 3)[k], UV.reshape(-1, 2)[k], col.reshape(-1, 3)[k]; F_ = [[int(rk[i]) for i in x] for x in F_]
    if (ct.normales(V, F_) * (V - C)).sum() < 0: F_ = [x[::-1] for x in F_]
    return Piece('nappe', V, F_, 'tete', col, MECHE, 0., UV, np.full(len(V), .37))
def coupe_lisse(F, e):
    """Les cheveux de la racine, un à un, couchés sur la nappe ; une mèche fine échappée sur le front."""
    def f(q, h):
        y, z, x = (q[1] - F['yeux']) / e, (q[2] - F['axe'][2]) / e, q[0] / e; h = y - LIGNE_M(x, z)
        if not -.0015 < h < .012: return None
        if z < -.052: r = (np.sin(q[0] * 9173.1 + q[2] * 5791.7) * 43758.5453) % 1; return .008 + .012 * r, u_([-x * 1.6, -1., .46]), .02, .02      # la nuque
        if z < .030 or abs(x) > .066: return None
        k = lisse(.02, .06, z); r = (np.sin(q[0] * 9173.1 + q[2] * 5791.7) * 43758.5453) % 1; return .030 + .030 * r, u_([x * 3.0 * k + np.sign(x) * .04 * (1 - k), .55 * k + .02 * (1 - k), -.95]), .30 * k + .02, .05
    return f
def coupe_femme(F, e, L=.055):
    """Raie au milieu, les cheveux glissent vers les tempes et la nuque."""
    def f(q, h):
        y, z, x = (q[1] - F['yeux']) / e, (q[2] - F['axe'][2]) / e, q[0] / e
        if h < -.001 or y < -.010 or z < .012: return None
        s = 1 if x > 0 else -1; k = lisse(.03, .09, y); return L * (.6 + .4 * k), u_([s * (.85 * k + .10), -.35 - .5 * (1 - k), -.55]), .0, .20
    return f
