"""Assis : une tunique ne suit plus les cuisses comme une planche, elle se pose dessus.
   La jupe du vêtement devient une étoffe à mailles régulières. Les jambes se plient, le sol (ou le siège) monte, l'étoffe tombe, glisse, s'appuie ;
   tout le reste du vêtement (ourlets, broderies, boutons) suit la maille où il est cousu. Le fichier du personnage garde le résultat, pose par pose."""
import numpy as np
from scipy.spatial import cKDTree
from scipy.spatial.transform import Rotation as Ro, Slerp
from persos import *

# les mêmes réglages que Film.asseoir (cine/mise.js) ; « allonge » et « monture » : deux réglages propres à un film
POSES = dict(
    tailleur=dict(h=.13, cuisse=-1.40, ecart=.92, tourne=1.30, tibia=2.25, pied=.35, droit=.04),
    chaise=dict(h=.56, cuisse=-1.45, ecart=.13, tibia=1.42, pied=-.05, droit=.02),
    genoux=dict(h=.52, cuisse=-.10, ecart=.12, tibia=1.62, pied=.7, droit=.02),
    talons=dict(h=.30, cuisse=-1.18, ecart=.16, tibia=2.60, pied=.7, droit=.05),
    sol=dict(h=.15, cuisse=-1.62, ecart=.16, tibia=1.75, pied=.1, droit=-.10),
    unGenou=dict(h=.50, cuisse=-.12, ecart=.10, tibia=1.60, pied=.6, droit=.05, pas=dict(G=dict(cuisse=-1.36, tibia=-.05), D={})),
    allonge=dict(h=.125, cuisse=-1.63, ecart=.16, tibia=.40, pied=.35, droit=-.10),
    monture=dict(h=.05, cuisse=-1.05, ecart=.06, tibia=1.05, pied=.35, droit=.02))
SIEGE = {'chaise', 'monture'}
# qui s'assoit comment dans les films
QUI = {'yusuf': 'tailleur unGenou chaise', 'gamin': 'tailleur sol talons genoux chaise', 'paysanne': 'tailleur talons allonge', 'paysan': 'tailleur sol talons genoux unGenou chaise', 'montagnard': 'tailleur sol talons genoux unGenou chaise',
       'citadin': 'tailleur sol chaise', 'harnam-civil': 'tailleur chaise', 'doyenne': 'tailleur', 'zaynab': 'tailleur chaise monture'}
# les pièces qui suivent : 1, l'étoffe elle-même ; 2, ce qui se porte par-dessus et passe au ras de ses plis sans y entrer ; 3, ce qui est cousu dessus et va avec le point d'étoffe le plus proche
SUIT = {'haut': 1, **dict.fromkeys(('ourlet', 'bouton', 'col', 'patte', 'galon', 'brode', 'liseré', 'passepoil', 'cordon', 'ceinture', 'boucle'), 3), **dict.fromkeys(('gilet', 'poche', 'voile', 'chale', 'pan'), 2)}
TIRE, EVASE, FROTTE = 1.2, 1.6, .90                     # le pan arrière part en arrière, les bords s'ouvrent, l'étoffe accroche
JAMBE = [I[n + s] for n in ('cuisse', 'tibia', 'pied', 'orteils') for s in 'GD']
BRAS = [I[n + s] for n in ('bras', 'avantbras', 'torsion', 'main', 'doigts', 'bouts', 'pouce') for s in 'GD']


class Jambes:
    """Les jambes, de debout (t = 0) à assis (t = 1), en matrices d'os ; le bassin ne bouge pas, c'est le sol qui monte."""
    def __init__(s, P, poses, S):
        G = poses[True][0]; s.P = P; s.S = S; s.loc = {}
        for c, z in (('G', 1), ('D', -1)):
            pas = S.get('pas', {}).get(c, {}); q = Ro.from_rotvec([S['cuisse'] + pas.get('cuisse', 0), 0, 0]) * Ro.from_rotvec([0, 0, z * S['ecart']])
            if S.get('tourne'): q = q * Ro.from_rotvec([0, z * S['tourne'], 0])
            fin = dict(cuisse=q, tibia=Ro.from_rotvec([S['tibia'] + pas.get('tibia', 0), 0, 0]), pied=Ro.from_rotvec([S['pied'], 0, 0]), orteils=Ro.identity())
            pere = np.eye(3)
            for n in ('cuisse', 'tibia', 'pied', 'orteils'): g = G[I[n + c]]; s.loc[n + c] = Slerp([0, 1], Ro.concatenate([Ro.from_matrix(pere.T @ g), fin[n]])); pere = g
        s.haut = poses[True]                             # les os qui ne sont pas des jambes restent debout
    def os(s, t):
        A, B = s.haut[0].copy(), s.haut[1].copy(); T = {}
        for c in 'GD':
            g, p = np.eye(3), s.P[I['bassin']]; pere = I['bassin']
            for n in ('cuisse', 'tibia', 'pied', 'orteils'): k = I[n + c]; p = p + g @ (s.P[k] - s.P[pere]); g = g @ s.loc[n + c](t).as_matrix(); A[k] = g; B[k] = p - g @ s.P[k]; pere = k
        return A, B
    def poser(s, v, W, t): A, B = s.os(t); return np.einsum('ikl,il->ik', np.einsum('ij,jkl->ikl', W, A), v) + W @ B


class Jupe:
    """La maille régulière : `X` (rangs, colonnes, 3), debout. Les colonnes font le tour, pan par pan ; `coupes` : [(angle, hauteur du départ de la fente ou None)]."""
    def __init__(s, c, haut, coupes, pas=.021, monte=.15):
        e = c.e; s.c = c; s.e = e; s.coupes = coupes; s.o = o = c.p('bassin'); s.yh = c.p('cuisseG')[1] + monte * e; V = c.pose(haut.v, haut.W, 1, True); br = haut.W[:, BRAS].sum(1); F = [q for q in haut.f if all(br[i] < .3 for i in q)]
        a = arbre(Piece('x', V, F, haut.W, 1, 0)); bas = bas_de(V, F, o)[1]; L = float(np.median(s.yh - bas(np.linspace(0, 6.28, 48)))); s.J = J = int(round(L / pas)) + 1; angles = sorted(q[0] for q in coupes); s.pans = []; pans = []
        def rayon(f, y, R0=None):
            d = np.array([np.sin(f), 0, np.cos(f)]); h = a.ray_cast(Vector(o * [1, 0, 1] + d * .95 + [0, y, 0]), Vector(-d), .93)[0]
            return np.nan if h is None else .95 - np.linalg.norm(np.array(h) - (o * [1, 0, 1] + d * .95 + [0, y, 0]))
        tour = lambda f: np.array([rayon(x, s.yh - .5 * L) for x in f]); per = np.nansum(tour(np.linspace(0, 2 * np.pi, 72))) * 2 * np.pi / 72
        for k, f0 in enumerate(angles):
            f1 = angles[(k + 1) % len(angles)] + (2 * np.pi if k == len(angles) - 1 else 0); n = max(8, int(round((f1 - f0) / (2 * np.pi) * per / pas))) + 1; X = np.zeros((J, n, 3)); g0, g1 = f0, f1; bord = np.zeros((J, 2)); R_ = None
            for j in range(J):
                t = j / (J - 1); y_ = lambda f: s.yh + (bas(f) + .003 - s.yh) * t; mi = .5 * (f0 + f1)
                def cote(f, z):                          # le bord du pan : on entre depuis la fente jusqu'à toucher l'étoffe
                    for i in range(40):
                        x = f + z * .012 * i; r = rayon(x, y_(x)); r2 = rayon(x + z * .10, y_(x + z * .10))
                        if np.isfinite(r) and (not np.isfinite(r2) or abs(r - r2) < .22 * r2): return x
                    return f
                g0, g1 = cote(f0, 1), cote(f1, -1); bord[j] = g0, g1; fi = np.linspace(g0, g1, n); r = np.array([rayon(x, y_(x)) for x in fi]); ok = np.isfinite(r); r = np.interp(fi, fi[ok], r[ok]) if ok.sum() > 2 else R_; med = np.array([np.median(r[max(0, i - 3):i + 4]) for i in range(n)]); r = np.where(np.abs(r - med) > .045 * e, med, r); R_ = r
                X[j] = np.stack([o[0] + np.sin(fi) * r, y_(fi), o[2] + np.cos(fi) * r], 1)
            pans.append(dict(X=X, bord=bord, f0=f0, f1=f1, n=n))
        s.pans = pans; d = 0
        for q in pans: q['G'] = d + np.arange(J * q['n']).reshape(J, q['n']); d += J * q['n']
        s.n = d; s.X0 = np.concatenate([q['X'].reshape(-1, 3) for q in pans]); s.bas = bas
        # coutures : au-dessus du départ de la fente, deux bords voisins ne font qu'un
        s.couds = []
        for k, q in enumerate(pans):
            z = pans[(k + 1) % len(pans)]; y0 = dict((round(a_, 3), y) for a_, y in coupes)[round(angles[(k + 1) % len(angles)], 3)]
            for j in range(J):
                a_, b_ = q['G'][j, -1], z['G'][j, 0]
                if y0 is None or (s.X0[a_, 1] > y0 and np.linalg.norm(s.X0[a_] - s.X0[b_]) < .05 * e): s.couds.append((a_, b_))
        s.couds = np.array(s.couds, int).reshape(-1, 2)
        if len(s.couds): m = (s.X0[s.couds[:, 0]] + s.X0[s.couds[:, 1]]) / 2; s.X0[s.couds[:, 0]] = m; s.X0[s.couds[:, 1]] = m
        s.liens()
    def liens(s):
        """Les fils de l'étoffe, par couleurs : dans une couleur, personne n'est tiré deux fois."""
        L = []
        def ajoute(f, tire, pousse):
            P = [f(q['G']) for q in s.pans]; a = np.concatenate([p[0].ravel() for p in P]); b = np.concatenate([p[1].ravel() for p in P])
            if len(a): L.append((a, b, np.linalg.norm(s.X0[a] - s.X0[b], axis=1), tire, pousse))
        for k in (0, 1):
            ajoute(lambda G: (G[:, k:-1:2], G[:, k + 1::2]), 1., .30); ajoute(lambda G: (G[k:-1:2], G[k + 1::2]), 1., .30)
            ajoute(lambda G: (G[k:-1:2, :-1], G[k + 1::2, 1:]), .55, .12); ajoute(lambda G: (G[k:-1:2, 1:], G[k + 1::2, :-1]), .55, .12)
        def pli(G, k, ax):
            n = G.shape[ax]; i = np.array([x for x in range(n - 2) if x % 4 in (k, k + 1)], int); return (np.take(G, i, ax), np.take(G, i + 2, ax))
        for k in (0, 2): ajoute(lambda G: pli(G, k, 1), 0., .075); ajoute(lambda G: pli(G, k, 0), 0., .075)
        s.L = L
        C = np.concatenate([np.cumsum(np.r_[np.zeros((1, q['n'])), np.linalg.norm(np.diff(s.X0[q['G']], axis=0), axis=2)], 0).ravel() for q in s.pans]); s.long = C; s.attache = np.concatenate([np.tile(q['G'][0], (s.J, 1)).ravel() for q in s.pans]); s.rang = np.concatenate([np.repeat(np.arange(s.J), q['n']) for q in s.pans])
    def faces(s): return [[int(G[j, i]), int(G[j + 1, i]), int(G[j + 1, i + 1]), int(G[j, i + 1])] for G in (q['G'] for q in s.pans) for j in range(s.J - 1) for i in range(G.shape[1] - 1)]
    def cotes(s, P, E):
        """De quel pan est chaque point : loin d'une fente, son angle le dit ; tout près, on suit les fils `E` de la pièce depuis l'endroit où c'est clair. Un ourlet ne saute pas d'un bord de la fente à l'autre."""
        from scipy.sparse import coo_matrix
        f = np.arctan2(P[:, 0] - s.o[0], P[:, 2] - s.o[2]); tour = lambda x: (x + np.pi) % (2 * np.pi) - np.pi; lab = np.full(len(P), -1); flou = np.zeros(len(P), bool)
        for k, q in enumerate(s.pans): lab[((f - q['f0']) % (2 * np.pi)) <= q['f1'] - q['f0'] + 1e-9] = k
        for a_, y0 in s.coupes:
            if y0 is not None: r = np.hypot(P[:, 0] - s.o[0], P[:, 2] - s.o[2]); flou |= (np.abs(tour(f - a_)) * r < .030 * s.e) & (P[:, 1] < y0 + .03 * s.e)
        brut = lab.copy(); lab[flou] = -1; A = coo_matrix((np.ones(2 * len(E)), (np.r_[E[:, 0], E[:, 1]], np.r_[E[:, 1], E[:, 0]])), (len(P), len(P))).tocsr()
        for _ in range(200):
            c = np.stack([A @ (lab == k).astype(float) for k in range(len(s.pans))], 1); z = (lab < 0) & (c.sum(1) > 0)
            if not z.any(): break
            lab[z] = c[z].argmax(1)
        vide = lab < 0; vu = flou & ~vide                # un passepoil qui ne quitte pas la fente : il est du côté de l'étoffe qu'il borde, d'un seul tenant
        if vide.any():
            from scipy.sparse.csgraph import connected_components
            pres = lab[vu][cKDTree(P[vu]).query(P[vide])[1]] if vu.any() else brut[vide]; lab[vide] = pres; z = np.nonzero(vide)[0]; B = A[z][:, z]; _, co = connected_components(B, False); cime = np.full(co.max() + 1, -9.); np.maximum.at(cime, co, P[z, 1]); bas_ = np.nonzero(P[z, 1] < cime[co] - .016 * s.e)[0]      # le tour du haut de la fente coupé, il reste un brin de chaque côté
            _, br = connected_components(B[bas_][:, bas_], False); vote = np.zeros((br.max() + 1 if len(br) else 1, len(s.pans))); np.add.at(vote, (br, pres[bas_]), 1); lab[z[bas_]] = vote.argmax(1)[br]
        return lab
    def ou(s, P, lab=None):
        """Où tombe chaque point debout `P` sur la maille : pan, rang, colonne (à virgule)."""
        f = np.arctan2(P[:, 0] - s.o[0], P[:, 2] - s.o[2]); pan = np.zeros(len(P), int); u = np.zeros(len(P)); w = np.zeros(len(P)); mieux = np.full(len(P), 9.)
        v = np.clip((s.yh - P[:, 1]) / np.maximum(s.yh - s.bas(f), .02), -.2, 1.06) * (s.J - 1)
        for k, q in enumerate(s.pans):
            mi = .5 * (q['f0'] + q['f1']); g = mi + (f - mi + np.pi) % (2 * np.pi) - np.pi; j = np.clip(v, 0, s.J - 1); b0 = np.interp(j, np.arange(s.J), q['bord'][:, 0]); b1 = np.interp(j, np.arange(s.J), q['bord'][:, 1]); t = (g - b0) / (b1 - b0) * (q['n'] - 1); loin = np.maximum(np.maximum(-t, t - (q['n'] - 1)), 0) / (q['n'] - 1); m = loin < mieux if lab is None else lab == k; pan[m] = k; u[m] = t[m]; w[m] = v[m]; mieux[m] = loin[m]
        return pan, w, u


def boules(pieces, r, maille):
    """Le corps en boules égales, juste sous la peau : la distance à la plus proche dit si l'étoffe le touche."""
    C, W = [], []
    for p in pieces:
        n = ct.normales(p.v, p.f); f = [q for q in p.f if len(q) > 2]; T = np.array([[q[0], q[i], q[i + 1]] for q in f for i in range(1, len(q) - 1)]); B = np.array([[1, 0, 0], [0, 1, 0], [0, 0, 1], [.5, .5, 0], [0, .5, .5], [.5, 0, .5], [1 / 3] * 3])
        x = np.einsum('kb,tbi->tki', B, p.v[T]).reshape(-1, 3); m = np.einsum('kb,tbi->tki', B, n[T]).reshape(-1, 3); w = np.einsum('kb,tbi->tki', B, p.W[T]).reshape(-1, p.W.shape[1]); m /= np.maximum(np.linalg.norm(m, axis=1, keepdims=True), 1e-9); C.append(x - m * r); W.append(w)
    C, W = np.concatenate(C), np.concatenate(W); _, i = np.unique(np.floor(C / maille).astype(int), axis=0, return_index=True); return C[i], W[i]


def tomber(j, jambes, corps, nom, S, marge=.0100, pas=1 / 60, tours=9, plie=150, monte=110, repos=130, dire=True):
    """L'étoffe `j` pendant que l'on s'assoit. corps : [(centres, poids, rayon)] au patron. Rend la maille assise, dans le repère du bassin."""
    c, e = j.c, j.e; X0 = j.X0; n = len(X0); libre = (j.rang > 0).astype(float); H = c.P[I['bassin']][1]; o = c.P[I['bassin']]; Rx = Ro.from_rotvec([S['droit'], 0, 0]).as_matrix(); Y = Rx.T @ np.array([0, 1., 0]); Z = Rx.T @ np.array([0, 0, 1.]); fin = S['h'] * H / .98 if nom not in SIEGE else 9.; an = np.arctan2(X0[:, 0] - o[0], X0[:, 2] - o[2]); arriere = lisse(-.05, -.6, np.cos(an)); r_ = np.clip(j.rang / (j.J - 1), 0, 1)
    x = X0.copy(); v = np.zeros_like(x); d_ = np.stack([np.sin(an), 0 * an, np.cos(an)], 1); vieux = None; N = plie + monte + repos; bas_ = None; long = j.long * 1.012; T_ = X0[j.attache]
    A, B = jambes.os(1.); assise = min(((np.einsum('ikl,il->ik', np.einsum('ij,jkl->ikl', W, A), C) + W @ B - o) @ Y).min() for C, W, r in corps); siege = None
    if nom in SIEGE:                                      # le dessous des cuisses et des fesses : le dessus du siège
        L = np.concatenate([np.einsum('ikl,il->ik', np.einsum('ij,jkl->ikl', W, A), C) + W @ B - o for C, W, r in corps[:1]]); m = (np.abs(L[:, 0]) < .2 * e) & (L @ Z > -.12 * e) & (L @ Z < .16 * e); siege = float(np.percentile((L[m] @ Y), 1.)) - corps[0][2] - .004
    for k in range(N):
        t = min(1., k / plie); t = t * t * (3 - 2 * t); m_ = np.clip((k - .55 * plie) / (monte + .45 * plie), 0, 1); m_ = m_ * m_ * (3 - 2 * m_); A, B = jambes.os(t); CC = []; W0 = []
        for C, W, r in corps: CC.append(np.einsum('ikl,il->ik', np.einsum('ij,jkl->ikl', W, A), C) + W @ B)
        ecarte = (1 - np.clip((k - plie - monte) / (.45 * repos), 0, 1)) * min(1., k / 30); g = -9.8 * Y + (Z * (-TIRE * arriere * ecarte)[:, None] + d_ * (EVASE * ecarte)) ; v = v * (.965 if k < plie + monte + .5 * repos else .88) + g * pas; q = x + v * pas; q[libre == 0] = X0[libre == 0]
        prox = [cKDTree(C).query(q, k=3, distance_upper_bound=r + .05) for C, (_, _, r) in zip(CC, corps)]; touche = np.zeros(n, bool); entraine = np.zeros_like(q)
        haut_sol = -H + (H - fin) * m_ if nom not in SIEGE else -9.
        for z in range(tours + (6 if k > N - 30 else 0)):
            for a, b, l, tire, pousse in j.L:
                d = q[b] - q[a]; L = np.sqrt((d * d).sum(1)) + 1e-9; w = libre[a] + libre[b]; f = (L - l) / L / np.maximum(w, 1) * np.where(L > l, tire, pousse); d *= f[:, None]; q[a] += d * libre[a][:, None]; q[b] -= d * libre[b][:, None]
            d = q - T_; L = np.sqrt((d * d).sum(1)) + 1e-9; q -= d * (np.maximum(L - long, 0) / L * libre)[:, None]
            if len(j.couds): m = (q[j.couds[:, 0]] + q[j.couds[:, 1]]) * .5; q[j.couds[:, 0]] = m; q[j.couds[:, 1]] = m
            for (dist, ix), C, (_, _, r) in zip(prox, CC, corps):
                for w in range(3):
                    i = np.nonzero(np.isfinite(dist[:, w]) & (libre > 0))[0]
                    if not len(i): continue
                    d = q[i] - C[ix[i, w]]; L = np.sqrt((d * d).sum(1)) + 1e-9; p = r + marge - L; m = p > 0; i = i[m]; q[i] += d[m] * (p[m] / L[m])[:, None]; touche[i] = True
            if nom in SIEGE:                              # une boîte : dessus, dos, côtés
                p = q - o; px, py, pz = p[:, 0], p @ Y, p @ Z; mt = siege - (1 - m_) * .5 * e; dy = mt + .004 - py; dz = pz + .235 * e; dx = .27 * e - np.abs(px); dv = .30 * e - pz; m = (dy > 0) & (dz > 0) & (dx > 0) & (dv > 0) & (libre > 0); mi = np.minimum(np.minimum(dy, dz), np.minimum(dx, dv)); h = m & (mi == dy); q[h] += Y * dy[h][:, None]; h2 = m & (mi == dz) & ~h; q[h2] -= Z * dz[h2][:, None]; h3 = m & (mi == dx) & ~h & ~h2; q[h3, 0] += np.sign(px[h3]) * dx[h3]; h4 = m & (mi == dv) & ~h & ~h2 & ~h3; q[h4] += Z * dv[h4][:, None]; touche |= h
            p = (q - o) @ Y; m = (p < haut_sol + .004) & (libre > 0); q[m] += Y * (haut_sol + .004 - p[m])[:, None]; touche |= m
        nv = (q - x) / pas
        for (dist, ix), C, (_, _, r) in zip(prox, CC, corps):
            if vieux is not None: m = np.isfinite(dist[:, 0]) & (dist[:, 0] < r + marge + .012); entraine[m] = ((C - vieux[len(W0)])[ix[m, 0]]) / pas
            W0.append(C)
        vieux = W0; fr = np.where(touche, FROTTE, 0)[:, None]; nv = nv * (1 - fr) + entraine * fr; L = np.sqrt((nv * nv).sum(1)) + 1e-9; nv *= np.minimum(1, 3.2 / L)[:, None]; v = nv; x = q
    x = lisser_maille(j, x, 3); et = max(float(np.percentile(np.sqrt(((x[b] - x[a]) ** 2).sum(1)) / l, 99)) for a, b, l, t_, p_ in j.L[:4]); vit = float(np.percentile(np.linalg.norm(v[libre > 0], axis=1), 95))
    if dire: print(f'assis {nom} : {n} points, étirement {et:.2f}, reste {vit * 100:.0f} cm/s')
    return x


def lisser_maille(j, x, fois):
    """Un dernier coup de main sur l'étoffe : les pointes de la maille disparaissent, le bord garde sa place."""
    for _ in range(fois):
        y = x.copy()
        for q in j.pans:
            G = q['G']; Z = x[G]; m = Z.copy(); m[1:-1, 1:-1] = (Z[:-2, 1:-1] + Z[2:, 1:-1] + Z[1:-1, :-2] + Z[1:-1, 2:]) / 4; m[1:-1, 0] = (Z[:-2, 0] + Z[2:, 0]) / 2; m[1:-1, -1] = (Z[:-2, -1] + Z[2:, -1]) / 2; m[-1, 1:-1] = (Z[-1, :-2] + Z[-1, 2:]) / 2; y[G[1:]] = (Z + (m - Z) * .45)[1:]
        x = y
        if len(j.couds): m = (x[j.couds[:, 0]] + x[j.couds[:, 1]]) / 2; x[j.couds[:, 0]] = m; x[j.couds[:, 1]] = m
    return x


def enveloppe(j, x, fois=26):
    """La même maille, sans ses plis : la surface tendue juste au-dessus d'eux."""
    y = lisser_maille(j, x, fois)
    for q in j.pans:
        G = q['G']; Z = y[G]; n = np.cross(np.gradient(Z, axis=0), np.gradient(Z, axis=1)); n /= np.maximum(np.linalg.norm(n, axis=2, keepdims=True), 1e-9); s = np.maximum(((x[G] - Z) * n).sum(2), 0)
        for _ in range(3): p = np.pad(s, 1, mode='edge'); s = np.maximum(s, (p[:-2, 1:-1] + p[2:, 1:-1] + p[1:-1, :-2] + p[1:-1, 2:]) / 4)
        y[G] = Z + n * s[..., None]
    return y


def reperes(j, x, pan, w, u):
    """Le point de la maille `x` en (rang, colonne) et son repère : le long des rangs, le long des colonnes, dehors."""
    O, F = np.zeros((len(pan), 3)), np.zeros((len(pan), 3, 3))
    for k, q in enumerate(j.pans):
        m = np.nonzero(pan == k)[0]
        if not len(m): continue
        Z = x[q['G']]; Ti = np.gradient(Z, axis=1); Tj = np.gradient(Z, axis=0); a, b = np.clip(w[m], 0, j.J - 1.0001), np.clip(u[m], 0, q['n'] - 1.0001); a0, b0 = a.astype(int), b.astype(int); fa, fb = (a - a0)[:, None], (b - b0)[:, None]
        bi = lambda M: (M[a0, b0] * (1 - fb) + M[a0, b0 + 1] * fb) * (1 - fa) + (M[a0 + 1, b0] * (1 - fb) + M[a0 + 1, b0 + 1] * fb) * fa
        ti, tj = bi(Ti), bi(Tj); O[m] = bi(Z); nn = np.cross(tj, ti); nn /= np.maximum(np.linalg.norm(nn, axis=1, keepdims=True), 1e-9); tj = tj / np.maximum(np.linalg.norm(tj, axis=1, keepdims=True), 1e-9); F[m] = np.stack([np.cross(tj, nn), tj, nn], 1)
    return O, F


def du_manteau(c, taille):
    """Le manteau d'Arham : ouvert devant, fendu dans le dos, serré au ceinturon."""
    e = c.e; hd = c.p('cuisseG')[1]; return dict(coupes=[(0., taille - .015 * e), (np.pi, hd - .02 * e)], monte=(taille - .022 * e - hd) / e)


class Assises:
    """Toutes les poses assises d'un personnage. `sur(v, W, garde)` : les sommets concernés, leur part de tissu posé, et leur place dans chaque pose."""
    def __init__(s, c, haut, jambe, pied, noms, coupes=None, monte=.15):
        s.c = c; e = c.e; hd = c.p('cuisseG')[1]; s.j = Jupe(c, haut, coupes or [(-np.pi / 2, hd - .065 * e), (np.pi / 2, hd - .065 * e)], pas=.021 if e > .85 else .017, monte=monte); s.noms = noms; s.x = {}
        tronc = np.nonzero((c.v[:, 1] > hd - .06 * e) & (c.v[:, 1] < hd + .34 * e) & (c.W[:, BRAS].sum(1) < .1))[0]; ok = np.zeros(len(c.v), bool); ok[tronc] = True; u, f = ct.sous_maillage(c.v, np.array([q + [q[-1]] * (4 - len(q)) for q in c.faces]), ok); T = Piece('tronc', c.v[u], f, c.W[u], 1, 0)
        corps = [(*boules([jambe, T], .034 * e, .012 * e), .034 * e)] + ([(*boules(pied, .011 * e, .010 * e), .011 * e)] if pied else [])
        for n in noms: s.x[n] = tomber(s.j, Jambes(c.P, c.poses_, POSES[n]), corps, n, POSES[n])
        s.env = {n: enveloppe(s.j, x) for n, x in s.x.items()}; s.env0 = enveloppe(s.j, s.j.X0)
    def sur(s, v, W, genre, T):
        """genre : voir SUIT (0 : la pièce ne suit pas) ; T : les triangles. Rend les sommets, leur part de tissu posé (0 à 1), et {pose: leur place, dans le repère du bassin}."""
        c, j = s.c, s.j; e = c.e; P = c.pose(v, W, 1, True); genre = np.where(P[:, 1] < j.bas(np.linspace(0, 6.28, 144)).min() - .030 * e, 0, np.asarray(genre)); br = W[:, BRAS].sum(1)      # sous l'ourlet, ce sont des lacets, un bas de pantalon
        a = lisse(j.yh, j.yh - .07 * e, P[:, 1]) * lisse(.30, .08, br) * (genre > 0); i = np.nonzero((a > 1e-3) | ((genre > 0) & (W[:, JAMBE].sum(1) > .004) & (br < .3)))[0]; a = a[i]; out = {n: P[i].copy() for n in s.x}; r = np.full(len(v), -1); r[i] = np.arange(len(i)); E = r[np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]])]; lab = j.cotes(P[i], E[(E >= 0).all(1)]); pan, w, u = j.ou(P[i], lab); ge = genre[i]
        for k in range(len(j.pans)):
            m, z = np.nonzero((ge == 1) & (lab == k))[0], np.nonzero((ge == 3) & (lab == k))[0]
            if len(m) and len(z): q = m[cKDTree(P[i][m]).query(P[i][z])[1]]; w[z], u[z] = w[q], u[q]
        ge = np.where(ge == 3, 1, ge)
        for g, X0, X in ((1, j.X0, s.x), (2, s.env0, s.env)):
            m = ge == g
            if not m.any(): continue
            O, F = reperes(j, X0, pan[m], w[m], u[m]); d = np.einsum('ikl,il->ik', F, P[i][m] - O)
            for n in s.x: O1, F1 = reperes(j, X[n], pan[m], w[m], u[m]); y = O1 + np.einsum('ilk,il->ik', F1, d); out[n][m] += (y - out[n][m]) * a[m][:, None]
        return i, a, out


def ombrer(v, T, n, ou, Y, haut_sol, loin=.22, R=26):
    """La part de ciel que voit chaque point `ou` de la soupe (v, T), comme Cycles la cuit debout. Le point couvert par une étoffe posée sur lui prend la lumière de ses voisins découverts : son noir ne déborde pas."""
    from scipy.sparse import coo_matrix
    a = BVHTree.FromPolygons([Vector(x) for x in v], T.tolist()); k = np.arange(R) + .5; f = k * 2.399963; D = np.stack([np.sqrt(k / R) * np.cos(f), np.sqrt(k / R) * np.sin(f), np.sqrt(1 - k / R)], 1); m = n[ou]; t = np.cross(m, np.where(np.abs(m[:, 1:2]) < .8, [[0, 1., 0]], [[1., 0, 0]])); t /= np.linalg.norm(t, axis=1, keepdims=True) + 1e-9; b = np.cross(m, t); al = (np.arange(len(ou)) * 1.7548777) % 6.2832; t, b = t * np.cos(al)[:, None] + b * np.sin(al)[:, None], b * np.cos(al)[:, None] - t * np.sin(al)[:, None]
    d = D[:, 0][None, :, None] * t[:, None] + D[:, 1][None, :, None] * b[:, None] + D[:, 2][None, :, None] * m[:, None]; O = v[ou] + m * 8e-4; bas = d @ Y; h = np.maximum(O @ Y - haut_sol, 1e-4); sol = np.where(bas < -1e-3, h[:, None] / np.maximum(-bas, 1e-3), 9.); noir = np.zeros(len(ou)); sous = np.zeros(len(ou))
    for i in range(len(ou)):
        o = Vector(O[i])
        for j in range(R):
            q = Vector(d[i, j]); _, g, _, l = a.ray_cast(o, q, loin)
            if l is None: noir[i] += .5 * (sol[i, j] < loin)
            else: noir[i] += 1 if l < sol[i, j] else .5; sous[i] += l < .035 and g.dot(q) > 0
    x = 1 - noir / R; cache = sous > .55 * R; r = np.full(len(v), -1); r[ou] = np.arange(len(ou)); E = r[np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]])]; E = E[(E >= 0).all(1)]; A = coo_matrix((np.ones(2 * len(E)), (np.r_[E[:, 0], E[:, 1]], np.r_[E[:, 1], E[:, 0]])), (len(ou), len(ou))).tocsr(); A.data[:] = 1; vu = ~cache
    for _ in range(60):
        w = A @ vu.astype(float); z = ~vu & (w > 0)
        if not z.any(): break
        x[z] = (A @ (x * vu))[z] / w[z] * .93; vu |= z
    g = np.maximum(A.sum(1).A1, 1)
    for _ in range(2): x = .5 * x + .5 * (A @ x) / g
    return .15 + .85 * (.30 + .70 * np.clip(x, 0, 1))    # un creux de drap laisse passer la lumière : jamais tout à fait noir


def reserve(plein, b):
    """Le haut du pantalon que la tunique cache debout : il ne sert qu'assis. `b.id` dit d'où vient chaque sommet de ce qui reste."""
    p = plein.copie(); d = np.zeros_like(p.v); d[b.id] = b.v - p.v[b.id]; su = np.zeros(len(p.v), bool); su[b.id] = True; E = np.array([(x, y) for q in p.f for x, y in zip(q, q[1:] + q[:1])]); n_ = np.maximum(np.bincount(E.ravel(), minlength=len(p.v)), 1)[:, None]
    for _ in range(14):                                  # ce que le reste a bougé en se rentrant, la réserve le suit en douceur
        m = np.zeros_like(d); np.add.at(m, E[:, 0], d[E[:, 1]]); np.add.at(m, E[:, 1], d[E[:, 0]]); d = np.where(su[:, None], d, m / n_)
    p.v = p.v + d; reste = {tuple(sorted(int(b.id[i]) for i in q)) for q in b.f}; F = [q for q in p.f if tuple(sorted(q)) not in reste]; u = np.unique(np.concatenate(F)); ou = np.zeros(len(p.v), int); ou[u] = np.arange(len(u)); n = ct.normales(p.v, p.f) if p.n is None else p.n; b.n = n[b.id] if b.n is None else b.n      # aucune arête entre ce qui reste et la réserve
    r = Piece('dessous', p.v[u], [[int(ou[i]) for i in q] for q in F], p.W[u], p.c[u], p.m[u], 0., p.uv[u], p.k[u]); r.n = n[u]; r.ao = np.full(len(u), .80); return r
