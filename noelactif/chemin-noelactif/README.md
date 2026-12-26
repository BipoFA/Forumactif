# Le Chemin de Noëlactif

Maquette de référence : [Xoumi](https://xoumi.forumactif.com/h2-le-chemin-de-noelactif-maquette). Aucun déploiement FdF prévu avant le futur Bingo.

- `index.html` : structure, styles, récits et chalets.
- `chemin-noelactif.js` : moteur séparé, sans changement fonctionnel lors de la migration.
- `images/optimisees/` : WebP desktop et mobile (12).
- `images/originaux/` : PNG originaux et fallbacks (7).

Révision du 26/12/2026 : halo lumineux Accessibilité au survol et au focus clavier, même style que les autres commandes. Tous les chemins du Chemin pointent sur le patrimoine organisé ; les assets sont figés au commit `149d6fd524b4f271f1bd5e370d1476b369bd0337` afin de préserver l'intégrité et le cache. Sur Xoumi, adapter la balise script à la version publiée du JS. Garder les anciennes versions dans `../archives/`.
