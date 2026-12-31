# Arham Clicker

[![La bande-annonce d'Arham Clicker](medias/affiche.jpg)](https://github.com/dyxoy/kale-kill-clicker/raw/main/medias/arham-clicker-bande-annonce.mp4)

**[Voir la bande-annonce](https://github.com/dyxoy/kale-kill-clicker/raw/main/medias/arham-clicker-bande-annonce.mp4)** (2 min 53, 67 Mo) · **[Télécharger le jeu pour Windows 11](https://github.com/dyxoy/kale-kill-clicker/releases)** (`ARHAM-CLICKER.exe`, dans la version « Arham Clicker (Windows) »)

| | | |
|---|---|---|
| ![Kale à l'échiquier](medias/1-kale.jpg) | ![Arham brise son fusil](medias/2-pilier.jpg) | ![Les fils au poignet d'Arham](medias/3-fils.jpg) |
| ![L'aube au col](medias/4-col.jpg) | ![Kale fait danser Arham](medias/5-danse.jpg) | ![Le titre](medias/6-titre.jpg) |

Le détail du jeu Windows est [plus bas](#arham-clicker--version-windows-11). Œuvre de fiction. Voix créées avec elevenlabs.io, usage non commercial.

# KALE KILL CLICKER — version Android (APK)

Aucun logiciel à installer sur votre PC : GitHub construit l'APK pour vous, gratuitement.

1. Créez un compte gratuit sur https://github.com puis un nouveau dépôt (« New repository »), nommé par exemple `kale-kill-clicker`.
2. Dans le dépôt : « uploading an existing file », puis glissez TOUT le contenu de ce dossier
   (y compris les dossiers `.github`, `www`, `assets`) et cliquez « Commit changes ».
3. Onglet « Actions » : le travail « Construire l'APK » démarre seul (5 à 10 minutes).
   Sinon : « Construire l'APK » > « Run workflow ».
4. Quand il est vert, ouvrez-le et téléchargez « KALE-KILL-CLICKER-apk » (un zip contenant `KALE-KILL-CLICKER.apk`).

## Installer sur Android
Envoyez le .apk sur le téléphone, ouvrez-le et autorisez « Installer des applications inconnues » si Android le demande.
Android ou Play Protect peut afficher un avertissement : l'APK est de test (non signé pour le Play Store).

# Arham Clicker — version Windows 11

Le jeu Windows est une refonte complète, à part de l'APK ci-dessus : lever le drapeau pakistanais, ouvrir 30 ateliers,
réunir 21 000 objets, 10 500 améliorations et 37 907 succès, et suivre la légende d'Arham. Il n'y a rien à lire ni à chercher : un film d'ouverture au premier
lancement, puis trente films en trois dimensions, doublés en français, qui se lancent d'eux-mêmes quand on franchit un palier.
Trente-trois minutes en tout. Tout est dans le dossier `windows/`.

**Télécharger.** « Releases » > `ARHAM-CLICKER.exe`. Rien à installer : double-cliquez dessus.
Ensuite, le jeu se met à jour tout seul : il cherche la dernière sortie `windows-…` au lancement, la télécharge pendant que l'on joue,
vérifie son empreinte, et l'installe à la fermeture. Cela se coupe dans « Plus ».
L'exécutable n'est pas signé : si Windows SmartScreen l'avertit, cliquez « Informations complémentaires » > « Exécuter quand même ».
F11 met en plein écran. La partie s'enregistre toute seule ; l'onglet « Plus » donne un code pour l'emporter ailleurs.

**Jusqu'où compte le jeu.** L'argent s'arrêtait à 10^308 (la limite des nombres de JavaScript). Il va maintenant jusqu'à 10^308 254 715,
soit un million de fois plus de chiffres ; « Les nuits du col », après le musée complet, permettent d'y arriver en jouant.
`npm test` pousse le jeu jusque-là : opérations comparées à des entiers exacts, 200 000 gestes au hasard, partie jouée du premier clic au plafond.

**Construire.** Onglet « Actions » > « Construire le EXE Windows » (démarre seul à chaque envoi sur `main`).
Sur son PC, avec Node 22 : `cd windows`, `npm ci`, puis `npm start` pour jouer, `npm test` pour vérifier, `npm run build` pour l'exe.

**L'histoire.** Arham gagne ses batailles seul, et croit les choisir. Au-dessus de l'échiquier, un joueur que personne ne voit, Kale, l'avance
case après case : Arham est son cavalier blanc. Quand la pièce est prise, il pousse un pion jusqu'au bout du plateau.

**Les cinématiques.** Elles se jouent dans le jeu, sans connexion, et démarrent seules à leur palier ; l'onglet « Récit » sert à les revoir.
Les paliers sont dans `app/js/moteur.js` (`SEUILS_SOIREES`), leur déclenchement dans `app/js/cinema.js`. Quand le temps s'arrête, touchez
l'écran (ou Espace) pour porter le coup. Un scénario par film dans `app/cine/recits/` (00 est l'ouverture), et autour : `film.js` (temps,
caméra, coups, lumière), `mise.js` et `monde.js` (acteurs, foules, lieux), `kale.js` et `palais.js` (l'échiquier, les fils, le palais),
`escrime.js` et `rixe.js` (combats), `engins.js` et `convois.js` (camions, trains, avions, canons). `modeles/`, `textures/` et `sons/` sont
fabriqués par `outils/3d/` (Blender en Python) et `outils/son/`. `node outils/video/video.js 30 sortie.mp4` filme un chapitre
(il faut Playwright et ffmpeg).

**La bande-annonce.** 2 min 53, faite uniquement avec les cinématiques, sans une image de jeu. Tout est dans `outils/annonce/` : `montage.js`
(les plans, les répliques, les cartons, à l'image près), `partition.py` et `mixer.py` (la musique et le mixage), `cartons.js` (les titres),
`tourner.js` (tourne les plans en 1920 × 804 dans les vrais films du jeu ; effacer une image suffit pour la refaire) et `monter.py`
(assemble, sous-titre et encode). La vidéo est `medias/arham-clicker-bande-annonce.mp4`, avec des sous-titres français à activer dans le lecteur.

**Les voix.** Dix voix, 156 répliques. Le nom de Kale se prononce « Kal » ; aucune réplique ne le dit pour l'instant. Le texte est dans `outils/voix/scenario.txt` ; `monter.py` range les prises dans `app/cine/voix/` et
leurs durées dans `app/cine/dialogues.js`, puis `levres.py` y ajoute le mouvement des lèvres, son par son. Ce sont des voix de synthèse ElevenLabs, créées avec une formule gratuite : usage non commercial,
et leur nom doit rester au générique. Les sous-titres se coupent dans « Plus ».

**S'y retrouver.** `app/donnees/` contient les textes (objets, chronique, héritage), `app/js/` le jeu et ses dessins, sans aucune
bibliothèque ; seules les cinématiques en utilisent une, three.js. Dans `outils/` : `calibrer.js` refait les prix après un changement
d'objets, `polices.py` les polices, `pictos.py` les pictogrammes maison, `icone.js` l'icône.

Ceci est une œuvre de fiction : toute ressemblance avec des personnes existantes ou ayant existé serait purement fortuite.
Les polices sont libres (SIL OFL, voir `windows/app/polices/LICENCES.txt`). Les cinématiques partent
de MakeHuman, des matières d'ambientCG et de la base de mouvements de Carnegie Mellon, dessinées par three.js, avec des sons libres : tout est dans
`windows/app/cine/licences.js` et dans le jeu, « Plus » > « Générique et licences ».
