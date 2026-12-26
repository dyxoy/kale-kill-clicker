"""Le nouveau-né emmailloté : un vrai visage (la base libre à l'âge zéro, paupières closes), un capuchon, des langes croisés. python bebe.py <dossier>
   Tête vers +z, visage vers +y : c'est un objet, pas un acteur."""
import sys, time
from finir import *
t0 = time.time(); dossier = sys.argv[1]; base = mh.Base(); U = 'expression/units/caucasian/'; PEAU_B = '#9c6745'
D = {U + 'eye-left-closure': 1., U + 'eye-right-closure': 1., 'cheek/l-cheek-volume-incr': .55, 'cheek/r-cheek-volume-incr': .55, 'head/head-fat-incr': .35, 'head/head-round': .3, 'nose/nose-scale-vert-decr': .25, 'chin/chin-height-decr': .25, U + 'mouth-pursing': .30, U + 'mouth-compression': .0}
c = Corps(base, .535, D, genre=.5, age=0., muscle=.42, poids=.62, taille=.5, proportions=.5, race=(.12, .32, .56)); T0 = c.v[np.unique(base.faces['body'][:, :4])]; c.e = et = (T0[:, 1].max() - c.p('tete')[1]) / .1717
T, F = tete_fine(c, .012); S = dict(barbe=0, moustache=0, fronce=.0, sourcils=.36, khol=.10, levres='#8f4a3e', poil='#7d5a42', implant=0); p = [T]; ct_ = np.array([0, F['yeux'] + .012 * et, F['axe'][2]]); print('tête', round(et, 3), 'menton', round(F['menton'], 4), 'yeux', round(F['yeux'], 4), 'sommet', round(T0[:, 1].max(), 4))
img = peindre_visage(c, F, PEAU_B, S, cote=1024)
N = 1024; b_, a_ = np.mgrid[0:N, 0:N]; su = np.abs(a_ / N - .5); th = (F['menton'] - .12 * F['e'] + b_ / N * .40 * F['e'] - F['yeux']) / F['e']; den = lisse(.070, .125, th + .22 * np.clip(su - .10, 0, .2) + .012 * (bruit(np.stack([a_ / 40., b_ / 40., a_ * 0.], -1)) - .5)); d_ = ImageDraw.Draw(img, 'RGBA'); h_ = np.random.RandomState(8)      # le duvet d'un nouveau-né : fin, sombre, sans bord net
for i, j in h_.randint(0, N, (52000, 2)):
    if h_.rand() < den[j, i]: l = 6 + 9 * h_.rand(); g_ = (i / N - .5) * 5 + h_.randn() * .35; d_.line([(i, j), (i + l * np.sin(g_), j + l * np.cos(g_))], fill=(44, 28, 20, 105), width=1)
img = img.filter(ImageFilter.GaussianBlur(.7)).resize((512, 512), Image.LANCZOS)
# ── le capuchon : la tête, gonflée d'une étoffe, ouverte autour du visage ──
corps = arbre(Piece('x', c.v, c.faces, 0, 1, 0)); A, B = 84, 30; av = np.array([0, -.10, 1.]); av /= np.linalg.norm(av); ha = np.array([0, 1., .10]); ha -= av * (ha @ av); ha /= np.linalg.norm(ha); la = np.cross(ha, av); R = np.zeros((A, B)); d = np.zeros((A, B, 3)); al = np.arange(A) / A * 2 * np.pi
for i, a in enumerate(al):                               # a = 0 : le front ; pi : sous le menton
    ouvre = 1.02 - .10 * np.cos(a) + .05 * np.cos(2 * a) + .05 * lisse(2.2, 3.1, min(a, 2 * np.pi - a))
    for j, u in enumerate(np.linspace(0, 1, B)):
        t = ouvre + (np.pi - .02 - ouvre) * u ** 1.15; q = av * np.cos(t) + (ha * np.cos(a) + la * np.sin(a)) * np.sin(t); d[i, j] = q; h = corps.ray_cast(V3(ct_ + q * .4), V3(-q)); R[i, j] = .4 - h[3] if h[0] is not None and .4 - h[3] > .02 else .07 * et
R = np.minimum(R, .118 * et); G = R.copy()
for _ in range(10): G = np.maximum(R, .25 * (np.roll(G, 1, 0) + np.roll(G, -1, 0) + np.concatenate([G[:, :1], G[:, :-1]], 1) + np.concatenate([G[:, 1:], G[:, -1:]], 1)))
u = np.linspace(0, 1, B)[None]; plis = bruit(np.stack([np.repeat(np.sin(al)[:, None] * 3.4, B, 1), np.repeat(np.cos(al)[:, None] * 3.4, B, 1), np.repeat(u * 1.3, A, 0)], -1)) - .5; fin = bruit(np.stack([np.sin(al)[:, None] * 9 + u * 1.5, np.cos(al)[:, None] * 9 + u * 0, u * 2.6 + al[:, None] * 0], -1)) - .5
G = G + et * (.0105 + .0060 * np.exp(-u / .05) + .013 * plis * lisse(0, .25, u) + .008 * fin * lisse(0, .12, u) + .0030 * np.abs(np.sin(al * 9 + 2.4 * np.sin(al * 2 + 1)))[:, None] * lisse(.05, .35, u) * lisse(1., .6, u)); V = ct_ + d * G[..., None]; bord = V[:, 0] - d[:, 0] * et * .012 + (ct_ + d[:, 0] * (R[:, :1] + .002 * et) - V[:, 0]) * .75      # l'ourlet rentre contre la joue
V = np.concatenate([bord[:, None], (V[:, :1] * .55 + bord[:, None] * .45) + d[:, :1] * et * .0045, V], 1); B += 2; f = [[i * B + j, ((i + 1) % A) * B + j, ((i + 1) % A) * B + j + 1, i * B + j + 1] for i in range(A) for j in range(B - 1)]; V = V.reshape(-1, 3); f = f if (ct.normales(V, f) @ [0, 0, -1.])[B - 2::B].mean() > 0 else [q[::-1] for q in f]
co = np.tile(hx('#d6cab0'), (A * B, 1)).reshape(A, B, 3); co[:, 4] = hx('#a98548'); co = co.reshape(-1, 3) * (.90 + .16 * bruit(V, 260))[:, None]; p.append(Piece('capuche', V, f, 'tete', co, TISSU))
# on couche l'enfant : le haut de la tête vers +z, le visage vers +y
Z0 = .185 - F['menton']; tourne = lambda v: np.stack([-v[:, 0], v[:, 2] - F['axe'][2] + .022, v[:, 1] + Z0], 1)
for q in p: v = tourne(q.v); a = .42; q.v = np.stack([v[:, 0] * np.cos(a) - (v[:, 1] - .022) * np.sin(a), .022 + v[:, 0] * np.sin(a) + (v[:, 1] - .022) * np.cos(a), v[:, 2]], 1)      # la joue sur l'épaule, tourné vers nous
# ── les langes : un cocon qui respire entre trois rubans, un pan croisé sur la poitrine ──
prof = np.array([(-.262, .004), (-.258, .034), (-.243, .056), (-.215, .073), (-.16, .086), (-.08, .096), (0, .100), (.06, .097), (.10, .089), (.135, .076), (.160, .064), (.180, .052), (.192, .038), (.196, .018), (.197, .003)]); K, N = 112, 104; z = np.interp(np.linspace(0, 1, N) ** .97, np.linspace(0, 1, 60), np.interp(np.linspace(0, 1, 60), np.linspace(0, 1, len(prof)), prof[:, 0])); r = np.interp(z, prof[:, 0], prof[:, 1]); r = np.convolve(np.pad(r, 2, 'edge'), np.ones(5) / 5, 'valid'); r[0] = .004
rub = (-.168, -.062, .040); pin = sum(np.exp(-((z - k) / .013) ** 2) for k in rub); a = np.arange(K) / K * 2 * np.pi; AA, ZZ = np.meshgrid(a, z); fr = (AA + np.pi) % (2 * np.pi) - np.pi      # fr = 0 : le ventre
pan = fr - np.interp(ZZ, [-.26, -.17, .17], [-1.35, -1.05, .62]); saut = lisse(-.02, .05, pan) * lisse(2.4, 1.2, np.abs(fr)); pl = bruit(np.stack([np.sin(AA) * 2.2 + ZZ * 9, np.cos(AA) * 2.2, ZZ * 26], -1)) - .5; pf = bruit(np.stack([np.sin(AA) * 5 + pan * 4, np.cos(AA) * 5, ZZ * 38 - pan * 3], -1)) - .5
RR = r[:, None] * (1 - .070 * pin[:, None]) + .0062 * saut * lisse(0, .03, ZZ + .262) + (.0100 * pl + .0080 * pf) * lisse(.0, .05, ZZ + .262) * lisse(.198, .17, ZZ) * (1 - .55 * pin[:, None]) + .0034 * (np.abs(np.sin(AA * 13 + 2.6 * np.sin(AA * 3 + ZZ * 20))) - .6) * sum(np.exp(-((ZZ - k) / .030) ** 2) for k in rub) * (1 - .8 * pin[:, None]); V = np.stack([-np.sin(AA) * RR, np.cos(AA) * RR * .93, ZZ], -1).reshape(-1, 3); f = [[i * K + j, i * K + (j + 1) % K, (i + 1) * K + (j + 1) % K, (i + 1) * K + j] for i in range(N - 1) for j in range(K)]
nn = ct.normales(V, f); f = f if (nn[:, :2] * V[:, :2]).sum() > 0 else [q[::-1] for q in f]; co = np.tile(hx('#d6cab0'), (len(V), 1)); co *= (.88 + .20 * bruit(V, 190))[:, None]; p.append(Piece('langes', V, f, 'tete', co, TISSU))
for k in rub:                                            # les rubans tissés, serrés dans l'étoffe
    o = np.array([(np.interp(k + dz, z, RR[:, j]) + ep) for dz, ep in ((-.0068, -.0012), (-.0060, .0020), (0, .0028), (.0060, .0020), (.0068, -.0012)) for j in range(K)]).reshape(5, K); o = (o + np.roll(o, 1, 1) + np.roll(o, -1, 1) + np.roll(o, 2, 1) + np.roll(o, -2, 1)) / 5; zz = np.array([-.0068, -.0060, 0, .0060, .0068])[:, None] + k + .004 * np.sin(a)[None]
    V = np.stack([-np.sin(a)[None] * o, np.cos(a)[None] * o * .93, zz * np.ones((1, K))], -1).reshape(-1, 3); f = [[i * K + j, i * K + (j + 1) % K, (i + 1) * K + (j + 1) % K, (i + 1) * K + j] for i in range(4) for j in range(K)]; nn = ct.normales(V, f); f = f if (nn[:, :2] * V[:, :2]).sum() > 0 else [q[::-1] for q in f]; co = np.where((np.arange(5) == 2)[:, None, None], hx('#7c2c22'), hx('#a98548')) * np.ones((5, K, 3)); p.append(Piece('ruban', V, f, 'tete', co.reshape(-1, 3), SERGE))
ombres(p, dist=.09)
for x in p: x.ao = .15 + .85 * x.ao
print({x.nom: x.tris() for x in p}); empaqueter('bebe', assembler(p), None, dossier, image=img); print('fini bebe', round(time.time() - t0), 's')
