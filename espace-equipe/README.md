# Espace équipe Forumactif

Phase de migration, version 0.1.0. Les scripts sont hébergés sur GitHub Pages ; l'exécution doit être initiée par un JavaScript Forumactif réservé aux administrateurs et modérateurs. Aucun forum n'a été basculé à cette version.

- `loader.js` : chargement par page et module ; le forum doit fournir une configuration explicite.
  Le bloc `BEGIN INLINE MP` / `END INLINE MP` embarque une copie exacte de `js/mp-followup-bipo.js` pour l'initialisation anticipée de la messagerie ; mettre à jour les deux en même temps. Le module autonome est conservé pour compatibilité.
- `config.js` : paramètres publics non sensibles.
- `js/` : interface et trames, interventions, diagnostic et suggestions (neuf modules).
- `html/` : structures des trois anciennes pages et conteneur unique à installer.
- `css/` : destiné à l'extraction ultérieure des styles communs.

Le chargeur utilise la page unique du forum et ses paramètres `faTeamTool=diagnostic` / `faTeamTool=suggestions` dans les cadres du tableau de bord. Le registre de trames, l'identité des membres, les formulaires de modération et leurs données demeurent sur Forumactif. Les paramètres privés sont fournis sur le forum, jamais dans ce dépôt public.

## Étapes avant mise en production

1. Vérifier la publication sur GitHub Pages et le chargement dans une page de test Xoumi.
2. Configurer localement `window.FATeamConfig` (hubPath, enabled, interventionsEnabled, registre et destinations selon l'environnement).
3. Vérifier les droits avec un compte administrateur, un compte modérateur et un membre ordinaire, puis le chargement des trois outils et le menu.
4. Ne basculer le FdF qu'après validation de l'équipe. Les fonctionnalités de modération réservées à Xoumi restent limitées à Xoumi jusqu'à validation spécifique.
