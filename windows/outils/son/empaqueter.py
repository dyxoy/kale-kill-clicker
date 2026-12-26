"""Met les sons en boîte : WAV → MP3 → base64, dans des fichiers .js que la page charge comme n'importe quel script.
python empaqueter.py bruits  <dossier des wav> <dossier de sortie>
python empaqueter.py musique <dossier des wav> <dossier de sortie> [pièce …]
Chaque bruit reçoit un gain qui l'amène à son niveau juste (sonie pondérée K, en dB) : un pas reste un pas à côté d'un canon."""
import sys, os, base64, subprocess, json, tempfile
from concurrent.futures import ThreadPoolExecutor
import numpy as np, soundfile as sf
from scipy.signal import lfilter
LOTS = {
    'commun': 'vent feu pas pas-terre pas-bois chute etoffe coup tape siffle souffle ahan effort cri etouffe metal clochette cloche porte pierre rocher grondement coeur toile grince corde pose bois',
    'guerre': 'fusil fusil-proche mitrailleuse pistolet explosion obus-loin obus-siffle canon fusee char balle-corps baionnette baionnette-corps tranche sabre-sort sabre-rentre plante armer arme-prise arme-tombe goupille attrape verre avalanche garde-a-vous',
    'kale': 'echec fil tension cire page combine sonnerie sub montee',
    'monde': 'foule acclame rire marteau trempe soufflet the cuillere bebe chevre ciseaux crayon horloge dechire flute radio dhol riviere eau maillet scie effondre train avion sifflet freins vapeur grillons oiseaux corbeau',
}
NIVEAUX = dict([(n, v) for v, L in {
    -6: 'explosion canon', -9: 'fusil fusil-proche effondre avalanche sub', -10: 'mitrailleuse coup tranche', -12: 'pistolet metal balle-corps cri rocher', -13: 'dhol baionnette-corps montee', -14: 'marteau sifflet char chute echec', -15: 'train avion freins baionnette sabre-sort plante garde-a-vous tape acclame ahan grondement', -16: 'obus-loin fusee siffle',
    -18: 'fil tension cire combine sonnerie sabre-rentre arme-tombe trempe maillet vapeur coeur verre cloche effort bois', -20: 'flute obus-siffle armer attrape eau riviere rire bebe pierre radio dechire porte etouffe', -22: 'page arme-prise goupille clochette grince scie chevre foule corbeau toile soufflet', -24: 'pas pas-terre pas-bois souffle corde pose ciseaux the cuillere vent', -27: 'etoffe crayon horloge feu oiseaux grillons'}.items() for n in L.split()])
SR = 44100


def sonie(x, sr, d=.1):
    """Sonie de la fenêtre la plus forte, filtre K de la norme BS.1770 (44,1 kHz)."""
    if sr != SR: x = np.interp(np.arange(0, len(x) / sr, 1 / SR), np.arange(len(x)) / sr, x)
    y = lfilter([1.5308412300503478, -2.6509799951547297, 1.169079079921587], [1., -1.6636551132560204, .7125954280732254], x); y = lfilter([1., -2., 1.], [1., -1.9891696736297957, .9891990357870394], y); n = int(d * SR); y = np.pad(y, (n, n)); e = np.convolve(y ** 2, np.ones(n) / n, 'same'); return 10 * np.log10(e.max() + 1e-12)


def mp3(x, sr, debit, voies=1, ar=None):
    with tempfile.NamedTemporaryFile(suffix='.wav') as t: sf.write(t.name, x, sr, subtype='PCM_16'); return subprocess.run(['ffmpeg', '-v', 'error', '-i', t.name, '-ac', str(voies), '-c:a', 'libmp3lame', '-b:a', f'{debit}k', '-ar', str(ar or SR), '-f', 'mp3', '-write_xing', '0', '-'], capture_output=True).stdout


def un_bruit(q):
    import bruits
    W, n, v = q; r = bruits.RECETTES[n]; x, sr = sf.read(f'{W}/{n}.{v + 1}.wav' if r[1] > 1 else f'{W}/{n}.wav'); b = bool(r[3].get('boucle')); d = len(x) / sr; g = 10 ** ((NIVEAUX[n] - sonie(x, sr, .4 if b else .1)) / 20)
    if b: x = np.concatenate([x, x[:int(.4 * sr)]])                         # la boucle se referme n'importe où : pas de calage à l'échantillon
    return n, base64.b64encode(mp3(x, sr, r[2], 1, SR if r[2] >= 72 else 32000)).decode(), round(g, 3), round(d, 5) if b else 0


if __name__ == '__main__':
    quoi, W, S = sys.argv[1:4]; os.makedirs(S, exist_ok=True)
    if quoi == 'bruits':
        import bruits
        tout = ' '.join(LOTS.values()).split(); print('sans lot :', [n for n in bruits.RECETTES if n not in tout], '— inconnus :', [n for n in tout if n not in bruits.RECETTES], '— sans niveau :', [n for n in tout if n not in NIVEAUX])
        with ThreadPoolExecutor(4) as e:
            for lot, noms in LOTS.items():
                O, G, B = {}, {}, {}
                for n, b, g, d in e.map(un_bruit, [(W, n, v) for n in noms.split() for v in range(bruits.RECETTES[n][1])]):
                    O.setdefault(n, []).append(b); G.setdefault(n, []).append(g)
                    if d: B[n] = d
                t = "'use strict';\n/* Bruitages, lot « " + lot + " » : sources et licences dans outils/son/CREDITS.md */\nCine.sons(" + ','.join(json.dumps(q, separators=(',', ':')) for q in (O, B, G)) + ');\n'; open(f'{S}/{lot}.js', 'w').write(t); print(lot, sum(map(len, O.values())), 'sons', len(t) // 1024, 'Ko', {n: g for n, g in G.items() if max(g) > 1.6 or min(g) < .05})
    else:
        def une(n):
            x, sr = sf.read(f'{W}/{n}.wav'); t = "'use strict';\nCine.musique(" + json.dumps(n) + ',"' + base64.b64encode(mp3(x, sr, 96, 2)).decode() + '");\n'; open(f'{S}/musique-{n}.js', 'w').write(t); return n, len(t) // 1024, round(len(x) / sr, 1)
        with ThreadPoolExecutor(4) as e:
            for r in e.map(une, sys.argv[4:] or [f[:-4] for f in sorted(os.listdir(W)) if f.endswith('.wav')]): print(*r)
