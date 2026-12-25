"""La musique du film : un seul thème, celui d'Arham, décliné en neuf pièces ; et une sonnerie de clairon.
Partitions écrites ici, jouées par fluidsynth (banque MuseScore_General, licence MIT) et par de vrais tablas (Sonic Pi, CC0) et tambours (VCSL, CC0),
puis spatialisées et mélangées.     SOURCES=… BANQUE=….sf2 python musique.py <dossier> [pièce …]"""
import sys, os, re, subprocess, tempfile
from concurrent.futures import ThreadPoolExecutor
import mido
from atelier import *

BANQUE = os.environ.get('BANQUE', ''); DEMI = dict(C=0, D=2, E=4, F=5, G=7, A=9, B=11)


def haut(s):
    m = re.match(r'([A-G])([#b]?)(-?\d)', s); return DEMI[m[1]] + (1 if m[2] == '#' else -1 if m[2] == 'b' else 0) + 12 * (int(m[3]) + 1)


def lis_notes(txt, tr=0):
    """« D5/2 ~F5/1.5 ^E5/.5' ./1 D3+A3/4! » : hauteur/durée ; ~ glisse depuis la note d'avant ; ^ petite note ; ' piqué ; ! accent ; ? doux ; . silence ; | sans effet ; (…)*n répète."""
    txt = re.sub(r'\(([^()]*)\)\*(\d+)', lambda m: (m[1] + ' ') * int(m[2]), txt); t = 0.; d = 1.; R = []
    for k in txt.replace('|', ' ').split():
        m = re.match(r"([~^&]*)(\.|[A-G][#b]?-?\d(?:\+[A-G][#b]?-?\d)*)(?:/([\d.]+))?([!?']*)$", k)
        if not m: raise ValueError(k)
        if m[3]: d = float(m[3])
        if m[2] != '.': R.append(dict(t=t, d=d, n=[haut(q) + tr for q in m[2].split('+')], glisse='~' in m[1], orne='^' in m[1], pique="'" in m[4], v=20 * m[4].count('!') - 20 * m[4].count('?')))
        t += d
    return R, t


SALLE = None


def salle():
    """Une grande salle : premières réflexions puis traînée qui s'assombrit, différente à gauche et à droite."""
    global SALLE
    if SALLE is None:
        d = 3.2; t = temps(d); S = []
        for g in (71, 72):
            b = blanc(d, g); y = pb(b, 900) * np.exp(-t / .42) * 1.5 + pp(b, 900, 3500, 1) * np.exp(-t / .30) + ph(b, 3500, 1) * np.exp(-t / .13) * .5; y *= np.clip((t - .022) / .05, 0, 1); y /= np.sqrt((y ** 2).sum()); r = alea(g + 5)
            for i in range(9): y[int((.011 + .0065 * i * r.uniform(.8, 1.3)) * SR)] += .28 * .82 ** i * r.choice([-1, 1])
            S.append(y)
        SALLE = S
    return SALLE


class Piece:
    def __init__(s, nom, bpm, temps_, queue=3.5, balance=None): s.nom, s.bpm, s.n, s.q, s.L, s.F = nom, bpm, temps_, queue, [], balance; s.duree = temps_ * 60 / bpm + queue
    def sec(s, b): return b * 60 / s.bpm

    def joue(s, prog, notes, t=0, db=-22, v=78, pan=0., eau=.35, tr=0, exp=None, solo=False, humain=.010, tenue=.97, banque=0, coupe=None, bas=None, aigu=0, tap=0):
        """Une partie : `prog` (numéro General MIDI ou banque:programme), les notes, le départ en temps, le niveau visé en dB. `exp` : nuances [(temps, 0..127)]."""
        if isinstance(prog, str) and ':' in prog: banque, prog = map(int, prog.split(':'))
        R, l = lis_notes(notes, tr) if isinstance(notes, str) else notes; s.L.append(dict(k='midi', prog=prog, banque=banque, R=R, t=t, db=db, v=v, pan=pan, eau=eau, exp=exp, solo=solo, h=humain, tenue=tenue, coupe=coupe, bas=bas, aigu=aigu, tap=tap, l=l)); return s

    def frappe(s, sons, motif, t=0, pas=.25, db=-20, pan=0., eau=.25, fois=1, humain=.006, coupe=None, bas=None, monte=None, largeur=0.):
        """Percussions : `motif` une lettre par `pas`, `sons` {lettre: (fichier, gain, demi-tons, durée)}. Majuscule = accent."""
        s.L.append(dict(k='perc', sons=sons, motif=motif.replace(' ', '').replace('|', '') * fois, t=t, pas=pas, db=db, pan=pan, eau=eau, h=humain, coupe=coupe, bas=bas, monte=monte, large=largeur)); return s

    def bande(s, x, t=0, db=-24, pan=0., eau=.3): s.L.append(dict(k='son', x=x, t=t, db=db, pan=pan, eau=eau, coupe=None, bas=None)); return s

    def _midi(s, p, tmp, i):
        """Écrit la partie en MIDI (1 tic = 1 ms) et la fait jouer."""
        r = alea(i * 7 + len(s.nom)); f = mido.MidiFile(ticks_per_beat=500); T = mido.MidiTrack(); f.tracks.append(T); E = [(0, 0, mido.Message('control_change', control=0, value=p['banque'])), (0, 1, mido.Message('program_change', program=p['prog'])), (0, 1, mido.Message('control_change', control=101, value=0)), (0, 2, mido.Message('control_change', control=100, value=0)), (0, 3, mido.Message('control_change', control=6, value=12)), (0, 3, mido.Message('control_change', control=7, value=110))]
        ms = lambda b: int(max(0, s.sec(p['t'] + b)) * 1000) + 20
        if p['exp']:
            X = np.array(p['exp'], float); g = np.arange(0, p['l'] + .001, .12); Y = np.interp(g, X[:, 0], X[:, 1])
            for a, y in zip(g, Y):
                for c in (2, 11): E.append((ms(a), 4, mido.Message('control_change', control=c, value=int(np.clip(y, 0, 127)))))
        prec = None
        for n in p['R']:
            a = ms(n['t']) + int(r.normal(0, p['h']) * 1000); a = max(a, 20); fin_ = ms(n['t'] + n['d'] * (.42 if n['pique'] else p['tenue'])); v = int(np.clip(p['v'] + n['v'] + r.normal(0, 4), 12, 127))
            if p['solo']:
                E.append((a - 1, 4, mido.Message('pitchwheel', pitch=0)))
                if n['orne']:
                    for q, w in ((0, 2), (45, 2), (80, 0)): E.append((a + q, 4, mido.Message('pitchwheel', pitch=int(8191 * w / 12))))
                if n['glisse'] and prec:
                    D = min(260, (fin_ - a) * .5); k = prec - n['n'][0]
                    for q in range(0, 13): u = q / 12; u = u * u * (3 - 2 * u); E.append((a + int(D * q / 12), 4, mido.Message('pitchwheel', pitch=int(np.clip(8191 * k * (1 - u) / 12, -8191, 8191)))))
                if fin_ - a > 620:                                            # vibrato qui s'installe
                    for q in range(330, fin_ - a - 40, 22): u = min(1, (q - 330) / 500); E.append((a + q, 4, mido.Message('pitchwheel', pitch=int(8191 * .28 * u * np.sin(2 * np.pi * 5.3 * q / 1000) / 12))))
            for h in n['n']: E.append((a + (int(r.uniform(0, 9)) if len(n['n']) > 1 else 0), 5, mido.Message('note_on', note=h, velocity=v))); E.append((max(a + 30, fin_), 3, mido.Message('note_off', note=h, velocity=40)))
            prec = n['n'][-1]
        E.sort(key=lambda e: (e[0], e[1])); u = 0
        for t, _, m in E: T.append(m.copy(time=max(0, t - u))); u = max(u, t)
        T.append(mido.MetaMessage('end_of_track', time=int(s.q * 1000))); c = f'{tmp}/{i}'; f.save(c + '.mid'); subprocess.run(['fluidsynth', '-ni', '-q', '-g', '.5', '-r', str(SR), '-R', '0', '-C', '0', '-o', 'synth.dynamic-sample-loading=1', '-F', c + '.wav', BANQUE, c + '.mid'], capture_output=True)
        b = subprocess.run(['ffmpeg', '-v', 'error', '-i', c + '.wav', '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout; x = np.frombuffer(b, np.float32).astype(float).reshape(-1, 2)[int(.02 * SR):]; return x.mean(1), (x[:, 0] - x[:, 1]) * .5

    def _perc(s, p, i):
        r = alea(i * 11 + 3); N = int(s.duree * SR); y = np.zeros(N); C = {}; M = p['motif']
        for j, k in enumerate(M):
            if k == '.' or k == '-': continue
            q = k if k in p['sons'] else k.lower(); acc = 1. if (k.isupper() or q == k and k not in 'abcdefghijklmnopqrstuvwxyz') else .62
            for w in (p['sons'][q] if isinstance(p['sons'][q], list) else [p['sons'][q]]):
                if w not in C: f_, g, st, d = w; z = debut(lire(f_, 0, None, st), .04); C[w] = fin(z[:int(d * SR)], min(.12, d * .4)) / np.abs(z).max() * g
                a = int((s.sec(p['t'] + j * p['pas']) + r.normal(0, p['h'])) * SR); a = max(0, a); x = C[w] * acc * r.uniform(.86, 1.06) * (1 if not p['monte'] else np.interp(j / len(M), (0, 1), p['monte'])); m = min(len(x), N - a)
                if m > 0: y[a:a + m] += x[:m]
        return y, None

    def rendre(s):
        N = int(s.duree * SR); G = np.zeros((2, N + int(3.2 * SR))); W = np.zeros_like(G)
        with tempfile.TemporaryDirectory() as tmp, ThreadPoolExecutor(3) as ex: X = list(ex.map(lambda q: s._midi(q[1], tmp, q[0]) if q[1]['k'] == 'midi' else s._perc(q[1], q[0]) if q[1]['k'] == 'perc' else (np.pad(q[1]['x'], (int(s.sec(q[1]['t']) * SR), 0)), None), enumerate(s.L)))
        for p, (x, cote) in zip(s.L, X):
            x = x[:N]; e = np.sqrt(np.convolve(x ** 2, np.ones(4096) / 4096, 'same')[::2048]); act = e[e > e.max() * .12]; g = 10 ** (p['db'] / 20) / (np.sqrt((act ** 2).mean()) + 1e-9)
            f = lambda z: (lambda z: pb(z, p['coupe'], 1) if p.get('coupe') else z)(ph(z, p['bas']) if p.get('bas') else z)
            x = f(x) * g; c = f(cote[:N]) * g if cote is not None else 0; a = (p['pan'] + 1) * np.pi / 4; n = len(x); G[0, :n] += x * np.cos(a) * 1.41 + c; G[1, :n] += x * np.sin(a) * 1.41 - c; w = p['eau']; W[0, :n] += (x * np.cos(a * .8 + .16) * 1.41) * w; W[1, :n] += (x * np.sin(a * .8 + .16) * 1.41) * w
        for k in (0, 1): z = fftconvolve(ph(W[k], 140), salle()[k])[:G.shape[1]]; G[k] += z
        if s.F: G = np.stack([G[k] + ph(G[k], 2600, 1) * (10 ** (s.F / 20) - 1) for k in (0, 1)])            # un peu d'air
        m = int((s.duree) * SR); G = np.stack([ph(G[k][:m], 32) for k in (0, 1)]); mono = np.abs(G).max(0); e = np.maximum.accumulate(mono[::1])  # limiteur doux
        k = int(.004 * SR); pic_ = np.sqrt(fftconvolve(mono ** 2, np.hanning(4 * k) / np.hanning(4 * k).sum(), 'same').clip(0)); r = np.sqrt((G ** 2).mean()); G *= 10 ** (-17.5 / 20) / r; pic_ *= 10 ** (-17.5 / 20) / r; g = 1 / np.maximum(1, pic_ / .42) ** .62; G = np.tanh(G * g * 1.05) * .93; n = int(min(3., s.q) * SR); G[:, -n:] *= np.cos(np.linspace(0, np.pi / 2, n)) ** 2; return G


# ───────────── instruments ─────────────
T_ = 'sonic/tabla_'; TABLA = {
    'd': [(T_ + 'ghe3.flac', 1., 0, .9), (T_ + 'na.flac', .55, 0, .5)], 'n': (T_ + 'na.flac', .8, 0, .5), 't': (T_ + 'te1.flac', .55, 0, .25), 'k': (T_ + 'ke1.flac', .5, 0, .25), 'g': (T_ + 'ghe5.flac', .9, 0, .9), 'u': (T_ + 'tun1.flac', .8, 0, .8), 'h': [(T_ + 'ghe2.flac', .9, 0, .9), (T_ + 'tun3.flac', .6, 0, .7)], 'r': (T_ + 're.flac', .5, 0, .25), 's': (T_ + 'na_s.flac', .7, 0, .3)}
B_ = 'membra/'; GRAND = {'b': [(B_ + 'Bass Drum 2/bassdrum_hit_ff.wav', 1., 0, 2.4), (B_ + 'Tom 1/Mallet/TomH_HitM_v4_rr1_Mid.wav', .35, -5, .8)], 'm': [(B_ + 'Bass Drum 1/BDrumNew_hit_v7_rr1_Sum.wav', .9, 0, 1.2), (B_ + 'Frame Drum/HDrumL_Hit_v3_rr1_Sum.wav', .5, -2, .8)], 'f': (B_ + 'Frame Drum/HDrumS_Hit_v3_rr1_Sum.wav', .8, 0, .7), 'o': (B_ + 'Tom 1/Mallet/TomH_HitM_v4_rr2_Mid.wav', .9, -3, 1.)}
CAISSE = {'c': (B_ + 'Snare Drum, Rope Tension/Low/RopeSnare_low_sn_Main_vl3_rr1.wav', 1., -3, .5), 'e': (B_ + 'Darbuka/Darbuka_1_hit_vl2_rr1.wav', .9, 0, .5), 'i': (B_ + 'Darbuka/Darbuka_4_hit_vl2_rr1.wav', .8, 0, .4)}
I_ = 'idio/'; CYMB = {'v': (I_ + 'Suspended Cymbal 1/susCymb1_cresc_4s.wav', 1., 0, 6.), 'w': (I_ + 'Suspended Cymbal 1/susCymb1_cresc_2s.wav', 1., 0, 4.), 'x': (I_ + 'Clash Cymbals 1/cymbal_crash1_ff2.wav', 1., 0, 4.), 'g': (I_ + 'Gong 1/gong_mf.wav', 1., 0, 9.)}
DHOL = {'d': [(T_ + 'ghe3.flac', 1., -4, .7), (B_ + 'Darbuka/Darbuka_1_hit_vl2_rr1.wav', .5, -3, .4)], 'n': (B_ + 'Darbuka/Darbuka_4_hit_vl2_rr2.wav', .8, -1, .3), 'g': (T_ + 'ghe7.flac', .9, -4, .7), 't': (B_ + 'Darbuka/Darbuka_5_hit_vl2_rr1.wav', .5, 0, .2), 'c': (I_ + 'Slapstick/slapstick_quiet_rr1.wav', .6, 0, .2)}

THEME = "D5/2 A4/1 ~D5 | F5/1.5 ^E5/.5 ~D5/2 | D5/1 ~F5 ~Bb5/2 | ^A5/2.5 G5/.5 E5/1 | F5/1.5 ^G5/.5 ~A5/2 | Bb5/1 A5/.5 G5 ~D5/2 | E5/1 ^F5/.5 E5 ~C#5/2 | ~D5/4"
THEMEB = "F5/2 C5/1 ~F5 | A5/1.5 ^G5/.5 ~F5/2 | G5/1 A5 ~Bb5/2 | ^A5/3 ./1 | ~D6/2 C6/.5 Bb5 A5/1 | ^Bb5/1.5 A5/.5 ~G5/2 | F5/1 E5/.5 D5 ^E5/1 ~C#5 | ~D5/4"
MAJEUR = "D5/2 A4/1 ~D5 | F#5/1.5 ^E5/.5 ~D5/2 | D5/1 ~F#5 ~B5/2 | ^A5/2.5 G5/.5 E5/1 | F#5/1.5 ^G5/.5 ~A5/2 | B5/1 A5/.5 G5 ~D5/2 | E5/1 ^F#5/.5 E5 ~C#5/2 | ~D5/4"


def ostinato(fond, motif=(0, 0, 0, 1, 0, 0, -1, 0), d=.5, acc=(0, 3, 6)):
    """Cordes graves qui martèlent : la basse suit l'accord de chaque mesure."""
    R = []; t = 0.
    for f in fond:
        for i, m in enumerate(motif): R.append(dict(t=t, d=d, n=[haut(f) + m], glisse=False, orne=False, pique=True, v=16 if i in acc else -8)); t += d
    return R, t


def accords(L, d=4.): return ' '.join('+'.join(a.split()) + f'/{d:g}' for a in L)


# ───────────── les pièces ─────────────
def attente():
    p = Piece('attente', 60, 64, 4.); p.joue('51:49', 'D1+D2/16 D1+D2/16 Bb1+Bb2/8 A1+A2/8 D1+D2/16', db=-27, exp=[(0, 20), (8, 62), (16, 40), (26, 70), (40, 58), (47, 92), (52, 50), (64, 20)], eau=.3)
    p.joue('41:44', './8 A3+Bb3/8 A3+D4/8 A3+Bb3/8 D4+F4/8 C#4+E4/8 D4+Eb4/8 A3+D4/8', db=-33, exp=[(8, 5), (14, 60), (18, 25), (28, 72), (34, 34), (46, 96), (50, 30), (64, 10)], pan=.25, eau=.5); p.joue('21:44', './24 A5+Bb5/8 ./6 D6+Eb6/10 ./6 A5/10', db=-39, exp=[(24, 0), (30, 70), (32, 0), (38, 0), (46, 90), (48, 0), (56, 40), (64, 0)], pan=-.35, eau=.6)
    p.joue(104, '(D3/1.1? A3/1.1? D4/1.1? D3/.7? ./2.4)*10', db=-37, coupe=2400, eau=.55, pan=.1, humain=.03)          # le bourdon du tanpura
    p.joue(104, './6 ^D4/1.5 Eb4/.5 ~F#4/2 ^G4/1 ~F#4/3 | ./6 A4/1 ~Bb4/1.5 A4/.5 G4/1 ~F#4/1 Eb4/1 ~D4/4 | ./5 F#4/.5 G4 ~A4/3 ^Bb4/1 ~A4/3 | ./8 D5/1 ~C5/.5 Bb4 A4/1 ~G4/.5 F#4 ~Eb4/1 ~D4/5', db=-27, solo=True, pan=-.15, eau=.45)
    p.joue('17:77', './20 A4/3 ~Bb4/1 ~A4/2 G4/1 ~F4/1 ~E4/4 | ./14 D5/2 ~Eb5/2 ~D5/1 C5/1 ~A4/6', db=-29, solo=True, exp=[(20, 40), (22, 90), (26, 70), (32, 10), (44, 40), (48, 100), (52, 70), (58, 5)], pan=.35, eau=.7)
    p.frappe(GRAND, 'B...' + 'M......M.......' * 0 + 'b...........M.B.' * 15, pas=.25, db=-27, eau=.5, coupe=900); p.frappe(CYMB, 'v', t=43.5, db=-33, eau=.4); p.frappe(CYMB, 'g', t=.02, db=-36, eau=.4); return p


def charge():
    p = Piece('charge', 138, 144, 4., 4.); H = ['D3', 'D3', 'Bb2', 'A2', 'D3', 'G2', 'A2', 'D3']; F = ['D3'] * 4 + H + H + ['D3'] * 4 + H + ['Bb2', 'C3', 'D3', 'D3']; m = 4
    p.joue('40:48', ostinato(F), db=-24, v=92, pan=.28, eau=.22); p.joue('50:48', ostinato([f[:-1] + str(int(f[-1]) - 1) for f in F], (0, 0, 0, 0), 1., (0, 2)), db=-25, v=96, pan=.35, eau=.18); p.joue('30:48', ostinato([f[:-1] + str(int(f[-1]) + 1) for f in F[4:]], (0, 7, 12, 7, 0, 7, 12, 7, 0, 7, 12, 7, 0, 7, 12, 7), .25, (0, 6, 12)), t=16, db=-29, v=80, pan=.1, eau=.25)
    p.joue('17:111', THEME, t=4 * m, db=-20, solo=True, v=96, pan=-.12, eau=.42, exp=[(0, 88), (6, 104), (12, 118), (16, 96), (24, 112), (32, 84)]); A = ['D4 F4 A4', 'D4 F4 A4', 'D4 F4 Bb4', 'C#4 E4 A4', 'D4 F4 A4', 'D4 G4 Bb4', 'C#4 E4 A4', 'D4 F4 A4']
    p.joue('17:60', 'D3+D4/2 A3/1 D4 | F4/1.5 E4/.5 D4/2 | D4/1 F4 Bb4/2 | A4/2.5 G4/.5 E4/1 | F4/1.5 G4/.5 A4/2 | Bb4/1 A4/.5 G4 D4/2 | E4/1 F4/.5 E4 C#4/2 | D4/4', t=12 * m, db=-23, exp=[(0, 90), (12, 118), (32, 100)], pan=.3, eau=.4)
    p.joue('21:48', THEME.replace('~', '').replace('^', ''), t=12 * m, db=-22, v=100, pan=-.35, eau=.38, exp=[(0, 96), (12, 120), (32, 100)]); p.joue('17:52', accords(A), t=12 * m, db=-27, exp=[(0, 60), (8, 90), (12, 112), (20, 90), (28, 116), (32, 80)], eau=.6)
    p.joue('17:111', "A5/1 ^Bb5/.5 A5 ~G5/2 | A5/.5 ^Bb5 A5 G5 ~F5/1 E5 | ~D6/3 ^C6/.5 Bb5 | ~A5/4", t=20 * m, db=-21, solo=True, v=104, pan=-.1, eau=.5); p.joue('51:49', 'D1+D2/16', t=20 * m, db=-27, exp=[(0, 60), (16, 120)])
    for q, d, pn in (('21:48', -21, -.38), ('26:48', -25, -.18)): p.joue(q, (THEMEB if q[1] == '1' else THEMEB).replace('~', '').replace('^', ''), t=24 * m, db=d, v=108, pan=pn, eau=.38, tr=0 if q[1] == '1' else -12)
    p.joue('17:61', 'F3+A3+C4/2 C4/1 F4 | A4/1.5 G4/.5 F4/2 | G4/1 A4 Bb4/2 | A3+D4+A4/4 | Bb3+D4+D5/2 C5/.5 Bb4 A4/1 | Bb4/1.5 A4/.5 G4/2 | F4/1 E4/.5 D4 E4/1 C#4 | D3+A3+D4/4', t=24 * m, db=-22, pan=.25, eau=.4, exp=[(0, 100), (16, 122), (32, 100)]); p.joue('17:52', accords(['F4 A4 C5', 'F4 A4 C5', 'G4 Bb4 D5', 'F4 A4 D5', 'F4 Bb4 D5', 'G4 Bb4 D5', 'E4 A4 C#5', 'F4 A4 D5']), t=24 * m, db=-25, exp=[(0, 90), (16, 122), (32, 104)], eau=.6)
    p.joue('17:61', "Bb3+D4+F4/4 C4+E4+G4/4 D4+A4+D5/1.5! D4+A4+D5/1.5! D4+A4+D5/1! D4+A4+D5/4!", t=32 * m, db=-20, eau=.45); p.joue('21:48', "D5+F5/4 E5+G5/4 A5+D6/1.5! A5+D6/1.5! A5+D6/1! A5+D6/4!", t=32 * m, db=-22, v=110, pan=-.3, eau=.45); p.joue('17:52', accords(['F4 Bb4 D5', 'G4 C5 E5', 'A4 D5 F5', 'A4 D5 F5']), t=32 * m, db=-24, eau=.6, exp=[(0, 90), (8, 124), (16, 90)])
    g = 'B..m..B...m.B.m.'; p.frappe(GRAND, 'B...............' + 'B.....B.........' + 'B.....B.....B...' + 'B..m..B..mB.BmBm' + (g * 3 + 'B..m..B.oooom.BB') * 4 + 'B.......B.......' * 2 + 'B...B...B...B...' + 'BbBbBbBbBBBBBBBB' + (g * 3 + 'B..m..B.oooom.BB') * 2 + g * 2 + 'B.....B.....B...' + 'B...............', db=-17, eau=.30, largeur=.2)
    a, b = 'd.tkd.tkn.tkd.tk', 'd.tkn.sknktkd.tk'; p.frappe(TABLA, '.' * 32 + (a + b) * 9 + 'D.tkntkdtkntDtkn' * 2 + 'DtkntkDtkntkDtkn' * 2 + (a + b) * 5, db=-20, pan=-.22, eau=.18); p.frappe(CAISSE, '.' * 48 + '........cccccccc' + ('....e..i....e.ii' * 3 + '....e..icccccccc') * 4 + '.' * 48 + 'cccccccccccccccc' + ('....e..i....e.ii' * 3 + '....e..icccccccc') * 2, db=-23, pan=.22, eau=.28)
    for t in (4 * m, 12 * m, 24 * m, 34 * m): p.frappe(CYMB, 'x', t=t, db=-26, eau=.4)
    for t in (4 * m, 12 * m, 24 * m): p.frappe(CYMB, 'w', t=t - 5.2, db=-29, eau=.4)
    p.frappe(CYMB, 'g', t=24 * m, db=-28, eau=.4); return p


def minute():
    p = Piece('minute', 60, 44, 5.); k = lire('esc/1-62849-A-38.wav', .25, .9); p.bande(mix(44, *[(pic(k), (1., .7)[i % 2], i) for i in range(43)]), db=-34, eau=.5, pan=.1)
    p.joue('51:49', 'D1+D2/28 G1+D2/8 D1+D2/8', db=-27, exp=[(0, 40), (12, 66), (27, 80), (32, 70), (44, 10)]); p.joue('31:44', 'A3/8 Bb3/6 A3/8 G3+Bb3/6 ./16', db=-34, exp=[(0, 20), (10, 66), (16, 40), (27, 96), (28, 0), (44, 0)], pan=.2, eau=.5)
    p.joue('18:40', './2 D4/3 A3/1.5 ~D4/1.5 | F4/2.5 ^E4/.5 ~D4/3 | ./1 D4/1.5 ~F4/1.5 ~Bb4/3 | ^A4/4 G4/1 ~E4/3 | ./1.5 F#4/1.5 ^G4/1 ~A4/3 | B4/1.5 A4/.5 ~F#4/2 ~D4/4', db=-23, solo=True, pan=-.12, eau=.5, exp=[(0, 60), (12, 92), (20, 116), (28, 70), (34, 100), (44, 30)])
    p.joue('31:49', './28 D4+F#4+B4/4 D4+G4+B4/4 D4+F#4+A4/8', db=-28, exp=[(28, 10), (32, 80), (38, 84), (44, 10)], eau=.6); p.joue(46, './28 D3/.5 A3 D4 F#4 A4 D5 F#5 A5 | G3 D4 G4 B4 D5 G5 B5 D6 | D3 A3 D4 F#4 A4 D5 A5 D6/4', db=-29, eau=.6, pan=.3); p.joue('17:77', './36 A5/2 ^B5/.5 A5 ~F#5/5', db=-30, solo=True, eau=.7, pan=.3); return p


def theme():
    p = Piece('theme', 76, 72, 4.); H = [('D3', 'F4', 'A4'), ('D3', 'F4', 'A4'), ('Bb2', 'D4', 'F4'), ('A2', 'C#4', 'E4'), ('D3', 'F4', 'A4'), ('G2', 'D4', 'Bb4'), ('A2', 'C#4', 'G4'), ('D3', 'F4', 'A4')]; arp = lambda b, x, y: f"{b}/.5 {x} {y} {x} {b[:-1]}{int(b[-1]) + 1} {x} {y} {x}"
    I = [('F2', 'A3', 'C4'), ('F2', 'A3', 'C4'), ('G2', 'Bb3', 'D4'), ('D3', 'F4', 'A4'), ('Bb2', 'D4', 'F4'), ('G2', 'D4', 'Bb4'), ('A2', 'C#4', 'G4'), ('D3', 'F4', 'A4')]
    p.joue(15, ' '.join(arp(*h) for h in (H[0], H[0], *H, *I)), db=-27, pan=.28, eau=.42, v=66); p.joue(104, THEME, t=8, db=-21, solo=True, pan=-.12, eau=.38, v=90); p.joue('17:73', THEMEB, t=40, db=-22, solo=True, pan=.1, eau=.5, tr=0, exp=[(0, 70), (12, 100), (20, 116), (32, 60)])
    p.joue('31:49', accords(['D4 F4 A4'] * 2 + ['D4 F4 Bb4', 'C#4 E4 A4', 'D4 F4 A4', 'D4 G4 Bb4', 'C#4 E4 G4', 'D4 F4 A4'] + ['C4 F4 A4', 'C4 F4 A4', 'D4 G4 Bb4', 'D4 F4 A4', 'D4 F4 Bb4', 'D4 G4 Bb4', 'C#4 E4 G4', 'D4 F4 A4']), t=8, db=-29, eau=.6, exp=[(0, 30), (16, 74), (32, 60), (46, 100), (56, 96), (64, 20)]); p.joue('51:49', ' '.join(f'{b[:-1]}{int(b[-1]) - 1}/4' for b in ['D3', 'D3', 'Bb2', 'A2', 'D3', 'G2', 'A2', 'D3', 'F2', 'F2', 'G2', 'D3', 'Bb2', 'G2', 'A2', 'D3']), t=8, db=-29, exp=[(0, 40), (32, 74), (64, 30)])
    p.frappe(TABLA, '................' + 'd...n.t.k.n.h.n.' * 15, t=8, db=-27, pan=-.2, eau=.3); return p


def adieu():
    p = Piece('adieu', 54, 72, 5.); h1 = ['D3 A3 D4', 'D3 A3 F4', 'Bb2 F3 D4', 'A2 E3 C#4', 'D3 A3 F4', 'G2 D3 Bb3', 'A2 E3 C#4', 'D3 A3 D4']; h2 = ['F3 C4 A4', 'F3 C4 A4', 'G3 D4 Bb4', 'D3 A3 F4', 'Bb2 F3 D4', 'G2 D3 Bb3', 'A2 E3 C#4', 'D3 A3 D4']
    p.joue('41:49', THEME.replace('~', '').replace('^', ''), t=4, tr=-24, db=-22, pan=.25, eau=.5, exp=[(0, 50), (10, 88), (13, 104), (20, 84), (26, 100), (32, 40)]); p.joue('31:49', accords(h1 + h2), t=4, db=-29, eau=.6, pan=.1, exp=[(0, 20), (16, 70), (32, 60), (44, 92), (52, 112), (60, 76), (64, 20)]); p.joue('51:49', ' '.join(f'{a.split()[0][:-1]}{int(a.split()[0][-1]) - 1}/4' for a in h1 + h2), t=4, db=-28, exp=[(0, 30), (32, 60), (52, 104), (64, 20)])
    p.joue('21:49', THEMEB.replace('~', '').replace('^', ''), t=36, db=-21, pan=-.3, eau=.55, exp=[(0, 60), (8, 86), (16, 116), (22, 124), (28, 84), (32, 40)]); p.joue('17:53', accords(['F4 A4 C5', 'F4 A4 C5', 'G4 Bb4 D5', 'F4 A4 D5', 'F4 Bb4 D5', 'G4 Bb4 D5', 'E4 A4 C#5', 'F4 A4 D5']), t=36, db=-26, eau=.7, exp=[(0, 40), (16, 104), (22, 116), (32, 30)])
    p.joue('17:111', './2 A5/1 ~Bb5/1 ~A5/2 G5/1 ~F5/1 | ~E5/1 F5 ~E5/2 ~D5/4', t=20, db=-31, solo=True, eau=.95, coupe=2600, pan=-.2, exp=[(0, 40), (4, 80), (14, 10)]); p.joue('8:14', 'D3/8 D3 A2 D3 D3 D3 D3 D3 D3', db=-33, eau=.8, pan=.35); p.joue('17:52', 'D4+A4+D5/4', t=68, db=-29, eau=.8, exp=[(0, 60), (4, 0)]); return p


def aube():
    p = Piece('aube', 80, 60, 5., 3.); A = ['D4 F#4 A4', 'D4 F#4 A4', 'D4 G4 B4', 'C#4 E4 A4', 'D4 F#4 A4', 'D4 G4 B4', 'C#4 E4 A4', 'D4 F#4 A4']; S = MAJEUR.replace('~', '').replace('^', '')
    p.joue('31:44', 'D4+A4/8', db=-31, exp=[(0, 5), (7, 100), (8, 60)], eau=.5); p.joue('17:60', S, t=8, tr=-12, db=-21, pan=.2, eau=.5, exp=[(0, 74), (12, 108), (32, 104)]); p.joue('31:49', accords(A), t=8, db=-28, eau=.55, exp=[(0, 50), (12, 90), (32, 116)]); p.joue('51:49', 'D2/4 D2 G1 A1 D2 G1 A1 D2 G1 D2 A1 D1/8', t=8, db=-26, exp=[(0, 50), (32, 116), (46, 120), (52, 60)])
    p.joue('21:48', "B5/2 A5/1 G5 | F#5/1.5 G5/.5 A5/2 | B5/1 C#6 D6 E6 | D6/8", t=40, db=-20, v=108, pan=-.32, eau=.5); p.joue('17:52', accords(['D4 G4 B4', 'D4 F#4 A4', 'E4 A4 C#5', 'F#4 A4 D5', 'F#4 A4 D5']), t=40, db=-23, eau=.65, exp=[(0, 90), (12, 124), (20, 60)]); p.joue('17:61', 'G3+B3+D4/4 F#3+A3+D4/4 A3+C#4+E4/4 A3+D4+F#4/8', t=40, db=-22, pan=.2, eau=.5, exp=[(0, 90), (12, 122), (20, 60)])
    p.joue('17:111', MAJEUR, t=8, db=-27, solo=True, pan=-.15, eau=.6, exp=[(0, 60), (32, 100)]); p.joue(47, "D2/4! ./4 G2/4 A2/4 D2/4! G2/4 A2/2 A2/2 D2/4! G2/4! D2/4! A2/2! A2/2! D2/4!", t=8, db=-24, eau=.4); p.frappe(GRAND, 'B...............' + 'b.......b.......' * 7 + 'B.....m.B.....m.' * 2 + 'B.m.B.m.BmBmBmBm' + 'B...............', t=8, db=-22, eau=.4)
    p.frappe(CYMB, 'v', t=1.8, db=-29); p.frappe(CYMB, 'v', t=34.4, db=-28); p.frappe(CYMB, 'x', t=40, db=-26); p.frappe(CYMB, 'x', t=52, db=-25); p.frappe(CYMB, 'g', t=52, db=-27); p.frappe(TABLA, 'd.tkn.tkd.tkn.tk' * 10, t=8, db=-29, pan=-.2, eau=.25); return p


def fete():
    p = Piece('fete', 102, 64, 3.); ch = 'd..n.nd.g.n.nn' ; m = 'D..nn.D.g.n.nn' ; q = 'd.nn.nd.g.nnd.nn'; p.frappe(DHOL, ('D..n.nD.g..n.n.n' * 3 + 'D.nnD.nng.nnDDDD') * 4, db=-17, eau=.22); p.frappe({'c': [(I_ + 'Slapstick/slapstick_quiet_rr1.wav', .8, 0, .2), (I_ + 'Slapstick/slapstick_quiet_rr2.wav', .7, 2, .2)]}, '................' * 4 + '....C.......C...' * 12, db=-29, pan=.2, eau=.35)
    r = "D4/.5! D4/.25 D4 F#4/.5 D4 A4 D4 F#4/.25 E4 D4/.5 |"; p.joue(106, r * 14 + 'D4/4', t=8, db=-27, pan=.32, eau=.25, v=88); a = "A5/1 ^B5/.5 A5 F#5/1 A5 | G5/.5 F#5 E5 ^F#5 D5/2 | E5/1 ^F#5/.5 G5 A5/1 B5/.5 A5 | ^F#5/.5 E5 D5 E5 ~D5/2 |"; b = "D6/1.5 ^C6/.5 B5/1 A5 | B5/.5 A5 G5 B5 ~A5/2 | G5/1 ^A5/.5 G5 F#5 E5 D5 E5 | ^F#5/.5 E5 D5 E5 ~D5/2 |"
    p.joue('17:75', a + b + a, t=16, db=-20, solo=True, pan=-.12, eau=.35, v=100); p.joue('17:20', accords(['D4 F#4 A4', 'G3 B3 D4', 'A3 C#4 E4', 'D4 F#4 A4'] * 3 + ['D4 F#4 A4']), t=16, db=-31, eau=.35, pan=.1); p.joue('50:45', ' '.join(f'{n}/1.5 {n}/.5 {n}/2' for n in ['D2'] * 4 + ['D2', 'G1', 'A1', 'D2'] * 3), db=-25, eau=.2); p.joue('20:48', b.replace('~', '').replace('^', ''), t=32, tr=0, db=-27, pan=-.35, eau=.35); return p


def route():
    p = Piece('route', 112, 112, 4., 4.); H = ['D3', 'D3', 'C3', 'Bb2', 'D3', 'G2', 'A2', 'A2']; F = ['D3'] * 4 + H * 3; p.joue('40:48', ostinato(F, (0, 0, 7, 0, 0, 7, 0, 7), .5, (0, 2, 5)), db=-26, v=84, pan=.25, eau=.25); p.joue('30:45', ostinato([f[:-1] + str(int(f[-1]) + 1) for f in F], (0, 7, 12, 15, 12, 7, 3, 7), .5, (0,)), db=-29, v=78, pan=-.2, eau=.35)
    mel = "D4/3 E4/1 | F4/2 ^E4/1 ~D4 | E4/3 ~G4/1 | F4/2 D4/2 | A4/3 G4/1 | Bb4/2 ^A4/1 ~G4 | A4/4 | ~C#4/4"; p.joue('17:42', mel, t=16, db=-22, solo=True, pan=.12, eau=.42, exp=[(0, 70), (16, 100), (24, 116), (32, 70)]); p.joue('17:111', mel, t=48, tr=12, db=-23, solo=True, pan=-.12, eau=.5, exp=[(0, 70), (16, 96), (24, 112), (32, 70)]); s = mel.replace('~', '').replace('^', ''); p.joue('21:48', s, t=80, tr=12, db=-21, pan=-.3, eau=.42, v=104); p.joue('17:60', s, t=80, db=-23, pan=.3, eau=.45, exp=[(0, 80), (24, 118), (32, 90)])
    p.joue('17:52', accords(['D4 F4 A4', 'D4 F4 A4', 'C4 E4 G4', 'Bb3 D4 F4', 'D4 F4 A4', 'D4 G4 Bb4', 'C#4 E4 A4', 'C#4 E4 A4']), t=80, db=-27, eau=.6, exp=[(0, 50), (24, 116), (32, 80)]); p.joue('51:49', ' '.join(f'{f[:-1]}{int(f[-1]) - 1}/4' for f in F), db=-28, exp=[(0, 30), (48, 70), (112, 104)])
    p.frappe(TABLA, '................' * 2 + 'd.tkn.tkd.kkn.tk' * 26, db=-24, pan=-.15, eau=.2); p.frappe(GRAND, 'b.......m.......' * 12 + 'B.....m.b...m...' * 8 + 'B..m..B...m.B.m.' * 7 + 'BmBmBmBmBBBBBBBB', db=-22, eau=.35, coupe=2500); p.frappe(CYMB, 'v', t=72.5, db=-29); p.frappe(CYMB, 'x', t=80, db=-27); return p


def nuit():
    p = Piece('nuit', 63, 64, 4., 2.); H = [('D3', 'A3', 'D4', 'F#4'), ('D3', 'A3', 'D4', 'F#4'), ('G2', 'D3', 'B3', 'D4'), ('D3', 'A3', 'D4', 'F#4'), ('B2', 'F#3', 'B3', 'D4'), ('G2', 'D3', 'B3', 'D4'), ('A2', 'E3', 'A3', 'C#4'), ('D3', 'A3', 'D4', 'F#4')]
    p.joue(24, ' '.join(f"{a}/.5 {b} {c} {d}/.25 {c} {b}/.5 {c} {d} {c}" for a, b, c, d in H * 2), db=-23, pan=.25, eau=.40, v=70, humain=.018); p.joue('17:75', "A4/1.5 ^B4/.5 D5/2 | E5/1 ^F#5/.5 E5 ~D5/2 | B4/1 D5 ~E5/1.5 D5/.5 | ^B4/.5 A4 ~A4/3 | F#5/1.5 ^E5/.5 D5/1 B4 | D5/1 ^E5/.5 D5 ~B4/2 | A4/1 B4/.5 D5 ^E5/1 ~C#5 | ~D5/4", t=16, db=-22, solo=True, pan=-.15, eau=.55, exp=[(0, 60), (8, 92), (18, 104), (32, 50)])
    p.joue('31:49', accords(['D4 F#4 A4', 'D4 F#4 A4', 'D4 G4 B4', 'D4 F#4 A4', 'D4 F#4 B4', 'D4 G4 B4', 'C#4 E4 A4', 'D4 F#4 A4']), t=16, db=-30, eau=.6, exp=[(0, 20), (12, 66), (24, 76), (32, 40)]); p.joue('41:49', "F#3/3 E3/1 | D3/4 | B2/2 D3/2 | A2/2 D3/2", t=48, db=-25, pan=.1, eau=.5, exp=[(0, 40), (8, 84), (16, 20)])
    p.joue(15, './8 D5/1? A5? ./6 | ./6 B5/1? D6? | ./8 | ./4 A5/1? F#5? D5/2? | ./8 | ./6 E5/1? A5? | D6/4?', db=-32, eau=.6, pan=-.35); p.joue('51:49', 'D2/4 D2 G1 D2 B1 G1 A1 D2 D2 D2 G1 D2 B1 G1 A1 D2', db=-31, exp=[(0, 20), (32, 60), (64, 20)]); return p


def clairon():
    """Un clairon seul, de l'autre côté d'un ravin : rien que les sons naturels de l'instrument (si bémol, fa, si bémol, ré, fa), puis les cordes viennent dessous. Sonnerie écrite pour ce film."""
    p = Piece('clairon', 52, 40, 4.5, 2.); C = "./.5 Bb3/.6 F4/3.4 | Bb3/.6 F4/3.4 | Bb3/.5 F4/.5 Bb4/2 F4/1 | F4/.5 Bb4/.5 D5/3 | D5/.75 Bb4/.25 F4/1 Bb4/2 | F4/.5 Bb4/.5 D5/1 ~F5/3 | D5/1 Bb4/.5 F4/.5 Bb4/2 | Bb3/.75 F4/3.25 | Bb3/1 F4/6"
    N = [(0, 78), (.6, 70), (1.4, 108), (4.4, 58), (4.6, 74), (5.6, 112), (8.4, 60), (9, 86), (11, 104), (13, 92), (15, 116), (17, 96), (19, 88), (21, 100), (23, 124), (25.4, 96), (27, 84), (29, 96), (30, 74), (32, 92), (33.6, 60), (34, 70), (35.4, 90), (41, 8)]
    p.joue('17:56', C, db=-19, solo=True, v=84, pan=-.10, eau=.62, coupe=3600, bas=170, exp=N, humain=.014, tenue=.94); p.joue('17:57', C, db=-29, solo=True, v=70, pan=-.02, eau=.5, coupe=1700, exp=N, tenue=.94, tr=0)
    for d, q, c, e in ((1.15, -31, 1900, .9), (2.35, -37, 1200, 1.)): p.joue('17:56', C, t=d, db=q, solo=True, v=80, pan=.55 if d < 2 else -.6, eau=e, coupe=c, bas=220, exp=N, tenue=.90)                # le ravin répond, deux fois
    H = ['Bb2 F3 D4', 'G2 D3 Bb3', 'Eb3 Bb3 G4', 'Bb2 F3 D4', 'F2 C4 A4', 'G2 D4 Bb4', 'Bb2 F3 D4']; p.joue('31:49', accords(H), t=12.5, db=-29, eau=.6, pan=.1, exp=[(0, 0), (4, 46), (10, 100), (12, 112), (18, 78), (24, 60), (28, 6)]); p.joue('51:49', 'Bb1+Bb2/4 G1+G2/4 Eb2/4 Bb1/4 F1+F2/4 G1/4 Bb1/4', t=12.5, db=-29, exp=[(0, 0), (6, 60), (11, 108), (18, 70), (28, 4)], eau=.35); return p


def fils():
    """L'ouverture. À 132 à la noire, la mesure dure 1,818 s : la première lame tombe sur la mesure 9 (16,36 s), et tout le combat sur ses demi-mesures.
    0-16 l'échiquier et le cercle · 9-18 le combat · 18 le silence · 20-22 les fils montent · 23-29 la main."""
    m = 4; p = Piece('fils', 132, 29.5 * m, 0.4); K = "D4/3 ^Eb4/1 ~A4/4 | ^Bb4/3 ~A4/1 ~F4/4"      # le motif de Kale : une corde pincée, un demi-ton qui pèse
    # I. l'échiquier : un bourdon, une corde pincée, un violoncelle qui n'ose pas
    p.joue('51:49', 'D1+D2/19 ./17', db=-29, eau=.4, exp=[(0, 10), (6, 70), (14, 84), (18.4, 120), (19, 0)]); p.joue('0:107', './3 ' + K, db=-27, solo=True, eau=.75, pan=-.2, v=78, coupe=4200)
    p.joue('43:42', './8 D3/3 ~Eb3/2 ~D3/2 ~C#3/4', db=-28, solo=True, eau=.6, pan=.22, exp=[(8, 10), (11, 84), (13, 60), (18.5, 116), (19, 10)]); p.joue('45:44', 'A5+Bb5/18.9', db=-41, eau=.6, exp=[(0, 0), (9, 40), (18.6, 110), (18.9, 0)], pan=.3)
    # II. le cercle : le cœur, la montre, les cordes qui respirent à peine
    p.joue('45:45', '(D3/.5? ./.5 ./1 D3/.5? ./1.5)*3 (D3/.5 ./.5 D3/.5 ./.5)*2', t=20, db=-25, eau=.3, pan=.1); p.joue('49:44', 'D4+Eb4/8 D4+F4/5 ./.5 C#4+E4+Bb4/2.4', t=20, db=-31, eau=.5, exp=[(0, 10), (8, 70), (13, 100), (13.5, 40), (15.9, 122)]); p.joue('17:53', './10 D4+A4/3 Eb4+Bb4/2.9', t=20, db=-33, eau=.8, exp=[(10, 0), (13, 70), (15.9, 120)])
    p.frappe(GRAND, 'M.m.............M.m.............' + 'M.m.....M.m.....' + 'B...B...B.B.BBBB', t=20, db=-21, eau=.4, coupe=1500); p.frappe(CYMB, 'w', t=36 - 5.2, db=-26, eau=.4)
    # III. le combat
    F = ['D3', 'D3', 'Bb2', 'C3', 'D3', 'G2', 'A2']; t0 = 36; p.joue('40:48', ostinato(F), t=t0, db=-22, v=96, pan=.28, eau=.2); p.joue('50:48', ostinato([f[:-1] + str(int(f[-1]) - 1) for f in F], (0, 0, 0, 0), 1., (0, 2)), t=t0, db=-23, v=100, pan=.35, eau=.18); p.joue('30:48', ostinato([f[:-1] + str(int(f[-1]) + 1) for f in F], (0, 7, 12, 7, 1, 7, 12, 7, 0, 7, 12, 7, 1, 7, 12, 7), .25, (0, 6, 12)), t=t0, db=-26, v=88, pan=.1, eau=.25)
    B = 'D3+A3+D4'; p.joue('17:61', f"{B}/1.5! ./4.5 {B}/1.5! ./2.5 Eb3+Bb3+Eb4/1.5! ./2.5 {B}/1.5! ./.5 | D4/1! F4 | G4/1.5 A4/.5 Bb4/2 | A4/1.5 G4/.5 A4/2 | C#5/1! D5 E5 F5 | D4+A4+D5/4!", t=t0, db=-19, eau=.45, v=104); p.joue('17:60', './16 D3+D4/2 F3+F4 | G3+G4/2 Bb3+Bb4 | A3+A4/2 G3+G4 | A3+C#4+E4/4', t=t0, db=-22, eau=.45, pan=.3, exp=[(16, 90), (28, 126)])
    p.joue('17:52', './16 D4+F4+A4/4 Bb3+D4+G4/4 C4+E4+A4/4 C#4+E4+A4/3.9 D4+A4+D5/3', t=t0, db=-23, eau=.6, exp=[(16, 70), (28, 126), (32, 90), (35, 0)]); p.joue('21:48', './16 D5/1.5 F5/.5 ~A5/2 | ~Bb5/2 A5/1 G5 | ~A5/3 G5/.5 E5 | ~C#6/4 | D5+D6/3', t=t0, db=-22, v=112, pan=-.35, eau=.4, exp=[(16, 90), (31, 127), (35, 0)])
    g = 'B..m..B...m.B.m.'; p.frappe(GRAND, 'B...m...B.m.m.m.' + g + 'B..m..B.B.m.m.m.' + 'B.....B.B.m.B.BB' + g + 'B..m..B.oooom.BB' + 'BbBbBbBbBBBBBBBB' + 'B...............', t=t0, db=-15, eau=.30, largeur=.2); a, b = 'd.tkd.tkn.tkd.tk', 'd.tkn.sknktkd.tk'; p.frappe(TABLA, (a + b) * 3 + 'DtkntkDtkntkDtkn', t=t0, db=-20, pan=-.22, eau=.18); p.frappe(CAISSE, '.' * 64 + '....e..i....e.ii' * 2 + 'cccccccccccccccc', t=t0, db=-22, pan=.22, eau=.28)
    for t in (36, 52, 64): p.frappe(CYMB, 'x', t=t, db=-25, eau=.4)
    p.frappe(CYMB, 'w', t=64 - 5.2, db=-27, eau=.4); p.frappe(CYMB, 'g', t=64, db=-25, eau=.5)
    # IV. le silence, puis les fils : la corde pincée revient, plus haut, et tout ce qui était libre devient tendu
    p.joue('51:49', 'D2/10 ./2 D1+D2/8', t=74, db=-31, eau=.4, exp=[(0, 0), (4, 46), (10, 30), (12, 30), (20, 116)]); p.joue('18:40', './1 A4/2 ~D5/3 ^C5/1 ~A4/3', t=74, db=-27, solo=True, pan=-.12, eau=.6, exp=[(1, 30), (4, 100), (10, 10)])
    p.joue('0:107', './8.5 D4/1.5 ^Eb4/1 ~A4/2 | D5/.5 Eb5 A5 D6 Eb6 A6/2', t=74, db=-25, solo=True, eau=.85, pan=-.2, coupe=5200); p.joue('45:44', 'D5+Eb5/4 E5+F5/4 F#5+G5/2 G#5+A5/1.5', t=84, db=-30, eau=.55, exp=[(0, 10), (11.4, 124), (11.5, 0)]); p.joue('49:44', 'D3+A3/4 E3+Bb3/4 F#3+C4/3.5', t=84, db=-27, eau=.45, exp=[(0, 10), (11.4, 124), (11.5, 0)]); p.frappe(CYMB, 'w', t=95.5 - 5.2, db=-27, eau=.4)
    # V. la main : tout l'orchestre pour un homme minuscule, et la dernière mesure s'arrête net
    c = ['D3 A3 D4 F4', 'D3 A3 D4 F4', 'Eb3 Bb3 Eb4 G4', 'D3 A3 D4 A4', 'Bb2 F3 D4 Bb4', 'A2 E3 C#4 A4']; t1 = 95.5; p.joue('17:52', accords([' '.join(x.split()[1:]) for x in c]), t=t1, db=-22, eau=.65, exp=[(0, 70), (8, 96), (16, 108), (24, 127)]); p.joue('51:49', ' '.join(f"{x.split()[0]}+{x.split()[0][:-1]}{int(x.split()[0][-1]) - 1}/4" for x in c), t=t1, db=-23, eau=.35, exp=[(0, 90), (24, 127)])
    p.joue('17:61', 'D3+A3+D4/6! ./2 Eb3+Bb3+Eb4/4! D3+A3+D4/4! Bb2+F3+Bb3/4 A2+E3+A3+C#4/4!', t=t1, db=-21, eau=.45); p.joue('43:42', 'D4/3 ^Eb4/1 ~A4/4 | ^Bb4/3 ~A4/1 ~F4/4 | ~D4/2 ~F4 ~Bb4 | A4/2.5 ~C#5/1.5', t=t1, db=-23, solo=True, pan=.2, eau=.5, v=104, exp=[(0, 90), (24, 127)]); p.joue('0:107', 'D4+D5/3 ^Eb5/1 ~A5/4 | ^Bb5/3 ~A5/1 ~F5/4 | D5/2 F5 Bb5 A5/2 C#6/2', t=t1, db=-25, solo=True, eau=.7, pan=-.2)
    p.frappe(GRAND, 'B...............B.......m.......B...........m...B.......B.......B...B...B...B...BbBbBbBbBBBBBBBB', t=t1, db=-17, eau=.4); p.frappe(CYMB, 'g', t=t1, db=-25, eau=.5); p.frappe(CYMB, 'w', t=t1 + 24 - 5.2, db=-25, eau=.35); return p


PIECES = dict(fils=fils, attente=attente, charge=charge, minute=minute, theme=theme, adieu=adieu, aube=aube, fete=fete, route=route, nuit=nuit, clairon=clairon)
if __name__ == '__main__':
    import soundfile as sf
    S = sys.argv[1]; os.makedirs(S, exist_ok=True)
    for n in sys.argv[2:] or list(PIECES): G = PIECES[n]().rendre(); sf.write(f'{S}/{n}.wav', G.T.astype(np.float32), SR, subtype='PCM_16'); print(n, round(G.shape[1] / SR, 1), 's', flush=True)
