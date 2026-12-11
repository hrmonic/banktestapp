# Contrats d'API (endpoints)

Ces endpoints s’appliquent en mode `auth.mode = "oidc"`. Les adaptateurs utilisent le même client HTTPS et transmettent le jeton d’accès de la session en mémoire. L’API vérifie ce jeton, l’organisation et les permissions à chaque requête. Les listes sont renvoyées en JSON, les téléchargements en binaire avec leur type MIME.

Les lectures peuvent être reprises selon la configuration. Les écritures ne sont pas rejouées par le client. Si la réponse d’une écriture se perd, l’opérateur vérifie l’état de l’objet et le journal avant de resoumettre l’action. Contrôlez côté serveur le statut initial, l’autorité du profil, l’idempotence et la concurrence. Consultez le [guide d’intégration](security-hardening.md).

## Comptes (accounts)

- `GET /accounts` → `Account[]`
- `GET /accounts/:id` → `Account` (404 si absent)

## Dashboard

- `GET /dashboard/kpis` → `DashboardKpis`
- `GET /dashboard/alerts` → `DashboardAlert[]`
- `GET /dashboard/balance-history` → `BalanceHistoryPoint[]`
- `GET /dashboard/transactions-by-type` → `TransactionsByTypeItem[]`
- `GET /dashboard/recent-activity` → `RecentActivityItem[]`
- `GET /dashboard/next-actions` → actions suggérées. Les liens proposés sont limités aux modules disponibles.

## Transactions

- `GET /transactions` (query: `status`, `search`, `page`, `limit`) → `TransactionRow[]`

## Approbations

- `GET /approvals` → `ApprovalRequest[]`
- `POST /approvals/:id/approve` et `POST /approvals/:id/reject` avec un objet JSON contenant éventuellement `reason`. Une réponse `204` représente une mutation réussie.

## Users & Roles

- `GET /users` (query: `search`, `page`, `limit`) → `UsersRolesUser[]`

## Audit

- `GET /audit/events` (query: `search`, `page`, `limit`) → `AuditEvent[]`

## Reports

- `GET /reports` → `Report[]`
- `GET /reports/:id/download` → binaire `application/pdf` ou `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet` selon le format du catalogue. Le bouton de démo fournit un fichier texte qui décrit un rapport fictif.
