import { BrowserRouter } from 'react-router-dom';
import { render, screen } from '@testing-library/react';
import App from '../src/App';
import { AuthProvider } from '../src/lib/auth/authProvider';
import { PermissionsProvider } from '../src/lib/security/rbac';

vi.mock('../src/lib/useClientConfig', () => ({
  useClientConfig: () => ({
    config: {
      modules: {
        dashboard: { enabled: true },
        transactions: { enabled: true },
      },
    },
    isLoading: false,
    error: null,
  }),
}));

describe('App', () => {
  it('dirige une session anonyme vers la connexion de démonstration', async () => {
    render(
      <BrowserRouter>
        <AuthProvider>
          <PermissionsProvider>
            <App />
          </PermissionsProvider>
        </AuthProvider>
      </BrowserRouter>
    );

    expect(
      await screen.findByRole('heading', { name: 'Backoffice bancaire démo' })
    ).toBeVisible();
  });
});
