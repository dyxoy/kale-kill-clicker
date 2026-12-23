"""Corps humains : lit la base libre (CC0) de MakeHuman, la modèle avec ses « targets », et rend des maillages en mètres.
   Chemin de MakeHuman : variable MAKEHUMAN, ou /home/user/makehumancommunity/makehuman/makehuman/data"""
import json, os
import numpy as np

DATA = os.environ.get('MAKEHUMAN', '/home/user/makehumancommunity/makehuman/makehuman/data')

class Base:
    """base.obj : sommets, faces (quads) par groupe, coordonnées de texture."""
    def __init__(self):
        v, vt, faces, groupe = [], [], {}, None
        for l in open(f'{DATA}/3dobjs/base.obj'):
            p = l.split()
            if not p: continue
            if p[0] == 'v': v.append([float(x) for x in p[1:4]])
            elif p[0] == 'vt': vt.append([float(x) for x in p[1:3]])
            elif p[0] == 'g': groupe = p[1]; faces.setdefault(groupe, [])
            elif p[0] == 'f':
                q = [t.split('/') for t in p[1:]]
                f = [int(t[0]) - 1 for t in q]; u = [int(t[1]) - 1 for t in q]
                if len(f) == 3: f.append(f[2]); u.append(u[2])
                faces[groupe].append(f + u)
        self.v = np.array(v); self.vt = np.array(vt)
        self.faces = {g: np.array(f) for g, f in faces.items() if f}
        mh = json.load(open(f'{DATA}/rigs/default.mhskel'))
        self.os, self.joints = mh['bones'], mh['joints']
        w = json.load(open(f'{DATA}/rigs/default_weights.mhw'))['weights']
        self.poids = {b: (np.array([i for i, _ in l], int), np.array([x for _, x in l])) for b, l in w.items()}

_cache = {}
def target(nom):
    if nom not in _cache:
        d = []
        with open(f'{DATA}/targets/{nom}.target') as f:
            for l in f:
                if l.startswith('#') or not l.strip(): continue
                i, x, y, z = l.split(); d.append((int(i), float(x), float(y), float(z)))
        a = np.array(d) if d else np.zeros((0, 4))
        _cache[nom] = (a[:, 0].astype(int), a[:, 1:])
    return _cache[nom]

def macros(genre=1, age=.5, muscle=.5, poids=.5, taille=.5, proportions=.5, race=(1/3, 1/3, 1/3)):
    """Poids des targets générales, comme dans MakeHuman. race = (africaine, asiatique, caucasienne)."""
    if age < .5:
        bebe = max(0, 1 - age * 5.333); jeune = max(0, (age - .1875) * 3.2); enfant = max(0, min(1, 5.333 * age) - jeune); vieux = 0
    else: bebe = enfant = 0; vieux = age * 2 - 1; jeune = 1 - vieux
    ages = {'baby': bebe, 'child': enfant, 'young': jeune, 'old': vieux}
    trois = lambda x, n: {'max' + n: max(0, x * 2 - 1), 'min' + n: max(0, 1 - x * 2), 'average' + n: 1 - abs(x * 2 - 1)}
    out = {}
    for g, wg in (('male', genre), ('female', 1 - genre)):
        for a, wa in ages.items():
            for r, wr in zip(('african', 'asian', 'caucasian'), race): out[f'macrodetails/{r}-{g}-{a}'] = wg * wa * wr
            for m, wm in trois(muscle, 'muscle').items():
                for p, wp in trois(poids, 'weight').items():
                    w = wg * wa * wm * wp
                    out[f'macrodetails/universal-{g}-{a}-{m}-{p}'] = w
                    for h, wh in trois(taille, 'height').items():
                        if not h.startswith('average'): out[f'macrodetails/height/{g}-{a}-{m}-{p}-{h}'] = w * wh
                    out[f'macrodetails/proportions/{g}-{a}-{m}-{p}-idealproportions'] = w * max(0, proportions * 2 - 1)
                    out[f'macrodetails/proportions/{g}-{a}-{m}-{p}-uncommonproportions'] = w * max(0, 1 - proportions * 2)
    return {k: w for k, w in out.items() if w > 1e-4}

def modeler(base, details=None, **m):
    """Sommets en mètres, pieds au sol, y en haut, z vers l'avant."""
    v = base.v.copy()
    for nom, w in {**macros(**m), **(details or {})}.items():
        chemin = f'{DATA}/targets/{nom}.target'
        if not os.path.exists(chemin):
            if w > .02: print('  target absente :', nom)
            continue
        i, d = target(nom); v[i] += d * w
    corps = np.unique(base.faces['body'][:, :4])
    v *= .1; v[:, 1] -= v[corps, 1].min()
    return v

def articulations(base, v):
    return {n: v[i].mean(0) for n, i in base.joints.items()}
