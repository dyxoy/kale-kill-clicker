"""Les soldats de la légende et Harnam.   python soldats.py <dossier> <qui>"""
import sys, time
from coiffes import *
import objets as ob
t0 = time.time(); dossier, qui = sys.argv[1], sys.argv[2]; base = mh.Base()
KAKI, OLIVE, LAINEB = '#8a7a52', '#5d5a3a', '#6b6248'
Q = {
  # corps, visage, coiffe
  'soldat': dict(st=1.76, m=dict(genre=1, age=.48, muscle=.62, poids=.48, taille=.5, proportions=.65, race=(.12, .30, .58)), d={'nose/nose-hump-incr': .3, 'chin/chin-width-incr': .2}, peau='#94603c', style=dict(barbe=.0, moustache=.9, mlong=.004, fronce=.6, sourcils=.7, fond=.35), poil='#1a120c', casque=True),
  'soldat2': dict(st=1.72, m=dict(genre=1, age=.42, muscle=.55, poids=.44, taille=.5, proportions=.6, race=(.20, .35, .45)), d={'nose/nose-width2-incr': .3, 'cheek/l-cheek-bones-incr': .3, 'cheek/r-cheek-bones-incr': .3}, peau='#7e4f31', style=dict(barbe=.0, moustache=.0, fronce=.5, sourcils=.7), poil='#1a120c', casque=True),
  'sikh': dict(st=1.80, m=dict(genre=1, age=.50, muscle=.70, poids=.52, taille=.5, proportions=.7, race=(.08, .22, .70)), d={'nose/nose-hump-incr': .4}, peau='#9c6841', style=dict(barbe=1, moustache=1, long=.010, menton=1.0, mlong=.006, fronce=.6, sourcils=.9), poil='#1e140d', turban='#6f6a3e'),
  'harnam': dict(st=1.83, m=dict(genre=1, age=.60, muscle=.70, poids=.54, taille=.5, proportions=.75, race=(.05, .20, .75)), d={'nose/nose-hump-incr': .5, 'nose/nose-scale-vert-incr': .2, 'chin/chin-prominent-incr': .2}, peau='#a26e46', style=dict(barbe=1, moustache=1, long=.013, menton=1.7, mlong=.007, fronce=.25, sourcils=1.2, age=.35), poil='#33261c', turban='#8d3b1f', galons=True, crocs=True),
}[qui]
c = Corps(base, Q['st'], Q['d'], **Q['m']); e = c.e; S = Q['style']; S['poil'] = Q['poil']; H = qui == 'harnam'
vider(); taille = c.p('ventre')[1] + .015; drap = hx('#7d7048') if not H else hx('#877a50'); TOILE = '#756b45'
v = haut(c, None, drap, jeu=(.015, .012), bas=c.p('cuisseG')[1] - .09, evase=(.12, .16), images=28, cintre=(taille, .010), tris=8000 if not H else 12000, flexion=.7, raideur=18, matiere=SERGE, col=.030, fentes=False, plis=.6, ample=.030, tombe=(.022, .008))
v.s *= .30; b = pantalon(c, None, drap * .92, ample=.050, tris=5000 if not H else 7000, serre=.008, images=28, matiere=SERGE, plus=.055, bandes=(np.linalg.norm(c.p('tibiaG') - c.p('piedG')) * .58 / e + .012, .010)); sous(b, v, .008, v.v[:, 1].min() + .02); rentrer(b, v, .009 * e); p = [v, b] + uniforme(c, v, drap, dict(brelage=True, ceinture='#6d6440', laiton='#8d7a45', baudrier=False), taille, [travers(c, v, s, .044, '#7a7048', SANGLE, ep=.0038, taille=taille) for s in (1, -1)])
col = c.p('cou'); a = arbre(v)
for x in (-.105, .105): p += poche(v, a, [x * e, taille + .092 * e, .1], u_([x * 2.2, 0, 1]), HAUT_Y, .100 * e, .118 * e, TOILE, SERGE, rabat=.42, ep=.022, bombe=.010, bout=(.0062 * e, '#8d7a45'), raide=1.); p.append(boucle(v, a, [x * .62 * e, taille + .175 * e, .3], u_([x, .1, 1]), HAUT_Y, .044 * e, .024 * e, '#8d7a45', sort=.006, ardillon=False))
if not H: p += paquetage(c, v)                           # le havresac et sa couverture
if Q.get('galons'):
    for s, L in ((1, 'G'), (-1, 'D')):
        o = c.p('bras' + L); d = c.p('avantbras' + L) - o; d /= np.linalg.norm(d); dehors = np.cross(d, [0, 0, 1.]) * s; dehors = np.array([s, .35, .15]) - d * (np.array([s, .35, .15]) @ d); dehors /= np.linalg.norm(dehors); la = np.cross(d, dehors)
        for k in range(3):
            for g in (1, -1):
                pts = [o + d * (.135 + .024 * k + .030 * t) * e + la * g * .040 * (1 - t) * e + dehors * .3 for t in (0, 1)]; ch = []
                for w in np.linspace(0, 1, 5): x = pts[0] * (1 - w) + pts[1] * w; h = a.ray_cast(Vector(x), Vector(-dehors))[0]; ch.append(np.array(h) + dehors * .004 if h is not None else x - dehors * .24)
                r, f = ruban(np.array(ch), np.array([dehors] * 5), .012 * e, .002, plis=1); p.append(Piece('galon', r, f, poids_proches(r, v), hx('#e8dcb0'), TISSU))
T, F = tete_fine(c); p.append(T); p += bouche(c, F); p += yeux_fins(c); p += cils(c)
if S['barbe'] or S['moustache']: p += poils(T, F, c, S, Q['poil'], couches=4 if not H else 6)
if S['barbe']: p.append(pointe_de_barbe(T, F, S, Q['poil'], n=300 if not H else 440))
enlever_dessous(T, v, bord=.014 * e, loin=.045)
if Q.get('casque'): scalper(T, F)
if Q.get('crocs'): p += crocs(c, F, Q['poil'], L=.8, relever=.6)
if Q.get('turban'): HN = cuir_chevelu(c, F); p += turban(c, Q['turban'], tours=7, pan=False, sikh=True, hauteur=1.04, dessous=Q.get('dessous', '#7d2a22'), tete_=T) + duvet(T, F, lambda P: np.clip(lisse(-.004, .012, HN(P)) * lisse(.030, .010, (P[..., 2] - F['axe'][2]) / e), 0, 1), lambda P: np.full(P.shape[:-1], .0024 * e), Q['poil'], 3)
if Q.get('casque'):
    p.append(cheveux(c, F, Q['poil'], epais=.005, tris=600)); y = F['yeux'] + .022 * e
    def coiffer(k): mt = k.g == METAL; k.c = np.where(mt[:, None], hx('#4e4a30') * (.80 + .45 * bruit(k.v * [1, 1, 1], 26)[:, None]), k.c); k.g = np.where(mt, CUIR, k.g); k.v = k.v * [.98 * e, 1.02 * e, .98 * e] + [0, y, F['axe'][2] - .004]; return k.piece('casque', I['tete'])
    p.append(coiffer(ob.casque())); p[-1].loin = coiffer(ob.casque_leger())
    ch = []
    at = arbre(T)
    for t in np.linspace(-1, 1, 19): q = np.array([np.sin(t * 1.57) * .083 * e, F['menton'] + (.156 * abs(t) ** 1.7 - .004) * e, F['axe'][2] + (.058 - .034 * t * t) * e]); o_ = at.find_nearest(V3(q)); m_ = np.array(o_[1]); s_ = (q - np.array(o_[0])) @ m_; ch.append(q + m_ * (max(.0025, min(s_, .006)) - s_) if o_[3] < .03 else q)
    ch = list(adoucir(ch, 2))
    r, f = ruban(np.array(ch), np.array([[np.sin(t * 1.57), -np.cos(t * 1.57) * .8, .2] for t in np.linspace(-1, 1, 19)]), .015 * e, .002, plis=1); p.append(Piece('jugulaire', r, f, 'tete', hx('#4a3a22'), CUIR))
p += membres(c, Q['peau'], tm=2200 if not H else 3000, cote=256 if not H else 512, age=S.get('age', 0), veines=.5); p += chaussures(c, 'bottine', '#2c1c12', haut_=.175, lacets='#1a120c')
for s in 'GD':                                           # bandes molletières
    ge, ch = c.p('tibia' + s), c.p('pied' + s); d = ch - ge; L = np.linalg.norm(d); d /= L; vv, ff = [], []; ar = arbre(b)
    for k in range(7):
        r, f = anneau(ar, ge + d * L * (.42 + .075 * k), -d + np.array([0, 0, .16]), np.array([0, 0, 1.]), .046 * e, .0034, n=28, ecart=.001, rang=4, portee=.10); f = [[i + len(vv) for i in q] for q in f]; vv += list(r); ff += f
    vv = np.array(vv); vv = vv[:]; p.append(Piece('molletieres', vv, ff, poids_proches(vv, b), hx('#857a55') * (.8 + .35 * bruit(vv, 55)[:, None]), TISSU))
enlever_dessous(b, *p[-2:], bord=.012)
img = peindre_visage(c, F, Q['peau'], S, cote=512 if not H else 1024); img = planche(img, p, c); ombres(p)
for x in p: x.ao = .15 + .85 * x.ao
n = {}
for x in p: n[x.nom] = n.get(x.nom, 0) + x.tris()
print(qui, n)
empaqueter(qui, assembler(p), c.P, dossier, dict(prise=c.prises()), image=img); lointain(qui, p, c, dossier, img); print('fini', qui, round(time.time() - t0), 's')
