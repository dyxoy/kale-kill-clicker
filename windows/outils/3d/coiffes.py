"""Ce qui se porte sur la tête : turbans, casquettes, toques. Tout part du vrai crâne, mesuré sans ses oreilles dans un repère incliné : haut sur le front, bas sur la nuque."""
from habits import *
from formes import Forme

class Crane:
    """Le crâne sous une coiffe. Repère : x de côté, y le long de l'axe de la coiffe (0 : son bord), z vers le front ; t = 0 devant, π derrière."""
    def __init__(s, c, incl=0., front=.040, A=120):
        e = s.e = c.e; a = np.radians(incl); s.X, s.Y, s.Z = np.array([1., 0, 0]), np.array([0, np.cos(a), -np.sin(a)]), np.array([0, np.sin(a), np.cos(a)]); v = c.v[np.unique(c.b.faces['body'][:, :4])]; v = v[v[:, 1] > c.p('tete')[1] - .03 * e]
        y = c.j['eye.L____head'][1] + front * e; f = v[(np.abs(v[:, 0]) < .02 * e) & (np.abs(v[:, 1] - y) < .012 * e)]; s.o = np.array([0, y, f[:, 2].max()]); q = s.local(v); w = q[q[:, 1] > .004 * e]; s.H = q[:, 1].max(); s.o = s.monde([0, 0, (w[:, 2].max() + w[:, 2].min()) / 2])
        nu = arbre(Piece('x', c.v, c.faces, 0, 1, 0)); s.pas = .005 * e; s.y0 = -.055 * e; s.A = A; ys = np.arange(s.y0, s.H + s.pas, s.pas); R_ = np.zeros((A, len(ys)))
        for i in range(A):
            t = i / A * 2 * np.pi; d = V3(np.sin(t) * s.X + np.cos(t) * s.Z)
            for j, yy in enumerate(ys):
                h = nu.ray_cast(V3(s.monde([0, yy, 0])), d, .25)[3]; R_[i, j] = 0 if h is None else h
        t = np.arange(A) / A * 2 * np.pi; m = median_filter(R_, size=(35, 1), mode='wrap'); co = (np.abs(np.sin(t)) > .62)[:, None]; R_ = np.where(co, np.minimum(R_, m * 1.01), R_)      # l'oreille ne compte pas
        for _ in range(3): R_ = R_ * .5 + .25 * (np.roll(R_, 1, 0) + np.roll(R_, -1, 0))
        s.R = R_; s.rx = max(s.r(np.array([np.pi / 2] * 9), np.linspace(.004, .06, 9) * e)); s.rz = max(max(s.r(np.array([a] * 9), np.linspace(.004, .06, 9) * e)) for a in (0, np.pi))
    def local(s, v): d = np.asarray(v, float) - s.o; return np.stack([d @ s.X, d @ s.Y, d @ s.Z], -1)
    def monde(s, q): q = np.asarray(q, float); return s.o + q[..., :1] * s.X + q[..., 1:2] * s.Y + q[..., 2:3] * s.Z
    def r(s, t, y):
        """Le rayon du crâne dans la direction t, à la hauteur y."""
        a = (np.asarray(t, float) / (2 * np.pi) * s.A) % s.A; b = np.clip((np.asarray(y, float) - s.y0) / s.pas, 0, s.R.shape[1] - 1.001); i, j = np.floor(a).astype(int) % s.A, np.floor(b).astype(int); u, w = a - np.floor(a), b - j; k = (i + 1) % s.A
        return (s.R[i, j] * (1 - u) + s.R[k, j] * u) * (1 - w) + (s.R[i, j + 1] * (1 - u) + s.R[k, j + 1] * u) * w

def anneau_etoffe(P, D, larg, ep, plis, graine=0., grain=.0):
    """Un tour d'étoffe fermé : le chemin P, le dehors D, une largeur et une épaisseur par point ; ses plis courent en long."""
    n = len(P); K = 4 * plis + 3; T = np.roll(P, -1, 0) - np.roll(P, 1, 0); T /= np.linalg.norm(T, axis=1, keepdims=True); O = D / np.linalg.norm(D, axis=1, keepdims=True); W = np.cross(T, O); W /= np.linalg.norm(W, axis=1, keepdims=True); s = np.linspace(-1, 1, K); a = np.arange(n) / n * 2 * np.pi
    h = np.sqrt(np.maximum(0, 1 - s ** 4))[None] * np.reshape(ep, (-1, 1)) * (1 + .24 * np.cos(s[None] * np.pi * plis + .9 * np.sin(a * 2 + graine)[:, None] * (1 - s[None] ** 2))); V = P[:, None] + W[:, None] * (s[None, :, None] * np.reshape(larg, (-1, 1, 1)) / 2) + O[:, None] * h[..., None]
    if grain: V = V + O[:, None] * ((bruit(V, 55) - .5) * (1 - s ** 4)[None] * grain)[..., None]
    return V.reshape(-1, 3), [[i * K + k, i * K + k + 1, (i + 1) % n * K + k + 1, (i + 1) % n * K + k] for i in range(n) for k in range(K - 1)]

def rentrer_tete(T, cr, bord, sous=.0015):
    """Ce que la coiffe recouvre — le haut des oreilles, le crâne — se range dessous. bord(t) : la hauteur de son bord."""
    q = cr.local(T.v); r = np.hypot(q[:, 0], q[:, 2]); t = np.arctan2(q[:, 0], q[:, 2]); w = lisse(-.004 * cr.e, .007 * cr.e, q[:, 1] - bord(t)); m = np.minimum(r, cr.r(t, q[:, 1]) + sous * cr.e); k = (r * (1 - w) + m * w) / np.maximum(r, 1e-6); q[:, 0] *= k; q[:, 2] *= k; T.v = cr.monde(q); return T

def bord_de(cr, *pieces):
    """Le bord bas d'une coiffe, direction par direction."""
    q = cr.local(np.concatenate([p.v for p in pieces])); a = (np.arctan2(q[:, 0], q[:, 2]) / (2 * np.pi) * 48).round().astype(int) % 48; b = np.array([q[a == i][:, 1].min() if (a == i).any() else np.nan for i in range(48)]); g = np.isfinite(b); b = np.interp(np.arange(48), np.nonzero(g)[0], b[g], period=48); b = b * .5 + .25 * (np.roll(b, 1) + np.roll(b, -1)); return lambda t: np.interp((np.asarray(t) / (2 * np.pi) * 48) % 48, np.arange(48), b, period=48)

def turban(c, couleur, tours=7, ample=1.0, pan=True, crete=False, hauteur=1.0, sikh=False, graine=3, dessous=None, tete_=None, sur=()):
    """Une vraie bande qui tourne : chaque tour passe un peu plus haut, incliné d'un côté puis de l'autre. Il serre le crâne à son bord, couvre l'occiput et le haut des oreilles. sur : ce sur quoi tombe le pan."""
    e = c.e; h = np.random.RandomState(graine); cr = Crane(c, 23 if sikh else 19, .037 if sikh else .040); H, rx, rz = cr.H, cr.rx, cr.rz; col = hx(couleur); out = []; N, PL = 48, 2; T_ = np.arange(N) / N * 2 * np.pi - np.pi
    # la calotte : elle épouse le crâne au bord, et ses plis vont du front à la nuque
    A, B = 40, 13; V = []; ta = np.arange(A) / A * 2 * np.pi
    for b in range(B + 1):
        ph = b / B * np.pi / 2; y = -.002 * e + (H * hauteur + .010 * e) * np.sin(ph) ** 1.15; r_ = np.cos(ph) ** .5; w = lisse(.045 * e, .004 * e, y); k = cr.r(ta, np.full(A, y)); rr = np.hypot(np.sin(ta) * rx, np.cos(ta) * rz) * 1.07 * r_; rr = np.maximum(rr * (1 - w) + (k + .0040 * e) * w, (k + .0035 * e) * (r_ > .02)); x, z = np.sin(ta) * rr, np.cos(ta) * rr; V.append(np.stack([x, y + .0015 * e * np.cos(x / (.0075 * e) + 1.4 * np.sin(z / (.05 * e)) + 3 * bruit(np.stack([x, z * 0, z], 1), 14)) * lisse(.5, .9, b / B) * (r_ > .02), z], 1))
    V = np.concatenate(V); F = [[b * A + a, b * A + (a + 1) % A, (b + 1) * A + (a + 1) % A, (b + 1) * A + a] for b in range(B) for a in range(A)]; q = np.tile(col * .88, (len(V), 1))
    if dessous: q[:A * 3] = hx(dessous)
    out.append(Piece('calotte', cr.monde(V), F, 'tete', q, TISSU))
    for k in range(tours):
        u = k / max(1, tours - 1); sens = 1 if k % 2 else -1; base = H * (.150 + .59 * u ** .92) * hauteur; gros = 1 + (.115 + .085 * u) * ample * (1 - .35 * u); ph0 = (np.pi / 2 if sikh else 1.1 + .5 * h.rand()) + .12 * h.randn(); am = (.155 if sikh else .125) * H * (1 - .3 * u)
        y = base + sens * am * np.cos(T_ - ph0) + (.013 * e * np.exp(-(T_ / .55) ** 2) * (1 - .6 * u) if sikh else 0) + .0025 * e * np.sin(T_ * 3 + 6 * h.rand()); q = np.clip(y / (H * 1.22 * hauteur), 0, .94); s = np.sqrt(1 - q * q) * gros + .02; w = lisse(.052 * e, .016 * e, y); kr = cr.r(T_, y) + .0095 * e * ample; re = np.hypot(np.sin(T_) * rx, np.cos(T_) * rz) * s; R_ = re * (1 - w) + np.minimum(kr, re) * w; R_ = np.maximum(R_, cr.r(T_, y) + .0045 * e)
        P = np.stack([np.sin(T_) * R_, y, np.cos(T_) * R_], 1); D = np.stack([np.sin(T_) * rz, (.80 * q - .34 * w) * rx, np.cos(T_) * rx], 1); la = (.050 + .009 * h.rand()) * e * ample ** .5 * (1 + .10 * np.sin(T_ * 2 + 6 * h.rand())); vv, ff = anneau_etoffe(P, D, la, .0125 * e * ample * (1 + .16 * np.sin(T_ * 3 + 6 * h.rand())), PL, 6 * h.rand(), .0035 * e)
        if (ct.normales(vv, ff) * (vv * [1, 0, 1])).sum() < 0: ff = [q[::-1] for q in ff]
        vv = cr.monde(vv); out.append(Piece('tour', vv, ff, 'tete', col * (.94 + .08 * h.rand()) * (.90 + .2 * bruit(vv, 45)[:, None]), TISSU))
    if tete_ is not None: rentrer_tete(tete_, cr, bord_de(cr, *[p for p in out if p.nom == 'tour']))
    if crete:                                            # la turra, en éventail
        A, B = 17, 6; V, F, S = [], [], []; c0 = cr.monde([.006 * e, H * .86, .030 * e])
        for a in range(A):
            t = (a / (A - 1) - .5) * 1.55; z = (.008 if a % 2 else -.008) * e
            for b in range(B): r = b / (B - 1); L = (.112 + .014 * np.cos(t * 2)) * e; V.append(c0 + [np.sin(t) * L * r * 1.05, np.cos(t) * L * r, z * (.25 + r) - .012 * e * r]); S.append(.25 * r * r)
        F = [[a * B + b, (a + 1) * B + b, (a + 1) * B + b + 1, a * B + b + 1] for a in range(A - 1) for b in range(B - 1)]; q = Piece('turra', V, F, 'tete', np.where((np.tile(np.linspace(0, 1, B), A) > .78)[:, None], col * .72, col * .98), TISSU, np.array(S)); out += [q, ourlets(q, .006, .0018)]
    if pan: out += pan_de_turban(c, cr, col, sur)
    return out

def pan_de_turban(c, cr, col, sur, cote=-.36, L=.40, n=24, K=15):
    """Le pan qui sort sous les tours, froncé, et tombe dans le dos en suivant la nuque et l'étoffe."""
    e = c.e; t0 = np.pi + cote; nu = Piece('x', c.v, c.faces, c.W, 1, 0); so = [x for x in sur if x is not None]; ar = arbre(nu, *so); h = np.random.RandomState(5); y0 = .020 * e; r0 = cr.r(t0, y0) + .016 * e; P = [cr.monde([np.sin(t0) * r0, y0, np.cos(t0) * r0])]; de = u_(np.array([np.sin(t0), 0, np.cos(t0)]) * [.55, 0, 1]); P.append(P[0] + de * .012 * e + [0, -.012 * e, 0]); pas = L * e / (n - 1)
    while len(P) < n:                                    # il tombe droit ; ce qu'il rencontre l'écarte
        q = P[-1] + np.array([-.02, -1, .10 if len(P) < 7 else 0]) * pas; h_ = ar.ray_cast(V3(q + [0, 0, -.35]), V3([0, 0, 1.]), .5)[0]
        if h_ is not None: q[2] = min(q[2], h_[2] - (.020 - .004 * len(P) / n) * e)
        P.append(q)
    P = adoucir(P, 5); s = np.linspace(-1, 1, K); la = np.interp(np.arange(n) / n, [0, .10, .30, .65, 1], [.034, .046, .078, .100, .112]) * e; V = []; f1, f2 = h.rand(2) * 6
    for i in range(n):
        u = i / (n - 1); X_ = np.array([1., 0, -.25 * np.sin(u * 2.4 + f1)]); X_ /= np.linalg.norm(X_); T = u_(P[min(i + 1, n - 1)] - P[max(i - 1, 0)]); O = u_(np.cross(X_, T)); O = O if O[2] < 0 else -O; am = np.interp(u, [0, .12, .5, 1], [.0050, .0062, .0052, .0044]) * e
        for x in s: V.append(P[i] + X_ * x * la[i] / 2 + O * (am * np.cos(x * np.pi * 2.6 + .7 * np.sin(u * 5 + f2) + f1) + .004 * e * (1 - x * x)) + [0, (-.020 * x - .006 * np.cos(x * 5)) * e * lisse(.7, 1, u), 0])
    V = np.array(V); F = [[i * K + k, i * K + k + 1, (i + 1) * K + k + 1, (i + 1) * K + k] for i in range(n - 1) for k in range(K - 1)]
    if (ct.normales(V, F) @ np.array([0, 0, -1.])).sum() < 0: F = [q[::-1] for q in F]
    u = np.repeat(np.linspace(0, 1, n), K); W = np.zeros((len(V), len(sq.OS))); r = lisse(.10, .55, u); W[:, I['tete']] = 1 - r; W[:, I['cou']] = r * lisse(.75, .35, u) * .5; W[:, I['poitrine']] = r - W[:, I['cou']]; q = Piece('pan', V, F, W, col * (.88 + .16 * bruit(V, 40)[:, None]), TISSU, np.clip((u - .15) / .85, 0, 1) ** 1.3 * .9); return [q, ourlets(q, .008, .0022)]

def coiffe(cr, profil, couleur, genre, nom, marge=.009, n=56, y=.012, garde=.0035, tremble=None, salit=None, souple=5):
    """Une coiffe de révolution taillée au tour de tête. profil : [(rayon relatif, hauteur, en unités du corps)…] de bas en haut."""
    e = cr.e; monte = max(0, cr.H / e + .008 - profil[-1][1]); profil = [(f, h + monte * float(lisse(.034, .078, h))) for f, h in profil]; t = np.arange(n) / n * 2 * np.pi; b = np.fft.rfft(cr.r(t, np.full(n, y * e)) + marge * e); b[souple:] = 0; b = np.fft.irfft(b, n); V = []
    for f, h in profil:
        r = b * f
        if f > .8: r = np.maximum(r, cr.r(t, np.full(n, min(h * e, cr.H * .9))) + garde * e)
        V.append(np.stack([np.sin(t) * r, np.full(n, h * e), np.cos(t) * r], 1))
    F = []
    for i in range(len(profil) - 1):
        for j in range(n): k = (j + 1) % n; q = [i * n + j, i * n + k, (i + 1) * n + k, (i + 1) * n + j]; F.append([q[0], q[1], q[3]] if profil[i + 1][0] < 1e-6 else q)
    f = Forme(np.concatenate(V), F, couleur=couleur, genre=genre)
    if salit: f.salit(*salit)
    if tremble: f.tremble(*tremble)
    f.v = cr.monde(f.v); cr.hauteurs = np.repeat([h for _, h in profil], n); return f.piece(nom, I['tete']), lambda a: np.interp(np.asarray(a) % (2 * np.pi), t, b, period=2 * np.pi)

def sans_dessous(p, cr, y=.010):
    """Les cheveux que la coiffe cache n'existent plus."""
    u, f = ct.sous_maillage(p.v, [np.array(q) for q in p.f], cr.local(p.v)[:, 1] < y * cr.e); return Piece(p.nom, p.v[u], f, p.W[u], p.c[u], p.m[u], p.s[u], p.uv[u], p.k[u])

def scalper(T, F, h0=.026):
    """Sous une vraie chevelure, le crâne s'enfonce de quelques millimètres : il ne perce pas."""
    H = cuir_chevelu(None, F)(T.v) - .012; T.v = T.v - ct.normales(T.v, T.f) * (.0045 * F['e'] * lisse(h0 - .008, h0 + .008, H))[:, None]; return T

def pointe_de_barbe(T, F, style, couleur, n=460, graine=7, seg=5):
    """Le bas d'une longue barbe : des mèches effilées par-dessus les couches, pour que sa pointe soit faite de poils et non de points."""
    e = F['e']; h_ = np.random.RandomState(graine); x, y, z = T.v.T; b, _ = barbe_densite(x, y, F, style); b = b * (z > F['axe'][2] - .015 * e) * sous_menton(x, y, z, F); N = ct.normales(T.v, T.f); tr = [(q[0], q[i], q[i + 1]) for q in T.f for i in range(1, len(q) - 1)]; tr = [t for t in tr if min(b[list(t)]) > .25]
    ai = np.array([np.linalg.norm(np.cross(T.v[t[1]] - T.v[t[0]], T.v[t[2]] - T.v[t[0]])) * lisse(F['bouche'][1] + .006 * e, F['bouche'][1] - .024 * e, T.v[list(t), 1].mean()) for t in tr]); V, Q, UV, C, S, W, R_ = [], [], [], [], [], [], []; hc = hx(couleur)
    for k in h_.choice(len(tr), n * 30, p=ai / ai.sum()):
        u, v = h_.rand(2); u, v = (1 - u, 1 - v) if u + v > 1 else (u, v); w = np.array([1 - u - v, u, v]); t = list(tr[k]); p = w @ T.v[t]
        if R_ and np.linalg.norm(np.array(R_) - p, axis=1).min() < .0026 * e: continue
        R_.append(p); m = u_(w @ N[t]); bas = lisse(F['bouche'][1], F['menton'], p[1]); L = style.get('long', .010) * (w @ b[t]) * (1 + style.get('menton', 1.) * bas) * e; f1 = h_.rand() * 6; co = u_(np.cross(m, [0, 1., 0])); la = (.0020 + .0014 * h_.rand()) * e; al = h_.rand(); d0 = len(V); ch = []
        for i in range(seg + 1): q = .22 + (.90 + .22 * al) * i / seg; ch.append(p + (m * [1, .5, 1] + [0, -.75 * q, .12]) * L * q + co * np.sin(q * 3 + f1) * .0016 * e + [0, 0, .0006 * e])
        for i in range(seg + 1):
            q = i / seg; ta = u_(ch[min(i + 1, seg)] - ch[max(i - 1, 0)]); si = u_(np.cross(ta, m)); up = np.cross(si, ta); up = up if up @ m > 0 else -up; g = la * np.interp(q, [0, .2, .6, 1], [.6, 1, .85, .12])
            for a, o in ((-1, 0), (0, .45), (1, 0)): V.append(ch[i] + si * a * g + up * o * g); UV.append([.02 + .94 * q, .02 + .96 * (a + 1) / 2]); C.append(hc * (.74 + .42 * al) * (.88 + .34 * q)); S.append(.02 + .96 * al); W.append(w @ T.W[t])
        s_ = [[d0 + i * 3 + a, d0 + i * 3 + a + 1, d0 + (i + 1) * 3 + a + 1, d0 + (i + 1) * 3 + a] for i in range(seg) for a in range(2)]; g = np.cross(V[s_[0][1]] - V[s_[0][0]], V[s_[0][3]] - V[s_[0][0]]); Q += s_ if g @ m > 0 else [q[::-1] for q in s_]
        if len(R_) >= n: break
    return Piece('meches', np.array(V), Q, np.array(W), np.array(C), MECHE, 0., np.array(UV), np.array(S))

def casquette(c, couleur, insigne=True, bandeau=None, tete_=None, cuir='#241710', laiton='#e0ad3c', bas=.040, etoile=False, cheveux_=None):
    """Une casquette d'officier : calot relevé devant, bandeau d'étoffe et son passepoil, jugulaire de cuir, visière bordée."""
    e = c.e; cr = Crane(c, 9, bas); out = []; col = hx(couleur); n = 64
    q, b = coiffe(cr, [(.985, -.004), (1.0, .0), (1.004, .014), (1.004, .030), (1.030, .034), (1.045, .036), (1.030, .038), (1.10, .046), (1.25, .062), (1.345, .076), (1.365, .083), (1.33, .089), (1.10, .095), (.70, .098), (.35, .099), (0, .0995)], couleur, TISSU, 'casquette', n=n, salit=(.16, 40)); m = cr.local(q.v); t = np.arctan2(m[:, 0], m[:, 2]); g = lisse(.044 * e, .076 * e, m[:, 1]); m[:, 1] += g * (.016 * np.exp(-(t / .8) ** 2) - .006) * e; m[:, 2] -= g * .006 * e; m[:, 1] -= lisse(1.0, .3, np.hypot(m[:, 0], m[:, 2]) / (b(t) * 1.3)) * g * .005 * e; q.v = cr.monde(m); y = cr.hauteurs; ba = (y < .033); q.c = np.where(ba[:, None], hx(bandeau) if bandeau else col * .82, q.c); q.c = np.where(((y > .0335) & (y < .0385))[:, None], hx(bandeau) * .9 if bandeau else col * .70, q.c); out.append(q)
    def cou_(t, y, k=0.): r = b(t) * 1.004 + k * e; return np.stack([np.sin(t) * r, np.full_like(r, y * e) if np.ndim(y) == 0 else y * e, np.cos(t) * r], 1)
    # la visière : elle part du bandeau, plonge et s'arrondit ; ses deux coins se fondent dans le tour
    A, K = 27, 6; ta = np.linspace(-1.02, 1.02, A); L = .052 * e * np.maximum(0, np.cos(ta / 1.02 * np.pi / 2)) ** .62; de = np.stack([np.sin(ta) * .86, 0 * ta, np.cos(ta)], 1); de /= np.linalg.norm(de, axis=1, keepdims=True); p0 = cou_(ta, .0015, .0004); V = []
    for i in range(A):
        for k in range(K): u = k / (K - 1); V.append(p0[i] + de[i] * L[i] * u * .84 + [0, -L[i] * (.42 * u + .16 * u * u) + .004 * e * np.cos(ta[i] * 1.5) * u * (1 - u) * 2, 0])
    V = np.array(V); F = [[i * K + k, i * K + k + 1, (i + 1) * K + k + 1, (i + 1) * K + k] for i in range(A - 1) for k in range(K - 1)]
    if ct.normales(V, F)[:, 1].mean() < 0: F = [q[::-1] for q in F]
    m = len(V); N = ct.normales(V, F); w = V - N * .0026 * e; F2 = F + [[a + m for a in q[::-1]] for q in F] + [[i * K + K - 1, i * K + K - 1 + m, (i + 1) * K + K - 1 + m, (i + 1) * K + K - 1] for i in range(A - 1)]; out.append(Piece('visiere', cr.monde(np.concatenate([V, w])), F2, 'tete', np.concatenate([np.tile(hx(cuir), (m, 1)), np.tile(hx(cuir) * 1.5, (m, 1))]), CUIR)); out.append((lambda z: z.piece('visiere', I['tete']))(tube(list(cr.monde(V[K - 1::K] - N[K - 1::K] * .0012 * e)), .0022 * e, 6, couleur=cuir, genre=CUIR)))
    tb = np.linspace(-1.10, 1.10, 25); r_, f_ = ruban(cr.monde(cou_(tb, .0065 + .0035 * np.abs(tb) ** 2, .0008)), np.stack([np.sin(tb), 0 * tb, np.cos(tb)], 1), .0105 * e, .0020 * e, plis=1); out.append(Piece('jugulaire', r_, f_, 'tete', hx(cuir) * 1.7, CUIR))
    for z in (1, -1): p = cr.monde(cou_(np.array([z * 1.10]), .0110, .0024))[0]; out.append(bouton(p, u_([np.sin(z * 1.1), 0, np.cos(z * 1.1)]), .0056 * e, laiton, METAL, np.eye(len(sq.OS))[I['tete']], False))
    if insigne:
        a = arbre(*out); C = cr.monde(cou_(np.array([0.]), .0225))[0]; N = u_(cr.Z)
        if etoile: out.append(etoile_croissant(a, out[0], C, N, cr.Y, .0135 * e, laiton, METAL)); out[-1].W[:] = 0; out[-1].W[:, I['tete']] = 1
        else:
            K = 20; t = np.arange(K) / K * 2 * np.pi; o = C + N * .0016 * e; R1 = lambda r, z: [o + (cr.X * np.cos(x) * r * .82 + cr.Y * np.sin(x) * r) * e + N * z * e for x in t]; V = [o + N * .0042 * e] + R1(.0045, .0040) + R1(.0062, .0016) + R1(.0090, .0024) + R1(.0112, -.0010); F = [[0, 1 + k, 1 + (k + 1) % K] for k in range(K)] + [[1 + i * K + k, 1 + (i + 1) * K + k, 1 + (i + 1) * K + (k + 1) % K, 1 + i * K + (k + 1) % K] for i in range(3) for k in range(K)]; out.append(Piece('insigne', V, F, 'tete', hx(laiton), METAL))
    if tete_ is not None: rentrer_tete(tete_, cr, lambda t: np.zeros_like(t) + .002 * e, .004)
    return out + ([sans_dessous(cheveux_, cr)] if cheveux_ is not None else [])

EPAULE = .045, .016                     # à moins de tant (m) de la manche, le voile suit exactement ses mouvements
def voile(c, F, couleur, bord, sur, cheveux_, genre=TISSU, e=1., cote=.56, dos_=.72, plis=.020, graine=1):
    """Un voile rectangulaire posé sur la tête. Il en suit le sommet, tombe d'aplomb des tempes aux épaules, des épaules au milieu des bras et au bas du dos : à chaque direction, l'étoffe suit le plus large de ce qu'elle a rencontré. Debout, bras baissés, puis rendu au patron. Les coins du rectangle pendent, comme en vrai."""
    from scipy.ndimage import gaussian_filter, map_coordinates
    pose = lambda x: Piece('x', c.pose(x.v, x.W, 1, True), x.f, x.W, 1, 0); dess = [pose(Piece('x', c.v, c.faces, c.W, 1, 0)), pose(sur), pose(cheveux_)]; a = arbre(*dess); z0 = F['axe'][2]; yc = F['yeux'] + .035 * F['e']; O = np.array([0, yc, z0]); dz = c.j['eye.L____head'][2] + .002 - z0; cl = .0115 * e
    NA = 96; TH = np.arange(NA) / NA * 2 * np.pi; al = np.linspace(np.pi / 2, 0, 28); pas = .008; NB = 130; ds = .008; NG = int(1.05 / ds); R, Y = np.zeros((NA, NG)), np.zeros((NA, NG)); sg = np.arange(NG) * ds
    for i, t in enumerate(TH):                               # le profil porté par le corps, direction par direction : longueur d'étoffe depuis le sommet → (rayon, hauteur)
        d = np.array([np.sin(t), 0, np.cos(t)]); r, y = [], []
        for x in al: u = d * np.cos(x) + HAUT_Y * np.sin(x); q = a.ray_cast(V3(O + u * .6), V3(-u), .6)[0]; ro = (np.linalg.norm(np.array(q) - O) if q is not None else .09) + cl; r.append(ro * np.cos(x)); y.append(yc + ro * np.sin(x))
        m = r[-1]
        for k in range(1, NB): o = O - HAUT_Y * k * pas; q = a.ray_cast(V3(o + d * .6), V3(-d), .6)[0]; m = max(m, (np.array(q) - o) @ d + cl if q is not None else 0); r.append(m); y.append(yc - k * pas)
        r, y = np.array(r), np.array(y); l = np.r_[0, np.cumsum(np.hypot(np.diff(r), np.diff(y)))]; R[i], Y[i] = np.interp(sg, l, r), np.interp(sg, l, y)
    W3 = lambda X: np.concatenate([X[-12:], X, X[:12]]); w = lisse(.02, .07, sg)
    for _ in range(2): R = R * (1 - w) + gaussian_filter(W3(R), (1.7, 2.6), mode='nearest')[12:-12] * w; Y = Y * (1 - w) + gaussian_filter(W3(Y), (1.7, 2.6), mode='nearest')[12:-12] * w
    lire = lambda X, t, s: map_coordinates(W3(X), [(np.asarray(t) % (2 * np.pi)) / (2 * np.pi) * NA + 12, np.clip(np.asarray(s) / ds, 0, NG - 1.001)], order=1, mode='nearest')
    s0 = float(np.interp(dz, R[0][:40], sg[:40])); h = np.array([0, .011, .022, .034, .047, .060]) * e; B = len(h); M = 98; K = M + 2 * B; q = (np.arange(M) + 1) / (M + 1); n0, n1 = 7, 30
    arc = lambda x: np.arccos(np.clip(x, -1, 1)); psi = lambda s: arc((s0 - h[-1]) / np.maximum(s, 1e-6)); S = np.full(M, .6 * e)      # à plat : la longueur d'étoffe de chaque colonne, du sommet à l'ourlet
    for _ in range(20): p5 = psi(S); an = p5 + q * (2 * np.pi - 2 * p5); S = .5 * S + .5 * ((np.abs(np.sin(an)) / (cote * e)) ** 6 + (np.maximum(-np.cos(an), 0) / (dos_ * e)) ** 6) ** (-1 / 6)
    Sb = np.hypot(cote * e, s0 - h); S = np.r_[Sb, S, Sb[::-1]]; S = np.minimum(S, 1.0); v_ = (np.arange(1, n1 + 1) / n1) ** 1.15; s = np.concatenate([np.repeat((np.arange(n0 + 1) / n0 * s0)[:, None], K, 1), s0 + (S - h[-1] - s0) * v_[:, None], S - h[::-1][1:, None]]); NS = len(s); al = np.random.RandomState(graine).rand(20) * 2 * np.pi
    onde = lambda z, s: (dz + (.007 * np.sin(11 * s / e + al[int(z)]) - .006) * e * lisse(.20 * e, .42 * e, s))      # le bord de devant ondule un peu en tombant
    def bord_a(z, k):                                        # l'angle du bord de devant, à h[k] de ce bord, du côté z
        t = np.full(NS, 1.1); sk = s[:, k if z > 0 else K - 1 - k]
        for _ in range(14): t = .5 * t + .5 * arc((onde(z > 0, sk) - h[k]) / np.maximum(lire(R, z * t, sk), 1e-5))
        return np.where(lire(R, 0 * t, sk) <= dz - h[k] + 1e-4, 0, t)
    g, dr = np.stack([bord_a(1, k) for k in range(B)], 1), np.stack([bord_a(-1, k) for k in range(B)], 1); mi = g[:, -1:] + q * (2 * np.pi - g[:, -1:] - dr[:, -1:]); ph = np.concatenate([g, mi, 2 * np.pi - dr[:, ::-1]], 1); r, y = lire(R, ph, s), lire(Y, ph, s); X = np.stack([np.sin(ph) * r, y, z0 + np.cos(ph) * r], 2)
    F_ = [[j * K + k, j * K + k + 1, (j + 1) * K + k + 1, (j + 1) * K + k] for j in range(NS - 1) for k in range(K - 1)]
    def normale(X):
        n = np.cross(np.gradient(X, axis=1), np.gradient(X, axis=0)); n /= np.maximum(np.linalg.norm(n, axis=2, keepdims=True), 1e-9); n = n * (1 if ((X - O) * n)[:n0].sum() > 0 else -1)      # le dehors, réglé au sommet : sur l'épaule l'étoffe est à plat
        for _ in range(4): p = np.pad(n, ((1, 1), (1, 1), (0, 0)), 'edge'); n = n * .4 + .15 * (p[:-2, 1:-1] + p[2:, 1:-1] + p[1:-1, :-2] + p[1:-1, 2:])
        return n / np.maximum(np.linalg.norm(n, axis=2, keepdims=True), 1e-9)
    def lisser2(X, fois, w=1.):
        for _ in range(fois): p = np.pad(X, ((1, 1), (1, 1), (0, 0)), 'reflect', reflect_type='odd'); X = X + (.25 * (p[:-2, 1:-1] + p[2:, 1:-1] + p[1:-1, :-2] + p[1:-1, 2:]) - X) * .5 * w
        return X
    t = np.arange(K) / (K - 1); x = s / S; T_ = 2 * np.pi * t; p1 = np.sin(6.5 * T_ + al[2] + .9 * np.sin(1.5 * T_ + al[3]) + .7 * x * np.sin(3 * T_ + al[4])); p2 = np.sin(11 * T_ + al[5] + .8 * np.sin(2 * T_ + al[6]) - .6 * x); p3 = np.sin(17 * T_ + al[7] + 1.1 * np.sin(2 * T_ + al[8])); mo = .72 + .28 * np.sin(3 * T_ + al[9]); pli = mo * (.56 * p1 + .30 * p2 + .14 * p3); pli = pli - .22 * (1 - pli * pli)
    X = X + normale(X) * (plis * e * lisse(.15 * e, .50 * e, s) * (pli + .42))[..., None]; X = lisser2(X, 3, lisse(s0 * .9, s0 + .05, s)[..., None])
    for tr in range(6):                                      # rien ne passe à travers, sans marche ; une pointe isolée se couche
        if tr in (2, 3): L_ = lisser2(X, 2); d = np.linalg.norm(L_ - X, axis=2, keepdims=True); X = np.where((d > .0042 * e) & (s[..., None] > s0 + .03), L_, X)
        P = X.reshape(-1, 3); N_ = np.zeros_like(P); de = np.zeros(len(P)); nv = normale(X).reshape(-1, 3)
        for i in range(len(P)):                              # dedans : on sort le long de l'étoffe ; trop près : on s'écarte
            p, m, _, d = a.ray_cast(V3(P[i] - nv[i] * .002), V3(nv[i]), .06); N_[i] = nv[i]
            if p is not None and np.array(m) @ nv[i] > 0: de[i] = d + .0070 * e; continue
            p, m, _, d = a.find_nearest(V3(P[i]))
            if d < .0085 * e and np.array(m) @ nv[i] > .2: de[i] = .0085 * e - d
        if de.max() < 3e-4 and tr > 3: break
        z = de.reshape(NS, K, 1); z = np.maximum(z, lisser2(z, 6)); m = N_.reshape(NS, K, 3); m = lisser2(m, 3); X = X + m / np.maximum(np.linalg.norm(m, axis=2, keepdims=True), 1e-9) * z
    P = X.reshape(-1, 3); W = poids_proches(P, *dess[:2]).reshape(NS, K, -1); W[..., I['tete']] += W[..., I['machoire']]; W[..., I['machoire']] = 0; w = lisse(.17 * e, .11 * e, s)[..., None]; un = np.zeros(W.shape[2]); un[I['tete']] = 1; W = W * (1 - w) + un * w
    for z in 'GD': ch = [I[k + z] for k in ('avantbras', 'torsion', 'main', 'doigts', 'bouts', 'pouce')]; W[..., I['bras' + z]] += W[..., ch].sum(2); W[..., ch] = 0; W[..., I['poitrine']] += .22 * W[..., I['bras' + z]]; W[..., I['bras' + z]] *= .78
    for k in ('cuisseG', 'cuisseD', 'bassin'): W[..., I['ventre']] += W[..., I[k]]; W[..., I[k]] = 0
    pr = lisse(EPAULE[0] * e, EPAULE[1] * e, np.array([a.find_nearest(V3(q))[3] or 9. for q in P])).reshape(NS, K, 1) * lisse(s0 * .75, s0 * 1.02, s)[..., None]; Wb = poids_proches(P, *dess[:2]).reshape(NS, K, -1)      # posé sur l'épaule, il monte avec elle quand le bras se lève : la manche ne le perce pas
    for z in 'GD': ch = [I[k + z] for k in ('avantbras', 'torsion', 'main', 'doigts', 'bouts', 'pouce')]; Wb[..., I['bras' + z]] += Wb[..., ch].sum(2); Wb[..., ch] = 0
    for n_ in range(26):
        p = np.pad(W, ((1, 1), (1, 1), (0, 0)), 'edge'); W = W * .4 + .15 * (p[:-2, 1:-1] + p[2:, 1:-1] + p[1:-1, :-2] + p[1:-1, 2:])
        if n_ < 4: p = np.pad(pr, ((1, 1), (1, 1), (0, 0)), 'edge'); pr = pr * .4 + .15 * (p[:-2, 1:-1] + p[2:, 1:-1] + p[1:-1, :-2] + p[1:-1, 2:])
    W = W * (1 - pr) + Wb * pr
    W = W.reshape(len(P), -1); W /= W.sum(1, keepdims=True); an = psi(s); fl = np.concatenate([arc((s0 - h) / np.maximum(s[:, :B], 1e-6)), an[:, B:B + M] + q * (2 * np.pi - 2 * an[:, B:B + M]), 2 * np.pi - arc((s0 - h[::-1]) / np.maximum(s[:, -B:], 1e-6))], 1); du = np.minimum(S - s, np.abs(s0 - s * np.cos(fl))).ravel(); cc = np.where(((du < .031 * e) | ((du > .042 * e) & (du < .054 * e)))[:, None], hx(bord), hx(couleur))
    V = c.pose(P, W, -1, True); _, i0, ou = np.unique(np.round(P / 4e-5).astype(np.int64), axis=0, return_index=True, return_inverse=True); ou = ou.ravel(); f = []
    for z in F_:                                             # au sommet et sur la raie, les colonnes se rejoignent : on soude
        z = list(dict.fromkeys(int(ou[i]) for i in z))
        if len(z) > 2: f.append(z)
    V, W, cc, so = V[i0], W[i0], cc[i0], (.55 * lisse(.30, 1., x)).ravel()[i0]; n = ct.normales(V, f)
    if (n * (V - O)).sum(1).mean() < 0: f = [z[::-1] for z in f]
    print('voile :', len(V), 'sommets,', len(f), 'faces, poussée', (de.max() * 1000).round(1), 'mm, sommet → bord', round(s0, 3)); return Piece('voile', V, f, W, cc, genre, so)
