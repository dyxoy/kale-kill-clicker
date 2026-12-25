"""Assemble la bande-annonce : les images des plans et des cartons, les fondus, le son, les sous-titres.
python monter.py <dossier des images> <mix.wav> <sortie sans extension> [débit vidéo en kb/s] [hauteur]      BROUILLON=1 : encodage rapide, les images qui manquent sont grises"""
import sys, os, json, re, subprocess, numpy as np
from PIL import Image
D, SON, SORTIE = sys.argv[1:4]; DEBIT = int(sys.argv[4]) if len(sys.argv) > 4 else 0; HAUT = int(sys.argv[5]) if len(sys.argv) > 5 else 804; ICI = os.path.dirname(os.path.abspath(__file__)); VITE = os.environ.get('BROUILLON'); D = os.path.abspath(D)
M = json.loads(subprocess.check_output(['node', '-e', f"console.log(JSON.stringify(require('{ICI}/montage.js')))"])); ips, L, H = M['ips'], M['L'], M['H']; F = D + '/../suite'; os.makedirs(F, exist_ok=True)
for f in os.listdir(F): os.remove(f'{F}/{f}')
Image.new('RGB', (L, H)).save(D + '/noir.jpg', quality=95); Image.new('RGB', (L, H), (70, 70, 78)).save(D + '/manque.jpg'); manque = 0


def valeur(liste, t):   # une envelope [t0, t1, de, à] : hors de l'intervalle, rien ne change
    for a, b, u, v in liste or []:
        if a - 1e-6 <= t < b - 1e-6: k = (t - a) / (b - a); k = k * k * (3 - 2 * k); return u + (v - u) * k


n = 0; trad = Image.open(D + '/sous-titre.png').convert('RGBA'); t0, t1 = M['traduction']
for p in M['plans']:
    for i in range(round(p['d'] * ips)):
        t = p['t'] + i / ips; src = f"{D}/{p['id']}/{i:04d}.jpg" if 'f' in p or 'carton' in p else D + '/noir.jpg'
        if not os.path.exists(src): src = D + '/manque.jpg'; manque += 1
        k, b, dst = valeur(M['voiles'], t), valeur(M['blancs'], t), f'{F}/{n:05d}.jpg'; n += 1
        if k is None and b is None and not t0 <= t < t1: os.symlink(src, dst); continue
        im = Image.open(src).convert('RGB')
        if t0 <= t < t1: q = trad.copy(); a = min(1, (t - t0) / .12, (t1 - t) / .12); q.putalpha(q.getchannel('A').point(lambda v: int(v * a))); im.paste(q, (0, 0), q)
        if k is not None or b is not None:
            x = (np.asarray(im, np.float32) / 255) ** 2.2; x = x * (k ** 1.6 if k is not None else 1); x = x + (1 - x) * b if b is not None else x; im = Image.fromarray((np.clip(x, 0, 1) ** (1 / 2.2) * 255 + .5).astype(np.uint8))
        im.save(dst, quality=96, subsampling=0)
print(n, 'images,', manque, 'manquantes')

# les sous-titres français, dans un fichier à part et dans la vidéo (à activer dans le lecteur)
TX = {}; IC = f'{ICI}/../voix/scenario.txt'
for l in open(IC, encoding='utf8'):
    c = [x.strip() for x in l.split('|')]
    if len(c) >= 3 and re.match(r'^\d+\.\w+$', c[0]): TX[c[0]] = re.sub(r'\[[^\]]*\]\s*', '', c[2])
h = lambda s: f"{int(s // 3600):02d}:{int(s // 60 % 60):02d}:{int(s % 60):02d},{int(round(s % 1 * 1000)) % 1000:03d}"; S = []
for i, q in enumerate(sorted(M['paroles'], key=lambda q: q['t'])): fin = q['t'] + q['dure'] + .35; suite = [z['t'] for z in M['paroles'] if z['t'] > q['t'] + .01]; S.append(f"{i + 1}\n{h(q['t'])} --> {h(min([fin] + suite))}\n{q.get('texte') or TX[q['id']]}\n")
open(SORTIE + '.srt', 'w', encoding='utf8').write('\n'.join(S))

E = ['-framerate', str(ips), '-i', F + '/%05d.jpg', '-i', SON, '-i', SORTIE + '.srt']; V = ['-vf', f'scale=-2:{HAUT}:flags=lanczos:in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-c:v', 'libx264', '-profile:v', 'high', '-g', '48', '-pix_fmt', 'yuv420p', '-x264-params', 'aq-mode=3:aq-strength=0.9:deblock=-1,-1']
A = ['-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-c:s', 'mov_text', '-metadata:s:s:0', 'language=fra', '-metadata:s:s:0', 'title=Français', '-disposition:s:0', '0', '-metadata', 'title=Arham Clicker — bande-annonce', '-metadata', 'comment=Œuvre de fiction. Voix créées avec elevenlabs.io', '-movflags', '+faststart', '-map', '0:v', '-map', '1:a', '-map', '2:s', '-shortest']
ff = lambda *a: subprocess.run(['ffmpeg', '-v', 'error', '-y', *a], check=True)
if VITE: ff(*E, *V, '-preset', 'veryfast', '-crf', '26', *A, SORTIE + '.mp4')
elif DEBIT:
    ff(*E[:4], *V, '-preset', 'slow', '-b:v', f'{DEBIT}k', '-pass', '1', '-passlogfile', SORTIE, '-an', '-f', 'null', '-'); ff(*E, *V, '-preset', 'slower', '-b:v', f'{DEBIT}k', '-maxrate', f'{DEBIT * 4}k', '-bufsize', f'{DEBIT * 6}k', '-pass', '2', '-passlogfile', SORTIE, *A, SORTIE + '.mp4')
else: ff(*E, *V, '-preset', 'slow', '-crf', '18', *A, SORTIE + '.mp4')
print(f"{SORTIE}.mp4  {os.path.getsize(SORTIE + '.mp4') / 1e6:.1f} Mo")
