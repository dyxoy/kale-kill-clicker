"""Assemble la bande-annonce : les images des plans et des cartons, les fondus, le son, les sous-titres.
python monter.py <dossier des images> <mix.wav> <sortie sans extension> [hd] [page] [page-hevc] [brouillon]      les images qui manquent sont grises"""
import sys, os, json, re, subprocess, numpy as np
from PIL import Image
D, SON, SORTIE = map(os.path.abspath, sys.argv[1:4]); ICI = os.path.dirname(os.path.abspath(__file__))
M = json.loads(subprocess.check_output(['node', '-e', f"console.log(JSON.stringify(require('{ICI}/montage.js')))"])); ips, L, H = M['ips'], M['L'], M['H']; F = D + '/../suite'; os.makedirs(F, exist_ok=True)
for f in os.listdir(F): os.remove(f'{F}/{f}')
Image.new('RGB', (L, H)).save(D + '/noir.jpg', quality=95); Image.new('RGB', (L, H), (70, 70, 78)).save(D + '/manque.jpg'); manque = 0


def valeur(liste, t):   # une envelope [t0, t1, de, à] : hors de l'intervalle, rien ne change
    for a, b, u, v in liste or []:
        if a - 1e-6 <= t < b - 1e-6: k = (t - a) / (b - a); k = k * k * (3 - 2 * k); return u + (v - u) * k


n = 0; trad = Image.open(D + '/sous-titre.png').convert('RGBA'); t0, t1 = M['traduction']; b0, b1 = M['bandeau']
for p in M['plans']:
    for i in range(round(p['d'] * ips)):
        t = p['t'] + i / ips; src = f"{D}/{p['id']}/{i:04d}.jpg" if 'f' in p or 'carton' in p else D + '/noir.jpg'
        if not os.path.exists(src): src = D + '/manque.jpg'; manque += 1
        k, b, dst = valeur(M['voiles'], t), valeur(M['blancs'], t), f'{F}/{n:05d}.jpg'; n += 1
        nom = b0 - 1e-6 <= t < b1 - 1e-6
        if k is None and b is None and not nom and not t0 <= t < t1: os.symlink(src, dst); continue
        im = Image.open(src).convert('RGB')
        if t0 <= t < t1: q = trad.copy(); a = min(1, (t - t0) / .12, (t1 - t) / .12); q.putalpha(q.getchannel('A').point(lambda v: int(v * a))); im.paste(q, (0, 0), q)
        if nom: q = Image.open(f'{D}/bandeau/{round((t - b0) * ips):04d}.png').convert('RGBA'); im.paste(q, (0, 0), q)
        if k is not None or b is not None:
            x = (np.asarray(im, np.float32) / 255) ** 2.2; x = x * (k ** 1.6 if k is not None else 1); x = x + (1 - x) * b if b is not None else x; im = Image.fromarray((np.clip(x, 0, 1) ** (1 / 2.2) * 255 + .5).astype(np.uint8))
        im.save(dst, quality=96, subsampling=0)
print(n, 'images,', manque, 'manquantes')

# les sous-titres français, dans un fichier à part et dans la vidéo (à activer dans le lecteur)
TX = {}; IC = f'{ICI}/../voix/scenario.txt'
for l in open(IC, encoding='utf8'):
    c = [x.strip() for x in l.split('|')]
    if len(c) >= 3 and re.match(r'^\d+\.\w+$', c[0]): TX[c[0]] = re.sub(r'\[[^\]]*\]\s*', '', c[2])
typo = lambda s: s.replace("'", '’').replace('...', '…'); h = lambda s: f"{int(s // 3600):02d}:{int(s // 60 % 60):02d}:{int(s % 60):02d},{int(round(s % 1 * 1000)) % 1000:03d}"; S = []
for i, q in enumerate(sorted(M['paroles'], key=lambda q: q['t'])): fin = q['t'] + q['dure'] + .35; suite = [z['t'] for z in M['paroles'] if z['t'] > q['t'] + .01]; S.append(f"{i + 1}\n{h(q['t'])} --> {h(min([fin] + suite))}\n{typo(q.get('texte') or TX[q['id']])}\n")
open(SORTIE + '.srt', 'w', encoding='utf8').write('\n'.join(S))

# les versions : toutes sortent de la même suite d'images
VERSIONS = {                                                                # hauteur, codec, débit vidéo et son en kb/s, préréglage
    'hd': (804, 'libx264', 2900, 192, 'slower'), 'page': (536, 'libx264', 1290, 128, 'slower'), 'page-hevc': (804, 'libx265', 1290, 128, 'medium'), 'brouillon': (536, 'libx264', 1200, 128, 'veryfast')}


def encoder(v):
    h_, codec, kb, son, pre = VERSIONS[v]; sortie = f'{SORTIE}-{v}'; E = ['-framerate', str(ips), '-i', F + '/%05d.jpg']; adoucir = 'hqdn3d=2:1.6:5:5,' if v != 'hd' else 'hqdn3d=1.2:1:3:3,'     # le grain de pellicule coûte cher et ne se voit pas sur un téléphone
    V = ['-vf', f'scale=-2:{h_}:flags=lanczos:in_range=pc:out_range=tv:out_color_matrix=bt709,{adoucir}format=yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-c:v', codec, '-preset', pre, '-b:v', f'{kb}k', '-g', '48', '-threads', '4']
    A = ['-i', SON, '-i', SORTIE + '.srt', '-map', '0:v', '-map', '1:a', '-map', '2:s', '-c:a', 'aac', '-b:a', f'{son}k', '-ar', '48000', '-c:s', 'mov_text', '-metadata:s:s:0', 'language=fra', '-disposition:s:0', '0', '-metadata', 'title=Arham Clicker, la bande-annonce', '-metadata', 'comment=Œuvre de fiction. Voix créées avec elevenlabs.io', '-movflags', '+faststart']
    ff = lambda *a: subprocess.run(['nice', 'ffmpeg', '-v', 'error', '-y', *a], check=True)
    if codec == 'libx265': P = lambda n: ['-tag:v', 'hvc1', '-x265-params', f'pass={n}:stats={sortie}.log:aq-mode=3:log-level=error:vbv-maxrate={kb * 4}:vbv-bufsize={kb * 6}:colorprim=bt709:transfer=bt709:colormatrix=bt709:range=limited']
    else: P = lambda n: ['-profile:v', 'high', '-maxrate', f'{kb * 4}k', '-bufsize', f'{kb * 6}k', '-x264-params', 'aq-mode=3:aq-strength=0.9', '-pass', str(n), '-passlogfile', sortie]
    ff(*E, *V, *P(1), '-an', '-f', 'null', '-'); ff(*E, *A[:4], *V, *P(2), *A[4:], sortie + '.mp4'); print(f"{sortie}.mp4  {os.path.getsize(sortie + '.mp4') / 1e6:.1f} Mo", flush=True)


for v in sys.argv[4:]: encoder(v)
