# Modular BankUI Studio

A configurable React and TypeScript frontend for banking back-office teams. The workspace brings account servicing, transactions, approvals, and audit views into a shared interface with light and dark themes.

[Open the live demo](https://hrmonic.github.io/banktestapp/) · [Lire en français](README.fr.md) · [Integration guide](docs/en/enterprise-integration-guide.md)

[![CI](https://github.com/hrmonic/banktestapp/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/hrmonic/banktestapp/actions/workflows/ci.yml)
[![Source license](https://img.shields.io/badge/license-custom%20terms-64748b)](LICENSE)

![Dark-mode account register with search, status, account-type and currency filters](docs/assets/bankui-register.webp)

## Try the account workflow

1. Open the demo, choose **Manager d’agence** or **Admin backoffice**, then select **Comptes**.
2. Search for `ACC-0001`, select **Actif**, and apply the filters. Open the result to see its balance, status, and recent transactions. Use **Afficher l’IBAN** to reveal or copy the number.
3. Use **Suspendre le compte**, choose a reason, and confirm. Reactivate it from the same screen. Switch to a read-only role to see how the available actions change.
4. Return to the register. The filters and page are preserved. **Exporter cette page** downloads the visible results as a CSV with masked IBANs. **Ouvrir un compte** creates a fictitious account in the demo tab.

The public demo runs on fixture data. Account changes in demo mode are scoped to the current browser tab. [Account workflow and permissions](docs/fr/modules/comptes.md)

![Account detail showing the balance, masked IBAN, recent transactions and status actions](docs/assets/bankui-account.webp)

## Run locally

Use Node.js 24 LTS and pnpm 9.15.1.

```bash
git clone https://github.com/hrmonic/banktestapp.git
cd banktestapp
pnpm install --frozen-lockfile --ignore-scripts
pnpm dev
```

Open the URL printed by Vite. The starter can run with demo data without a separate API.

## Architecture and integration

| Location        | Responsibility                                                              |
| --------------- | --------------------------------------------------------------------------- |
| `apps/starter/` | Application shell, module registry, client configuration, and REST adapters |
| `packages/ui/`  | Shared components and layout                                                |
| `docs/`         | Configuration, integration, accessibility, and delivery guides              |

Client configuration controls branding and module availability. Zod validates it at startup. The workspace includes the dashboard, accounts, transactions, approvals, users and roles, reporting, and audit views.

For integration, the frontend provides permission-aware UI, configuration validation, HTML sanitization, and an OIDC authorization-code flow with PKCE. The integrating backend owns authorization, account eligibility, concurrency, and audit records. The versioned account-status write contract is opt-in. [API contracts](docs/api-contracts.md) · [Security hardening](docs/security-hardening.md) · [Security policy](SECURITY.md)

## Verify changes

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

GitHub Actions checks code, workflow configuration, locked dependencies, build output, three browser engines, and the container runtime. [Delivery and verification](docs/delivery.md) · [Accessibility checklist](docs/ui-accessibility-checklist.md)

## License

Source available under the repository’s custom terms. Commercial use requires prior written permission. [License](LICENSE)

Copyright © 2026 Réda Touzani.
