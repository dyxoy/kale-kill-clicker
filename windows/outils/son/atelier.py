"""Outils d'atelier pour fabriquer les bruitages : lecture, filtres, hauteur, mélange, saturation, échos.
Tout est en mono, 44 100 Hz, nombres flottants."""
import os, subprocess
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve, resample_poly

SR = 44100
SOURCES = os.environ.get('SOURCES', '')          # dossier qui contient esc/, vcsl/, sonic/, kit/, freedoom/


def lire(chemin, t0=0., t1=None, st=0.):
    """Lit un fichier, en garde un morceau, et le monte de `st` demi-tons (hauteur et vitesse ensemble)."""
    p = chemin if os.path.isabs(chemin) else os.path.join(SOURCES, chemin)
    b = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout
    x = np.frombuffer(b, np.float32).astype(np.float64)
    if not len(x): raise FileNotFoundError(p)
    x = x[int(t0 * SR):None if t1 is None else int(t1 * SR)]
    x = x - x.mean() if len(x) < SR else x
    return ton(x, st) if st else x


def ton(x, st):
    """Hauteur et vitesse ensemble, comme une bande qu'on accélère."""
    r = 2 ** (st / 12); n = max(8, int(len(x) / r)); return np.interp(np.arange(n) * r, np.arange(len(x)), x)


def etirer(x, k, st=0.):
    """Durée × k sans changer la hauteur (puis `st` demi-tons), par recouvrement de grains accordés."""
    p = 2 ** (st / 12); y = _wsola(x, k * p); return ton(y, st) if st else y


def _wsola(x, k, l=1024):
    if abs(k - 1) < 1e-3: return x.copy()
    h = l // 2; w = np.hanning(l); n = int(len(x) * k); y = np.zeros(n + l * 2); s = np.zeros_like(y); X = np.concatenate([x, np.zeros(l * 3)]); pos = 0; prec = None; d = l // 3
    while pos < n:
        a = int(pos / k); a = min(a, len(x))
        if prec is not None and a > d:
            v = X[prec + h:prec + h + h]; z = X[a - d:a + d + h]
            if len(z) > h: c = np.correlate(z, v, 'valid'); a = a - d + int(np.argmax(c))
        y[pos:pos + l] += X[a:a + l] * w if a + l <= len(X) else 0; s[pos:pos + l] += w; prec = min(a, len(X) - 2 * l); pos += h
    return (y / np.maximum(s, .3))[:n]


def alea(g): return np.random.default_rng(g)
def temps(d): return np.arange(int(d * SR)) / SR
def blanc(d, g=0): return alea(g).standard_normal(int(d * SR))


def rose(d, g=0, pente=1.):
    """Bruit coloré : pente 1 = rose, 2 = brun."""
    n = int(d * SR); m = 1 << int(np.ceil(np.log2(n + 1))); f = np.fft.rfftfreq(m, 1 / SR); S = np.fft.rfft(alea(g).standard_normal(m)); S *= 1 / np.maximum(f, 20) ** (pente / 2); x = np.fft.irfft(S)[:n]; return x / x.std()


def pb(x, f, o=2): return sosfilt(butter(o, min(f, SR * .49), 'low', fs=SR, output='sos'), x)
def ph(x, f, o=2): return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), x)
def pp(x, a, b, o=2): return sosfilt(butter(o, [a, min(b, SR * .49)], 'band', fs=SR, output='sos'), x)


def cloche(x, f, db, q=1.):
    """Bosse ou creux de `db` décibels autour de `f`."""
    A = 10 ** (db / 40); w = 2 * np.pi * f / SR; a = np.sin(w) / (2 * q); c = np.cos(w); b0, b1, b2, a0, a1, a2 = 1 + a * A, -2 * c, 1 - a * A, 1 + a / A, -2 * c, 1 - a / A
    return sosfilt(np.array([[b0 / a0, b1 / a0, b2 / a0, 1, a1 / a0, a2 / a0]]), x)


def balaye(x, f0, f1, q=2., courbe=1.):
    """Filtre passe-bande dont le centre glisse de f0 à f1 (sifflement d'une lame, d'un obus)."""
    n = len(x); u = np.linspace(0, 1, n) ** courbe; F = f0 * (f1 / f0) ** u if not callable(f0) else np.array([f0(v) for v in u]); y = np.zeros(n); l = b = 0.
    g = 2 * np.sin(np.pi * np.minimum(F, SR / 6.5) / SR); d = 1 / q
    for i in range(n):
        l += g[i] * b; h = x[i] - l - d * b; b += g[i] * h; y[i] = b
    return y


def env(d, *pts):
    """Enveloppe : points (temps, niveau), reliés en douceur."""
    t = temps(d); T = [p[0] for p in pts]; V = [p[1] for p in pts]; return np.interp(t, T, V)


def tau(x, t, t0=0.): n = np.arange(len(x)) / SR; return x * np.exp(-np.maximum(0, n - t0) / t)
def attaque(x, t): n = int(t * SR); y = x.copy(); y[:n] *= np.linspace(0, 1, n) ** 2; return y


def fin(x, t=.03):
    n = min(len(x), int(t * SR)); y = x.copy(); y[-n:] *= np.cos(np.linspace(0, np.pi / 2, n)) ** 2; return y


def fondre(x, a=.004, b=.04): return fin(attaque(x, a), b)


def mix(d, *C):
    """Mélange de couches (son, gain, départ en secondes)."""
    y = np.zeros(int(d * SR))
    for c in C:
        x, g = c[0], c[1]; i = int((c[2] if len(c) > 2 else 0) * SR)
        if i < 0: x = x[-i:]; i = 0
        n = min(len(x), len(y) - i)
        if n > 0: y[i:i + n] += x[:n] * g
    return y


def sature(x, k): return np.tanh(x * k) / np.tanh(k)
def norme(x, c=.95): return x * c / (np.abs(x).max() + 1e-12)
def pic(x): return x / (np.abs(x).max() + 1e-12)


def serrer(x, seuil=.25, taux=3., a=.003, r=.09):
    """Compresseur : remonte la queue du son sans écraser l'attaque."""
    e = np.abs(x); ka, kr = np.exp(-1 / (a * SR)), np.exp(-1 / (r * SR)); y = np.empty_like(e); v = 0.
    for i, s in enumerate(e):
        k = ka if s > v else kr; v = s + (v - s) * k; y[i] = v
    g = np.where(y > seuil, (np.maximum(y, 1e-9) / seuil) ** (1 / taux - 1), 1.); return x * g


def partiels(d, F, T, A=None, g=0):
    """Corps qui résonne : fréquences, durées d'extinction, forces."""
    t = temps(d); r = alea(g); A = A or [1.] * len(F); return sum(a * np.sin(2 * np.pi * f * t + r.uniform(0, 6.28)) * np.exp(-t / k) for f, k, a in zip(F, T, A))


def glisse(d, f0, f1, t, tau_):
    """Coup grave : une hauteur qui tombe de f0 à f1 (peau, sol, poitrine)."""
    n = temps(d); f = f1 + (f0 - f1) * np.exp(-n / t); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-n / tau_)


def grains(d, n, fab, g=0, quand=None):
    """Une poignée de petits bruits dispersés : neige qui craque, débris, gravier."""
    r = alea(g); y = np.zeros(int(d * SR))
    for i in range(n):
        t = quand(r) if quand else r.uniform(0, d); x = fab(r, i); a = int(t * SR); m = min(len(x), len(y) - a)
        if m > 0 and a >= 0: y[a:a + m] += x[:m]
    return y


def reponse(d=3., g=0, echos=(), clair=3500, sombre=500, diffus=.5, depart=.0):
    """Réponse d'un lieu : échos francs (vallée, mur) et traînée qui s'assombrit."""
    r = alea(g); n = int(d * SR); y = np.zeros(n)
    if diffus:
        t = temps(d); b = r.standard_normal(n); a = pb(b, clair) * np.exp(-t / (d * .10)); c = pb(b, (clair * sombre) ** .5) * np.exp(-t / (d * .2)); e = pb(b, sombre) * np.exp(-t / (d * .3)); q = (a * .5 + c * 1. + e * 1.3); q *= np.clip((t - depart) / .05, 0, 1); y += q / np.sqrt((q ** 2).sum()) * diffus
    for t, a, f, l in echos:                        # instant, force, couleur, étalement
        m = int(l * SR) + 1; k = pb(r.standard_normal(m + 400) * np.concatenate([np.hanning(2 * m)[m:], np.zeros(400)]) if m > 40 else np.concatenate([[1.], np.zeros(400)]), f); k = k / np.sqrt((k ** 2).sum()) * a; i = int(t * SR); j = min(len(k), n - i)
        if j > 0: y[i:i + j] += k[:j]
    return y


def roule(d, g, f=(180, 1500), t=.55, m=5.):
    """Traînée d'une détonation dans la montagne : un roulement diffus, irrégulier, qui s'assombrit."""
    n = int(d * SR); r = alea(g); T = temps(d); b = r.standard_normal(n); a = pp(b, f[0] * 1.6, f[1] * 2.4, 1) * np.exp(-T / (t * .45)); c = pp(b, f[0], f[1], 1) * np.exp(-T / t); e = pp(b, f[0] * .6, f[1] * .45, 1) * np.exp(-T / (t * 1.9))
    k = .35 + np.abs(pb(r.standard_normal(n), m)); k /= k.max(); x = (a * .6 + c + e * 1.2) * k * np.clip(T / .03, 0, 1); return x / np.sqrt((x ** 2).sum())


VALLEE = reponse(4.5, 3, [(.31, .30, 2600, .03), (.52, .22, 2000, .05), (.86, .26, 1500, .08), (1.25, .15, 1200, .10), (1.72, .17, 900, .14), (2.4, .09, 700, .2)], 2600, 420, .30, .06)
PIECE = reponse(.55, 5, [(.007, .5, 6000, .001), (.013, .4, 5000, .001), (.021, .3, 4200, .002)], 5200, 900, .45)


def loin(x, ir, m=.5, seche=1.):
    """Le son dans un lieu : direct + réponse."""
    y = fftconvolve(x, ir); y[:len(x)] = y[:len(x)] * m + x * seche; y[len(x):] *= m; return y


def debut(x, seuil=.05):
    """Coupe le silence du début."""
    k = np.nonzero(np.abs(x) > seuil * np.abs(x).max())[0]; return x[max(0, k[0] - 40):] if len(k) else x


def boucle(x, f=.6):
    """Rend un bruit continu bouclable : la fin se fond dans le début."""
    n = int(f * SR); a = np.sin(np.linspace(0, np.pi / 2, n)); y = x[:-n].copy(); y[:n] = y[:n] * a + x[-n:] * np.cos(np.linspace(0, np.pi / 2, n)); return y
