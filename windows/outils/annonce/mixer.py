"""Le son de la bande-annonce : la musique, les bruits des vrais films (calés à l'image, ralentis avec elle), les voix, et l'habillage.
python mixer.py <musique.wav> <dossier des bruits par film> <dossier des répliques> <dossier des sons du jeu> <sortie.wav> [dossier des pistes séparées]"""
import sys, os, json, subprocess, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, sosfiltfilt, fftconvolve, resample_poly
from scipy.ndimage import map_coordinates, maximum_filter1d, uniform_filter1d
MUS, BRUITS, VOIX, SONS, SORTIE = sys.argv[1:6]; PISTES = sys.argv[6] if len(sys.argv) > 6 else None; ICI = os.path.dirname(os.path.abspath(__file__)); SR = 44100
M = json.loads(subprocess.check_output(['node', '-e', f"console.log(JSON.stringify(require('{ICI}/montage.js')))"])); N = int(M['duree'] * SR); R = np.random.default_rng(11); g = lambda d: 10 ** (d / 20)


def lire(f):
    x, sr = sf.read(f, always_2d=True); x = x.T.astype(np.float32); return x if sr == SR else resample_poly(x, SR, sr, axis=1).astype(np.float32)


def filtre(x, f, genre='low', o=2): return sosfilt(butter(o, f, genre, fs=SR, output='sos'), x, axis=-1).astype(np.float32)


def salle(t, aigu, seed):   # une salle : du bruit qui s'éteint, différent à gauche et à droite
    q = np.random.default_rng(seed); n = int(t * 1.5 * SR); y = q.standard_normal((2, n)) * np.exp(-6.9 * np.arange(n) / SR / t); y = filtre(filtre(y, aigu), 140, 'high'); y[:, :int(.012 * SR)] *= np.linspace(0, 1, int(.012 * SR)); return (y / np.sqrt((y ** 2).sum(1, keepdims=True))).astype(np.float32)


def poser(B, x, t, db=0., pan=0., pic=None):   # `pic` : l'instant du son qui doit tomber sur t
    x = np.atleast_2d(x); x = np.repeat(x, 2, 0) if len(x) == 1 else x; i = int(round((t - (pic or 0)) * SR)); a = max(0, -i); x = x[:, a:a + max(0, N - max(0, i))]
    if x.shape[1]: B[:, max(0, i):max(0, i) + x.shape[1]] += x * g(db) * np.array([[np.cos((pan + 1) * np.pi / 4)], [np.sin((pan + 1) * np.pi / 4)]], np.float32) * 1.414


# ── les bruits des films : chaque plan reprend sa propre bande-son, à l'instant et à la vitesse de l'image
def temps_film(p, t):
    v = p.get('v', 1)
    if not isinstance(v, list): return p['r'] + t * v
    r = np.full_like(t, p['r'])
    for k, (a, w) in enumerate(v): b = v[k + 1][0] if k + 1 < len(v) else 1e9; r += np.clip(np.minimum(t, b) - a, 0, None) * w
    return r


FX = np.zeros((2, N), np.float32); cache = {}
for k, p in enumerate(M['plans']):
    if 'f' not in p: continue
    x = cache.setdefault(p['f'], lire(f"{BRUITS}/{p['f']}.wav")); suite = M['plans'][k + 1] if k + 1 < len(M['plans']) else {}; queue = p.get('queue', .5 if 'f' not in suite else .22)
    n = int((p['d'] + queue) * SR); t = np.arange(n) / SR; q = temps_film(p, t) * SR; y = np.stack([map_coordinates(c, [q], order=1, mode='constant') for c in x]).astype(np.float32); a, z = int(.02 * SR), int(p['d'] * SR); y[:, :a] *= np.linspace(0, 1, a); y[:, z:] *= np.linspace(1, 0, n - z) ** 2; poser(FX, y, p['t'], p.get('db', 0))

def oreille(x):   # la pondération K : ce que l'oreille entend vraiment
    from scipy.signal import lfilter
    return lfilter([1.53090959, -2.65116903, 1.16916686], [1., -1.66365511, .71259543], filtre(x, 210, 'high')).astype(np.float32)   # et rien sous 210 Hz : un téléphone ne le rend pas


# ── les voix : toutes au même niveau, au centre, dans un peu d'air
PA = np.zeros((2, N), np.float32); actif = np.zeros(N, np.float32)
for q in M['paroles']:
    x = lire(f"{VOIX}/{q['id']}.wav").mean(0); a, b = int(q.get('de', 0) * SR), int(q['a'] * SR) if 'a' in q else len(x); x = x[a:b].copy(); f = int(.02 * SR); x[:f] *= np.linspace(0, 1, f); x[-f * 2:] *= np.linspace(1, 0, f * 2); x = filtre(x, 85, 'high')
    e = np.sqrt(uniform_filter1d(oreille(x) ** 2, int(.05 * SR)).clip(0)); parle = e > e.max() * .12; niveau = np.sqrt((e[parle] ** 2).mean()); x *= g(-19 + q.get('db', 0)) / niveau; e *= g(-19) / niveau; red = np.minimum(1, (np.maximum(e, 1e-5) / g(-17)) ** -.45); x *= uniform_filter1d(red, int(.03 * SR))
    poser(PA, x, q['t']); i = int(q['t'] * SR); m = parle[:N - i]; actif[i:i + len(m)] = np.maximum(actif[i:i + len(m)], m)
PA += .11 * fftconvolve(PA, salle(.9, 4200, 3), axes=1)[:, :N].astype(np.float32)
actif = maximum_filter1d(actif, int(.55 * SR)); lisse = np.clip(uniform_filter1d(actif, int(.28 * SR)), 0, 1)      # 1 quand quelqu'un parle

# ── l'habillage : des coups, des souffles et des montées, taillés pour ce montage
HA = np.zeros((2, N), np.float32); SEC = np.zeros((2, N), np.float32); son = lambda n: lire(f'{SONS}/{n}.wav')


def boum(force=1., duree=2.6):
    n = int(duree * SR); t = np.arange(n) / SR; f = 31 + 74 * np.exp(-t / .055) + 16 * np.exp(-t / .4); s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / (.55 * duree / 2.6)); s = np.tanh(1.8 * s) * .8; c = filtre(R.standard_normal(n), 1500) * np.exp(-t / .035) * 1.1; k = filtre(R.standard_normal((2, n)), 420) * np.exp(-t / .34) * .95; return ((s + c) * force + k * force).astype(np.float32)


def chute(d=2.4, haut=88, bas=27): n = int(d * SR); t = np.arange(n) / SR; f = bas + (haut - bas) * np.exp(-t / (d * .3)); return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.minimum(1, t / .02) * np.exp(-t / (d * .42))).astype(np.float32)


def montee(d, aigu=7000, ton=True):   # finit net sur le coup
    n = int(d * SR); t = np.arange(n) / n; b = R.standard_normal((2, n)).astype(np.float32); y = np.zeros((2, n), np.float32); P = 24; w = np.hanning(2 * n // P)
    for k in range(P + 1):
        c = k / P; fc = 260 * (aigu / 260) ** (c ** 1.25); i = int(c * n) - n // P; a, z = max(0, i), min(n, i + len(w)); s = butter(2, [fc * .75, min(fc * 1.5, 19000)], 'band', fs=SR, output='sos')
        if z > a: y[:, a:z] += sosfilt(s, b[:, a:z], axis=1) * w[a - i:z - i]
    if ton: f = 73.4 * 2 ** (2 * t ** 1.6); ph = np.cumsum(f) / SR; y += (np.sin(2 * np.pi * ph) + .5 * np.sin(4.02 * np.pi * ph) + .3 * np.sin(6.03 * np.pi * ph)) * .16
    y *= np.exp(4.2 * (t - 1)); y[:, -int(.006 * SR):] *= np.linspace(1, 0, int(.006 * SR)); return y


def souffle(d=1.1): x = montee(d * .62, 3800, False); q = x[:, ::-1][:, :int(d * .6 * SR)] * np.exp(-np.arange(int(d * .6 * SR)) / SR / .16); return np.concatenate([x, q[:, :x.shape[1]]], 1), d * .62


retour = lambda x: x[:, ::-1]
for t, f, db in M.get('boums', []): poser(HA, boum(f, 2.2 + 1.2 * f), t, db)
for t, d, db in M.get('montees', []): poser(HA, montee(d), t, db, pic=d)
for t, db, *pan in M.get('souffles', []): x, k = souffle(); poser(HA, x, t, db, *(pan or [0]), pic=k)
for t, d, db in M.get('chutes', []): poser(HA, chute(d), t, db)
for t, n, db, *o in M.get('sons', []): poser(SEC if (o[1:] or [0])[0] else HA, son(n), t, db, (o or [0])[0])
HA = HA + .34 * fftconvolve(HA, salle(2.6, 3600, 5), axes=1)[:, :N].astype(np.float32) + SEC

# ── la musique, et le dosage : elle s'efface sous les voix, et les bruits aussi
MU = lire(MUS)[:, :N]; MU = np.pad(MU, ((0, 0), (0, N - MU.shape[1])))
courbe = lambda pts: g(np.interp(np.arange(N) / SR, [a for a, _ in pts], [b for _, b in pts])).astype(np.float32)
MU *= courbe(M.get('musique', [[0, 0]])) * g(-M['dosage']['cede'] * lisse); FX *= courbe(M.get('bruits', [[0, 0]])) * g(-M['dosage']['cedeBruits'] * lisse); FX = filtre(FX, 28, 'high')
D = M['dosage']; pistes = dict(musique=MU * g(D['musique']), bruits=FX * g(D['bruits']), voix=PA * g(D['voix']), habillage=HA * g(D['habillage'])); S = sum(pistes.values())
for a, b in M.get('silences', []): i, j = int(a * SR), int(b * SR); f = int(.012 * SR); S[:, i:j] *= 0; S[:, i - f:i] *= np.linspace(1, 0, f); S[:, j:j + 200] *= np.linspace(0, 1, 200)


def mesure(x):
    sf.write(SORTIE + '.tmp.wav', x.T, SR, subtype='FLOAT'); r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', SORTIE + '.tmp.wav', '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr.split('Summary:')[1]; os.remove(SORTIE + '.tmp.wav'); v = {l.split(':')[0].strip(): l.split(':')[1].split()[0] for l in r.splitlines() if ':' in l and len(l.split(':')[1].split())}; return float(v['I']), float(v['LRA']), float(v['Peak'])


def limite(x, plafond=g(-1.6)):   # un limiteur qui regarde 4 ms devant lui
    c = np.abs(x).max(0); k = int(.004 * SR) * 2 + 1; r = np.minimum(1, plafond / np.maximum(maximum_filter1d(c, k), 1e-9)); r = -maximum_filter1d(-r, k); a = uniform_filter1d(r, k); z = np.empty_like(a); lent = np.exp(-1 / (.09 * SR)); bloc = 32; m = a[:len(a) // bloc * bloc].reshape(-1, bloc).min(1); y = 1.
    s = np.empty(len(m) + 1)
    for i, v in enumerate(m): y = v if v < y else 1 - (1 - y) * lent ** bloc if v >= 1 - (1 - y) * lent ** bloc else v; s[i] = y
    s[-1] = s[-2]; return x * np.minimum(np.interp(np.arange(len(a)), np.arange(len(s)) * bloc, s), a)


gain = 0.
for _ in range(4):
    Z = limite(np.tanh(S * g(gain) * .9) / .9); I, L, P = mesure(Z)
    if abs(I - D['cible']) < .15: break
    gain += D['cible'] - I
print(f'{N / SR:.1f} s   {I:.1f} LUFS   écart {L:.1f} LU   crête vraie {P:.1f} dB   gain {gain:+.1f} dB'); sf.write(SORTIE, Z.T, SR, subtype='PCM_24')
if PISTES:
    os.makedirs(PISTES, exist_ok=True)
    for n, x in pistes.items(): sf.write(f'{PISTES}/{n}.wav', (x * g(gain)).T, SR, subtype='FLOAT')
