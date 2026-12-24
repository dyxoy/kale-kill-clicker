"""Les bruitages, couche par couche.   python bruits.py <dossier de sortie> [nom ...]
Les prises réelles viennent d'enregistrements du domaine public (voir CREDITS.md) ; le reste est calculé."""
import sys, os
from atelier import *

RECETTES = {}


def bruit(nom, n=1, debit=80, **o):
    def d(f): RECETTES[nom] = (f, n, debit, o); return f
    return d


# ───────────── armes à feu ─────────────
PETARDS = [('esc/1-160563-B-48.wav', t) for t in (.36, 1.42, 2.36, 3.80, 4.55)] + [('esc/2-117615-B-48.wav', t) for t in (.24, 1.20, 2.44, 4.06)]


def petard(i, d=.9):
    p, t = PETARDS[i % len(PETARDS)]; return pic(debut(lire(p, t, min(5, t + d)), .12))


def coeur(v, st=0.):
    """Le corps d'un vrai coup de feu enregistré."""
    nom, a, t = [('dsshotgn', 0, .42), ('dsdshtgn', .055, .5), ('dspistol', 0, .4)][v % 3]; return ton(pic(fin(lire(f'freedoom/{nom}.wav', a, t), .15)), st)


def souffle(d, g, t1, t2, plat=5.):
    """Souffle de bouche : un bruit si fort que le micro sature, puis s'éteint."""
    t = temps(d); b = pp(rose(d, g, 1.), 120, 7500, 1) / 3; return sature(b * np.exp(-t / t1) * plat, 1.) + .35 * b * np.exp(-t / t2)


def tir(v, st=0., d=2.6, k=1., queue=.4, roul=.6, vrai=1., synth=.6, ciel=1., f=(180, 1500), g=0):
    """Coup de feu : claquement de la balle, souffle saturé, vrai coup enregistré, puis le roulement dans la montagne."""
    t = temps(d); w = (1 - t / .0008) * np.exp(-t / .0008); x = mix(d, (coeur(v, st), vrai), (souffle(d, v + g + 1, .05 * k, .13 * k), synth), (petard(v + g, .22), .25 * synth), (pic(tau(ph(blanc(d, v + g), 3800), .02 * k)), .35 * ciel), (w, .8 * ciel))
    x = sature(x, 1.7); x = x + .35 * mix(d, (pb(x, 6000), 1., .0047)); q = pic(fftconvolve(x, roule(d, v + g + 7, f, roul))[:len(x)]); return ph(mix(d, (pic(x), 1.), (q, queue)), 60)


@bruit('fusil', 4, 80)
def _(v):
    i, st, q = [(0, 0, .34), (1, 3, .42), (1, 1, .5), (0, 2.5, .40)][v]; return fondre(norme(tir(i, st, 3., queue=q, roul=.62, g=v)), .0002, 1.3)


@bruit('fusil-proche', 2, 96)
def _(v):
    x = tir((1, 0)[v], (1.5, -1)[v], 3.4, 1.25, .45, .7, 1., .9, 1.2, g=20 + v); m = pic(lire('kit/mechanical/mechanical-shutter-heavy.wav')); return fondre(norme(serrer(mix(3.4, (x, 1.), (m, .10, .12)), .4, 2)), .0002, 1.5)


@bruit('mitrailleuse', 4, 80)
def _(v):
    x = tir((1, 0, 2, 1)[v], (2, 1, 3, 4)[v], 1.5, .7, .30, .34, 1., .5, 1.1, g=30 + v); m = pic(ph(lire('kit/mechanical/mechanical-ratchet-heavy.wav', .09 * (v % 3), .09 * (v % 3) + .08), 700)); return fondre(norme(mix(1.5, (x, 1.), (m, .14, .050), (m, .09, .082))), .0002, .8)


@bruit('pistolet', 2, 80)
def _(v): return fondre(norme(tir((2, 1)[v], (3, 5)[v], 2.4, .6, .30, .5, .9, .6, 1.2, g=40 + v)), .0002, 1.)


@bruit('explosion', 2, 96)
def _(v):
    d = 6.; t = temps(d); W = (1 - t / .011) * np.exp(-t / .011); r = alea(v)
    grav = [lire('esc/4-117627-A-25.wav', a, a + .12, -2) for a in (.42, 1.42, 2.88, 3.78)]; deb = grains(d, 60, lambda q, i: pic(fondre(ton(grav[i % 4], q.uniform(-6, 5)), .002, .05)) * q.uniform(.1, .7), v, lambda q: .30 + abs(q.normal(0, .95)))
    x = mix(d, (W, 1.), (souffle(d, v, .16, .7, 7.), 1.), (pic(tau(rose(d, v, 2.), .55)), .8), (glisse(d, 95, 30, .05, .30), .55), (coeur(0, -7), .9), (coeur(1, -5), .7, .012), (pic(debut(lire('esc/4-156993-A-19.wav', .72, 3.6), .2)), .8), (pic(debut(lire('freedoom/dsbarexp.wav', 0, None, -3 - v), .1)), .7, .004), (petard(v + 1, .3), .4))
    x = sature(x, 2.4); q = pic(fftconvolve(x, roule(d, v + 3, (110, 900), 1.3))[:len(x)]); x = mix(d, (pic(x), 1.), (q, .55), (deb, .24)); return fondre(norme(serrer(x, .35, 2.2)), .0002, 2.4)


@bruit('obus-loin', 3, 64)
def _(v):
    d = 4.; x = mix(d, (pic(tau(rose(d, v + 20, 2.4), .5)), 1.), (glisse(d, 80, 30, .1, .5), 1.), (pic(lire('esc/' + ('4-161519-A-19.wav', '3-144891-A-19.wav', '1-101296-B-19.wav')[v], (1.85, .72, .95)[v], 4.9, -2)), .8)); return fondre(norme(serrer(loin(pb(x, 900), VALLEE, .7), .2, 2.6)[:int(5.5 * SR)]), .02, 2.5)


@bruit('obus-siffle', 2, 64)
def _(v):
    d = 1.7; n = balaye(blanc(d, v), 2600 - 400 * v, 520, 14, 1.25); t = temps(d); s = np.sin(2 * np.pi * np.cumsum(2300 * (620 / 2300) ** ((t / d) ** 1.3)) / SR) * .35; e = env(d, (0, 0), (.25, .12), (1.35, .8), (1.66, 1.), (1.7, 0)); return norme(pb((pic(n) + s) * e, 5200))


# ───────────── neige, corps, étoffes ─────────────
NEIGE = [('esc/5-263501-A-25.wav', t) for t in (.18, 1.10, 1.50, 1.92, 2.50, 3.16, 3.84, 4.38)]


def croque(d, n, g, f=(1000, 5200), etale=None, fort=1.):
    """La neige froide sous une semelle : des centaines de petites ruptures."""
    def un(r, i):
        c = np.exp(r.uniform(np.log(f[0]), np.log(f[1]))); l = r.uniform(.003, .016); x = pp(r.standard_normal(int(.03 * SR)), c * .75, c * 1.35, 1); return tau(x, l) * r.exponential(.5) * fort
    return grains(d, n, un, g, etale)


@bruit('pas', 8, 64, varie=True)
def _(v):
    """Un pas dans la neige froide : le talon s'enfonce, la semelle roule, la croûte cède."""
    d = .44; p, t = NEIGE[v]; reel = attaque(pic(ph(lire(p, t, t + .40), 200, 3)), .03)
    x = mix(d, (serrer(reel, .25, 3), 1.), (pic(croque(d, 420, v, (1200, 6500), etale=lambda r: .015 + r.choice([abs(r.normal(.045, .035)), abs(r.normal(.19, .06))]))), .2), (attaque(pic(tau(pb(blanc(d, v + 40), 300), .05)), .02), .25)); return fondre(norme(serrer(x, .25, 2.6)), .02, .12)


@bruit('chute', 3, 72)
def _(v):
    """Un corps qui tombe dans la neige : sourd, étouffé, plus d'étoffe que de choc."""
    d = 1.; m = pic(lire('membra/Frame Drum/HDrumL_HitMuted_v3_rr%d_Sum.wav' % (1 + v % 2), 0, .7, -5 - v)); x = mix(d, (attaque(glisse(d, 100, 40, .04, .09), .02), 1.), (attaque(pb(m, 500), .014), .9), (attaque(pic(tau(pp(blanc(d, v), 110, 600), .06)), .02), .6), (pic(croque(d, 300, v + 60, (450, 2600), lambda r: .03 + abs(r.normal(.02, .13)))), .11, .01), (attaque(pic(ph(lire(*NEIGE[v], NEIGE[v][1] + .4, -5), 200)), .04), .2, .03), (etoffe(.6, v, -5), .95, .02))
    return fondre(norme(serrer(sature(x, 1.3), .35, 2)), .010, .3)


def etoffe(d, v, st=0): return pic(mix(d, (pic(lire('kit/foley/foley-fabric-slide.wav', 0, None, st)), 1.), (pic(lire('kit/foley/foley-fabric-touch.wav', 0, None, st - 2)), .8, .04 * v)))


@bruit('coup', 4, 80)
def _(v):
    """Coup de poing ou de pied : la gifle, la masse, le souffle coupé de l'étoffe."""
    d = .5; s = pic(debut(lire('idio/Slapstick/slapstick_rr%d.wav' % (1 + v % 3), 0, .4, -5 - 1.5 * (v % 2)), .1)); m = pic(lire('membra/Frame Drum/HDrumS_HitMuted_v3_rr%d_Sum.wav' % (1 + v % 2), 0, .4, -2)); k = pic(debut(lire('membra/Bass Drum 1/BDrumNew_hit_v7_rr1_Sum.wav', 0, .5, 2), .1)); f = pic(debut(lire('freedoom/dspunch.wav', 0, None, 1 - v), .1))
    x = mix(d, (tau(s, .06), 1.1), (pic(tau(pp(blanc(d, v), 500, 3200), .018)), .9), (f, .75, .002), (glisse(d, 165 + 14 * v, 55, .018, .05), .85), (tau(k, .07), .45), (pb(m, 2200), .4), (etoffe(d, v % 2, -3), .25, .01)); return fondre(norme(serrer(sature(x, 2.2), .3, 2)), .0004, .2)


@bruit('balle-corps', 2, 72)
def _(v):
    d = .5; x = mix(d, (pic(tau(pp(blanc(d, v + 3), 900, 5200), .006)), .8), (glisse(d, 240, 70, .012, .05), 1.), (pic(tau(pp(blanc(d, v), 150, 1100), .045)), .8), (etoffe(d, v, 2), .35, .012), (tau(pic(debut(lire('idio/Slapstick/slapstick_rr2.wav', 0, .3, -10), .1)), .03), .6)); return fondre(norme(sature(x, 1.8)), .0004, .2)


@bruit('baionnette-corps', 2, 72)
def _(v):
    d = .6; dech = pp(blanc(d, v), 1100, 5200) * (np.abs(pb(blanc(d, v + 8), 90)) ** 2) * env(d, (0, 0), (.03, 1), (.16, .6), (.3, 0)); x = mix(d, (pic(dech), .55), (attaque(glisse(d, 150, 58, .02, .07), .006), 1.1), (attaque(pic(tau(pp(blanc(d, v), 160, 1100), .05)), .006), .8), (etoffe(d, v, -3), .4, .03)); return fondre(norme(sature(x, 1.5)), .003, .25)


@bruit('tape', 2, 64)
def _(v):
    d = .35; x = mix(d, (pic(debut(lire('idio/Slapstick/slapstick_quiet_rr%d.wav' % (1 + v), 0, .25, -6), .1)), .7), (glisse(d, 190, 90, .02, .04), .7), (etoffe(d, v, 0), .5)); return fondre(norme(x), .001, .15)


@bruit('etoffe', 3, 64)
def _(v): return fondre(norme(mix(.6, (etoffe(.6, v, -v), 1.), (pic(pp(blanc(.6, v), 700, 5200) * env(.6, (0, 0), (.12, 1), (.3, .3), (.55, 0))), .25))), .01, .2)


# ───────────── lames et métal ─────────────
def acier(d, g, f0=900, f1=7800, n=46, t=.16, pente=.9):
    """Choc d'acier : une foule de partiels serrés et irréguliers qui s'éteignent vite. C'est ce qui distingue une lame d'une cloche."""
    r = alea(g); F = np.exp(r.uniform(np.log(f0), np.log(f1), n)); return pic(partiels(d, F, t * r.uniform(.35, 1.5, n) * (f0 * 2.2 / F) ** (pente * .5), list(r.uniform(.3, 1., n)), g))


def lame(d, f=1180, g=0, k=1.):
    """Le chant d'une barre d'acier : partiels d'une poutre libre, un peu désaccordés."""
    return partiels(d, [f, f * 1.006, f * 2.757, f * 2.77, f * 5.404, f * 8.93, f * 13.34 if f * 13.34 < 19000 else f * 11], [.55 * k, .5 * k, .8 * k, .7 * k, .42 * k, .2 * k, .1 * k], [.45, .4, 1., .7, .75, .4, .2], g)


@bruit('siffle', 4, 72, varie=True)
def _(v):
    """Une lame, un bras, qui fend l'air."""
    d = .50; c = .19 + .02 * v; e = np.exp(-((temps(d) - c) / (.075 + .010 * v)) ** 2); n = balaye(blanc(d, v), lambda u: 340 + (1900 + 300 * v) * np.exp(-((u * d - c) / .10) ** 2), 0, 1.5); s = np.sin(2 * np.pi * np.cumsum(1500 + 1500 * e) / SR) * e ** 2 * .10
    k = pic(lire('kit/whooshes/whoosh-fast-hard.wav', 0, None, -2 - v)); q = pic(lire('sonic/perc_swash.flac', 0, .3, 1 - v)); a = int(np.argmax(np.abs(k))) / SR; b = int(np.argmax(np.abs(q))) / SR; x = mix(d, (pic(n * e), 1.), (k, .55, c - a), (pic(ph(q, 300)), .28, c - b), (s, 1.)); return fondre(norme(x), .02, .12)


@bruit('tranche', 4, 96)
def _(v):
    """Le sabre coupe un fusil en deux : acier, noyer qui éclate, et la lame qui vibre."""
    d = 1.7; e = tau(pic(debut(lire('idio/Anvil/Anvil_Hit%d_v3_rr1_Mid.wav' % (1 + (v + 1) % 3), 0, .8, (-3, 0, -5, 1)[v]), .1)), .05); c = tau(pic(debut(lire('idio/Clash Cymbals 1/cymbal_crash1_short%d.wav' % (1 + v % 2), 0, .9, 5 + v), .1)), .10); b = pic(debut(lire('idio/Slapstick/slapstick_rr%d.wav' % (1 + v % 3), 0, .5, -3 + v), .1)); n = pic(debut(lire('esc/1-103999-A-30.wav', (0, .22, .45, .68)[v], (.2, .43, .66, .9)[v], -2), .1))
    ecl = grains(d, 60, lambda r, i: tau(pp(r.standard_normal(int(.04 * SR)), (q := r.uniform(700, 4200)) * .75, q * 1.4, 1), r.uniform(.003, .014)) * r.uniform(.1, 1.), v, lambda r: .008 + abs(r.normal(0, .085)))
    x = mix(d, (acier(1.2, v, t=.13), .75), (e, .45), (c, .55, .001), (b, 1.), (n, .9, .003), (pic(ecl), .85, .004), (lame(1.4, 1050 + 90 * v, v, .55), .045, .004), (glisse(d, 190, 62, .014, .05), .9), (pic(tau(ph(blanc(d, v), 2600), .014)), .8), (pic(tau(balaye(blanc(.5, v + 3), 5200, 2300, 2.2), .07)), .45, .008))
    x = sature(x, 2.1); return fondre(norme(serrer(mix(d, (pic(x), 1.), (pic(fftconvolve(x, roule(d, v, (400, 2600), .35))[:len(x)]), .10)), .3, 2.)), .0003, .7)


@bruit('metal', 3, 88)
def _(v):
    d = 1.5; e = tau(pic(debut(lire('idio/Anvil/Anvil_Hit%d_v3_rr1_Mid.wav' % (1 + v), 0, .9, (-2, 0, -4)[v]), .1)), .09); s = tau(pic(debut(lire('idio/Brake Drum/BrakeDrum2_Hammer3_v3_rr1_Mid.wav', 0, 1., 2 + v), .1)), .08); c = tau(pic(debut(lire('idio/Clash Cymbals 1/cymbal_crash1_short%d.wav' % (1 + v % 2), 0, .9, 7 - v), .1)), .12)
    x = mix(d, (acier(1.3, v + 11, 700, 7000, 60, .2), 1.), (e, .55), (s, .35, .002), (c, .45), (lame(1.2, 940 - 90 * v, v, .6), .06), (pic(tau(ph(blanc(d, v), 2600), .012)), .8), (glisse(d, 240, 90, .01, .035), .7), (pic(tau(balaye(blanc(.4, v), 6000, 2600, 2), .06)), .35)); x = sature(x, 1.9); return fondre(norme(serrer(mix(d, (pic(x), 1.), (pic(fftconvolve(x, roule(d, v + 5, (400, 2800), .3))[:len(x)]), .10)), .3, 2)), .0003, .6)


def frotte(d, f0, f1, g, e):
    """Acier contre acier, long : un bruit qui excite les modes de la lame."""
    n = blanc(d, g) * (.6 + .4 * np.abs(pb(blanc(d, g + 1), 60)) * 3); a = balaye(n, f0, f1, 1.6) + .8 * balaye(n, f0 * 1.73, f1 * 1.61, 2.6) + .7 * balaye(n, f0 * 2.76, f1 * 2.5, 3.2); return pic(a * e)


@bruit('sabre-sort', 2, 88)
def _(v):
    d = 2.; g = .46 + .07 * v; x = mix(d, (frotte(d, 1300, 3600, v, env(d, (0, 0), (.04, .4), (g - .05, 1), (g, .4), (g + .04, 0))), 1.), (tau(pic(lire('idio/Brake Drum/BrakeDrum1_Hammer_v1_rr1_Mid.wav', 0, .4, 5)), .06), .25, .01), (acier(1.4, v + 3, 1100, 8200, 40, .34), .34, g - .02), (lame(1.5, 1180 + 60 * v, v, 1.), .12, g - .02), (etoffe(.6, 0), .16)); return fondre(norme(serrer(x, .3, 2)), .004, .8)


@bruit('sabre-rentre', 1, 80)
def _(v):
    d = 1.; g = .5; x = mix(d, (frotte(d, 3000, 1100, 4, env(d, (0, 0), (.05, .5), (g - .08, .8), (g, .25), (g + .03, 0))), .7), (tau(pic(debut(lire('idio/Brake Drum/BrakeDrum1_Hammer_v3_rr1_Mid.wav', 0, .4, -1), .1)), .05), .5, g), (pic(debut(lire('esc/1-103999-A-30.wav', 0, .2, -3), .1)), 1., g + .002), (glisse(.4, 160, 80, .02, .04), .6, g), (acier(.4, 2, t=.05), .35, g)); return fondre(norme(x), .004, .25)


@bruit('plante', 1, 72)
def _(v):
    d = .8; x = mix(d, (pic(tau(pp(blanc(d, 1), 400, 3600), .04)), .9), (pic(croque(d, 220, 5, etale=lambda r: abs(r.normal(.02, .06)))), .9), (glisse(d, 140, 62, .02, .06), 1.), (acier(.6, 4, 500, 4200, 26, .16), .16, .01), (frotte(.16, 2400, 1300, 3, env(.16, (0, .3), (.08, 1), (.16, 0))), .4)); return fondre(norme(x), .003, .3)


@bruit('baionnette', 2, 72)
def _(v):
    d = .6; x = mix(d, (frotte(.2, 2200, 3800, v, env(.2, (0, .1), (.15, 1), (.2, 0))), .55), (clic(-2 - v, v, 1.2), 1., .175), (acier(.35, v, 1300, 8000, 30, .07), .45, .177), (glisse(.2, 260, 120, .012, .025), .6, .177)); return fondre(norme(x), .002, .25)


def clic(st=0, v=0, k=1.):
    """Une pièce d'acier qui bute contre une autre."""
    return mix(.16, (tau(pic(debut(lire('kit/mechanical/mechanical-switch-heavy.wav', 0, None, st), .1)), .02 * k), .7), (pic(tau(ph(blanc(.16, v), 2200), .005 * k)), .8), (acier(.16, v + 50, 900 * 2 ** (st / 12), 8000, 34, .028 * k), .8), (pic(tau(pp(blanc(.16, v + 4), 300, 1600), .010 * k)), .6), (glisse(.16, 300, 170, .01, .014), .5))


@bruit('armer', 2, 80)
def _(v):
    """La culasse : lever, tirer, pousser, verrouiller."""
    d = 1.15; x = mix(d, (clic(0, 1 + v), .55, .02), (frotte(.13, 1300, 2300, 1, env(.13, (0, .3), (.1, 1), (.13, 0))), .30, .12), (clic(-4, 2 + v, 1.5), .95, .235), (frotte(.14, 2300, 1300, 2, env(.14, (0, .4), (.1, 1), (.14, 0))), .32, .48), (clic(-2, 3 + v, 1.4), 1., .615), (clic(2, 4 + v), .7, .745), (pic(debut(lire('esc/1-103999-A-30.wav', .22, .42, 0), .1)), .35, .617)); return fondre(norme(sature(x, 1.4)), .002, .3)


@bruit('arme-prise', 2, 72)
def _(v):
    d = .5; x = mix(d, (pic(debut(lire('esc/1-103999-A-30.wav', .22 * v, .22 * v + .2, 1), .1)), .6), (clic(-3, v, 1.5), .6, .025), (clic(3, v + 2), .3, .09), (etoffe(.4, v), .25), (glisse(d, 220, 120, .02, .03), .4)); return fondre(norme(x), .001, .2)


@bruit('arme-tombe', 3, 80)
def _(v):
    d = 1.2; r = alea(v); T = [0, .11 + .03 * v, .19 + .04 * v, .31 + .02 * v]; x = mix(d, *[(pic(debut(lire('esc/1-103999-A-30.wav', .22 * ((i + v) % 4), .22 * ((i + v) % 4) + .2, r.uniform(-5, 0)), .1)), .7 * .62 ** i, t) for i, t in enumerate(T)], *[(clic(r.uniform(-7, 2), i + v, 2.), .7 * .6 ** i, t + .004) for i, t in enumerate(T)], (tau(pic(debut(lire('idio/Brake Drum/BrakeDrum2_Hammer3_v2_rr1_Mid.wav', 0, .8, 1 - 2 * v), .1)), .07), .28, T[1]), (pic(croque(d, 160, v + 4, etale=lambda q: abs(q.normal(.05, .13)))), .45), (glisse(d, 150, 70, .02, .05), .6)); return fondre(norme(x), .001, .4)


@bruit('goupille', 1, 80)
def _(v):
    d = .8; x = mix(d, (clic(6, 1, .8), .7), (partiels(d, (3950, 5230, 6420, 8800, 11900), (.12, .09, .15, .1, .06), (.6, .5, .8, .5, .3), 2), .20, .03), (clic(2, 3), 1., .17), (acier(.4, 9, 2200, 9500, 24, .07), .5, .17), (pic(tau(ph(blanc(.1, 3), 3000), .006)), .8, .03)); return fondre(norme(x), .001, .4)


@bruit('attrape', 2, 72)
def _(v):
    d = .4; x = mix(d, (pic(debut(lire('idio/Slapstick/slapstick_quiet_rr%d.wav' % (1 + v), 0, .25, -4), .1)), .9), (pic(tau(pp(blanc(d, v), 300, 2600), .012)), .8), (glisse(d, 230, 100, .012, .035), 1.), (clic(-5, v, 1.2), .16, .004), (etoffe(.4, v), .3, .02)); return fondre(norme(x), .0005, .2)


@bruit('verre', 2, 96)
def _(v):
    p = ('esc/3-203374-A-39.wav', 'esc/3-203375-A-39.wav')[v]; q = ('esc/3-203373-A-39.wav', 'esc/3-203377-A-39.wav')[v]; x = mix(1.5, (pic(lire(p, 0, 1.2)), .9), (pic(lire(q, 0, .8, 2)), .6, .03), (clic(-6, v, 2), .5), (pic(tau(balaye(blanc(.5, v), 900, 260, 1.4), .14)), .35, .05)); return fondre(norme(x), .0005, .3)


@bruit('clochette', 2, 72)
def _(v):
    """Une petite cloche de cuivre, tintée à la main, sans régularité."""
    d = 2.; b = lambda st, g: mix(1.6, (pic(debut(lire('idio/Hand Bells, Nepalese/HB_2.wav', 0, 1.2, 4 + st), .1)), 1.), (partiels(1.6, [f * 2 ** (st / 12) for f in (1420, 3110, 4870, 7020)], (.55, .3, .2, .1), (.6, .5, .3, .2), g), .16), (pic(tau(ph(blanc(.05, g), 3000), .002)), .3)); x = mix(d, (b(0, 1), .55), (b(.12, 2), 1., .23 + .05 * v), (b(-.1, 3), .4, .61 - .08 * v), (b(.05, 4), .22, .78)); return fondre(norme(x), .0006, .9)


@bruit('cloche', 2, 80)
def _(v):
    """La cloche de la chèvre : fer battu, son mat, un peu fêlé."""
    d = 1.8; c = pic(debut(lire('idio/Cowbells/Cowbell2_Normal_v3_rr1_Mid.wav', 0, 1.2, 4 + v), .1)); e = pic(debut(lire('idio/Cowbells/Cowbell1_Muted_v3_rr1_Mid.wav', 0, .9, 5), .1)); x = mix(d, (c, .8), (e, .4, .004), (partiels(d, (742, 1168, 1893, 2710, 3904), (.6, .5, .3, .22, .12), (.7, .6, .5, .3, .2), 3), .22), (c, .45, .26 + .04 * v), (e, .25, .27)); return fondre(norme(x), .0006, .8)


# ───────────── montagne ─────────────
@bruit('avalanche', 1, 80, stereo=False)
def _(v):
    d = 12.; e = env(d, (0, 0), (.25, .25), (1.2, .6), (2.4, 1), (5.2, .9), (8, .4), (12, 0)); m = .7 + .3 * pic(pb(blanc(d, 7), 2.2)); g = rose(d, 1, 2.3) * e * m; h = pp(blanc(d, 2), 220, 1600) * e ** 1.4 * (.6 + .4 * pic(pb(blanc(d, 9), 5))); s = ph(blanc(d, 3), 2600) * e ** 2.2
    r = etirer(lire('esc/5-117773-A-16.wav'), 2.35, -4); q = etirer(lire('esc/3-144891-A-19.wav', .6, 4.8), 2.2, -5); blocs = grains(d, 60, lambda k, i: pic(fondre(lire('esc/' + NEIGE[i % 8][0][4:], NEIGE[i % 8][1], NEIGE[i % 8][1] + .4, -k.uniform(9, 17)), .004, .1)) * k.uniform(.2, 1), 4, lambda k: np.clip(k.normal(3.6, 1.9), .3, 10.5)); coup = glisse(1.4, 130, 34, .05, .22)
    x = mix(d, (pic(g), 1.), (pic(h), .50), (pic(s), .16), (pic(r[:int(d * SR)] * e[:len(r[:int(d * SR)])]), .5), (pic(q), .55, .5), (pic(blocs), .55), (coup, .8), (pic(debut(lire('esc/5-156999-A-19.wav', 1.1, 4.8, -5), .2)), .7, .02), (glisse(3, 60, 30, .3, .9), .6, 2.1)); return fondre(norme(serrer(sature(x, 1.8), .3, 2.2)), .01, 2.5)


@bruit('grondement', 1, 72)
def _(v):
    d = 4.6; e = env(d, (0, 0), (.4, .5), (2.4, 1), (3.6, .7), (4.6, 0)); gr = grains(d, 120, lambda r, i: pic(fondre(lire('esc/3-94344-A-25.wav', (k := r.uniform(0, 4.4)), k + .25, -r.uniform(12, 20)), .004, .08)) * r.uniform(.15, 1), 2, lambda r: r.uniform(.05, 4.1)); x = mix(d, (pic(rose(d, 5, 2.4) * e * (.6 + .4 * pic(pb(blanc(d, 6), 7)))), .9), (pic(pb(gr, 1500) * e), .9), (pic(pp(blanc(d, 7), 90, 500) * e * np.abs(pic(pb(blanc(d, 8), 14)))), .5)); return fondre(norme(serrer(sature(x, 1.6), .3, 2.2)), .02, .8)


@bruit('rocher', 3, 80)
def _(v):
    d = 1.7; p = [pic(debut(lire('esc/4-117627-A-25.wav', t, t + .35, -13 - 2 * v), .1)) for t in (.42, 1.42, 2.88, 3.72)]; x = mix(d, (glisse(d, 120 - 10 * v, 34, .05, .20), 1.2), (p[v], .9), (p[v + 1], .55, .10), (pic(tau(rose(d, v, 2.2), .22)), .9), (pic(tau(pp(blanc(d, v), 400, 2600), .014)), .7), (pic(croque(d, 220, v + 9, (350, 2600), lambda r: abs(r.normal(.05, .28)))), .5)); return fondre(norme(serrer(loin(sature(x, 2), VALLEE, .25)[:int(2.4 * SR)], .28, 2.2)), .0005, .9)


@bruit('porte', 2, 72)
def _(v):
    d = 2.2; k = pic(fondre(ph(lire('esc/2-91912-A-33.wav', *((0, .95), (3.42, 4.1))[v], (-2, -4)[v]), 180), .05, .2)); m = pic(fondre(ph(lire('esc/3-94355-A-33.wav', .3, 1.5, -9), 200), .15, .4)); x = mix(d, (clic(-8, 1, 2.2), .55, .02), (pic(debut(lire('esc/1-103999-A-30.wav', .22, .42, -5), .1)), .8, .03), (k, .8, .16), (etirer(k, 1.25, -2), .5, .75), (m, .10, .2), (pic(tau(pp(blanc(.4, v), 200, 1500), .05)), .3, .03)); return fondre(norme(loin(x, PIECE, .30)[:int(2.4 * SR)]), .002, .6)


# ───────────── voix ─────────────
def voix(nom, t0=0, t1=None, st=0., k=1.): return pic(fondre(ph(etirer(lire('freedoom/%s.wav' % nom, t0, t1), k * 2 ** (st / 12) if k != 1 else 1, st) if k != 1 else ton(lire('freedoom/%s.wav' % nom, t0, t1), st), 90), .006, .06))


@bruit('ahan', 5, 72, varie=True)
def _(v):
    """Le souffle coupé d'un homme qu'on bouscule."""
    p = [('dsplpain', 0, .42, -1.5), ('dsouch', .10, .47, -1), ('dspodth3', 0, .42, 0), ('dsplpain', 0, .42, 1.5), ('dsposit3', .02, .42, 1)][v]; x = mix(.7, (voix(*p), 1.), (pic(tau(pp(blanc(.35, v), 500, 2600), .09)), .10)); return fondre(norme(serrer(loin(x, VALLEE, .10)[:int(.95 * SR)], .3, 2)), .004, .35)


@bruit('effort', 3, 72)
def _(v):
    """Arham pousse, soulève : une plainte longue, dents serrées, puis l'air qui sort."""
    a = voix(*[('dsposit1', 0, .95, 0, 1.25), ('dspldeth', .05, .6, -4, 1.2), ('dspodth3', .02, .75, 0, 1.3)][v]); s = pic(lire('esc/1-30709-B-23.wav', 1.42, 2.3, -1)); x = mix(1.9, (pb(a, (3600, 1500, 3200)[v]), 1.), (pic(pp(blanc(len(a) / SR, v), 700, 3000) * env(len(a) / SR, (0, 0), (.1, 1), (len(a) / SR, 0))), .10), (pb(s, 4600), .42, min(1.1, len(a) / SR - .08))); return fondre(norme(serrer(x, .3, 2.2)), .02, .3)


@bruit('cri', 5, 80)
def _(v):
    """Un homme qui charge."""
    p = [('dspdiehi', 0, None, -2), ('dspldeth', .03, .62, 0), ('dspdiehi', .02, None, .8, 1.25), ('dspldeth', .03, .60, -1.8, 1.4), ('dsposit1', 0, .8, 1.5)][v]; x = voix(*p); return fondre(norme(serrer(loin(x, VALLEE, .22)[:int(1.7 * SR)], .28, 2.2)), .01, .7)


@bruit('etouffe', 2, 64)
def _(v):
    x = pb(voix(*[('dsplpain', 0, .42, -1), ('dspodth3', 0, .5, -1.5)][v]), 640); return fondre(norme(mix(.85, (pic(x), 1.), (etoffe(.6, v, -2), .35, .02), (glisse(.3, 130, 70, .02, .05), .4))), .004, .25)


@bruit('souffle', 3, 64)
def _(v): return fondre(norme(pb(lire(*(('esc/1-30709-A-23.wav', .05, 1.1, -4), ('esc/1-30709-A-23.wav', 1.82, 2.9, -4), ('esc/1-30709-B-23.wav', 2.55, 3.1, -3))[v]), 4200)), .05, .3)


# ───────────── fonds sonores (boucles) ─────────────
@bruit('vent', 1, 64, boucle=True)
def _(v):
    """Le vent d'un col la nuit : des rafales lentes, un grondement, et des plaintes qui montent avec elles."""
    d = 21.; lent = lambda g, f: (lambda x: (x - x.min()) / (x.max() - x.min()))(pb(blanc(d + 4, g), f, 2)[int(4 * SR):int(4 * SR) + int(d * SR)]); a = lent(5, .35); n = len(a); F = 300 * (950 / 300) ** a; f = lambda u: F[min(n - 1, int(u * n))]
    m = balaye(blanc(d, 6), f, 0, 1.1) * (.25 + .75 * a ** 1.5); h = ph(blanc(d, 7), 2200, 1) * (.1 + .9 * a ** 2.2); g = pp(blanc(d, 8), 45, 180) * (.4 + .6 * lent(9, .8)); w = balaye(blanc(d, 11), lambda u: 620 + 380 * a[min(n - 1, int(u * n))], 0, 9) * lent(14, .5) ** 3; r = etirer(lire('esc/3-117504-A-16.wav'), d / 5 + .1, -1)[:n]
    return norme(boucle(pic(m) + pic(h) * .3 + pic(g) * .25 + pic(w) * .7 + pic(r) * .12, 3.), .8)


@bruit('feu', 1, 64, boucle=True)
def _(v):
    d = 12.; a = lire('esc/4-164661-A-12.wav'); b = lire('esc/5-189212-A-12.wav'); c = lire('esc/4-181563-A-12.wav'); x = mix(d, *[(pic(fondre(s, .4, .4)), g, t) for s, g, t in ((a, .5, 0), (b, .9, 0), (c, .7, 3.9), (b, .8, 4.4), (a, .5, 4.4), (c, .7, 7), (b, .9, 7))]); return norme(boucle(ph(x, 90), 1.), .8)


# ───────────── ville, forge, fête ─────────────
def onde_(d, f, p=0): return .5 + .5 * np.sin(2 * np.pi * temps(d) * f + p)


@bruit('foule', 1, 64, boucle=True)
def _(v):
    """Une foule qui murmure : des dizaines de voix sans mots, plus ou moins proches."""
    d = 13.; c = ph(lire('esc/5-221568-A-22.wav', 2., 4.7), 300); y = mix(d, *[(pic(fondre(etirer(c, 1.3, st), .7, 1.)), g, t) for st, g, t in ((-1, .8, 0), (0, .7, 2.4), (-2, .8, 4.6), (1, .7, 6.9), (-1, .8, 9.1))])
    def voix_(q, i):
        l = q.uniform(.7, 1.9); t = temps(l); f = q.choice([q.uniform(100, 165), q.uniform(180, 260)]) * (1 + .15 * pic(pb(q.standard_normal(len(t)), 3.))); s = np.clip(pic(pb(q.standard_normal(len(t)), 6.)) * 1.8 + .25, 0, 1) * np.sin(np.pi * t / l) ** .4; p = np.cumsum(f) / SR; g = sum(np.sin(2 * np.pi * p * h) / h for h in range(1, 14)) + .25 * q.standard_normal(len(t)); y = np.zeros(len(t)); m = int(.11 * SR); w = np.hanning(2 * m)
        for a in range(0, max(1, len(t) - 2 * m), m):                       # chaque syllabe a sa voyelle
            F = [(730, 1090, 2440), (270, 2290, 3010), (300, 870, 2240), (530, 1840, 2480), (570, 840, 2410), (660, 1720, 2410)][q.integers(6)]; k = q.uniform(.92, 1.15); y[a:a + 2 * m] += sum(pp(g[a:a + 2 * m], h * k * .9, h * k * 1.1, 1) * j for h, j in zip(F, (1, .7, .35))) * w
        return pic(y * s) * q.uniform(.04, .30)
    return norme(boucle(ph(pic(grains(d, 260, voix_, 5, lambda q: q.uniform(0, d - 2))) + pic(y) * .20, 160), 1.5), .75)


@bruit('acclame', 2, 72)
def _(v): return fondre(norme(serrer(mix(4.6, (pic(lire('esc/' + ('5-221567-A-22.wav', '5-221568-A-22.wav')[v])), 1.), (pic(lire('esc/' + ('5-221568-A-22.wav', '5-221567-A-22.wav')[v], 0, None, -3)), .6, .12)), .3, 2)), .15, 1.4)


@bruit('rire', 2, 64)
def _(v): return fondre(norme(lire(*(('esc/3-119459-A-26.wav', .05, 2.0), ('esc/5-263775-A-26.wav', 1.3, 2.75))[v])), .02, .3)


@bruit('marteau', 3, 88)
def _(v):
    """Le marteau sur l'enclume de Wazirabad."""
    d = 1.7; x = mix(d, (pic(debut(lire('idio/Anvil/Anvil_Hit%d_v3_rr1_Mid.wav' % (3 - v), 0, 1.6, -1 + v), .1)), 1.), (acier(1., v + 20, 800, 6500, 30, .1), .25), (glisse(d, 260, 90, .01, .035), .6), (pic(tau(ph(blanc(d, v), 2800), .006)), .4), (pic(debut(lire('idio/Anvil/Anvil_Hit1_v1_rr1_Mid.wav', 0, .8, 2), .1)), .16, .23)); return fondre(norme(mix(d, (sature(x, 1.4), 1.), (pic(fftconvolve(x, PIECE)[:int(d * SR)]), .18))), .0004, .7)


@bruit('trempe', 1, 72)
def _(v):
    d = 3.; e = env(d, (0, 0), (.10, 1), (.45, .8), (1.5, .35), (3, 0)); k = pic(grains(d, 420, lambda r, i: tau(attaque(balaye(r.standard_normal(int(.05 * SR)), r.uniform(300, 900), r.uniform(700, 1900), 7), .004), .012) * r.uniform(.2, 1), 3, lambda r: .06 + abs(r.normal(0, .8)))); return fondre(norme(mix(d, (pic(ph(blanc(d, 1), 2600) * e), 1.), (pic(pp(blanc(d, 2), 500, 2600) * e ** 2), .35), (k, .30))), .03, .8)


@bruit('soufflet', 1, 64)
def _(v): d = 1.9; e = env(d, (0, 0), (.35, .7), (.85, 1), (1.2, .2), (1.45, .35), (1.9, 0)); return fondre(norme(mix(d, (pic(balaye(blanc(d, 3), 260, 620, 1.2) * e), 1.), (pic(ph(blanc(d, 4), 1800) * e ** 2), .22), (pic(fondre(lire('esc/2-91912-A-33.wav', 0, .6, -6), .05, .2)), .16, .1))), .05, .4)


@bruit('the', 2, 72)
def _(v): x = lire(*(('esc/4-182839-A-17.wav', .4, 3.2, 2), ('esc/4-180453-A-17.wav', 0, 2.7))[v]); return fondre(norme(ph(x, 200)), .12, .35)


@bruit('cuillere', 2, 72)
def _(v):
    d = 1.6; r = alea(v); T = [0, .17, .36, .50, .71, .86][:5 + v]; g = lambda s, i: mix(.5, (acier(.5, i + 160, 2100 * s, 11000, 16, .06), .8), (pic(tau(ph(blanc(.05, i), 3000), .002)), .9), (partiels(.4, (1290 * s, 2030 * s), (.03, .025), (.6, .4), i), .25)); return fondre(norme(mix(d, *[(g(r.uniform(.94, 1.08), i), r.uniform(.4, 1.), t + r.uniform(0, .03)) for i, t in enumerate(T)])), .0006, .4)


@bruit('pose', 2, 64)
def _(v): d = .4; return fondre(norme(mix(d, (pic(debut(lire('esc/1-103999-A-30.wav', .22 * v, .22 * v + .2, 1), .1)), 1.), (acier(.2, v + 170, 1600, 9000, 18, .018), .30), (pic(tau(pp(blanc(d, v), 500, 3000), .008)), .5))), .0008, .2)


@bruit('bebe', 2, 72)
def _(v): return fondre(norme(lire(*(('esc/1-211527-A-20.wav', 1.35, 4.9), ('esc/1-211527-A-20.wav', .6, 2.25))[v])), .03, .4)


@bruit('chevre', 2, 64)
def _(v): return fondre(norme(ph(lire(*(('esc/5-200329-A-8.wav', 1.95, 3.2, 3), ('esc/5-200329-A-8.wav', 1.25, 1.8, 4))[v]), 250)), .02, .2)


@bruit('ciseaux', 1, 64)
def _(v): return fondre(norme(lire('kit/everyday-props/props-scissors.wav')), .002, .1)


@bruit('crayon', 3, 64)
def _(v):
    """La mine d'un crayon sur du papier."""
    d = (1.5, .9, .5)[v]; r = alea(v); n = int(d * SR); e = np.zeros(n); a = 0
    while a < n: l = int(r.uniform(.07, .17) * SR); w = np.hanning(l) ** .6 * r.uniform(.5, 1.); m = min(l, n - a); e[a:a + m] = w[:m]; a += l + int(r.uniform(.0, .05) * SR)
    b = pp(blanc(d, v), 2000, 8200, 1) * (.7 + .3 * pic(pb(blanc(d, v + 5), 160))); return fondre(norme(mix(d, (pic(b * e), 1.), (pic(pp(blanc(d, v + 1), 300, 1100) * e), .22))), .03, .12)


@bruit('horloge', 1, 64)
def _(v): return fondre(norme(mix(1., (pic(debut(lire('esc/1-62849-A-38.wav', .25, .7), .1)), 1.))), .0008, .1)


@bruit('dechire', 1, 72)
def _(v): d = .9; e = env(d, (0, 0), (.05, .7), (.6, 1), (.8, .5), (.9, 0)); return fondre(norme(pp(blanc(d, 4), 900, 8000) * np.abs(pb(blanc(d, 6), 170)) ** 1.5 * e), .01, .06)


@bruit('radio', 1, 64)
def _(v): d = 3.; t = temps(d); s = np.sin(2 * np.pi * np.cumsum(900 + 700 * np.sin(t * 2.6) + 160 * np.sin(t * 9)) / SR) * env(d, (0, .8), (.8, .5), (1.6, .1), (3, 0)); return fondre(norme(pp(pic(ph(blanc(d, 4), 600)) * (.5 + .5 * np.abs(pic(pb(blanc(d, 7), 9)))) + s * .35, 350, 3400)), .02, .5)


@bruit('dhol', 3, 80)
def _(v):
    """Le dhol des noces : une peau grave, une peau claquante."""
    d = .9; g = pic(debut(lire('sonic/tabla_ghe%d.flac' % (3, 5, 3)[v], 0, .8, -3), .05)); k = pic(debut(lire('membra/Darbuka/Darbuka_%d_hit_vl2_rr1.wav' % (1, 3, 5)[v], 0, .5, -2), .1)); return fondre(norme(sature(mix(d, (g, (1., .7, .1)[v]), (k, (.3, .6, 1.)[v]), (glisse(d, 110, 62, .02, .16), (.8, .4, 0)[v])), 1.5)), .0005, .3)


@bruit('flute', 2, 80)
def _(v):
    """Une bansouri entre de mauvaises mains : la mélodie de la nuit, à côté, qui hésite, qui couine, qui recommence."""
    from musique import Piece
    p = Piece('flute', 66, (7.6, 4.6)[v], .9); p.joue('17:75', ("A4/1.1 ./.2 ^B4/.5 C5/.9 ./.3 | C5/.35' C#5/.35 ./.4 | E5/1.0 ~Eb5/.6 A6/.25! ./.4 | E5/.9", "F#5/.9 E5/.35 Eb5/.5 ./.25 | B4/.7 Bb4/.5 ./.2 B5/.3! ./.2 | ~A4/.6")[v], db=-20, solo=True, eau=.10, humain=.05, exp=[(0, 70), (1.2, 104), (2, 60), (4, 100), (7, 50)])
    x = p.rendre().mean(0); r = alea(31 + v); n = len(x); t = np.arange(n) / SR; k = np.interp(t, np.arange(0, t[-1] + .5, .16), r.normal(0, 1, int((t[-1] + .5) / .16) + 1)); u = np.cumsum(2 ** ((26 * k + 16 * np.sin(2 * np.pi * 6.7 * t)) / 1200)); x = np.interp(np.arange(n), u, x)
    e = np.sqrt(pb(x ** 2, 14).clip(0)); s = pic(pp(blanc(n / SR, 5 + v), 1500, 7000)[:n] * (e / e.max()) ** .55 * (.55 + .45 * np.abs(k).clip(0, 1.6)))
    return fondre(norme(pb(pic(x) + s * .045, 6500)), .03, .5)


# ───────────── eau, pierre, bois, toile ─────────────
@bruit('riviere', 1, 64, boucle=True)
def _(v):
    d = 11.; a = lire('esc/2-125966-A-11.wav'); b = lire('esc/5-208810-A-11.wav'); r = sum(pic(balaye(blanc(d, i), 300 * 1.8 ** i, 380 * 1.8 ** i, 1.2)) * (.35 + .65 * onde_(d, (2 + i) / d, i)) * k for i, k in enumerate((1., .7, .45, .25))); y = mix(d, *[(pic(fondre(x, 1., 1.)), g, t) for x, g, t in ((b, .8, 0), (a, .5, 1.5), (b, .8, 3.8), (a, .5, 5.2), (b, .7, 6.))]); return norme(boucle(ph(pic(r) + pic(y) * .8, 60), 1.5), .8)


@bruit('eau', 2, 72)
def _(v): return fondre(norme(lire(*(('esc/3-164593-A-15.wav', .05, .75), ('esc/3-164594-A-15.wav', .05, .65), ('esc/5-241846-A-15.wav', 3.2, 4.1))[v])), .003, .15)


@bruit('grince', 3, 72)
def _(v): x = lire(*(('esc/2-91912-A-33.wav', 0, .95, -4), ('esc/2-91912-A-33.wav', 3.42, 4.15, -2), ('esc/2-91912-A-33.wav', .1, .9, -7))[v]); return fondre(norme(serrer(ph(x, 120), .25, 2.5)), .04, .3)


@bruit('corde', 2, 64)
def _(v): d = 1.4; n = pp(blanc(d, v), 350, 1700) * np.abs(pb(blanc(d, v + 4), 26)) ** 2 * env(d, (0, 0), (.3, 1), (1.1, .8), (1.4, 0)); return fondre(norme(mix(d, (pic(n), 1.), (pic(fondre(lire('esc/2-91912-A-33.wav', .1, .9, -9), .1, .3)), .45, .15))), .03, .3)


@bruit('maillet', 3, 72)
def _(v): d = .5; return fondre(norme(mix(d, (pic(debut(lire('esc/1-103999-A-30.wav', .225 * v, .225 * v + .2, -4 + v), .1)), 1.), (glisse(d, 230, 130, .01, .05), .7), (pic(tau(pp(blanc(d, v), 500, 2600), .01)), .5))), .0006, .2)


@bruit('bois', 3, 72)
def _(v):
    """Un éclat de bois qui rebondit : crosse tranchée, bâton, planche."""
    d = .7; r = alea(v); T = [0, .13 + .03 * v, .22 + .05 * v]; k = lambda i: pic(debut(lire('esc/1-103999-A-30.wav', .225 * ((i + v) % 4), .225 * ((i + v) % 4) + .18, 2 + i + v), .1)); return fondre(norme(mix(d, *[(k(i), (1., .45, .22)[i], t) for i, t in enumerate(T)], (pic(tau(pp(blanc(d, v), 900, 4200), .010)), .35), (glisse(d, 300, 190, .01, .03), .4))), .0006, .2)


@bruit('scie', 1, 64)
def _(v): return fondre(norme(ph(lire('esc/1-9886-A-49.wav', .5, 2.4), 150)), .03, .2)


@bruit('pierre', 3, 72)
def _(v):
    """Une pierre qu'on pose ou qui tombe sur une autre."""
    d = .6; p = pic(debut(lire('esc/4-117627-A-25.wav', *((.42, .8), (1.42, 1.8), (2.88, 3.2))[v], -7), .1)); return fondre(norme(sature(mix(d, (p, 1.), (acier(.2, v + 70, 500, 3600, 22, .02), .5), (glisse(d, 180, 80, .015, .05), .8), (pic(tau(pp(blanc(d, v), 600, 3500), .012)), .5)), 1.5)), .0006, .2)


@bruit('effondre', 1, 80)
def _(v):
    """Un puits, un abri qui s'écroule."""
    d = 5.5; r = alea(3); P = [pic(debut(lire('esc/4-117627-A-25.wav', t, t + .35, -9), .1)) for t in (.42, 1.42, 2.88, 3.72)]; e = env(d, (0, .2), (.4, 1), (2., .8), (5.5, 0)); b = grains(d, 90, lambda q, i: ton(P[i % 4], q.uniform(-9, 4)) * q.uniform(.15, 1), 4, lambda q: np.clip(abs(q.normal(.5, 1.1)), 0, 4.8)); x = mix(d, (pic(b), 1.), (pic(rose(d, 5, 2.3) * e), .9), (pic(pp(blanc(d, 6), 200, 1800) * e ** 2), .30), (glisse(d, 110, 34, .06, .35), .8, .3)); return fondre(norme(serrer(sature(x, 1.7), .3, 2.2)), .01, 1.4)


@bruit('toile', 3, 64)
def _(v):
    """Un drapeau, une tente qui claque dans le vent."""
    d = 1.3; r = alea(v); T = sorted(r.uniform(0, .9, 5 + v)); c = lambda i: mix(.3, (tau(pic(debut(lire('idio/Slapstick/slapstick_quiet_rr%d.wav' % (1 + i % 2), 0, .25, -9), .1)), .05), .5), (pic(tau(attaque(pp(blanc(.3, i + v * 7), 180, 2100), .012), .035)), .9)); return fondre(norme(mix(d, *[(c(i), r.uniform(.35, 1.), t) for i, t in enumerate(T)])), .006, .3)


# ───────────── machines ─────────────
@bruit('train', 1, 72, boucle=True)
def _(v):
    """Une locomotive à vapeur lancée : la vapeur qui bat quatre fois par tour de roue, les joints de rail, et deux vraies prises."""
    n = 40; p = .215; d = n * p + 1.2; r = alea(1); t = temps(d); e = np.zeros(len(t))
    for i in range(int(d / p) + 1): u = np.maximum(t - i * p - r.normal(0, .006), 0); e += (1 - np.exp(-u / .010)) * np.exp(-u / .096) * (u > 0) * (1., .66, .82, .60)[i % 4] * r.uniform(.85, 1.1)
    x = pic(pp(rose(d, 3, 1.), 70, 6500, 1)) * (.35 + .65 * e / e.max()); j = lambda i: mix(.2, (acier(.2, i + 90, 420, 4600, 30, .025), .8), (pic(tau(pp(blanc(.2, i), 90, 500), .03)), .8), (pic(tau(pp(blanc(.2, i), 500, 2900), .012)), 1.)); T = [k * p * 4 + q for k in range(int(d / (p * 4)) + 1) for q in (0, .12, .50, .62)]; y = mix(d, *[(j(i), r.uniform(.6, 1.), q) for i, q in enumerate(T)])
    a = lire('esc/4-165791-A-45.wav'); b = lire('esc/1-88409-A-45.wav'); f = mix(d, *[(pic(fondre(q, .7, .7)), g, u) for q, g, u in ((a, 1., 0), (b, .8, 2.), (a, 1., 4.2), (b, .7, 6.), (a, 1., 6.6))]); return norme(boucle(ph(pic(x) * .45 + pic(y) * .12 + pic(f), 45), 1.2)[:int(n * p * SR)], .85)


@bruit('sifflet', 2, 80)
def _(v):
    """Le sifflet de la locomotive, à trois voix, dans la nuit."""
    d = 3.4; t = temps(d); g = 1 - .06 * np.exp(-t / .08) - .035 * np.clip((t - (1.9 + .3 * v)) / .7, 0, 1) ** 2; e = env(d, (0, 0), (.09, 1), (1.9 + .3 * v, .9), (2.4 + .3 * v, .1), (2.8 + .3 * v, 0), (d, 0)); w = 1 + .004 * np.sin(2 * np.pi * 5.6 * t); s = sum(k * np.sin(2 * np.pi * np.cumsum(f * g * w) / SR + i) for i, (f, k) in enumerate(((466, 1.), (587, .8), (698, .75), (932, .35), (1174, .28), (1396, .22), (1864, .1)))); n = pp(blanc(d, 3), 700, 5200); x = pic(s * e) + pic(n * e) * .28; return fondre(norme(mix(d + 1.6, (x, 1.), (pic(fftconvolve(x, roule(d, 4, (350, 1600), .7))[:int((d + 1.6) * SR)]), .4))), .02, 1.2)


@bruit('freins', 1, 72)
def _(v):
    d = 4.2; t = temps(d); e = env(d, (0, 0), (.5, .6), (2.6, 1), (3.6, .8), (4.2, 0)); f = 1 - .20 * (t / d) ** 2; s = sum(k * np.sin(2 * np.pi * np.cumsum(h * f * (1 + .006 * pic(pb(blanc(d, i), 18)))) / SR) * (.5 + .5 * np.abs(pic(pb(blanc(d, i + 20), 9)))) for i, (h, k) in enumerate(((1610, .8), (1642, .7), (2470, 1.), (2510, .8), (3390, .6), (4480, .4)))); a = pic(etirer(lire('esc/5-197118-A-45.wav'), .84, 0))[:len(t)]; a = np.pad(a, (0, len(t) - len(a))); return fondre(norme(pic(s * e) * .8 + pic(pp(blanc(d, 4), 900, 5200) * e) * .14 + a * .7), .1, .5)


@bruit('vapeur', 1, 64)
def _(v): d = 2.6; return fondre(norme(pic(ph(blanc(d, 4), 1500) * env(d, (0, 0), (.05, 1), (.6, .7), (2.6, 0))) + .5 * pic(pp(blanc(d, 5), 300, 1500) * env(d, (0, 0), (.05, 1), (.4, .3), (2.6, 0)))), .02, .8)


@bruit('char', 1, 72, boucle=True)
def _(v):
    """Un char dans la neige : moteur à bas régime, patins des chenilles."""
    d = 9.; t = temps(d); f = 27 * (1 + .03 * np.sin(2 * np.pi * t * 2 / d) + .02 * np.sin(2 * np.pi * t * 5 / d)); ph_ = np.cumsum(f) / SR; m = sum(k * np.sin(2 * np.pi * ph_ * h + h) for h, k in ((1, .8), (2, 1.), (3, .7), (4, .6), (6, .42), (8, .3), (12, .16))); m = sature(m * (.8 + .3 * pic(pb(blanc(d, 3), 22))), 1.6) + .35 * pic(pp(blanc(d, 4), 90, 900) * (.4 + .6 * (np.sin(2 * np.pi * ph_ * 4) > .2))); e = pic(etirer(lire('esc/5-243783-A-44.wav'), d / 5 + .05, -6)[:len(t)]); r = alea(5); p = .148
    c = mix(d, *[(mix(.2, (acier(.2, i % 9 + 130, 500, 4200, 22, .03), .8), (glisse(.2, 150, 80, .02, .03), .6), (pic(tau(pp(blanc(.2, i), 400, 2600), .014)), .8)), r.uniform(.4, 1.), i * p + r.uniform(0, .02)) for i in range(int(d / p))]); return norme(boucle(sature(pic(m) + e * .55 + pic(c) * .42, 1.4), 1.2), .85)


@bruit('avion', 1, 72, boucle=True)
def _(v):
    """Un bimoteur à hélices : les pales de deux moteurs en étoile, qui battent l'une contre l'autre, l'air brassé ; et un vrai."""
    d = 9.6; t = temps(d); moteur = lambda f, g: sum(k * np.sin(2 * np.pi * np.cumsum(f * (1 + .0025 * pic(pb(blanc(d, g), 2)))) / SR * h + g * h) for h, k in ((1, 1.), (2, .72), (3, .50), (4.14, .62), (5, .30), (6, .24), (8.28, .34), (10, .14), (12.42, .16), (16.56, .08))); m = pic(sature(pic(moteur(57.7, 1) + moteur(58.5, 2) * .9), 1.7)); b = pic(pp(rose(d, 5, .9), 160, 3200) * (.45 + .55 * (.5 + .5 * np.sin(2 * np.pi * 57.7 * t)) ** 3)); a = lire('esc/3-193767-A-47.wav'); a = pic(mix(d, *[(pic(fondre(a, .9, .9)), 1., k * 3.6) for k in range(-1, 3)])) if len(a) else b
    return norme(boucle(m * .55 + b * .22 + a[:len(t)] * .9, 1.2), .85)


@bruit('canon', 2, 88)
def _(v): x = tir(1, -6 - 2 * v, 4.2, 2.6, .5, 1.1, 1., 1.1, .8, (90, 1000), g=60 + 7 * v); return fondre(norme(serrer(mix(4.2, (x, 1.), (glisse(4.2, 90, 32, .05, .25), .5)), .35, 2.2)), .0003, 1.8)


@bruit('fusee', 1, 72)
def _(v): d = 5.; return fondre(norme(mix(d, (tir(2, -3, 1.2, .8, .2, .3, .7, .6, .4, g=80), .55), (pic(balaye(blanc(1.6, 3), 700, 2600, 2.5) * env(1.6, (0, 0), (.1, 1), (1.6, 0))), .4, .05), (petard(2, .4), .35, 1.45), (pic(ph(blanc(3.4, 5), 1600) * (.6 + .4 * np.abs(pic(pb(blanc(3.4, 6), 28)))) * env(3.4, (0, 0), (.05, 1), (2.2, .6), (3.4, 0))), .45, 1.5))), .001, 1.2)


# ───────────── bêtes, nuit, aube ─────────────
@bruit('grillons', 1, 64, boucle=True)
def _(v): return norme(boucle(ph(lire('esc/4-163697-A-13.wav'), 900), .8), .6)


@bruit('oiseaux', 1, 64, boucle=True)
def _(v): d = 9.; a = ph(lire('esc/4-187769-A-14.wav'), 1400, 4); return norme(boucle(mix(d, (pic(fondre(a, .8, .8)), 1., 0), (pic(fondre(ton(a, -2), .8, .8)), .7, 3.9)), 1.), .6)


@bruit('corbeau', 2, 64)
def _(v): return fondre(norme(ph(lire(*(('esc/1-56233-A-9.wav', .05, 1.1), ('esc/1-56233-A-9.wav', 1.4, 2.5))[v]), 300)), .02, .2)


@bruit('coeur', 1, 64)
def _(v): d = .9; b = lambda f, k: glisse(d, f * 1.5, f, .02, k); return fondre(norme(pb(mix(d, (attaque(b(48, .07), .008), 1.), (attaque(b(60, .05), .006), .7, .27)), 260)), .004, .2)


@bruit('pas-terre', 6, 64, varie=True)
def _(v): x = pic(attaque(ph(lire(*(('esc/3-94344-A-25.wav', .42, .8), ('esc/3-94344-A-25.wav', 1.2, 1.6), ('esc/3-94344-A-25.wav', 1.98, 2.4), ('esc/4-117630-A-25.wav', .3, .7), ('esc/4-117627-A-25.wav', 1.42, 1.75), ('esc/3-94344-A-25.wav', 2.8, 3.2))[v], -1), 130), .030)); return fondre(norme(mix(.4, (serrer(x, .3, 2.4), 1.), (attaque(glisse(.4, 110, 62, .02, .035), .015), .3))), .020, .1)


@bruit('pas-bois', 4, 64, varie=True)
def _(v): x = pic(debut(lire('esc/4-198962-A-25.wav', *((.2, .7), (.85, 1.4), (1.62, 2.2), (2.85, 3.4))[v]), .1)); return fondre(norme(x), .001, .15)


# ───────────── Kale : l'échiquier, les fils, les ordres ─────────────
@bruit('echec', 3, 88)
def _(v):
    """Une pièce lestée qu'on pose : le claquement du buis, le corps creux du plateau, et la pièce qui se tasse."""
    d = .6; k = lambda i, st: pic(debut(lire('esc/1-103999-A-30.wav', .225 * (i % 4), .225 * (i % 4) + .16, st), .1)); w = pic(debut(lire('kit/foley/foley-wood-touch.wav'), .08)); c = partiels(.5, [212 + 9 * v, 438 + 14 * v, 905, 1530, 2710], [.075, .048, .030, .017, .009], [1., .8, .5, .4, .3], v)
    return fondre(norme(sature(loin(mix(d, (tau(k(v, 5 + v), .05), .9), (tau(w, .06), .55), (c, .30), (tau(k(v + 1, 8), .02), .22, .052 + .01 * v), (pic(tau(pp(blanc(d, v), 1800, 7500), .0035)), .40)), PIECE, .30), 1.4)), .0004, .25)


@bruit('fil', 3, 88)
def _(v):
    """Un fil de soie que l'on tend : la corde sonne, sa note monte avec la tension, et elle tremble longtemps."""
    d = 1.9; f0 = (392., 466.2, 311.1)[v]; n = int(d * SR); t = temps(d); f = f0 * (1 + .055 * (1 - np.exp(-t / .07)) + .004 * np.sin(2 * np.pi * 6.3 * t) * np.exp(-t / .9)); ph_ = 2 * np.pi * np.cumsum(f) / SR; r = alea(v + 3)
    c = sum(np.sin(ph_ * k * np.sqrt(1 + 2.4e-4 * k * k) + r.uniform(0, 6.28)) * np.exp(-t * (1.7 + .55 * k)) / k ** .82 * abs(np.sin(np.pi * k * .137)) for k in range(1, 26)); soie = pp(blanc(d, v), 2500, 9000) * env(d, (0, 0), (.02, 1), (.10, .25), (.3, 0), (1.9, 0))
    return fondre(norme(loin(mix(d, (pic(c), 1.), (pic(soie), .10), (pic(tau(pp(blanc(d, v + 9), 900, 6000), .004)), .35)), PIECE, .35)[:n]), .0008, .6)


@bruit('tension', 1, 72)
def _(v):
    """Un faisceau de fils qui se tendent ensemble : ça grince, ça monte."""
    d = 2.6; t = temps(d); y = pic(pp(blanc(d, 3), 500, 2600) * np.abs(pb(blanc(d, 4), 30)) ** 1.6 * (t / d) ** 1.2) * .22
    for i, f in enumerate((196., 233.1, 293.7, 311.1)):
        q = f * (1 + .10 * (t / d) ** 2 + .003 * np.sin(2 * np.pi * (5.1 + i * .4) * t)); p = 2 * np.pi * np.cumsum(q) / SR; b = 1 + .35 * np.sin(2 * np.pi * (7 + 9 * t / d) * t + i); y += sum(np.sin(p * k + i) / k ** 1.25 for k in range(1, 12)) * .085 * env(d, (0, 0), (.4 + .2 * i, .35), (2.1, 1), (2.5, .5), (2.6, 0)) * b
    return fondre(norme(ph(y, 90)), .05, .12)


@bruit('cire', 1, 80)
def _(v):
    """Le sceau qui s'enfonce dans la cire : le métal pèse, la cire cède, le papier craque dessous."""
    d = .9; p = pic(debut(lire('kit/foley/foley-paper-touch.wav'), .05)); c = pic(debut(lire('esc/1-103999-A-30.wav', 0, .18, -9), .1)); m = pp(blanc(d, 2), 180, 1500) * env(d, (0, 0), (.03, 1), (.16, .35), (.34, 0), (.9, 0)) * (.4 + np.abs(pb(blanc(d, 3), 60)) * 9)
    return fondre(norme(mix(d, (tau(c, .06), .8), (glisse(d, 120, 62, .03, .09), .9), (pic(m), .34, .02), (p, .30, .03))), .001, .3)


@bruit('page', 2, 72)
def _(v): d = .62; x = pic(lire('kit/foley/foley-paper-slide.wav', 0, None, (-3, 1)[v])); return fondre(norme(mix(d, (x, .8), (pic(debut(lire('kit/foley/foley-paper-touch.wav', 0, None, (-2, 0)[v]), .05)), .35, .30 + .06 * v))), .02, .15)


@bruit('combine', 2, 80)
def _(v):
    """Un combiné de bakélite : on décroche (la fourche se relève, le timbre frémit), on raccroche."""
    d = .9; k = lambda i, st: pic(debut(lire('kit/foley/foley-plastic-touch.wav', 0, None, st), .08)); t = partiels(d, [1830, 2290, 3710, 4460], [.42, .36, .2, .15], [1., .7, .4, .3], 4)
    return fondre(norme(mix(d, (k(0, -5), 1. if v else .7), (glisse(d, 260, 150, .012, .035), .8 if v else .35), (tau(k(1, -2), .05), .5, .07), (t, .16 if v else .08, .012))), .0006, .4)


@bruit('sonnerie', 1, 72)
def _(v):
    """Un téléphone à cadran dans une pièce vide : deux timbres d'acier, un marteau pressé."""
    d = 2.4; r = alea(8); y = np.zeros(int(d * SR)); F = [([1190, 2560, 3940, 5480], 0), ([1420, 3010, 4620, 6350], 1)]
    for i in range(int(1.75 * 22)):
        F_, q = F[i % 2]; a = int((i / 22 + r.normal(0, .0012)) * SR); x = partiels(.5, F_, [.16, .10, .06, .035], [1., .75, .45, .3], q) * r.uniform(.8, 1.); a = max(a, 0); m = min(len(x), len(y) - a); y[a:a + m] += x[:m]
    return fondre(norme(loin(ph(y, 700), PIECE, .5)[:int(d * SR)]), .003, .45)


@bruit('sub', 1, 96)
def _(v):
    """Le sol qui se dérobe : une note plus basse que l'oreille, qui tombe."""
    d = 3.4; t = temps(d); f = 27 + 45 * np.exp(-t / .5); p = 2 * np.pi * np.cumsum(f) / SR; x = np.sin(p) * env(d, (0, 0), (.012, 1), (.6, .85), (3.4, 0)); return fondre(norme(sature(mix(d, (x, 1.), (np.sin(2 * p) * np.exp(-t / .5), .25), (pic(rose(d, 4, 2.6) * np.exp(-t / .8)), .35), (glisse(d, 150, 45, .03, .12), .6)), 1.6)), .002, 1.2)


@bruit('montee', 1, 88)
def _(v):
    """L'air aspiré avant le noir : une cymbale jouée à l'envers, un souffle qui monte."""
    d = 3.; t = temps(d); g = pic(lire('idio/Gong 1/gong_f.wav', 0, 4.5, 1)); g = np.pad(g, (0, max(0, int(d * SR) - len(g))))[:int(d * SR)][::-1]; w = balaye(blanc(d, 5), 160, 5200, 1.6, 1.8) * (t / d) ** 2.6; return fondre(norme(mix(d, (g * (t / d) ** 1.6, .7), (pic(w), .55), (pic(rose(d, 6, 2.2) * (t / d) ** 2), .45))), .2, .006)


@bruit('garde-a-vous', 2, 80)
def _(v):
    """Huit hommes présentent les armes d'un seul geste."""
    d = 1.5; r = alea(v); C = [pic(debut(lire('idio/Slapstick/slapstick_quiet_rr%d.wav' % (1 + i % 2), 0, .25, -5 - i), .1)) for i in range(4)]; x = mix(d, *[(mix(.3, (C[i % 4], .9), (clic(-4, i, 1.2), .5), (pic(debut(lire('esc/1-103999-A-30.wav', .22, .42, -1), .1)), .5)), r.uniform(.5, 1.), t + abs(r.normal(0, .012))) for t in (.02, .52) for i in range(8)], *[(pic(tau(pp(blanc(.3, i), 90, 1200), .04)), .8, .98 + abs(r.normal(0, .012))) for i in range(6)]); return fondre(norme(sature(x, 1.4)), .002, .4)


if __name__ == '__main__':
    import soundfile as sf
    from concurrent.futures import ProcessPoolExecutor
    S = sys.argv[1]; N = sys.argv[2:] or list(RECETTES); os.makedirs(S, exist_ok=True)

    def un(q):
        nom, v = q; f, n, deb, o = RECETTES[nom]; x = f(v); sf.write(f'{S}/{nom}.{v + 1}.wav' if n > 1 else f'{S}/{nom}.wav', x.astype(np.float32), SR, subtype='PCM_16')
    with ProcessPoolExecutor(4) as e: print(len(list(e.map(un, T := [(nom, v) for nom in N for v in range(RECETTES[nom][1])]))), 'fichiers')
