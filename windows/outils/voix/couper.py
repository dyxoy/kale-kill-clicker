"""Contrôle et découpe une prise : repère les mots (Zipformer français), retrouve chaque réplique du scénario, relit chaque morceau (Whisper), mesure le son.
   python couper.py <dossier des modèles> <prise.mp3> <dossier de sortie> <voix> <repères séparés par des virgules>"""
import sys, os, re, json, unicodedata, subprocess, numpy as np, soundfile as sf, sherpa_onnx
SR = 44100
def lire(p, sr=SR): r = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-ac', '1', '-ar', str(sr), '-f', 'f32le', '-'], capture_output=True, check=True); return np.frombuffer(r.stdout, np.float32).copy()
def plat(t): t = unicodedata.normalize('NFD', t.lower().replace('œ', 'oe')); t = ''.join(c for c in t if unicodedata.category(c) != 'Mn'); return re.sub(r'[^a-z0-9]+', ' ', t).split()
NB = {'130': 'cent trente', '19': 'dix neuf', '80': 'quatre vingts', '30': 'trente', '200': 'deux cents', '23': 'vingt trois', '15': 'quinze', '14': 'quatorze', '60': 'soixante', '3500': 'trois mille cinq cents', '600': 'six cents', '20': 'vingt', '100000': 'cent mille'}
def a16(x): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-ar', '16000', '-f', 'f32le', '-'], input=x.astype(np.float32).tobytes(), capture_output=True, check=True).stdout, np.float32)
def reconnaitre(modele, x):
    m = modele + '/kroko/'; R = sherpa_onnx.OnlineRecognizer.from_transducer(tokens=m + 'tokens.txt', encoder=m + 'encoder.onnx', decoder=m + 'decoder.onnx', joiner=m + 'joiner.onnx', num_threads=2, decoding_method='modified_beam_search', enable_endpoint_detection=False); s = R.create_stream(); s.accept_waveform(16000, np.concatenate([a16(x), np.zeros(12000, np.float32)])); s.input_finished()
    while R.is_ready(s): R.decode_stream(s)
    return R.get_result(s), list(zip(R.tokens(s), R.timestamps(s)))
class Relire:
    def __init__(self, modele, langue='fr'): m = modele + '/turbo/turbo-'; self.R = sherpa_onnx.OfflineRecognizer.from_whisper(encoder=m + 'encoder.int8.onnx', decoder=m + 'decoder.int8.onnx', tokens=m + 'tokens.txt', language=langue, task='transcribe', num_threads=3)
    def __call__(self, x): s = self.R.create_stream(); s.accept_waveform(16000, np.concatenate([np.zeros(4800, np.float32), a16(x), np.zeros(8000, np.float32)])); self.R.decode_stream(s); return s.result.text.strip()
def mots(jetons):
    M = []
    for t, d in jetons:
        if t.startswith((' ', '▁')) or not M: M.append([t.strip(' ▁'), d])
        else: M[-1][0] += t
    out = []
    for m, d in M:
        for k, q in enumerate(plat(m)): out.append((q, d + k * .05))
    return out
def aligner(A, B):
    """Meilleur alignement des mots attendus A sur les mots reconnus B → pour chaque mot de A, un indice de B ou None."""
    import difflib
    n, m = len(A), len(B); D = np.zeros((n + 1, m + 1)); D[:, 0] = np.arange(n + 1); D[0] = np.arange(m + 1)
    cout = lambda a, b: 0 if a == b else 1.4 * (1 - difflib.SequenceMatcher(None, a, b).ratio())
    for i in range(1, n + 1):
        for j in range(1, m + 1): D[i, j] = min(D[i - 1, j] + 1, D[i, j - 1] + 1, D[i - 1, j - 1] + cout(A[i - 1], B[j - 1]))
    i, j, R = n, m, [None] * n
    while i and j:
        if abs(D[i, j] - D[i - 1, j - 1] - cout(A[i - 1], B[j - 1])) < 1e-9: R[i - 1] = j - 1; i -= 1; j -= 1
        elif abs(D[i, j] - D[i - 1, j] - 1) < 1e-9: i -= 1
        else: j -= 1
    return R
def niveau(x, pas=.01): h = int(pas * SR); n = len(x) // h; return 20 * np.log10(np.sqrt((x[:n * h].reshape(n, h) ** 2).mean(1)) + 1e-7)
if __name__ == '__main__':
    modele, prise, sortie, voix, rep = sys.argv[1:6]; rep = rep.split(','); ici = os.path.dirname(os.path.abspath(__file__)); L = {l.split(' | ')[0]: l.rstrip('\n').split(' | ') for l in open(ici + '/scenario.txt', encoding='utf8') if l.strip() and l[0] != '#'}
    x = lire(prise); db = niveau(x); texte, jet = reconnaitre(modele, x); B = mots(jet); A, qui = [], []
    for r in rep:
        assert L[r][1] == voix, (r, L[r][1]); t = re.sub(r'\[[^\]]*\]', '', L[r][3] if len(L[r]) > 3 else L[r][2])
        for k, v in NB.items(): t = re.sub(r'\b' + k + r'\b', v, t)
        for m in plat(t): A.append(m); qui.append(r)
    al = aligner(A, [b[0] for b in B]); parle = np.percentile(db, 85); seuil = parle - 32; muet = db < seuil; print(f'{prise.split("/")[-1]} : {len(x)/SR:.1f} s, crête {20*np.log10(np.abs(x).max()):.1f} dB, parole {parle:.1f} dB, fond {np.percentile(db, 3)-parle:.1f} dB, collés {np.mean(np.abs(x) > .985*np.abs(x).max())*1e4:.1f}/10000'); bornes = []
    # chaque coupe : le plus long silence entre le dernier mot d'une réplique et le premier de la suivante
    prem = {r: next((B[al[i]][1] for i in range(len(A)) if qui[i] == r and al[i] is not None), None) for r in rep}; der = {r: next((B[al[i]][1] for i in reversed(range(len(A))) if qui[i] == r and al[i] is not None), None) for r in rep}; coupes = [0.]
    for a, b in zip(rep, rep[1:]):
        t0, t1 = der[a], prem[b]
        if t0 is None or t1 is None: print('  introuvable :', a if t0 is None else b, '| reconnu :', texte); sys.exit(1)
        i0, i1 = int(max(0, t0) * 100), int(t1 * 100) + 12; best, k = (0, (t0 + t1) / 2), i0
        while k < i1:
            if muet[min(k, len(muet) - 1)]:
                j = k
                while j < len(muet) and muet[j]: j += 1
                if j - k > best[0]: best = (j - k, (k + j) / 200)
                k = j
            k += 1
        coupes.append(best[1]); bornes.append(best[0] / 100)
    relire = Relire(modele, 'it' if voix == 'italien' else 'fr'); coupes.append(len(x) / SR); os.makedirs(sortie, exist_ok=True); info = {}
    for n, r in enumerate(rep):
        a, b = int(coupes[n] * 100), int(coupes[n + 1] * 100); w = np.where(~muet[a:b])[0]
        if not len(w): print('  VIDE', r); continue
        d, f = max(0, (a + w[0]) / 100 - .06), min(len(x) / SR, (a + w[-1] + 1) / 100 + .22); y = x[int(d * SR):int(f * SR)].copy(); q = int(.012 * SR); y[:q] *= np.linspace(0, 1, q); q = int(.10 * SR); y[-q:] *= np.linspace(1, 0, q) ** 1.5; sf.write(f'{sortie}/{r}.wav', y, SR, subtype='PCM_24'); at = [A[i] for i in range(len(A)) if qui[i] == r]; en = [B[al[i]][0] if al[i] is not None else '—' for i in range(len(A)) if qui[i] == r]; faux = [f'{p}≠{z}' for p, z in zip(at, en) if p != z]; info[r] = round(len(y) / SR, 2); print(f'  {r:5} {len(y)/SR:5.2f} s  pause {bornes[n] if n < len(bornes) else 0:.2f}  {len(at)/max(.1, len(y)/SR):.1f} mots/s  {relire(y)}')
    json.dump(info, open(f'{sortie}/{voix}-{rep[0]}.json', 'w'))
