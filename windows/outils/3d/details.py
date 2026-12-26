"""Ce qui fait vrai : ourlets, poches, boutons, fermetures, chaussures, mèches, cils, yeux. Tout se pose sur l'étoffe déjà tombée."""
from persos import *
from formes import tube, tour, bloc, unir

RIPSTOP, SOIE, SERGE, BRODERIE, GOMME, ZIP, MECHE, CIL, TRICOT, SANGLE, HUMIDE = 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26
u_ = lambda v: np.asarray(v, float) / max(np.linalg.norm(v), 1e-12)
V3 = lambda v: Vector([float(x) for x in v])

def poser_sur(arb, o, N, portee=.14):
    """Le point de l'étoffe sous `o`, vu depuis la direction N."""
    h, n, _, _ = arb.ray_cast(V3(o + N * portee), V3(-N), portee + .5)
    if h is None: h, n, _, _ = arb.find_nearest(V3(o))
    n = np.array(n); return np.array(h), n if n @ N > 0 else -n

def plaquer(arb, C, N, U, l, h, ep, nx=9, ny=9, forme=None, ecart=.0006, bombe=0., creux=0., raide=0.):
    """Un morceau d'étoffe cousu sur une autre : il en suit les plis, bords ronds, tranche fermée. forme(s, t) → décalages (x, y)."""
    N = u_(N); U = u_(U - N * (U @ N)); R_ = np.cross(U, N); V = []; S = [-1] + list(np.linspace(-1, 1, nx)) + [1]; T = [-1] + list(np.linspace(-1, 1, ny)) + [1]
    for j, t in enumerate(T):
        for i, s in enumerate(S):
            x, y = s * l / 2, t * h / 2
            if forme: dx, dy = forme(s, t); x += dx; y += dy
            p, n = poser_sur(arb, C + R_ * x + U * y, N); n = u_(n + N * .6); d = min((1 - abs(s)) * l / 2, (1 - abs(t)) * h / 2); bord = i in (0, nx + 1) or j in (0, ny + 1)
            V.append(p + n * (-.0015 if bord else ecart + ep * (.45 + .55 * lisse(0, max(.004, ep), d)) + bombe * (1 - s * s) * (1 - t * t) - creux * lisse(.0035, .0055, d) * lisse(.0085, .0060, d)))
    A = nx + 2; F = [[j * A + i, j * A + i + 1, (j + 1) * A + i + 1, (j + 1) * A + i] for j in range(ny + 1) for i in range(nx + 1)]; V = np.array(V)
    if raide:                                            # une toile forte ne suit pas chaque pli : une surface tendue, posée par-dessus
        x, y, z = (V - C) @ R_ / (l / 2), (V - C) @ U / (h / 2), (V - C) @ N; b = np.array([i in (0, nx + 1) or j in (0, ny + 1) for j in range(ny + 2) for i in range(nx + 2)]); M = np.stack([x * 0 + 1, x, y, x * x, x * y, y * y], 1); P_ = z - (ep * .9 + bombe * np.clip(1 - x * x, 0, 1) * np.clip(1 - y * y, 0, 1)); k = np.linalg.lstsq(M[~b], P_[~b], rcond=None)[0]; s_ = M @ k; s_ = s_ + np.percentile((P_ - s_)[~b], 88 if raide < 1 else 100); V = V + N * ((s_ - P_) * raide * ~b)[:, None]
        g = np.array([[s * l / 2 + (forme(s, t)[0] if forme else 0), t * h / 2 + (forme(s, t)[1] if forme else 0)] for t in T for s in S]); V = V + (np.outer(g[:, 0], R_) + np.outer(g[:, 1], U) + C - V - N * ((C - V) @ N)[:, None]) * min(1., raide * 1.6)      # et garde sa grille : elle ne se replie pas
    return V, F

def bouton(P, N, r, couleur, genre=METAL, w=None, trous=True, K=14):
    N = u_(N); a = u_(np.cross(N, [0, 1., .02])); b = np.cross(N, a); pr = [(.0, .10), (.50, .10), (.62, .22), (.80, .30), (.95, .22), (1., .0), (.96, -.25)] if trous else [(0, .42), (.45, .38), (.75, .24), (.95, .06), (1., -.1), (.95, -.25)]
    V = [P + N * pr[0][1] * r]; [V.append(P + (a * np.cos(t) + b * np.sin(t)) * q * r + N * z * r) for q, z in pr[1:] for t in np.arange(K) / K * 2 * np.pi]; F = [[0, 1 + k, 1 + (k + 1) % K] for k in range(K)]
    for i in range(len(pr) - 2): F += [[1 + i * K + k, 1 + (i + 1) * K + k, 1 + (i + 1) * K + (k + 1) % K, 1 + i * K + (k + 1) % K] for k in range(K)]
    return Piece('bouton', V, F, 'poitrine' if w is None else np.tile(w, (len(V), 1)), hx(couleur) if isinstance(couleur, str) else couleur, genre)

def boutons(sur, arb, pts, r, couleur, genre=METAL, N=(0, 0, 1.), sort=.004, trous=False):
    out = []
    for q in pts: p, n = poser_sur(arb, np.asarray(q, float), np.asarray(N, float)); out.append(bouton(p + n * sort, u_(n + np.asarray(N) * .8), r, couleur, genre, poids_proches(p[None], sur), trous))
    return out

def rabat_de(arb, sac, Cs, ls, hs, C, N, U, l, h, forme=None, ep=.0024, nx=11, ny=7):
    """Le rabat d'une poche : il suit le sac, redescend sur ses côtés, et se coud à l'étoffe par le haut."""
    R_ = np.cross(U, N); V = []; S = [-1] + list(np.linspace(-1, 1, nx)) + [1]; T = [-1] + list(np.linspace(-1, 1, ny)) + [1]
    for j, t in enumerate(T):
        for i, s in enumerate(S):
            x, y = s * l / 2, t * h / 2
            if forme: dx, dy = forme(s, t); x += dx; y += dy
            o = C + R_ * x + U * y; q = o - Cs; z = (poser_sur(sac, Cs + R_ * np.clip(q @ R_, -.47 * ls, .47 * ls) + U * min(q @ U, .45 * hs), N)[0] - Cs) @ N; z2 = (poser_sur(arb, o, N)[0] - Cs) @ N; k = max(lisse(.90, 1., abs(s)) * .8, lisse(.55, 1., t)); z = max(z * (1 - k) + z2 * k, z2); d = min((1 - abs(s)) * l / 2, (1 - abs(t)) * h / 2)
            V.append(o - N * (q @ N) + N * (z + (-.0012 if i in (0, nx + 1) or j in (0, ny + 1) else .0030 + ep * (.45 + .55 * lisse(0, .004, d)) - .0009 * lisse(.0035, .0055, d) * lisse(.0085, .0060, d))))
    A = nx + 2; return np.array(V), [[j * A + i, j * A + i + 1, (j + 1) * A + i + 1, (j + 1) * A + i] for j in range(ny + 1) for i in range(nx + 1)]

def poche(sur, arb, C, N, U, l, h, couleur, genre, rabat=.36, ep=.0035, pointe=.0, bombe=.004, bout=None, soufflet=False, teinte_rabat=1.06, raide=.55):
    """Une vraie poche : le sac, le rabat, le bouton."""
    C, N, U = (np.asarray(x, float) for x in (C, N, U)); N = u_(N); U = u_(U - N * (U @ N)); v, f = plaquer(arb, C, N, U, l, h, ep, bombe=bombe, creux=.0012, raide=raide); sac = arbre(Piece('x', v, f, 0, 1, 0)); col = hx(couleur) if isinstance(couleur, str) else np.asarray(couleur); out = [Piece('poche', v, f, poids_proches(v, sur), col * .97, genre)]; out[0].plein = (v.copy(), f)
    if soufflet: v, f = plaquer(sac, C - U * h * .06, N, U, l * .16, h * .86, ep * .9, nx=4, ecart=.0012); out.append(Piece('poche', v, f, poids_proches(v, sur), col * .90, genre))
    if rabat:
        hr = h * rabat; pt = (lambda s, t: (0, -pointe * (1 - abs(s)) * (t < 0) * -t)) if pointe else None; C2 = C + U * (h / 2 - hr / 2 + .004); v, f = rabat_de(arb, sac, C, l, h, C2, N, U, l * 1.07, hr, pt); sac = arbre(Piece('x', v, f, 0, 1, 0)); out.append(Piece('poche', v, f, poids_proches(v, sur), col * teinte_rabat, genre))
        for x in out[:-1]: enlever_dessous(x, out[-1], bord=.0065, loin=.014)      # le sac s'arrête sous le rabat : rien ne perce
        if bout: out += boutons(sur, sac, [C2 - U * (hr * .22 + pointe * .5)], bout[0], bout[1], bout[2] if len(bout) > 2 else METAL, N, sort=.0012)
    return out

def adoucir(P, n=2, k=.5):
    P = np.array(P, float)
    for _ in range(n): P[1:-1] = P[1:-1] * (1 - k) + (P[2:] + P[:-2]) * k / 2
    return P

def bande(sur, arb, chemin, largeur, ep, couleur, genre, nom='bande', pas=.012, vers=None, K=6, ecart=0., metre=1., lisse_=2, W=None, ferme=False):
    """Une bande cousue le long d'un chemin : galon, sangle, fermeture. uv = (mètres le long, travers), pour les dents et les piqûres du shader."""
    c0 = np.array(chemin, float); c0 = np.concatenate([c0, c0[:1]]) if ferme else c0; l = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(c0, axis=0), axis=1))]); n = max(3, int(l[-1] / pas) + 1); t = np.linspace(0, l[-1], n); c0 = np.stack([np.interp(t, l, c0[:, k]) for k in range(3)], 1); P, N = [], []
    for i, o in enumerate(c0):
        if vers is not None: d = u_(vers[i * len(vers) // n] if np.ndim(vers) == 2 else vers(o) if callable(vers) else vers); p, m = poser_sur(arb, o, d)
        else: p, m, _, _ = arb.find_nearest(V3(o)); p, m = np.array(p), np.array(m)
        P.append(p); N.append(m)
    P = adoucir(P, lisse_); N = adoucir(N, 4); N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9); T = np.gradient(P, axis=0); T /= np.maximum(np.linalg.norm(T, axis=1, keepdims=True), 1e-9); S = np.cross(N, T); S /= np.maximum(np.linalg.norm(S, axis=1, keepdims=True), 1e-9); x = np.concatenate([[-1], np.linspace(-1, 1, K), [1]]); V, UV = [], []; m = K + 2; long = np.linspace(0, l[-1], n)
    for i in range(n):
        la = (largeur[i * len(largeur) // n] if np.ndim(largeur) else largeur) / 2
        for k, s in enumerate(x):
            q = P[i] + S[i] * s * la; h = arb.find_nearest(V3(q)); z = (q - np.array(h[0])) @ N[i] if h[0] is not None and h[3] < .02 else 0; q = q + N[i] * ((-.0015 if k in (0, m - 1) else ecart + ep * (.55 if k in (1, m - 2) else 1)) - min(z, 0) * 1.); V.append(q); UV.append([.002 + (long[i] / (metre * 2.6)) % 1, (s + 1) / 2 * .996 + .002])
    F = [[i * m + k, i * m + k + 1, (i + 1) * m + k + 1, (i + 1) * m + k][::-1] for i in range(n - 1) for k in range(m - 1)]; V = np.array(V); return Piece(nom, V, F, poids_proches(V, sur) if W is None else W, hx(couleur) if isinstance(couleur, str) else couleur, genre, uv=np.array(UV))

def ourlets(p, largeur=.014, ep=.0028, couleur=None, garder=None, genre=None, dehors=1.):
    """Les bords d'une étoffe repliés sur eux-mêmes : une tranche ronde au lieu d'un papier."""
    n = ct.normales(p.v, p.f); V, F, W, C, S = [], [], [], [], []; d = 0; ar = arbre(p)
    for b in ct.bords(p.f):
        if len(b) < 8 or (garder is not None and not garder(p.v[b].mean(0), p.v[b])): continue
        b = np.array(b); q = p.v[b]; N = (n[b] + np.roll(n[b], 1, 0) + np.roll(n[b], -1, 0)) / 3; N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9); t = np.roll(q, -1, 0) - np.roll(q, 1, 0); t /= np.maximum(np.linalg.norm(t, axis=1, keepdims=True), 1e-9); de = np.cross(N, t); m = len(b)
        for a, z in ((.0035, .0009), (-.0004 * dehors, .0011), (-ep * .62 * dehors, -ep * .35), (-ep * .30, -ep)): V.append(q + de * a + N * z)
        r_ = q + de * min(largeur, .0065) - N * ep * .9     # le repli, à l'intérieur : court, il épouse l'étoffe et ne la traverse pas
        for i in range(m):
            h, g, _, u = ar.find_nearest(V3(r_[i]))
            if h is not None and u < largeur: g = np.array(g); r_[i] = np.array(h) - g * np.sign(g @ N[i] or 1) * max(ep * .9, .0025)
        V.append(r_)
        for r in range(4): F += [[d + r * m + i, d + r * m + (i + 1) % m, d + (r + 1) * m + (i + 1) % m, d + (r + 1) * m + i][::-1] for i in range(m)]
        W += [p.W[b]] * 5; S += [p.s[b]] * 5; C += [p.c[b] * (.97 if couleur is None else 1) if couleur is None else np.tile(hx(couleur), (m, 1))] * 5; d += 5 * m
    if not V: return None
    return Piece('ourlet', np.concatenate(V), F, np.concatenate(W), np.concatenate(C), p.m[0] if genre is None else genre, np.concatenate(S))

def boucle(sur, arb, C, N, U, l, h, couleur='#8a8d90', ep=.0032, sort=.004, ardillon=True, genre=METAL):
    """Un cadre de métal et son ardillon."""
    C, N = np.asarray(C, float), u_(N); p, n = poser_sur(arb, C, N); n = u_(n + N * .7); U = u_(U - n * (U @ n)); R_ = np.cross(U, n); p = p + n * sort; k = .18 * min(l, h); pts = [p + R_ * x + U * y for x, y in ((-l / 2 + k, h / 2), (l / 2 - k, h / 2), (l / 2, h / 2 - k), (l / 2, -h / 2 + k), (l / 2 - k, -h / 2), (-l / 2 + k, -h / 2), (-l / 2, -h / 2 + k), (-l / 2, h / 2 - k))]
    o = [tube(pts, ep, 7, ferme=True, couleur=couleur, genre=genre)] + ([tube([p - R_ * l * .10, p + n * ep * .8, p + R_ * l * .52], ep * .62, 6, couleur=couleur, genre=genre), tube([p - R_ * l * .10 + U * h * .46, p - R_ * l * .10 - U * h * .46], ep * .7, 6, couleur=couleur, genre=genre)] if ardillon else []); f = unir(*o); return Piece('boucle', f.v, f.f, np.tile(poids_proches(p[None], sur), (len(f.v), 1)), f.c, f.g)

# ── chaussures ──
def _empreinte(c, s):
    """Où est le pied : talon, direction, longueur, largeur, hauteur du cou-de-pied."""
    q = c.v[(c.W[:, I['pied' + s]] + c.W[:, I['orteils' + s]] > .5) & (c.v[:, 1] < .10 * c.e)]; d = u_((c.p('orteils' + s) - c.p('pied' + s)) * [1, 0, 1]); m = np.cross([0, 1., 0], d); a, b = q @ d, q @ m; o = d * a.min() + m * (b.max() + b.min()) / 2; return o, d, m, np.ptp(a), np.ptp(b), (c.p('orteils' + s) - o) @ d / np.ptp(a)

def chaussures(c, genre_='bottine', couleur='#2c1c12', semelle='#17100b', haut_=.16, accent=None, lacets=None, matiere=CUIR):
    """Des chaussures montées comme des vraies : semelle, talon, empeigne, tige, languette, lacets."""
    e = c.e; out = []; bask = genre_ == 'basket'; soul = genre_ == 'soulier'; st = dict(bottine=(.013, .024, .012), soulier=(.008, .020, .008), basket=(.030, .036, .016))[genre_]; Ka = 15
    tt = np.array([0, .015, .05, .11, .20, .31, .42, .53, .63, .72, .80, .87, .93, .97, .992, 1.]); W_ = np.interp(tt, [0, .015, .05, .11, .2, .31, .42, .53, .63, .72, .8, .87, .93, .97, .992, 1.], [.10, .36, .60, .74, .77, .72, .73, .81, .91, .97, .95, .86, .71, .52, .29, .08]); H_ = np.interp(tt, [0, .03, .10, .22, .34, .45, .56, .66, .76, .86, .94, .985, 1.], [.045, .070, .088, .100, .100, .088, .072, .060, .052, .046 if not soul else .040, .038 if not soul else .031, .024, .010]); dec = np.interp(tt, [0, .3, .6, .8, 1.], [0, 0, .02, .05, .07 if not soul else .05])
    for s, z in (('G', 1), ('D', -1)):
        o, d, m, L, La, tj = _empreinte(c, s); o = o - d * .012 * e; L = L + (.030 if soul else .026) * e; La = La * (1.0 if soul else 1.04) + .004 * e; bas = -.012 * e; ct_ = lambda t: o + d * t * L - m * z * np.interp(t, tt, dec) * La; po = lambda t: np.eye(len(sq.OS))[I['pied' + s]] * (1 - lisse(tj - .07, tj + .07, t)) + np.eye(len(sq.OS))[I['orteils' + s]] * lisse(tj - .07, tj + .07, t); y0 = lambda t: bas + (np.interp(t, [0, .35, .55, 1], [st[1], st[1], st[0], st[0] * (.9 if not bask else .8)]) + (.006 * lisse(.80, 1., t) if bask or soul else .004 * lisse(.85, 1, t))) * e
        V, W, C, UV = [], [], [], []
        for i, t in enumerate(tt):                       # l'empeigne
            hw = W_[i] * La / 2 * .97; top = H_[i] * e * (1.10 if bask else 1.); yb = y0(t) - .003 * e
            for k in range(Ka): a = np.pi * k / (Ka - 1); co, si = np.cos(a), np.sin(a); V.append(ct_(t) + m * hw * np.sign(co) * abs(co) ** .72 * (1 - .10 * si * (t < .5)) + np.array([0, yb + (top - yb + bas) * abs(si) ** (.80 if t > .6 else .9), 0])); W.append(po(t))
        F = [[i * Ka + k, (i + 1) * Ka + k, (i + 1) * Ka + k + 1, i * Ka + k + 1] for i in range(len(tt) - 1) for k in range(Ka - 1)]; V = np.array(V); pli = np.repeat(np.exp(-((tt - tj + .02) / .055) ** 2), Ka); V[:, 1] -= pli * .0022 * e * np.sin((V @ d) * 430) * (V[:, 1] > .03 * e); col = hx(couleur) * (.86 + .26 * bruit(V, 38)[:, None]); emp = Piece('chaussure', V, F, np.array(W), col, matiere); out.append(emp)
        # la semelle : un contour, trois rangs, un talon
        B = []; ti = np.linspace(0, 1, 22); ct2 = [(t, 1) for t in ti] + [(t, -1) for t in ti[::-1]]; n = len(ct2); V, W, C = [], [], []; ha = lambda t: y0(t)
        for r, (de, k) in enumerate(((-.006, 0), (.0015, .05), (.0035 if bask else .002, .35), (.0030 if bask else .003, .80), (.0015, 1.), (-.007, 1.02))):
            for t, w in ct2:
                hw = np.interp(t, tt, W_) * La / 2 + de * e + (.004 * e if bask else .0025 * e); q = ct_(t) + m * w * hw + d * (de * e if t in (0, 1) else 0) * (1 if t == 1 else -1); b0 = bas + (0 if bask or t < .36 or genre_ == 'basket' else (st[1] - st[2]) * .55 * e * lisse(.36, .42, t) * lisse(.70, .52, t)); q[1] = b0 + (ha(t) - b0) * k + (.004 * e * lisse(.86, 1, t) * (1 - k)); V.append(q); W.append(po(t)); C.append(hx(accent) if accent and bask and r in (2,) else hx(semelle) * (1.0 if k > .5 else .8))
        F = [[r * n + i, r * n + (i + 1) % n, (r + 1) * n + (i + 1) % n, (r + 1) * n + i] for r in range(5) for i in range(n)]; F += [[i + 1, i, n - 1 - i, n - 2 - i] for i in range(21)]
        if z < 0: pass
        V = np.array(V); se = Piece('semelle', V, F, np.array(W), np.array(C), GOMME if bask else CUIR); g = ct.normales(se.v, se.f); f0 = (g * (se.v - se.v.mean(0))).sum()
        if f0 < 0: se.f = [q[::-1] for q in se.f]
        out.append(se); g = ct.normales(emp.v, emp.f)
        if (g * (emp.v - emp.v.mean(0))).sum() < 0: emp.f = [q[::-1] for q in emp.f]
        # la tige autour de la cheville
        v = c.v; u, f = ct.sous_maillage(v, c.tights, (v[:, 1] < haut_ * e) & (v[:, 1] > .050 * e) & (np.sign(v[:, 0]) == z)); w = v[u].copy(); nn = ct.normales(w, f); w += nn * (.0075 if soul else .011 if not bask else .013) * e; ti_ = Piece('tige', w, f, c.W[u], hx(couleur) * (.9 + .22 * bruit(w, 38)[:, None]), matiere if not bask else SERGE); ti_.v = ct.lisser_bords(ti_.v, ti_.f, 6); out.append(simplifier(ti_, 700, True)); r = ourlets(ti_, .02, .004); out += [r] if r else []
        arb = arbre(emp, ti_)
        if lacets:
            cou = [np.interp(k, [0, 1], [.66, .40]) for k in np.linspace(0, 1, 5)]
            la_ = bande(emp, arb, [ct_(t) + [0, .13 * e, 0] for t in np.linspace(.68, .36, 9)], .034 * e, .0028 * e, hx(couleur) * 1.12, matiere, 'languette', vers=u_(d * .35 + [0, 1., 0])); out.append(la_); ar2 = arbre(emp, ti_, la_)
            for t in cou:
                for q in (1, -1): out.append(bande(emp, ar2, [ct_(t) + m * x * .024 * e + d * x * q * .006 * e + [0, .13 * e, 0] for x in np.linspace(-1, 1, 6)], .0048 * e, .0024 * e, lacets, TRICOT, 'lacet', pas=.009, vers=u_(d * .35 + [0, 1., 0]), K=3))
        if soul or genre_ == 'bottine': out.append(bande(emp, arbre(emp), [ct_(t) + m * x * La * .40 + [0, .10 * e, 0] for t, x in ((.735, -1), (.755, -.5), (.762, 0), (.755, .5), (.735, 1))], .0035 * e, .0012 * e, hx(couleur) * .75, matiere, 'couture', vers=np.array([0, 1., .0]), K=3))
        if accent and bask: out.append(bande(emp, arbre(emp, ti_), [ct_(t) + m * z * La * .45 + [0, y * e, 0] for t, y in ((.10, .055), (.25, .042), (.42, .040), (.56, .052))], .010 * e, .0016 * e, accent, GOMME, 'filet', vers=m * z + [0, .25, 0]))
    return out

def chappal(c, peau, couleur='#5a3820', semelle='#2b1a10'):
    """La sandale de Peshawar : deux larges brides croisées, une bride au talon, la peau du pied visible."""
    e = c.e; P_ = membres(c, peau, mains=False, pieds=True, tp=1500); out = list(P_); arb = arbre(*P_)
    for s, z in (('G', 1), ('D', -1)):
        o, d, m, L, La, tj = _empreinte(c, s); o = o - d * .008 * e; L2 = L + .018 * e; ti = np.linspace(0, 1, 20); pr = lambda t: np.interp(t, [0, .015, .05, .11, .2, .31, .42, .53, .63, .72, .8, .87, .93, .97, .992, 1.], [.10, .36, .60, .74, .77, .74, .76, .85, .95, 1., .99, .93, .80, .60, .34, .10]) * La * .54; ct2 = [(t, 1) for t in ti] + [(t, -1) for t in ti[::-1]]; n = len(ct2); V, W = [], []; po = lambda t: np.eye(len(sq.OS))[I['pied' + s]] * (1 - lisse(tj - .07, tj + .07, t)) + np.eye(len(sq.OS))[I['orteils' + s]] * lisse(tj - .07, tj + .07, t)
        for de, y in ((-.004, -.016), (.001, -.0145), (.0015, -.004), (-.001, .0022), (-.012, .0024)):
            for t, w in ct2: V.append(o + d * t * L2 + m * w * (pr(t) + de * e) + [0, y * e - (.006 * e * (t < .30) if y < -.01 else 0), 0]); W.append(po(t))
        F = [[r * n + i, r * n + (i + 1) % n, (r + 1) * n + (i + 1) % n, (r + 1) * n + i] for r in range(4) for i in range(n)] + [[4 * n + i, 4 * n + i + 1, 4 * n + n - 2 - i, 4 * n + n - 1 - i] for i in range(19)] + [[i + 1, i, n - 1 - i, n - 2 - i] for i in range(19)]; V = np.array(V); se = Piece('semelle', V, F, np.array(W), hx(semelle), CUIR); g = ct.normales(V, F)
        if (g * (V - V.mean(0))).sum() < 0: se.f = [q[::-1] for q in F]
        out.append(se); at = lambda t, x, y: o + d * t * L2 + m * x * La + np.array([0, y * e, 0]); haut = lambda x: u_(np.array([0, 1., 0]) + m * x * .9)
        for q in (1, -1): out.append(bande(P_[0], arb, [at(.80 - .30 * k, q * (-.56 + 1.12 * k), .004 + .085 * np.sin(np.pi * k) ** .7 * (.7 + .5 * k)) for k in np.linspace(0, 1, 11)], .034 * e, .0032 * e, hx(couleur) * (1. if q > 0 else .92), CUIR, 'bride', vers=lambda p: u_((p - (o + d * ((p - o) @ d))) * [1, 1, 1] + [0, .012, 0]), ecart=.001 + .0012 * (q > 0)))
        cou = c.p('pied' + s); out.append(bande(P_[0], arb, [cou + (d * np.cos(a) * .062 + m * np.sin(a) * .046) * e + [0, (-.030 + .020 * np.cos(a)) * e, 0] for a in np.linspace(.75, 2 * np.pi - .75, 17)], .018 * e, .003 * e, couleur, CUIR, 'bride', vers=lambda p: u_((p - cou) * [1, 0, 1])))
    return out

# ── la tête ──
def yeux_fins(c, iris='#3a2212', K=20):
    out = []; e = c.e; an = [.10, .20, .30, .40, .50, .65, .85, 1.1, 1.5]
    for s in 'LR':
        g = np.unique(c.b.faces[f'helper-{s.lower()}-eye'][:, :4]); q = c.v[g]; ctr = (q.max(0) + q.min(0)) / 2; r = (q[:, 0].max() - q[:, 0].min()) / 2; V = [ctr + [0, 0, r * 1.012]]; UV = [[.5, .5]]
        for t in an:
            for k in range(K): a = 2 * np.pi * k / K; V.append(ctr + r * (1 + .012 * lisse(.45, .30, t)) * np.array([np.sin(t) * np.cos(a), np.sin(t) * np.sin(a), np.cos(t)])); UV.append([.5 + .5 * np.sin(t) * np.cos(a), .5 + .5 * np.sin(t) * np.sin(a)])
        F = [[0, 1 + k, 1 + (k + 1) % K] for k in range(K)] + [[1 + i * K + k, 1 + (i + 1) * K + k, 1 + (i + 1) * K + (k + 1) % K, 1 + i * K + (k + 1) % K] for i in range(len(an) - 1) for k in range(K)]; out.append(Piece('oeil', V, F, 'tete', hx(iris), OEIL, uv=np.array(UV), couche=1.))
    return out

def cils(c, couleur='#0d0806', haut_=1.):
    """Les cils de la base libre, courbés ; le shader y découpe les poils."""
    out = []
    for s in 'lr':
        o = c.v[np.unique(c.b.faces[f'helper-{s}-eye'][:, :4])]; o = (o.max(0) + o.min(0)) / 2
        for k in (1, 2):
            q = c.b.faces[f'helper-{s}-eyelashes-{k}'][:, :4]; u = np.unique(q); m = -np.ones(len(c.v), int); m[u] = np.arange(len(u)); v = c.v[u]; d = np.linalg.norm(v - o, axis=1); t = (d - d.min()) / max(np.ptp(d), 1e-9); x = (v[:, 0] - v[:, 0].min()) / max(np.ptp(v[:, 0]), 1e-9); out.append(Piece('cils', v, [[int(m[i]) for i in dict.fromkeys(f)] for f in q], c.W[u], hx(couleur), CIL, uv=np.stack([.01 + .98 * x, .01 + .98 * np.clip(t, 0, 1)], 1), couche=1. if v[:, 1].mean() > o[1] else .5))
    return out

def part_tete(c, col=.030): return (c.v[:, 1] > c.p('cou')[1] - col * c.e) & (np.abs(c.v[:, 0]) < .13 * c.e)

def fondre_cou(T, c, couleur):
    """Le cou nu rejoint le torse : mêmes sommets, mêmes normales, et l'image du visage s'efface dans la couleur du corps."""
    fc = np.array([q + [q[-1]] * (4 - len(q)) for q in c.faces]); d, i = cKDTree(c.v).query(T.v); bo = min((np.array(b) for b in ct.bords(T.f) if len(b) > 12), key=lambda b: T.v[b, 1].mean()); D = cKDTree(T.v[bo]).query(T.v)[0] / c.e; T.k[:] = .52 + .48 * lisse(.0, .045, D); T.c[:] = couleur; n = ct.normales(T.v, T.f); g = D < .03; n[g] = ct.normales(c.v, fc)[i[g]]; T.n = n

def tete_fine(c, col=.030):
    """La tête entière de la base, sans réduction : paupières, lèvres et oreilles gardent leur dessin."""
    v, e = c.v, c.e; F = cadre_visage(c); F['e'] = e; g = part_tete(c, col); g[anneaux(c.b)[1]] = False; u, f = ct.sous_maillage(v, np.array([q + [q[-1]] * (4 - len(q)) for q in c.faces]), g); p = Piece('tete', v[u], f, c.W[u], 1., PEAU); p.uv = uv_tete(p.v, F); p.k[:] = 1; return p, F

# ── la bouche ──
AXE_LEVRES = (537, 520, 474, 468, 509, 467, 466, 455, 362)      # dans la base, au milieu de la lèvre du haut : de la fente vers le nez
def anneaux(b):
    """Des boucles d'arêtes régulières entourent la fente des lèvres. Rend ces boucles (vingt sommets : du milieu du haut au milieu du bas par le côté gauche) et les sommets de la cavité cachée derrière."""
    if hasattr(b, 'bouche'): return b.bouche
    F_ = [list(dict.fromkeys(int(k) for k in q)) for q in b.faces['body'][:, :4]]; adj, coins = {}, {}
    for q in F_:
        for i, a in enumerate(q): n = q[(i + 1) % len(q)]; adj.setdefault(a, set()).add(n); adj.setdefault(n, set()).add(a); coins.setdefault(a, []).append((q[i - 1], n))
    def suite(a, m): vus = {q if p == a else p for p, q in coins[m] if a in (p, q)}; return next(x for x in adj[m] if x != a and x not in vus)
    R = []
    for a in AXE_LEVRES:
        L = [a, next(x for x in adj[a] if b.v[x, 0] > 5e-3)]
        while len(L) < 20: L.append(suite(L[-2], L[-1]))
        assert abs(b.v[L[-1], 0]) < 1e-4; R.append(L)
    tour_, a, m = {AXE_LEVRES[0]}, R[0][0], R[0][1]
    while m not in tour_: tour_.add(m); a, m = m, suite(a, m)
    creux, file = {554: 1}, [554]                                # derrière la lèvre du haut : de proche en proche, sans jamais repasser la fente
    for a in file:
        for x in adj[a]:
            if x not in tour_ and x not in creux: creux[x] = creux[a] + 1; file.append(x)
    b.rang = creux; b.bouche = np.array(R), np.array(sorted(creux)); return b.bouche

DENTS_H = ((8.6, 10.2, 0), (6.7, 9.0, 0), (7.6, 10.0, 1), (7.0, 8.4, .3), (6.8, 8.0, .3)); DENTS_B = ((5.4, 9.0, 0), (6.0, 9.2, 0), (6.9, 10.2, .8), (7.1, 8.6, .4), (7.2, 8.2, .3))      # largeur, hauteur (mm), pointe
def bouche(c, F, ivoire='#e6ddca'):
    """Ce qu'on voit quand les lèvres s'écartent : la cavité, les gencives, vingt dents, la langue. La couleur dit déjà l'ombre ; elle ne se mesure pas."""
    e, v, b = F['e'], c.v, c.b; R, cav = anneaux(b); out = []; g = np.zeros(len(v), bool); g[cav] = True; f = [q for q in c.faces if g[q].any()]; u = np.unique(np.concatenate(f)); r = -np.ones(len(v), int); r[u] = np.arange(len(u))
    k = np.array([b.rang.get(int(i), 0) for i in u]); t = lisse(0, 6, k)[:, None]; p = Piece('gorge', v[u], [[int(r[i]) for i in q] for q in f], c.W[u], hx('#8a443c') * (1 - t) + hx('#2a0f0e') * t, HUMIDE); p.ao = np.interp(k, [0, 1, 2, 4, 7], [.80, .55, .32, .12, .03]); out.append(p)
    H = v[np.unique(b.faces['helper-upper-teeth'][:, :4])]; X, za, zf = np.abs(H[:, 0]).max(), H[:, 2].min(), H[:, 2].max() - .0022 * e; y0 = v[R[0][0], 1]; mm = .001 * e * min(1., X / (.0310 * e))
    for haut_, D, os_ in ((1, DENTS_H, 'tete'), (0, DENTS_B, 'machoire')):
        X_, z_, ye = (X, zf, y0 - .0024 * e) if haut_ else (X - .0022 * e, zf - .0026 * e, y0 + .0002 * e); a = np.linspace(0, 1.45, 240); A = np.stack([X_ * np.sin(a), z_ - (zf - za) * (1 - np.cos(a))], 1); s_ = np.r_[0, np.cumsum(np.linalg.norm(np.diff(A, axis=0), axis=1))]
        def arc(s, d): S = np.abs(s); q = np.array([np.interp(S, s_, A[:, 0]), np.interp(S, s_, A[:, 1])]); w = np.array([np.interp(S + 2e-4, s_, A[:, 0]), np.interp(S + 2e-4, s_, A[:, 1])]) - q; w /= np.linalg.norm(w); sg = 1 if s >= 0 else -1; return np.array([sg * (q[0] - w[1] * d), 0, q[1] + w[0] * d])
        sens = 1 if haut_ else -1; V, Fa, C, AO = [], [], [], []; iv = hx(ivoire)
        for cote_ in (1, -1):
            s0 = .15 * mm
            for i, (la, ha, po) in enumerate(D):
                la *= mm; ha *= mm; n0 = len(V); T_ = (-1, -.72, 0, .72, 1); rangs = (0, .30, .62, .90, 1., 1.15)
                for h in rangs:
                    for x in T_:
                        dehors = (.0011 * (1 - abs(x) ** 3) + .0009 * np.sin(np.pi * min(h, 1) * .85) - (.0011 if h > .95 else 0) - (.0042 if h > 1.1 else 0) - (.0006 if h == 0 else 0)) * e; q = arc(cote_ * (s0 + la * (.5 + .5 * x * (.84 + .16 * min(1, h * 1.6)))), dehors)
                        y = ye + sens * (ha * (1 - min(h, 1)) * (1 - .16 * x * x if h == 0 else 1) + (mm * (.75 * x ** 4 + po * 1.5 * abs(x)) if h > .85 else 0)); V.append(q + [0, y, 0]); f_ = 1 - lisse(.35, 1.02, (s0 + la / 2) / (36 * mm)); C.append(iv * (.62 + .38 * f_) * np.interp(h, [0, .3, .8, 1.], [.80, .97, 1., .92]) * (1 - .30 * abs(x) ** 5) * (hx('#ffffff') * (1 - (h == 0) * .4) + hx('#c98f80') * (h == 0) * .4)); AO.append((.80 * f_ + .04) * np.interp(h, [0, .5, 1, 1.15], [.55, .9, 1, .5]))
                m = len(T_); q_ = [[n0 + j * m + k, n0 + j * m + k + 1, n0 + (j + 1) * m + k + 1, n0 + (j + 1) * m + k] for j in range(len(rangs) - 1) for k in range(m - 1)]; Fa += q_ if cote_ * sens < 0 else [z[::-1] for z in q_]; s0 += la + .12 * mm
        n0 = len(V); S = np.linspace(-1, 1, 25) * 36 * mm; bo = np.cumsum([0] + [d[0] for d in D]) * mm        # la gencive suit le collet de chaque dent
        for h in range(3):
            for s in S: i = min(len(D) - 1, int(np.searchsorted(bo, abs(s), 'right') - 1)); V.append(arc(s, (.0004, .0021, .0012)[h] * e) + [0, ye + sens * (D[i][1] * mm - (.0012, -.0010, -.0075)[h] * e), 0]); f_ = 1 - lisse(.35, 1.02, abs(s) / (36 * mm)); C.append(hx('#a4615a') * (.6 + .4 * f_)); AO.append((.5 * f_ + .03) * (1, .8, .3)[h])
        q_ = [[n0 + h * 25 + k, n0 + h * 25 + k + 1, n0 + (h + 1) * 25 + k + 1, n0 + (h + 1) * 25 + k] for h in range(2) for k in range(24)]; Fa += q_ if sens > 0 else [z[::-1] for z in q_]
        p = Piece('dents', V, Fa, os_, np.array(C), HUMIDE, couche=1.); p.ao = np.array(AO); out.append(p)
    q = b.faces['helper-tongue'][:, :4]; u = np.unique(q); r[u] = np.arange(len(u)); w = v[u] - [0, .0025 * e, .0010 * e]; t = lisse(w[:, 2].max(), w[:, 2].max() - .040 * e, w[:, 2]); p = Piece('langue', w, [[int(r[i]) for i in dict.fromkeys(x)] for x in q], 'machoire', hx('#a85a55') * (1 - .5 * t[:, None]), HUMIDE, couche=1.); p.ao = .50 * (1 - t) ** 1.5 + .02; out.append(p)
    return out

LIGNE = lambda z: np.interp(z, [-.10, -.04, .0, .03, .06, .10], [-.075, -.045, .0, .035, .062, .066])
LIGNE_L = lambda z: np.interp(z, [-.10, -.056, -.047, -.041, -.030, -.006, -.001, .003, .010, .016, .021, .034, .046, .06, .10], [-.075, -.058, -.030, .016, .024, .022, .008, -.012, -.016, -.012, .016, .036, .048, .062, .066])      # l'oreille dégagée, la patte devant
LIGNE_K = lambda z: np.interp(z, [-.10, -.058, -.050, -.045, -.038, -.028, -.008, -.002, .003, .010, .018, .025, .030, .034, .039, .048, .06, .10], [-.075, -.062, -.046, -.018, .010, .0165, .0165, .006, -.014, -.019, -.017, -.004, .016, .032, .043, .053, .0605, .0645])
LIGNE_M = lambda x, z: LIGNE_K(z) + lisse(.045, .062, z) * (.001 + .0085 * np.exp(-((np.abs(x) - .042) / .013) ** 2) - .003 * np.exp(-(x / .013) ** 2))      # Kale : la tempe fournie, le golfe léger, une pointe au milieu du front

def cuir_chevelu(c, F):
    """Hauteur au-dessus de la ligne d'implantation, pour des points (x, y, z)."""
    e = F['e']; return lambda P: (P[..., 1] - F['yeux']) / e - LIGNE((P[..., 2] - F['axe'][2]) / e)

def meches(c, F, couleur, coupe, n=620, graine=4, seg=6, larg=.0036, reflet=1., tri=None, folie=.13):
    """Des cheveux en mèches effilées. coupe(p, h) → None (rien ne pousse là) ou (longueur, direction, redressement, retombée) ; h : hauteur au-dessus de l'implantation."""
    e = c.e; h_ = np.random.RandomState(graine); fc = np.array([q + [q[-1]] * (4 - len(q)) for q in c.faces]); u, f = ct.sous_maillage(c.v, fc, (c.v[:, 1] > F['yeux'] - .08 * e) & (np.abs(c.v[:, 0]) < .11 * e)); v = c.v[u]; arb = arbre(Piece('x', v, f, 0, 1, 0)); N = ct.normales(v, f); H = cuir_chevelu(c, F); T = [(q[0], q[1], q[2]) for q in f] + [(q[0], q[2], q[3]) for q in f if len(q) > 3]; A = np.array([np.linalg.norm(np.cross(v[b] - v[a], v[d] - v[a])) for a, b, d in T]); P, R_ = [], []; hc = hx(couleur)
    for k in h_.choice(len(T), n * 40, p=A / A.sum()):
        a, b = h_.rand(2); a, b = (1 - a, 1 - b) if a + b > 1 else (a, b); t = T[k]; p = v[t[0]] * (1 - a - b) + v[t[1]] * a + v[t[2]] * b; g = coupe(p, float(H(p)))
        if g is None or (R_ and min(np.linalg.norm(np.array(R_) - p, axis=1)) < larg * e * 1.05): continue
        R_.append(p); P.append((p, u_(N[t[0]] + N[t[1]] + N[t[2]]), g))
        if len(P) >= n: break
    out = []; ordre = sorted(P, key=lambda x: -x[0][2]) if tri is None else sorted(P, key=tri)
    for p, m, (L, d, red, tombe) in ordre:
        L = L * e * (.82 + .36 * h_.rand()); d = u_(d + h_.randn(3) * folie); w = larg * e * (.75 + .6 * h_.rand()) * (.45 if tombe > .5 else 1); q = p - m * .003 * e; di = u_(m * red + d); ch, no = [q], [m]
        for i in range(seg):
            q = q + di * L / seg; o, nn, _, _ = arb.find_nearest(V3(q)); o, nn = np.array(o), np.array(nn); z = (q - o) @ nn; mini = (.0030 + .0070 * np.sin(np.pi * min(1, (i + 1) / seg * .8)) * (.6 + .8 * h_.rand())) * e
            if z < mini: q = q + nn * (mini - z)
            di = u_(di * .72 + d * .30 - np.array([0, tombe, 0]) * (i + 1) / seg - nn * max(0, z - .035 * e) * 4); ch.append(q); no.append(u_(nn + m * .4))
        ch = adoucir(ch, 1); K = 3; V, UV = [], []; al = h_.rand()
        for i in range(seg + 1):
            t = i / seg; ta = u_(ch[min(i + 1, seg)] - ch[max(i - 1, 0)]); si = u_(np.cross(ta, no[i])); up = np.cross(si, ta); r = w * (np.interp(t, [0, .10, .28, .60, .85, 1], [.35, .75, 1., .96, .70, .12]))
            for x, y in ((-1, -.10), (0, .55), (1, -.10)): V.append(ch[i] + si * x * r + up * y * r); UV.append([.01 + .98 * t, .02 + .96 * (x + 1) / 2])
        fs = [[i * K + k, i * K + k + 1, (i + 1) * K + k + 1, (i + 1) * K + k] for i in range(seg) for k in range(2)]; V = np.array(V)
        if (ct.normales(V, fs) * np.repeat(np.array(no), K, 0)).sum() < 0: fs = [q[::-1] for q in fs]
        out.append((V, fs, UV, np.tile(hc * (.80 + .16 * al), (len(V), 1)) * (.78 + .50 * np.repeat(np.linspace(0, 1, seg + 1), K) ** 1.2 * reflet)[:, None], np.full(len(V), .02 + .96 * h_.rand())))
    V, Fa, d = [], [], 0
    for v_, fs, *_ in out: Fa += [[i + d for i in q] for q in fs]; V.append(v_); d += len(v_)
    return Piece('meches', np.concatenate(V), Fa, 'tete', np.concatenate([o[3] for o in out]), MECHE, 0., np.concatenate([np.array(o[2]) for o in out]), np.concatenate([o[4] for o in out]))

def coupe_arham(F, e, petit=False):
    """La coupe d'Arham : tempes rases, le dessus long, ramené en avant et sur le côté."""
    ht = lambda P: lisse(.050, .078, (P[..., 1] - F['yeux']) / e)
    def f(q, h):
        y, z, x = (q[1] - F['yeux']) / e, (q[2] - F['axe'][2]) / e, q[0] / e
        if h < .002 + .006 * np.exp(-((abs(x) - .046) / .012) ** 2) or y < .062 - .010 * (z < -.02) or abs(x) > .064: return None
        k = lisse(-.01, .085, z); on = np.sin(x * 70 + z * 40) * .16; L = (.034 + .030 * k - .014 * lisse(.03, .064, abs(x))) * (.82 if petit else 1); return L, u_([.50 + x * 6 + on, .04 + .20 * k, .42 * k - .85 * (1 - k) + on]), .22 + .52 * k * (1 - .6 * lisse(.03, .06, abs(x))), .20 + .10 * k
    return ht, f

def duvet(T, F, dens, long, couleur, couches=4):
    """Cheveux ras : la peau recopiée en couches, percées par le shader. dens(P) → 0..1. Tranché net sur la ligne d'implantation, fondu à la nuque."""
    e = F['e']; H = lambda P: (P[..., 1] - F['yeux']) / e - LIGNE((P[..., 2] - F['axe'][2]) / e); B = lambda P: np.minimum(H(P) + .002, (P[..., 1] - F['yeux']) / e + .072); (v, W, n), f = couper(T.v, T.f, T.W, B(T.v) * e, ct.normales(T.v, T.f)); d = dens(v) * lisse(-.074, -.050, (v[:, 1] - F['yeux']) / e)
    gr = np.array([max(d[i] for i in q) for q in f]) > .02; u, f = ct.sous_maillage(v, [np.array(q) for q, x in zip(f, gr) if x], np.ones(len(v), bool)); v, W, n, d = v[u], W[u], n[u], d[u]; out = []
    for k in range(1, couches + 1): t = k / couches; q = v + (n + [0, -.35 * t, -.25 * t]) * (long(v) * d * t)[:, None]; out.append(Piece('barbe', q, f, W, hx(couleur) * (.6 + .6 * t), POIL, 0, couche=np.clip(t * (1.30 - .55 * d) + .35 * lisse(.25, .0, d), .02, .98)))
    return out

def couper(v, f, W, g, *X):
    """Garde ce qui a g > 0, tranché net là où g s'annule. X : d'autres valeurs par sommet, tranchées avec."""
    n0 = len(v); A = [np.array(x, float).reshape(n0, -1) for x in (v, W) + X]; plus = [[] for _ in A]; vus = {}; F = []; g = np.array(g, float); g0 = g.copy()
    ar = np.array(sorted({(min(a, b), max(a, b)) for q in f for a, b in zip(q, list(q[1:]) + [q[0]]) if a != b})); ar = np.concatenate([ar, ar[:, ::-1]]); i, j = ar.T; de = g0[j] - g0[i]; t = np.where(np.abs(de) > 1e-9, -g0[i] / np.where(np.abs(de) > 1e-9, de, 1), 9.); ok = (t >= 0) & (t < .34); o = np.lexsort((-np.abs(de), i)); o = o[ok[o]]; q, k = np.unique(i[o], return_index=True); o = o[k]
    for a in A: a[i[o]] = a[i[o]] + (a[j[o]] - a[i[o]]) * t[o][:, None]      # un sommet tout près de la coupe y glisse : pas de maille minuscule
    g[i[o]] = 0
    def mil(i, j):
        k = (i, j) if i < j else (j, i)
        if k not in vus:
            i, j = k; t = g[i] / (g[i] - g[j]); vus[k] = n0 + len(vus)
            for a, q in zip(A, plus): q.append(a[i] + (a[j] - a[i]) * t)
        return vus[k]
    for q in f:
        q = list(dict.fromkeys(q)); r = q
        if not any(g[i] > 0 for i in q): continue
        if any(g[i] < 0 for i in q):
            r = []
            for i in range(len(q)):
                a, b = q[i], q[(i + 1) % len(q)]
                if g[a] >= 0: r.append(a)
                if g[a] * g[b] < 0: r.append(mil(a, b))
        if len(r) > 2: F.append(r)
    A = [np.concatenate([a, np.array(q)]) if q else a for a, q in zip(A, plus)]; u = np.unique(np.concatenate([np.array(q) for q in F])); m = -np.ones(len(A[0]), int); m[u] = np.arange(len(u))
    return [a[u] for a in A], [[int(m[i]) for i in q] for q in F]

def garder_de(p, g):
    """Dans la pièce `p`, sur place, ne garde que les faces dont tous les sommets passent `g`."""
    u, f = ct.sous_maillage(p.v, [np.array(q) for q in p.f], g); p.f = f
    for k in ('v', 'W', 'c', 'm', 's', 'uv', 'k', 'n'):
        if getattr(p, k) is not None: setattr(p, k, getattr(p, k)[u])

def gants(c, couleur='#15161a', genre=CUIR, ep=.0020, accent=None, peau=()):
    """Des mitaines tranchées net sur les premières phalanges : un ourlet à chaque doigt, un renfort sur chaque jointure, une patte au poignet. `peau` : les pièces où trouver la main ; ce que le gant couvre en est retiré."""
    from mains import Main, choisir
    out = []; e = c.e; nu = Piece('x', c.v, c.faces, c.W, 1, 0)
    for s, k in (('G', 'L'), ('D', 'R')):
        M = Main(c, s); u, f = choisir(c, s); v = c.v[u]; p = M.plat(u); a, m = c.p('avantbras' + s), c.p('main' + s); L = np.linalg.norm(m - a); d = (m - a) / L; place = -np.ones(len(c.v), int); place[u] = np.arange(len(u)); P = np.zeros((len(u), 6))
        for n in range(1, 6):
            for b in (1, 2, 3): i, w = c.b.poids[f'finger{n}-{b}.{k}']; j = place[i]; P[j[j >= 0], n] += w[j >= 0]
        g = np.full(len(u), .030 * e); jo = np.zeros(len(u)); dos = lisse(.15, -.35, ct.normales(p, f)[:, 2] * M.droit)
        for n, D in M.doigts.items():
            t = M.droite(p, n)[0]; l = D['L']; mien = (P.argmax(1) == n) & (P[:, n] > .15); g[mien] = np.minimum(g[mien], ((.62 * l[0] if n > 1 else l[0] + .46 * l[1]) - t)[mien])
            if n > 1: jo = np.maximum(jo, np.exp(-(((p[:, 0] - D['p'][0]) / (.0095 * e)) ** 2 + ((p[:, 1] - D['p'][1] + .001 * e) / (.0125 * e)) ** 2) ** 2) * dos)
        g = np.minimum(g, (v - a) @ d - (L - .040 * e)); w, f, W, x = ct.subdiviser(v, f, c.W[u], {'g': np.clip(.5 + g / (.06 * e), 0, 1), 'jo': jo}, 1); g = (x['g'] - .5) * .06 * e; ici = cKDTree(w)
        for q in peau:
            if q is not None and q.nom == 'main' and np.sign(q.v[:, 0].mean()) == np.sign(m[0]): garder_de(q, g[ici.query(q.v)[1]] < .016 * e)
        w = w + ct.normales(w, f) * (ep * e * (1 + .9 * x['jo']))[:, None]; (w, W, jo), f = couper(w, f, W, g, x['jo']); w = ct.lisser_bords(w, f, 2); q = Piece('gant', w, f, W, hx(couleur) * (.85 + .3 * bruit(w, 40)[:, None]) * (1 - .22 * jo), genre); r = ourlets(q, .0048, .0017); out += [q] + ([r] if r else [])
        r, f = anneau(arbre(q, nu), m - d * .030 * e, d, np.array([0, 0, 1.]), .026 * e, .0022 * e, n=26, ecart=.0008 * e, rang=4, portee=.075 * e); out.append(Piece('poignet', r, f, poids_proches(r, nu), hx(accent or couleur) * (1 if accent else 1.35 if hx(couleur).mean() < .5 else .90), SANGLE))
    return out

def capuche(c, sur, couleur, genre, doublure=None, e_=None, taille_=1., ouvre=2.45):
    """Un capuchon rabattu dans le dos : un bourrelet autour du cou, une poche qui pend."""
    e = c.e if e_ is None else e_; k0 = c.p('cou'); arb = arbre(sur); A, B = 41, 13; V, S = [], []; h = np.random.RandomState(2)
    dos = np.array([[.052, .052], [.060, .074], [.078, .088], [.104, .086], [.128, .064], [.142, .028], [.146, -.018], [.140, -.062], [.120, -.098], [.090, -.112], [.066, -.092], [.056, -.050], [.050, .0]]); dev = np.array([[.056, .018], [.060, .030], [.066, .037], [.076, .036], [.084, .028], [.088, .018], [.088, .006], [.085, -.004], [.080, -.012], [.074, -.016], [.068, -.014], [.062, -.008], [.058, .0]])
    for a in range(A):
        th = (a / (A - 1) * 2 - 1) * ouvre; k = lisse(ouvre, .35, abs(th)); d = np.array([np.sin(th), 0, -np.cos(th)])
        for b in range(B): r, y = dev[b] * (1 - k) + dos[b] * k; r *= 1 + .05 * np.sin(th * 5 + b * .9) * k; V.append(k0 + d * [1.06, 0, 1.] * r * taille_ * e + [0, (y * taille_ + .004 + .010 * k * np.sin(th * 7 + b)) * e, -.004 * e * k + .030 * e * (1 - k)])
    F = [[a * B + b, a * B + b + 1, (a + 1) * B + b + 1, (a + 1) * B + b] for a in range(A - 1) for b in range(B - 1)]; V = np.array(V)
    for i in range(len(V)):
        p, n, _, d = arb.find_nearest(V3(V[i])); p, n = np.array(p), np.array(n)
        if (V[i] - p) @ n < .006 and d < .12: V[i] = p + n * .008
    V = V.reshape(A, B, 3)
    for _ in range(2): V[1:-1, 1:-1] = V[1:-1, 1:-1] * .5 + .125 * (V[:-2, 1:-1] + V[2:, 1:-1] + V[1:-1, :-2] + V[1:-1, 2:])
    V = V.reshape(-1, 3); g = ct.normales(V, F); ctr = np.repeat(V.reshape(A, B, 3).mean(1), B, 0)
    if (g * (V - ctr)).sum() < 0: F = [q[::-1] for q in F]
    b = np.tile(np.arange(B), A); col = np.where((b < 2)[:, None], hx(doublure or couleur), hx(couleur)); p = Piece('capuche', V, F, poids_proches(V, sur), col, genre); return p

def etoile_croissant(arb, sur, C, N, U, r, couleur, genre=BRODERIE):
    """Le croissant et l'étoile, brodés sur l'étoffe."""
    C, N = np.asarray(C, float), u_(N); U = u_(U - N * (U @ N)); R_ = np.cross(U, N); out = []; K = 22; a0 = np.radians(42)
    pt = lambda x, y, h: (lambda p, n: p + u_(n + N) * h)(*poser_sur(arb, C + R_ * x * r + U * y * r, N)); d = np.array([np.cos(np.radians(40)), np.sin(np.radians(40))]); V, F = [], []
    for i in range(K + 1):
        t = i / K; w = np.radians(40) + a0 + t * (2 * np.pi - 2 * a0); ex = np.array([np.cos(w), np.sin(w)]); c2 = d * .24; ri = .80; b = -(ex @ -c2); q = ex - c2; inn = c2 + q / np.linalg.norm(q) * ri; mi = (ex + inn) / 2; V += [pt(*ex, .0004), pt(*(ex * .93 + inn * .07), .0022), pt(*mi, .0028), pt(*(ex * .07 + inn * .93), .0022), pt(*inn, .0004)]
    F += [[i * 5 + k, i * 5 + k + 1, (i + 1) * 5 + k + 1, (i + 1) * 5 + k] for i in range(K) for k in range(4)]; n = len(V); ce = d * .50; V.append(pt(*ce, .0032)); et = [ce + (.30 if i % 2 == 0 else .125) * np.array([np.cos(np.radians(40) + i * np.pi / 5), np.sin(np.radians(40) + i * np.pi / 5)]) for i in range(10)]; V += [pt(*x, .0012) for x in et]; F += [[n, n + 1 + i, n + 1 + (i + 1) % 10] for i in range(10)]; V = np.array(V); g = ct.normales(V, F)
    F = [q if np.cross(V[q[1]] - V[q[0]], V[q[2]] - V[q[0]]) @ N > 0 else q[::-1] for q in F]; return Piece('brode', V, F, poids_proches(V, sur), hx(couleur), genre)
