import { useState } from 'react';
import { Route, Routes, useParams } from 'react-router-dom';
import { PERMISSIONS } from '../../core/constants';
import type { BankModule } from '../../core/types';
import { useApiClient } from '../../lib/api/useApiClient';
import { usePermissions } from '../../lib/security/rbac';
import { useClientConfig } from '../../lib/useClientConfig';
import { useFeatureFlags } from '../../lib/useFeatureFlags';
import { AccountDetails } from './AccountDetails';
import { AccountsList } from './AccountsList';
import { defaultAccountQuery, type AccountQuery } from './types';
import './accounts.css';

function DetailRoute({
  allowStatusChange,
  allowActivity,
}: {
  allowStatusChange: boolean;
  allowActivity: boolean;
}) {
  const { accountId } = useParams();
  if (!accountId) return null;
  return (
    <AccountDetails
      key={accountId}
      id={accountId}
      allowStatusChange={allowStatusChange}
      allowActivity={allowActivity}
    />
  );
}

function AccountsRoutes() {
  const [query, setQuery] = useState<AccountQuery>(defaultAccountQuery);
  const api = useApiClient();
  const { config } = useClientConfig();
  const flags = useFeatureFlags('accounts');
  const permissions = usePermissions();
  const canEdit = permissions.includes(PERMISSIONS.ACCOUNTS_EDIT);
  const transactions = config?.modules.transactions;
  return (
    <Routes>
      <Route
        index
        element={
          <AccountsList
            query={query}
            setQuery={setQuery}
            workspaceQuery={flags.workspaceQueryEnabled === true}
            allowExport={flags.exportEnabled !== false}
            allowOpening={!api && canEdit}
          />
        }
      />
      <Route
        path=":accountId"
        element={
          <DetailRoute
            allowStatusChange={
              canEdit && (!api || flags.statusChangeEnabled === true)
            }
            allowActivity={
              transactions != null &&
              transactions.enabled !== false &&
              permissions.includes(PERMISSIONS.TRANSACTIONS_VIEW) &&
              (!api || flags.accountActivityEnabled === true)
            }
          />
        }
      />
    </Routes>
  );
}

const accountsModule: BankModule = {
  id: 'accounts',
  name: 'Accounts',
  basePath: '/accounts',
  routes: AccountsRoutes,
  sidebarItems: [{ label: 'Accounts', to: '/accounts', order: 1 }],
  permissionsRequired: [PERMISSIONS.ACCOUNTS_VIEW],
};

export default accountsModule;
