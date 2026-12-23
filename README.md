# Déjà bu

Carnet de dégustation personnel : scanne une bouteille, et sache tout de suite si tu l'as aimée.

Étape 1 du projet : une application web installée sur l'écran d'accueil de l'iPhone.

- Ouverture directe sur le scan du code-barres.
- Verdict en un tap : Aimé, Correct, Pas aimé. Le verdict ne range rien : il dit ce que tu en as pensé.
- Description (IA) cherchée sur le web (producteur, SAQ, critiques), résumée et sourcée, comme Service et garde.
- Accords (IA) hybrides : ce que suggèrent le producteur et la SAQ pour ce vin, adapté aux plats d'ici et complété par Claude; les lignes sourcées portent un numéro.
- Lecture de l'étiquette par Claude (avec la clé) : nom, producteur, millésime et couleur remplis à partir de la photo. Sinon, lecture locale des mots de l'étiquette.
- Couleur du vin (Rouge, Blanc, Rosé, Bulles) au formulaire et sur la fiche.
- Fiche automatique (avec la clé) : après l'ajout, Claude cherche avec le modèle choisi (Sonnet par défaut) la dégustation et les accords (3 recherches au plus), puis la carafe et la garde (4 au plus), avec sources. Le coût moyen réel par modèle s'affiche dans Réglages.
- Année : visible sur le formulaire. Si Claude ne la lit pas, l'appli la demande une fois avant de lancer la recherche; si elle change après coup, elle propose de refaire la recherche.
- Reçu de la SAQ en photo : les bouteilles du reçu entrent au cellier d'un coup. L'année de chaque vin s'écrit à côté (facultatif).
- Du reçu au code-barres : au premier scan d'une bouteille entrée par un reçu, Claude (Haiku) la reconnaît dans la liste malgré le nom abrégé; on confirme d'un toucher et le code-barres y reste attaché. Sans clé, l'appli propose les noms ressemblants. Deux fiches du même vin se fusionnent depuis la fiche.
- « Voir sur SAQ.com » : un simple lien qui retrouve la bouteille par son code-barres ou son code SAQ.
- « Ça va avec mon plat? » et impressions dictées remises au propre.
- Avis dicté : un bouton micro (reconnaissance vocale de Safari, ou le micro du clavier en secours); Claude met le texte au propre et propose l'avis, confirmé d'un toucher.
- Mon goût : portrait de goût brossé par Claude (dès 10 vins avec avis), chasse à mes préférences en succursale, et partage du goût par lien (portrait et noms des vins aimés et pas aimés seulement).
- Accueil avec un gros bouton « Scanner une bouteille » (la caméra ne s'ouvre plus d'elle-même). « Mes vins » montre tout, avec des filtres (Aimés, Correct, Pas aimés, Pas encore goûtés, À trouver); « Voir mon cellier » en bas montre les bouteilles à la maison (jamais goûtées et déjà goûtées). À trouver : tes envies, jamais une bouteille que tu as.
- Avec la clé Claude, l'image prise au scan sert à reconnaître la bouteille : souvent, plus de photo à prendre. « J'en ouvre une » retire une bouteille du cellier et demande le verdict si elle n'avait jamais été goûtée.
- Produit inconnu : photo de l'étiquette, nom confirmé (mots lus sur la photo, sur le téléphone), puis verdict.
- Listes, recherche par nom, mode rafale, ajout de mémoire, export et import.
- Hors ligne, sans compte. Rien n'est envoyé à un serveur : le site sert seulement les fichiers de l'appli, le carnet reste dans le téléphone (IndexedDB).
- v0.2 : description proposée par l'IA, à la demande, avec la clé de l'API Claude de l'utilisateur, gardée dans son téléphone. Seuls le nom, le producteur, le millésime, la catégorie et la photo de l'étiquette sont envoyés à Claude.

## Fichiers

| Fichier | Rôle |
|---|---|
| `index.html`, `app.css` | La page et son allure |
| `app.js` | L'appli : écrans, verdicts, carnet, export |
| `db.js` | Le stockage local (IndexedDB) |
| `scanner.js` | La caméra et la lecture des codes (zxing-wasm) |
| `ocr.js` | La lecture de l'étiquette (Tesseract, langue française) |
| `ia.js` | La description proposée par Claude (API, à la demande) |
| `sw.js` | Le service worker : l'appli marche hors ligne |
| `vendor/` | Les librairies, copiées ici pour ne rien charger d'ailleurs |

## Publier une nouvelle version

Monter le numéro de `VERSION` dans `app.js` et dans `sw.js` (les deux), puis pousser sur `main`. Les téléphones prennent la nouvelle version à la prochaine ouverture.

## Librairies

- [zxing-wasm](https://github.com/Sec-ant/zxing-wasm) 3.1.9 (MIT)
- [Tesseract.js](https://github.com/naptha/tesseract.js) 7.0.0 (Apache 2.0), données de langue française `4.0.0_best_int`
