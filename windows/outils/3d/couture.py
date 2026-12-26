"""Vêtements : taillés sur le patron « tights » de MakeHuman, puis tombés sur le corps par simulation de tissu (Blender)."""
import hashlib, os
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


def subdiviser(v, faces, W, groupes, niveau=2):
    """L'étoffe à mailles serrées avant la simulation. `groupes` : {nom: poids par sommet}."""
    o = objet('patron', v, faces, W)
    for n, x in groupes.items():
        g = o.vertex_groups.new(name=n)
        for i in np.nonzero(np.asarray(x) > 1e-4)[0]: g.add([int(i)], float(x[i]), 'REPLACE')
    m = o.modifiers.new('sub', 'SUBSURF'); m.levels = m.render_levels = niveau; r = lire(o); bpy.data.objects.remove(o); return r

def adoucir_maille(v, faces, poids, fois=3):
    """Lisse une étoffe là où `poids` le demande (0 à 1) : les ourlets libres ne frisottent plus."""
    a = np.array([(q[i], q[(i + 1) % len(q)]) for q in faces for i in range(len(q))]); a = np.concatenate([a, a[:, ::-1]]); n = np.bincount(a[:, 0], minlength=len(v)); v = np.array(v)
    for _ in range(fois): m = np.stack([np.bincount(a[:, 0], v[a[:, 1], k], len(v)) for k in range(3)], 1) / np.maximum(n, 1)[:, None]; v = v + (m - v) * (poids * .5)[:, None]
    return v

def draper(v0, faces, W, groupes, corps, pose, *reste, **options):
    """Voir `_draper`. Avec DRAPS=<dossier>, un essayage déjà fait n'est pas refait."""
    d = os.environ.get('DRAPS'); cle = hashlib.sha1(b''.join([np.round(v0, 6).tobytes(), W.astype(np.float32).tobytes(), groupes['fixe'].astype(np.float32).tobytes(), np.round(corps[0], 6).tobytes(), repr((reste, sorted(options.items()))).encode()])).hexdigest() if d else ''; f = f'{d}/{cle}.npy'
    if d and os.path.exists(f): return np.load(f)
    r = _draper(v0, faces, W, groupes, corps, pose, *reste, **options)
    if d: os.makedirs(d, exist_ok=True); np.save(f, r)
    return r

def _draper(v0, faces, W, groupes, corps, pose, images=40, masse=.3, raideur=14, flexion=.12, amorti=5, gonfle=0, ample=.04, qualite=6, frotte=14, soi=False, distance=.004):
    """Coud à plat, essaie bras baissés. `v0` : l'étoffe dans la pose du patron ; `corps` : (sommets, faces) dans la même pose ; `pose` : voir Corps.pose.
       Les plis naissent là où ils sont dans la vie (aisselle, coude, ceinture), puis l'étoffe retourne à la pose du patron."""
    cv, cf, cW = corps; co = objet('corps-pose', pose(cv, cW), cf); c = co.modifiers.new('col', 'COLLISION'); co.collision.thickness_outer = .005; co.collision.thickness_inner = .03; co.collision.cloth_friction = frotte
    o = objet('etoffe', pose(v0, W), faces); o.shape_key_add(name='pose', from_mix=False); k = o.shape_key_add(name='patron', from_mix=False); k.data.foreach_set('co', _bl(v0).ravel()); k.value = 0
    g = o.vertex_groups.new(name='fixe'); x = groupes['fixe']
    for i in np.nonzero(x > 1e-4)[0]: g.add([int(i)], float(x[i]), 'REPLACE')
    m = o.modifiers.new('tissu', 'CLOTH'); s = m.settings; s.quality = qualite; s.mass = masse; s.air_damping = 1.2; s.tension_stiffness = s.compression_stiffness = raideur; s.shear_stiffness = raideur * .5; s.bending_stiffness = flexion
    s.tension_damping = s.compression_damping = amorti; s.shear_damping = amorti; s.bending_damping = .3; s.shrink_min = -ample; s.vertex_group_mass = 'fixe'; s.pin_stiffness = 1; s.rest_shape_key = k
    if gonfle: s.use_pressure = True; s.uniform_pressure_force = gonfle
    q = m.collision_settings; q.use_collision = True; q.distance_min = distance; q.collision_quality = 3; q.use_self_collision = soi; q.self_distance_min = .003; q.self_friction = 5
    m.point_cache.frame_start = 1; m.point_cache.frame_end = images; sc = bpy.context.scene; sc.frame_start = 1; sc.frame_end = images
    for f in range(1, images + 1): sc.frame_set(f)
    dg = bpy.context.evaluated_depsgraph_get(); e = o.evaluated_get(dg); me = e.to_mesh(); r = np.zeros(len(me.vertices) * 3); me.vertices.foreach_get('co', r); r = _nous(r.reshape(-1, 3)); e.to_mesh_clear(); bpy.data.objects.remove(o); bpy.data.objects.remove(co)
    return pose(r, W, -1)
