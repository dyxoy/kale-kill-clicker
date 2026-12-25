"""Les gens de l'histoire.   python civils.py <dossier> <qui>
   Écrit <qui>.js et <qui>-loin.js, la même personne en quelques milliers de triangles, pour les foules."""
import sys, time, contextlib
from habits import *
from scipy.spatial import cKDTree
from formes import Forme, plaque
from coiffes import *
from visages import *
t0 = time.time(); dossier, qui = sys.argv[1], sys.argv[2]; base = mh.Base()
NEZ = 'nose/nose-hump-incr'; homme = lambda **k: dict(dict(genre=1, age=.5, muscle=.5, poids=.5, taille=.5, proportions=.6, race=(.10, .28, .62)), **k)
Q = {
  'yusuf': dict(dents='#cbbd9d', cote=1024, st=1.67, m=homme(age=.98, muscle=.34, poids=.40, proportions=.4), d={NEZ: .5, 'nose/nose-scale-vert-incr': .3}, peau='#8d5a39', poil='#dcd6c9', style=dict(barbe=1, moustache=1, long=.020, menton=1.8, mlong=.008, fronce=.15, sourcils=1.5, age=1., fond=.5), habit='#d3cab2', gilet='#2c4736', coiffe=('turban', '#ece5d2', 6), pieds='#4a2f1c', chale='#6f5138'),
  'gamin': dict(st=1.28, m=homme(age=.185, muscle=.5, poids=.45), d={'eyes/l-eye-scale-incr': .35, 'eyes/r-eye-scale-incr': .35}, peau='#9a6440', poil='#17100b', style=dict(barbe=0, moustache=0, fronce=.0, sourcils=.7, khol=.6), habit='#4c7a8c', gilet='#6e3d28', bas=.02, coiffe=('cheveux', '#17100b'), pieds=None),
  'arham-petit': dict(st=1.28, m=homme(age=.185, muscle=.5, poids=.45), d={'eyes/l-eye-scale-incr': .35, 'eyes/r-eye-scale-incr': .35}, peau='#9f6d4a', poil='#17100b', style=dict(barbe=0, moustache=0, fronce=.0, sourcils=.7, khol=.3, degrade=True, cicatrice=1), tenue='capuche', habit='#2b2e35', bas_c='#3a3e46', coiffe=('degrade', '#17100b'), pieds='#e9e7df', cote=1024),
  'zaynab': dict(cote=1024, st=1.66, m=homme(genre=0, age=.48, muscle=.45, poids=.46, proportions=.8), d={'nose/nose-scale-vert-incr': .1, 'eyes/l-eye-scale-incr': .25, 'eyes/r-eye-scale-incr': .25}, peau='#ab7149', poil='#17100b', style=dict(barbe=0, moustache=0, fronce=-.2, sourcils=.75, khol=1.0, levres='#9d4a43'), habit='#e9e1cc', bas=.03, coiffe=('dupatta', '#0f7a45', '#c99a45'), pieds='#5a3820'),
  'paysanne': dict(st=1.62, m=homme(genre=0, age=.62, muscle=.45, poids=.55), d={}, peau='#94603c', poil='#1c1410', style=dict(barbe=0, moustache=0, fronce=.1, sourcils=.7, khol=.8, levres='#8a463f', age=.3), habit='#a8506a', bas=.03, coiffe=('dupatta', '#c98a35', '#8c2f2a'), pieds='#4a2f1c'),
  'paysan': dict(st=1.74, m=homme(age=.58, muscle=.6, poids=.48), d={NEZ: .4}, peau='#8a5735', poil='#1c1410', style=dict(barbe=.0, moustache=1, mlong=.006, fronce=.4, sourcils=1., fond=.5, age=.4), habit='#93a3a6', gilet='#4d3a2c', coiffe=('turban', '#d3c39c', 5), pieds='#4a2f1c'),
  'montagnard': dict(st=1.70, m=homme(age=.64, muscle=.62, poids=.48, race=(.05, .45, .50)), d={NEZ: .3}, peau='#a06a45', poil='#3a2a20', style=dict(barbe=1, moustache=1, long=.010, menton=1.1, mlong=.006, fronce=.3, sourcils=1., age=.6), habit='#b9ab90', gilet='#5b4c3c', coiffe=('pakol', '#8b7355'), pieds='#4a2f1c', chale='#7d6a55'),
  'citadin': dict(st=1.75, m=homme(age=.55, muscle=.42, poids=.52), d={NEZ: .25}, peau='#a36c47', poil='#17100b', style=dict(barbe=0, moustache=.9, mlong=.004, fronce=.2, sourcils=.9, fond=.3), habit='#2c3138', tenue='sherwani', bas_c='#e6e0cf', coiffe=('karakul', '#6a6663'), pieds='#241812'),
  'tariq': dict(cote=1024, st=1.77, m=homme(age=.52, muscle=.48, poids=.44), d={NEZ: .2, 'chin/chin-prominent-incr': .1}, peau='#a56e48', poil='#17100b', style=dict(barbe=0, moustache=.8, mlong=.0035, fronce=.2, sourcils=.9, fond=.3), tenue='officier', grade=1, revers=True, habit='#8a7d56', coiffe=('casquette', '#6d6341'), lunettes=True, pieds='#2c1c12'),
  'officier': dict(st=1.80, m=homme(age=.56, muscle=.48, poids=.46, race=(0, 0, 1)), d={NEZ: .10, 'chin/chin-prominent-incr': .15}, peau='#dcab8a', poil='#74553a', style=dict(barbe=0, moustache=.75, mlong=.0030, fronce=.2, sourcils=.7, fond=.1), tenue='officier', grade=2, habit='#a49d88', coiffe=('casquette', '#97917e', .016), pieds='#2c1c12'),
  'arham-kaki': dict(st=1.93, m=dict(CORPS_ARHAM, age=.5), d=ARHAM, peau=PEAU_ARHAM, poil='#1c110b', style=dict(STYLE_ARHAM, long=.0026, barbe=.8), tenue='tactique', habit='#23262b', bas_c='#6f6a4c', gilet_c='#5f5b42', coiffe=('degrade', '#1a100b'), pieds='#1c1d20', cote=1024),
  'lutteur': dict(st=1.93, m=dict(CORPS_ARHAM, age=.5, muscle=.92, poids=.50), d=ARHAM, peau=PEAU_ARHAM, poil='#1c110b', style=dict(STYLE_ARHAM, long=.0014, menton=.3, barbe=.45, moustache=.4, mlong=.0012, fronce=.5), tenue='torse', habit='#26292f', jogging=True, coiffe=('degrade', '#1a100b'), cote=1024),
  'kale': dict(dents='#eee9de', st=1.82, m=dict(genre=1, age=.70, muscle=.55, poids=.38, taille=.5, proportions=.78, race=(0, 1., 0)), d={'mouth/mouth-lowerlip-volume-decr': .55, 'mouth/mouth-upperlip-volume-decr': .55, 'mouth/mouth-scale-vert-decr': .30, 'head/head-oval': .55, 'head/head-scale-horiz-decr': .32, 'head/head-fat-decr': .45, 'nose/nose-width2-decr': .40, 'nose/nose-hump-incr': .18, 'eyes/l-eye-scale-incr': .10, 'eyes/r-eye-scale-incr': .10, 'cheek/l-cheek-bones-incr': .55, 'cheek/r-cheek-bones-incr': .55, 'cheek/l-cheek-volume-decr': .60, 'cheek/r-cheek-volume-decr': .60, 'chin/chin-prominent-incr': .28, 'chin/chin-width-decr': .50, 'chin/chin-jaw-drop-incr': .12, 'nose/nose-scale-vert-incr': .15, 'expression/units/asian/mouth-corner-puller': .08, 'expression/units/asian/eye-left-closure': .10, 'expression/units/asian/eye-right-closure': .10, 'expression/units/asian/eyebrows-left-down': .08, 'expression/units/asian/eyebrows-right-down': .08}, peau='#c89d7c', poil='#0c0b0d', style=dict(barbe=0, moustache=0, fronce=.10, sourcils=.70, khol=.25, levres='#a4685c', age=.09, fond=.1, implant='M'), tenue='soie', habit='#2c1a21', bas_c='#1b191d', fil='#8a1626', coiffe=('arriere', '#0c0b0d'), pieds='#100f12', iris='#1d120b', cote=1024),
  'general': dict(st=1.77, m=homme(age=.66, muscle=.50, poids=.56), d={NEZ: .2, 'chin/chin-prominent-incr': .1, 'expression/units/caucasian/mouth-compression': .3}, peau='#a56e48', poil='#2a2320', style=dict(barbe=0, moustache=1., mlong=.0042, fronce=.55, sourcils=1.0, fond=.35, age=.55), tenue='officier', habit='#5f6446', col_c='#5f6446', epaule='#7d1a20', pattes_col='#a51d26', grade=3, laiton='#e0b548', medailles=True, coiffe=('casquette', '#54593e', .010), lunettes=True, pieds='#17110d', cote=1024),
  'shera': dict(st=1.90, m=homme(age=.62, muscle=.85, poids=.98, taille=.6), d={'nose/nose-width2-incr': .5, 'chin/chin-width-incr': .5}, peau='#8e5936', poil='#17100b', style=dict(barbe=.35, moustache=1, long=.002, menton=.2, mlong=.010, fronce=1., sourcils=1.2, fond=.6), tenue='torse', habit='#2f5d8a', coiffe=('cheveux', '#17100b'), crocs=True),
  'marin': dict(st=1.71, m=homme(age=.40, muscle=.52, poids=.42), d={NEZ: .15}, peau='#8a5535', poil='#17100b', style=dict(barbe=0, moustache=.35, mlong=.003, fronce=.1, sourcils=.8), tenue='marin', habit='#e9ecee', col='#29487a', coiffe=('bonnet', '#f3f3ee'), pieds='#17181c'),
  'doyenne': dict(dents='#cfc2a5', st=1.51, m=homme(genre=0, age=.99, muscle=.34, poids=.54), d={NEZ: .35, 'nose/nose-scale-vert-incr': .25}, peau='#9a6841', poil='#dcd6ca', style=dict(barbe=0, moustache=0, fronce=.35, sourcils=.7, khol=.15, levres='#8c5548', age=1.), habit='#aeb3ae', jeu=(.034, .036), bas=.03, coiffe=('dupatta', '#d8d0bc', '#a8996e'), pieds='#4a2f1c'),
  'harnam-civil': dict(cote=1024, st=1.83, m=dict(genre=1, age=.60, muscle=.70, poids=.54, taille=.5, proportions=.75, race=(.05, .20, .75)), d={NEZ: .5, 'nose/nose-scale-vert-incr': .2, 'chin/chin-prominent-incr': .2}, peau='#a26e46', poil='#33261c', style=dict(barbe=1, moustache=1, long=.013, menton=1.7, mlong=.007, fronce=.25, sourcils=1.2, age=.35), habit='#dcd2b6', gilet='#3c4a5e', coiffe=('dastar', '#8d3b1f'), crocs=True, pieds='#4a2f1c'),
  'ranger': dict(st=1.90, m=homme(age=.48, muscle=.72, poids=.46, taille=.6), d={NEZ: .35, 'chin/chin-prominent-incr': .2}, peau='#98633d', poil='#120c08', style=dict(barbe=0, moustache=1, mlong=.007, fronce=.6, sourcils=1.1), tenue='officier', laiton='#d8dadd', ceinture='#0f0f12', habit='#1d1f24', coiffe=('eventail', '#1b1c20', '#d8b04a'), crocs=True, pieds='#0f0f12'),
  'garde-inde': dict(st=1.90, m=homme(age=.50, muscle=.72, poids=.46, taille=.6), d={NEZ: .2, 'chin/chin-width-incr': .25}, peau='#8f5c39', poil='#120c08', style=dict(barbe=0, moustache=1, mlong=.006, fronce=.6, sourcils=1.), tenue='officier', ceinture='#e9e6dc', habit='#9a8250', coiffe=('eventail', '#a6402a', '#e2c070'), crocs=True, pieds='#0f0f12'),
  'avocat': dict(st=1.79, m=dict(genre=1, age=.66, muscle=.45, poids=.52, taille=.5, proportions=.6, race=(.0, .0, 1.)), d={NEZ: .2}, peau='#c89a7e', poil='#4a3c30', style=dict(barbe=0, moustache=0, fronce=.5, sourcils=.6, age=.55), tenue='marin', habit='#c9bd9f', col='#b9ad90', coiffe=('cheveux', '#4a3c30'), pieds='#3a2a1c'),
}; Q['tariq-nu'] = dict(Q['tariq'], lunettes=None); Q['lieutenant'] = dict(Q['tariq'], st=1.70, m=homme(age=.385, muscle=.42, poids=.40), d={'eyes/l-eye-scale-incr': .16, 'eyes/r-eye-scale-incr': .16}, peau='#8c5a3a', poil='#120c08', style=dict(barbe=0, moustache=0, fronce=.0, sourcils=.75, fond=.2), habit='#7a7250', coiffe=('cheveux', '#120c08'), lunettes=None); Q = Q[qui]            # Tariq quand il essuie ses lunettes : elles sont dans machines.js
c = Corps(base, Q['st'], Q['d'], **Q['m']); e = c.e; S = dict(Q['style'], poil=Q['poil']); femme = Q['m']['genre'] == 0; petit = Q['st'] < 1.5; T0 = c.v[np.unique(base.faces['body'][:, :4])]
et = (T0[:, 1].max() - c.p('tete')[1]) / .1717 if petit else e; print(qui, 'tête', round((T0[:, 1].max() - c.p('tete')[1]) / e, 4), 'e', round(e, 3), 'et', round(et, 3))
MAINS = dict(cote=Q.get('cote', 512) // 2, age=S.get('age', 0) if not petit else -.4, veines=0 if petit else .15 if femme else .30 if qui == 'kale' else .5, soin=qui == 'kale' or femme)      # voir mains.py
@contextlib.contextmanager
def a_la_tete():                                         # la tête d'un enfant n'a pas l'échelle de son corps
    v = c.e; c.e = et
    try: yield
    finally: c.e = v

def crane():
    v = T0[T0[:, 1] > c.p('tete')[1] + .06 * et]; ligne = c.j['eye.L____head'][1] + .040 * et; w = v[v[:, 1] > ligne]
    return ligne, v[:, 1].max(), np.abs(w[:, 0]).max(), (w[:, 2].max() - w[:, 2].min()) / 2, (w[:, 2].max() + w[:, 2].min()) / 2

def gilet(sur, couleur, bas, decolle=.0):
    """Un gilet ouvert, taillé net dans l'étoffe fine de la tunique et un peu décollé : encolure sous le col, emmanchures, devants aux coins arrondis."""
    v, f, W = sur.dense; bras = W[:, [I[x + s] for x in ('bras', 'avantbras', 'torsion', 'main') for s in 'GD']].sum(1); x, y, z = np.abs(v[:, 0]) / e, v[:, 1], v[:, 2]; cou, po = c.p('cou'), c.p('poitrine')
    r = .055; q = np.clip((bas / e + r - y / e) / r, 0, 1); ou = np.interp(y / e, [(po[1] - .02 * e) / e, cou[1] / e - .060, cou[1] / e - .020, cou[1] / e + .02], [.028, .036, .062, .090]) + r * (1 - np.sqrt(np.clip(1 - q * q, 0, 1)))      # demi-ouverture : en V vers le cou, arrondie en bas
    dev = z > cou[2]; g = np.minimum.reduce([(np.interp(y / e, [po[1] / e - .02, po[1] / e + .11], [.20, .42]) - bras) * .10, (y - bas) / e, (cou[1] - y) / e + .003, np.where(dev, x - ou, .05)]); (w, Wg), f = couper(v, f, W, g * e)
    w = ct.lisser_bords(w, f, 8); bo = np.unique(np.concatenate(ct.bords(f))); b = np.zeros(len(w), bool); b[bo] = True; d_ = cKDTree(w[bo]).query(w)[0]; w = ct.adoucir_maille(w, f, np.exp(-(d_ / (.022 * e)) ** 2) * (~b), 10); n = ct.normales(w, f); n = ct.adoucir_maille(n, f, np.ones(len(n)), 6); n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
    em = bo[Wg[bo][:, [I[x + s] for x in ('bras', 'avantbras') for s in 'GD']].sum(1) > .10]; ds_ = cKDTree(w[em]).query(w)[0] if len(em) else np.full(len(w), 9.); w = w + n * ((.012 + decolle + .003 * np.exp(-(d_ / (.03 * e)) ** 2)) * (1 - .62 * np.exp(-(ds_ / (.026 * e)) ** 2)))[:, None] * e; return simplifier(Piece('gilet', w, f, Wg, hx(couleur) * (.85 + .3 * bruit(w, 40)[:, None]), LAINE), 5200, True)

def dupatta(couleur, bord, sur, nattes):
    """Le voile : une étoffe posée sur la tête, qui tombe sur les épaules (simulation)."""
    y = T0[:, 1].max() + .035; av = c.j['eye.L____head'][2] + .002; L, P, pas = 1.12 * e, .80 * e, .0145 * e; A, B = int(L / pas) | 1, int(P / pas); V = np.array([[(a / (A - 1) - .5) * L, y - .12 * abs((a / (A - 1) - .5) * 2) ** 2 * e, av - b * pas] for b in range(B) for a in range(A)]); F_ = [[b * A + a, b * A + a + 1, (b + 1) * A + a + 1, (b + 1) * A + a] for b in range(B - 1) for a in range(A - 1)]
    cle = os.environ.get('DRAPS', '') and f"{os.environ['DRAPS']}/voile-{qui}-{A}x{B}.npy"
    dur = arbre(Piece('x', c.v, c.faces, 0, 1, 0), sur, nattes); kf = F_
    if cle and os.path.exists(cle): kv = np.load(cle)
    else:
        tout = ct.objet('dessous', np.concatenate([c.v, sur.v]), c.faces + [[i + len(c.v) for i in q] for q in sur.f]); o = ct.objet('voile', V, F_); g = o.vertex_groups.new(name='fixe'); g.add([a for a in range(A) if abs(V[a, 0]) < .035 * e], 1, 'REPLACE'); kv, kf, _, _ = ct.tomber(o, tout, 56, masse=.14, raideur=8, flexion=.012, qualite=7, soi=False, retrait=-.02); bpy.data.objects.remove(o); bpy.data.objects.remove(tout)
        if cle: np.save(cle, kv)
    G_ = kv.reshape(B, A, 3)
    def tendre(G, fois):                                 # les grands plis restent, les petits pincements s'effacent, et l'étoffe garde sa taille
        for _ in range(fois):
            for k in (.55, -.58):
                H = np.pad(G, ((1, 1), (1, 1), (0, 0)), 'reflect', reflect_type='odd'); G = G + k * (.25 * (H[:-2, 1:-1] + H[2:, 1:-1] + H[1:-1, :-2] + H[1:-1, 2:]) - G)
        return G
    G_ = tendre(G_, 64)
    for tour in range(5):                                # au-dessus de la tête et des épaules, sans marche
        kv = G_.reshape(-1, 3).copy(); po_ = np.zeros(len(kv)); N_ = np.zeros_like(kv)
        for i in range(len(kv)):
            p, m, _, d = dur.find_nearest(Vector(kv[i]))
            if p is None: continue
            N_[i] = m; s_ = (kv[i] - np.array(p)) @ N_[i]
            if d < .05 and (abs(s_) > .75 * d or d < .002): po_[i] = np.clip(.011 - s_, 0, .024)
        q = po_.reshape(B, A)
        for _ in range(3): r_ = np.pad(q, 1, 'edge'); q = np.maximum(po_.reshape(B, A), .25 * (r_[:-2, 1:-1] + r_[2:, 1:-1] + r_[1:-1, :-2] + r_[1:-1, 2:]))
        m_ = N_.reshape(B, A, 3)
        for _ in range(4): r_ = np.pad(m_, ((1, 1), (1, 1), (0, 0)), 'edge'); m_ = m_ * .4 + .15 * (r_[:-2, 1:-1] + r_[2:, 1:-1] + r_[1:-1, :-2] + r_[1:-1, 2:])
        G_ = (kv + (m_ / np.maximum(np.linalg.norm(m_, axis=2, keepdims=True), 1e-9) * q[..., None]).reshape(-1, 3)).reshape(B, A, 3); G_ = tendre(G_, (6, 6, 5, 2, 1)[tour])
    kv = ct.lisser_bords(G_.reshape(-1, 3), kf, 4); n = ct.normales(kv, kf)
    W = poids_proches(kv, Piece('x', c.v, c.faces, c.W, 1, 0), sur); br = [I[x + s] for x in ('bras', 'avantbras', 'torsion', 'main', 'doigts', 'bouts', 'pouce') for s in 'GD']; W[:, I['poitrine']] += W[:, br].sum(1) * .72; W[:, br] *= .28; ma = W[:, I['machoire']].copy(); W[:, I['tete']] += ma; W[:, I['machoire']] = 0
    a = np.tile(np.arange(A), B) * pas; b = np.repeat(np.arange(B), A) * pas; du = np.minimum(np.minimum(a, (A - 1) * pas - a), np.minimum(b, (B - 1) * pas - b)); cc = np.where(((du < .030) | ((du > .043) & (du < .056)))[:, None], hx(bord), hx(couleur)); so = np.clip((c.p('poitrine')[1] - kv[:, 1]) / (.45 * e), 0, .55); z = Piece('voile', kv, kf, W, cc, SOIE if femme and qui == 'zaynab' else TISSU, so); z = simplifier(z, 9000, True); o = ourlets(z, .010, .0022); return [z, o]

vider(); corps = None; taille = c.p('ventre')[1] + .012; tenue = Q.get('tenue', 'kameez'); p = []; genou = c.p('tibiaG')[1]; cheville = c.p('piedG')[1]
def cotes(sur, y, h, couleur, z):                       # bord-côte à la cheville
    ch = c.p('pied' + ('G' if z > 0 else 'D')); r, f = anneau(arbre(sur), np.array([ch[0], y, ch[2]]), HAUT_Y, AV, h * e, .0025 * e, n=32, rang=6, ecart=.002, portee=.085 * e, dedans=True); return Piece('cote', r, f, poids_proches(r, sur), hx(couleur), TRICOT)
if tenue == 'torse':                                     # à l'akhara : le corps nu et le langot ; Arham, lui, vient en jogging
    fc = np.array([q + [q[-1]] * (4 - len(q)) for q in c.faces]); v = c.v; hanche = c.p('cuisseG')[1]
    main_ = np.zeros(len(v), bool)
    for s in 'GD': a, m = c.p('avantbras' + s), c.p('main' + s); L = np.linalg.norm(m - a); d = (m - a) / L; main_ |= ((v - a) @ d > L - .028 * e) & (np.sign(v[:, 0]) == np.sign(m[0])) & (np.linalg.norm(v - m, axis=1) < .30 * e)
    tete_ = part_tete(c, .022); u, f = ct.sous_maillage(v, fc[~tete_[fc].all(1)], ~main_ & ((v[:, 1] > hanche + .02 * e) if Q.get('jogging') else np.ones(len(v), bool))); pres = np.zeros(len(v))
    for s in 'GD': a, m = c.p('avantbras' + s), c.p('main' + s); L = np.linalg.norm(m - a); pres = np.maximum(pres, lisse(L - .11 * e, L - .045 * e, (v - a) @ ((m - a) / L)) * (np.sign(v[:, 0]) == np.sign(m[0])) * (c.W[:, [I[x + s] for x in ('bras', 'avantbras', 'torsion', 'main')]].sum(1) > .5))
    chair = lambda P: hx(Q['peau']) * (.90 + .16 * bruit(P, 9)[:, None]); bout = c.W[:, [I['orteilsG'], I['orteilsD']]].sum(1)[:, None]; teint = chair(v) * (1 - pres[:, None]) + hx(Q['peau']) * .962 * pres[:, None]; teint = teint + (hx(Q['peau']) * [1.10, .86, .80] - teint) * bout * .8      # au poignet, la couleur où commence la main peinte
    B0 = Piece('torse', v[u], f, c.W[u], teint[u], PEAU); B0.n = ct.normales(v, fc)[u]; p.append(B0); y1 = hanche + .085 * e
    if Q.get('jogging'):
        jog = pantalon(c, None, hx(Q['habit']) * 1.25, ample=.034, serre=.007, bas=cheville + .075 * e, images=32, tris=8000, matiere=TISSU, plus=.06, genou=.5); p.append(jog); o = c.p('bassin'); r, f = anneau(arbre(jog, B0), np.array([0, y1 - .022 * e, o[2]]), np.array([0, 1., .06]), AV, .078 * e, .004 * e, n=96, rang=9, ecart=.0062, tendu=.005, creux=.0062); p.append(Piece('cote', r, f, poids_proches(r, jog), hx('#17181b'), TRICOT)); enlever_dessous(B0, Piece('x', r, f, 0, 1, 0), jog, bord=.012, loin=.06); cein = arbre(jog, p[-1]); aj = arbre(jog)
        for z in (1, -1):
            p.append(cotes(jog, cheville + .100 * e, .05, '#17181b', z)); h_, k = c.p('cuisseG' if z > 0 else 'cuisseD'), c.p('tibiaG' if z > 0 else 'tibiaD'); p.append(bande(jog, aj, [[(h_[0] + (k[0] - h_[0]) * t + z * .16 * e), y1 - .05 * e + (cheville + .13 * e - y1 + .05 * e) * t, c.p('tibiaG')[2] * t] for t in np.linspace(0, 1, 40)], .020 * e, .0016, '#0fa35c', TISSU, 'liseré', vers=np.array([z, 0, .05])))
            cor = tube([(z * (.016 + .010 * t + .004 * np.sin(t * 3)) * e, y1 + (.004 - .135 * t) * e, .0) for t in np.linspace(0, 1, 13)], .0024 * e, 6, couleur='#e9e7df', genre=TRICOT); h = np.array([poser_sur(cein, np.array([q[0], q[1], .3]), AV)[0][2] for q in cor.v[::6]]); cor.v[:, 2] += np.repeat(np.maximum(h, adoucir(np.maximum(h, np.concatenate([h[:1], h[:-1]]))[:, None], 2)[:, 0]), 6)[:len(cor.v)] + .0030; p.append(cor.piece('cordon', I['bassin']))
        p += membres(c, Q['peau'], mains=True, pieds=True, tm=5000, tp=1300, **MAINS); p += gants(c, '#e6e1d2', TISSU, ep=.0030, peau=p); nu = Piece('x', c.v, c.faces, c.W, 1, 0); an = arbre(nu)
        for s in 'GD':
            k, m = c.p('avantbras' + s), c.p('main' + s); d = u_(m - k)
            for i in range(6): r, f = anneau(an, m - d * (.028 + .019 * i) * e, u_(d + np.array([0, .12 * (-1) ** i, .10])), AV, .030 * e, (.0030 + .0006 * (i % 2)) * e, n=26, rang=4, ecart=.0006, portee=.09 * e); p.append(Piece('bandage', r, f, poids_proches(r, nu), hx('#e6e1d2') * (.92 + .06 * (i % 2)), TISSU))
    else:
        u, f = ct.sous_maillage(v, c.tights, (v[:, 1] < hanche + .108 * e) & (v[:, 1] > hanche - .13 * e) & (np.abs(v[:, 0]) < .30 * e)); w = v[u]; w = w + ct.normales(w, f) * .010 * e; W_ = c.W[u]; w, f, W_, _ = ct.subdiviser(w, f, W_, {}, 1); sh = Piece('langot', w, f, W_, hx(Q['habit']) * (.85 + .3 * bruit(w, 30)[:, None]), TISSU); p += [sh, ourlets(sh, .010, .003)]
        ce_ = []
        for i in range(4): r, f = anneau(arbre(B0, sh, *ce_), np.array([0, y1 + (i - 1.5) * .017 * e, c.p('bassin')[2]]), np.array([.045 * (-1) ** i, 1., .09]), AV, .034 * e, .0062 * e, n=96, rang=9, ecart=.0008, tendu=.006, creux=.0085 * e); q = Piece('ceinture', r, f, poids_proches(r, B0), hx(Q['habit']) * (.80 + .07 * (i % 2)) * (.92 + .14 * bruit(r, 40)[:, None]), TISSU); ce_.append(q)
        p += ce_; enlever_dessous(sh, *ce_, bord=.010, loin=.05)
        p += membres(c, Q['peau'], mains=True, tm=3000, **MAINS)
    v0 = B0
else:
    off = tenue == 'officier'; sher = tenue == 'sherwani'; mar = tenue == 'marin'; soie = tenue == 'soie'; capu = tenue == 'capuche'; tac = tenue == 'tactique'; col = hx(Q['habit']); court = off or mar or soie or capu or tac; cuisse = c.p('cuisseG')[1]
    bas = cuisse - (.09 if off else .115 if soie else .02) * (1 if not petit else .7) if court else genou - (.0 if sher else Q.get('bas', -.02)); et_ = {'officier': SERGE, 'sherwani': SERGE, 'soie': SOIE, 'marin': SERGE, 'capuche': TISSU, 'tactique': TISSU}.get(tenue, TISSU)
    v0 = haut(c, None, col, jeu=Q.get('jeu') or ((.014, .011) if off or soie else (.020, .018) if capu else (.007, .007) if tac else (.013, .014)), bas=bas, evase=(.12, .16) if off or soie else (.06, .09) if mar or capu or tac else (.16, .24) if sher else (.40, .60) if femme else (.30, .52), images=30, cintre=(taille, .010) if off or sher or femme or soie else None, tris=11000 if not petit else 8000, flexion=.9 if off or sher else .5 if soie or capu or mar else .10, raideur=20 if off or sher or soie else 16 if mar else 13, matiere=et_, col=.030, fentes=not court and not sher, plis=.6 if off or sher or soie else 1., ample=.022 if off or sher or soie else .055 if capu else .030 if tac else .045, manches=.34 if tac else None, devant=taille - .06 * e if soie else None, tombe=(.030, .010) if sher else (.062, .025) if femme else None)
    if off or soie: v0.s *= .3
    cp = hx(Q['bas_c']) if 'bas_c' in Q else col * .92; droit = sher or mar or soie or off
    b = pantalon(c, None, cp, ample=.030 if mar else .022 if sher or soie else .034 if off else .030 if capu or tac else .048, tris=6500 if court else 5000, serre=.007 if not (capu or tac) else .008, images=28, matiere=SERGE if off or mar or tac else SOIE if soie else TISSU, plus=.03 if droit else .055, bas=cheville + .075 * e if capu or tac or off else None); sous(b, v0, .008 if not tac else .011, v0.v[:, 1].min() + (.02 if not tac else -.012))
    if court: rentrer(b, v0, .009 * e)
    if not court: hb_ = v0.v[:, 1].min(); u, f = ct.sous_maillage(b.v, b.f, (b.v[:, 1] < hb_ + .28 * e) & ((np.abs(b.v[:, 0]) > .088 * e) | (b.v[:, 1] < hb_ + .05 * e))); N_ = b.n; b = Piece(b.nom, b.v[u], f, b.W[u], b.c[u], b.m[u], b.s[u], b.uv[u], b.k[u]); b.n = None if N_ is None else N_[u]      # sous la tunique, rien ne dépasse
    if not court: enlever_dessous(b, v0, bord=.030, loin=.12, rentre=.0075 * e)      # la tunique est déjà tombée à sa place : c'est le pantalon qui se rentre
    p = [v0, b]; a = arbre(v0); cou = c.p('cou')[1]; po = c.p('poitrine')
    if tenue == 'kameez': p += tunique(c, v0, col, Q, femme)
    if 'gilet' in Q: p += gilet_fini(c, gilet(v0, Q['gilet'], taille - .11 * e), Q['gilet'])
    if sher: cl_ = col_profil(c, v0, MONTANT, MONTANT, h=(.046, .040), ouvre=3.0, couleur=col * 1.12, genre=SERGE, rentre=.006); a = arbre(v0); bo = ourlets(v0, .016, .003, garder=lambda m, q: m[1] < cou - .07 * e); p += [bo, cl_] + patte_devant(c, v0, cou - .024 * e, cuisse - .16 * e, .040, col * 1.12, SERGE, 9, (.0072, '#cdb06a', METAL)) + poignets(c, v0, .050, col * 1.12, SERGE, bouton_=(.005, '#cdb06a', METAL)) + poche(v0, a, [.088 * e, po[1] + .008 * e, .1], u_([.3, 0, 1]), u_([-.08, 1, 0]), .085 * e, .018 * e, col * 1.3, SERGE, rabat=0, ep=.002, bombe=.001)
    if soie: p += manteau_soie(c, v0, col, Q, taille) + [bague(c, 'D')]
    if off:
        p += uniforme(c, v0, col, Q, taille)
        if Q.get('medailles'):
            R_ = [('#1f6b3a', '#ffffff', '#1f6b3a'), ('#a51d26', '#e0b548'), ('#28456f', '#d8d8d2', '#a51d26'), ('#e0b548', '#1f6b3a'), ('#5b2a6b', '#e8e2d0'), ('#c96a1c', '#ffffff', '#1f6b3a'), ('#1c2430', '#a51d26'), ('#d8d8d2', '#28456f'), ('#7d1a20', '#e8e2d0', '#1c2430'), ('#1f6b3a', '#e0b548', '#a51d26'), ('#28456f', '#e0b548'), ('#e8e2d0', '#a51d26')]; p += rubans(c, v0, po[1] + .112 * e, .090, R_)
            for k in range(4): p += medaille(c, v0, [(.046 + .029 * k) * e, po[1] - .075 * e - .004 * k, .1], R_[k + 3], '#d9b04a' if k % 2 == 0 else '#c4c7cb')
            for k in range(2): ch = [np.array(q) * e for q in ((-.150, .078, .02), (-.128, .02 - .03 * k, .12), (-.090, -.03 - .035 * k, .15), (-.045, .0 - .02 * k, .16), (-.012, .055 - .012 * k, .16))]; t = np.linspace(0, 4, 30); ch = np.stack([np.interp(t, range(5), np.array(ch)[:, q]) for q in range(3)], 1) + [0, po[1], 0]; ch = adoucir(ch, 6); ch = np.array([poser_sur(a, q, AV)[0] + [0, 0, .010] for q in ch]); p.append((lambda z: Piece('aiguillette', z.v, z.f, poids_proches(z.v, v0), z.c, z.g))(tube(list(adoucir(ch, 3)), .0036 * e, 7, couleur='#e0b548', genre=BRODERIE)))
    if mar:                                              # le grand col carré et ses trois galons
        bo = ourlets(v0, .014, .003); p += [bo] + poignets(c, v0, .050, Q['col'], SERGE); u, f = ct.sous_maillage(v0.dense[0] if hasattr(v0, 'dense') else v0.v, [np.array(q) for q in (v0.dense[1] if hasattr(v0, 'dense') else v0.f)], None) if False else (None, None)
        for z in (1, -1):
            for k in range(3): p.append(bande(v0, a, [[z * x * e, cou + y * e, q] for x, y, q in ((.012 + .010 * k, -.150 + .012 * k, .3), (.050 + .008 * k, -.060, .28), (.080 + .008 * k, .015, .2))], .0045 * e, .0014 * e, '#f2f2ee', SERGE, 'galon', vers=lambda q: u_([q[0], .5, .9])))
        if qui == 'marin':
            Cd = np.array([0, cou - .078 * e, -.05]); Nd = np.array([0, .30, -1.]); V, F_ = plaquer(a, Cd, Nd, HAUT_Y, .310 * e, .285 * e, .0026, nx=23, ny=21, raide=.7); q = Piece('colcarre', V, F_, poids_proches(V, v0), hx(Q['col']), SERGE); ac = arbre(q); p.append(q); U_ = u_(HAUT_Y - u_(Nd) * (HAUT_Y @ u_(Nd))); R3 = np.cross(U_, u_(Nd))
            for k in range(3): g = (.011 + .0085 * k) * e; w_, h_ = .155 * e - g, .1425 * e; p.append(bande(q, ac, [Cd + R3 * x + U_ * y for x, y in ((-w_, h_ * .92), (-w_, 0), (-w_, -h_ + g), (0, -h_ + g), (w_, -h_ + g), (w_, 0), (w_, h_ * .92))], .0036 * e, .0010, '#f2f2ee', SERGE, 'galon', vers=u_(Nd), pas=.010, lisse_=1, K=3))
        p.append(col_profil(c, v0, OFFICIER, OFFICIER_DEV, h=(.060, .060) if qui != 'marin' else (.030, .034), ouvre=2.9, couleur=Q['col'], genre=SERGE, rentre=0. if qui != 'marin' else .006)); p += patte_devant(c, v0, cou - .14 * e, bas + .03, .030, col, SERGE, 4, (.006, '#d8dadd', METAL))
    if capu:                                             # le sweat à capuche d'un enfant né en 1919
        bo = ourlets(v0, .014, .003, garder=lambda m, q: m[1] > taille); y = v0.v[:, 1].min() + .016 * et; r = bord_cote(c, v0, .040, '#1c1e22', e_=et, sous=b); w_ = poignets(c, v0, .034, '#1c1e22', TRICOT)
        for x in w_: x.uv[:] = -1
        p += [bo, r] + w_ + [capuche(c, v0, '#30333b', TISSU, '#0fa35c', e_=et * .93, taille_=.98)]; V, F_ = plaquer(a, [0, y + .070 * et, .1], AV, HAUT_Y, .185 * et, .095 * et, .003, nx=15, ny=9, forme=lambda s_, t: (-s_ * .026 * et * lisse(-.2, 1, t), 0), bombe=.006); p.append(Piece('poche', V, F_, poids_proches(V, v0), hx('#343841'), TISSU)); p.append(etoile_croissant(a, v0, [0, po[1] - .012 * et, .1], AV, HAUT_Y, .036 * et, '#25d07f'))
        for z in (1, -1): h = poser_sur(a, np.array([z * .026 * et, cou - .040 * et, .2]), AV)[0]; q = tube([h + [0, .016 * et, .010], h + [z * .003, -.02 * et, .008], h + [z * .005, -.070 * et, .007 + .01 * et]], .0021 * et, 6, couleur='#e9e7df', genre=TRICOT); p.append(q.piece('cordon', I['poitrine']))
        for z in (1, -1): p.append(cotes(b, cheville + .092 * e, .046, '#1c1e22', z))
    if tac:                                              # la tenue de campagne qu'il est seul à porter : gilet à sangles, mitaines, pantalon cargo
        bo = ourlets(v0, .012, .003); gt = gilet(v0, Q['gilet_c'], taille - .015 * e, .006); gt.m[:] = SERGE; p += [bo, gt, ourlets(gt, .014, .006, couleur='#4a4733')]; ag = arbre(gt); p.append(col_profil(c, v0, MONTANT, MONTANT, h=(.040, .034), ouvre=3.02, couleur=col * .9, genre=TRICOT))
        for k in range(5): r = rond(c, gt, taille + (.030 + .046 * k) * e, .024, '#4f4c37', SANGLE, ep=.0030, n=80); g = (np.abs(r.v[:, 0]) < (.30 if k < 3 else .165) * e) & np.array([ag.find_nearest(V3(q))[3] < .0085 for q in r.v]); u, f = ct.sous_maillage(r.v, [np.array(q) for q in r.f], g & (poids_proches(r.v, gt)[:, [I['brasG'], I['brasD']]].sum(1) < .3)); q = Piece('sangle', r.v[u], f, r.W[u], r.c[u], SANGLE, uv=r.uv[u]); p.append(q)
        for x in (-.084, .084): p += poche(gt, ag, [x * e, taille + .062 * e, .1], u_([x * 3, 0, 1]), HAUT_Y, .070 * e, .125 * e, '#57533c', SERGE, rabat=.40, ep=.016, bombe=.012, bout=(.006 * e, '#22252a', GOMME))
        for z in (1, -1): p += poche(gt, ag, [z * .15 * e, taille + .055 * e, .05], u_([z, 0, .25]), HAUT_Y, .085 * e, .11 * e, '#57533c', SERGE, rabat=.36, ep=.016, bombe=.014, bout=(.006 * e, '#22252a', GOMME)); p.append(boucle(gt, ag, [z * .080 * e, po[1] + .085 * e, .3], u_([z * .2, .3, 1]), HAUT_Y, .036 * e, .022 * e, '#22252a', sort=.005))
        p.append(etoile_croissant(ag, gt, [-.062 * e, po[1] + .025 * e, .1], u_([-.2, 0, 1]), HAUT_Y, .024 * e, '#25d07f')); p.append(rond(c, v0, taille - .035 * e, .044, '#2b2e34', SANGLE, ep=.004, ecart=.002)); p.append(boucle(v0, arbre(v0, p[-1]), [0, taille - .035 * e, .3], AV, HAUT_Y, .055 * e, .042 * e, '#8a8f95', sort=.0045)); ab = arbre(b)
        for s, z in (('G', 1), ('D', -1)):
            h_, k = c.p('cuisse' + s), c.p('tibia' + s); d = u_(k - h_); p += poche(b, ab, h_ + d * .27 * e + np.array([z * .09, 0, 0]), u_([z, 0, .15]), -d, .135 * e, .16 * e, '#67623f' if False else '#6a6549', SERGE, rabat=.30, ep=.006, bombe=.012, bout=(.0065 * e, '#22252a', GOMME), soufflet=True); p.append(bande(b, ab, [k + np.array([z * .02, y, .2]) * e for y in np.linspace(.085, -.085, 7)], .10 * e, .003, '#5c583f', SERGE, 'genou', vers=AV)); p.append(cotes(b, cheville + .100 * e, .05, '#1c1d20', z)); o, k = c.p('bras' + s), c.p('avantbras' + s); d = u_(k - o); N = u_(np.array([z, 0, 0]) - d * (z * d[0]) + [0, .25, .1])
            for q in range(3):                           # les trois chevrons du sergent
                for g in (1, -1): p.append(bande(v0, a, [o + d * (.120 + .018 * q + .020 * (1 - t)) * e + np.cross(d, N) * g * .030 * t * e + N * .06 for t in np.linspace(0, 1, 6)], .0085 * e, .0018, '#25d07f', BRODERIE, 'galon', vers=N, pas=.008))
            k, m = c.p('avantbras' + s), c.p('main' + s); d = u_(m - k); w_ = ourlets
    p += membres(c, Q['peau'], mains=True, tm=7000 if qui == 'kale' else 5600 if tac else 3000 if not petit else 2000, **MAINS)
    if tac: p += gants(c, '#1b1c1f', CUIR, peau=p)
    if tac:                                              # manches relevées : on voit les avant-bras
        fc = np.array([q + [q[-1]] * (4 - len(q)) for q in c.faces]); ok = np.zeros(len(c.v), bool)
        for s in 'GD': k, m = c.p('avantbras' + s), c.p('main' + s); d = u_(m - k); ok |= ((c.v - k) @ d > .02 * e) & ((c.v - k) @ d < np.linalg.norm(m - k) - .022 * e) & (np.sign(c.v[:, 0]) == np.sign(m[0])) & (c.W[:, [I[x + s] for x in ('bras', 'avantbras', 'torsion', 'main')]].sum(1) > .5)
        u, f = ct.sous_maillage(c.v, fc, ok); p.append(Piece('main', c.v[u], f, c.W[u], hx(Q['peau']) * .98, PEAU))
    genre_ = 'nu' if Q['pieds'] is None else 'chappal' if tenue == 'kameez' else 'basket' if capu or tac else 'bottine' if off else 'soulier'
    if genre_ == 'nu': p += membres(c, Q['peau'], mains=False, pieds=True, tp=1000)
    elif genre_ == 'chappal': p += chappal(c, Q['peau'], Q['pieds'])
    else: p += chaussures(c, genre_, Q['pieds'], {'basket': '#e9e7df' if capu else '#2a2b2e'}.get(genre_, '#120d0a'), haut_={'basket': .175, 'bottine': .175, 'soulier': .115}[genre_] * (1 if not petit else 1.1), accent='#0fa35c' if genre_ == 'basket' else None, lacets={'basket': '#0fa35c' if capu else '#e9e7df', 'bottine': '#1a120c', 'soulier': '#0f0d0d'}[genre_])
if 'chale' in Q:                                         # une couverture sur les épaules
    pli = lambda t, k: (.018 + .012 * np.sin(k * 8 + 2 * np.sin(t)) + .005 * np.sin(5 * t + k * 7) + .003 * np.sin(13 * t + k * 9)) * e; dessous = [x for x in p if x.nom in ('haut', 'gilet', 'col', 'patte', 'bouton')]; nu = Piece('x', c.v, c.faces, c.W, 1, 0); y = c.p('cou') + np.array([0, -.105, .0]) * e; po_ = [Piece('x', c.pose(x.v, x.W), x.f, x.W, 1, 0) for x in p if x.nom in ('haut', 'gilet')] + [Piece('x', c.pose(c.v, c.W), c.faces, c.W, 1, 0)]; r, f = anneau(arbre(*po_), y - np.array([0, .080 * e, 0]), np.array([0, 1., .16]), AV, .40 * e, .010 * e, n=120, rang=20, ecart=.012 * e, decale=pli, portee=.42)
    ax_ = np.array([0, 1., .16]) / np.hypot(1, .16); R3 = r.reshape(120, 20, 3); O3 = (y - np.array([0, .080 * e, 0])) + ax_ * ((np.arange(20) / 19 - .5) * .40 * e)[None, :, None]; D3 = R3 - O3; ra_ = np.linalg.norm(D3, axis=2)
    for k in range(18, -1, -1): ra_[:, k] = np.maximum(ra_[:, k], ra_[:, k + 1] * .985)      # du cou vers le bas
    for _ in range(4): ra_ = ra_ * .4 + .3 * (np.roll(ra_, 1, 0) + np.roll(ra_, -1, 0))
    r = (O3 + D3 / np.linalg.norm(D3, axis=2, keepdims=True) * ra_[..., None]).reshape(-1, 3)
    for _ in range(3): R3 = r.reshape(120, 20, 3); r = (R3 * .5 + .25 * (np.roll(R3, 1, 0) + np.roll(R3, -1, 0))).reshape(-1, 3)
    W_ = poids_proches(r, *po_); W_ = ct.adoucir_maille(W_[:, :3], f, np.ones(len(r)), 0) * 0 + W_[:, :3] if False else W_; r = c.pose(r, W_, -1); k = np.tile(np.linspace(0, 1, 20), 120); bd = (k < .10) | ((k > .15) & (k < .19)); r = couvrir(r, f, W_, .013 * e, *[x for x in p if x.nom in ('haut', 'gilet')], nu)
    p = [x for x in p if x.nom not in ('col',) and not (x.nom in ('bouton', 'patte', 'poche', 'ourlet') and x.v[:, 1].mean() > y[1] - .10 * e)]; q = Piece('chale', r, f, W_, np.where(bd[:, None], hx('#a8522c'), hx(Q['chale'])), LAINE); p += [q, ourlets(q, .016, .006)]
with a_la_tete():
    T, F = tete_fine(c, .030 * e / et if tenue != 'torse' else .022 * e / et); H = cuir_chevelu(c, F); p.append(T)
    if tenue == 'torse': fondre_cou(T, c, chair(T.v))
    p += bouche(c, F, S.get('dents', '#e6ddca')); p += yeux_fins(c, Q.get('iris', '#3a2212')); p += cils(c)
    if S['barbe'] or S['moustache']: p += poils(T, F, c, S, Q['poil'], couches=6)
    if S['barbe'] and S.get('long', .010) >= .010: p.append(pointe_de_barbe(T, F, S, Q['poil'], n=520 if qui == 'yusuf' else 440))
    if tenue != 'torse': enlever_dessous(T, v0, bord=.014 * e, loin=.045)
    if Q['coiffe'][0] in ('cheveux', 'casquette', 'bonnet', 'pakol', 'karakul', 'dupatta'): scalper(T, F)
    if Q.get('crocs'): p += crocs(c, F, Q['poil'], L=.85, relever=.8)
    K = Q['coiffe']; ligne, ht, rx, rz, cz = crane(); H_ = ht - ligne; print('crâne', round(H_, 4))
    if K[0] == 'cheveux': p.append(cheveux(c, F, K[1], epais=.004, tris=1400)); p.append(meches(c, F, K[1], coupe_courte(F, et, L=.030 if not petit else .034), n=620, larg=.0040))
    if K[0] == 'arriere':                                # Kale : longs, tirés en arrière, trois mèches échappées, un fil d'argent aux tempes
        p.append(coiffe_lisse(c, F, K[1])); p.append(meches(c, F, K[1], coupe_lisse(F, et), n=620, larg=.0014, seg=6, folie=.05, reflet=.7)); t_ = lambda k: np.array([(.020 + .004 * k) * et, F['yeux'] + (.074 + .002 * k) * et, F['axe'][2] + .082 * et])
        for k in range(5): p.append(tube([t_(k) + np.array([.006 + .030 * u - .010 * u * u + .0016 * k * u, .010 * np.sin(u * 3.0) - .072 * u ** 1.7 + .004 * k * u, .016 * np.sin(u * 2.6) - .012 * u * u]) * et for u in np.linspace(0, 1, 12)], [(.00055 - .0004 * u) * et for u in np.linspace(0, 1, 12)], 4, couleur=K[1], genre=CUIR).piece('meches', I['tete']))
    if K[0] == 'degrade':                                # Arham : tempes rases, longs dessus
        ht_, coupe = coupe_arham(F, et, petit); p += duvet(T, F, lambda P: np.clip(lisse(-.002, .030 + .022 * lisse(.0, -.05, (P[..., 2] - F['axe'][2]) / et), H(P)) * (1 - .6 * ht_(P)), 0, 1), lambda P: (.0014 + .0030 * lisse(.0, .055, H(P))) * et, K[1], 4)
        p.append(meches(c, F, K[1], coupe, n=820, larg=.0032, folie=.09)); q = cheveux(c, F, K[1], epais=.006, tris=900); u, f = ct.sous_maillage(q.v, [np.array(x) for x in q.f], ht_(q.v) > .35); p.append(Piece('cheveux', q.v[u], f, q.W[u], q.c[u], q.m[u]))
    sur_ = [x for x in p if x.nom in ('haut', 'gilet', 'chale')]; nuque = lambda k=3: duvet(T, F, lambda P: np.clip(lisse(-.004, .012, H(P)) * lisse(.030, .010, (P[..., 2] - F['axe'][2]) / et), 0, 1), lambda P: np.full(P.shape[:-1], .0024 * et), Q['poil'], k)
    if K[0] == 'turban': p += turban(c, K[1], tours=K[2], ample=1.05, crete=bool(Q.get('crete')), tete_=T, sur=sur_) + nuque()
    if K[0] == 'dupatta': p.append(cheveux(c, F, Q['poil'], epais=.006, tris=900)); p.append(meches(c, F, Q['poil'], coupe_femme(F, et), n=420, larg=.0044, folie=.05))
    if K[0] == 'dastar': p += turban(c, K[1], tours=7, pan=False, sikh=True, hauteur=1.04, dessous=Q.get('dessous', '#26324a'), tete_=T) + nuque()
    if K[0] == 'eventail':                               # la relève de Wagah : un turban et sa crête plissée
        p += turban(c, K[1], tours=6, ample=.95, tete_=T, sur=sur_) + nuque(); vv, ff, cc = [], [], []; n = 30; ra = (.02, .10, .20, .262, .285)
        for i in range(n + 1):
            t = (i / n - .5) * 2.7
            for k, q in enumerate(ra): vv.append([np.sin(t) * q * et, ht + (np.cos(t) * q - .045) * et, cz + rz * .55 + (.013 if i % 2 else -.013) * q / .27 * et]); cc.append(hx(K[2]) if k >= 3 else hx(K[1]) * 1.15)
        for i in range(n):
            for k in range(4): a_ = i * 5 + k; ff.append([a_, a_ + 1, a_ + 6, a_ + 5])
        m = len(vv); vv = np.array(vv); p.append(Piece('eventail', np.concatenate([vv, vv - [0, 0, .003]]), ff + [[i + m for i in q[::-1]] for q in ff], 'tete', np.tile(np.array(cc), (2, 1)), TISSU))
    R = lambda pr, **k: tour([(r, y) for r, y in pr], 30, **k).mesure(rx * 1.05, 1, rz * 1.05).va(0, ligne, cz)
    if K[0] in ('bonnet', 'pakol', 'karakul'): cr = Crane(c, 7 if K[0] != 'karakul' else 5, .046 if K[0] == 'bonnet' else .042); sous_ = lambda ep, n: sans_dessous(cheveux(c, F, Q['poil'], epais=ep, tris=n), cr)
    if K[0] == 'bonnet': p += [coiffe(cr, [(.99, .010), (1.02, .028), (1.09, .034), (1.23, .050), (1.24, .060), (1.18, .069), (.95, .079), (.55, .084), (0, .086)], K[1], TISSU, 'bonnet', tremble=(.0018, 34))[0], coiffe(cr, [(.985, -.003), (1.012, .0), (1.016, .015), (1.016, .030), (1.0, .034)], '#1c2a48', TISSU, 'bandeau')[0], sous_(.005, 2600)]
    if K[0] == 'pakol': p += [coiffe(cr, [(.99, -.004), (1.10, -.006), (1.17, .001), (1.19, .011), (1.17, .021), (1.11, .027), (1.15, .032), (1.13, .040), (1.05, .044), (1.02, .050), (1.0, .070), (.93, .079), (.72, .084), (.40, .086), (0, .0865)], K[1], LAINE, 'pakol', salit=(.35, 40), tremble=(.0022, 34))[0], sous_(.004, 2600)]
    if K[0] == 'karakul': ka = np.array([(1.0, -.004), (1.03, .030), (1.01, .070), (.96, .096), (.86, .105), (.68, .100), (.45, .092), (0, .088)]); tk = np.r_[np.linspace(0, 5, 26), np.linspace(5.2, 7, 7)]; p += [coiffe(cr, list(zip(np.interp(tk, range(8), ka[:, 0]), np.interp(tk, range(8), ka[:, 1]))), K[1], LAINE, 'karakul', n=96, marge=.012, garde=.0085, salit=(1.0, 210), tremble=(.0024, 170))[0], sous_(.004, 2600)]
    if K[0] in ('bonnet', 'pakol', 'karakul'): rentrer_tete(T, cr, lambda t: np.zeros_like(t) + .002 * et, .003)
    if K[0] == 'casquette': p += casquette(c, K[1], bandeau=Q.get('bandeau'), tete_=T, laiton=Q.get('laiton', '#e0ad3c'), bas=.040 + (K[2] if len(K) > 2 else 0), etoile=qui == 'general', cheveux_=cheveux(c, F, Q['poil'], epais=.005, tris=2800))
    if qui.startswith('tariq'): o_ = np.array(c.j['eye.L____head']) - c.p('tete'); print('verres : x', round(o_[0], 4), 'y', round(o_[1] - .002, 4), 'z', round(o_[2] + .017 * et, 4), 'taille', round(et, 3), 'charniere', round(F['axe'][2] - .01 - c.p('tete')[2], 4))
    if Q.get('lunettes'):
        cl = Crane(c, 0, .0); branche = lambda s: [(lambda r: np.array([s * r * np.sin(t), J['eye.L____head'][1] + y_ * et, cl.o[2] + r * np.cos(t)]))(cl.r(s * t, y_ * et) + .0022 * et) for t, y_ in ((1.40, .0060), (1.52, .0072), (1.62, .0075), (1.76, .0050), (1.84, -.0040), (1.88, -.0150))]
        J = c.j; z = J['eye.L____head'][2] + .0235 * et; o = lambda x, y, r: tube([(x + r * np.cos(a), y + r * .9 * np.sin(a), z + .16 * r * .9 * np.sin(a) - .10 * abs(r * np.cos(a) * (1 if x * np.cos(a) > 0 else 0))) for a in np.linspace(0, 2 * np.pi, 29)[:-1]], .0011, 6, ferme=True, couleur='#2a2320', genre=METAL); x, y = J['eye.L____head'][0], J['eye.L____head'][1] - .002
        p.append(unir(o(x, y, .0225 * et), o(-x, y, .0225 * et), tube([(-x + .0225 * et, y + .004, z), (0, y + .009, z + .003), (x - .0225 * et, y + .004, z)], .0014, 6, couleur='#2a2320', genre=METAL), *[tube([(s * (x + .0225 * et), y + .004, z), (s * .0725 * et, y + .005, z - .010), *branche(s)], .0013, 5, couleur='#2a2320', genre=METAL) for s in (1, -1)]).piece('lunettes', I['tete']))
    if K[0] == 'dupatta':
        c.e = e; vider(); vo = dupatta(K[1], K[2], v0, next(x for x in p if x.nom == 'cheveux')); p += vo; av_ = arbre(vo[0])
        for x in p:                                      # aucune mèche ne traverse le voile
            if x.nom != 'meches': continue
            for i in range(len(x.v)):
                q, n, _, d_ = av_.find_nearest(V3(x.v[i]))
                if q is None or d_ > .05: continue
                q, n = np.array(q), np.array(n); n = n if n @ (q - c.p('tete') - [0, .06 * e, 0]) > 0 else -n
                if (x.v[i] - q) @ n > -.004: x.v[i] = q - n * .005
        c.e = et
    img = peindre_visage(c, F, Q['peau'], S, cote=Q.get('cote', 512))
img = planche(img, [x for x in p if x is not None], c)
p = [x for x in p if x is not None]; print('pièces', round(time.time() - t0), 's'); ombres(p, nu=(c, ('torse', 'tete', 'main')) if tenue == 'torse' else None)
for x in p: x.ao = .15 + .85 * x.ao
n = {}
for x in p: n[x.nom] = n.get(x.nom, 0) + x.tris()
print(qui, sum(n.values()), n); empaqueter(qui, assembler(p), c.P, dossier, dict(prise=c.prises()), image=img); lointain(qui, p, c, dossier, img); print('fini', qui, round(time.time() - t0), 's')
