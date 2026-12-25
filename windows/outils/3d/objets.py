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
    n, L = 30, .82; V, F, C = [], [], []
    for i in range(n + 1):
        t = i / n; z = .075 + L * t; y = .115 * t ** 2.1; l = .034 * (1 - .18 * t) * (1 if t < .86 else max(0., 1 - ((t - .86) / .14) ** 1.7) + .02); e = .0060 * (1 - .55 * t); dy = .23 * t ** 1.1; a = np.arctan(dy); c, s = cos(a), sin(a)
        # section : dos plat, gouttière, tranchant
        for u, h in ((0, .5), (.10, 1), (.35, .62), (.62, .80), (1, .03), (.62, -.80), (.35, -.62), (.10, -1), (0, -.5)): V.append([h * e / 2, y - u * l * c + 0, z + u * l * s * .55]); C.append(hx(ACIER) * (1.12 if u > .8 else .86 if .2 < u < .5 else 1))
    K = 9
    for i in range(n):
        for k in range(K): F.append([i * K + k, i * K + (k + 1) % K, (i + 1) * K + (k + 1) % K, (i + 1) * K + k])
    lame = Forme(V, F, genre=METAL); lame.c = np.array(C); lame.va(0, .012, 0)
    garde = plaque([(-.008, -.062), (-.010, -.030), (-.016, 0), (-.010, .030), (-.008, .062), (.008, .062), (.012, .030), (.026, .008), (.026, -.008), (.012, -.030), (.008, -.062)], .012, rond=.003, couleur=OR, genre=METAL).va(0, 0, .062)
    boules = [tour([(0, -.008), (.007, -.005), (.0095, 0), (.007, .005), (0, .008)], 10, couleur=OR, genre=METAL).va(0, y, .062) for y in (-.064, .064)]
    arc = tube([(0, -.058, .060), (0, -.066, .03), (0, -.062, -.01), (0, -.042, -.044), (0, -.012, -.058)], [.0045, .005, .005, .0045, .004], 8, couleur=OR, genre=METAL)
    fusee = tour([(.010, -.050), (.0135, -.034), (.0165, -.004), (.0145, .026), (.0115, .052)], 14, 'z', couleur=CUIRB, genre=CUIR); fil = tube([(cos(a) * r, sin(a) * r, z) for a, r, z in ((k * .7, .0150 + .0018 * sin((z + .05) * 32), z) for k, z in enumerate(np.linspace(-.046, .050, 60)))], .0011, 5, couleur=OR, genre=METAL)
    disque = tour([(0, -.064), (.020, -.062), (.031, -.056), (.033, -.052), (.020, -.049), (.009, -.046)], 22, 'z', couleur=OR, genre=METAL); bouton = tour([(0, -.078), (.005, -.075), (.006, -.070), (.004, -.064), (.008, -.062)], 10, 'z', couleur=OR, genre=METAL)
    return unir(lame, garde, boules, arc, fusee, fil, disque, bouton)

@objet
def fourreau():
    n = 26; V, F = [], []; K = 10
    for i in range(n + 1):
        t = i / n; r = 1 - .28 * t
        for k in range(K): a = 2 * pi * k / K; V.append([cos(a) * .0085 * r, .012 + .115 * t ** 2.1 + sin(a) * .024 * r - .014, .84 * t])
    for i in range(n):
        for k in range(K): F.append([i * K + k, i * K + (k + 1) % K, (i + 1) * K + (k + 1) % K, (i + 1) * K + k])
    c = Forme(V, F, '#5a2017', CUIR); t = c.v[:, 2] / .84; b = (t < .07) | (t > .90) | (np.abs(t - .30) < .018); c.c[b] = hx(OR); c.g[b] = METAL; c.v[b] += (c.v[b] - np.column_stack([0 * t[b], .115 * t[b] ** 2.1, c.v[b][:, 2]])) * [.12, .06, 0]; bout = tour([(0, .858), (.008, .852), (.011, .842), (.009, .83)], 10, 'z', couleur=OR, genre=METAL).va(0, .112, 0); return unir(c, bout)

@objet
def fusil():
    """Lee-Enfield : les deux camps portaient le même."""
    crosse = plaque([(-.36, -.115), (-.355, .012), (-.20, .010), (-.08, .022), (-.035, .020), (-.02, .026), (.05, .030), (.62, .030), (.64, .020), (.62, -.002), (.10, -.010), (.05, -.016), (-.005, -.018), (-.035, -.030), (-.075, -.034), (-.16, -.050), (-.34, -.122)], .040, rond=.012, couleur=NOYER, genre=BOIS)
    p = [tube([(0, .028, .02), (0, .028, .775)], [.0125, .0085], 10, couleur=FER, genre=METAL), bloc(.034, .040, .20, couleur=FER, genre=METAL).va(0, .030, .02), tour([(.0155, .55), (.0175, .555), (.0175, .575), (.0155, .58)], 12, 'z', couleur=FER, genre=METAL).va(0, .020, 0), tour([(.0165, .735), (.0185, .74), (.0185, .765), (.010, .77)], 12, 'z', couleur=FER, genre=METAL).va(0, .022, 0),
         bloc(.026, .062, .072, couleur=FER, genre=METAL).tourne('x', -8).va(0, -.042, .052), bloc(.012, .012, .10, couleur=ACIER, genre=METAL).va(0, .052, -.02), tube([(-.012, .040, -.055), (-.034, .032, -.062), (-.044, .018, -.066)], [.005, .0045, .0045], 7, couleur=ACIER, genre=METAL), tour([(0, -.008), (.0075, -.004), (.0085, 0), (.0075, .004), (0, .008)], 9, couleur=ACIER, genre=METAL).va(-.046, .013, -.067),
         tube([(0, -.018, .010), (0, -.044, .004), (0, -.050, -.030), (0, -.034, -.055)], .0032, 6, couleur=FER, genre=METAL), tube([(0, -.018, -.022), (0, -.034, -.016)], .0026, 5, couleur=FER, genre=METAL), bloc(.022, .016, .036, couleur=FER, genre=METAL).va(0, .056, .10), bloc(.004, .018, .010, couleur=FER, genre=METAL).va(0, .048, .755), bloc(.042, .125, .008, couleur=LAITON, genre=METAL).va(0, -.052, -.358)]
    s = np.linspace(0, 1, 14); sg = np.array([(0, -.105 - .035 * sin(q * pi) + .100 * q, -.30 + .86 * q) for q in s]); K = 4; V = []; [V.extend([[x, y + dy, z] for x, dy in ((-.014, 0), (.014, 0), (.014, -.003), (-.014, -.003))]) for _, y, z in sg]; F = [[i * K + k, i * K + (k + 1) % K, (i + 1) * K + (k + 1) % K, (i + 1) * K + k] for i in range(13) for k in range(K)]; return unir(crosse, p, Forme(V, F, '#6d6644', TISSU))

@objet
def baionnette(): return unir(tube([(0, .008, .74), (0, .008, .80)], .010, 8, couleur=FER, genre=METAL), plaque([(.80, -.012), (.80, .020), (1.04, .018), (1.075, .004), (1.04, -.010)], .0055, rond=.002, couleur=ACIER, genre=METAL))

@objet
def mitrailleuse():
    """Vickers sur son trépied. L'origine est au pivot, à 0,42 m du sol."""
    man = tour([(.012, .92), (.024, .915), (.026, .87), (.020, .865), (.047, .85), (.052, .84), (.052, .14), (.046, .13)], 20, 'z', couleur=OLIVE, genre=METAL); an = [tour([(.052, z - .01), (.056, z - .006), (.056, z + .006), (.052, z + .01)], 20, 'z', couleur=OLIVE, genre=METAL) for z in np.linspace(.22, .78, 8)]
    corps = [bloc(.082, .135, .44, couleur='#3d4038', genre=METAL).va(0, -.012, -.09), bloc(.095, .030, .10, couleur=FER, genre=METAL).va(0, .062, .05), bloc(.13, .055, .075, couleur=FER, genre=METAL).va(0, .025, .06), tube([(0, .060, -.24), (0, .092, -.24), (0, .092, -.215)], .004, 6, couleur=FER, genre=METAL)]
    poig = [tube([(s * .045, .045, -.31), (s * .048, .02, -.36), (s * .048, -.045, -.365), (s * .045, -.065, -.31)], .011, 8, couleur='#241a12', genre=BOIS) for s in (1, -1)] + [bloc(.11, .015, .02, couleur=FER, genre=METAL).va(0, .045, -.315)]
    sangle = [bloc(.075, .010, .020, couleur='#b89b5a', genre=TISSU).va(-.10 - .030 * k * (1 - k * .04), .030 - .0035 * k * k, .06).tourne('z', 0) for k in range(7)] + [tube([(-.13 - .03 * k, .036 - .0035 * k * k, .025), (-.13 - .03 * k, .036 - .0035 * k * k, .10)], [.006, .004], 6, couleur=LAITON, genre=METAL) for k in range(7)]
    caisse = unir(bloc(.12, .17, .26, couleur=OLIVE, genre=METAL).va(-.34, -.335, .05), tube([(-.34, -.25, -.02), (-.34, -.215, 0), (-.34, -.215, .10), (-.34, -.25, .12)], .005, 6, couleur=FER, genre=METAL))
    pied = [tour([(.045, -.10), (.052, -.09), (.052, -.075), (.030, -.07), (.030, -.05)], 14, couleur=OLIVE, genre=METAL)] + [tube([(0, -.085, 0), (x * .5, -.20, z * .5), (x, -.415, z)], [.021, .018, .016], 9, couleur=OLIVE, genre=METAL) for x, z in ((.36, .42), (-.36, .42), (0, -.66))] + [plaque([(-.05, -.03), (-.05, .03), (.05, .03), (.05, -.03)], .012, 'y', couleur=OLIVE, genre=METAL).va(x, -.415, z) for x, z in ((.36, .42), (-.36, .42), (0, -.66))]
    return unir(man, an, corps, poig, sangle, caisse, pied)

@objet
def lanterne():
    """Origine : l'anse, la lampe pend dessous. Le verre est à part (il brille)."""
    m = dict(couleur='#7b2f1e', genre=METAL); base = tour([(0, -.300), (.058, -.300), (.062, -.292), (.062, -.262), (.050, -.250), (.026, -.244), (.030, -.232), (.030, -.224), (0, -.224)], 20, **m); haut = tour([(.032, -.112), (.036, -.106), (.036, -.098), (.022, -.088), (.024, -.070), (.030, -.066), (.012, -.050), (0, -.048)], 18, **m)
    cage = [tube([(s * .056, -.262, 0), (s * .068, -.20, 0), (s * .064, -.12, 0), (s * .030, -.082, 0)], .0045, 7, **m) for s in (1, -1)]; fil = [tube([(.042 * cos(a), -.215 + 0 * a, .042 * sin(a)) for a in np.linspace(0, 2 * pi, 19)[:-1]], .0016, 5, ferme=True, couleur=FER, genre=METAL).va(0, y, 0) for y in (.02, .07)]
    anse = tube([(.064, -.13, 0), (.070, -.07, 0), (.045, -.015, 0), (0, 0, 0), (-.045, -.015, 0), (-.070, -.07, 0), (-.064, -.13, 0)], .0026, 6, couleur=FER, genre=METAL); return unir(base, haut, cage, fil, anse)

@objet
def verre(): return tour([(.026, -.226), (.036, -.205), (.043, -.180), (.040, -.150), (.030, -.115)], 18, couleur='#ffe2a8', genre=OEIL)

@objet
def cloche():
    """La cloche de la chèvre, qui finira au col. Origine : l'anneau. Haute de 11 cm : on l'agrandit pour les gros plans."""
    b = dict(couleur='#b9863a', genre=METAL); c = tour([(.030, -.110), (.047, -.112), (.050, -.106), (.044, -.092), (.036, -.066), (.031, -.040), (.027, -.026), (.014, -.018), (0, -.016)], 26, **b); dedans = tour([(0, -.024), (.024, -.032), (.032, -.066), (.040, -.094), (.044, -.108)], 20, couleur='#5a3c18', genre=METAL); dedans.f = [q[::-1] for q in dedans.f]
    f = [tour([(r, y - .0016), (r + .0022, y), (r, y + .0016)], 26, **b) for r, y in ((.0375, -.070), (.0325, -.046))]; an = tube([(.013 * cos(a), -.008 + .013 * sin(a), 0) for a in np.linspace(0, 2 * pi, 15)[:-1]], .0038, 7, ferme=True, **b); return unir(c, dedans, f, an).salit(.35, 60)

@objet
def battant(): return unir(tube([(0, -.022, 0), (0, -.092, 0)], .0026, 6, couleur=FER, genre=METAL), tour([(0, -.112), (.008, -.108), (.010, -.100), (.007, -.092), (0, -.088)], 10, couleur=FER, genre=METAL))

@objet
def theiere():
    b = dict(couleur='#3f6f9a', genre=METAL); c = tour([(0, 0), (.066, 0), (.082, .014), (.092, .045), (.086, .082), (.060, .108), (.050, .112)], 26, **b); couv = tour([(.050, .110), (.046, .122), (.024, .132), (.010, .136), (.013, .146), (.008, .154), (0, .156)], 20, **b); bec = tube([(0, .045, .080), (0, .066, .118), (0, .098, .140), (0, .118, .158)], [.020, .014, .010, .009], 10, bouts=False, **b)
    an = tube([(0, .100, -.055), (0, .150, -.075), (0, .172, -.020), (0, .172, .025), (0, .148, .068), (0, .104, .052)], .0052, 8, couleur='#1d1a18', genre=METAL); o = unir(c, couv, bec); d = bruit(o.v, 60); o.c = o.c * (.8 + .35 * d)[:, None]; o.c[d > .80] = hx('#20160f'); return unir(o, an)

@objet
def tasse(): return tour([(0, .004), (.017, .004), (.019, 0), (.021, .001), (.022, .008), (.032, .026), (.037, .048), (.0375, .050), (.0355, .049), (.030, .027), (.020, .011), (0, .009)], 22, couleur='#e9e2d0', genre=OEIL)

@objet
def grenade():
    p = [(0, -.046), (.012, -.045), (.020, -.040)]
    for k in range(6): y = -.034 + k * .0125; r = .0305 - .0011 * (k - 2.3) ** 2; p += [(r - .003, y), (r, y + .003), (r, y + .0085), (r - .003, y + .0115)]
    p += [(.014, .044), (.012, .056), (0, .057)]; return unir(tour(p, 16, couleur='#3c4036', genre=METAL), tube([(.010, .056, 0), (.020, .050, 0), (.033, .026, 0), (.036, -.012, 0)], .0036, 6, couleur=FER, genre=METAL), tube([(-.016 + .009 * cos(a), .052 + .009 * sin(a), 0) for a in np.linspace(0, 2 * pi, 13)[:-1]], .0014, 5, ferme=True, couleur=ACIER, genre=METAL))

@objet
def pistolet():
    c = plaque([(-.050, .030), (-.042, .052), (.030, .052), (.042, .046), (.165, .046), (.165, .026), (.045, .022), (.030, .002), (.004, .004)], .020, rond=.004, couleur=FER, genre=METAL); g = plaque([(-.050, .030), (.004, .010), (-.012, -.055), (-.022, -.068), (-.052, -.066), (-.050, -.040)], .028, rond=.007, couleur='#3b2416', genre=BOIS); b = tour([(0, -.020), (.017, -.020), (.019, -.016), (.019, .016), (.017, .020), (0, .020)], 12, 'z', couleur=FER, genre=METAL).va(0, .032, .016); return unir(c, g, b, tube([(0, .006, .030), (0, -.020, .024), (0, -.022, .002), (0, -.004, -.010)], .0026, 6, couleur=FER, genre=METAL))

@objet
def casque():
    """Casque anglais, « l'assiette ». Origine : au centre de la tête."""
    return unir(tour([(.150, .020), (.152, .024), (.115, .036), (.104, .052), (.100, .080), (.085, .108), (.055, .126), (.022, .134), (0, .135)], 28, couleur=OLIVE, genre=METAL).mesure(1, 1, 1.12), tour([(0, .130), (.05, .121), (.08, .104), (.095, .078), (.099, .052), (.110, .034), (.148, .019)], 24, couleur='#2b2a22', genre=CUIR).mesure(1, 1, 1.12)).salit(.3, 22)

def casque_leger():
    """Le même casque pour les foules : un dessus net, un dessous, et rien entre les deux."""
    return unir(tour([(.151, .021), (.115, .036), (.103, .058), (.092, .096), (.056, .126), (0, .135)], 14, couleur=OLIVE, genre=METAL).mesure(1, 1, 1.12), tour([(.090, .062), (.110, .032), (.150, .019)], 14, couleur='#2b2a22', genre=CUIR).mesure(1, 1, 1.12)).salit(.3, 22)

@objet
def corde():
    """Un rouleau de corde de puits."""
    a = np.linspace(0, 2 * pi * 7, 190); r = .15 + .012 * sin(a * .37); return tube(np.stack([cos(a) * r, .012 + .010 * a / 6.28 + .004 * sin(a * 3), sin(a) * r], 1), .0085, 6, couleur='#a98652', genre=LAINE).salit(.4, 90)

@objet
def baton(): return tube([(0, 0, 0), (.012, .5, .008), (-.006, 1.0, .004), (.008, 1.5, -.008)], [.017, .015, .014, .011], 7, couleur='#5b4028', genre=BOIS)

@objet
def tapis(): v = [[x, .006 + .004 * sin(x * 9 + z * 4), z] for z in np.linspace(-.9, .9, 19) for x in np.linspace(-.6, .6, 13)]; f = [[a * 13 + b, (a + 1) * 13 + b, (a + 1) * 13 + b + 1, a * 13 + b + 1] for a in range(18) for b in range(12)]; t = Forme(v, f, '#7c1f1c', LAINE); X, Z = np.abs(t.v[:, 0]), np.abs(t.v[:, 2]); t.c[(X > .52) | (Z > .82)] = hx('#d8b25a'); t.c[((X < .46) & (X > .40)) | ((Z < .76) & (Z > .70) & (X < .46))] = hx('#1d3a57'); return t

def cuire(nom, f, dossier, sol=False):
    p = f.piece(nom); ombres([p], 40, .12); p.ao = .2 + .8 * p.ao; r = assembler([p]); r['W'] = np.zeros((len(r['v']), 4)); return r
def ligne(nom, r):
    import tempfile
    with tempfile.TemporaryDirectory() as t: empaqueter(nom, r, None, t); return open(f'{t}/{nom}.js').read()
if __name__ == '__main__':
    d = sys.argv[1]; v = sys.argv[2:] or list(O); s = ''.join(ligne(n, cuire(n, O[n](), d)) for n in v); open(f'{d}/objets.js', 'w').write(s); print('objets', len(s) // 1024, 'Ko')
