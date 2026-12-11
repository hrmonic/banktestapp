# Contrats d'API (endpoints)

Ces endpoints s’appliquent en mode `auth.mode = "oidc"`. Les adaptateurs utilisent le même client HTTPS et transmettent le jeton d’accès de la session en mémoire. L’API vérifie ce jeton, l’organisation et les permissions à chaque requête. Les listes sont renvoyées en JSON, les téléchargements en binaire avec leur type MIME.

Les lectures peuvent être reprises selon la configuration. Les écritures ne sont pas rejouées par le client. Si la réponse d’une écriture se perd, l’opérateur vérifie l’état de l’objet et le journal avant de resoumettre l’action. Contrôlez côté serveur le statut initial, l’autorité du profil, l’idempotence et la concurrence. Consultez le [guide d’intégration](security-hardening.md).

## Comptes (accounts)

- `GET /accounts` renvoie `Account[]` avec `search`, `status`, `page` (à partir de 1) et `limit`. Le serveur applique les filtres avant pagination. La réponse non paginée de l’export rapide utilise au plus 200 lignes.
- Avec `modules.accounts.workspaceQueryEnabled: true`, `GET /accounts?view=workspace` renvoie `{ items: Account[], total: number }`. Il accepte en plus `type`, `currency` et `sort` (`reference`, `holder`, `balance`). `total` est le nombre exact de comptes filtrés et accessibles. Pour `balance`, trier par devise puis par montant décroissant, et départager avec la référence. La page et le total doivent provenir du même instant de lecture.
- `GET /accounts/:id` renvoie un `Account`, une erreur 404 si absent et une erreur 403 s’il est inaccessible. La réponse comprend `id`, `holder`, `iban`, `type`, `status`, `balance` et `currency` (code à trois lettres). L’IBAN est masqué au rendu et dans les CSV. Le serveur ne retourne un champ que si le lecteur est autorisé à le recevoir.
- Avec `modules.accounts.statusChangeEnabled: true`, la fiche attend une `revision` opaque et non vide. `PUT /accounts/:id/status` accepte `{ status, revision, reason }` et renvoie le compte mis à jour avec une nouvelle version. Les statuts modifiables sont `Actif` et `Suspendu`. Les motifs pris en charge sont `client-request`, `review` et `case-resolved`. Le serveur contrôle `accounts:edit` et l’appartenance au périmètre, compare la révision atomiquement puis journalise l’action. Une révision dépassée produit 409 ou 412.
- Avec `modules.accounts.accountActivityEnabled: true`, `GET /transactions?accountId=…&limit=6` renvoie les six dernières opérations du compte autorisé, de la plus récente à la plus ancienne. Le serveur applique une égalité stricte sur la référence du compte et vérifie les droits sur les données du compte et les opérations.
- `modules.accounts.exportEnabled: false` masque les exports dans le registre et dans la palette. Le backend continue à appliquer sa politique d’accès aux données.

Les trois options d’intégration avancées sont à activer après validation du backend. Le [parcours de gestion des comptes](fr/modules/comptes.md) présente la démonstration.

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
