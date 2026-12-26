"""La musique de la bande-annonce : le thème d'Arham et le motif de Kale, écrits au temps près pour ce montage.
120 à la noire, donc un temps = 0,5 s : l'instant t de l'image est le temps 2t de la partition.     SOURCES=… BANQUE=….sf2 python partition.py <sortie.wav>"""
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'son'))
from musique import *
from scipy.ndimage import uniform_filter1d
from scipy.signal import fftconvolve

SANS = lambda s: s.replace('~', '').replace('^', '')
grave = lambda F, k=1: [f[:-1] + str(int(f[-1]) - k) for f in F]


class Longue(Piece):
    """Une pièce longue : chaque partie n'est jouée que là où elle existe, puis posée à sa place."""
    def rendre(s):
        N = int(s.duree * SR); marge = int(6 * SR); G = np.zeros((2, N + marge)); W = np.zeros_like(G); avant = .5

        def jouer(q):
            i, p = q; d = p['l'] if p['k'] == 'midi' else len(p['motif']) * p['pas']; c = Piece(s.nom, s.bpm, d + avant + (0 if p['k'] == 'midi' else 6), s.q); r = dict(p, t=avant); return c._midi(r, tmp, i) if p['k'] == 'midi' else c._perc(r, i)
        with tempfile.TemporaryDirectory() as tmp, ThreadPoolExecutor(3) as ex:
            for p, (x, cote) in zip(s.L, ex.map(jouer, enumerate(s.L))):
                i = int(s.sec(p['t'] - avant) * SR); x = x[max(0, -i):]; cote = cote[max(0, -i):] if cote is not None else None; i = max(0, i); x = x[:N + marge - i]; e = np.sqrt(uniform_filter1d(x ** 2, 4096).clip(0)[::2048]); act = e[e > e.max() * .12]; g = 10 ** (p['db'] / 20) / (np.sqrt((act ** 2).mean()) + 1e-9)
                f = lambda z: (lambda z: pb(z, p['coupe'], 1) if p.get('coupe') else z)(ph(z, p['bas']) if p.get('bas') else z)
                x = f(x) * g; c = f(cote[:len(x)]) * g if cote is not None else 0; a = (p['pan'] + 1) * np.pi / 4; n = len(x); w = p['eau']; G[0, i:i + n] += x * np.cos(a) * 1.41 + c; G[1, i:i + n] += x * np.sin(a) * 1.41 - c; W[0, i:i + n] += x * np.cos(a * .8 + .16) * 1.41 * w; W[1, i:i + n] += x * np.sin(a * .8 + .16) * 1.41 * w
        for k in (0, 1): G[k] += fftconvolve(ph(W[k], 140), salle()[k])[:G.shape[1]]
        G = np.stack([ph(G[k] + ph(G[k], 2600, 1) * (10 ** (s.F / 20) - 1), 32) for k in (0, 1)])[:, :N]; return G * (10 ** (-17.5 / 20) / np.sqrt((G ** 2).mean()))


def annonce():
    p = Longue('annonce', 120, 346, 2.5, 2.)
    # ── I. L'échiquier (0-36) : une cithare, un bourdon, et trois coups
    p.joue('51:49', 'D1+D2/14 D1+D2/6', t=2, db=-29, eau=.4, exp=[(0, 0), (6, 50), (13.8, 104), (14.2, 60), (19, 112), (19.8, 0)])
    p.joue('0:107', 'D4/2 ^Eb4/1 ~A4/3 | ./1 ^Bb4/1.5 ~A4/.5 ~F4/3', t=3, db=-26, solo=True, eau=.75, pan=-.2, v=80, coupe=4600); p.joue('21:44', 'A5+Bb5/19.6', t=2, db=-41, eau=.6, exp=[(0, 0), (9, 36), (13, 70), (14.2, 40), (19.4, 112), (19.6, 0)], pan=.3)
    p.joue('0:42', './1 D3/3 ~Eb3/1.8', t=16, db=-28, solo=True, eau=.6, pan=.22, exp=[(1, 20), (4, 90), (5.8, 116)])
    p.frappe(GRAND, 'B...........B.B.B.B...', t=16, pas=.5, db=-17, eau=.5)
    p.joue('17:61', 'D3+A3/.45! ./.55 D3+A3/.45! ./.55 Eb3+Bb3/.45! ./.55 D3+A3+D4/2.4!', t=22, db=-20, eau=.55, v=110, exp=[(0, 116), (3.4, 120), (5.4, 0)]); p.joue('20:48', "D5+A5/.4! ./.6 F5+D6/.4! ./.6 G5+Eb6/.4! ./.6 A5+D6/1.6!", t=22, db=-24, eau=.5, v=112, pan=-.3); p.joue('50:48', 'D2/.5! ./.5 D2/.5! ./.5 Eb2/.5! ./.5 D2/1.6!', t=22, db=-22, eau=.4, v=112, pan=.3)
    p.joue('51:49', 'D1+D2/9', t=26.5, db=-33, eau=.4, exp=[(0, 0), (3, 70), (8, 40), (9, 0)]); p.joue('0:107', "D4/1.5 ^Eb4/.5 ~D4/3 | A3/3", t=28, db=-29, solo=True, eau=.8, pan=-.2, v=66, coupe=4200)
    # ── II. La légende (36-76) : le thème naît au violoncelle, puis tout l'orchestre apprend à tenir
    H = ['D4 F4 A4', 'D4 F4 A4', 'D4 F4 Bb4', 'C#4 E4 A4', 'D4 F4 A4', 'D4 G4 Bb4', 'C#4 E4 A4', 'D4 F4 A4']
    p.joue('17:42', THEME, t=36, tr=-12, db=-22, solo=True, pan=.14, eau=.5, exp=[(0, 60), (6, 96), (12, 112), (16, 100), (24, 118), (30, 90), (32, 30)]); p.joue('31:49', accords(H), t=36, db=-29, eau=.6, exp=[(0, 14), (8, 60), (16, 76), (26, 108), (32, 70)]); p.joue('51:49', 'D2/8 Bb1/4 A1/4 D2/4 G1/4 A1/4 D2/8', t=36, db=-28, exp=[(0, 10), (16, 74), (28, 112), (32, 80), (38.6, 0)], eau=.35)
    p.joue(104, 'D3/1 A3 D4/2 | ./4 | D3/1 A3 F4/2 | E4/1 A3 E3/2', t=36, db=-32, eau=.55, pan=-.35, v=70)
    F = ['D3', 'G2', 'A2', 'D3']; p.joue('40:48', ostinato(F), t=52, db=-25, v=84, pan=.28, eau=.25); p.joue('50:48', ostinato(grave(F), (0, 0, 0, 0), 1., (0, 2)), t=52, db=-26, v=88, pan=.35, eau=.2)
    p.joue('17:60', SANS("F4/1.5 G4/.5 A4/2 | Bb4/1 A4/.5 G4 D4/2 | E4/1 F4/.5 E4 C#4/2 | D4/6"), t=52, db=-23, eau=.5, pan=.3, exp=[(0, 60), (8, 104), (14, 116), (18, 60), (22, 0)]); p.joue('21:49', SANS("F5/1.5 G5/.5 A5/2 | Bb5/1 A5/.5 G5 D5/2 | E5/1 F5/.5 E5 C#5/2 | D5/6"), t=52, db=-25, eau=.5, pan=-.3, exp=[(0, 40), (8, 96), (14, 116), (18, 70), (22, 0)])
    p.frappe(TABLA, 'd.tkn.tkd.tkn.tk' * 4, t=52, db=-26, pan=-.2, eau=.25); p.frappe(GRAND, 'B.....' 'B.....' 'B.....' 'B...' 'B...' 'B.B.B.' 'B', t=52, pas=.5, db=-20, eau=.4)
    p.joue('31:49', 'D4+A4/7', t=68, db=-33, eau=.6, exp=[(0, 70), (3, 50), (7, 90)]); p.frappe(CYMB, 'w', t=75 - 4, db=-31, eau=.4); p.frappe(GRAND, 'B', t=75, db=-18, eau=.5)
    # ── la conscience (76-103) : une caisse claire, des cordes qui grondent, un bois qui casse, et plus rien
    p.frappe(CAISSE, 'c..cc..cc.cc' 'c..cc.cccccc' 'cccccccccccc', t=76, pas=.25, db=-29, eau=.3, pan=.15, monte=(.5, 1.)); p.joue('41:44', 'D2+A2/4 D2+Eb3/5', t=76, db=-28, eau=.4, exp=[(0, 30), (4, 74), (8.6, 118), (9, 0)]); p.joue('21:44', 'D5+Eb5/9', t=76, db=-37, eau=.5, pan=-.3, exp=[(0, 0), (4, 50), (8.6, 116), (9, 0)])
    p.frappe(GRAND, 'B', t=86, db=-16, eau=.6); p.joue('17:60', 'D3+A3+F#4/4', t=92.6, db=-31, eau=.75, exp=[(0, 10), (1.2, 88), (4, 0)], pan=.2); p.joue('31:49', 'D3+A3+D4+F#4/4', t=92.6, db=-33, eau=.7, exp=[(0, 10), (1.4, 84), (4, 0)])
    p.joue('0:107', "./.5 D4/1.5 ^Eb4/.5 ~A4/2 | ^Bb4/1 ~A4/.5 ~F4/1.5 | D4/1!", t=94.5, db=-26, solo=True, eau=.7, pan=-.2, v=82, coupe=4800); p.joue('0:45', 'D2/2 A1/2 D2/2 Eb2/2 D2/1', t=94, db=-29, eau=.4, pan=.2); p.joue('41:49', 'D2/8.6', t=94, db=-32, exp=[(0, 10), (5, 80), (8.6, 0)], eau=.4)
    # ── III. L'amour, l'ami (103-120), puis le crayon (120-140)
    arp = lambda a, b, c, d: f"{a}/.5 {b} {c} {d} {c} {b} {c} {b}"; p.joue(24, ' '.join(arp(*h) for h in (('D3', 'A3', 'D4', 'F#4'), ('G2', 'D3', 'B3', 'D4'), ('B2', 'F#3', 'D4', 'F#4'), ('A2', 'E3', 'C#4', 'E4'))), t=104, db=-25, pan=.25, eau=.45, v=68, humain=.016)
    p.joue('17:73', "A4/1.5 ^B4/.5 D5/2 | E5/1 ^F#5/.5 E5 ~D5/2 | B4/1 D5 ~E5/1.5 D5/.5 | ^F#5/1 ~E5/1 ~A4/1.8", t=104, db=-24, solo=True, pan=-.15, eau=.6, exp=[(0, 60), (5, 96), (10, 108), (16, 40)]); p.joue('31:49', accords(['D4 F#4 A4', 'D4 G4 B4', 'D4 F#4 B4', 'C#4 E4 A4']), t=104, db=-31, eau=.6, exp=[(0, 10), (6, 66), (13, 90), (16, 10)])
    p.joue('41:44', 'D2+Eb2/6', t=120, db=-28, eau=.4, exp=[(0, 10), (3, 60), (5.9, 122), (6, 0)]); p.joue('20:44', ' '.join(f'{n}/.125' for n in 'A6 G#6 G6 F#6 F6 E6 Eb6 D6 C#6 C6 B5 Bb5 A5 G#5 G5 F#5'.split()), t=124, db=-28, eau=.5, pan=-.2, v=90); p.frappe(CYMB, 'w', t=126 - 4, db=-29, eau=.4)
    p.frappe(GRAND, 'B.....' 'B...' 'B...' 'B...' 'B.B.' 'B', t=126, pas=.5, db=-16, eau=.5); p.frappe(CYMB, 'g', t=126, db=-26, eau=.5)
    p.joue('17:61', 'D3+Eb3+A3/3! D3+Eb3/2! C3+C#3/2! Bb2+B2/2! A2+Bb2/2!', t=126, db=-20, eau=.5, v=108, exp=[(0, 122), (2.6, 60), (3, 118), (11, 124)]); p.joue('50:48', 'D2+Eb2/3! D2+Eb2/2! C2+C#2/2! Bb1+B1/2! A1+Bb1/2!', t=126, db=-21, eau=.35, v=112); p.joue('17:52', 'D4+Eb4+A4/3 C4+D4+Ab4/4 Bb3+C#4+G4/4', t=126, db=-26, eau=.7, exp=[(0, 120), (3, 70), (10.8, 122), (11, 0)])
    p.frappe(GRAND, 'B', t=137, db=-14, eau=.6); p.frappe(CYMB, 'g', t=137, db=-25, eau=.6); p.joue('17:58', 'D2/2.6!', t=137, db=-22, eau=.5, v=112, exp=[(0, 122), (2.6, 0)])
    # ── ce qui reste (140-160) : un violon seul
    p.joue('18:40', "A4/1 ~D5/3 | F5/1.5 ^E5/.5 ~D5/2 | ~Bb4/2 ~A4/2 | D5/1 ~F5 ~Bb5/2 | ^A5/2.5 G5/.5 ~E5/1", t=140, db=-22, solo=True, pan=-.12, eau=.6, exp=[(0, 40), (4, 96), (8, 104), (12, 80), (16, 118), (20, 30)]); p.joue('31:49', accords(['D4 G4 Bb4', 'D4 F4 A4', 'D4 G4 Bb4', 'D4 F4 Bb4', 'C#4 E4 A4']), t=140, db=-30, eau=.6, exp=[(0, 10), (6, 70), (12, 74), (17, 104), (20, 20)]); p.joue('51:49', 'G1/4 D2/4 G1/4 Bb1/4 A1/4', t=140, db=-30, eau=.35, exp=[(0, 10), (12, 70), (17, 96), (20, 30)])
    # ── IV. « Vous êtes huit » (160-172) : le cœur, et l'air qui se tend
    p.joue('51:49', 'D1+D2/11.4', t=160, db=-31, eau=.3, exp=[(0, 30), (6, 54), (11.2, 122), (11.4, 0)]); p.joue('0:45', '(D3/.5? ./.5 D3/.5? ./2.5)*2 D3/.5 ./.5 D3/.5 ./.5 D3/.5 D3/.5 D3/.4', t=160, db=-27, eau=.3, pan=.1); p.joue('21:44', 'A5+Bb5/8 A5+Bb5+C#6/3.4', t=160, db=-34, eau=.5, pan=-.25, exp=[(0, 0), (5, 40), (8, 76), (11.3, 126), (11.4, 0)]); p.frappe(CYMB, 'w', t=171.5 - 4.1, db=-28, eau=.3)
    # ── la guerre (172-200) : sept mesures, et la huitième refusée
    F = ['D3', 'D3', 'Bb2', 'A2', 'D3', 'G2', 'A2']; t0 = 172; S = SANS("D5/2 A4/1 D5 | F5/1.5 E5/.5 D5/2 | D5/1 F5 Bb5/2 | A5/2.5 G5/.5 E5/1 | F5/1.5 G5/.5 A5/2 | Bb5/1 A5/.5 G5 D5/2 | E5/1 F5/.5 E5 C#5/1.8")
    p.joue('40:48', ostinato(F), t=t0, db=-22, v=98, pan=.28, eau=.2); p.joue('50:48', ostinato(grave(F), (0, 0, 0, 0), 1., (0, 2)), t=t0, db=-22, v=104, pan=.35, eau=.18); p.joue('30:48', ostinato(grave(F, -1), (0, 7, 12, 7) * 4, .25, (0, 6, 12)), t=t0, db=-26, v=88, pan=.1, eau=.25)
    p.joue('21:48', S, t=t0, db=-20, v=114, pan=-.35, eau=.4, exp=[(0, 100), (12, 122), (27.6, 127)]); p.joue('17:60', S, t=t0, tr=-12, db=-20, pan=.3, eau=.45, exp=[(0, 100), (12, 120), (27.6, 127)]); p.joue('17:111', "D5/1 ~F5 ~Bb5/2 | ^A5/2.5 G5/.5 E5/1 | F5/1.5 ^G5/.5 ~A5/2 | Bb5/1 A5/.5 G5 ~D5/2 | E5/1 ^F5/.5 E5 ~C#5/1.8", t=t0 + 8, db=-24, solo=True, pan=-.1, eau=.5, exp=[(0, 90), (8, 112), (19.6, 124)])
    p.joue('17:61', 'D3+A3+D4/1.5! ./2.5 D3+A3+D4/1.5! ./2.5 Bb2+F3+D4/1.5! ./2.5 A2+E3+C#4/1.5! ./2.5 D3+A3+D4/1! ./1 D3+A3+D4/1! ./1 G2+D3+Bb3/1! ./1 G2+D3+Bb3/1! ./1 A2+E3+C#4/1! A2+E3+C#4 A3+C#4+E4 A3+C#4+G4/.8', t=t0, db=-20, eau=.45, v=108); p.joue('17:52', accords(['D4 F4 A4', 'D4 F4 A4', 'D4 F4 Bb4', 'C#4 E4 A4', 'F4 A4 D5', 'G4 Bb4 D5']) + ' E4+A4+C#5/3.8', t=t0, db=-23, eau=.6, exp=[(0, 90), (12, 110), (27.8, 127)])
    g = 'B..m..B...m.B.m.'; p.frappe(GRAND, 'B...m...B.m.m.m.' + g + 'B..m..B.B.m.m.m.' + 'B.....B.B.m.B.BB' + g + 'B..m..B.oooom.BB' + 'BbBbBbBbBBBBBBB.', t=t0, db=-15, eau=.3, largeur=.2); a, b = 'd.tkd.tkn.tkd.tk', 'd.tkn.sknktkd.tk'; p.frappe(TABLA, (a + b) * 3 + 'DtkntkDtkntkDtk.', t=t0, db=-20, pan=-.22, eau=.18); p.frappe(CAISSE, '....e..i....e.ii' * 3 + 'cccccccccccccccc' + '....e..i....e.ii' * 2 + 'ccccccccccccccc.', t=t0, db=-22, pan=.22, eau=.28)
    for t in (172, 188): p.frappe(CYMB, 'x', t=t, db=-24, eau=.4)
    p.frappe(CYMB, 'w', t=200 - 4.1, db=-25, eau=.4); p.frappe(CYMB, 'g', t=172, db=-26, eau=.5)
    # ── « Combien ? — Un. » (200-214)
    p.joue('51:49', 'D1+D2/10.8', t=200, db=-33, eau=.4, exp=[(0, 60), (4, 40), (10.6, 84), (10.8, 0)]); p.joue('21:44', 'A5/10.8', t=200, db=-41, eau=.6, exp=[(0, 0), (6, 60), (10.8, 90)]); p.frappe(GRAND, 'B', t=211, db=-14, eau=.6); p.frappe(CYMB, 'g', t=211, db=-25, eau=.6); p.joue('17:58', 'D2/2.8!', t=211, db=-22, eau=.5, v=112, exp=[(0, 122), (2.8, 0)])
    # ── V. Les fils (214-260) : la même figure qui tourne, de plus en plus serrée
    p.joue('0:45', "(D3/.5 A3? Eb3? D3 A2? D3? Eb3 D3?)*4 (D3/.5 Bb3? Eb3? D3 A2? D3? Eb3 D3?)*1", t=215, db=-29, eau=.35, pan=.2, v=74); p.joue('51:49', 'D1+D2/20.6', t=214, db=-31, eau=.35, exp=[(0, 0), (8, 60), (20, 116), (20.6, 0)]); p.joue('0:107', "./2 ^Eb4/1 ~D4/4 | ./2 A4/1 ^Bb4/1 ~A4/4", t=215, db=-29, solo=True, eau=.75, pan=-.25, v=74, coupe=4400); p.joue('21:44', 'D5+Eb5/8 A5+Bb5/5', t=222, db=-36, eau=.5, exp=[(0, 0), (8, 70), (12.8, 122), (13, 0)], pan=-.3)
    p.frappe(GRAND, 'B', t=235, db=-14, eau=.6); p.frappe(CYMB, 'g', t=235, db=-24, eau=.6); p.joue('17:58', 'D2/2.8!', t=235, db=-22, eau=.5, v=112, exp=[(0, 122), (2.8, 0)]); p.joue('17:52', 'D4+Eb4+A4/3', t=235, db=-27, eau=.8, exp=[(0, 116), (3, 0)])
    p.joue('0:107', "D4/.5 Eb4? A4? D5 A4? Eb4? D4/1 | D4/.5 Eb4? A4? Eb5 A4? Eb4? D4/1", t=238, db=-28, eau=.7, pan=-.25, v=76, coupe=5000); p.joue('41:44', 'D2+A2/4 D2+A2/4 D2+Bb2/4', t=238, db=-29, eau=.4, exp=[(0, 20), (6, 76), (11.8, 60), (12, 0)])
    p.joue('17:60', 'D4/2 A3/1 D4 | F4/3', t=243.5, db=-26, eau=.6, pan=.25, exp=[(0, 40), (4, 100), (7, 10)]); p.joue('0:107', "D4/1.5 ^Eb4/.5 ~A4/2.5 | ^Bb4/1 ~A4/.5 ~F4/1.5 D4/1.5!", t=250.5, db=-25, solo=True, eau=.7, pan=-.2, v=84, coupe=5000); p.joue('0:42', "D3/2 ~Eb3/2 ~F3/2 ~A3/3", t=250.5, db=-27, solo=True, eau=.55, pan=.2, exp=[(0, 20), (6, 100), (9, 0)]); p.joue('45:44', 'D5+Eb5/3 F5+Gb5/3 A5+Bb5/2.4', t=250.5, db=-36, eau=.55, exp=[(0, 0), (8, 118), (8.4, 0)])
    # ── VI. « Tant que ça sonne, on tient » (260-271) : la chaleur revient, sous les pas
    p.joue('31:49', 'F3+A3+C4/4 F3+A3+D4/4 G3+Bb3+D4/3', t=260, db=-28, eau=.6, exp=[(0, 14), (6, 84), (10.8, 120), (11, 0)]); p.joue('17:42', "F4/2 C4/1 ~F4 | A4/1.5 ^G4/.5 ~F4/2 | G4/1 A4 ~Bb4/1", t=260, db=-23, solo=True, pan=.14, eau=.5, exp=[(0, 60), (6, 104), (11, 120)]); p.joue('51:49', 'F1+F2/4 D2/4 G1+G2/3', t=260, db=-29, eau=.35, exp=[(0, 20), (10.8, 118), (11, 0)]); p.frappe(CAISSE, 'c..cc.cc' * 5 + 'cccc', t=260, db=-30, eau=.3, pan=.15, monte=(.25, 1.)); p.frappe(CYMB, 'w', t=271.2 - 4.1, db=-28, eau=.3)
    # ── la dernière nuit (272-296) : cinq mesures d'assaut, puis un accord de lumière sur le drapeau
    F = ['Bb2', 'C3', 'Bb2', 'G2', 'A2']; t0 = 272; X = "D5/1 F5/3 | E5/1 G5/3 | D6/2 C6/.5 Bb5 A5/1 | Bb5/1.5 A5/.5 G5/2 | F5/1 E5/.5 D5 E5/1 C#5"
    p.joue('40:48', ostinato(F), t=t0, db=-21, v=102, pan=.28, eau=.2); p.joue('50:48', ostinato(grave(F), (0, 0, 0, 0), 1., (0, 2)), t=t0, db=-21, v=108, pan=.35, eau=.18); p.joue('30:48', ostinato(grave(F, -1), (0, 7, 12, 7) * 4, .25, (0, 6, 12)), t=t0, db=-25, v=92, pan=.1, eau=.25)
    p.joue('21:48', X + ' | D5+F#5+A5+D6/4', t=t0, db=-19, v=118, pan=-.35, eau=.42, exp=[(0, 104), (10, 124), (20, 127), (24, 90)]); p.joue('26:48', X + ' | A4+D5/4', t=t0, tr=-12, db=-23, v=112, pan=-.18, eau=.4, exp=[(0, 100), (20, 127), (24, 90)]); p.joue('17:56', X + ' | A5/4', t=t0, tr=-12, db=-23, v=108, pan=.12, eau=.45, exp=[(0, 96), (10, 118), (20, 124), (24, 80)]); p.joue('17:60', "F3+Bb3+D4/4 G3+C4+E4/4 F3+Bb3+D4/4 G3+Bb3+D4/4 A3+C#4+E4/4 D4+F#4+A4/4", t=t0, db=-21, pan=.3, eau=.45, exp=[(0, 100), (20, 127), (24, 84)])
    p.joue('17:61', 'Bb2+F3+Bb3/1.5! Bb2+F3+Bb3/1.5! Bb2+F3+Bb3/1! C3+G3+C4/1.5! C3+G3+C4/1.5! C3+G3+C4/1! Bb2+F3+D4/2! Bb2+F3+D4/2! G2+D3+Bb3/2! G2+D3+Bb3/2! A2+E3+C#4/1! A2+E3+C#4 A3+C#4+E4 A3+C#4+G4 D3+A3+D4/3.6!', t=t0, db=-20, eau=.45, v=112); p.joue('17:52', 'F4+Bb4+D5/4 G4+C5+E5/4 F4+Bb4+D5/4 G4+Bb4+D5/4 E4+A4+C#5/4 F#4+A4+D5/4', t=t0, db=-21, eau=.65, exp=[(0, 104), (12, 122), (20, 127), (24, 70)]); p.joue('51:49', 'Bb1/4 C2/4 Bb1/4 G1/4 A1/4 D1+D2/4', t=t0, db=-23, eau=.35, exp=[(0, 100), (20, 127), (24, 80)])
    p.frappe(GRAND, 'B..m..B..m..B.m.' 'B..m..B..m..B.BB' 'B...m...B...m.m.' 'B..m..B.oooom.BB' 'BbBbBbBbBBBBBBBB' 'B...............', t=t0, db=-14, eau=.3, largeur=.2); p.frappe(TABLA, (a + b) * 2 + 'DtkntkDtkntkDtkn', t=t0, db=-20, pan=-.22, eau=.18); p.frappe(CAISSE, '....e..i....e.ii' * 3 + 'cccccccccccccccc' * 2, t=t0, db=-21, pan=.22, eau=.28)
    for t in (272, 280, 292): p.frappe(CYMB, 'x', t=t, db=-23, eau=.4)
    p.frappe(CYMB, 'w', t=292 - 4.1, db=-24, eau=.4); p.frappe(CYMB, 'g', t=292, db=-25, eau=.5); p.joue(47, '(D2/.25)*15 D2/2!', t=292, db=-24, eau=.5, v=74)
    # ── VII. La main (296-323)
    p.joue('51:49', 'D2/9 ./1 D1+D2/12.9', t=300, db=-31, eau=.4, exp=[(0, 0), (4, 50), (9, 30), (10, 40), (22.8, 122), (22.9, 0)]); p.joue('18:40', './1 A4/2 ~D5/3', t=300, db=-29, solo=True, pan=-.12, eau=.7, exp=[(1, 20), (3.5, 90), (6, 0)])
    p.joue('0:107', "D4/.5 Eb4 A4 D5 Eb5 A5 D6 Eb6/.5", t=307, db=-25, solo=False, eau=.85, pan=-.2, v=88, coupe=5600); p.joue('0:44', 'D4+Eb4/1 F4+Gb4/1 A4+Bb4/1 C#5+D5/1', t=307, db=-28, eau=.55, exp=[(0, 20), (3.9, 122), (4, 0)]); p.joue('41:44', 'D3+A3/1 E3+Bb3/1 F#3+C4/1 G#3+D4/1', t=307, db=-27, eau=.45, exp=[(0, 20), (3.9, 122), (4, 0)]); p.frappe(CYMB, 'w', t=311 - 4.1, db=-27, eau=.4)
    p.joue('17:52', 'A3+D4+F4/4 Bb3+Eb4+G4/4 A3+D4+A4/2 A3+C#4+Bb4/1.9', t=311, db=-21, eau=.65, exp=[(0, 100), (1, 64), (4, 74), (6, 108), (11.8, 127), (11.9, 0)]); p.joue('17:61', 'D3+A3+D4/3! ./1 Eb3+Bb3+Eb4/3! ./1 D3+A3+D4/2! A2+E3+Bb3/1.9!', t=311, db=-20, eau=.45, v=110); p.joue('50:48', 'D2/4! Eb2/4! D2/2! A1/1.9!', t=311, db=-21, eau=.35, v=112)
    p.joue('0:107', "D4+D5/3 ^Eb5/1 ~A5/4 | ^Bb5/2 ~A5/1.9", t=311, db=-23, solo=True, eau=.7, pan=-.2, v=100); p.joue('0:42', "D4/3 ^Eb4/1 ~A4/4 | ^Bb4/2 ~C#5/1.9", t=311, db=-23, solo=True, pan=.2, eau=.5, v=106, exp=[(0, 96), (11.9, 127)]); p.frappe(GRAND, 'B.......m...B...B.....m.B...B...' 'BbBbBbBbBBBBBBB.', t=311, db=-16, eau=.4); p.frappe(CYMB, 'g', t=311, db=-24, eau=.5)
    # ── le titre (328-338) : la fin du thème, enfin
    p.frappe(GRAND, 'B', t=328, db=-13, eau=.6); p.frappe(CYMB, 'g', t=328, db=-22, eau=.6); p.frappe(CYMB, 'x', t=328, db=-25, eau=.5); p.joue('17:111', "E5/1 ^F5/.5 E5 ~C#5/2 | ~D5/6", t=328, db=-22, solo=True, pan=-.1, eau=.65, exp=[(0, 96), (4, 118), (10, 0)]); p.joue('21:49', "E5/1 F5/.5 E5 C#5/2 | D5+A5/6", t=328, db=-22, pan=-.3, eau=.55, exp=[(0, 100), (4, 120), (10, 0)]); p.joue('17:60', "A3+E4/1 F4/.5 E4 A3+C#4/2 | D3+A3+D4/6", t=328, db=-22, pan=.28, eau=.55, exp=[(0, 100), (4, 122), (10, 0)])
    p.joue('17:52', 'C#4+E4+A4/4 D4+F4+A4+D5/6', t=328, db=-23, eau=.75, exp=[(0, 100), (4, 122), (10, 0)]); p.joue('51:49', 'A1+A2/4 D1+D2/6', t=328, db=-23, eau=.35, exp=[(0, 110), (4, 122), (10, 0)]); p.joue('17:58', 'A1/4! D2/5!', t=328, db=-24, eau=.4, exp=[(0, 110), (9, 0)]); p.frappe(GRAND, 'B', t=332, db=-15, eau=.6)
    # ── nouvelle partie (338-343)
    p.joue('0:107', "D4/1 ^Eb4/.5 ~A4/2.5", t=339, db=-26, solo=True, eau=.8, pan=-.2, v=80, coupe=4600); p.joue('51:49', 'D1+D2/4', t=338.5, db=-33, eau=.4, exp=[(0, 0), (2, 80), (4, 0)]); return p


if __name__ == '__main__':
    import soundfile as sf
    G = annonce().rendre(); sf.write(sys.argv[1], G.T.astype(np.float32), SR, subtype='FLOAT'); print(round(G.shape[1] / SR, 1), 's')
