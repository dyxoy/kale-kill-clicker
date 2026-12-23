"""Mouvements d'acteurs : lit les BVH de la base CMU (mocap.cs.cmu.edu, usage libre) et les reporte sur notre squelette."""
import os
import numpy as np

CMU = os.environ.get('CMU_MOCAP', '/home/user/una-dinosauria/cmu-mocap/data')

def rot(axe, deg):
    """Matrices de rotation (n,3,3) autour d'un axe du repère."""
    a = np.radians(np.asarray(deg, float)); c, s = np.cos(a), np.sin(a); m = np.zeros(a.shape + (3, 3))
    i, j, k = {'X': (0, 1, 2), 'Y': (1, 2, 0), 'Z': (2, 0, 1)}[axe]
    m[..., i, i] = 1; m[..., j, j] = c; m[..., k, k] = c; m[..., j, k] = -s; m[..., k, j] = s
    return m

class Bvh:
    def __init__(self, nom, pas=4):
        """nom : '02_07' ; pas : une image gardée sur `pas` (la base est à 120 images par seconde)."""
        self.noms, self.parent, self.offset, canaux = [], [], [], []
        pile, bout = [], False
        lignes = open(f'{CMU}/{int(nom.split("_")[0]):03d}/{nom}.bvh').read().split('\n')
        for n, l in enumerate(lignes):
            p = l.split()
            if not p: continue
            if p[0] in ('ROOT', 'JOINT'): self.noms.append(p[1]); self.parent.append(pile[-1] if pile else -1); cours = len(self.noms) - 1
            elif p[0] == 'End': bout = True
            elif p[0] == '{': pile.append(-9 if bout else cours)
            elif p[0] == '}':
                if pile.pop() == -9: bout = False
            elif p[0] == 'OFFSET' and not bout: self.offset.append([float(x) for x in p[1:4]])
            elif p[0] == 'CHANNELS': canaux.append(p[2:])
            elif p[0] == 'Frames:': debut = n + 2; break
        d = np.array([[float(x) for x in l.split()] for l in lignes[debut:] if l.strip()])
        self.base = d[:1]; d = d[1::pas]           # la première image est une pose de repère
        self.offset = np.array(self.offset); self.n = len(d); self.ips = 120 / pas
        k = 0; self.local = []
        for c in canaux:
            r = np.broadcast_to(np.eye(3), (self.n, 3, 3)).copy()
            for x in c:
                if x.endswith('position'):
                    if x == 'Xposition': self.racine = d[:, k:k + 3].copy()
                else: r = r @ rot(x[0], d[:, k])
                k += 1
            self.local.append(r)
        self.i = {n: k for k, n in enumerate(self.noms)}
        self.G = [None] * len(self.noms); self.P = [None] * len(self.noms)
        for j, p in enumerate(self.parent):
            if p < 0: self.G[j] = self.local[j]; self.P[j] = self.racine + self.offset[j]
            else: self.G[j] = self.G[p] @ self.local[j]; self.P[j] = self.P[p] + np.einsum('nij,j->ni', self.G[p], self.offset[j])
        self.G = np.array(self.G); self.P = np.array(self.P)      # (os, images, …)
        self.repos = np.zeros((len(self.noms), 3))
        for j, p in enumerate(self.parent): self.repos[j] = self.offset[j] + (self.repos[p] if p >= 0 else 0)

def planche(nom, fichier, debut=0, fin=None, colonnes=14, cote=110, pas=4, tous=None, vue=0):
    """Bonshommes de fil de fer, une image tous les `tous` : pour choisir un geste. L'heure est en images à 30/s."""
    from PIL import Image, ImageDraw
    b = Bvh(nom, pas); fin = min(fin or b.n, b.n); tous = tous or max(1, (fin - debut) // (colonnes * 3)); im = list(range(debut, fin, tous))
    lignes = (len(im) + colonnes - 1) // colonnes; img = Image.new('RGB', (colonnes * cote, lignes * int(cote * 1.25)), (18, 22, 28)); d = ImageDraw.Draw(img)
    h = b.P[:, :, 1].max() - b.P[:, :, 1].min(); e = cote * .95 / max(h, 28)
    a = np.radians(vue); ux = np.array([np.cos(a), 0, np.sin(a)])
    for q, f in enumerate(im):
        x0, y0 = (q % colonnes) * cote + cote / 2, (q // colonnes) * int(cote * 1.25) + cote * 1.12
        c = b.P[0, f]; bas = b.P[:, :, 1].min()
        for j, p in enumerate(b.parent):
            if p < 0: continue
            A, B = b.P[p, f], b.P[j, f]; n = b.noms[j]
            col = (90, 200, 255) if n.startswith(('Left', 'LH', 'LT')) else (255, 140, 80) if n.startswith(('Right', 'RH', 'RT')) else (220, 220, 220)
            d.line([(x0 + (A - c) @ ux * e, y0 - (A[1] - bas) * e), (x0 + (B - c) @ ux * e, y0 - (B[1] - bas) * e)], fill=col, width=2)
        d.text((x0 - cote / 2 + 3, y0 - cote * 1.1), str(f), fill=(150, 160, 170))
    img.save(fichier)
