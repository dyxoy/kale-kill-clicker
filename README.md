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
réunir 10 500 objets et 21 947 succès, et lire les 30 chapitres de la légende d'Arham. Tout est dans le dossier `windows/`.

**Télécharger.** « Releases » > `ARHAM-CLICKER.exe`. Rien à installer : double-cliquez dessus.
L'exécutable n'est pas signé : si Windows SmartScreen l'avertit, cliquez « Informations complémentaires » > « Exécuter quand même ».
F11 met en plein écran. La partie s'enregistre toute seule ; l'onglet « Plus » donne un code pour l'emporter ailleurs.

**Jusqu'où compte le jeu.** L'argent s'arrêtait à 10^308 (la limite des nombres de JavaScript). Il va maintenant jusqu'à 10^30 825 471,
soit cent mille fois plus de chiffres ; « Les nuits du col », après le musée complet, permettent d'y arriver en jouant.
`npm test` pousse le jeu jusque-là : opérations comparées à des entiers exacts, 200 000 gestes au hasard, partie jouée du premier clic au plafond.

**Construire.** Onglet « Actions » > « Construire le EXE Windows » (démarre seul à chaque envoi sur `main`).
Sur son PC, avec Node 22 : `cd windows`, `npm ci`, puis `npm start` pour jouer, `npm test` pour vérifier, `npm run build` pour l'exe.

**S'y retrouver.** `app/donnees/` contient les textes (objets, chronique, héritage), `app/js/` le jeu et ses dessins, sans aucune
image ni bibliothèque. Dans `outils/` : `calibrer.js` refait les prix après un changement d'objets, `polices.py` les polices,
`pictos.py` les pictogrammes maison, `icone.js` l'icône.

Arham est un personnage de fiction. Les polices sont libres (SIL OFL, voir `windows/app/polices/LICENCES.txt`).
