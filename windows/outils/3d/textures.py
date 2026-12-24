"""Les matières photographiques : couleur et relief, répétables, rangées en couches.
   python textures.py <dossier de sortie> [noms...]
   Sources CC0 (ambientCG), lues dans des dépôts publics clonés : chemins dans SOURCES. Le reste est calculé ici (neige, brique, torchis, écorce...).
   Chaque matière devient <nom>.js : une image couleur (webp) et une image de relief (pente x, pente y, hauteur côte à côte, en gris)."""
import sys, os, io, base64, json
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
from scipy.spatial import cKDTree

S_ = os.environ.get('TEXTURES', '/tmp/claude-0/s/294529652808/scratchpad/tex')
HT = '/home/user/zylann/godot_hterrain_demo/addons/zylann.hterrain_demo/textures/ground/src'
T3 = '/home/user/tokisangames/terrain3d/project/demo/assets/textures'
MK = S_ + '/mk'; TM = S_ + '/tm/threejs_materials/pbr_properties/_assets'
N = 1024

# ── outils ──
def lire(p, n=N, gris=False):
    im = Image.open(p); im = im.convert('L' if gris else 'RGB') if im.mode not in ('I;16', 'I') else im
    a = np.asarray(im, float); a = a / (65535 if a.max() > 255 else 255)
    if a.shape[0] != n or a.shape[1] != n: a = np.stack([np.asarray(Image.fromarray(c.astype(np.float32)).resize((n, n), Image.LANCZOS)) for c in (a if a.ndim == 3 else a[..., None]).transpose(2, 0, 1)], -1); a = a if a.shape[2] > 1 else a[..., 0]
    return np.clip(a, 0, 1)
flou = lambda h, s: nd.gaussian_filter(h, s, mode='wrap')
norme = lambda h: (h - h.min()) / (np.ptp(h) + 1e-12)
lisse = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
hx = lambda h: np.array([int(h[k:k + 2], 16) for k in (1, 3, 5)]) / 255.
lum = lambda c: c @ np.array([.2126, .7152, .0722])
def centre(h): h = h - h.mean(); return h / (h.std() + 1e-12)

def spectre(graine, pente=2., bas=1, haut=512, sx=1., sy=1., n=N):
    """Bruit répétable : un spectre en 1/f^pente entre deux fréquences (cycles par image), étiré si sx, sy diffèrent."""
    r = np.random.RandomState(graine); w = np.fft.fft2(r.randn(n, n)); f = np.fft.fftfreq(n) * n; X, Y = np.meshgrid(f * sx, f * sy); k = np.hypot(X, Y); k[0, 0] = 1
    m = k ** (-pente / 2) * (1 / (1 + (bas / np.maximum(k, 1e-6)) ** 8)) * (1 / (1 + (k / haut) ** 8)); m[0, 0] = 0
    return centre(np.real(np.fft.ifft2(w * m)))

def deformer(h, dx, dy):
    """Tire l'image : chaque point va chercher sa valeur un peu plus loin."""
    n = h.shape[0]; j, i = np.meshgrid(np.arange(n), np.arange(n)); q = [i + dy, j + dx]
    return nd.map_coordinates(h, q, order=1, mode='grid-wrap') if h.ndim == 2 else np.stack([nd.map_coordinates(h[..., k], q, order=1, mode='grid-wrap') for k in range(h.shape[2])], -1)

def cellules(points, n=N, k=2, sx=1., sy=1.):
    """Distances aux k points les plus proches (et leurs numéros), sur un tore de côté 1."""
    j, i = np.meshgrid((np.arange(n) + .5) / n, (np.arange(n) + .5) / n); t = cKDTree(points * [sx, sy], boxsize=[sx, sy]); return t.query(np.stack([j.ravel() * sx, i.ravel() * sy], 1), k=k, workers=-1)

def semis(nb, graine, ecart=.7):
    """Des points répartis sans trous ni tas, sur un tore."""
    r = np.random.RandomState(graine); p = r.rand(nb, 2)
    for _ in range(12):
        q = r.rand(nb * 14, 2); _, i = cKDTree(p, boxsize=1).query(q); m = np.zeros((nb, 2)); c = np.bincount(i, minlength=nb)[:, None]; d = q - p[i]; d -= np.round(d)
        for a in (0, 1): m[:, a] = np.bincount(i, d[:, a], nb)
        p = (p + ecart * m / np.maximum(c, 1)) % 1
    return p

def pente(h, force):
    """Pentes (x, y) d'une hauteur en « pixels » : y descend dans l'image, comme v dans la texture."""
    gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / 2 * force; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) / 2 * force; l = np.sqrt(1 + gx * gx + gy * gy); return -gx / l, -gy / l

def depuis_normale(nm, h, y=None):
    """Lit une carte de normales, remet y dans notre sens en la comparant à la hauteur."""
    nx, ny = nm[..., 0] * 2 - 1, nm[..., 1] * 2 - 1; px, py = pente(flou(h, 1.), 40); cx, cy = np.corrcoef(nx.ravel(), px.ravel())[0, 1], np.corrcoef(ny.ravel(), py.ravel())[0, 1]
    print(f'   normales : accord x {cx:.2f}, y {cy:.2f}'); return nx * (1 if cx > 0 else -1), ny * (1 if (cy if y is None else y) > 0 else -1)

def etaler(c, fond=26, force=.75):
    """Ôte les grandes taches d'une photo : on ne doit pas reconnaître le carreau quand il se répète."""
    m = c.mean((0, 1)); return np.clip(c - (flou3(c, fond * N / 1024) - m) * force, 0, 1)
flou3 = lambda c, s: np.stack([flou(c[..., k], s) for k in range(3)], -1)

def raccorder(c, bande=.12):
    """Rend une image répétable : on la fond avec elle-même décalée d'une demi-largeur, le long d'une couture sinueuse."""
    n = c.shape[0]; q = c if c.ndim == 3 else c[..., None]; w = spectre(4, 2, 2, 60, n=n) * .035
    for ax in (0, 1):
        d = np.roll(q, n // 2, ax); t = (np.arange(n) + .5) / n; t = np.minimum(t, 1 - t); t = t[None, :] if ax == 1 else t[:, None]; m = lisse(bande * .35, bande, t + w * .5)[..., None]; q = q * m + d * (1 - m)
    return q if c.ndim == 3 else q[..., 0]

# ── photos libres ──
def photo(col, nrm, haut=None, aplat=.6, lumiere=1., sat=1., rend=None):
    c = lire(col); g = lire(nrm); h = lire(haut, gris=True) if haut else norme(flou(lum(c), 1)); nx, ny = depuis_normale(g, h); c = etaler(c, force=aplat); l = lum(c)[..., None]; c = np.clip((l + (c - l) * sat) * lumiere, 0, 1); return (c, nx, ny, h) if rend is None else rend(c, nx, ny, h)

def avec_alpha(p, q, **k):
    """Terrain3D range la hauteur dans l'alpha de la couleur."""
    a = np.asarray(Image.open(p).convert('RGBA'), float) / 255; g = np.asarray(Image.open(q).convert('RGBA'), float) / 255; c, h = a[..., :3], a[..., 3]; nx, ny = depuis_normale(g, h); return etaler(c, force=k.get('aplat', .6)), nx, ny, h

def falaise(): return avec_alpha(T3 + '/rock023_alb_ht.png', T3 + '/rock023_nrm_rgh.png')
def rocher(): return photo(HT + '/rocks07/Rocks07_col.png', HT + '/rocks07/Rocks07_nrm.jpg', HT + '/rocks07/Rocks07_disp.jpg', aplat=.5)
def pierre(): return photo(MK + '/Rock020_1K_Color.jpg', MK + '/Rock020_1K_Normal.jpg', MK + '/Rock020_1K_Displacement.jpg', aplat=.7)
def herbe(): return avec_alpha(T3 + '/ground037_alb_ht.png', T3 + '/ground037_nrm_rgh.png')
def feuilles(): return photo(HT + '/leaves/leaves_albedo.png', HT + '/leaves/leaves_normal.png', HT + '/leaves/leaves_depth.png')
def terre():
    c, nx, ny, h = photo(HT + '/sand/sand_albedo.png', HT + '/sand/sand_normal.png', HT + '/sand/sand_depth.png', aplat=.8); return c, nx, ny, h
def marbre(): return photo(MK + '/Marble006_1K_Color.jpg', MK + '/Marble006_1K_Normal.jpg', MK + '/Marble006_1K_Displacement.jpg', aplat=.25)

# ── matières calculées ──
def neige():
    """Deux mètres de neige : bosses molles, rides du vent en écailles, croûte grenue."""
    d1, d2 = spectre(1, 3, 1, 7), spectre(2, 3, 1, 7); mou = spectre(3, 3.4, 1, 14); u = deformer(spectre(4, 2.8, 3, 16, 1., 2.1), d1 * 20, d2 * 20); ride = lisse(-.9, .5, u) * .5 + lisse(.2, 1.5, u) * .5; ride = flou(ride, 2.2)
    croute = flou(np.maximum(0, spectre(5, 1.7, 14, 90)), 1.6); grain = spectre(6, .9, 70, 400); cr = cellules(semis(150, 7))[0][:, 0].reshape(N, N) * 12; trou = flou(lisse(.42, .02, cr) * (spectre(8, 2, 2, 16) > .7), 2.5)
    h = mou * .55 + ride * .85 + croute * .20 + grain * .022 - trou * .35; nx, ny = pente(h, 3.3); o = np.clip(flou(h, 18) - h, -.5, 1); c = np.array([.90, .930, .968]) * (1 - .11 * o[..., None] * [1.35, 1.0, .55]) + (grain * .008 + spectre(9, 0, 200, 512) * .007)[..., None]
    return np.clip(c, 0, 1), nx, ny, norme(h)

def brique(px=5, py=15):
    """Vieux mur de briques : 1,20 m de côté, cinq briques sur quinze rangs, arêtes mangées, mortier de chaux."""
    j, i = np.meshgrid((np.arange(N) + .5) / N, (np.arange(N) + .5) / N); w1, w2 = spectre(11, 2, 3, 60) * .0016, spectre(12, 2, 3, 60) * .0012; y = (i + w2) * py; ra = np.floor(y).astype(int) % py; x = (j + w1) * px + .5 * (ra % 2); co = np.floor(x).astype(int) % px; no = ra * px + co; r = np.random.RandomState(13); R = r.rand(px * py, 6)
    lx, ly = 1.2 / px, 1.2 / py; dx = (.5 - np.abs(x - np.floor(x) - .5)) * lx; dy = (.5 - np.abs(y - np.floor(y) - .5)) * ly; ron = .009; d = np.minimum(dx, dy) - np.maximum(0, ron - np.hypot(np.maximum(0, ron - dx), np.maximum(0, ron - dy)) * -1 - ron) ; ch = spectre(14, 1.6, 10, 160) * .0016 + spectre(15, 2.2, 3, 30) * .0014; d = np.minimum(dx, dy) + ch - (np.minimum(dx, 0.02) + np.minimum(dy, .02) < .016) * .004
    m = lisse(.0042, .0078, d); dos = lisse(.004, .020, d); gros, fin = spectre(16, 1.8, 6, 220), spectre(17, .8, 60, 480); trou = lisse(.30, .10, cellules(semis(900, 18))[0][:, 0].reshape(N, N) * 30) * (spectre(19, 1.5, 4, 60) > .1)
    h = m * (.62 + .16 * dos + .055 * gros + .035 * fin - .13 * trou + (R[no, 0] - .5) * .16) + (1 - m) * (.22 + .05 * gros + .045 * spectre(20, .6, 60, 400))
    teintes = np.array([hx(q) for q in ('#9a4a30', '#a5583a', '#8a3f2c', '#b06a48', '#7b3a2c', '#94523c', '#a8705a', '#6d3a30')]); c = teintes[(R[no, 1] * 7.99).astype(int)] * (.86 + .28 * R[no, 2])[..., None]; c = c * (1 + .07 * gros + .06 * fin)[..., None] * (1 - .45 * trou)[..., None]; c = c * (.80 + .20 * dos)[..., None]
    cu = lisse(.82, 1., R[no, 3]); c = c * (1 - .45 * cu[..., None]); mo = np.array([.60, .555, .475]) * (.86 + .09 * gros + .09 * spectre(20, .6, 60, 400))[..., None]; c = c * m[..., None] + mo * (1 - m[..., None]); se = lisse(.6, 1.9, spectre(21, 2.4, 2, 40)) * .30; c = c * (1 - se[..., None]) + np.array([.80, .76, .70]) * se[..., None]; su = lisse(.8, 2.2, spectre(22, 2.6, 1, 12)) * .35; c *= (1 - su)[..., None]
    nx, ny = pente(h, 9.); return np.clip(c, 0, 1), nx, ny, norme(h)

def torchis():
    """Enduit de terre et de paille, lissé à la main, fendillé par le soleil."""
    r = np.random.RandomState(31); K = 2; im = Image.new('L', (N * K, N * K), 0); d = ImageDraw.Draw(im); im2 = Image.new('L', (N * K, N * K), 0); d2 = ImageDraw.Draw(im2)
    for q in range(3400):
        x, y, a, l = r.rand() * N * K, r.rand() * N * K, r.randn() * .7 + (0 if q % 2 else 1.2), (7 + 26 * r.rand() ** 2) * K; co = r.randn() * .35; P = [(x, y), (x + np.cos(a) * l * .5, y + np.sin(a) * l * .5), (x + np.cos(a) * l * .5 + np.cos(a + co) * l * .5, y + np.sin(a) * l * .5 + np.sin(a + co) * l * .5)]; v = int(120 + 135 * r.rand())
        for ox in (-N * K, 0, N * K):
            for oy in (-N * K, 0, N * K):
                if -80 < x + ox < N * K + 80 and -80 < y + oy < N * K + 80: (d if q % 3 else d2).line([(a_ + ox, b_ + oy) for a_, b_ in P], fill=v, width=3 if q % 4 else 5)
    pa, tr = [np.asarray(k.resize((N, N), Image.LANCZOS), float) / 255 for k in (im, im2)]
    w1, w2 = spectre(33, 2.6, 2, 60) * 13, spectre(34, 2.6, 2, 60) * 13; main = deformer(spectre(32, 2.6, 2, 30, 1., 2.6), w1, w2); q = cellules(semis(34, 35))[0].reshape(N, N, 2); f1 = deformer(q[..., 1] - q[..., 0], w1 + spectre(41, 1.6, 10, 200) * 2.2, w2 + spectre(42, 1.6, 10, 200) * 2.2); fen = lisse(.0062, .0010, f1) * lisse(.1, 1.0, spectre(37, 2.2, 2, 14)); q2 = cellules(semis(420, 43))[0].reshape(N, N, 2); f2 = deformer(q2[..., 1] - q2[..., 0], w1, w2); fen2 = lisse(.0028, .0004, f2) * lisse(.5, 1.5, spectre(44, 2.2, 2, 14)); fin = spectre(38, .9, 50, 460); gros = spectre(39, 2, 3, 60)
    h = main * .10 + gros * .10 + fin * .032 + pa * .15 - tr * .20 - fen * .50 - fen2 * .22; c = np.array([.60, .475, .345]) * (1 + .05 * gros + .035 * main + .045 * fin)[..., None]; c = c * (1 - .40 * pa[..., None]) + np.array([.84, .72, .50]) * .40 * pa[..., None]; c *= (1 - .60 * fen - .35 * fen2 - .25 * tr)[..., None]; ta = lisse(.6, 2., spectre(40, 2.6, 1, 14)); c *= (1 - .22 * ta)[..., None]
    nx, ny = pente(h, 5.); return np.clip(c, 0, 1), nx, ny, norme(h)

def ecorce():
    """Écorce de cèdre et de sapin : longues plaques écaillées, fissures profondes, un peu de lichen."""
    w1, w2 = spectre(51, 2.6, 2, 30) * 7, spectre(52, 2.6, 2, 30) * 16; q = cellules(semis(150, 53), sx=5.5, sy=1.)[0].reshape(N, N, 2); f = deformer(q[..., 1] - q[..., 0], w1, w2); q2 = cellules(semis(1500, 54), sx=2.4, sy=1.)[0].reshape(N, N, 2); no = cellules(semis(1500, 54), sx=2.4, sy=1.)[1].reshape(N, N, 2)[..., 0]; al = np.random.RandomState(59).rand(1500)[no]; al = deformer(al, w1, w2 * .5); f2 = deformer(q2[..., 1] - q2[..., 0], w1, w2 * .5); fib = deformer(spectre(55, 1.6, 6, 400, 1., 9.), w1, w1 * 0)
    pl = lisse(.0, .16, f) ** .7; pl2 = lisse(0, .022, f2); h = pl * .85 + (al * .13 + pl2 * .10) * pl + fib * .050 + spectre(56, 1.2, 30, 300) * .02; h = flou(h, .8); c = np.array([.335, .265, .215]) * (.30 + .70 * pl + .22 * (al - .5) + .10 * pl2 + .10 * fib)[..., None]; g = lisse(.0, 1.6, spectre(57, 2, 3, 60)) * pl; c = c * (1 - .5 * g[..., None]) + np.array([.47, .445, .41]) * (.8 + .3 * al)[..., None] * .5 * g[..., None]; li = lisse(1.2, 2.2, spectre(58, 1.8, 6, 120)) * pl; c = c * (1 - .5 * li[..., None]) + np.array([.47, .52, .39]) * .5 * li[..., None]
    nx, ny = pente(h, 7.); return np.clip(c, 0, 1), nx, ny, norme(h)

def gravier():
    """Un lit de galets et de ballast : trois tailles, chacun sa couleur."""
    H = np.zeros((N, N)); C = np.ones((N, N, 3)) * [.20, .175, .145]; r = np.random.RandomState(61); g = spectre(62, 1.6, 8, 300); teintes = np.array([hx(q) for q in ('#8b8780', '#6f6c69', '#a39c8f', '#55524f', '#8f7c69', '#b0a99c', '#7a5f50', '#696f72')])
    j, i = np.meshgrid((np.arange(N) + .5) / N, (np.arange(N) + .5) / N); H += .10 * g * .3
    for nb, ray, bas, gr in ((2600, .0125, .02, 63), (900, .0215, .12, 64), (230, .040, .24, 65)):
        p = semis(nb, gr, .55); an, el = r.rand(nb) * np.pi, .62 + .38 * r.rand(nb); ta = ray * (.65 + .5 * r.rand(nb)); D, K = cellules(p, k=3); best = np.full(N * N, -1.); who = np.zeros(N * N, int); X = np.stack([j.ravel(), i.ravel()], 1)
        for a in range(3):
            k = K[:, a]; d = X - p[k]; d -= np.round(d); ca, sa = np.cos(an[k]), np.sin(an[k]); u = (d[:, 0] * ca + d[:, 1] * sa) / ta[k]; v = (-d[:, 0] * sa + d[:, 1] * ca) / (ta[k] * el[k]); q = np.abs(u) ** 2.4 + np.abs(v) ** 2.4; z = np.where(q < 1, np.sqrt(np.maximum(0, 1 - q)) ** .8 * ray * 12 + bas, -1.); m = z > best; best[m] = z[m]; who[m] = k[m]
        z = best.reshape(N, N); k = who.reshape(N, N); m = z > H; te = teintes[(r.rand(nb) * 7.99).astype(int)] * (.72 + .5 * r.rand(nb))[:, None]; H = np.where(m, z + g * .012, H); C = np.where(m[..., None], te[k] * (1 + .10 * g)[..., None], C)
    o = np.clip((flou(H, 9) - H) * 2.2, 0, .75); C = C * (1 - o)[..., None]; nx, ny = pente(H, 16.); return np.clip(C, 0, 1), nx, ny, norme(H)

def bois():
    """Bois de charpente vieilli : le fil monte dans l'image (v), nœuds, gerces."""
    w = spectre(71, 3, 1, 5, 1., 1.) * 3.4; r = np.random.RandomState(72); j, i = np.meshgrid(np.arange(N), np.arange(N)); noeud = np.zeros((N, N)); dx = np.zeros((N, N))
    for x, y, s in zip(r.rand(7) * N, r.rand(7) * N, 9 + 13 * r.rand(7)):
        a = (j - x + N / 2) % N - N / 2; b = (i - y + N / 2) % N - N / 2; q = np.hypot(a / 1., b / 2.4) / s; noeud = np.maximum(noeud, lisse(1.15, .6, q)); dx += np.sign(a) * s * 1.1 * (1 - np.exp(-np.abs(a) / (s * .3))) * np.exp(-(np.abs(a) / (s * 3.4)) - (b / (s * 5.0)) ** 2)
    fil = deformer(spectre(73, 1.7, 5, 420, 1., 26.), w - dx, w * 0); cern = np.sin(deformer(spectre(74, 2.4, 3, 34, 1., 22.), w - dx, w * 0) * 6.); ger = deformer(spectre(75, 1.2, 20, 260, 1., 20.), w - dx, w * 0); ger = lisse(1.75, 2.7, ger) * lisse(-.6, 1., spectre(76, 2, 2, 20))
    h = fil * .13 + cern * .08 - ger * .55 - noeud * .12 + spectre(77, .8, 60, 420, 1., 5.) * .025; c = np.array([.40, .285, .185]) * (1 + .15 * fil + .13 * cern + .05 * spectre(78, 2, 2, 20))[..., None]; gris = lisse(-.4, 1.6, spectre(79, 2.4, 1, 14, 1., 2.5)) * .45; c = c * (1 - gris[..., None]) + np.array([.42, .385, .34]) * (1 + .16 * fil)[..., None] * gris[..., None]; c = c * (1 - .60 * noeud[..., None]) + np.array([.17, .10, .06]) * .60 * noeud[..., None]; c *= (1 - .70 * ger)[..., None]
    nx, ny = pente(h, 6.5); return np.clip(c, 0, 1), nx, ny, norme(h)

def tole():
    """Métal peint, rayé, piqué de rouille. La couleur est neutre : l'objet la teinte ; la rouille reste brune."""
    r = np.random.RandomState(81); im = Image.new('L', (2 * N, 2 * N), 0); d = ImageDraw.Draw(im)
    for q in range(420):
        x, y, a, l = r.rand() * 2 * N, r.rand() * 2 * N, (r.randn() * .5 if q % 3 else r.rand() * np.pi), 40 + 420 * r.rand() ** 3
        for ox in (-2 * N, 0, 2 * N):
            for oy in (-2 * N, 0, 2 * N): d.line([(x + ox, y + oy), (x + ox + np.cos(a) * l, y + oy + np.sin(a) * l)], fill=int(60 + 190 * r.rand()), width=1 if q % 6 else 3)
    ra = np.asarray(im.resize((N, N), Image.LANCZOS), float) / 255; ro = lisse(1.05, 1.9, spectre(82, 1.9, 3, 200) + .35 * spectre(83, 1, 40, 400)); cl = lisse(.22, .08, cellules(semis(130, 84))[0][:, 0].reshape(N, N) * 14) * lisse(.3, 1, spectre(85, 2, 2, 20)); g = spectre(86, 2, 3, 200); ro = np.maximum(ro, cl)
    h = g * .03 - ra * .22 - ro * .20 + ro * spectre(87, .8, 40, 460) * .13; c = np.ones((N, N, 3)) * .62 * (1 + .05 * g)[..., None]; c = c * (1 - .35 * ra[..., None]) + .80 * .35 * ra[..., None]; rc = np.array([.33, .165, .085]) * (1 + .22 * spectre(87, .8, 40, 460))[..., None]; c = c * (1 - .88 * ro[..., None]) + rc * .88 * ro[..., None]; nx, ny = pente(h, 6.); return np.clip(c, 0, 1), nx, ny, norme(h)

def bache():
    """Grosse toile de tente : tissage visible, taches, plis détendus."""
    w = lire(TM + '/fabric_weave/normal.png'); r_ = lire(TM + '/fabric_weave/roughness.png', gris=True); hw = norme(1 - r_); nx, ny = w[..., 0] * 2 - 1, -(w[..., 1] * 2 - 1); j, i = np.meshgrid(np.arange(N) / N, np.arange(N) / N); dx, dy = spectre(92, 3, 1, 6) * .035, spectre(93, 3, 1, 6) * .035; pl = sum(a * np.cos(2 * np.pi * (kx * (j + dx) + ky * (i + dy)) + p) for kx, ky, a, p in ((2, 3, .5, 0), (3, -2, .4, 1), (5, 3, .22, 2), (4, -6, .2, 3), (1, 4, .4, 4))); pl = pl + spectre(94, 3, 2, 24) * .5; g = spectre(91, 2, 2, 60); px, py = pente(pl, 5.)
    c = np.array([.675, .635, .535]) * (1 + .03 * g + .03 * pl + .22 * (hw - hw.mean()))[..., None]; ta = lisse(.8, 2.1, spectre(95, 2.2, 1, 30)); c *= (1 - .22 * ta)[..., None]; return np.clip(c, 0, 1), np.clip(nx * .8 + px, -1, 1), np.clip(ny * .8 + py, -1, 1), norme(pl * .3 + hw * .5)

DEHORS = dict(falaise=falaise, rocher=rocher, pierre=pierre, neige=neige, terre=terre, herbe=herbe, feuilles=feuilles, bois=bois, torchis=torchis, brique=brique, ecorce=ecorce, gravier=gravier, tole=tole, bache=bache, marbre=marbre)

def webp(a, q): b = io.BytesIO(); a.save(b, 'WEBP', quality=q, method=6); return b.getvalue()
def ecrire(nom, dossier, c, nx, ny, h, qc=78, qr=64):
    n = nx.shape[0]; im = webp(Image.fromarray((np.clip(c, 0, 1) * 255 + .5).astype(np.uint8)), qc) if c is not None else b''
    re = np.concatenate([nx * .5 + .5, ny * .5 + .5, h], 1); re = webp(Image.fromarray((np.clip(re, 0, 1) * 255 + .5).astype(np.uint8), 'L').convert('RGB'), qr)
    moy = [] if c is None else (np.clip(c, 0, 1) ** 2.2).mean((0, 1)).round(4).tolist()
    os.makedirs(dossier, exist_ok=True); s = f"Cine.recevoir({json.dumps('~' + nom)},{json.dumps(dict(n=n, moyenne=moy))},{json.dumps(base64.b64encode(im).decode())},{json.dumps(base64.b64encode(re).decode())});\n"; open(f'{dossier}/{nom}.js', 'w').write(s); print(f'{nom} : couleur {len(im) // 1024} Ko, relief {len(re) // 1024} Ko'); return s

# ── matières fines des personnages : relief seulement, 512 points de côté ──
def fibres(graine, nb, L, n, larg=1, sens=None, K=2):
    """Des fibres jetées en vrac, une image répétable de 0 à 1."""
    r = np.random.RandomState(graine); im = Image.new('L', (n * K, n * K), 0); d = ImageDraw.Draw(im); M = n * K
    for q in range(nb):
        x, y = r.rand(2) * M; a = r.rand() * np.pi * 2 if sens is None else sens + r.randn() * .35; l = L * K * (.5 + r.rand()); c = r.randn() * .5; m = (x + np.cos(a) * l * .5, y + np.sin(a) * l * .5); P = [(x, y), m, (m[0] + np.cos(a + c) * l * .5, m[1] + np.sin(a + c) * l * .5)]; v = int(90 + 165 * r.rand())
        for ox in (-M, 0, M):
            for oy in (-M, 0, M):
                if -2 * l < x + ox < M + 2 * l and -2 * l < y + oy < M + 2 * l: d.line([(a_ + ox, b_ + oy) for a_, b_ in P], fill=v, width=larg)
    return np.asarray(im.resize((n, n), Image.LANCZOS), float) / 255

def tisser(n, fils, motif, irr=.10, graine=1, gonfle=1.):
    """Un tissage : `motif(i, j)` vaut 1 quand le fil de chaîne i passe au-dessus du fil de trame j."""
    b = lambda g, a, c, sx=1., sy=1.: spectre(g, 1.6, a, c, sx, sy, n=n); j, i = np.meshgrid((np.arange(n) + .5) / n, (np.arange(n) + .5) / n); x = j * fils + b(graine, 3, 60, 1., 4.) * irr; y = i * fils + b(graine + 1, 3, 60, 4., 1.) * irr; X, Y = np.floor(x).astype(int) % fils, np.floor(y).astype(int) % fils; u, v = x - np.floor(x) - .5, y - np.floor(y) - .5
    m = motif(X, Y); r = np.random.RandomState(graine + 5); e1, e2 = r.rand(fils) * .22 + .89, r.rand(fils) * .22 + .89; pr = lambda t, e: np.sqrt(np.maximum(0, 1 - (t / (.50 * e)) ** 2)); chaine = pr(u, e1[X]) * (.55 + .45 * np.cos(np.pi * v) * gonfle); trame = pr(v, e2[Y]) * (.55 + .45 * np.cos(np.pi * u) * gonfle); h = np.where(m == 1, np.maximum(chaine, trame * .35), np.maximum(trame, chaine * .35)); to = np.where(m == 1, np.sin((v + u * .5) * 18), np.sin((u + v * .5) * 18)); return h + to * .05 * h

def peau(n=512):
    """Quatre centimètres et demi de peau : pores, quadrillage fin, grain."""
    p = semis(1900, 201); q = cellules(p, n=n, k=2)[0].reshape(n, n, 2); w = spectre(202, 2, 4, 80, n=n); f = deformer(q[..., 1] - q[..., 0], w * 1.6, spectre(203, 2, 4, 80, n=n) * 1.6); po = cellules(semis(620, 204), n=n, k=1)[0].reshape(n, n) * n; r = np.random.RandomState(205).rand(620)[cellules(semis(620, 204), n=n, k=1)[1].reshape(n, n)]; pore = lisse(1.5 + 1.9 * r, .3, po)
    h = -lisse(.0055, .0008, f) * .30 - pore * .75 + spectre(206, 2, 4, 60, n=n) * .11 + spectre(207, .8, 60, 220, n=n) * .04; h = flou(h, .55); nx, ny = pente(h, 1.5); return nx, ny, norme(h)
def toile(n=512): h = flou(tisser(n, 64, lambda i, j: (i + j) % 2, .16, 211), .6) + spectre(212, 2, 2, 40, n=n) * .06 + fibres(213, 260, 16, n) * .16; nx, ny = pente(h, 1.7); return nx, ny, norme(h)
def serge(n=512): h = flou(tisser(n, 64, lambda i, j: ((i + j) % 4 < 2) * 1, .14, 221, .6), .7) + spectre(222, 2, 2, 40, n=n) * .05 + fibres(223, 420, 12, n) * .10; nx, ny = pente(h, 1.9); return nx, ny, norme(h)
def laine(n=512):
    h = flou(tisser(n, 32, lambda i, j: (i + j) % 2, .26, 231), 1.1) * .8 + fibres(232, 2600, 20, n) * .34 + spectre(233, 1.6, 4, 120, n=n) * .07; h = flou(h, .6); nx, ny = pente(h, 2.1); return nx, ny, norme(h)
def cuir(n=512):
    g, h = lire(TM + '/leather/normal.png', n), lire(TM + '/leather/roughness.png', n, gris=True); px, py = pente(flou(1 - h, 1), 30); nx, ny = g[..., 0] * 2 - 1, -(g[..., 1] * 2 - 1); c = spectre(241, 2.2, 2, 40, n=n); ra = fibres(242, 60, 60, n); h = norme(nd.gaussian_filter(1 - h, .8, mode='wrap')) * .7 + c * .05 - ra * .25; qx, qy = pente(c * .10 - ra * .12, 3.); return np.clip(nx * 1.1 + qx, -1, 1), np.clip(ny * 1.1 + qy, -1, 1), norme(h)
def plis(n=512):
    """Soixante centimètres d'étoffe portée : plis mous qui montent et se croisent."""
    d1, d2 = spectre(251, 3, 1, 5, n=n) * 26, spectre(252, 3, 1, 5, n=n) * 26; a = deformer(spectre(253, 3., 2, 12, 1.5, .55, n=n), d1, d2); b = deformer(spectre(254, 3., 2, 14, .7, 1.3, n=n), d2, d1); cr = lambda q: np.maximum(0, 1 - np.abs(q) * .95) ** 1.6; h = cr(a) * .62 + cr(b) * .34 + spectre(255, 3.2, 1, 10, n=n) * .30; h = flou(h, 2.4) + flou(cr(deformer(spectre(256, 2.6, 5, 26, 1.2, .8, n=n), d1, d2)), 1.4) * .12; nx, ny = pente(h, 7.5); return nx, ny, norme(h)
def acier(n=512):
    r = fibres(261, 240, 90, n, sens=.3) * .5 + fibres(262, 500, 26, n) * .35; b = spectre(263, .8, 30, 250, 1., 14., n=n) * .05; d = spectre(264, 2.6, 2, 20, n=n) * .16; po = lisse(3.5, .5, cellules(semis(90, 265), n=n, k=1)[0].reshape(n, n) * n) * .5; h = d + b - r * .55 - po; nx, ny = pente(h, 1.1); return nx, ny, norme(h)
def ripstop(n=512):
    """Toile technique : un fil sur huit est double, en carreaux ; enduction mate."""
    j, i = np.meshgrid(np.arange(n), np.arange(n)); h = tisser(n, 96, lambda a, b: (a + b) % 2, .05, 271) * .45; g = lambda t: np.exp(-((((t / n * 12) % 1) - .5) / .055) ** 2) + np.exp(-((((t / n * 12) % 1) - .64) / .055) ** 2) * .8; h = h + np.maximum(g(j), g(i)) * .55 + spectre(272, 2, 2, 50, n=n) * .06; h = flou(h, .6); nx, ny = pente(h, 1.7); return nx, ny, norme(h)
def soie(n=512):
    """Satin façonné : un semis de losanges et de nuées en ruban, mat sur brillant."""
    j, i = np.meshgrid((np.arange(n) + .5) / n, (np.arange(n) + .5) / n); K = 4; x, y = j * K, i * K; q = lambda a, b: (np.abs(((x + a) % 1) - .5), np.abs(((y + b) % 1) - .5)); m = np.zeros((n, n))
    for a, b, s in ((0, 0, 1.), (.5, .5, .8)):
        u, v = q(a, b); d = (u + v) / s; R = np.hypot(u, v) / s; an = np.arctan2(v, u); m = np.maximum(m, lisse(.040, .020, np.abs(d - .36))); m = np.maximum(m, lisse(.034, .016, np.abs(R - .17 - .030 * np.cos(an * 4)))); m = np.maximum(m, lisse(.060, .040, R)); m = np.maximum(m, lisse(.026, .012, np.abs(R - .105 + .02 * np.cos(an * 8))))
    fil = np.sin(i * 2 * np.pi * 128) * .5; fil2 = np.sin((j + i) * 2 * np.pi * 90) * .5; h = m * .85 + (1 - m) * fil * .10 + m * fil2 * .22 + spectre(281, 2, 2, 40, n=n) * .03; h = flou(h, .7); nx, ny = pente(h, 2.); return nx, ny, norme(m * .8 + .2 * norme(h))
def broderie(n=512):
    """Fil d'or couché : des rangs de chevrons serrés."""
    j, i = np.meshgrid((np.arange(n) + .5) / n, (np.arange(n) + .5) / n); w = spectre(291, 2, 3, 30, n=n) * .0011; x = (j + w) * 10; k = np.floor(x); u = x - k - .5; s = np.where(k % 2 == 0, 1., -1.); y = i * 40 + s * u * 1.6; v = y - np.floor(y) - .5; h = np.sqrt(np.maximum(0, 1 - (u / .5) ** 2)) * .8 + np.sqrt(np.maximum(0, 1 - (v / .47) ** 2)) * .42 + np.sin((y * 3 + x * 2) * 2 * np.pi) * .06; h = flou(h, .7); nx, ny = pente(h, 1.7); return nx, ny, norme(h)
def cheveu(n=512):
    w = spectre(301, 2.6, 1, 6, n=n) * 2.6; h = deformer(spectre(302, 1.3, 8, 256, 1., 40., n=n), w, w * 0) * .5 + deformer(spectre(303, 2, 4, 40, 1., 16., n=n), w, w * 0) * .5; h = h + fibres(304, 900, 120, n, sens=np.pi / 2) * .9; nx, ny = pente(h, 1.1); return nx, ny, norme(h)
def tricot(n=512):
    """Bord-côte et maille : cols, poignets, bonnet."""
    j, i = np.meshgrid((np.arange(n) + .5) / n, (np.arange(n) + .5) / n); w = spectre(311, 2, 3, 30, n=n) * .0013; x = (j + w) * 16; k = np.floor(x); u = np.abs(x - k - .5); y = i * 24 + u * 1.5; v = np.abs(y - np.floor(y) - .5); h = np.sqrt(np.maximum(0, 1 - ((u - .25) / .27) ** 2)) * .8 * (.62 + .38 * np.cos(np.pi * v * 1.7)) + fibres(312, 900, 14, n) * .16; h = flou(h, .8); nx, ny = pente(h, 2.); return nx, ny, norme(h)
def gomme(n=512):
    """Caoutchouc de semelle : grain mat et pavés."""
    h = spectre(321, .8, 40, 250, n=n) * .05 + spectre(322, 2, 3, 40, n=n) * .05 - fibres(323, 90, 40, n) * .2; nx, ny = pente(h, 1.6); return nx, ny, norme(h)

DEDANS = dict(peau=peau, toile=toile, serge=serge, laine=laine, cuir=cuir, plis=plis, acier=acier, ripstop=ripstop, soie=soie, broderie=broderie, cheveu=cheveu, tricot=tricot, gomme=gomme)

def ensemble(nom, dossier, qr=74):
    """Toutes les matières fines dans une seule image : une ligne par matière, trois colonnes (pente x, pente y, hauteur)."""
    L = []
    for k, f in DEDANS.items(): nx, ny, h = f(); L.append(np.concatenate([nx * .5 + .5, ny * .5 + .5, h], 1)); print('  ', k)
    im = Image.fromarray((np.clip(np.concatenate(L), 0, 1) * 255 + .5).astype(np.uint8), 'L').convert('RGB'); re = webp(im, qr); s = f"Cine.recevoir({json.dumps('~' + nom)},{json.dumps(dict(n=512, couches=list(DEDANS)))},'',{json.dumps(base64.b64encode(re).decode())});\n"; open(f'{dossier}/{nom}.js', 'w').write(s); print(f'{nom} : {len(DEDANS)} matières, {len(re) // 1024} Ko'); return L

# ── feuillages : quatre images découpées, dessinées feuille à feuille ──
class Planche:
    """Trois calques tenus ensemble : couleur, contour, hauteur. (0, 0) en bas à gauche, y vers le haut, 1 = le côté."""
    def __init__(s, n=1024, K=3): s.n, s.K, s.M = n, K, n * K; s.c = Image.new('RGB', (s.M, s.M)); s.a = Image.new('L', (s.M, s.M), 0); s.h = Image.new('L', (s.M, s.M), 0); s.D = [ImageDraw.Draw(x) for x in (s.c, s.a, s.h)]
    def poly(s, P, c, h): q = [(x * s.M, (1 - y) * s.M) for x, y in P]; s.D[0].polygon(q, fill=tuple(int(np.clip(v, 0, 1) * 255) for v in c)); s.D[1].polygon(q, fill=255); s.D[2].polygon(q, fill=int(np.clip(h, 0, 1) * 255))
    def trait(s, P, l, c, h, contour=True):
        q = [(x * s.M, (1 - y) * s.M) for x, y in P]; w = max(1, int(round(l * s.M))); s.D[0].line(q, fill=tuple(int(np.clip(v, 0, 1) * 255) for v in c), width=w, joint='curve'); s.D[2].line(q, fill=int(np.clip(h, 0, 1) * 255), width=w, joint='curve')
        if contour: s.D[1].line(q, fill=255, width=w, joint='curve')
    def rendre(s, creux=1.6, assombrir=.45):
        n = s.n; c = np.asarray(s.c.resize((n, n), Image.LANCZOS), float) / 255; a = np.asarray(s.a.resize((n, n), Image.LANCZOS), float) / 255; h = np.asarray(s.h.resize((n, n), Image.LANCZOS), float) / 255
        cm = np.asarray(s.c, float) / 255; am = (np.asarray(s.a) > 127).astype(float); pre = np.stack([np.asarray(Image.fromarray((cm[..., k] * am * 255).astype(np.uint8)).resize((n, n), Image.BOX), float) / 255 for k in range(3)], -1); w = np.asarray(Image.fromarray((am * 255).astype(np.uint8)).resize((n, n), Image.BOX), float) / 255
        c = np.where(w[..., None] > .02, pre / np.maximum(w, .02)[..., None], 0); f, g = c * (w > .02)[..., None], (w > .02).astype(float)
        for r in (2, 5, 12, 30, 80): b = np.stack([nd.gaussian_filter(f[..., k], r) for k in range(3)], -1); q = nd.gaussian_filter(g, r); v = (w <= .02) & (q > 1e-4) & (g < .5); f[v] = (b / np.maximum(q, 1e-4)[..., None])[v]; g[v] = 1
        o = np.clip(nd.gaussian_filter(h * a, 6) / np.maximum(nd.gaussian_filter(a, 6), .05) - h, 0, 1); f = f * (1 - assombrir * np.clip(o * 3, 0, 1) * a)[..., None]; hh = nd.gaussian_filter(h, .7); gy, gx = np.gradient(hh); k = 14 * creux; nz = 1 / np.sqrt(1 + (gx * k) ** 2 + (gy * k) ** 2); return np.clip(f, 0, 1), a, -gx * k * nz, -gy * k * nz, h

def rameau(graine=1):
    """Une branche de sapin vue de dessus : l'axe, des rameaux obliques, vingt mille aiguilles."""
    r = np.random.RandomState(graine); P = Planche(); as_ = .66
    def aiguilles(p, q, l, ha, tr, pas=.0040):
        d = np.array(q) - p; L = np.hypot(d[0] * as_, d[1]); u = d / max(np.hypot(*d), 1e-6); n = int(L / pas)
        for i in range(n):
            t = (i + r.rand()) / n; b = np.array(p) + d * t
            for c in (-1, 1):
                if r.rand() < .07: continue
                a = np.arctan2(u[1], u[0] * as_) + c * (.62 + .30 * r.rand() - .30 * t); m = l * (.75 + .5 * r.rand()) * (1 - .35 * t ** 3); e = b + np.array([np.cos(a) / as_, np.sin(a)]) * m; k = .55 + .45 * r.rand(); j = .30 * t * tr; P.trait([b, e], .0021, (k * (.62 + .34 * j), k * (.86 + .14 * j), k * (.60 - .05 * j)), ha + .10 * r.rand())
    for passe, (ton, ha) in enumerate(((.55, .15), (.95, .50))):
        for i in range(17):
            for c in (-1, 1):
                y = .02 + .93 * (i + .5 * (c > 0) + .5 * r.rand() + .4 * passe) / 17; a = 1.02 - .25 * y + .16 * r.randn() * .6; l = (.49 + .05 * r.randn()) / np.cos(a) * (.94 if passe else 1.) * min(1, (1.06 - y) / .40 + .10); p = np.array([.5, y]); e = np.array([.5 + c * np.cos(a) * l, min(.995, y + np.sin(a) * l * as_ * .85)]); m = (p + e) / 2 + [0, .02 * r.randn()]; P.trait([p, m, e], .0042, (.34 * ton + .1, .25 * ton + .08, .17 * ton + .05), ha + .05)
                for q0, q1 in ((p, m), (m, e)): aiguilles(q0, q1, .022, ha + .12, 1.)
                for k in range(5):
                    t = .22 + .15 * k + .05 * r.rand(); b = p + (e - p) * t; s_ = -1 if k % 2 else 1; an = np.arctan2((e - p)[1], (e - p)[0] * as_) + s_ * (.62 + .1 * r.randn()); ll = .13 * (1.05 - t) * (.8 + .4 * r.rand()) + .02; ee = b + np.array([np.cos(an) / as_, np.sin(an)]) * ll; P.trait([b, ee], .0028, (.32 * ton + .1, .24 * ton + .08, .16 * ton + .05), ha + .08); aiguilles(b, ee, .020, ha + .2, 1.2)
        if not passe: P.c = P.c.point(lambda v: int(v * .52)); P.D[0] = ImageDraw.Draw(P.c)
    P.trait([(.5, 0), (.502, .4), (.498, .8), (.5, .98)], .0075, (.36, .27, .19), .80); aiguilles((.5, .25), (.5, .985), .020, .86, 1.); return P.rendre()

def feuille_(P, p, a, L, l, c, h, r, dents=9):
    """Une feuille ovale dentée, pliée le long de sa nervure."""
    t = np.linspace(0, 1, dents * 2 + 1); w = np.sin(np.pi * t ** .80) ** .85 * (1 - .15 * t) * l; w = w * (1 + .07 * np.where(np.arange(len(t)) % 2, 1, -1)); cr = .22 * r.randn(); ax = np.stack([t * L, cr * L * t * (1 - t)], 1); R_ = np.array([[np.cos(a), -np.sin(a)], [np.sin(a), np.cos(a)]]); pt = lambda q: tuple(np.array(p) + R_ @ q); g = r.rand() * .16
    for s, k in ((1, 1.0), (-1, .80)): P.poly([pt(q) for q in ax] + [pt(ax[i] + [0, s * w[i]]) for i in range(len(t) - 1, -1, -1)], np.array(c) * (k + g), h + (.05 if s > 0 else 0))
    for i in range(3, len(t) - 2, 2):
        for s in (1, -1): P.trait([pt(ax[i]), pt(ax[min(i + 2, len(t) - 1)] + [0, s * w[i] * .82])], .0011, np.array(c) * 1.22, h + .09, False)
    P.trait([pt(q) for q in ax], .0024, np.array(c) * 1.35 + [.04, .03, 0], h + .12, False)

def bouquet(graine=5):
    r = np.random.RandomState(graine); P = Planche(); L = []
    for passe, ton, ha in ((0, .42, .12), (1, .66, .38), (2, .92, .62)):
        for k in range(9):
            a = 2 * np.pi * (k + .8 * r.rand()) / 9; R_ = .40 * (.55 + .45 * r.rand()) * (1 - .12 * passe); o = np.array([.5, .5]) + .05 * r.randn(2); e = o + np.array([np.cos(a), np.sin(a)]) * R_; m = (o + e) / 2 + .03 * r.randn(2); P.trait([o, m, e], .0052, (.36 * ton + .06, .28 * ton + .05, .19 * ton + .03), ha - .06); n = 6
            for i in range(n + 1): t = .28 + .72 * i / n; b = o + (e - o) * t; s_ = 0 if i == n else (1 if i % 2 else -1); an = a + s_ * (.85 + .25 * r.randn()); g = .85 + .3 * r.rand(); j = r.rand() ** 3; feuille_(P, b, an, .105 * (.8 + .5 * r.rand()), .030 * (.8 + .4 * r.rand()), np.array([.56 + .32 * j, .80 + .05 * j, .44 - .10 * j]) * ton * g, ha + .12 * r.rand(), r)
    return P.rendre(1.4)

def touffe(graine=7):
    r = np.random.RandomState(graine); P = Planche(); B = []
    for k in range(210): x = .5 + .47 * (2 * r.rand() - 1); z = r.rand(); B.append((z, x, .30 + .68 * r.rand() ** .8 * (1 - .5 * abs(2 * x - 1) ** 3), (x - .5) * .35 + .17 * r.randn(), .0042 + .0040 * r.rand(), r.rand()))
    for z, x, H, pe, l, j in sorted(B):
        t = np.linspace(0, 1, 9); cx = x + pe * t ** 2.0; cy = H * (t - .16 * abs(pe) * t ** 3); w = l * (1 - t ** 2.2); T = (.40 + .55 * z); se = r.rand() < .22
        for i in range(8): k = T * (.45 + .65 * t[i]); c = np.array([.86, .80, .52] if se else [.60 + .22 * j, .84, .42]) * k; q = [(cx[i] - w[i], cy[i]), (cx[i], cy[i]), (cx[i + 1], cy[i + 1]), (cx[i + 1] - w[i + 1], cy[i + 1])]; q2 = [(cx[i], cy[i]), (cx[i] + w[i], cy[i]), (cx[i + 1] + w[i + 1], cy[i + 1]), (cx[i + 1], cy[i + 1])]; P.poly(q, c, .1 + .7 * z); P.poly(q2, c * .80, .14 + .7 * z)
    return P.rendre(1.2)

def epis(graine=9):
    r = np.random.RandomState(graine); P = Planche(); B = []
    for k in range(34): B.append((r.rand(), .04 + .92 * (k + r.rand()) / 34, .70 + .18 * r.rand(), .10 * r.randn(), r.rand()))
    for z, x, H, pe, j in sorted(B):
        T = .50 + .50 * z; t = np.linspace(0, 1, 12); f = lambda u: np.array([x + pe * u ** 2, H * u]); P.trait([f(u) for u in t], .0036, np.array([.86, .74, .42]) * T * .85, .1 + .6 * z)
        for q in range(2): u = .15 + .5 * r.rand(); s_ = -1 if q else 1; b = f(u); v = np.linspace(0, 1, 9); chu = .06 + .05 * r.rand(); L_ = .09 + .05 * r.rand(); ce = b + np.stack([s_ * L_ * v ** .8, .13 * v - (.13 + chu) * v ** 2.6], 1); w_ = .0052 * np.sin(np.pi * np.minimum(1, v * .8 + .2)) ** .7; [P.poly([ce[m] - [0, w_[m]], ce[m] + [0, w_[m]], ce[m + 1] + [0, w_[m + 1]], ce[m + 1] - [0, w_[m + 1]]], np.array([.80, .74, .44]) * T * (.70 + .25 * v[m]), .15 + .6 * z) for m in range(8)]
        d = f(1) - f(.9); a = np.arctan2(d[1], d[0]) - .25 * np.sign(pe) * r.rand(); ax, ay = np.array([np.cos(a), np.sin(a)]), np.array([-np.sin(a), np.cos(a)]); o = f(1); n = 9; L = .115 + .02 * r.rand()
        for i in range(n):
            for s_ in (1, -1): b = o + ax * L * (i + (.5 if s_ > 0 else 0)) / n; e = b + ax * .026 + ay * s_ * .0105; g = .9 + .25 * r.rand(); P.trait([e, e + ax * (.075 + .02 * r.rand()) + ay * s_ * (.012 + .012 * r.rand())], .0010, np.array([.96, .84, .52]) * T, .2 + .6 * z); P.poly([b, b + ax * .008 + ay * s_ * .0088, e, b + ax * .021 + ay * s_ * .0012], np.array([.95, .76, .40]) * T * g, .22 + .6 * z + (.06 if s_ > 0 else 0))
    return P.rendre(1.3)

FEUILLAGES = dict(sapin=rameau, feuillu=bouquet, herbe=touffe, ble=epis)
def feuillage(dossier, qc=78, qr=62):
    C, R_ = [], []
    for k, f in FEUILLAGES.items():
        c, a, nx, ny, h = f(); C.append(c); R_.append(np.concatenate([np.stack([nx * .5 + .5, ny * .5 + .5, h], -1), np.repeat(a[..., None], 3, 2)], 1)); print('  ', k, 'plein à', round(float(a.mean()), 2))
        if os.environ.get('VOIR'): v = c * (.35 + .75 * np.clip(-nx * .5 - ny * .5 + .72 * np.sqrt(np.clip(1 - nx * nx - ny * ny, 0, 1)), 0, 1))[..., None] * a[..., None] + .16 * (1 - a[..., None]); Image.fromarray((np.clip(v, 0, 1) ** .8 * 255).astype(np.uint8)).save(f"{os.environ['VOIR']}/feu-{k}.jpg", quality=92)
    c, r = [webp(Image.fromarray((np.clip(np.concatenate(x), 0, 1) * 255 + .5).astype(np.uint8)), q) for x, q in ((C, qc), (R_, qr))]; open(f'{dossier}/feuillage.js', 'w').write(f"Cine.recevoir('~feuillage',{json.dumps(dict(n=1024, couches=list(FEUILLAGES)))},{json.dumps(base64.b64encode(c).decode())},{json.dumps(base64.b64encode(r).decode())});\n"); print(f'feuillage : couleur {len(c) // 1024} Ko, relief {len(r) // 1024} Ko')

if __name__ == '__main__':
    dossier = sys.argv[1]; noms = sys.argv[2:] or [*DEHORS, 'fines', 'feuillage']; os.makedirs(dossier, exist_ok=True)
    if 'feuillage' in noms: feuillage(dossier); noms.remove('feuillage')
    if 'fines' in noms:
        L = ensemble('fines', dossier); noms.remove('fines')
        if os.environ.get('VOIR'):
            for k, a in zip(DEDANS, L): nx, ny, h = a[:, :512] * 2 - 1, a[:, 512:1024] * 2 - 1, a[:, 1024:]; l = np.array([-.62, -.62, .48]); l /= np.linalg.norm(l); nz = np.sqrt(np.clip(1 - nx * nx - ny * ny, .02, 1)); im = np.clip((.18 + .95 * np.clip(nx * l[0] + ny * l[1] + nz * l[2], 0, 1)) * (.55 + .5 * h), 0, 1); Image.fromarray((np.tile(im, (2, 2))[:768, :768] * 255).astype(np.uint8)).save(f"{os.environ['VOIR']}/fine-{k}.jpg", quality=92)
    for n in noms:
        c, nx, ny, h = DEHORS[n](); ecrire(n, dossier, c, nx, ny, h)
        if os.environ.get('VOIR'):
            L = np.array([-.55, -.60, .58]); L /= np.linalg.norm(L); nz = np.sqrt(np.clip(1 - nx * nx - ny * ny, .02, 1)); l = np.clip(nx * L[0] + ny * L[1] + nz * L[2], 0, 1); im = np.clip(c * (.25 + 1.0 * l[..., None]), 0, 1); im = np.tile(im, (2, 2, 1))[: N * 3 // 2, : N * 3 // 2]
            Image.fromarray((im * 255).astype(np.uint8)).save(f"{os.environ['VOIR']}/{n}.jpg", quality=90)
