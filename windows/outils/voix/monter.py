"""Prépare les répliques pour les films : même niveau partout, rien qui sature, le timbre du téléphone ou de la radio quand il le faut.
   python monter.py <dossier des répliques .wav>  →  app/cine/voix/NN.js (le son) et app/cine/dialogues.js (qui, durée, texte, mouvement des lèvres).
   Une réplique qui manque reçoit une durée estimée : le film se monte quand même, avec son sous-titre."""
import sys, os, re, json, base64, subprocess, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, sosfiltfilt
SR, CIBLE, CRETE = 44100, -20.5, 10 ** (-2.2 / 20)          # niveau moyen de la parole, et crête à ne jamais passer (dB)
ICI = os.path.dirname(os.path.abspath(__file__)); APP = os.path.join(ICI, '..', '..', 'app', 'cine')
FILTRE = {'22.b': 'telephone', '12.a': 'radio'}              # répliques entendues à travers un appareil
def niveau(x):
    """Niveau moyen des moments où l'on parle vraiment, avec l'oreille : les graves comptent moins."""
    y = sosfilt(butter(2, 120, 'high', fs=SR, output='sos'), x); h = SR // 20; n = max(1, len(y) // h); e = 10 * np.log10((y[:n * h].reshape(n, h) ** 2).mean(1) + 1e-10); return 10 * np.log10((10 ** (e[e > e.max() - 22] / 10)).mean())
def appareil(x, quoi):
    a, b, g = (330, 3300, 2.2) if quoi == 'telephone' else (260, 4300, 1.7); y = sosfiltfilt(butter(3, [a, b], 'band', fs=SR, output='sos'), x); m = np.abs(y).max(); y = np.tanh(y / m * g) / np.tanh(g) * m; r = np.random.RandomState(3).randn(len(y)); r = sosfiltfilt(butter(2, [a, b], 'band', fs=SR, output='sos'), r); return y + r * np.sqrt((y ** 2).mean()) * (.020 if quoi == 'telephone' else .035)
def levres(x):
    """Ouverture de la bouche, quinze fois par seconde, de 0 à z (base 36)."""
    y = sosfilt(butter(2, [180, 3500], 'band', fs=SR, output='sos'), x); h = SR // 15; n = max(1, int(np.ceil(len(y) / h))); y = np.concatenate([y, np.zeros(n * h - len(y))]); e = 20 * np.log10(np.sqrt((y.reshape(n, h) ** 2).mean(1)) + 1e-6); k = np.clip((e - e.max() + 26) / 24, 0, 1); return ''.join('0123456789abcdefghijklmnopqrstuvwxyz'[int(round(v * 35))] for v in k)
def mp3(x): return subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '80k', '-f', 'mp3', '-'], input=x.astype(np.float32).tobytes(), capture_output=True, check=True).stdout
if __name__ == '__main__':
    dossier = sys.argv[1]; L = [l.rstrip('\n').split(' | ') for l in open(ICI + '/scenario.txt', encoding='utf8') if l.strip() and l[0] != '#']; son, niv = {}, {}
    for l in L:
        p = f'{dossier}/{l[0]}.wav'
        if os.path.exists(p): x, sr = sf.read(p); assert sr == SR; son[l[0]] = sosfiltfilt(butter(2, 65, 'high', fs=SR, output='sos'), x); niv.setdefault(l[1], []).append(niveau(son[l[0]]))
    moy = {v: float(np.mean(q)) for v, q in niv.items()}; D, F = {}, {}; pire = 0
    for l in L:
        texte = re.sub(r'\s*\[[^\]]*\]\s*', ' ', l[3] if len(l) > 3 else l[2]).strip()
        if l[0] not in son: D[l[0]] = [l[1], round(max(.9, len(texte) * .064 + .35), 2), texte, '']; continue
        x = son[l[0]]; g = CIBLE - (.6 * niveau(x) + .4 * moy[l[1]]); x = x * 10 ** (g / 20)      # une voix garde ses nuances, sans jamais se perdre
        if l[0] in FILTRE: x = appareil(x, FILTRE[l[0]])
        m = np.abs(x).max(); x = x * min(1, CRETE / m); pire = max(pire, np.abs(x).max()); D[l[0]] = [l[1], round(len(x) / SR, 2), texte, levres(x)]; F.setdefault(l[0].split('.')[0], {})[l[0]] = base64.b64encode(mp3(x)).decode()
    os.makedirs(APP + '/voix', exist_ok=True); tot = 0
    for n, q in F.items():
        t = "'use strict';\nCine.parole(" + json.dumps(q, separators=(',', ':')) + ');\n'; open(f'{APP}/voix/{int(n):02d}.js', 'w').write(t); tot += len(t)
    open(APP + '/dialogues.js', 'w', encoding='utf8').write("'use strict';\n/* Toutes les répliques : qui parle, combien de temps, le texte affiché, et l'ouverture des lèvres quinze fois par seconde.\n   Fabriqué par outils/voix/monter.py à partir de scenario.txt : ne pas retoucher à la main. */\nCine.dialogues = {\n" + ',\n'.join(f"  '{k}': " + json.dumps(v, ensure_ascii=False, separators=(',', ':')) for k, v in D.items()) + '\n};\nCine.voixPretes = new Set(' + json.dumps(sorted(int(n) for n in F)) + ');\n')
    print(f'{len(son)}/{len(L)} répliques, {sum(d[1] for d in D.values()):.0f} s en tout, {tot/1e6:.1f} Mo, crête la plus haute {20*np.log10(pire):.1f} dB'); print('niveaux par voix :', {k: round(v, 1) for k, v in moy.items()})
    par = {}
    for k, v in D.items(): par.setdefault(k.split('.')[0], []).append(v[1])
    print('secondes de parole par film :', {k: round(sum(v), 1) for k, v in par.items()})
