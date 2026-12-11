import React, { useCallback, useEffect, useRef, useState } from 'react';
import { UserManager, WebStorageStateStore, type User } from 'oidc-client-ts';
import { AuthContext } from './authProvider';
import { createMemoryStateStore } from './memoryStore';
import { mapOidcIdentity } from './oidcIdentity';
import type { AuthUser } from './authTypes';
import type { ClientConfig } from '../config/clientConfig';

function applicationEntry(): URL {
  // En production, HashRouter garde toutes les routes sous le chemin du document.
  const path = import.meta.env.PROD ? window.location.pathname : '/';
  return new URL(path, window.location.origin);
}

function createManager(config: ClientConfig): UserManager {
  const auth = config.auth;
  if (auth?.mode !== 'oidc') throw new Error('Configuration OIDC requise.');
  const entry = applicationEntry().href;
  return new UserManager({
    authority: auth.issuer,
    client_id: auth.clientId,
    redirect_uri: entry,
    post_logout_redirect_uri: entry,
    response_type: 'code',
    disablePKCE: false,
    response_mode: 'query',
    scope: auth.scope ?? 'openid profile',
    automaticSilentRenew: false,
    monitorSession: false,
    userStore: createMemoryStateStore(),
    stateStore: new WebStorageStateStore({
      prefix: 'bankui.oidc.transaction.',
      store: window.sessionStorage,
    }),
  });
}

export function OidcAuthProvider({
  children,
  config,
}: {
  children: React.ReactNode;
  config: ClientConfig;
}): React.ReactElement {
  const [manager] = useState(() => {
    try {
      return createManager(config);
    } catch {
      return null;
    }
  });
  const sessionRef = useRef<User | null>(null);
  const callbackRef = useRef<Promise<User> | null>(null);
  const [identity, setIdentity] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [loginFailed, setLoginFailed] = useState(false);

  const clearSession = useCallback(() => {
    sessionRef.current = null;
    setIdentity(null);
  }, []);

  useEffect(() => {
    if (!manager) {
      setLoginFailed(true);
      setLoading(false);
      return;
    }
    let active = true;
    const finishSession = () => {
      clearSession();
      void manager.removeUser().catch(() => undefined);
    };
    const unsubscribeExpired =
      manager.events.addAccessTokenExpired(finishSession);
    const unsubscribeUnloaded = manager.events.addUserUnloaded(clearSession);

    const callback = new URL(window.location.href);
    const isCallback =
      callback.pathname === applicationEntry().pathname &&
      callback.searchParams.has('state') &&
      (callback.searchParams.has('code') || callback.searchParams.has('error'));
    if (isCallback && !callbackRef.current) {
      // Ne laisse ni le code ni les paramètres de l’IdP dans l’historique.
      callbackRef.current = manager.signinRedirectCallback(callback.href);
      window.history.replaceState(window.history.state, '', applicationEntry());
    }

    async function restore() {
      try {
        const user = await (callbackRef.current ?? manager!.getUser());
        if (!active || !user) return;
        const mapped = mapOidcIdentity(user.profile);
        if (!mapped || user.expired !== false || !user.access_token) {
          finishSession();
          setLoginFailed(true);
          return;
        }
        sessionRef.current = user;
        setIdentity(mapped);
      } catch {
        if (active) {
          finishSession();
          setLoginFailed(true);
        }
      } finally {
        if (active) {
          callbackRef.current = null;
          setLoading(false);
        }
      }
    }
    void restore();
    return () => {
      active = false;
      unsubscribeExpired();
      unsubscribeUnloaded();
    };
  }, [manager, clearSession]);

  const login = useCallback(async () => {
    if (!manager) throw new Error('Connexion indisponible.');
    setLoginFailed(false);
    setLoading(true);
    try {
      await manager.clearStaleState();
      await manager.signinRedirect();
    } finally {
      setLoading(false);
    }
  }, [manager]);

  const logout = useCallback(() => {
    const idToken = sessionRef.current?.id_token;
    clearSession();
    if (!manager) return;
    void (async () => {
      try {
        await manager.removeUser();
        if (idToken) await manager.signoutRedirect({ id_token_hint: idToken });
      } catch {
        setLoginFailed(true);
      }
    })();
  }, [manager, clearSession]);

  const getAccessToken = useCallback(() => {
    const user = sessionRef.current;
    return user?.expired === false ? user.access_token : null;
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user: identity,
        isAuthenticated: identity !== null,
        login,
        logout,
        loading,
        mode: 'oidc',
        loginFailed,
        getAccessToken,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
