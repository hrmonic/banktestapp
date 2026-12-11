import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PERMISSIONS } from '../../src/core/constants';
import { ConfigProvider } from '../../src/lib/config/ConfigContext';
import { AuthProvider } from '../../src/lib/auth/authProvider';
import { PermissionsProvider } from '../../src/lib/security/rbac';
import accountsModule from '../../src/modules/accounts/module';
import { testClientConfig } from '../testConfig';

const Accounts = accountsModule.routes;

function renderAccounts(path = '/accounts', manage = true) {
  const permissions = [PERMISSIONS.ACCOUNTS_VIEW];
  render(
    <MemoryRouter initialEntries={[path]}>
      <ConfigProvider initialConfig={testClientConfig}>
        <AuthProvider>
          <PermissionsProvider
            permissions={
              manage
                ? [
                    ...permissions,
                    PERMISSIONS.ACCOUNTS_EDIT,
                    PERMISSIONS.TRANSACTIONS_VIEW,
                  ]
                : permissions
            }
          >
            <Routes>
              <Route path="/accounts/*" element={<Accounts />} />
            </Routes>
          </PermissionsProvider>
        </AuthProvider>
      </ConfigProvider>
    </MemoryRouter>
  );
}

beforeEach(() => {
  sessionStorage.clear();
  localStorage.clear();
});

it('applique ensemble les filtres et conserve les critères en revenant au registre', async () => {
  const user = userEvent.setup();
  renderAccounts();
  const next = await screen.findByRole('button', { name: 'Page suivante' });
  await screen.findByText('1–10 sur 28');
  await user.click(next);
  await screen.findByText('11–20 sur 28');
  const search = screen.getByRole('searchbox', { name: 'Recherche' });
  await user.type(search, 'FR00 DEMO 0000 0000 0000 0003');
  await user.selectOptions(screen.getByLabelText('Statut'), 'Suspendu');
  await user.selectOptions(screen.getByLabelText('Type de compte'), 'Épargne');
  expect(screen.getByText('11–20 sur 28')).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Appliquer' }));
  await screen.findByText('1–1 sur 1');
  expect(screen.getByRole('button', { name: 'Page suivante' })).toBeDisabled();
  await user.click(screen.getByRole('link', { name: 'Martin Paul' }));
  expect(
    await screen.findByRole('heading', { name: 'Martin Paul' })
  ).toBeVisible();
  expect(screen.getByText('•••• 0003')).toBeVisible();
  await screen.findByText('Virement entrant');
  await user.click(screen.getByRole('button', { name: 'Afficher l’IBAN' }));
  expect(screen.getByText('FR00 DEMO 0000 0000 0000 0003')).toBeVisible();
  await user.click(screen.getByRole('link', { name: 'Retour aux comptes' }));
  await screen.findByText('1–1 sur 1');
  expect(screen.getByLabelText('Statut')).toHaveValue('Suspendu');
  expect(screen.getByLabelText('Type de compte')).toHaveValue('Épargne');
  await user.click(screen.getByRole('button', { name: 'Réinitialiser' }));
  await screen.findByText('1–10 sur 28');
  await user.selectOptions(screen.getByLabelText('Lignes par page'), '25');
  await screen.findByText('1–25 sur 28');
  await user.click(screen.getByRole('button', { name: 'Page suivante' }));
  await screen.findByText('26–28 sur 28');
  expect(screen.getByRole('button', { name: 'Page suivante' })).toBeDisabled();
});

it('ouvre un compte fictif, suspend puis réactive le compte après choix d’un motif', async () => {
  const user = userEvent.setup();
  renderAccounts();
  await user.click(screen.getByRole('button', { name: 'Ouvrir un compte' }));
  const opening = within(
    screen.getByRole('dialog', { name: 'Ouvrir un compte' })
  );
  await user.selectOptions(opening.getByLabelText('Titulaire'), 'Alex Robin');
  await user.selectOptions(
    opening.getByLabelText('Type de compte'),
    'Entreprise'
  );
  await user.selectOptions(opening.getByLabelText('Devise'), 'GBP');
  await user.click(opening.getByRole('button', { name: 'Créer le compte' }));
  await screen.findByRole('heading', { name: 'Alex Robin' });
  expect(screen.getByText('ACC-0029 · Entreprise')).toBeVisible();
  expect(screen.getByText('GBP', { exact: true })).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Suspendre le compte' }));
  const suspension = within(
    screen.getByRole('dialog', { name: 'Suspendre le compte' })
  );
  const confirm = suspension.getByRole('button', {
    name: 'Suspendre le compte',
  });
  expect(confirm).toBeDisabled();
  await user.selectOptions(
    suspension.getByLabelText('Motif de la modification'),
    'review'
  );
  await user.click(confirm);
  await screen.findByText('Suspendu', { exact: true });
  await user.click(screen.getByRole('button', { name: 'Réactiver le compte' }));
  const activation = within(
    screen.getByRole('dialog', { name: 'Réactiver le compte' })
  );
  await user.selectOptions(
    activation.getByLabelText('Motif de la modification'),
    'case-resolved'
  );
  await user.click(
    activation.getByRole('button', { name: 'Réactiver le compte' })
  );
  await screen.findByText('Actif', { exact: true });
});

it('affiche la fiche en lecture seule et sans opérations pour un profil comptes:view', async () => {
  renderAccounts('/accounts/ACC-0001', false);
  await screen.findByRole('heading', { name: 'Dupont Marie' });
  expect(
    screen.queryByRole('button', { name: /suspendre/i })
  ).not.toBeInTheDocument();
  expect(
    screen.queryByRole('heading', { name: 'Dernières opérations' })
  ).not.toBeInTheDocument();
});
