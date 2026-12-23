"""Vêtements : taillés sur le patron « tights » de MakeHuman, puis tombés sur le corps par simulation de tissu (Blender)."""
import bpy, bmesh
import numpy as np
from scipy.spatial import cKDTree
import squelette as sq

def _bl(v): return np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1)      # notre repère → Blender
def _nous(v): return np.stack([v[:, 0], v[:, 2], -v[:, 1]], 1)

def sous_maillage(v, faces, garder):
    """Ne garde que les faces dont tous les sommets passent `garder` ; renumérote."""
    f = [list(dict.fromkeys(q)) for q in faces if garder[q].all()]
    u = np.unique(np.concatenate(f)); m = -np.ones(len(v), int); m[u] = np.arange(len(u))
    return u, [[int(m[i]) for i in q] for q in f]

def normales(v, faces):
    n = np.zeros_like(v)
    for q in faces:
        a = v[q[0]]
        for k in range(1, len(q) - 1):
            c = np.cross(v[q[k]] - a, v[q[k + 1]] - a)
            for i in (q[0], q[k], q[k + 1]): n[i] += c
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)

def bords(faces):
    """Boucles du bord, chacune comme une liste de sommets dans l'ordre."""
    ar = {}
    for q in faces:
        for a, b in zip(q, q[1:] + q[:1]): ar[(a, b)] = 1
    suite = {a: b for (a, b) in ar if (b, a) not in ar}; out = []
    while suite:
        a = next(iter(suite)); l = [a]
        while l[-1] in suite: l.append(suite.pop(l[-1]))
        out.append(l[:-1] if l[0] == l[-1] else l)
    return out

def objet(nom, v, faces, W=None):
    me = bpy.data.meshes.new(nom); me.from_pydata(_bl(v).tolist(), [], faces); me.update()
    me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    o = bpy.data.objects.new(nom, me); bpy.context.scene.collection.objects.link(o)
    if W is not None:
        for k in range(W.shape[1]):
            i = np.nonzero(W[:, k] > 1e-4)[0]
            if len(i):
                g = o.vertex_groups.new(name=f'{k:02d}')
                for a in i: g.add([int(a)], float(W[a, k]), 'REPLACE')
    return o

def lire(o, nos=len(sq.OS), evaluer=True):
    """Sommets, faces, poids d'un objet Blender, modificateurs appliqués."""
    dg = bpy.context.evaluated_depsgraph_get(); e = o.evaluated_get(dg) if evaluer else o; me = e.to_mesh()
    v = np.zeros(len(me.vertices) * 3); me.vertices.foreach_get('co', v); v = _nous(v.reshape(-1, 3))
    f = [list(p.vertices) for p in me.polygons]; W = np.zeros((len(v), nos)); noms = {g.index: g.name for g in o.vertex_groups}
    for i, s in enumerate(me.vertices):
        for g in s.groups:
            n = noms.get(g.group, '')
            if n.isdigit() and int(n) < nos: W[i, int(n)] = g.weight
    extra = {n: np.zeros(len(v)) for n in noms.values() if not n.isdigit()}
    for i, s in enumerate(me.vertices):
        for g in s.groups:
            n = noms.get(g.group, '')
            if n in extra: extra[n][i] = g.weight
    e.to_mesh_clear(); W /= np.maximum(W.sum(1, keepdims=True), 1e-9)
    return v, f, W, extra

def tomber(o, corps, images=45, masse=.3, raideur=12, flexion=.6, amorti=6, fixe='fixe', gonfle=0, retrait=0, soi=False, qualite=7):
    """Laisse tomber le tissu `o` sur `corps`."""
    c = corps.modifiers.new('col', 'COLLISION'); corps.collision.thickness_outer = .006; corps.collision.thickness_inner = .02; corps.collision.cloth_friction = 12
    m = o.modifiers.new('tissu', 'CLOTH'); s = m.settings; s.quality = qualite; s.mass = masse; s.air_damping = 1.5
    s.tension_stiffness = s.compression_stiffness = raideur; s.shear_stiffness = raideur * .6; s.bending_stiffness = flexion
    s.tension_damping = s.compression_damping = amorti; s.shrink_min = retrait
    if fixe in o.vertex_groups: s.vertex_group_mass = fixe; s.pin_stiffness = 1
    if gonfle: s.use_pressure = True; s.uniform_pressure_force = gonfle
    m.collision_settings.use_collision = True; m.collision_settings.distance_min = .004; m.collision_settings.use_self_collision = soi
    m.collision_settings.self_distance_min = .004; m.point_cache.frame_start = 1; m.point_cache.frame_end = images
    sc = bpy.context.scene; sc.frame_start = 1; sc.frame_end = images
    for f in range(1, images + 1): sc.frame_set(f)
    r = lire(o); corps.modifiers.remove(c); return r

def lisser_bords(v, faces, fois=12, garder=None):
    """Adoucit les bords découpés d'une étoffe (les mailles y font des dents), puis leur premier voisin."""
    v = np.array(v, float)
    for b in bords(faces):
        b = np.array(b); n = len(b)
        if n < 6: continue
        libre = np.ones(n, bool) if garder is None else ~garder[b]
        for _ in range(fois):
            m = (np.roll(v[b], 1, 0) + np.roll(v[b], -1, 0)) / 2; v[b[libre]] = v[b[libre]] * .5 + m[libre] * .5
    return v
