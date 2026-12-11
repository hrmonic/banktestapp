# Sécurité et intégration de BankUI

BankUI est une application web statique. La vitrine GitHub Pages et l’image fournie utilisent des données fictives. Une configuration OIDC sert à intégrer un fournisseur d’identité et une API que l’équipe de déploiement possède ou administre.

## Frontières de confiance

| Surface                | Contrôle BankUI                                                                                                                  | Contrôle à exercer hors du navigateur                                                                                 |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| Configuration publique | Schéma Zod, HTTPS pour les points de terminaison, paramètres de délai et de reprise bornés                                       | Intégrité de la configuration et de l’hébergement, séparation demo/préproduction/production                           |
| Identité               | Flux Authorization Code avec PKCE via `oidc-client-ts`, vérification de transaction via le SDK                                   | Client public correctement déclaré, URI de retour exacte, MFA, durées de vie, politique d’attribution et révocation   |
| Autorisation           | Profil BankUI reconnu et navigation filtrée, exports rapides filtrés par module                                                  | Vérification du jeton et contrôle des accès sur chaque objet, action et organisation                                  |
| Transport              | HTTPS, jeton d’accès en mémoire, envoi au seul point de terminaison configuré, refus des redirections, aucun cookie implicite    | TLS, politique CORS, validation de signature, audience, émetteur, expiration et permissions                           |
| Données et exports     | Données d’erreur normalisées, texte CSV neutralisé, format MIME contrôlé pour les rapports, aucun chemin d’API dans les journaux | Validation des charges utiles, contrôle de l’export par objet, minimisation et audit serveur                          |
| Approbations           | Une seule requête d’écriture par clic confirmé et échec affiché                                                                  | Idempotence ou contrôle de concurrence transactionnel, séparation des tâches, décision et journalisation côté serveur |

Les menus et les guards limitent la présentation du navigateur. Les décisions métier et les droits sur les données appartiennent à l’API. Pour une intégration à forte sensibilité, évaluez un BFF qui conserve les jetons côté serveur, une authentification renforcée de l’opérateur et une séparation réseau appropriée. [RFC 9700](https://www.rfc-editor.org/rfc/rfc9700.html)

## Configurer la préproduction

1. Créez un client OIDC public par environnement, avec PKCE S256 et un émetteur HTTPS. Fournissez le `clientId` public dans `client.config.json`. Le bundle, ses variables de compilation et sa configuration sont lisibles par les utilisateurs. Gardez les secrets dans l’IdP, le BFF ou la passerelle.
2. Enregistrez exactement l’URL canonique du document BankUI comme URI de retour et de fin de session. Une installation sous `/backoffice/` utilise par exemple `https://work.example.test/backoffice/`. La réponse arrive en paramètres de requête sur ce document, indépendamment des routes HashRouter. Supprimez les anciennes URL `/login/callback` lors de la migration.
3. Définissez `auth.mode` à `oidc`, avec `auth.issuer` et `auth.clientId`. `auth.scope` est facultatif et inclut `openid`. Configurez `api.baseUrl` avec l’origine et le préfixe HTTPS de l’API.
4. Le fournisseur d’identité doit fournir un `sub` valide et un profil BankUI exact dans `role` ou `profile`. Si les deux existent, leurs valeurs concordent. Les profils autorisés sont `agent-agence`, `manager-agence`, `analyste-audit`, `admin-backoffice` et `super-admin`. Les autres valeurs entraînent un refus de session. Les revendications brutes `roles` ne confèrent pas de permissions dans l’interface.
5. Le stockage de session du navigateur contient seulement l’état temporaire de la transaction OIDC nécessaire à la redirection. Le SDK consomme cet état au retour. Une fois la transaction terminée, les jetons restent en mémoire. Le rechargement complet et l’expiration imposent une nouvelle connexion. La déconnexion retire immédiatement l’identité locale, efface le store et demande la fin de session à l’IdP si elle est disponible auprès de l’émetteur.
6. Sur un hébergement intégré, ajustez conjointement la politique CSP du document et celle de la passerelle aux origines API et IdP autorisées. Le navigateur applique les deux politiques. Autorisez seulement les origines requises, et vérifiez le retour, le renouvellement de session par reconnexion, la déconnexion et les réponses 401/403 dans un environnement isolé.

La démo exclut ces connexions. Les profils de démo servent à parcourir les données fictives et leur stockage n’est jamais consulté en mode OIDC. Le délai d’inactivité du navigateur conserve une échéance absolue pendant le préavis. Il est réévalué quand l’onglet redevient visible. Seule une confirmation avant l’échéance prolonge la session du navigateur. Les délais de l’API et de l’IdP restent indépendants.

## En-têtes et données

L’image de démonstration applique `frame-ancestors 'none'`, `object-src 'none'`, `base-uri 'none'`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer` et une politique de permissions restrictive. GitHub Pages bénéficie de la politique CSP dans le document. La protection `frame-ancestors` nécessite un en-tête HTTP et doit être fournie par la passerelle en environnement intégré.

Le rendu actuel utilise des styles en ligne pour certains composants. `style-src` conserve cette compatibilité, tandis que `script-src` est limité à la même origine. Terminez TLS à la passerelle, configurez HSTS selon votre politique d’hébergement et évitez le cache sur les réponses de l’API et la configuration. Les journaux d’accès de la passerelle doivent expurger les paramètres de retour OIDC, les jetons, les identifiants métier et les données personnelles.

En cas d’erreur, l’API doit produire des statuts cohérents. Le client affiche des messages maîtrisés et n’utilise pas le corps d’erreur comme texte utilisateur. La reprise automatique est limitée aux lectures et à certains échecs transitoires. Une action d’approbation ne peut être resoumise manuellement qu’après vérification de son état.

## Conditions d’acceptation d’une intégration

Validez l’enrôlement IdP, la signature et l’audience des jetons, la révocation, l’étanchéité des droits par organisation, les approbations concurrentes, la traçabilité, les limites applicatives, le plan de reprise et les protections du frontal auprès des responsables du système cible. Utilisez des comptes et des données de préproduction. Les tests de ce dépôt couvrent le client et ses contrats simulés. Le système bancaire, son fournisseur d’identité et sa politique de conformité nécessitent leur propre validation.

- [Contrats d’API](api-contracts.md)
- [Mise en service de la démo et tests DevOps](delivery.md)
- [Signalement responsable](../SECURITY.md)
