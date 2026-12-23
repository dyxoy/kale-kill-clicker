"""Arham. Usage : python arham.py <dossier de sortie>"""
import sys, time
from finir import *
t0 = time.time(); dossier = sys.argv[1]; base = mh.Base()
D = {'nose/nose-hump-incr': .55, 'nose/nose-scale-vert-incr': .25, 'nose/nose-width2-incr': .2, 'chin/chin-width-incr': .45, 'chin/chin-prominent-incr': .25, 'eyebrows/eyebrows-trans-down': .2, 'expression/units/caucasian/eyebrows-left-down': .30, 'expression/units/caucasian/eyebrows-right-down': .30, 'cheek/l-cheek-bones-incr': .3, 'cheek/r-cheek-bones-incr': .3, 'eyes/l-eye-scale-incr': .12, 'eyes/r-eye-scale-incr': .12}
c = Corps(base, 1.93, D, genre=1, age=.56, muscle=.92, poids=.56, taille=.6, proportions=.85, race=(.12, .25, .63)); e = c.e
PEAUX = '#a5683f'; STYLE = dict(barbe=1, moustache=1, long=.011, menton=1.3, mlong=.009, fronce=.8, sourcils=1.25)
vider(); corps = c.objet(); taille = c.p('ventre')[1] + .01
kameez = haut(c, corps, hx('#d8c493'), jeu=(.013, .017), bas=c.p('tibiaG')[1] - .02, evase=(.34, .62), images=42, cintre=(taille, .012), tris=8500, flexion=.22)
shalwar = pantalon(c, corps, hx('#c4ae79'), ample=.050, tris=3600); sous(shalwar, kameez, .009, kameez.v[:, 1].min() + .02)
print('couture', round(time.time() - t0), 's')
p = [kameez, shalwar, col_droit(c, kameez, '#e6d6ac', haut_=.034)]; p += ceinture(c, kameez, taille, '#4a2c1a', hauteur=.055)
v, f = sangle(c, kameez, 1, cote=-1, largeur=.042); p.append(Piece('sangle', v, f, poids_proches(v, kameez), hx('#46291a') * (.85 + .3 * bruit(v, 60)[:, None]), CUIR))
a = arbre(kameez)
for x in (-.095, .095):                                  # deux cartouchières
    h = a.ray_cast(Vector((x * e, taille, .5)), Vector((0, 0, -1)))[0]; bv, bf = boite([x * e, taille + .004, h[2] + .018 * e], [.034 * e, .042 * e, .018 * e]); p.append(Piece('poche', bv, bf, 'ventre', hx('#6a4429'), CUIR)); bv, bf = boite([x * e, taille + .024 * e, h[2] + .021 * e], [.036 * e, .024 * e, .018 * e]); p.append(Piece('poche', bv, bf, 'ventre', hx('#573722'), CUIR))
p += turban(c, '#f2ead4', tours=7, ample=1.12, crete=True, cocarde=('#0e8a4c', '#edb83f'))
T, F = tete(c, PEAUX, STYLE, tris=5200); p.append(T); p += poils(T, F, c, STYLE, '#241610'); p += crocs(c, F, '#1c110b'); p += yeux(c)
p += membres(c, PEAUX); pi = membres(c, PEAUX, mains=False, pieds=True)
bo = bottes(c, '#3a2215', haut_=.31, epais=.010)
# le châle : une large bande de l'épaule droite à la hanche gauche, et un pan dans le dos
pli = lambda t, k: (.010 + .012 * np.sin(k * 9 + 2 * np.sin(t)) + .006 * np.sin(5 * t + k * 7)) * e
v, f = sangle(c, kameez, 1, cote=-1, largeur=.20, epais=.010, ecart=.010, n=72, rang=11, decale=pli); k = np.tile(np.linspace(0, 1, 11), 72); bande = (k < .12) | ((k > .18) & (k < .24)); cc = np.where(bande[:, None], hx('#c9401f'), hx('#7a4a2f')); cc[(k > .18) & (k < .24)] = hx('#e0a01c')
m = len(v); n_ = ct.normales(v, f); ch = Piece('chale', np.concatenate([v, v - n_ * .006]), f + [[i + m for i in q[::-1]] for q in f], np.tile(poids_proches(v, kameez), (2, 1)), np.tile(cc, (2, 1)), LAINE)
r0 = c.p('brasD') * [.62, 1, 1] + np.array([0, .035, -.085]) * e; A, B = 9, 15; V, Fa, S = [], [], []
for b in range(B):
    r = b / (B - 1)
    for i in range(A): s = i / (A - 1) - .5; V.append(r0 + np.array([s * (.16 + .10 * r) - .03 * r, -.52 * r, -.020 - .045 * np.sin(r * 1.6) + .014 * np.cos(s * 19 + r * 2) * (.4 + r)]) * e); S.append(r ** 1.3)
for b in range(B - 1):
    for i in range(A - 1): Fa.append([b * A + i, (b + 1) * A + i, (b + 1) * A + i + 1, b * A + i + 1])
V = np.array(V); S = np.array(S); W = np.zeros((len(V), len(sq.OS))); W[:, I['poitrine']] = 1 - .4 * S; W[:, I['dos']] = .4 * S; rg = np.repeat(np.arange(B), A); cc = np.where((rg >= B - 2)[:, None], hx('#c9401f'), np.where((rg == B - 4)[:, None], hx('#e0a01c'), hx('#7a4a2f'))); m = len(V)
pan = Piece('chale', np.concatenate([V, V + [0, 0, .005]]), [q[::-1] for q in Fa] + [[i + m for i in q] for q in Fa], np.tile(W, (2, 1)), np.tile(cc, (2, 1)), LAINE, np.tile(S, 2))
img = peindre_visage(c, F, PEAUX, STYLE); img.save(dossier + '/visage-arham.png')
ombres(p + [ch, pan] + pi); print('ombres', round(time.time() - t0), 's')
for x in p:                                              # sous le châle qu'on enlève au dernier acte, pas d'ombre trop dure
    x.ao = .15 + .85 * x.ao
empaqueter('arham', assembler(p), c.P, dossier, dict(prise=c.prises()), image=img); empaqueter('chale', assembler([ch, pan]), c.P, dossier); empaqueter('pieds', assembler(pi), c.P, dossier); ombres([bo]); empaqueter('bottes', assembler([bo]), c.P, dossier); print('fini', round(time.time() - t0), 's')
