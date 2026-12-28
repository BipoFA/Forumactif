# Registre unique de la vitrine — contrat V1 (préparation)

Un sujet existant par environnement, commun aux suggestions, signalements et interventions de gestion. Aucun nouveau sujet. Les anciens messages de signalement restent inchangés. Aucun contenu privé n'est copié dans GitHub.

## Enregistrement de suggestion
Le formulaire crée en simulation un objet `{version:1,type:"VIT-SUG",id:"VIT-SUG-<UUID v4>",payload:{title,url,relation,reason}}`. Relation : founder, staff, member, visitor. Statut initial dérivé : nouvelle. L'auteur, l'heure de réception et l'identifiant du message proviendront impérativement du message natif Forumactif, pas du contenu fourni par le navigateur.

Transport à concevoir : marqueur de version + charge JSON UTF-8 encodée en base64url, strictement délimitée, avec limites de longueur ; encodage ≠ confidentialité. Le lecteur validera le schéma et traitera le contenu comme du texte, jamais du HTML exécutable. Les marqueurs VIT-SIG, VIT-REF, VIT-MAJ, VIT-DEC, VIT-ARC sont réservés pour de futurs contrats, non encore implémentés. Les anciens signalements (texte « Signalement pour le forum : ») nécessitent un lecteur de compatibilité séparé ; aucune migration destructive.

## Préconditions au transport réel
- Vérifier lecture interdite au membre ordinaire et à l'invité, mais publication native effectivement autorisée au membre connecté ; ne jamais contourner un refus natif.
- Vérifier qu'un membre ne peut pas usurper un auteur de décision ni modifier les messages des collègues. Les types de gestion seront admis uniquement si l'auteur natif est autorisé ; aucun marqueur de contenu ne constitue une preuve de rôle. Prévoir le traitement des modifications de ses propres messages, la pagination et le fractionnement de sujets.
- Tester la confirmation native d'une réponse (un HTTP 200 ne prouve pas l'enregistrement), les doubles clics, les doublons en attente côté privé et les erreurs réseau ; ne pas relancer automatiquement une publication indéterminée.
- Vérifier l'appartenance au réseau Forumactif lors de l'instruction, y compris les domaines personnalisés. Détection locale des doublons publics seulement ; aucun appel au registre privé depuis la vitrine publique.
- L'accès initial du gestionnaire doit être réservé au compte désigné par l'utilisateur, sans confondre masquage JavaScript et permissions natives. Aucun secret client dans GitHub.
- Si la combinaison lecture interdite/publication autorisée ne fonctionne pas nativement, arrêter le déploiement et décider d'un canal de transmission autorisé.

## Tests
`node tests/suggestions.test.cjs` : validation, URL, doublons connus, contrat V1. La simulation ne fait aucun POST et ne conserve ni ne transmet le texte de la suggestion. Le registre n'a pas été modifié.

## Interface définitive — transmission native

Les deux modales ont leur libellé définitif. Le transport commun `js/registry.js` ouvre le formulaire de réponse natif et ne transmet que ses champs d'authentification nécessaires, le message versionné et le bouton de publication. Il ne contourne pas les permissions. Aucun succès sans confirmation native positive et lien vers le message du sujet attendu. Les résultats incertains ne sont pas renvoyés automatiquement ; les doublons d'une même charge sont bloqués pendant la session de page.
Le transport est autorisé sur Xoumi seulement ; le FdF reste désactivé jusqu'à la validation des droits pour les membres ordinaires. Aucun changement de permission.
