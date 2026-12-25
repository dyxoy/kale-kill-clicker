"""Les objets de la légende. Axe z : le long de l'arme, y : vers le haut, origine : là où la main tient.  python objets.py <dossier> [nom…]"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from finir import *
from formes import *
cos, sin, pi = np.cos, np.sin, np.pi
ACIER, FER, LAITON, OR, NOYER, CUIRB, OLIVE = '#aeb9bf', '#4a4f54', '#c39a45', '#e0ad3c', '#6b4123', '#3a2315', '#4c5138'
O = {}
def objet(f): O[f.__name__.replace('_', '-')] = f; return f

@objet
def sabre():
    n, L = 40, .82; V, F, C = [], [], []
    for i in range(n + 1):
        t = i / n; z = .075 + L * t; y = .115 * t ** 2.1; l = .034 * (1 - .18 * t) * (1 if t < .86 else max(0., 1 - ((t - .86) / .14) ** 1.7) + .02); e = .0060 * (1 - .55 * t); dy = .23 * t ** 1.1; a = np.arctan(dy); c, s = cos(a), sin(a)
        # section : dos plat, gouttière, tranchant
        for u, h in ((0, .5), (.10, 1), (.35, .62), (.62, .80), (1, .03), (.62, -.80), (.35, -.62), (.10, -1), (0, -.5)): V.append([h * e / 2, y - u * l * c + 0, z + u * l * s * .55]); C.append(hx(ACIER) * (1.12 if u > .8 else .86 if .2 < u < .5 else 1))
    K = 9
    for i in range(n):
        for k in range(K): F.append([i * K + k, i * K + (k + 1) % K, (i + 1) * K + (k + 1) % K, (i + 1) * K + k])
    lame = Forme(V, F, genre=METAL); lame.c = np.array(C); lame.va(0, .012, 0); o = dict(couleur=OR, genre=METAL)
    garde = plaque(galbe([(-.008, -.062), (-.0095, -.030), (-.0165, 0), (-.0095, .030), (-.008, .062), (.008, .062), (.0115, .030), (.027, .008), (.027, -.008), (.0115, -.030), (.008, -.062)], 3, [0, 4, 5, 10]), .0125, rond=.0040, pas=3, **o).va(0, 0, .062)
    boules = [tour(galbe([(0, -.0088), (.0062, -.0062), (.0088, 0), (.0062, .0062), (0, .0088)], 3), 18, **o).va(0, s * .066, .062) for s in (1, -1)]; a = np.linspace(0, 1, 15)
    poignee = tour(galbe([(.0125, -.052), (.0132, -.048), (.0155, -.030), (.0172, -.006), (.0160, .020), (.0138, .044), (.0140, .056)], 3), 26, 'z', couleur='#3a1512', genre=CUIR).mesure(.82, 1.08, 1); fil = tube([(.0136 * cos(2 * pi * 7 * k), .0180 * sin(2 * pi * 7 * k), -.044 + .092 * k) for k in np.linspace(0, 1, 150)], .0010, 5, **o)
    disque = tour(galbe([(0, -.0640), (.0120, -.0635), (.0240, -.0605), (.0315, -.0560), (.0330, -.0525), (.0305, -.0495), (.0180, -.0480), (.0095, -.0455)], 3), 40, 'z', **o); bouton = tour(galbe([(0, -.0780), (.0042, -.0765), (.0060, -.0725), (.0046, -.0670), (.0075, -.0625)], 3), 18, 'z', **o); jonc = [tour([(.0142, z - .002), (.0165, z - .0012), (.0165, z + .0012), (.0142, z + .002)], 26, 'z', **o).mesure(.84, 1.08, 1) for z in (.051, -.046)]
    arc = tige([(0, -.058, .060), (0, -.066, .030), (0, -.062, -.010), (0, -.042, -.044), (0, -.012, -.058)], [.0045, .0048, .0046, .0044, .0040], 12, 5, **o); return unir(lame, garde, boules, poignee, fil, disque, bouton, jonc, arc)

@objet
def fourreau():
    """Le fourreau épouse la lame du sabre, à la même origine : la bouche sous la garde (z = .068), le dard à .915. Cuir rouge, chape, bracelets et bouterolle dorés, deux anneaux de bélière."""
    K, o = 22, dict(couleur=OR, genre=METAL); yc = lambda z: (lambda t: .012 + .115 * t ** 2.1 - .0168 * (1 - .18 * t))(np.clip((z - .075) / .82, 0, 1.06)); q = lambda z: 1 - .26 * (z - .068) / .84; an = np.arange(K) / K * 2 * pi
    anneau = lambda z, k=1., g=0.: np.stack([cos(an) * (.0092 * q(z) * k + g), yc(z) + sin(an) * (.0225 * q(z) * k + g), np.full(K, z)], 1)
    c = nappe([anneau(z) for z in np.linspace(.070, .890, 44)], couleur='#5a2017', genre=CUIR).salit(.25, 40)
    bouche = nappe([anneau(z, k, g) for z, k, g in ((.0705, .30, 0), (.0702, .62, 0), (.0690, .84, 0), (.0680, 1, .0006), (.0685, 1, .0022), (.0720, 1, .0026), (.0750, 1, .0016), (.0980, 1, .0014), (.1230, 1, .0014), (.1255, 1, .0026), (.1290, 1, .0026), (.1300, 1, .0002))], bas=True, **o); r = np.abs(bouche.v[:, 2] - .070) < .0008; w = np.hypot(bouche.v[:, 0] / .0092, (bouche.v[:, 1] - yc(.070)) / .0225); bouche.c[r & (w < .90)] = hx('#120a08')
    bague = lambda z: nappe([anneau(z + d, 1, g) for d, g in ((-.0100, .0002), (-.0094, .0018), (-.0060, .0022), (0, .0030), (.0060, .0022), (.0094, .0018), (.0100, .0002))], **o)
    bout = nappe([anneau(z, k, g) for z, k, g in ((.790, 1, .0002), (.7915, 1, .0024), (.796, 1, .0026), (.799, 1, .0014), (.830, 1, .0014), (.865, 1, .0014), (.888, 1, .0014), (.897, .93, .0014), (.903, .78, .0014), (.907, .54, .0012), (.909, .24, .0008))], haut=True, **o); dard = tour(galbe([(.0030, -.010), (.0052, -.004), (.0060, .001), (.0046, .006), (0, .0085)], 3), 18, 'z', **o).va(0, yc(.908), .910)
    B = []
    for z in (.200, .400):
        B.append(bague(z)); y = yc(z) - .0225 * q(z); B += [tour([(0, -.0045), (.0036, -.0045), (.0042, 0), (.0036, .0045), (0, .0045)], 12, 'z', **o).va(0, y - .0045, z), tube([(.0105 * cos(a), y - .0145 + .0105 * sin(a), z) for a in np.linspace(0, 2 * pi, 25)[:-1]], .0016, 8, ferme=True, **o)]
    return unir(c, bouche, bout, dard, B)

@objet
def fusil():
    """Lee-Enfield : les deux camps portaient le même."""
    m, f = dict(couleur=FER, genre=METAL), dict(couleur=ACIER, genre=METAL); c = galbe([(-.36, -.115), (-.355, .012), (-.20, .010), (-.08, .022), (-.035, .020), (-.02, .026), (.05, .030), (.62, .030), (.64, .024), (.63, .006), (.36, -.004), (.12, -.011), (.05, -.016), (-.005, -.018), (-.035, -.030), (-.075, -.034), (-.16, -.050), (-.34, -.122)], 2, [1, 7, 8, 9])
    crosse = plaque(c, .040, rond=.0165, pas=3, couleur='#5e4230', genre=BOIS); z = crosse.v[:, 2]; crosse.v[:, 0] *= np.interp(z, [-.36, -.24, -.10, -.05, .02, .10, .60, .64], [1.12, 1.08, .86, .84, 1.0, 1.02, .92, .80]); crosse.c *= (.90 + .22 * bruit(crosse.v * [30, 60, 5], 1.))[:, None]
    p = [tube([(0, .028, .02), (0, .028, .55), (0, .028, .770), (0, .028, .775)], [.0125, .0095, .0085, .0072], 16, **m), tour([(.0140, -.082), (.0172, -.078), (.0176, .02), (.0176, .112), (.0135, .122)], 18, 'z', **m).va(0, .031, 0), coffre(.030, .020, .150, .005, 2, **m).va(0, .022, .03), *[tour([(.0158, z0), (.0180, z0 + .004), (.0180, z1 - .004), (.0158, z1)], 22, 'z', **m).va(0, y0, 0) for z0, z1, y0 in ((.55, .575, .0175), (.735, .768, .022), (.300, .316, .0135))],
         coffre(.026, .064, .072, .005, 2, **m).tourne('x', -8).va(0, -.042, .052), tour([(.0062, -.074), (.0072, -.070), (.0072, .03)], 14, 'z', **f).va(0, .044, 0), tige([(-.008, .043, -.055), (-.024, .038, -.060), (-.037, .026, -.065), (-.044, .016, -.067)], [.0052, .0046, .0043, .0045], 10, **f), tour(galbe([(0, -.0088), (.0062, -.0062), (.0088, 0), (.0062, .0062), (0, .0088)], 2), 14, **f).va(-.046, .012, -.067),
         tige([(0, -.017, .012), (0, -.036, .010), (0, -.049, -.006), (0, -.050, -.030), (0, -.041, -.050), (0, -.031, -.060)], .0031, 9, **m), tige([(0, -.018, -.022), (0, -.028, -.021), (0, -.036, -.014)], .0025, 8, **m), coffre(.024, .015, .036, .003, 2, **m).va(0, .054, .10), coffre(.004, .010, .030, .0006, 1, couleur=FER, genre=METAL).va(0, .0585, .100), coffre(.010, .012, .014, .002, 1, **m).va(0, .041, .752), coffre(.0026, .014, .004, .0006, 1, couleur=FER, genre=METAL).va(0, .050, .752), *[tour([(.0042, 0), (.0042, .0012), (0, .0016)], 10, 'x', **f).va(.0175 * s - (.0016 if s < 0 else 0), y, z) for y, z in ((.018, -.052), (.006, .098)) for s in (1, -1)], *[tige([(0, y, z - .012), (0, y - .017, z - .010), (0, y - .017, z + .010), (0, y, z + .012)], .0022, 8, **m) for y, z in ((-.100, -.29), (.003, .563))]]
    t = plaque([(-.3625, -.1165), (-.3655, .0125), (-.3565, .0140), (-.3525, -.1165)], .0472, rond=.006, pas=2, couleur=LAITON, genre=METAL)
    s = np.linspace(0, 1, 26); sg = np.array([(0, -.105 - .035 * sin(q * pi) + .100 * q, -.30 + .86 * q) for q in s]); K = 6; V = []; [V.extend([[x, y + dy, z] for x, dy in ((-.0145, -.0015), (-.0125, 0), (.0125, 0), (.0145, -.0015), (.0125, -.003), (-.0125, -.003))]) for _, y, z in sg]; F = [[i * K + k, i * K + (k + 1) % K, (i + 1) * K + (k + 1) % K, (i + 1) * K + k] for i in range(25) for k in range(K)]; return unir(crosse, p, t, Forme(V, F, '#6d6644', TISSU))

@objet
def baionnette(): return unir(tube([(0, .008, .74), (0, .008, .80)], .010, 8, couleur=FER, genre=METAL), plaque([(.80, -.012), (.80, .020), (1.04, .018), (1.075, .004), (1.04, -.010)], .0055, rond=.002, couleur=ACIER, genre=METAL))

@objet
def mitrailleuse():
    """Vickers sur son trépied. L'origine est au pivot, à 0,42 m du sol."""
    g, f, o = dict(couleur='#3d4038', genre=METAL), dict(couleur=FER, genre=METAL), dict(couleur=OLIVE, genre=METAL); lai = dict(couleur=LAITON, genre=METAL)
    man = tour([(.010, .86), (.010, .918), (.012, .92), (.022, .920), (.0265, .914), (.0285, .880), (.022, .868), (.030, .862), (.044, .856), (.0505, .846), (.052, .832), (.052, .15), (.0505, .136), (.046, .13)], 36, 'z', **o).aretes(50); an = [tour([(.0518, z - .012), (.0550, z - .007), (.0560, z), (.0550, z + .007), (.0518, z + .012)], 36, 'z', **o) for z in np.linspace(.22, .78, 8)]
    corps = [coffre(.082, .135, .44, .007, 2, **g).va(0, -.012, -.09), coffre(.092, .024, .200, .005, 2, **f).va(0, .062, -.14), coffre(.098, .032, .10, .006, 2, **f).va(0, .062, .05), coffre(.13, .055, .075, .006, 2, **f).va(0, .025, .06), tour([(0, -.056), (.017, -.056), (.019, -.052), (.019, .052), (.017, .056), (0, .056)], 22, 'x', **f).va(0, .022, -.225), tige([(0, .058, -.24), (0, .082, -.241), (0, .094, -.236), (0, .094, -.215)], .0036, 9, **f), coffre(.010, .030, .003, .0006, 1, couleur=FER, genre=METAL).va(0, .100, -.225), *[tour([(.0055, 0), (.0055, .002), (0, .003)], 10, 'x', **f).va(.041 * s - (.003 if s < 0 else 0), y, z) for s in (1, -1) for y in (-.06, .03) for z in (-.29, -.16, -.03, .09)]]
    poig = [tige([(s * .045, .046, -.31), (s * .047, .032, -.345), (s * .048, .006, -.366), (s * .048, -.036, -.368), (s * .047, -.060, -.348), (s * .045, -.068, -.31)], [.007, .0105, .0125, .0125, .0100, .007], 14, couleur='#241a12', genre=BOIS) for s in (1, -1)] + [coffre(.112, .016, .018, .004, 1, **f).va(0, .046, -.314), coffre(.112, .014, .016, .004, 1, **f).va(0, -.066, -.312), coffre(.030, .034, .012, .004, 2, **f).va(0, .004, -.318)]
    sangle = [coffre(.026, .004, .080, .0018, 1, couleur='#b89b5a', genre=TISSU).va(-.082 - .024 * k, .0335 - .0024 * k * k * .64, .060).tourne('z', 0) for k in range(9)] + [tour([(0, -.036), (.0062, -.036), (.0062, .010), (.0040, .018), (.0038, .026), (.0020, .042), (0, .046)], 10, 'z', **lai).va(-.082 - .024 * k, .0400 - .0024 * k * k * .64, .062) for k in range(9)]
    caisse = unir(coffre(.12, .17, .26, .008, 2, [(.060, .005, .003)], **o).va(-.34, -.335, .05), tige([(-.34, -.252, -.02), (-.34, -.225, -.014), (-.34, -.215, .01), (-.34, -.215, .09), (-.34, -.225, .114), (-.34, -.252, .12)], .0046, 9, **f), coffre(.004, .050, .034, .001, 1, **f).va(-.279, -.292, .05))
    P = ((.36, .42), (-.36, .42), (0, -.66)); pied = [tour([(.030, -.112), (.045, -.108), (.052, -.098), (.0535, -.086), (.052, -.076), (.034, -.070), (.030, -.05)], 26, **o)] + [tige([(0, -.085, 0), (x * .22, -.122, z * .22), (x * .55, -.222, z * .55), (x, -.410, z)], [.022, .020, .0175, .0150], 14, **o) for x, z in P] + [tour([(0, -.012), (.045, -.012), (.052, -.007), (.040, .002), (.018, .010), (0, .012)], 20, **o).va(x, -.410, z) for x, z in P] + [tour([(.0185, -.016), (.0245, -.013), (.0245, .013), (.0185, .016)], 16, 'x', **f).va(x * .30, -.140, z * .30) for x, z in P]
    return unir(man, an, corps, poig, sangle, caisse, pied)

@objet
def lanterne():
    """La lampe-tempête. Origine : l'anse, la lampe pend dessous. Le verre est à part (il brille)."""
    m, f = dict(couleur='#7b2f1e', genre=METAL), dict(couleur=FER, genre=METAL); n = 28
    base = tour(galbe([(0, -.300), (.055, -.300), (.0605, -.2975), (.0630, -.291), (.0630, -.2675), (.0600, -.2575), (.050, -.2500), (.034, -.2455), (.0275, -.2430), (.0265, -.2370), (.0315, -.2350), (.0315, -.2255), (.0265, -.2235), (0, -.2235)], 2, [1, 3, 4, 8, 9, 10, 11, 12]), n, **m).aretes(50); joint = [tour([(.0628, y - .0022), (.0648, y), (.0628, y + .0022)], n, **m) for y in (-.289, -.268)]; bouchon = tour([(.0095, 0), (.0095, .006), (.0080, .0085), (0, .0090)], 14, **f).va(0, -.2540, .044)
    haut = tour(galbe([(.0300, -.1165), (.0360, -.1130), (.0370, -.1060), (.0355, -.0990), (.0280, -.0940), (.0215, -.0880), (.0205, -.0790), (.0245, -.0735), (.0320, -.0690), (.0305, -.0640), (.0210, -.0560), (.0100, -.0495), (0, -.0480)], 2, [2, 3, 8]), n, **m).aretes(50); jours = [coffre(.0036, .0075, .0014, .0006, 1, couleur='#140c08', genre=METAL).va(0, -.0835, .0212).tourne('y', k * 36) for k in range(10)]
    cage = [tige([(s * .0590, -.262, 0), (s * .0690, -.235, 0), (s * .0725, -.180, 0), (s * .0690, -.128, 0), (s * .0560, -.098, 0), (s * .0310, -.0835, 0)], [.0052, .0046, .0043, .0043, .0045, .0052], 10, 2, **m) for s in (1, -1)]; a = np.linspace(0, 2 * pi, 25)[:-1]; fil = [tube([(r * cos(b), y, r * sin(b)) for b in a],  .0015, 5, ferme=True, **f) for y, r in ((-.195, .0425), (-.145, .0420))] + [tige([(.0440 * cos(b) * k, y, .0440 * sin(b) * k) for y, k in ((-.226, .72), (-.200, .94), (-.176, 1.02), (-.148, .97), (-.116, .78))], .0012, 4, 1, **f) for b in (pi / 4, 3 * pi / 4, 5 * pi / 4, 7 * pi / 4)]
    anse = tige([(.0665, -.132, 0), (.0745, -.100, 0), (.0710, -.055, 0), (.0520, -.018, 0), (.0230, -.0035, 0), (0, 0, 0), (-.0230, -.0035, 0), (-.0520, -.018, 0), (-.0710, -.055, 0), (-.0745, -.100, 0), (-.0665, -.132, 0)], .0024, 7, 2, **f); return unir(base, joint, bouchon, haut, jours, cage, fil, anse)

@objet
def verre(): return tour(galbe([(.0255, -.2255), (.0330, -.2120), (.0400, -.1950), (.0425, -.1780), (.0410, -.1600), (.0360, -.1390), (.0300, -.1220), (.0285, -.1140)], 2), 32, couleur='#ffe2a8', genre=OEIL)

@objet
def cloche():
    """La cloche de la chèvre, qui finira au col. Origine : l'anneau. Haute de 11 cm : on l'agrandit pour les gros plans."""
    b = dict(couleur='#b9863a', genre=METAL); c = tour([(.030, -.110), (.047, -.112), (.050, -.106), (.044, -.092), (.036, -.066), (.031, -.040), (.027, -.026), (.014, -.018), (0, -.016)], 26, **b); dedans = tour([(0, -.024), (.024, -.032), (.032, -.066), (.040, -.094), (.044, -.108)], 20, couleur='#5a3c18', genre=METAL); dedans.f = [q[::-1] for q in dedans.f]
    f = [tour([(r, y - .0016), (r + .0022, y), (r, y + .0016)], 26, **b) for r, y in ((.0375, -.070), (.0325, -.046))]; an = tube([(.013 * cos(a), -.008 + .013 * sin(a), 0) for a in np.linspace(0, 2 * pi, 15)[:-1]], .0038, 7, ferme=True, **b); return unir(c, dedans, f, an).salit(.35, 60)

@objet
def battant(): return unir(tube([(0, -.022, 0), (0, -.092, 0)], .0026, 6, couleur=FER, genre=METAL), tour([(0, -.112), (.008, -.108), (.010, -.100), (.007, -.092), (0, -.088)], 10, couleur=FER, genre=METAL))

@objet
def theiere():
    """La théière d'émail bleu, un peu ébréchée ; bec courbe, anse de fil à poignée de bois."""
    b, n_ = dict(couleur='#3f6f9a', genre=METAL), dict(couleur='#1d1a18', genre=METAL); c = tour(galbe([(0, 0), (.058, 0), (.0655, .0015), (.0785, .0125), (.0890, .0305), (.0925, .0510), (.0885, .0740), (.0750, .0955), (.0590, .1080), (.0520, .1115), (.0525, .1145)], 2, [1, 9]), 44, **b); couv = tour(galbe([(.0535, .1140), (.0545, .1165), (.0500, .1210), (.0390, .1275), (.0220, .1335), (.0080, .1355)], 2, [1]), 36, **b)
    bec = tige([(0, .036, .070), (0, .050, .100), (0, .070, .1240), (0, .094, .1400), (0, .1180, .1580)], [.0240, .0190, .0140, .0108, .0100], 18, bouts=False, **b); o = unir(c, couv, bec); d = bruit(o.v, 95) + .30 * bruit(o.v + 7, 38); lim = np.minimum(np.minimum(np.abs(o.v[:, 1] - .003), np.abs(o.v[:, 1] - .1145)), np.linalg.norm(o.v - [0, .118, .158], axis=1)); o.c = o.c * (.92 + .16 * bruit(o.v, 14))[:, None]; o.c[d > 1.06 - .16 * np.exp(-lim * 90)] = hx('#1a1210'); o.c[(np.abs(o.v[:, 1] - .1160) < .0012)] = hx('#17212c')
    an = tige([(0, .0985, -.0610), (0, .1230, -.0790), (0, .1500, -.0740), (0, .1690, -.0480), (0, .1755, -.0100), (0, .1720, .0260), (0, .1520, .0530), (0, .1240, .0590), (0, .1060, .0560)], .0036, 10, **n_); po = tour(galbe([(.0036, -.034), (.0070, -.031), (.0086, -.015), (.0088, .010), (.0074, .027), (.0036, .031)], 3), 16, 'z', couleur='#5a3820').va(0, .1748, -.006); at = [coffre(.013, .016, .006, .002, 1, **n_).tourne('x', 38 * s).va(0, .1030, .0585 * s - .001) for s in (1, -1)]
    return unir(o, tour(galbe([(.0050, .1345), (.0058, .1395), (.0105, .1440), (.0125, .1495), (.0100, .1545), (0, .1565)], 3), 22, **n_), an, po, at)

@objet
def tasse():
    t = tour(galbe([(0, .0040), (.0150, .0040), (.0185, .0002), (.0208, .0006), (.0218, .0068), (.0270, .0165), (.0325, .0290), (.0360, .0410), (.0376, .0492), (.0370, .0506), (.0354, .0494), (.0326, .0380), (.0284, .0250), (.0205, .0120), (0, .0090)], 2, [1]), 34, couleur='#e9e2d0', genre=OEIL); r = np.hypot(t.v[:, 0], t.v[:, 2]); y = t.v[:, 1]; t.c[(y > .0415) & (y < .0460) & (r > .0355)] = hx('#2f5a86'); return t

@objet
def grenade():
    p = [(0, -.046), (.012, -.045), (.020, -.040)]
    for k in range(6): y = -.034 + k * .0125; r = .0305 - .0011 * (k - 2.3) ** 2; p += [(r - .003, y), (r - .0006, y + .0018), (r, y + .004), (r, y + .0075), (r - .0006, y + .0097), (r - .003, y + .0115)]
    p += [(.014, .044), (.012, .056), (0, .057)]; c = tour(p, 40, couleur='#3c4036', genre=METAL); g = np.arange(40) % 5 == 0; c.v[:, [0, 2]] *= np.where(np.tile(g, len(p)) & (np.abs(c.v[:, 1] - .002) < .038), .915, 1.)[:len(c.v), None]; return unir(c, tige([(.006, .057, 0), (.020, .052, 0), (.030, .036, 0), (.0350, .012, 0), (.036, -.014, 0)], .0036, 9, couleur=FER, genre=METAL), tour([(.0062, .052), (.0075, .054), (.0075, .064), (.0060, .066), (0, .066)], 14, couleur=FER, genre=METAL), tube([(-.016 + .009 * cos(a), .056 + .009 * sin(a), 0) for a in np.linspace(0, 2 * pi, 25)[:-1]], .0012, 7, ferme=True, couleur=ACIER, genre=METAL))

@objet
def pistolet():
    """Un Webley, le revolver des officiers des deux camps."""
    m = dict(couleur=FER, genre=METAL); c = plaque(galbe([(-.050, .030), (-.046, .050), (-.030, .0535), (.030, .0535), (.046, .050), (.046, .024), (.030, .004), (.004, .003)], 2, [3, 4, 5]), .020, rond=.005, pas=2, **m); canon = tour([(.0050, .150), (.0052, .164), (.0072, .1655), (.0082, .163), (.0086, .046)], 16, 'z', **m).va(0, .0385, 0); cote = coffre(.0075, .010, .110, .002, 1, **m).va(0, .0480, .105); vis = coffre(.0028, .0075, .012, .0006, 1, couleur=FER, genre=METAL).va(0, .0560, .156)
    g = plaque(galbe([(-.047, .034), (-.004, .010), (-.013, -.014), (-.022, -.044), (-.028, -.0635), (-.042, -.0715), (-.0585, -.0655), (-.0535, -.034), (-.0465, .004)], 2, [1, 8]), .029, rond=.0100, pas=3, couleur='#3b2416', genre=BOIS); b = tour([(0, -.0205), (.0155, -.0205), (.0188, -.0175), (.0190, .0165), (.0175, .0205), (0, .0205)], 36, 'z', **m); k = np.tile(np.arange(36) % 6, 6)[:len(b.v)]; w = (b.v[:, 2] > -.004) & (np.hypot(b.v[:, 0], b.v[:, 1]) > .015); b.v[:, :2] *= np.where(w & (k == 0), .80, np.where(w & ((k == 1) | (k == 5)), .90, 1.))[:, None]
    ga = tige([(0, .006, .032), (0, -.012, .031), (0, -.0230, .018), (0, -.0225, .002), (0, -.010, -.008)], .0024, 9, **m); de = tige([(0, .004, .012), (0, -.007, .013), (0, -.0150, .008)], .0021, 7, **m); ch = plaque([(-.050, .048), (-.064, .062), (-.060, .068), (-.044, .060), (-.038, .050)], .0065, rond=.0015, **m); return unir(c, canon, cote, vis, g, b.va(0, .0320, .016), ga, de, ch, tour([(.0052, 0), (.0052, .002), (0, .003)], 12, 'x', **m).va(.0100, .034, -.030), tube([(.006 * cos(a), -.077 + .006 * sin(a), -.044) for a in np.linspace(0, 2 * pi, 17)[:-1]], .0012, 6, ferme=True, **m))

@objet
def casque():
    """Casque anglais, « l'assiette ». Origine : au centre de la tête."""
    return unir(tour(galbe([(.1495, .0195), (.1515, .0200), (.1525, .0225), (.1505, .0250), (.1330, .0305), (.1165, .0365), (.1070, .0450), (.1030, .0600), (.0990, .0830), (.0850, .1080), (.0560, .1255), (.0240, .1335), (0, .1350)], 2, [0, 3]), 44, couleur=OLIVE, genre=METAL).mesure(1, 1, 1.12), tour(galbe([(0, .1300), (.05, .1210), (.08, .1040), (.095, .0780), (.099, .0520), (.110, .0340), (.1485, .0190)], 2), 36, couleur='#2b2a22', genre=CUIR).mesure(1, 1, 1.12)).salit(.3, 22)

def casque_leger():
    """Le même casque pour les foules : un dessus net, un dessous, et rien entre les deux."""
    return unir(tour([(.151, .021), (.115, .036), (.103, .058), (.092, .096), (.056, .126), (0, .135)], 14, couleur=OLIVE, genre=METAL).mesure(1, 1, 1.12), tour([(.090, .062), (.110, .032), (.150, .019)], 14, couleur='#2b2a22', genre=CUIR).mesure(1, 1, 1.12)).salit(.3, 22)

@objet
def corde():
    """Un rouleau de corde de puits."""
    a = np.linspace(0, 2 * pi * 7, 230); r = .15 + .012 * sin(a * .37); return tube(np.stack([cos(a) * r, .012 + .010 * a / 6.28 + .004 * sin(a * 3), sin(a) * r], 1), .0085, 8, couleur='#a98652', genre=LAINE).salit(.4, 90)

@objet
def baton():
    h = np.random.RandomState(7); y = np.linspace(0, 1.5, 11); return tige(np.stack([.006 * sin(y * 3.1) + .003 * h.randn(11), y, .005 * sin(y * 4.3 + 1) + .003 * h.randn(11)], 1), np.interp(y, [0, .5, 1, 1.5], [.017, .015, .014, .011]) + .0010 * h.randn(11), 12, 2, couleur='#5b4028', genre=BOIS)

@objet
def tapis():
    """Un tapis boukhara de Lahore : le dessin est dans le shader (genre TAPIS), les franges sont ici."""
    X, Z = np.linspace(-.6, .6, 17), np.linspace(-.9, .9, 25); y = lambda x, z: .008 + .0035 * sin(x * 9 + z * 4) + .0025 * sin(z * 7 - x * 3); n, m = len(X), len(Z); v = [[x, y(x, z), z] for z in Z for x in X]; f = [[a * n + b, (a + 1) * n + b, (a + 1) * n + b + 1, a * n + b + 1] for a in range(m - 1) for b in range(n - 1)]
    bord = [a * n for a in range(m)] + [(m - 1) * n + b for b in range(1, n)] + [a * n + n - 1 for a in range(m - 2, -1, -1)] + [b for b in range(n - 2, 0, -1)]; o = len(v); v += [[v[i][0] * 1.004, .0005, v[i][2] * 1.003] for i in bord]; k = len(bord); f += [[bord[i], o + i, o + (i + 1) % k, bord[(i + 1) % k]][::-1] for i in range(k)]; t = Forme(v, f, '#7c1f1c', TAPIS); h = np.random.RandomState(3); fr = []
    for s in (1, -1):
        for x in np.linspace(-.592, .592, 66): L = .050 + .016 * h.rand(); d = .010 * h.randn(); fr.append(Forme([[x - .0062, y(x, s * .9) - .001, s * .899], [x + .0062, y(x, s * .9) - .001, s * .899], [x + .0050 + d * .5, .0050, s * (.899 + L * .5)], [x - .0050 + d * .5, .0050, s * (.899 + L * .5)], [x + d, .0015, s * (.899 + L)]], [q[::s] for q in ([0, 3, 2, 1], [3, 4, 2])], '#d9cba4', LAINE)); fr[-1].c *= .80 + .35 * h.rand()
    return unir(t, fr)

def cuire(nom, f, dossier, sol=False):
    p = f.piece(nom); ombres([p], 40, .12); p.ao = .2 + .8 * p.ao; r = assembler([p]); r['W'] = np.zeros((len(r['v']), 4)); return r
def ligne(nom, r):
    import tempfile
    with tempfile.TemporaryDirectory() as t: empaqueter(nom, r, None, t); return open(f'{t}/{nom}.js').read()
if __name__ == '__main__':
    d = sys.argv[1]; v = sys.argv[2:] or list(O); s = ''.join(ligne(n, cuire(n, O[n](), d)) for n in v); open(f'{d}/objets.js', 'w').write(s); print('objets', len(s) // 1024, 'Ko')
