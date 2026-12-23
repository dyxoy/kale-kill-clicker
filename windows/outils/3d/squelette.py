"""Le squelette du jeu : 31 os, tous alignés sur le repère du monde au repos. Report des mouvements CMU dessus."""
import numpy as np
from scipy.spatial.transform import Rotation as R

# nom, parent, articulation MakeHuman, os MakeHuman dont il prend les poids
G = lambda n: n + 'G'
_axe = [
  ('bassin', None, None, ['root', 'spine05', 'pelvis.L', 'pelvis.R']),
  ('ventre', 'bassin', 'spine04____head', ['spine04', 'spine03']),
  ('dos', 'ventre', 'spine02____head', ['spine02']),
  ('poitrine', 'dos', 'spine01____head', ['spine01', 'breast.L', 'breast.R']),
  ('cou', 'poitrine', 'neck01____head', ['neck01', 'neck02', 'neck03']),
  ('tete', 'cou', 'head____head', ['head']),
  ('machoire', 'tete', 'jaw____head', ['jaw', 'oris05', 'oris06', 'oris06.L', 'oris06.R', 'oris07.L', 'oris07.R', 'special04', 'tongue00', 'tongue01', 'tongue02', 'tongue03', 'tongue04', 'tongue05.L', 'tongue05.R', 'tongue06.L', 'tongue06.R', 'tongue07.L', 'tongue07.R']),
]
_cote = [
  ('clavicule', 'poitrine', 'clavicle.{c}____head', ['clavicle.{c}', 'shoulder01.{c}']),
  ('bras', 'clavicule', 'upperarm01.{c}____head', ['upperarm01.{c}', 'upperarm02.{c}']),
  ('avantbras', 'bras', 'lowerarm01.{c}____head', ['lowerarm01.{c}']),
  ('torsion', 'avantbras', 'lowerarm02.{c}____head', ['lowerarm02.{c}']),
  ('main', 'torsion', 'wrist.{c}____head', ['wrist.{c}', 'metacarpal1.{c}', 'metacarpal2.{c}', 'metacarpal3.{c}', 'metacarpal4.{c}']),
  ('doigts', 'main', 'finger3-1.{c}____head', ['finger2-1.{c}', 'finger3-1.{c}', 'finger4-1.{c}', 'finger5-1.{c}']),
  ('bouts', 'doigts', 'finger3-2.{c}____head', [f'finger{k}-{j}.{{c}}' for k in (2, 3, 4, 5) for j in (2, 3)]),
  ('pouce', 'main', 'finger1-1.{c}____head', ['finger1-1.{c}', 'finger1-2.{c}', 'finger1-3.{c}']),
]
_jambe = [
  ('cuisse', 'bassin', 'upperleg01.{c}____head', ['upperleg01.{c}', 'upperleg02.{c}']),
  ('tibia', 'cuisse', 'lowerleg01.{c}____head', ['lowerleg01.{c}', 'lowerleg02.{c}']),
  ('pied', 'tibia', 'foot.{c}____head', ['foot.{c}']),
  ('orteils', 'pied', 'toe2-1.{c}____head', [f'toe{k}-{j}.{{c}}' for k in range(1, 6) for j in (1, 2, 3)]),
]
OS = []
for n, p, a, w in _axe: OS.append((n, p, a, w))
for liste in (_cote, _jambe):
    for c, s in (('L', 'G'), ('R', 'D')):
        for n, p, a, w in liste:
            OS.append((n + s, p if p in ('poitrine', 'bassin') else p + s, a.format(c=c), [x.format(c=c) for x in w]))
NOMS = [o[0] for o in OS]; I = {n: k for k, n in enumerate(NOMS)}
PARENT = [I[o[1]] if o[1] else -1 for o in OS]

def positions(j):
    """Articulations (mètres) du squelette d'un corps ; j = mh.articulations."""
    P = np.zeros((len(OS), 3))
    for k, (n, p, a, w) in enumerate(OS):
        P[k] = (j['upperleg01.L____head'] + j['upperleg01.R____head']) / 2 + [0, .02, 0] if a is None else j[a]
    return P

def poids(base, n):
    """Matrice (sommets, os) des poids, une ligne par sommet de la base MakeHuman."""
    W = np.zeros((n, len(OS))); vus = set()
    for k, (_, _, _, w) in enumerate(OS):
        for b in w:
            if b in base.poids: i, x = base.poids[b]; W[i, k] += x; vus.add(b)
    for b, (i, x) in base.poids.items():
        if b not in vus: W[i, I['tete']] += x           # paupières, joues, front
    s = W.sum(1, keepdims=True); W[s[:, 0] < 1e-6, I['bassin']] = 1
    return W / np.maximum(W.sum(1, keepdims=True), 1e-9)

# ── report d'un mouvement ──
SOURCE = {'bassin': 'Hips', 'ventre': 'LowerBack', 'dos': 'Spine', 'poitrine': 'Spine1', 'cou': 'Neck1', 'tete': 'Head',
  'claviculeG': 'LeftShoulder', 'brasG': 'LeftArm', 'avantbrasG': 'LeftForeArm', 'mainG': 'LeftHand', 'claviculeD': 'RightShoulder', 'brasD': 'RightArm', 'avantbrasD': 'RightForeArm', 'mainD': 'RightHand',
  'cuisseG': 'LeftUpLeg', 'tibiaG': 'LeftLeg', 'piedG': 'LeftFoot', 'orteilsG': 'LeftToeBase', 'cuisseD': 'RightUpLeg', 'tibiaD': 'RightLeg', 'piedD': 'RightFoot', 'orteilsD': 'RightToeBase'}
SUITE = {'bras': ('avantbras', 'ForeArm'), 'avantbras': ('main', 'Hand'), 'main': ('doigts', 'HandIndex1'), 'cuisse': ('tibia', 'Leg'), 'tibia': ('pied', 'Foot'), 'pied': ('orteils', 'ToeBase')}

def vers(a, b):
    """Plus petite rotation qui amène la direction a sur b."""
    a = a / np.linalg.norm(a); b = b / np.linalg.norm(b); v = np.cross(a, b); c = a @ b
    n = np.linalg.norm(v)
    return R.identity() if n < 1e-9 else R.from_rotvec(v / n * np.arctan2(n, c))

def reporter(b, P, debut=0, fin=None, miroir=False, tourner=0, sur_place=False):
    """Mouvement b (Bvh) sur le squelette de repos P. Rend les quaternions locaux (images, os, 4) et la racine (images, 3) en mètres."""
    fin = min(fin or b.n, b.n); f = slice(debut, fin); n = fin - debut
    glob = {}
    for nom, src in SOURCE.items():
        g = R.from_matrix(b.G[b.i[src], f]); s = nom[-1]; racine = nom[:-1]
        if s in 'GD' and racine in SUITE:
            cote = 'Left' if s == 'G' else 'Right'
            nous, eux = SUITE[racine]
            a = vers(P[I[nous + s]] - P[I[nom]], b.repos[b.i[cote + eux]] - b.repos[b.i[src]])
            if racine == 'pied': a = R.from_euler('x', 0) * a
            g = g * a
        elif racine == 'orteils' and s in 'GD': g = g * vers(np.array([0, 0, 1.]), np.array([0, 0, 1.]))
        glob[nom] = g
    for s in 'GD':
        # le poignet de la base est bruité : on garde sa flexion, on répartit sa torsion sur l'avant-bras
        av, ma = glob['avantbras' + s], glob['main' + s]
        rel = (av.inv() * ma).as_rotvec(); rel = np.clip(rel, -1.1, 1.1); glob['main' + s] = av * R.from_rotvec(rel)
        glob['torsion' + s] = av * R.from_rotvec(rel * .5 * 0)
        for d in ('doigts', 'bouts', 'pouce'): glob[d + s] = glob['main' + s]
    glob['machoire'] = glob['tete']
    # échelle : hauteur de hanche debout
    jambe = lambda Q, noms: sum(np.linalg.norm(Q[noms[k + 1]] - Q[noms[k]]) for k in range(2))
    e = jambe(P, [I['cuisseG'], I['tibiaG'], I['piedG']]) / jambe(b.repos, [b.i['LeftUpLeg'], b.i['LeftLeg'], b.i['LeftFoot']])
    rac = b.P[0, f] * e
    if tourner:
        r = R.from_euler('y', tourner, degrees=True); rac = r.apply(rac)
        for k in glob: glob[k] = r * glob[k]
    if miroir:
        m = np.array([-1, 1, 1.]); rac = rac * m; inv = {}
        for k, g in glob.items():
            q = g.as_quat() * np.array([1, -1, -1, 1]); inv[k[:-1] + {'G': 'D', 'D': 'G'}[k[-1]] if k[-1] in 'GD' else k] = R.from_quat(q)
        glob = inv
    local = np.zeros((n, len(OS), 4))
    for k, nom in enumerate(NOMS):
        p = PARENT[k]
        local[:, k] = (glob[nom] if p < 0 else glob[NOMS[p]].inv() * glob[nom]).as_quat()
    # racine : position du bassin ; on pose le pied le plus bas au sol
    pos = cinematique(local, rac, P)
    pieds = np.minimum.reduce([pos[:, I[x + s], 1] - P[I[x + s], 1] for x in ('pied', 'orteils') for s in 'GD'])
    bas = np.percentile(pieds, 4); rac = rac - [0, bas, 0]
    rac = rac - [rac[0, 0], 0, rac[0, 2]]
    if sur_place: rac[:, [0, 2]] -= np.linspace(rac[0, [0, 2]], rac[-1, [0, 2]], n)
    return local, rac

def cinematique(local, racine, P):
    """Positions des articulations (images, os, 3)."""
    n = len(local); pos = np.zeros((n, len(OS), 3)); g = [None] * len(OS)
    for k, p in enumerate(PARENT):
        q = R.from_quat(local[:, k])
        if p < 0: g[k] = q; pos[:, k] = racine
        else: g[k] = g[p] * q; pos[:, k] = pos[:, p] + g[p].apply(P[k] - P[p])
    return pos

def continu(q):
    """Même hémisphère d'une image à l'autre."""
    q = q.copy()
    for t in range(1, len(q)):
        s = np.sign((q[t] * q[t - 1]).sum(-1, keepdims=True)); s[s == 0] = 1; q[t] *= s
    return q
