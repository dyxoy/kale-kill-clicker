"""Quels gestes viennent de quelle capture CMU : (fichier, première image, dernière image à 30/s, options).
   boucle : cherche le cycle dans l'intervalle ; place : garde l'acteur sur place ; miroir : échange gauche et droite."""
B = dict(boucle=True); P = dict(place=True); BP = dict(boucle=True, place=True)
PAQUETS = {
  'gestes': {
    'marche': ('08_01', 2, 69, B), 'marche-lente': ('105_10', 166, 330, B), 'marche-lourde': ('105_24', 400, 800, B), 'pas-cadence': ('105_19', 99, 247, B),
    'guet': ('105_18', 221, 442, B), 'pas-de-loup': ('77_29', 110, 276, B), 'course': ('02_03', 0, 43, B), 'charge': ('16_35', 0, 40, B), 'blesse': ('105_26', 109, 300, B),
    'releve-ventre': ('77_16', 40, 125), 'releve-dos': ('114_02', 150, 320), 'ramper': ('111_03', 130, 290, B), 'ramasser': ('26_10', 20, 125), 'soulever': ('115_06', 5, 62),
    'boire': ('13_09', 20, 110), 'lancer': ('143_20', 85, 135), 'lancer2': ('141_11', 60, 110), 'tirer': ('18_03', 18, 110), 'accroupi': ('77_09', 36, 90), 'debout': ('77_09', 88, 125),
    'pousser': ('82_06', 48, 246, B), 'penche': ('82_06', 12, 56), 'assis': ('13_01', 88, 215), 'signe': ('13_26', 0, 80), 'marteau': ('62_07', 58, 205, BP), 'autour': ('77_01', 100, 270),
  },
  'combat': {
    'garde': ('02_09', 0, 26, BP), 'taille': ('02_09', 26, 70), 'haut': ('02_09', 70, 112), 'fendre': ('02_09', 130, 180), 'fendre2': ('02_09', 200, 236), 'revers': ('02_08', 4, 44), 'double': ('02_08', 52, 112), 'fente': ('02_08', 116, 188), 'fente-basse': ('02_08', 198, 272), 'moulinet': ('02_07', 40, 300, dict(miroir=True)),
    'poing': ('113_13', 40, 76), 'poing2': ('113_13', 144, 186), 'pied': ('113_13', 228, 272), 'pied-devant': ('135_04', 130, 172), 'roulade': ('127_23', 0, 66), 'tapis': ('90_18', 8, 60), 'chute': ('90_16', 60, 125), 'esquive': ('77_09', 36, 64),
    'tournant': ('88_04', 0, 120),
  },
  'vie': {
    'repos': ('86_02', 742, 792, BP), 'attend': ('40_10', 0, 260, BP), 'repos2': ('142_01', 5, 60, BP), 'raconte': ('19_08', 20, 505, BP), 'parle': ('80_14', 50, 395, BP), 'bebe': ('79_89', 28, 190, BP), 'triste': ('79_71', 30, 235, BP), 'pleure': ('80_45', 50, 375, BP),
    'joie': ('79_69', 34, 172, BP), 'joie2': ('80_43', 25, 205, BP), 'tambour': ('80_13', 40, 215, BP), 'caisse': ('79_25', 23, 134), 'dessine': ('79_31', 28, 118, BP), 'rame': ('79_95', 40, 200, BP), 'froid': ('80_41', 60, 235, BP),
    'poignee': ('80_73', 8, 72), 'assis-sol': ('82_05', 200, 380, BP), 'the': ('79_41', 45, 235, BP), 'creuse': ('79_04', 30, 200, BP), 'porte': ('113_26', 60, 300, B), 'echelle': ('13_33', 20, 200), 'nage': ('79_02', 30, 200, BP), 'panique': ('79_73', 24, 180, BP),
  }
}
