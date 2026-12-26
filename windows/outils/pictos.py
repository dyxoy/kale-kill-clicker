#!/usr/bin/env python3
"""Pictogrammes dessinés pour le jeu, là où les émojis ne connaissent pas le Pakistan.

Chaque dessin tient dans un carré de 100, y vers le bas. On empile des formes :
    T(chemin, largeur)  un trait        t(chemin, largeur)  un trait qu'on évide
    P(chemin)           un aplat        p(chemin)           un aplat qu'on évide
L'ordre et le code de chaque signe viennent de MAISON, dans app/js/catalogue.js.
    python3 outils/pictos.py          → planche de contrôle outils/pictos.svg
"""
import io, math, os, re
from fontTools.pens.recordingPen import RecordingPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.svgLib.path import parse_path
from fontTools.ttLib import TTFont
from shapely import affinity
from shapely.geometry import LineString, MultiPolygon, Point, Polygon
from shapely.ops import unary_union

# ── les outils ──
def _points(d):
    """Aplatit un chemin SVG en lignes brisées : [(points, fermé)]."""
    stylo = RecordingPen(); parse_path(d, stylo); traces, ici = [], []
    for op, a in stylo.value:
        if op == 'moveTo': ici = [a[0]]
        elif op == 'lineTo': ici.append(a[0])
        elif op == 'curveTo':
            p0, (p1, p2, p3) = ici[-1], a
            for k in range(1, 15): u = k / 14; m = 1 - u; ici.append(tuple(m**3 * p0[i] + 3 * m * m * u * p1[i] + 3 * m * u * u * p2[i] + u**3 * p3[i] for i in (0, 1)))
        elif op == 'qCurveTo':
            p0, (p1, p2) = ici[-1], a
            for k in range(1, 13): u = k / 12; m = 1 - u; ici.append(tuple(m * m * p0[i] + 2 * m * u * p1[i] + u * u * p2[i] for i in (0, 1)))
        elif op in ('closePath', 'endPath'):
            if len(ici) > 1: traces.append((ici, op == 'closePath'))
            ici = []
    if len(ici) > 1: traces.append((ici, False))
    return traces

def _trait(d, w):
    r = []
    for pts, ferme in _points(d):
        if ferme and pts[0] != pts[-1]: pts = pts + [pts[0]]
        r.append(LineString(pts).buffer(w / 2, quad_segs=5))
    return unary_union(r)

def _plein(d):
    s = Polygon()
    for pts, _ in _points(d): s = s.symmetric_difference(Polygon(pts).buffer(0))
    return s

T = lambda d, w=5.4: [('+', _trait(d, w))]
t = lambda d, w=3.2: [('-', _trait(d, w))]
P = lambda d: [('+', _plein(d))]
p = lambda d: [('-', _plein(d))]
disque = lambda x, y, r, ry=None: affinity.scale(Point(x, y).buffer(1, quad_segs=9), r, ry or r)
D = lambda x, y, r, ry=None: [('+', disque(x, y, r, ry))]
d_ = lambda x, y, r, ry=None: [('-', disque(x, y, r, ry))]
O = lambda x, y, r, w=5.4, ry=None: [('+', disque(x, y, r + w / 2, (ry or r) + w / 2).difference(disque(x, y, r - w / 2, (ry or r) - w / 2)))]
"""Une forme pleine derrière laquelle tout s'efface, cernée d'un trait : pour passer devant."""
F = lambda d, w=5.4: p(d) + T(d, w)
def deux(formes): return formes + [(s, affinity.scale(g, -1, 1, origin=(50, 50))) for s, g in formes]   # la forme et son reflet
def tourne(formes, a, x=50, y=50): return [(s, affinity.rotate(g, a, origin=(x, y))) for s, g in formes]
def tas(*l): return [f for x in l for f in x]
polaire = lambda a, r, x=50, y=50: (x + r * math.cos(math.radians(a)), y + r * math.sin(math.radians(a)))
ligne = lambda pts: 'M' + 'L'.join(f'{x:.2f} {y:.2f}' for x, y in pts)

def croissant(x, y, r):
    """Croissant et étoile du drapeau, ouverts vers le haut à droite."""
    lune = disque(x, y, r).difference(disque(x + r * 0.3, y - r * 0.26, r * 0.82))
    ex, ey = x + r * 0.46, y - r * 0.42
    etoile = Polygon([polaire(-60 + 36 * k, r * (0.42 if k % 2 == 0 else 0.17), ex, ey) for k in range(10)])
    return lune.union(etoile)

def corne():
    """La corne gauche du markhor : un tire-bouchon qui s'affine."""
    x0, y0, x1, y1 = 44, 46, 17, 4
    L = math.hypot(x1 - x0, y1 - y0); ux, uy = (x1 - x0) / L, (y1 - y0) / L; g, dr = [], []
    for k in range(61):
        u = k / 60; l = 7.4 * (1 - u) ** 0.7 + 1.4; a = u * math.pi * 6.4; c = math.sin(a) * 2.8 * (1 - u * 0.5)
        x, y = x0 + ux * L * u - uy * c, y0 + uy * L * u + ux * c
        g.append((x - uy * l, y + ux * l)); dr.append((x + uy * l, y - ux * l))
    s = Polygon(g + dr[::-1]).buffer(0)
    for u in (0.12, 0.3, 0.48, 0.66, 0.83):
        l = 8 * (1 - u) + 2; x, y = x0 + ux * L * u, y0 + uy * L * u
        s = s.difference(LineString([(x - uy * l - ux * 4, y + ux * l - uy * 4), (x + uy * l + ux * 4, y - ux * l + uy * 4)]).buffer(1.05))
    return [('+', s)]

def spirale(x, y, r0, r1, tours, vague=0):
    return ligne([polaire(360 * tours * k / 140, r0 + (r1 - r0) * k / 140 + vague * math.sin(k * 0.62), x, y) for k in range(141)])

def mot(texte, x, y, taille):
    """Un mot en nastaliq, mis en forme par HarfBuzz et centré en (x, y)."""
    import uharfbuzz as hb
    police = TTFont(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'app', 'polices', 'nastaliq.woff2'))
    police.flavor = None; octets = io.BytesIO(); police.save(octets)
    ligne_ = hb.Buffer(); ligne_.add_str(texte); ligne_.guess_segment_properties(); hb.shape(hb.Font(hb.Face(octets.getvalue())), ligne_)
    jeu, s, x0 = police.getGlyphSet(), Polygon(), 0
    for info, pos in zip(ligne_.glyph_infos, ligne_.glyph_positions):
        stylo = SVGPathPen(jeu); jeu[police.getGlyphName(info.codepoint)].draw(stylo)
        if stylo.getCommands(): s = s.union(affinity.translate(_plein(stylo.getCommands()), x0 + pos.x_offset, pos.y_offset))
        x0 += pos.x_advance
    a, b, e, f = s.bounds; k = taille / max(e - a, f - b)
    return [('-', affinity.translate(affinity.scale(affinity.translate(s, -(a + e) / 2, -(b + f) / 2), k, -k, origin=(0, 0)), x, y))]

# ── les dessins ──
DESSINS = {
 # couvre-chefs et vêtements
 'pakol': F('M19 58Q4 48 11 35Q20 24 50 24T89 35Q96 48 81 58Z') + T('M27 38Q50 31 73 38', 3.4) + F('M17 55Q50 66 83 55Q90 57 88 67Q86 74 79 76Q50 86 21 76Q14 74 12 67Q10 57 17 55Z') + T('M20 66Q50 77 80 66', 3.4),
 'topi': F('M12 84L18 28Q50 12 82 28L88 84H70Q70 65 50 57Q30 65 30 84Z') + T('M18 38Q50 23 82 38', 3.2) + T('M50 36L56 43L50 50L44 43ZM32 41L38 48L32 55L26 48ZM68 41L74 48L68 55L62 48Z', 3.4) + tas(*[D(x, y, 2.6) for x, y in [(41, 52.5), (59, 52.5), (21, 60), (79, 60), (22, 73), (78, 73)]]),
 'karakul': F('M9 74C8 42 30 14 50 33C70 14 92 42 91 74Q50 88 9 74Z') + T('M50 34Q46 56 50 82', 3.6) + T('M22 57q4-8 10-2q-1 7-7 4 M33 40q5-7 9-1q-1 7-7 4 M31 71q4-7 9-1 M58 42q5-7 9 0q-2 6-7 3 M66 59q5-8 10-1q-2 7-7 3 M58 72q4-6 9-1 M17 71q2-4 5-1', 3.2),
 'turra': T('M50 46L31 12Q50 1 69 12L50 46M50 44L42 8M50 44L58 8', 4.6) + F('M18 66Q14 44 50 43Q86 44 82 66Q50 80 18 66Z') + T('M22 55Q46 60 62 45M30 71Q62 67 80 54', 3.6) + F('M74 67Q90 74 87 95L74 92Q76 78 65 70Z'),
 'calot': F('M12 34L18 74Q50 92 82 74L88 34Q50 57 12 34Z') + F('M12 34Q50 10 88 34Q50 57 12 34Z') + T('M23 66L31 55L40 70L50 58L60 70L69 55L77 66', 4) + D(50, 34, 4.4) + D(34, 33, 2.6) + D(66, 33, 2.6),
 'kameez': F('M35 77L33 94H47L50 82L53 94H67L65 77Z') + F('M38 9L23 16L8 53L20 58L30 39L27 78H73L70 39L80 58L92 53L77 16L62 9Q50 20 38 9Z') + T('M50 17V46', 3.6) + D(56, 27, 2.2) + D(56, 36, 2.2),
 'sherwani': F('M40 13L24 19L12 58L24 61L32 41L25 93H75L68 41L76 61L88 58L76 19L60 13Z') + F('M40 16L42 6H58L60 16Q50 22 40 16Z', 4.6) + T('M50 20V92', 3.6) + tas(*[D(43.5, y, 2.3) for y in (29, 39, 49, 59)]) + T('M59 35L66 33', 3.4),
 'shalwar': F('M31 21C15 42 2 64 13 80Q24 90 39 87Q47 72 50 58Q53 72 61 87Q76 90 87 80C98 64 85 42 69 21Z') + F('M29 10H71V22H29Z') + T('M37 24C28 44 21 64 27 85M44 24C40 44 34 60 33 76M63 24C72 44 79 64 73 85M56 24C60 44 66 60 67 76', 3.2) + T('M50 16L45 30M50 16L54 31', 3),
 'khussa': F('M9 45Q25 56 41 42Q51 57 67 59Q82 58 79 47Q77 38 87 33Q98 42 95 57Q90 79 64 79H18Q9 79 9 70Z') + T('M12 69H62Q80 67 87 53', 3.4) + D(47, 60, 2.5) + D(57, 63, 2.5) + D(38, 57, 2.5),
 'chappal': F('M36 8Q18 10 21 34Q27 55 27 74Q28 93 46 93Q64 93 65 74Q67 55 76 36Q82 11 60 7Q46 4 36 8Z') + F('M20 24L30 14L74 41L69 54Z', 4.4) + F('M78 24L68 14L22 41L28 54Z', 4.4) + T('M28 73Q46 61 64 73', 6.4) + O(64, 73, 3.4, 3),
 'choori': tas(*[O(50, y, 35, 6, 13) for y in (74, 51, 28)]) + tas(*[d_(x, y, 1.7) for y in (41, 64, 87) for x in (50, 33.5, 66.5)]),
 'hansli': F('M31 12A42 42 0 1 0 69 12L64 23A27 27 0 1 1 36 23Z') + O(31, 13, 4.6, 4.4) + O(69, 13, 4.6, 4.4) + T('M23 53L13 58M27 62L18 70M77 53L87 58M73 62L82 70', 3.6) + P('M50 73L57 80L50 87L43 80Z'),
 'gurya': T('M38 22Q22 34 27 54M62 22Q78 34 73 54', 5) + D(27, 56, 4) + D(73, 56, 4) + T('M41 50L18 62M59 50L82 62', 6) + T('M42 82V94M58 82V94', 6) + F('M41 45L25 84H75L59 45Z') + O(50, 27, 17) + D(44, 27, 2.4) + D(56, 27, 2.4) + T('M44 34Q50 38 56 34', 3) + T('M35 20Q50 26 65 20', 3.4) + T('M46 60l8 8M54 60l-8 8M34 76H66', 3.2),
 # table
 'surahi': F('M43 9Q48 25 43 40C24 46 17 58 17 69Q17 86 36 91H64Q83 86 83 69C83 58 76 46 57 40Q52 25 57 9Z') + T('M37 9H63', 6) + T('M19 62Q50 74 81 62', 3.4) + T('M27 76L34 82L42 77L50 84L58 77L66 82L73 76', 3.2) + T('M43 38Q50 42 57 38', 3.2),
 'samosa': F('M48 11Q52 8 55 13L93 74Q95 81 88 83Q50 92 12 83Q5 81 7 74Z') + T('M50 14Q48 48 27 84', 3.6) + T('M36 84V77M47 86V79M58 86V79M69 85V78M80 83V76', 3.4) + tas(*[D(x, y, 2) for x, y in [(60, 42), (66, 58), (52, 62), (77, 66)]]),
 'jalebi': T(spirale(48, 52, 4, 37, 3.2), 6.8) + T('M85 52Q93 28 74 15Q60 7 44 12', 6.8),
 'sheermal': O(50, 50, 39) + tas(*[D(*polaire(a, 27), 2.7) for a in range(0, 360, 30)]) + tas(*[D(*polaire(a, 15), 2.7) for a in range(30, 390, 60)]) + D(50, 50, 3),
 # maison et route
 'truck': F('M20 50H80V80H20Z') + F('M23 33H77V53H23Z') + T('M50 34V53', 4) + F('M9 35V14Q30 3 50 3T91 14V35Q50 27 9 35Z') + T('M50 10V22M44 16H56M46 12L54 20M54 12L46 20', 2.6) + T('M24 14L30 20L24 26L18 20ZM76 14L82 20L76 26L70 20Z', 3.2) + O(29, 66, 5, 4.2) + O(71, 66, 5, 4.2) + T('M42 61H58M42 67H58M42 73H58', 3.2) + T('M12 83H88', 6) + T('M20 86V94M30 86V94M40 86V94M50 86V94M60 86V94M70 86V94M80 86V94', 2.8),
 'charpoy': T('M12 48V77M71 48V77M90 31V60M34 48V62', 6.4) + F('M10 48L30 30H92L72 48Z') + T('M22 48L42 30M34 48L54 30M46 48L66 30M58 48L78 30M17 42H78M24 36H85', 2.4) + tas(*[D(x, y, 4.8) for x, y in [(12, 62), (71, 62), (90, 46)]]),
 'rilli': F('M11 11H89V89H11Z') + T('M37 11V89M63 11V89M11 37H89M11 63H89', 3) + P('M11 11H37L11 37ZM63 11H89V37ZM11 63V89H37ZM89 63V89H63Z') + P('M50 40L60 50L50 60L40 50Z') + P('M50 15L58 24L50 33L42 24ZM50 67L58 76L50 85L42 76ZM15 50L24 42L33 50L24 58ZM67 50L76 42L85 50L76 58Z'),
 'tapis': T('M24 8V18M33 8V18M42 8V18M50 8V18M58 8V18M67 8V18M76 8V18M24 82V92M33 82V92M42 82V92M50 82V92M58 82V92M67 82V92M76 82V92', 3.2) + F('M20 17H80V83H20Z') + T('M50 28L68 50L50 72L32 50Z', 4.4) + P('M50 40L58 50L50 60L42 50Z') + P('M25 22H37L25 36ZM75 22H63L75 36ZM25 78H37L25 64ZM75 78H63L75 64Z'),
 'lanterne': T('M27 44Q14 6 50 6T73 44', 3.8) + F('M40 16H60L65 29H35Z') + F('M36 30Q24 48 37 66H63Q76 48 64 30Z') + T('M26 42V72M74 42V72', 4) + F('M25 71H75L79 92H21Z') + P('M50 36Q61 50 50 62Q39 50 50 36Z') + p('M50 49Q54 55 50 60Q46 55 50 49Z') + T('M34 81H66', 3.4),
 'gilli': tourne(F('M4 45Q4 41 9 41H78Q84 41 84 46V48Q84 53 78 53H9Q4 53 4 49Z', 5), -48, 46, 48) + tourne(F('M52 80L63 72H83L94 80L83 88H63Z', 4.8), 12, 73, 80),
 'balle': O(50, 50, 38) + T('M41 14Q63 50 41 86M53 12Q75 50 53 88', 3) + T('M45 26L36 28M50 38L40 39M52 50H42M50 62L40 61M45 74L36 72M60 28L69 25M65 40L75 38M67 51H77M65 62L75 64M60 74L69 77', 3),
 # musique
 'tabla': F('M6 47Q3 86 28 87Q53 86 50 47Z') + F('M52 36L47 80Q70 92 94 80L89 36Z') + T('M57 44L55 83M65 47L70 86M84 44L86 83M76 47L71 86', 3) + F('M5 46A23 9 0 0 0 51 46A23 9 0 0 0 5 46Z') + F('M51 35A19.5 8 0 0 0 90 35A19.5 8 0 0 0 51 35Z') + D(31, 46.5, 8, 3.4) + D(70.5, 35, 7.5, 3) + T('M9 62Q28 72 47 62', 3),
 'dhol': F('M22 24Q50 11 78 24V76Q50 89 22 76Z') + T('M31 25L43 80L55 19L67 78', 3.6) + F('M22 24A10 26 0 0 0 22 76A10 26 0 0 0 22 24Z') + T('M78 24A10 26 0 0 1 78 76', 5.4) + T('M94 14L81 42M97 88Q99 78 89 74L82 66', 4.6) + D(22, 50, 3, 9),
 'sitar': tourne(T('M42 50H112', 11) + t('M40 50H110', 3.6) + tas(*[T(f'M{x} 40V60', 3) + D(x, 38.5, 3.2) + D(x, 61.5, 3.2) for x in (88, 97, 106)]) + T('M54 45V55M63 45V55M72 45V55', 2.6), -45, 24, 50) + tourne(F('M44 50Q42 30 24 30Q2 32 2 50T24 70Q42 70 44 50Z') + T('M13 43V57', 4.6) + T('M13 50H44', 2.6), -45, 24, 50),
 'daf': O(50, 50, 39) + O(50, 50, 21, 2.8) + tas(*[O(*polaire(a, 30), 3.6, 2.8) for a in range(0, 360, 40)]),
 # monuments
 'qila': deux(F('M7 91L13 47H37L41 91Z') + T('M21 49L18 90M29 49L31 90', 3) + F('M10 47V38H16V42H22V38H28V42H34V38H40V47Z', 3.8) + F('M17 36V28Q18 19 25 15Q32 19 33 28V36Z', 4.2)) + F('M39 91V58H61V91Z') + T('M40 57V51H46V55H54V51H60V57', 3.4) + P('M43.5 91V76Q44 68 50 64Q56 68 56.5 76V91Z') + T('M4 92H96', 5.4),
 'faisal': deux(T('M10 88V20M27 80V26', 4.6) + P('M7 22L10 6L13 22ZM24 28L27 13L30 28Z')) + F('M20 88L50 32L80 88Z') + T('M50 32L38 88M50 32L62 88', 3.2) + P('M41 88L50 62L59 88Z') + T('M50 32V22', 3.4) + D(50, 20, 3.4) + T('M5 90H95', 5.4),
 'minar': T('M50 18V5', 3.6) + F('M44 26V19Q50 10 56 19V26Z', 4.4) + F('M42 68L45.5 28H54.500L58 68Z') + T('M39 28H61', 5) + T('M45 42H55M44 54H56', 3) + F('M22 82Q23 62 41 60Q37 72 41 82ZM78 82Q77 62 59 60Q63 72 59 82Z') + F('M41 82Q42 66 50 58Q58 66 59 82Z') + T('M14 84H86M8 93H92', 5.4),
 'phare': deux(T('M35 25L10 15M35 31L10 36', 4)) + F('M36 91L42 40H58L64 91Z') + P('M40.5 55H59.500L60.5 66H39.500ZM38 78H62L63 88H37Z') + F('M42 22H58V38H42Z', 4.6) + F('M38 22L50 9L62 22Z', 4.6) + T('M37 40H63', 5) + D(50, 30, 3.6) + T('M24 92H76', 5.4),
 'baltit': F('M6 93L20 66H80L94 93Z') + T('M30 76L24 88M44 74L42 90M58 76L62 90M70 74L77 88', 3.2) + F('M24 38H76V66H24Z') + F('M38 17H62V38H38Z') + T('M18 37H82M32 16H68', 5.6) + T('M24 53H76', 3) + P('M31 43H37V50H31ZM42 43H48V50H42ZM53 43H59V50H53ZM64 43H70V50H64ZM31 57H37V63H31ZM64 57H70V63H64ZM46 57H54V65H46ZM43 23H48V31H43ZM53 23H58V31H53Z'),
 'makli': T('M50 14V5', 3.6) + F('M25 43Q22 17 50 13Q78 17 75 43Z') + T('M50 14V42M37 18Q32 28 34 42M63 18Q68 28 66 42', 3) + T('M14 46H86', 6.4) + T('M23 48V78M41 48V78M59 48V78M77 48V78', 5.4) + P('M44 78V69Q50 62 56 69V78Z') + T('M16 80H84M9 92H91', 5.4),
 'khyber': deux(F('M9 90V32H34V90Z') + P('M6 32V21H13V26H18V21H25V26H30V21H37V32Z') + P('M19 42H24V54H19ZM19 66H24V76H19Z')) + F('M34 46H66V90H34Z') + P('M37 46V38H43V42H47V38H53V42H57V38H63V46Z') + p('M40 91V69Q41 58 50 53Q59 58 60 69V91Z') + T('M40 90V69Q41 58 50 53Q59 58 60 69V90', 4.4) + T('M4 91H36M64 91H96', 5.4),
 'quaid': T('M50 14V6', 3.4) + F('M29 45Q25 15 50 13Q75 15 71 45Z') + F('M18 90L24 45H76L82 90Z') + F('M36 90V70Q38 57 50 51Q62 57 64 70V90Z', 4.4) + T('M50 60V90M43 66V90M57 66V90M37 76H63', 2.4) + T('M6 91H94', 5.6),
 'horloge': T('M50 15V5', 3.6) + F('M33 33Q34 17 50 13Q66 17 67 33Z') + F('M34 33H66V91H34Z') + T('M27 34H73M29 68H71', 5) + O(50, 50.5, 10.5, 4) + T('M50 44V51L55 53', 3.2) + P('M43 91V81Q44 75 50 73Q56 75 57 81V91Z') + T('M18 92H82', 5.6),
 'gurdwara': deux(F('M13 55V44Q14 34 21 31Q28 34 29 44V55Z', 4.4) + T('M21 31V24', 3.2)) + T('M50 19V7', 3.4) + O(50, 8.5, 3.4, 2.6) + F('M35 48Q28 28 50 18Q72 28 65 48Z') + F('M31 47H69V57H31Z', 4.6) + F('M13 57H87V91H13Z') + P('M21 91V75Q22 68 28 65Q34 68 35 75V91ZM43 91V75Q44 68 50 65Q56 68 57 75V91ZM65 91V75Q66 68 72 65Q78 68 79 75V91Z') + T('M5 92H95', 5.4),
 # trésors
 'roi': F('M8 93Q10 70 35 64H65Q90 70 92 93Z') + F('M31 36Q29 8 50 7T69 36L67 54Q60 72 50 72T33 54Z') + T('M32 25H68', 3.6) + D(50, 25, 5.6) + d_(50, 25, 2.4) + T('M38 37Q42 40 46 37M54 37Q58 40 62 37', 3.6) + T('M50 36V46L46.5 47', 3) + T('M43 53H57', 3.6) + T('M38 56L41 65M45 60L46 69M55 60L54 69M62 56L59 65', 2.8) + T('M35 66Q42 84 62 92', 3.6) + tas(*[D(x + a, y + b, 2.1) for x, y in [(22, 82), (39, 88), (72, 75)] for a, b in [(0, -2.6), (-2.5, 1.5), (2.5, 1.5)]]),
 'sceau': F('M9 9H91V91H9Z') + T('M20 20V31M28 20L35 31M35 20L28 31M43 20V31M49 20V31M56 25.500H64M60 20V31', 3) + P('M20 53Q40 45 56 49L62 40Q68 35 73 37L85 46L83 51L72 50Q70 56 66 62V83H61V67L58 64H37V83H32V67L29 64V83H24V64Q18 61 20 53Z') + P('M50 64H55V83H50Z') + T('M71 38Q74 26 84 17', 4) + T('M65 38L62 32', 3) + T('M21 54Q14 64 17 76', 3) + T('M80 62V83M74 62H86M75 69H85', 3),
 'markhor': deux(corne() + F('M40 51L19 52Q24 64 40 61Z', 4.6)) + T('M45 78L42 92M50 80V97M55 78L58 92', 3.8) + F('M39 47Q50 39 61 47L57 70Q50 84 43 70Z') + D(45, 57, 2.6) + D(55, 57, 2.6) + T('M47 71H53', 3.2),
 'grue': T('M45 64V93M57 64V93M39 94H49M51 94H61', 3.8) + F('M27 50Q40 34 60 44Q78 54 94 78Q70 70 48 66Q26 64 27 50Z') + T('M44 50Q58 50 72 62', 3.2) + T('M29 49Q14 36 23 21Q29 12 38 16', 6.4) + D(36, 16.5, 6) + P('M39 12L58 18L39 21Z') + T('M31 19Q21 25 13 21', 3.2),
 'talwar': tourne(F('M34 44Q66 44 97 22Q84 58 34 57Z') + T('M40 50Q64 51 82 38', 2.6) + F('M29 36H35V65H29Z', 4.6) + F('M14 45H29V56H14Z', 4.6) + F('M8 36Q14 36 14 50.500T8 65Q3 60 3 50.500T8 36Z', 4.6), -28),
 'billet': F('M6 26H94V74H6Z') + T('M14 34H22M14 66H22M78 34H86M78 66H86', 3.4) + O(50, 50, 16, 3.4) + [('+', croissant(48.5, 51.5, 9.5))] + D(24, 50, 3) + D(76, 50, 3),
 'fanions': F('M9 27L35 36L19 68Z', 4.8) + F('M91 27L65 36L81 68Z', 4.8) + F('M37 38H63V82L50 71L37 82Z', 4.8) + [('+', croissant(49, 53, 9))] + T('M3 21Q50 54 97 21', 4.4),
 'noori': P('M8 18Q8 8 18 8H82Q92 8 92 18V82Q92 92 82 92H18Q8 92 8 82Z') + mot('نوری', 50, 50, 70),
 'jezail': T('M34 46L97 24', 5) + F('M5 82Q14 78 17 64Q20 48 38 42L62 35L64 43L42 51Q32 56 29 70Q26 82 12 90Z') + T('M43 52Q43 62 52 60Q56 56 54 49', 3.4) + T('M44 40L42 32L49 30', 4) + T('M72 28L74 37M83 24L85 33', 3.4) + D(18, 76, 2.6),
 'fusil': T('M60 40L74 35Q86 31 84 19Q83 10 92 7', 5) + F('M5 84L8 64L24 58L36 46L68 34L71 43L45 53L37 63L25 68L13 88Z') + T('M43 55Q44 65 53 62Q56 58 54 51', 3.4) + T('M44 42L41 33', 4) + D(40, 31, 3.4) + T('M57 38L60 47', 3),
}

def noms(app):
    """L'ordre des signes, lu dans le catalogue du jeu."""
    return re.search(r"MAISON = '([^']+)'", open(os.path.join(app, 'js', 'catalogue.js'), encoding='utf8').read())[1].split()

def forme(nom):
    s = Polygon()
    for signe, g in DESSINS[nom]: s = s.union(g) if signe == '+' else s.difference(g)
    a, b, e, f = s.bounds; k = min(1.12, 90 / (e - a), 90 / (f - b))       # chaque dessin remplit son carré
    s = affinity.translate(affinity.scale(s, k, k, origin=((a + e) / 2, (b + f) / 2)), 50 - (a + e) / 2, 50 - (b + f) / 2)
    s = s.simplify(0.07).buffer(0)
    return [g for g in (s.geoms if isinstance(s, MultiPolygon) else [s]) if g.area > 0.6]

def chemin(nom):
    return ''.join('M' + 'L'.join(f'{x:.1f} {y:.1f}' for x, y in c.coords[:-1]) + 'Z' for g in forme(nom) for c in [g.exterior, *g.interiors])

def glyphe(formes, echelle, gauche, haut):
    """Un glyphe TrueType : contours dans un sens, trous dans l'autre."""
    stylo = TTGlyphPen(None)
    for g in formes:
        for c, trou in [(g.exterior, False), *[(i, True) for i in g.interiors]]:
            pts = [(round(gauche + x * echelle), round(haut - y * echelle)) for x, y in c.coords[:-1]]
            aire = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(pts, pts[1:] + pts[:1]))
            if (aire > 0) != trou: pts = pts[::-1]
            pts = [q for k, q in enumerate(pts) if q != pts[k - 1]]
            if len(pts) < 3: continue
            stylo.moveTo(pts[0]); [stylo.lineTo(q) for q in pts[1:]]; stylo.closePath()
    return stylo.glyph()

if __name__ == '__main__':
    import sys
    liste, n = list(DESSINS), 10
    cases = ''.join(f'<g transform="translate({(k % n) * 118 + 9},{(k // n) * 138 + 9})"><rect width="100" height="100" fill="#f4f0e2"/><path d="{chemin(x)}"/><text x="50" y="117" text-anchor="middle" font-size="14" font-family="sans-serif">{x}</text></g>' for k, x in enumerate(liste))
    sortie = sys.argv[1] if len(sys.argv) > 1 else 'pictos.svg'
    open(sortie, 'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {n * 118} {-(-len(liste) // n) * 138}"><rect width="100%" height="100%" fill="#fff"/>{cases}</svg>')
    print(len(liste), 'dessins →', sortie)
