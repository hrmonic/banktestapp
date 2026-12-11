# Modular BankUI Studio

Une interface React et TypeScript configurable pour les équipes de back-office bancaire. Elle réunit le suivi des comptes, les transactions, les approbations et les écrans d’audit dans un espace disponible en thèmes clair et sombre.

[Ouvrir la démo](https://hrmonic.github.io/banktestapp/) · [Read in English](README.md) · [Guide d’intégration](docs/fr/enterprise-integration-guide.md)

[![CI](https://github.com/hrmonic/banktestapp/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/hrmonic/banktestapp/actions/workflows/ci.yml)
[![Licence](https://img.shields.io/badge/licence-conditions%20sp%C3%A9cifiques-64748b)](LICENSE)

![Registre des comptes en mode sombre avec recherche et filtres par statut, type et devise](docs/assets/bankui-register.webp)

## Essayer la gestion des comptes

1. Dans la démo, choisissez **Manager d’agence** ou **Admin backoffice**, puis ouvrez **Comptes**.
2. Recherchez `ACC-0001`, sélectionnez **Actif** et appliquez les filtres. Ouvrez la fiche pour consulter le solde, le statut et les dernières opérations. **Afficher l’IBAN** permet de le voir ou de le copier.
3. Cliquez sur **Suspendre le compte**, choisissez le motif et confirmez. Réactivez ensuite le compte depuis la fiche. Un profil de lecture voit les actions qui correspondent à ses droits.
4. Revenez au registre pour retrouver vos filtres et votre page. **Exporter cette page** génère un CSV avec les IBAN masqués. **Ouvrir un compte** crée un compte fictif dans l’onglet de démo.

La démo publique utilise des données fictives. Les changements de compte simulés restent dans l’onglet courant. [Parcours et permissions](docs/fr/modules/comptes.md)

![Fiche de compte avec solde, IBAN masqué, dernières opérations et actions sur le statut](docs/assets/bankui-account.webp)

## Démarrer en local

Utilisez Node.js 24 LTS et pnpm 9.15.1.

```bash
git clone https://github.com/hrmonic/banktestapp.git
cd banktestapp
pnpm install --frozen-lockfile --ignore-scripts
pnpm dev
```

Ouvrez l’adresse indiquée par Vite. Le projet peut démarrer avec les données de démo sans API séparée.

## Architecture et intégration

| Emplacement     | Responsabilité                                                              |
| --------------- | --------------------------------------------------------------------------- |
| `apps/starter/` | Application, registre des modules, configuration client et adaptateurs REST |
| `packages/ui/`  | Composants et mises en page partagés                                        |
| `docs/`         | Guides de configuration, d’intégration, d’accessibilité et de livraison     |

La configuration client pilote l’identité visuelle et les modules activés. Zod la valide au démarrage. Le projet comprend les modules tableau de bord, comptes, transactions, approbations, utilisateurs et rôles, rapports et audit.

Le front-end adapte les actions aux permissions, assainit le HTML et prend en charge le flux OIDC par code d’autorisation avec PKCE. Le serveur d’intégration contrôle les droits, l’éligibilité des opérations, la concurrence et les traces d’audit. Le contrat versionné d’écriture du statut d’un compte s’active explicitement. [Contrats d’API](docs/api-contracts.md) · [Mesures de sécurité](docs/security-hardening.md) · [Politique de sécurité](SECURITY.md)

## Vérifier les changements

```bash
pnpm lint
pnpm format:check
pnpm typecheck
pnpm test:coverage
pnpm test:security
pnpm build
pnpm verify:dist
pnpm exec playwright install
pnpm test:e2e
```

GitHub Actions contrôle le code, la configuration des workflows, les dépendances verrouillées, le build, trois moteurs de navigateur et l’exécution du conteneur. [Livraison et vérification](docs/delivery.md) · [Tests et qualité](docs/fr/testing-and-quality.md)

## Licence

Le code source est accessible selon les conditions propres au dépôt. L’usage commercial requiert une autorisation écrite préalable. [Licence](LICENSE)

Copyright © 2026 Réda Touzani.
