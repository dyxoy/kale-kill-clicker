"""Les gens de l'histoire.   python civils.py <dossier> <qui>
   Écrit <qui>.js et <qui>-loin.js, la même personne en quelques milliers de triangles, pour les foules."""
import sys, time, contextlib
from finir import *
from formes import Forme, tour, tube, bloc, plaque, unir
from visages import *
t0 = time.time(); dossier, qui = sys.argv[1], sys.argv[2]; base = mh.Base()
NEZ = 'nose/nose-hump-incr'; homme = lambda **k: dict(dict(genre=1, age=.5, muscle=.5, poids=.5, taille=.5, proportions=.6, race=(.10, .28, .62)), **k)
Q = {
  'yusuf': dict(st=1.67, m=homme(age=.98, muscle=.34, poids=.40, proportions=.4), d={NEZ: .5, 'nose/nose-scale-vert-incr': .3}, peau='#8d5a39', poil='#dcd6c9', style=dict(barbe=1, moustache=1, long=.020, menton=1.8, mlong=.008, fronce=.15, sourcils=1.5, age=1., fond=.5), habit='#d3cab2', gilet='#2c4736', coiffe=('turban', '#ece5d2', 6), pieds='#4a2f1c', chale='#6f5138'),
  'gamin': dict(st=1.28, m=homme(age=.185, muscle=.5, poids=.45), d={'eyes/l-eye-scale-incr': .35, 'eyes/r-eye-scale-incr': .35}, peau='#9a6440', poil='#17100b', style=dict(barbe=0, moustache=0, fronce=.0, sourcils=.7, khol=.6), habit='#4c7a8c', gilet='#6e3d28', bas=.02, coiffe=('cheveux', '#17100b'), pieds=None),
  'arham-petit': dict(st=1.28, m=homme(age=.185, muscle=.5, poids=.45), d={'eyes/l-eye-scale-incr': .35, 'eyes/r-eye-scale-incr': .35}, peau='#9a6440', poil='#17100b', style=dict(barbe=0, moustache=0, fronce=.0, sourcils=.7, khol=.6), habit='#e2d9c2', bas=.02, coiffe=('cheveux', '#17100b'), pieds=None),
  'zaynab': dict(st=1.66, m=homme(genre=0, age=.48, muscle=.45, poids=.46, proportions=.8), d={'nose/nose-scale-vert-incr': .1, 'eyes/l-eye-scale-incr': .25, 'eyes/r-eye-scale-incr': .25}, peau='#ab7149', poil='#17100b', style=dict(barbe=0, moustache=0, fronce=-.2, sourcils=.75, khol=1.0, levres='#9d4a43'), habit='#e9e1cc', bas=.03, coiffe=('dupatta', '#0f7a45', '#e0ad3c'), pieds='#5a3820'),
  'paysanne': dict(st=1.62, m=homme(genre=0, age=.62, muscle=.45, poids=.55), d={}, peau='#94603c', poil='#1c1410', style=dict(barbe=0, moustache=0, fronce=.1, sourcils=.7, khol=.8, levres='#8a463f', age=.3), habit='#a8506a', bas=.03, coiffe=('dupatta', '#c98a35', '#8c2f2a'), pieds='#4a2f1c'),
  'paysan': dict(st=1.74, m=homme(age=.58, muscle=.6, poids=.48), d={NEZ: .4}, peau='#8a5735', poil='#1c1410', style=dict(barbe=.0, moustache=1, mlong=.006, fronce=.4, sourcils=1., fond=.5, age=.4), habit='#93a3a6', gilet='#4d3a2c', coiffe=('turban', '#d3c39c', 5), pieds='#4a2f1c'),
  'montagnard': dict(st=1.70, m=homme(age=.64, muscle=.62, poids=.48, race=(.05, .45, .50)), d={NEZ: .3}, peau='#a06a45', poil='#3a2a20', style=dict(barbe=1, moustache=1, long=.010, menton=1.1, mlong=.006, fronce=.3, sourcils=1., age=.6), habit='#b9ab90', gilet='#5b4c3c', coiffe=('pakol', '#8b7355'), pieds='#4a2f1c', chale='#7d6a55'),
  'citadin': dict(st=1.75, m=homme(age=.55, muscle=.42, poids=.52), d={NEZ: .25}, peau='#a36c47', poil='#17100b', style=dict(barbe=0, moustache=.9, mlong=.004, fronce=.2, sourcils=.9, fond=.3), habit='#2c3138', tenue='sherwani', bas_c='#e6e0cf', coiffe=('karakul', '#6a6663'), pieds='#241812'),
  'tariq': dict(st=1.77, m=homme(age=.52, muscle=.48, poids=.44), d={NEZ: .2, 'chin/chin-prominent-incr': .1}, peau='#a56e48', poil='#17100b', style=dict(barbe=0, moustache=.8, mlong=.0035, fronce=.2, sourcils=.9, fond=.3), tenue='officier', habit='#8a7d56', coiffe=('casquette', '#6d6341'), lunettes=True, pieds='#2c1c12'),
  'officier': dict(st=1.80, m=homme(age=.56, muscle=.48, poids=.46, race=(0, 0, 1)), d={NEZ: .10, 'chin/chin-prominent-incr': .15}, peau='#dcab8a', poil='#74553a', style=dict(barbe=0, moustache=.75, mlong=.0030, fronce=.2, sourcils=.7, fond=.1), tenue='officier', habit='#a49d88', coiffe=('casquette', '#97917e', .016), pieds='#2c1c12'),
  'arham-kaki': dict(st=1.93, m=CORPS_ARHAM, d=ARHAM, peau=PEAU_ARHAM, poil='#1c110b', style=dict(STYLE_ARHAM, long=.006, menton=.9), tenue='officier', habit='#8f8158', coiffe=('turban', '#8a7a4e', 7), crocs=True, brelage=True, pieds='#2c1c12', crete=True),
  'lutteur': dict(st=1.93, m=dict(CORPS_ARHAM, age=.5, muscle=1., poids=.52), d=ARHAM, peau=PEAU_ARHAM, poil='#1c110b', style=dict(STYLE_ARHAM, long=.002, menton=.4, barbe=.55, mlong=.006, fronce=.5), tenue='torse', habit='#b3392c', coiffe=('cheveux', '#17100b')),
  'shera': dict(st=1.90, m=homme(age=.62, muscle=.85, poids=.98, taille=.6), d={'nose/nose-width2-incr': .5, 'chin/chin-width-incr': .5}, peau='#8e5936', poil='#17100b', style=dict(barbe=.35, moustache=1, long=.002, menton=.2, mlong=.010, fronce=1., sourcils=1.2, fond=.6), tenue='torse', habit='#2f5d8a', coiffe=('cheveux', '#17100b'), crocs=True),
  'marin': dict(st=1.71, m=homme(age=.40, muscle=.52, poids=.42), d={NEZ: .15}, peau='#8a5535', poil='#17100b', style=dict(barbe=0, moustache=.35, mlong=.003, fronce=.1, sourcils=.8), tenue='marin', habit='#e9ecee', col='#29487a', coiffe=('bonnet', '#f3f3ee'), pieds='#17181c'),
  'doyenne': dict(st=1.51, m=homme(genre=0, age=.99, muscle=.34, poids=.54), d={NEZ: .35, 'nose/nose-scale-vert-incr': .25}, peau='#9a6841', poil='#dcd6ca', style=dict(barbe=0, moustache=0, fronce=.35, sourcils=.7, khol=.15, levres='#8c5548', age=1.), habit='#aeb3ae', jeu=(.034, .036), bas=.03, coiffe=('dupatta', '#d8d0bc', '#a8996e'), pieds='#4a2f1c'),
  'harnam-civil': dict(st=1.83, m=dict(genre=1, age=.60, muscle=.70, poids=.54, taille=.5, proportions=.75, race=(.05, .20, .75)), d={NEZ: .5, 'nose/nose-scale-vert-incr': .2, 'chin/chin-prominent-incr': .2}, peau='#a26e46', poil='#33261c', style=dict(barbe=1, moustache=1, long=.013, menton=1.7, mlong=.007, fronce=.25, sourcils=1.2, age=.35), habit='#dcd2b6', gilet='#3c4a5e', coiffe=('dastar', '#8d3b1f'), crocs=True, pieds='#4a2f1c'),
  'ranger': dict(st=1.90, m=homme(age=.48, muscle=.72, poids=.46, taille=.6), d={NEZ: .35, 'chin/chin-prominent-incr': .2}, peau='#98633d', poil='#120c08', style=dict(barbe=0, moustache=1, mlong=.007, fronce=.6, sourcils=1.1), tenue='officier', habit='#1d1f24', coiffe=('eventail', '#1b1c20', '#d8b04a'), crocs=True, pieds='#0f0f12'),
  'garde-inde': dict(st=1.90, m=homme(age=.50, muscle=.72, poids=.46, taille=.6), d={NEZ: .2, 'chin/chin-width-incr': .25}, peau='#8f5c39', poil='#120c08', style=dict(barbe=0, moustache=1, mlong=.006, fronce=.6, sourcils=1.), tenue='officier', habit='#9a8250', coiffe=('eventail', '#a6402a', '#e2c070'), crocs=True, pieds='#0f0f12'),
  'avocat': dict(st=1.79, m=dict(genre=1, age=.66, muscle=.45, poids=.52, taille=.5, proportions=.6, race=(.0, .0, 1.)), d={NEZ: .2}, peau='#c89a7e', poil='#4a3c30', style=dict(barbe=0, moustache=0, fronce=.5, sourcils=.6, age=.55), tenue='marin', habit='#c9bd9f', col='#b9ad90', coiffe=('cheveux', '#4a3c30'), pieds='#3a2a1c'),
}; Q['tariq-nu'] = dict(Q['tariq'], lunettes=None); Q['lieutenant'] = dict(Q['tariq'], st=1.70, m=homme(age=.385, muscle=.42, poids=.40), d={'eyes/l-eye-scale-incr': .16, 'eyes/r-eye-scale-incr': .16}, peau='#8c5a3a', poil='#120c08', style=dict(barbe=0, moustache=0, fronce=.0, sourcils=.75, fond=.2), habit='#7a7250', coiffe=('cheveux', '#120c08'), lunettes=None); Q = Q[qui]            # Tariq quand il essuie ses lunettes : elles sont dans machines.js
c = Corps(base, Q['st'], Q['d'], **Q['m']); e = c.e; S = dict(Q['style'], poil=Q['poil']); femme = Q['m']['genre'] == 0; petit = Q['st'] < 1.5; T0 = c.v[np.unique(base.faces['body'][:, :4])]
et = (T0[:, 1].max() - c.p('tete')[1]) / .1717 if petit else e; print(qui, 'tête', round((T0[:, 1].max() - c.p('tete')[1]) / e, 4), 'e', round(e, 3), 'et', round(et, 3))
@contextlib.contextmanager
def a_la_tete():                                         # la tête d'un enfant n'a pas l'échelle de son corps
    v = c.e; c.e = et
    try: yield
    finally: c.e = v

def crane():
    v = T0[T0[:, 1] > c.p('tete')[1] + .06 * et]; ligne = c.j['eye.L____head'][1] + .040 * et; w = v[v[:, 1] > ligne]
    return ligne, v[:, 1].max(), np.abs(w[:, 0]).max(), (w[:, 2].max() - w[:, 2].min()) / 2, (w[:, 2].max() + w[:, 2].min()) / 2

def gilet(sur, couleur, bas):
    """Un gilet ouvert : le buste de la tunique, un peu décollé."""
    bras = sur.W[:, [I[x + s] for x in ('bras', 'avantbras', 'torsion', 'main') for s in 'GD']].sum(1); v = sur.v; haut_ = c.p('cou')[1] + .004; g = (bras < .42) & (v[:, 1] > bas) & (v[:, 1] < haut_) & ~((np.abs(v[:, 0]) < .030 * e) & (v[:, 2] > c.p('poitrine')[2])); u, f = ct.sous_maillage(v, [np.array(q) for q in sur.f], g)
    w = v[u].copy(); n = ct.normales(w, f); bo = np.unique(np.concatenate(ct.bords(f))); b = np.zeros(len(w), bool); b[bo] = True; dv = b & (w[:, 2] > c.p('poitrine')[2]) & (np.abs(w[:, 0]) < .075 * e) & (w[:, 1] > bas + .03) & (w[:, 1] < haut_ - .05 * e); w[dv, 0] = np.sign(w[dv, 0]) * .028 * e; bb = b & (w[:, 1] < bas + .05 * e); w[bb, 1] = bas
    w = ct.lisser_bords(w, f, 14); n = ct.normales(w, f); w = w + n * .012 * e; k = Piece('gilet', w, f, sur.W[u], hx(couleur) * (.85 + .3 * bruit(w, 40)[:, None]), LAINE); return k

def dupatta(couleur, bord, sur, nattes):
    """Le voile : une étoffe posée sur la tête, qui tombe sur les épaules (simulation)."""
    y = T0[:, 1].max() + .035; av = c.j['eye.L____head'][2] + .002; L, P, pas = 1.10 * e, .78 * e, .022 * e; A, B = int(L / pas) | 1, int(P / pas); V = np.array([[(a / (A - 1) - .5) * L, y - .12 * abs((a / (A - 1) - .5) * 2) ** 2 * e, av - b * pas] for b in range(B) for a in range(A)]); F_ = [[b * A + a, b * A + a + 1, (b + 1) * A + a + 1, (b + 1) * A + a] for b in range(B - 1) for a in range(A - 1)]
    dur = arbre(Piece('x', c.v, c.faces, 0, 1, 0), sur, nattes); tout = ct.objet('dessous', np.concatenate([c.v, sur.v]), c.faces + [[i + len(c.v) for i in q] for q in sur.f]); o = ct.objet('voile', V, F_); g = o.vertex_groups.new(name='fixe'); g.add([a for a in range(A) if abs(V[a, 0]) < .035 * e], 1, 'REPLACE')
    kv, kf, _, _ = ct.tomber(o, tout, 62, masse=.14, raideur=7, flexion=.02, qualite=8, soi=False); bpy.data.objects.remove(o); bpy.data.objects.remove(tout); 
    G_ = kv.reshape(B, A, 3)
    for _ in range(3): G_[1:-1, 1:-1] = G_[1:-1, 1:-1] * .4 + .15 * (G_[:-2, 1:-1] + G_[2:, 1:-1] + G_[1:-1, :-2] + G_[1:-1, 2:])
    kv = G_.reshape(-1, 3); kv = ct.lisser_bords(kv, kf, 5); n = ct.normales(kv, kf)
    for i in range(len(kv)):
        p, m, _, d = dur.find_nearest(Vector(kv[i]))
        if p is not None and (kv[i] - np.array(p)) @ np.array(m) < .009: kv[i] = np.array(p) + np.array(m) * .011
    W = poids_proches(kv, Piece('x', c.v, c.faces, c.W, 1, 0), sur); br = [I[x + s] for x in ('bras', 'avantbras', 'torsion', 'main', 'doigts', 'bouts', 'pouce') for s in 'GD']; W[:, I['poitrine']] += W[:, br].sum(1) * .72; W[:, br] *= .28; ma = W[:, I['machoire']].copy(); W[:, I['tete']] += ma; W[:, I['machoire']] = 0
    a = np.tile(np.arange(A), B); b = np.repeat(np.arange(B), A); li = (a < 2) | (a > A - 3) | (b < 1) | (b > B - 3); li2 = (a == 3) | (a == A - 4); cc = np.where((li | li2)[:, None], hx(bord), hx(couleur)); so = np.clip((c.p('poitrine')[1] - kv[:, 1]) / (.45 * e), 0, .55); m = len(kv)
    return Piece('voile', np.concatenate([kv, kv - n * .003]), kf + [[i + m for i in q[::-1]] for q in kf], np.tile(W, (2, 1)), np.tile(cc, (2, 1)), TISSU, np.tile(so, 2))

vider(); corps = c.objet(); taille = c.p('ventre')[1] + .012; tenue = Q.get('tenue', 'kameez'); p = []; genou = c.p('tibiaG')[1]
if tenue == 'torse':                                     # à l'akhara : le corps nu et le langot
    fc = np.array([q + [q[-1]] * (4 - len(q)) for q in c.faces]); v = c.v; hanche = c.p('cuisseG')[1]
    main_ = np.zeros(len(v), bool)
    for s in 'GD': a, m = c.p('avantbras' + s), c.p('main' + s); L = np.linalg.norm(m - a); d = (m - a) / L; main_ |= ((v - a) @ d > L - .028 * e) & (np.sign(v[:, 0]) == np.sign(m[0])) & (np.linalg.norm(v - m, axis=1) < .30 * e)
    u, f = ct.sous_maillage(v, fc, ~main_ & (v[:, 1] < c.p('cou')[1] + .006 * e) & (v[:, 1] > c.p('piedG')[1] + .06 * e)); B0 = Piece('torse', v[u], f, c.W[u], hx(Q['peau']) * (.90 + .16 * bruit(v[u], 9)[:, None]), PEAU); p.append(simplifier(B0, 7600))
    u, f = ct.sous_maillage(v, c.tights, (v[:, 1] < hanche + .085 * e) & (v[:, 1] > hanche - .13 * e) & (np.abs(v[:, 0]) < .30 * e)); w = v[u]; w = w + ct.normales(w, f) * .010 * e; sh = Piece('langot', w, f, c.W[u], hx(Q['habit']) * (.85 + .3 * bruit(w, 30)[:, None]), TISSU); p.append(sh)
    r, f = anneau(arbre(B0), np.array([0, hanche + .085 * e, c.p('bassin')[2]]), np.array([0, 1., .10]), np.array([0, 0, 1.]), .040 * e, .012 * e, n=44, rang=4); p.append(Piece('ceinture', r, f, poids_proches(r, B0), hx(Q['habit']) * .8, TISSU)); p += membres(c, Q['peau'], mains=True, pieds=True, tm=900, tp=800); v0 = B0
else:
    off = tenue == 'officier'; sher = tenue == 'sherwani'; mar = tenue == 'marin'; col = hx(Q['habit'])
    bas = c.p('cuisseG')[1] - (.09 if off else .015) if off or mar else genou - (.0 if sher else Q.get('bas', -.02))
    v0 = haut(c, corps, col, jeu=Q.get('jeu') or ((.017, .013) if off else (.014, .016)), bas=bas, evase=(.12, .16) if off else (.05, .07) if mar else (.16, .24) if sher else (.40, .60) if femme else (.30, .52), images=28 if off else 34, cintre=(taille, .010) if off or sher or femme else None, tris=4600 if not off else 3600, flexion=.9 if off or sher else .25, col=.030, fentes=not off and not sher and not mar, plis=.6 if off or sher else 1.)
    if off: v0.s *= .3
    b = pantalon(c, corps, hx(Q['bas_c']) if 'bas_c' in Q else col * .92, ample=.050 if not sher and not mar else .030 if mar else .022, tris=1900, serre=.007); sous(b, v0, .009, v0.v[:, 1].min() + .02)
    if sher: u, f = ct.sous_maillage(b.v, b.f, b.v[:, 1] < v0.v[:, 1].min() + .28 * e); b = Piece(b.nom, b.v[u], f, b.W[u], b.c[u], b.m[u], b.s[u], b.uv[u], b.k[u])      # sous le manteau, rien ne dépasse
    p = [v0, b]
    if not femme: p.append(col_droit(c, v0, hx(Q['col']) if mar else col * 1.06, haut_=.045 if sher else .034))
    if 'gilet' in Q: p.append(gilet(v0, Q['gilet'], taille - .11 * e))
    if sher:                                             # les boutons du sherwani
        a = arbre(v0)
        for k in range(8): y = c.p('cou')[1] - (.035 + .058 * k) * e; h = a.ray_cast(Vector((0, y, .5)), Vector((0, 0, -1)))[0]; p.append(tour([(0, -.004), (.006, -.002), (.006, .002), (0, .004)], 8, 'z', couleur='#cdb06a', genre=METAL).va(*(np.array(h) + [0, 0, .003])).piece('bouton', I['poitrine'] if y > c.p('dos')[1] else I['ventre']))
    if off:
        a = arbre(v0); p += ceinture(c, v0, taille, '#4a2f1b' if not Q.get('brelage') else '#6d6440', hauteur=.055, epais=.005)
        for x in (-.095, .095): h = a.ray_cast(Vector((x * e, c.p('poitrine')[1] + .02 * e, .5)), Vector((0, 0, -1)))[0]; q, f = boite([x * e, c.p('poitrine')[1] + .02 * e, h[2] + .004 * e], [.050 * e, .055 * e, .008 * e]); p.append(Piece('poche', q, f, 'poitrine', col * .93, TISSU)); q, f = boite([x * e, c.p('poitrine')[1] + .062 * e, h[2] + .007 * e], [.052 * e, .016 * e, .009 * e]); p.append(Piece('poche', q, f, 'poitrine', col * 1.0, TISSU))
        r, f = sangle(c, v0, 1, cote=-1, largeur=.030, epais=.004, n=44); p.append(Piece('baudrier', r, f, poids_proches(r, v0), hx('#4a2f1b') * (.85 + .3 * bruit(r, 50)[:, None]), CUIR))
        if Q.get('brelage'):
            r, f = sangle(c, v0, 1, cote=1, largeur=.045, epais=.004, n=44); p.append(Piece('brelage', r, f, poids_proches(r, v0), hx('#7a7048') * (.85 + .3 * bruit(r, 50)[:, None]), TISSU))
        for s, L in ((1, 'G'), (-1, 'D')):                  # les pattes d'épaule, posées sur l'étoffe
            o = c.p('bras' + L); pt, no = [], []
            for x in np.linspace(o[0] + s * .012 * e, o[0] - s * .100 * e, 9): h = a.ray_cast(Vector((x, o[1] + .3, o[2] - .004)), Vector((0, -1, 0))); pt.append(np.array(h[0]) + [0, .003, 0]); no.append(np.array(h[1]))
            q, f = ruban(np.array(pt), np.array(no), .036 * e, .004 * e, plis=1); p.append(Piece('patte', q, f, poids_proches(q, v0), col * .80, TISSU))
    p += membres(c, Q['peau'], mains=True, pieds=Q['pieds'] is None, tm=900 if not petit else 700, tp=700)
    if Q['pieds']: p.append(bottes(c, Q['pieds'], haut_=.20 if off else .13, epais=.010, tris=800))
if 'chale' in Q:                                         # une couverture sur les épaules
    pli = lambda t, k: (.018 + .012 * np.sin(k * 8 + 2 * np.sin(t)) + .005 * np.sin(5 * t + k * 7)) * e; dessous = [x for x in p if x.nom in ('haut', 'gilet', 'col')]; nu = Piece('x', c.v, c.faces, c.W, 1, 0); y = c.p('cou') + np.array([0, -.105, .0]) * e; r, f = anneau(arbre(*dessous, nu), y, np.array([0, 1., .22]), np.array([0, 0, 1.]), .24 * e, .010 * e, n=64, rang=10, ecart=.016 * e, decale=pli, portee=.42); k = np.tile(np.linspace(0, 1, 10), 64); bd = k < .14; m = len(r); W_ = poids_proches(r, v0); r = couvrir(r, f, W_, .013 * e, *dessous, nu); n_ = ct.normales(r, f)
    p.append(Piece('chale', np.concatenate([r, r - n_ * .006]), f + [[i + m for i in q[::-1]] for q in f], np.tile(W_, (2, 1)), np.tile(np.where(bd[:, None], hx('#a8522c'), hx(Q['chale'])), (2, 1)), LAINE))
with a_la_tete():
    T, F = tete(c, Q['peau'], S, tris=4200, col=.030 * e / et); p.append(T); p += yeux(c, K=12)
    if S['barbe'] or S['moustache']: p += poils(T, F, c, S, Q['poil'], couches=5)
    if Q.get('crocs'): p += crocs(c, F, Q['poil'], L=.85, relever=.8)
    K = Q['coiffe']; ligne, ht, rx, rz, cz = crane(); H_ = ht - ligne; print('crâne', round(H_, 4))
    if K[0] == 'cheveux': p.append(cheveux(c, F, K[1], epais=.011 if not petit else .013, tris=1100))
    if K[0] == 'turban': p += turban(c, K[1], tours=K[2], ample=1.05, pan=True, crete=bool(Q.get('crete')), hauteur=1.0)
    if K[0] == 'dupatta': p.append(cheveux(c, F, Q['poil'], epais=.008, tris=700))
    if K[0] == 'dastar': p += turban(c, K[1], tours=6, ample=1.0, pan=False, sikh=True, hauteur=1.05, fin=True)
    if K[0] == 'eventail':                               # la relève de Wagah : un turban et sa crête plissée
        p += turban(c, K[1], tours=5, ample=.95, pan=True, crete=False, hauteur=1.0); vv, ff, cc = [], [], []; n = 30; ra = (.02, .10, .20, .262, .285)
        for i in range(n + 1):
            t = (i / n - .5) * 2.7
            for k, q in enumerate(ra): vv.append([np.sin(t) * q * et, ht + (np.cos(t) * q - .045) * et, cz + rz * .55 + (.013 if i % 2 else -.013) * q / .27 * et]); cc.append(hx(K[2]) if k >= 3 else hx(K[1]) * 1.15)
        for i in range(n):
            for k in range(4): a_ = i * 5 + k; ff.append([a_, a_ + 1, a_ + 6, a_ + 5])
        m = len(vv); vv = np.array(vv); p.append(Piece('eventail', np.concatenate([vv, vv - [0, 0, .003]]), ff + [[i + m for i in q[::-1]] for q in ff], 'tete', np.tile(np.array(cc), (2, 1)), TISSU))
    R = lambda pr, **k: tour([(r, y) for r, y in pr], 30, **k).mesure(rx * 1.05, 1, rz * 1.05).va(0, ligne, cz)
    if K[0] == 'bonnet': p += [R([(1.05, .012), (1.07, .030), (1.12, .036), (1.27, .056), (1.25, .070), (1.0, max(.078, H_ - .002)), (.55, H_ + .008), (0, H_ + .011)], couleur=K[1], genre=TISSU).tourne('x', -9, (0, ligne, cz)).piece('bonnet', I['tete']), R([(1.06, .004), (1.085, .008), (1.085, .032), (1.06, .036)], couleur='#1c2a48', genre=TISSU).tourne('x', -9, (0, ligne, cz)).piece('bandeau', I['tete']), cheveux(c, F, Q['poil'], epais=.006, tris=500)]
    if K[0] == 'pakol': p += [R([(1.10, .012), (1.22, .004), (1.30, .016), (1.24, .034), (1.10, .040), (1.04, .044), (1.05, H_ - .010), (.95, H_ + .004), (.55, H_ + .011), (0, H_ + .012)], couleur=K[1], genre=LAINE).salit(.35, 40).tremble(.002, 30).piece('pakol', I['tete']), cheveux(c, F, Q['poil'], epais=.004, tris=300)]
    if K[0] == 'karakul': p += [R([(1.02, -.004), (1.05, .030), (1.03, .070), (.96, .098), (.80, .104), (.55, .092), (0, .084)], couleur=K[1], genre=LAINE).salit(.6, 130).tremble(.0035, 90).tourne('x', -5, (0, ligne, cz)).piece('karakul', I['tete']), cheveux(c, F, Q['poil'], epais=.006, tris=500)]
    if K[0] == 'casquette':
        if len(K) > 2: ligne += K[2] * et
        p += [R([(1.04, -.012), (1.05, .028), (1.10, .034), (1.42, .066), (1.40, .078), (1.05, .092), (0, .096)], couleur=K[1], genre=TISSU).salit(.2, 40).tourne('x', -6, (0, ligne, cz)).piece('casquette', I['tete']), R([(1.055, -.010), (1.075, -.006), (1.075, .012), (1.055, .016)], couleur='#2c1c12', genre=CUIR).tourne('x', -6, (0, ligne, cz)).piece('bandeau', I['tete']), cheveux(c, F, Q['poil'], epais=.006, tris=500), tour([(0, -.004), (.012, -.003), (.014, 0), (.009, .005), (0, .006)], 12, 'z', couleur='#e0ad3c', genre=METAL).va(0, ligne + .034, cz + rz * 1.05 * 1.13).tourne('x', -6, (0, ligne, cz)).piece('insigne', I['tete'])]
        vv = []; ff = []
        for i in range(15):
            t = (i / 14 - .5) * 2.0
            for k in range(4): r = 1.04 + .32 * k / 3 * np.cos(t * .62) ** .6; vv.append([np.sin(t) * rx * 1.05 * r, ligne - .008 - .016 * k / 3 - .006 * abs(t), cz + np.cos(t) * rz * 1.05 * r])
        for i in range(14):
            for k in range(3): ff.append([i * 4 + k, i * 4 + k + 1, (i + 1) * 4 + k + 1, (i + 1) * 4 + k])
        n = len(vv); vv = np.array(vv); p.append(Piece('visiere', np.concatenate([vv, vv - [0, .003, 0]]), ff + [[i + n for i in q[::-1]] for q in ff], 'tete', hx('#241710'), CUIR))
    if qui.startswith('tariq'): o_ = np.array(c.j['eye.L____head']) - c.p('tete'); print('verres : x', round(o_[0], 4), 'y', round(o_[1] - .002, 4), 'z', round(o_[2] + .017 * et, 4), 'taille', round(et, 3), 'charniere', round(F['axe'][2] - .01 - c.p('tete')[2], 4))
    if Q.get('lunettes'):
        J = c.j; z = J['eye.L____head'][2] + .017 * et; o = lambda x, y, r: tube([(x + r * np.cos(a), y + r * .9 * np.sin(a), z) for a in np.linspace(0, 2 * np.pi, 21)[:-1]], .0014, 6, ferme=True, couleur='#2a2320', genre=METAL); x, y = J['eye.L____head'][0], J['eye.L____head'][1] - .002
        p.append(unir(o(x, y, .0225 * et), o(-x, y, .0225 * et), tube([(-x + .0225 * et, y + .004, z), (0, y + .009, z + .003), (x - .0225 * et, y + .004, z)], .0014, 6, couleur='#2a2320', genre=METAL), *[tube([(s * (x + .0225 * et), y + .004, z), (s * .073 * et, y + .006, z - .012), (s * .078 * et, y + .004, F['axe'][2] - .01)], .0013, 5, couleur='#2a2320', genre=METAL) for s in (1, -1)]).piece('lunettes', I['tete']))
    if K[0] == 'dupatta':
        c.e = e; vider(); p.append(simplifier(dupatta(K[1], K[2], v0, next(x for x in p if x.nom == 'cheveux')), 6400)); c.e = et
    img = peindre_visage(c, F, Q['peau'], S, cote=512)
print('pièces', round(time.time() - t0), 's'); ombres(p)
for x in p: x.ao = .15 + .85 * x.ao
n = {}
for x in p: n[x.nom] = n.get(x.nom, 0) + x.tris()
print(qui, sum(n.values()), n); empaqueter(qui, assembler(p), c.P, dossier, dict(prise=c.prises()), image=img); lointain(qui, p, c, dossier, img); print('fini', qui, round(time.time() - t0), 's')
