"""Les lèvres de chaque réplique, son par son : à lancer après monter.py.
   python levres.py <dossier des répliques .wav> <modèle de reconnaissance>  →  réécrit app/cine/dialogues.js
   La reconnaissance (sherpa-onnx, zipformer français) dit quand chaque lettre est prononcée ; le texte dit laquelle ; des règles de prononciation disent la forme.
   Deux suites de chiffres (base 36), vingt fois par seconde : l'ouverture (0 fermée … z grande), et la forme (0 étirée comme « i » … h neutre … z ronde comme « ou »)."""
import sys, os, re, json, difflib, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt
from scipy.ndimage import gaussian_filter1d
ICI = os.path.dirname(os.path.abspath(__file__)); APP = os.path.join(ICI, '..', '..', 'app', 'cine'); CADENCE, PAS = 20, 200
# motif, ouverture, forme, fermeture des lèvres ; le premier qui convient l'emporte
SONS = [(re.compile(m), *v) for m, *v in [
    (r'[mbp]+(?=[aeiouyéèêàâîôûœùlrh])|[mbp]+(?=e?s?$)', .2, 0, 1), (r'ph|[fv]+', .25, 0, .55), (r'ch|sh', .3, .65, 0), (r'j|g(?=[eiéèêî])', .3, .6, 0), (r'qu|gu(?=[eiéè])', .4, 0, 0),
    (r'eaux?|aux?', .55, .8, 0), (r'o[uùû]', .35, 1, 0), (r'o[iî]n', .7, .2, 0), (r'o[iî]', .85, .35, 0), (r'o[nm](?![aeiouyéèênm])', .5, .75, 0), (r'œu|œ|e[uû]', .6, .5, 0), (r'[oô]', .7, .6, 0),
    (r'ien', .7, -.35, 0), (r'(?:ai|ei|y|i)[nm](?![aeiouyéèênm])', .75, -.25, 0), (r'(?:[ae][nm])(?![aeiouyéèênm])', .9, .15, 0), (r'un(?![aeiouyéèên])', .7, .1, 0), (r'(?<=[aeou])ent$', 0, 0, 0), (r'[uûü]', .4, .9, 0),
    (r'a[iî]|ei|è|ê|ë|e(?=[lrsttcf][^aeiouy]|tt|ss|ll|rr)', .8, -.45, 0), (r'é|ez$|er$|et$|es$(?<=^.es)', .6, -.55, 0), (r'a[yi]', .7, -.5, 0), (r'[aàâ]', 1, -.1, 0), (r'(?:il|ill)(?=[^aeiouy]|$)', .4, -.7, 0), (r'[iîïy]', .4, -.85, 0),
    (r'e$|es$', .3, .1, 0), (r'e', .5, .15, 0), (r'[sz]+|c(?=[eiéèêy])|ç', .25, -.3, 0), (r'[tdnl]+', .35, -.1, 0), (r'[rkgcq]+|x', .45, 0, 0), (r'h', 0, None, 0)]]
MUETTE = re.compile(r'(?<=[^cfrlq])[sxtdpz]+$')               # « temps », « tous les » : la fin ne se prononce pas

def lettres(texte):
    """Le texte en minuscules, sans indications ni ponctuation ; et pour chaque mot, ses sons : (première lettre, dernière + 1, ouverture, forme, fermeture)."""
    t = re.sub(r'\s*\[[^\]]*\]\s*', ' ', texte).lower().replace('’', "'"); out, S = [], []
    for m in re.finditer(r"[a-zà-ÿœ]+", t):
        mot, i0 = m.group(), len(out); out += list(mot); i, fin = 0, len(mot); q = MUETTE.search(mot); fin = q.start() if q and q.start() > 1 and mot not in ('tous', 'fils', 'sept', 'huit', 'six', 'dix', 'est', 'ouest', 'sud', 'cap', 'coup') else fin
        while i < fin:
            for r, ouv, f, clos in SONS:
                g = r.match(mot, i)
                if g and g.end() > i: S.append((i0 + i, i0 + min(g.end(), fin), ouv, f, clos)); i = g.end(); break
            else: i += 1
    return out, S

def souffle(x, sr):
    """Le volume de la voix, 0 à 1, deux cents fois par seconde."""
    y = sosfilt(butter(2, [180, 3500], 'band', fs=sr, output='sos'), x); h = sr / PAS; n = int(np.ceil(len(y) / h)); a = np.r_[0, np.cumsum(y ** 2)]; b = lambda i: np.clip((i * h).astype(int), 0, len(y)); k = np.arange(n); e = 10 * np.log10((a[b(k + 5)] - a[b(k - 4)]) / (9 * h) + 1e-12); return np.clip((e - np.percentile(e, 99) + 25) / 22, 0, 1)

def bouche(x, sr, texte, jetons, retard):
    v = souffle(x, sr); n = len(v); L, S = lettres(texte); T = np.full(len(L) + 1, np.nan); lus, tl = [], []; parle = np.nonzero(v > .30)[0]; deb, fin = parle[0] / PAS, parle[-1] / PAS
    for k, (j, t) in enumerate(jetons):                      # chaque morceau reconnu étale ses lettres jusqu'au suivant
        q = re.sub(r"[^a-zà-ÿœ]", '', j.lower()); u = jetons[k + 1][1] if k + 1 < len(jetons) else t + .15; d = min(u - t, .07 * max(1, len(q)) + .05)
        for i, c in enumerate(q): lus.append(c); tl.append(t - retard + d * i / max(1, len(q)) if t - retard > deb - .10 else np.nan)      # une lettre « entendue » avant la voix ne compte pas
    communs = difflib.SequenceMatcher(None, L, lus, autojunk=False).get_matching_blocks(); taux = sum(m for _, _, m in communs) / max(1, len(L))
    for a, b, m in communs: T[a:a + m] = tl[b:b + m]
    if taux < .6: q = np.cumsum(v > .3); T = np.interp(np.arange(len(T)) / len(L) * q[-1], q, np.arange(n) / PAS); ok = np.arange(len(T))      # une autre langue : les lettres se partagent les moments où l'on parle
    if np.isnan(T[0]): T[0] = min(deb, np.nanmin(T))
    T[-1] = max(fin, np.nanmax(T[:-1]) + .06); ok = np.nonzero(~np.isnan(T))[0]; T = np.maximum.accumulate(np.interp(np.arange(len(T)), ok, T[ok])); O, F, C, P = np.full(n, .5), np.zeros(n), np.zeros(n), np.zeros(n)
    for a, b, ouv, f, clos in S:
        i, j = int(T[a] * PAS), int(max(T[b], T[a] + .045) * PAS); j = min(j, i + int(.26 * PAS)); i, j = max(0, i), min(n, j)
        if clos: m = (i + j) // 2; w = int(.035 * PAS) + 1; C[max(0, m - w):m + w] = np.maximum(C[max(0, m - w):m + w], clos)
        O[i:j] = ouv; P[i:j] = 1
        if f is not None: F[i:j] = f
    O = gaussian_filter1d(O, .030 * PAS); F = gaussian_filter1d(F, .040 * PAS); C = np.minimum(1, gaussian_filter1d(C, .012 * PAS) * 1.15); v = np.maximum(v, .42 * gaussian_filter1d(P, .030 * PAS)); w = v ** .8 * (.30 + .85 * O) * (1 - C); F = F * np.clip(gaussian_filter1d(v, .05 * PAS) / .35, 0, 1)
    g = lambda s, k: np.interp(np.arange(int(np.ceil(n / PAS * CADENCE)) + 1) / CADENCE * PAS, np.arange(n), s); return np.clip(g(w, 0), 0, 1), np.clip(g(F, 0), -1, 1), taux
code = lambda s: ''.join('0123456789abcdefghijklmnopqrstuvwxyz'[int(round(v))] for v in s)

if __name__ == '__main__':
    import sherpa_onnx
    dossier, M = sys.argv[1], sys.argv[2] + '/'; R = sherpa_onnx.OnlineRecognizer.from_transducer(tokens=M + 'tokens.txt', encoder=M + 'encoder.onnx', decoder=M + 'decoder.onnx', joiner=M + 'joiner.onnx', num_threads=1, decoding_method='modified_beam_search', max_active_paths=8)
    def reconnaitre(x, sr):
        s = R.create_stream(); s.accept_waveform(sr, np.concatenate([np.zeros(int(sr * .4)), x, np.zeros(int(sr * 2.2))]).astype(np.float32)); s.input_finished()
        while R.is_ready(s): R.decode_stream(s)
        q = R.get_result_all(s); return [(j, t - .4) for j, t in zip(q.tokens, q.timestamps)]
    Q = {}
    for l in open(ICI + '/scenario.txt', encoding='utf8'):
        if l.strip() and l[0] != '#':
            l = l.rstrip('\n').split(' | '); p = f'{dossier}/{l[0]}.wav'
            if os.path.exists(p): x, sr = sf.read(p); Q[l[0]] = (x, sr, l[2], reconnaitre(x, sr))
    E = []                                                   # le retard de la reconnaissance : l'écart entre la reprise de la voix après un silence et la lettre qui suit
    for x, sr, _, J in Q.values():
        v = souffle(x, sr) > .35; i = [k for k in np.nonzero(v[1:] & ~v[:-1])[0] if not v[max(0, k - 40):k].any()]
        for k in i:
            s = [t for j, t in J if re.search('[a-zà-ÿ]', j.lower()) and -.05 < t - k / PAS < .5]
            if s: E.append(s[0] - k / PAS)
    retard = float(np.median(E)); print(f'{len(Q)} répliques, retard {retard:.3f} s sur {len(E)} reprises (de {np.percentile(E, 10):.2f} à {np.percentile(E, 90):.2f})')
    f = APP + '/dialogues.js'; s = open(f, encoding='utf8').read(); bas = []
    for k, (x, sr, texte, J) in Q.items():
        w, r, taux = bouche(x, sr, texte, J, retard); bas.append((round(taux, 2), k)); m = re.search(r"^  '" + re.escape(k) + r"': (\[.*?\])(,?)$", s, re.M); d = json.loads(m.group(1))[:3] + [code(w * 35), code((r + 1) * 17.5)]; s = s[:m.start(1)] + json.dumps(d, ensure_ascii=False, separators=(',', ':')) + s[m.end(1):]
    open(f, 'w', encoding='utf8').write(s); print('les moins bien reconnues :', sorted(bas)[:10])
    if len(sys.argv) > 3:
        for k in sys.argv[3].split(','):
            x, sr, texte, J = Q[k]; w, r, _ = bouche(x, sr, texte, J, retard); print('\n', k, texte); print(' '.join(f"{j.strip()}@{t - retard:.2f}" for j, t in J)); print(' '.join(f'{i / CADENCE:.2f}:{int(a * 9)}{"O" if b > .45 else "o" if b > .15 else "I" if b < -.45 else "i" if b < -.15 else "-"}' for i, (a, b) in enumerate(zip(w, r))))
