import React from 'react';
import { act, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ClientConfig } from '../../src/lib/config/clientConfig';

const sdk = vi.hoisted(() => ({
  callback: vi.fn(),
  getUser: vi.fn(),
  removeUser: vi.fn(),
  onExpired: vi.fn(),
  onUnloaded: vi.fn(),
}));

vi.mock('oidc-client-ts', () => ({
  WebStorageStateStore: class {},
  UserManager: class {
    signinRedirectCallback = sdk.callback;
    getUser = sdk.getUser;
    removeUser = sdk.removeUser;
    events = {
      addAccessTokenExpired: sdk.onExpired,
      addUserUnloaded: sdk.onUnloaded,
    };
  },
}));

import { OidcAuthProvider } from '../../src/lib/auth/oidcAuthProvider';
import { useAuth } from '../../src/lib/auth/authProvider';

const config: ClientConfig = {
  branding: { name: 'BankUI' },
  modules: {},
  auth: {
    type: 'oidc',
    mode: 'oidc',
    issuer: 'https://idp.example.test',
    clientId: 'bankui-test',
  },
  api: { baseUrl: 'https://api.example.test' },
};

function SessionIndicator() {
  const { user, loading } = useAuth();
  return (
    <p>{loading ? 'Initialisation' : (user?.profile ?? 'Session fermée')}</p>
  );
}

afterEach(() => {
  window.history.replaceState(null, '', '/');
  vi.resetAllMocks();
});

describe('Cycle de session OIDC', () => {
  it('consomme une fois le retour OIDC sous StrictMode, puis ferme la session à expiration', async () => {
    window.history.replaceState(null, '', '/?code=fixture&state=fixture');
    sdk.callback.mockResolvedValue({
      expired: false,
      access_token: 'synthetic-token',
      profile: { sub: 'synthetic-01', role: 'agent-agence' },
    });
    sdk.removeUser.mockResolvedValue(undefined);
    sdk.onExpired.mockReturnValue(() => undefined);
    sdk.onUnloaded.mockReturnValue(() => undefined);

    render(
      <React.StrictMode>
        <OidcAuthProvider config={config}>
          <SessionIndicator />
        </OidcAuthProvider>
      </React.StrictMode>
    );
    expect(await screen.findByText('agent-agence')).toBeVisible();
    expect(sdk.callback).toHaveBeenCalledTimes(1);
    expect(window.location.search).toBe('');
    act(() => sdk.onExpired.mock.lastCall?.[0]());
    expect(screen.getByText('Session fermée')).toBeVisible();
    await waitFor(() => expect(sdk.removeUser).toHaveBeenCalledTimes(1));
  });
});
