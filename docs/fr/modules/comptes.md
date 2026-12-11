# Gestion des comptes

Le registre regroupe les comptes accessibles au profil connecté. Le formulaire combine la recherche, le statut, le type et la devise. Le bouton **Appliquer** exécute la recherche et revient à la première page. Le tri par solde groupe les comptes par devise avant de comparer leurs montants. Le retour depuis une fiche conserve les filtres et la page du registre.

## Parcours de démonstration

1. Connectez-vous comme **Manager d’agence** ou **Admin backoffice** avec des identifiants fictifs. Ouvrez **Comptes**.
2. Recherchez une référence, un titulaire ou un IBAN. Pour vérifier le filtre, saisissez `ACC-0001`, choisissez **Actif** et appliquez.
3. Sur la fiche, le solde, le statut et les dernières opérations autorisées sont visibles. L’IBAN est masqué par défaut. Utilisez **Afficher l’IBAN** pour le voir ou le copier.
4. Cliquez sur **Suspendre le compte**, choisissez le motif et confirmez. La fiche affiche le statut confirmé. L’action **Réactiver le compte** devient disponible. Un profil de lecture ne dispose pas de ces commandes.
5. Pour tester une ouverture, revenez au registre, sélectionnez **Ouvrir un compte** et choisissez un titulaire fictif, un type et une devise. Le compte démarre à zéro. Les créations et statuts simulés restent dans cet onglet, y compris après un rechargement. Un nouvel onglet démarre avec les exemples initiaux.
6. **Exporter cette page** exporte les lignes visibles du résultat filtré. L’export rapide du menu général produit les 200 premiers comptes accessibles. Les deux CSV masquent l’IBAN.

## Intégration

La démo inclut l’ouverture et les changements de statut pour les profils possédant `accounts:edit`. Une ouverture bancaire réelle implique un parcours d’instruction côté métier. L’adaptateur permet la lecture et, sur activation explicite du contrat correspondant, la gestion du statut d’un compte existant. Les états **Actif** et **Suspendu** sont modifiables. Un compte clôturé reste consultable.

L’API est responsable des droits par compte et organisation, de l’éligibilité au changement, de la concurrence et de la trace d’audit. Les écritures ne sont pas rejouées par le client. Si la réponse n’est pas confirmée, la fiche recharge le statut avant une nouvelle action. Les opérations du compte exigent la permission Transactions et un module Transactions activé.

Pour livrer une intégration, testez la recherche et la pagination avec la volumétrie cible, les permissions de lecture et d’écriture, la cohérence du solde et des devises, les exports, ainsi qu’un changement concurrent de version. Les endpoints et options sont décrits dans les [contrats d’API](../../api-contracts.md#comptes-accounts).
