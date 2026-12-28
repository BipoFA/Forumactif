# vitrine Forumactif — V2027

Nouvelle vitrine : direction artistique Olympe (maquette validée sur Xoumi).
Branche de développement `vitrine-v2027`, sans modification de `main`.

## Arborescence

- `index.html` : structure Olympe, interface et accessibilité ; les fiches sont rendues dynamiquement.
- `css/vitrine.css` : quatre blocs CSS de la maquette, repris dans leur ordre d'origine.
- `js/vitrine.js` : fonctions de la maquette et chargement du JSON relatif au fichier JavaScript.
- `data/forums.json` : 18 fiches importées, schéma versionné ; seul le statut `published` est rendu.
- `data/categories.json` : les 15 catégories historiques et leurs codes stables.
- `assets/images/` : futures ressources propres à ce dossier.
- `assets/captures/` : uniquement les captures destinées à être publiées après validation.
- `scripts/` : future automatisation des contrôles.
- `reports/` : éventuels rapports techniques non sensibles.

Les illustrations Olympe utilisent les trois ressources existantes du dépôt : `assets/vitrine-2027/hero-net.webp`, `piliers-footer.webp` et `alcove-hd.webp`. Elles ne sont pas dupliquées. Les captures des fiches restent, pour l'instant, les URL Servimg de la maquette.

## Migration et données

Source : https://xoumi.forumactif.com/h3-vitrine-forumactif-maquette-v2027

Les 18 identifiants et la clé de stockage local `forumFavorites` sont conservés à l'identique. La migration reprend les informations présentes sur Xoumi (et non une fusion silencieuse avec l'ancienne vitrine du FdF). Les données non vérifiées — destination effective après redirection, date de dernière vérification, date de remplacement de capture, adresse native lorsqu'un domaine personnalisé est utilisé — restent nulles. Le domaine personnalisé est déduit de l'adresse de visite existante, à confirmer lors de l'audit des adresses.

Le formulaire de signalement utilise désormais le transport natif commun sur Xoumi ; celui du FdF reste désactivé. Le gabarit HTML est nettoyé des informations de session affichées sur Xoumi.

## Prévisualisation

Pour un test local, servir le dossier `vitrine/` via HTTP (par exemple `python3 -m http.server 8000` depuis ce dossier), puis ouvrir la page. La personnalisation liée à la session Forumactif ne pourra être confirmée que depuis une page Forumactif de test. L'intégration sur Xoumi nécessitera des URL de ressources accessibles ; ne pas pointer le FdF vers cette branche de développement.

Contrôles effectués : syntaxe JavaScript, JSON, 18 identifiants uniques, 15 catégories de référence, correspondance des codes de catégorie et des identifiants HTML utilisés par le moteur, absence de données de session dans le HTML. Le test dynamique et visuel sur Xoumi reste à effectuer ; le navigateur local n'a pas démarré.

## Sécurité et publication

Aucun workflow automatique ni déploiement n'est activé. Les trois fichiers historiques à la racine restent inchangés. Aucun jeton ni donnée privée dans ce dépôt public. Les rapports privés, brouillons et signalements devront rester dans un stockage privé distinct. La publication sur le FdF nécessitera validation préalable.

## Suggestions — étape 1

- `js/suggestions.js` : formulaire « Suggérer un forum », validation et transmission native sur Xoumi.
- `REGISTRE.md` : contrat V1 du registre unique et préconditions de sécurité.
- `tests/suggestions.test.cjs` : tests unitaires (`node tests/suggestions.test.cjs`).

Le contrôle des doublons se limite au catalogue public. Les permissions natives, les doublons en attente dans le registre privé et les envois réels restent à vérifier avant toute activation.

## Corrections des modales et de la navigation

Navigation intégrée, croix SVG et styles communs, focus discret sans contour supplémentaire. Le transport `js/registry.js` est activé uniquement sur Xoumi, avec confirmation native et refus explicite si le formulaire de réponse est inaccessible. Aucun changement de permissions ni mise en production FdF.
