# Vitrine Forumactif — V2027

Dossier de développement de la nouvelle Vitrine (direction artistique Olympe, validée sur Xoumi).

## Structure

- `index.html` : point d'entrée de développement, provisoire.
- `css/vitrine.css` et `js/vitrine.js` : présentation et moteur, à intégrer depuis la maquette validée.
- `data/forums.json` : référentiel des fiches publiables, import des 18 fiches à réaliser.
- `data/categories.json` : 15 catégories historiques (codes stables).
- `assets/images/` : illustrations de l'interface Olympe.
- `assets/captures/` : uniquement les captures publiques validées.
- `scripts/` : futurs outils de validation, contrôle des adresses et captures.
- `reports/` : éventuels rapports techniques non sensibles. Les rapports privés, brouillons et signalements ne doivent jamais être déposés ici.

## Développement

Maquette de référence : https://xoumi.forumactif.com/h3-vitrine-forumactif-maquette-v2027

La branche `vitrine-v2027` constitue un espace de préparation. Aucun workflow automatisé, déploiement, ni modification du FdF n'est engagé par ce dossier. Les trois fichiers historiques à la racine restent inchangés.

Le référentiel `forums.json` est volontairement vide à cette étape. Conserver les identifiants historiques (y compris les espaces et la casse) pour préserver les favoris personnels. Ne pas inventer d'adresses natives ou de données manquantes : utiliser une valeur nulle jusqu'à vérification.

Les workflows ultérieurs seront installés à la racine du dépôt sous `.github/workflows/`, après validation. Aucun jeton ni donnée privée dans ce dépôt public.
