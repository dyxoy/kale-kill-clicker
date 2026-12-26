"""Arham. Usage : python arham.py <dossier de sortie> [adulte|echarpe|pieds|bottes]
   Il s'habille comme personne en 1947 : les paquets sans expéditeur, un par an, contiennent des vêtements d'un autre temps."""
import sys, time
from finir import *
from visages import *
t0 = time.time(); dossier = sys.argv[1]; base = mh.Base(); dit = lambda *a: print(*a, round(time.time() - t0), 's', flush=True)
c = Corps(base, 1.93, ARHAM, **CORPS_ARHAM); e = c.e; NOIR, VERT, BLANC, GRIS = '#282b32', '#0fa35c', '#e6e4dc', '#787d84'
vider(); taille = c.p('ventre')[1] + .012; genou = c.p('tibiaG')[1]; po = c.p('poitrine'); av = np.array([0, 0, 1.]); haut_y = np.array([0, 1., 0])
manteau = haut(c, None, hx(NOIR), jeu=(.015, .013), bas=genou - .05 * e, evase=(.30, .40), echancre=.62, images=36, cintre=(taille, .012), tris=15000, masse=.38, flexion=.9, raideur=22, matiere=RIPSTOP, devant=taille - .015 * e, dos=c.p('cuisseG')[1] - .02 * e, fentes=False, ample=.030, plis=.5, ondes=7, poignet=-.004); dit('manteau')
jog = pantalon(c, None, hx('#33373f'), ample=.030, serre=.007, bas=c.p('piedG')[1] + .075 * e, images=32, tris=7000, matiere=SERGE, plus=.065, genou=.52); dit('pantalon'); jog.id = np.arange(len(jog.v)); plein = jog.copie(); sous(jog, manteau, .006, taille - .02 * e); par_dessus(manteau, jog, taille - .03 * e, .006 * e)
a = arbre(manteau); p = [manteau, jog]; bas = manteau.v[:, 1].min(); ph = np.abs(np.arctan2(manteau.v[:, 0], manteau.v[:, 2] - c.p('bassin')[2])); manteau.k = lisse(1.25, .85, ph) * (manteau.v[:, 1] < taille)      # la doublure verte ne se voit que sur les pans
# le col montant du dessous, puis celui du manteau, ouvert de biais
corps = Piece('x', c.v, c.faces, c.W, 1, 0); v, f = anneau(arbre(corps), c.p('cou') + np.array([0, .030, .006]) * e, np.array([0, 1, .28]), av, .062 * e, .003 * e, n=44, ecart=.004 * e, rang=6, portee=.10 * e, dedans=True); p.append(Piece('roule', v, f, poids_proches(v, corps), hx('#2b2e34'), TRICOT))
u, f = ct.sous_maillage(c.v, c.tights, (c.v[:, 1] > po[1] - .02 * e) & (c.v[:, 1] < c.p('cou')[1] + .05 * e) & (np.abs(c.v[:, 0]) < .10 * e)); w = c.v[u]; w = w + ct.normales(w, f) * .006 * e; p.append(enlever_dessous(Piece('maille', w, f, c.W[u], hx('#2b2e34'), TRICOT), manteau, bord=.022))
def col(ouvre=2.62, h0=.060, h1=.050, biais=.16, n=46):
    k0 = c.p('cou') + np.array([0, -.012, .006]) * e; V, C = [], []; pr = [(.0, .0, 0), (.004, .45, 0), (.010, .92, 0), (.0085, 1., 0), (.002, 1.0, 1), (-.004, .80, 1), (-.010, .30, 1), (-.012, -.10, 1)]
    nu = arbre(corps)
    for i in range(n):
        th = -ouvre + biais + i / (n - 1) * 2 * ouvre; d = np.array([np.sin(th), 0, -np.cos(th)]); k = lisse(ouvre, .6, abs(th)); h = (h0 * k + h1 * (1 - k)) * e; q, _, _, _ = nu.ray_cast(V3(k0 + d * .001), V3(d), .16); r = (np.linalg.norm((np.array(q) - k0) * [1, 0, 1]) if q is not None else .062 * e) + .020 * e
        for x, y, z in pr: V.append(k0 + d * (r + (x + .010 * y * (1 - k)) * e) + [0, y * h + (.018 * k - .030 * (1 - k)) * e, 0]); C.append(hx(VERT) if z else hx(NOIR))
    V = np.array(V); F = [[i * 8 + j, i * 8 + j + 1, (i + 1) * 8 + j + 1, (i + 1) * 8 + j] for i in range(n - 1) for j in range(7)]; g = ct.normales(V, F)
    if (g[3::8] @ haut_y).mean() < 0: F = [q[::-1] for q in F]
    return Piece('col', V, F, poids_proches(V, manteau), np.array(C), SERGE)
p.append(col())
# ourlets, passepoil vert sur les pans, fermeture en biais
o = ourlets(manteau, .016, .0036, genre=RIPSTOP); p.append(o)
for b in ct.bords(manteau.f):
    q = manteau.v[b]; g = (q[:, 1] > bas + .035 * e) & (np.abs(q[:, 0]) < .30 * e) & (q[:, 1] < taille); k = np.nonzero(~g)[0]
    if len(b) < 60 or not len(k) or g.sum() < 20: continue
    b = np.roll(b, -k[0]); q = manteau.v[b]; g = np.roll(g, -k[0]); deb = [i for i in range(1, len(b)) if g[i] and not g[i - 1]]
    for i in deb:
        j = i
        while j < len(b) and g[j]: j += 1
        if j - i < 8: continue
        s = np.array(b[i:j]); ch = adoucir(manteau.v[s], 3); z = tube(list(ch[::2]), .0024 * e, 6, couleur=VERT, genre=TISSU); p.append(Piece('passepoil', z.v, z.f, poids_proches(z.v, manteau), z.c, z.g, manteau.s[s][cKDTree(ch).query(z.v)[1]]))
Z = [np.array([x, y, .5]) * e for x, y in ((.052, 0), (.048, 0), (.036, 0), (.020, 0), (.010, 0), (.004, 0))]; ys = np.linspace(c.p('cou')[1] - .035 * e, taille - .01 * e, len(Z))
for q, y in zip(Z, ys): q[1] = y; q[2] = .25
p.append(bande(manteau, a, Z, .017 * e, .0022 * e, '#8f949a', ZIP, 'zip', vers=av))
h, n = poser_sur(a, Z[0], av); p.append(bloc(.009 * e, .016 * e, .006 * e, couleur=GRIS, genre=METAL).va(*(h + n * .006)).piece('curseur', I['poitrine'])); p.append(bloc(.005 * e, .030 * e, .0025 * e, couleur=VERT, genre=GOMME).va(*(h + n * .008 - [0, .022 * e, 0])).piece('curseur', I['poitrine']))
# le harnais : deux bretelles, une sangle de poitrine, un ceinturon à boucle
yc = po[1] - .010 * e; ept = c.p('brasG')
for z in (1, -1):
    ch = [np.array([z * x, y, q]) for x, y, q in ((.098 * e, taille + .01 * e, .16), (.104 * e, taille + .10 * e, .17), (.106 * e, yc, .18), (.102 * e, yc + .10 * e, .16), (.096 * e, ept[1] + .02 * e, .09), (.090 * e, ept[1] + .065 * e, .0), (.082 * e, ept[1] + .03 * e, -.10), (.060 * e, yc + .06 * e, -.16), (.030 * e, yc - .05 * e, -.16), (.030 * e, taille + .06 * e, -.13), (.034 * e, taille, -.12))]; ch = np.array(ch); t = np.linspace(0, len(ch) - 1, 60); ch = np.stack([np.interp(t, range(len(ch)), ch[:, k]) for k in range(3)], 1); p.append(bande(manteau, a, adoucir(ch, 10), .030 * e, .0036 * e, '#3a3f48', SANGLE, 'sangle', vers=lambda o: np.array([0, 1.1 * lisse(ept[1] - .05 * e, ept[1] + .05 * e, o[1]), (o[2] + .01) / .14]), lisse_=8)); p.append(boucle(manteau, a, [z * .104 * e, taille + .075 * e, .3], av, haut_y, .040 * e, .026 * e, GRIS, sort=.0055)); p.append(boucle(manteau, a, [z * .105 * e, yc + .055 * e, .3], av, haut_y, .040 * e, .020 * e, '#3a3f46', sort=.0055, ardillon=False))
v, f = anneau(a, np.array([0, yc, po[2]]), np.array([0, 1., .04]), av, .028 * e, .0044 * e, n=120, rang=5, ecart=.002)
g = np.abs(v[:, 0]) < .115 * e; g &= v[:, 2] > po[2]; u = np.nonzero(g)[0]; m = -np.ones(len(v), int); m[u] = np.arange(len(u)); f = [[int(m[i]) for i in q] for q in f if g[q].all()]; p.append(Piece('sangle', v[u], f, poids_proches(v[u], manteau), hx('#3a3f48'), SANGLE, uv=np.stack([.01 + (v[u, 0] - v[u, 0].min()) / 2.6, .02 + .96 * np.tile(np.linspace(0, 1, 5), len(u) // 5 + 1)[:len(u)]], 1)))
p.append(boucle(manteau, a, [0, yc, .3], av, haut_y, .046 * e, .034 * e, '#c9ccd0', ep=.0036, sort=.0075)); v, f = anneau(a, np.array([0, taille, c.p('ventre')[2] + .02]), haut_y, av, .046 * e, .0048 * e, n=96, rang=6, ecart=.002, tendu=.026); L = np.repeat(np.arange(96) / 96 * 1.0 / 2.6, 6); p.append(Piece('ceinturon', v, f, poids_proches(v, manteau), hx('#30343c'), SANGLE, uv=np.stack([.01 + L, .02 + .96 * np.tile(np.linspace(0, 1, 6), 96)], 1))); p.append(boucle(manteau, arbre(manteau, p[-1]), [0, taille, .3], av, haut_y, .064 * e, .046 * e, '#d2d5d9', ep=.0046, sort=.0040))
for z, x in ((1, .150), (-1, .150)): N = u_([z * .75, 0, .66]); p += poche(manteau, a, [z * x * e, taille - .052 * e, .10], N, haut_y, .085 * e, .098 * e, '#2c3037', RIPSTOP, rabat=.42, ep=.010, bombe=.016, bout=(.006 * e, VERT, GOMME))
# poches zippées, patte de poignet, écussons
for z in (1, -1): d = np.array([z * .90, .42, 0]); p.append(bande(manteau, a, [[z * (.150 - .022 * t) * e, po[1] + (.055 - .115 * t) * e, .3] for t in np.linspace(0, 1, 8)], .014 * e, .0020 * e, '#7d8289', ZIP, 'zip', vers=av))
for s, z in (('G', 1), ('D', -1)):
    b, k, m_ = c.p('bras' + s), c.p('avantbras' + s), c.p('main' + s); d = u_(k - b); N = u_(np.array([z * 1., 0, 0]) - d * (np.array([z * 1., 0, 0]) @ d) + [0, .25, .12]); C = b + d * .115 * e + N * .06; p += poche(manteau, a, C, N, -d, .076 * e, .092 * e, '#2c3037', RIPSTOP, rabat=0, ep=.0028, bombe=.003); p.append(etoile_croissant(arbre(*[x for x in p if x.nom == 'poche'], manteau), manteau, C, N, -d, .027 * e, '#25d07f' if z > 0 else '#25d07f'))
    d2 = u_(m_ - k); r, f = anneau(a, m_ - d2 * .050 * e, d2, av, .030 * e, .0030 * e, n=36, rang=5, ecart=.0015, portee=.10 * e, dedans=True); p.append(Piece('poignet', r, f, poids_proches(r, manteau), hx('#3a3f48'), SANGLE))
    N2 = u_(np.array([z * 1., 0, 0]) - d2 * (np.array([z * 1., 0, 0]) @ d2) + [0, .1, .3]); p.append(boucle(manteau, a, m_ - d2 * .050 * e + N2 * .05, N2, d2, .034 * e, .018 * e, GRIS, ep=.0024, sort=.005, ardillon=False))
for x in p: x.suit = 0 if x is jog else 1 if x is manteau else 3                   # tout ce qui est cousu sur le manteau tombe avec lui quand Arham s'assoit
# le pantalon : poches cargo, sangles, bords-côtes
aj = arbre(jog)
for s, z in (('G', 1), ('D', -1)):
    h_, k = c.p('cuisse' + s), c.p('tibia' + s); d = u_(k - h_); N = u_([z, 0, .12]);
    ch = c.p('pied' + s); r, f = anneau(arbre(Piece('x', *ct.sous_maillage(c.v, c.tights, np.sign(c.v[:, 0]) == z)[::-1][:0], 0, 1, 0)) if False else aj, ch + np.array([0, .100, 0]) * e, haut_y, av, .050 * e, .0025 * e, n=36, rang=6, ecart=.002, portee=.085 * e, dedans=True); p.append(Piece('cote', r, f, poids_proches(r, jog), hx('#22252a'), TRICOT))
    p.append(bande(jog, aj, [k + np.array([z * .02, y, .2]) * e for y in np.linspace(.085, -.085, 7)], .100 * e, .0030, '#2a2d33', RIPSTOP, 'genou', vers=av))
dit('détails'); T, F = tete_fine(c); H = cuir_chevelu(c, F); p.append(T); p += bouche(c, F)
cote = lambda P: np.clip((np.abs(P[..., 0]) / e - .050) / .016, 0, 1); haut_t = lambda P: lisse(.050, .078, (P[..., 1] - F['yeux']) / e)      # rasé sur les côtés, long dessus
p += duvet(T, F, lambda P: np.clip(lisse(-.002, .030 + .022 * lisse(.0, -.05, (P[..., 2] - F['axe'][2]) / e), H(P)) * (1 - .6 * haut_t(P)), 0, 1), lambda P: (.0016 + .0036 * lisse(.0, .055, H(P))) * e, '#120b08', 4)
haut_t, coupe = coupe_arham(F, e)
p.append(meches(c, F, '#1a100b', coupe, n=900, larg=.0031, folie=.09)); p.append(cheveux(c, F, '#120b08', epais=.006, tris=900)); p[-1].v = p[-1].v - ct.normales(p[-1].v, p[-1].f) * 0; g = haut_t(p[-1].v) > .35; q = p[-1]; u, f = ct.sous_maillage(q.v, [np.array(x) for x in q.f], g); p[-1] = Piece('cheveux', q.v[u], f, q.W[u], q.c[u], q.m[u])
p += poils(T, F, c, STYLE_ARHAM, '#1c110b', couches=5); p += yeux_fins(c, '#4a2c14'); p += cils(c); p += membres(c, PEAU_ARHAM, tm=5600, cote=512, veines=.55); p += gants(c, '#17181b', accent=None, peau=p); dit('tête')
img = peindre_visage(c, F, PEAU_ARHAM, STYLE_ARHAM, cote=1024); img = planche(img, p, c); img.save(dossier + '/visage-arham.png'); bo = chaussures(c, 'basket', '#1a1c20', BLANC, haut_=.175, accent=VERT, lacets=BLANC, matiere=CUIR); pi = membres(c, PEAU_ARHAM, mains=False, pieds=True, tp=2600)
# l'écharpe : deux tours et un long pan qui vole
def echarpe():
    k0 = c.p('cou') + np.array([0, .012, .010]) * e; out = []; X = arbre(manteau, *[x for x in p if x.nom == 'col']); n = 72; K = 15
    V, C = [], []
    for i in range(2 * n + 1):
        t = i / n * 2 * np.pi; d = np.array([np.sin(t), 0, np.cos(t)]); r = (.098 + .020 * (i / n - 1) + .010 * np.cos(t)) * e; y = (.004 + .018 * (i / n - 1) - .030 * np.cos(t) + .008 * np.sin(3 * t)) * e; ce = k0 + d * r + [0, y, 0]
        for k in range(K):
            s = k / (K - 1) * 2 * np.pi; pl = 1 + .13 * np.sin(5 * s + 2 * np.sin(2 * t) + i * .07); V.append(ce + d * np.cos(s) * .020 * e * pl + np.array([0, 1., 0]) * np.sin(s) * .036 * e * pl); C.append(hx(VERT) * (.60 if .3 < s < 1.0 or 3.4 < s < 4.0 else .80))
    Fa = [[i * K + k, i * K + (k + 1) % K, (i + 1) * K + (k + 1) % K, (i + 1) * K + k] for i in range(2 * n) for k in range(K)]; V = np.array(V); g = ct.normales(V, Fa); ctr = np.repeat(V.reshape(-1, K, 3).mean(1), K, 0)
    if (g * (V - ctr)).sum() < 0: Fa = [q[::-1] for q in Fa]
    W = poids_proches(V, manteau); W[:] = 0; W[:, I['poitrine']] = .55; W[:, I['cou']] = .45; out.append(Piece('chale', V, Fa, W, np.array(C), LAINE))
    for x0, L, z0, ou, wi in ((-.050, .74, -.105, -1, 1.), (.055, .40, .115, 1, .15)):
        A, B = 15, 34; V, S, C = [], [], []
        for b in range(B):
            r = b / (B - 1)
            for i in range(A):
                s = i / (A - 1) - .5; q = k0 + np.array([x0 + s * (.075 + .10 * r) + (-.03 * r if ou < 0 else .015 * r), .010 - L * r, z0 + ou * (.030 * np.sin(r * 2.2) + .012 * np.cos(s * 21 + r * 3) * (.5 + r * .8))]) * e
                h, m_ = poser_sur(X, q, np.array([0, 0, float(ou)])); z = (q - h) @ m_
                if z < .010: q = q + m_ * (.010 - z)
                V.append(q); S.append(wi * r ** 1.2); bd = b > B - 4 or i in (0, A - 1); C.append(hx('#e2b04a') if b in (B - 6, B - 7) else hx(VERT) * (.55 if bd else .82))
        Fa = [[b * A + i, b * A + i + 1, (b + 1) * A + i + 1, (b + 1) * A + i] for b in range(B - 1) for i in range(A - 1)]; V = np.array(V); m = len(V); W = poids_proches(V, manteau) if ou > 0 else np.zeros((m, len(sq.OS)))
        if ou < 0: sg = np.repeat(np.linspace(0, 1, B), A); W[:, I['poitrine']] = 1 - .45 * sg; W[:, I['dos']] = .45 * sg
        g = ct.normales(V, Fa); Fa = Fa if (g[:, 2] * ou).mean() > 0 else [q[::-1] for q in Fa]; g = ct.normales(V, Fa); out.append(Piece('chale', np.concatenate([V, V - g * .004]), Fa + [[i + m for i in q[::-1]] for q in Fa], np.tile(W, (2, 1)), np.tile(np.array(C), (2, 1)), LAINE, np.tile(S, 2)))
    return out
ec = echarpe(); dit('écharpe'); ombres(p + pi); ao = [x.ao.copy() for x in p + pi]; ombres(p + ec + bo)
for x, y in zip(p + pi, ao): x.ao = y
for x in p + pi + ec + bo: x.ao = .12 + .88 * x.ao
n = {}
for x in p: n[x.nom] = n.get(x.nom, 0) + x.tris()
print(sum(n.values()), n)
for x in p: x.suit = getattr(x, 'suit', 0)
tout = p + [As.reserve(plein, jog)]; empaqueter('arham', assembler(tout), c.P, dossier, dict(prise=c.prises(), **reserve_a(tout)), image=img, assis=As.Assises(c, manteau, plein, bo, 'tailleur sol talons genoux unGenou chaise'.split(), **As.du_manteau(c, taille))); empaqueter('chale', assembler(ec), c.P, dossier); empaqueter('pieds', assembler(pi), c.P, dossier); empaqueter('bottes', assembler(bo), c.P, dossier); dit('fini')
