# Déjà bu

Carnet de dégustation personnel : scanne une bouteille, et sache tout de suite si tu l'as aimée.

Étape 1 du projet : une application web installée sur l'écran d'accueil de l'iPhone.

- Ouverture directe sur le scan du code-barres.
- Verdict en un tap : Aimé, Correct, Pas aimé, À essayer.
- Produit inconnu : photo de l'étiquette, nom confirmé (mots lus sur la photo, sur le téléphone), puis verdict.
- Listes, recherche par nom, mode rafale, ajout de mémoire, export et import.
- Hors ligne, sans compte. Rien n'est envoyé à un serveur : le site sert seulement les fichiers de l'appli, le carnet reste dans le téléphone (IndexedDB).

## Fichiers

| Fichier | Rôle |
|---|---|
| `index.html`, `app.css` | La page et son allure |
| `app.js` | L'appli : écrans, verdicts, carnet, export |
| `db.js` | Le stockage local (IndexedDB) |
| `scanner.js` | La caméra et la lecture des codes (zxing-wasm) |
| `ocr.js` | La lecture de l'étiquette (Tesseract, langue française) |
| `sw.js` | Le service worker : l'appli marche hors ligne |
| `vendor/` | Les librairies, copiées ici pour ne rien charger d'ailleurs |

## Publier une nouvelle version

Monter le numéro de `VERSION` dans `app.js` et dans `sw.js` (les deux), puis pousser sur `main`. Les téléphones prennent la nouvelle version à la prochaine ouverture.

## Librairies

- [zxing-wasm](https://github.com/Sec-ant/zxing-wasm) 3.1.9 (MIT)
- [Tesseract.js](https://github.com/naptha/tesseract.js) 7.0.0 (Apache 2.0), données de langue française `4.0.0_best_int`
