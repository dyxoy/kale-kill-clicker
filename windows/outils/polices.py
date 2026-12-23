#!/usr/bin/env python3
"""Fabrique app/polices/ : polices libres (SIL OFL) réduites aux signes utilisés par le jeu.

    npm install --prefix DOSSIER @fontsource/{lalezar,amiri,noto-nastaliq-urdu,noto-emoji} @fontsource-variable/cairo
    pip install fonttools brotli shapely uharfbuzz
    python3 outils/polices.py DOSSIER/node_modules
"""
import glob, os, re, shutil, sys
from fontTools import subset
from fontTools.merge import Merger
from fontTools.ttLib import TTFont
import pictos

SRC = sys.argv[1]
ICI = os.path.dirname(os.path.abspath(__file__))
APP = os.path.join(ICI, '..', 'app')
OUT = os.path.join(APP, 'polices')
os.makedirs(OUT, exist_ok=True)

textes = ''.join(open(f, encoding='utf8').read() for f in glob.glob(APP + '/**/*.js', recursive=True) + [APP + '/index.html'] if os.path.exists(f))

def copier(chemin, nom):
    shutil.copy(os.path.join(SRC, chemin), os.path.join(OUT, nom))


# Lalezar : tous les chiffres à la même largeur, pour que le compteur ne tremble pas
police = TTFont(os.path.join(SRC, '@fontsource/lalezar/files/lalezar-latin-400-normal.woff2'))
glyphes, largeurs, table = police['glyf'], police['hmtx'], police.getBestCmap()
for c in '0123456789':
    g = table[ord(c)]; l, bord = largeurs[g]; ecart = (556 - l) // 2
    glyphes[g].coordinates.translate((ecart, 0)); glyphes[g].recalcBounds(glyphes); largeurs[g] = (556, bord + ecart)
police.flavor = 'woff2'; police.save(os.path.join(OUT, 'lalezar.woff2'))
copier('@fontsource-variable/cairo/files/cairo-latin-wght-normal.woff2', 'cairo.woff2')
copier('@fontsource/amiri/files/amiri-latin-400-normal.woff2', 'amiri.woff2')
copier('@fontsource/amiri/files/amiri-latin-400-italic.woff2', 'amiri-italique.woff2')
copier('@fontsource/amiri/files/amiri-latin-700-normal.woff2', 'amiri-gras.woff2')

def reduire(source, points, sortie, **options):
    o = subset.Options()
    o.layout_features = ['*']; o.flavor = 'woff2'; o.hinting = False; o.notdef_outline = True
    for k, v in options.items(): setattr(o, k, v)
    police = subset.load_font(source, o)
    s = subset.Subsetter(o); s.populate(unicodes=points); s.subset(police)
    subset.save_font(police, sortie, o)

# Ourdou : uniquement les lettres qui servent
ourdou = {ord(c) for c in textes if 0x600 <= ord(c) <= 0x6ff or 0xfb50 <= ord(c) <= 0xfdff} | {0x20, 0x200c}
reduire(os.path.join(SRC, '@fontsource/noto-nastaliq-urdu/files/noto-nastaliq-urdu-arabic-700-normal.woff2'), ourdou, os.path.join(OUT, 'nastaliq.woff2'))

# Pictogrammes : Noto Emoji est livrée en morceaux, on garde nos signes et on les recolle
signes = {ord(c) for c in textes if ord(c) >= 0x2300 and not 0x3000 <= ord(c) <= 0x9fff and not 0xfb00 <= ord(c) <= 0xffff and not 0x1f1e6 <= ord(c) <= 0x1f1ff}
morceaux, trouves = [], set()
tmp = os.path.join(OUT, '_tmp'); os.makedirs(tmp, exist_ok=True)
for f in sorted(glob.glob(os.path.join(SRC, '@fontsource/noto-emoji/files/noto-emoji-*-500-normal.woff2'))):
    ici = (set(TTFont(f).getBestCmap()) & signes) - trouves
    if not ici: continue
    trouves |= ici
    m = os.path.join(tmp, f'{len(morceaux)}.ttf')
    reduire(f, ici, m, flavor=None, layout_features=[], drop_tables=['GSUB', 'GPOS', 'GDEF', 'DSIG', 'STAT', 'vhea', 'vmtx'])
    morceaux.append(m)
police = Merger().merge(morceaux)
# … puis on ajoute les signes dessinés pour le jeu
police['post'].formatType = 3
maison = pictos.noms(APP); ordre = police.getGlyphOrder() + ['maison.' + n for n in maison]
for k, nom in enumerate(maison):
    g = pictos.glyphe(pictos.forme(nom), 23.6, 1300 - 50 * 23.6, 700 + 50 * 23.6)
    police['glyf'].glyphs['maison.' + nom] = g; g.recalcBounds(police['glyf'])
    police['hmtx'].metrics['maison.' + nom] = (2600, g.xMin)
    for t in police['cmap'].tables: t.cmap[0xE000 + k] = 'maison.' + nom
police.setGlyphOrder(ordre); police['glyf'].glyphOrder = ordre; police['maxp'].numGlyphs = len(ordre)
police.flavor = 'woff2'
police.save(os.path.join(OUT, 'pictos.woff2'))
shutil.rmtree(tmp)
manque = {c for c in signes if c not in trouves and c > 0x2600}
print(len(trouves), 'pictogrammes et', len(maison), 'dessinés ici ;', 'manquants :', ' '.join(f'{chr(c)} {c:x}' for c in sorted(manque)) or 'aucun')

with open(os.path.join(OUT, 'LICENCES.txt'), 'w', encoding='utf8') as f:
    f.write("Polices du jeu, toutes sous licence SIL Open Font License 1.1.\nCertaines sont réduites aux signes utilisés, et les chiffres de Lalezar ont été mis à la même largeur (outils/polices.py).\n\n")
    for titre, dossier in [('Lalezar', '@fontsource/lalezar'), ('Cairo', '@fontsource-variable/cairo'), ('Amiri', '@fontsource/amiri'), ('Noto Nastaliq Urdu', '@fontsource/noto-nastaliq-urdu'), ('Noto Emoji', '@fontsource/noto-emoji')]:
        f.write(f"===== {titre} =====\n" + open(os.path.join(SRC, dossier, 'LICENSE'), encoding='utf8').read().strip() + "\n\n")
for f in sorted(os.listdir(OUT)): print(f'{os.path.getsize(os.path.join(OUT, f)):>8}', f)
