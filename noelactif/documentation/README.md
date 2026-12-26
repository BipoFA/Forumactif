# Inventaire et maintenance

Migration du 26 décembre 2026. Référence historique avant migration : `9b5e16cfee2f3d4726c38482c23c4f208d950ae2`.

- 7 PNG originaux actifs ou conservés pour les fallbacks.
- 12 WebP optimisés desktop/mobile.
- 18 illustrations obsolètes ou héritées archivées, pas effacées.
- 6 captures source de pages publiques, 9 fichiers d'origine du dépôt répartis par année ou usage.

## Compatibilité
Les scripts des éditions encore liés depuis Forumactif restent à la racine : `noelactif2022.css`, `noelactif2022.js`, `noelactif2026.js`, `noelactif2026_xoumi.js`, `noelactif2027.js`, `Ateliernoelv1.js`, ainsi que les ressources génériques non exclusives à Noëlactif. Les copies classées sont des sauvegardes ; maintenir la compatibilité des URL avant toute future restauration. Les chemins figés par commit restent disponibles dans l'historique.

Aucune modification des pages FdF. Les ressources externes non sauvegardées sont recensées dans le manifeste ; aucune tentative de sauvegarder les contenus privés ou des données de jeu réelles.

## Déploiement Xoumi vérifié
- Page HTML h2 : source canonique index.html, balise script adaptée à `/42544.js?v=20261226-03` (feuille Forumactif native, et non CDN tiers).
- Les chemins actifs et obsolètes du Chemin utilisent désormais les fichiers classés au commit `149d6fd524b4f271f1bd5e370d1476b369bd0337`.
- Validation navigateur : 9/9 chalets ; 8/8 récits historiques ; 3/3 scènes WebP ; halo Accessibilité identique à Neige au survol et focus ; panneau opérationnel ; neige désactivée/réactivée.
- Anciennes ressources graphiques retirées de la racine et ancien dossier réduit à une redirection et une notice. Git garde l'intégralité historique.
- Les sources d'édition présentes à la racine mais non utilisées comme scripts (2022, projets 2025/2026) sont classées dans les dossiers annuels. Les URL historiques des JS/CSS sont préservées.
- 13 illustrations Servimg sauvegardées en copie binaire dans une archive ZIP distincte (Noelactif-illustrations-historiques-2026-12-26.zip, hors dépôt) ; voir `servimg-archives.json` pour les URL, années, octets et empreintes SHA-256. Les références aux images externes restent inchangées, notamment dans les jeux et récits publics.
- Le code 2026 classé est une sauvegarde du script racine à la révision `b08c421212675f5e8a22a515a047537055ba8c24`, qui inclut la clôture des soldes. Les travaux 2026 concomitants peuvent faire évoluer la racine ; les copies classées restent des snapshots de préservation. Aucun changement de logique du jeu dans cette migration.
