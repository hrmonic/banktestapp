/**
 * Page de connexion démo (sélection du profil + formulaire).
 * Validation côté client via Zod (loginFormSchema).
 */
import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../lib/auth/authProvider';
import { Navigate, useNavigate } from 'react-router-dom';
import { Button } from '@bank/ui';
import { PROFILE_IDS } from '../lib/security/profilePermissions';
import {
  getDemoProfileFromStorage,
  setDemoProfileInStorage,
} from '../lib/auth/demoProfileStorage';
import { validateLoginForm } from '../lib/forms/loginSchema';

export type FieldErrors = Partial<Record<'email' | 'password', string>>;

export default function LoginPage(): React.ReactElement {
  const { t } = useTranslation();
  const { login, loading, loginFailed, isAuthenticated, mode } = useAuth();
  const oidc = mode === 'oidc';
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors | null>(null);
  const [profile, setProfile] = useState('admin-backoffice');

  useEffect(() => {
    if (oidc) return;
    const stored = getDemoProfileFromStorage();
    if (stored) setProfile(stored);
  }, [oidc]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setFieldErrors(null);
    const validationErrors = validateLoginForm({ email, password });
    if (validationErrors) {
      setFieldErrors(validationErrors);
      return;
    }
    try {
      setDemoProfileInStorage(profile);
      await login({ email, password });
      navigate('/');
    } catch {
      setError(t('login.error'));
    }
  };

  if (oidc && isAuthenticated) return <Navigate to="/" replace />;

  if (oidc) {
    return (
      <main className="bank-login">
        <section className="bank-panel bank-oidc-login">
          <h1>{t('login.oidcTitle')}</h1>
          <p className="bank-body-note mb-4">{t('login.oidcSubtitle')}</p>
          {(error || loginFailed) && (
            <p className="mb-4 text-error" role="alert">
              {t('login.oidcError')}
            </p>
          )}
          <Button
            type="button"
            disabled={loading}
            onClick={() => {
              setError(null);
              void login(undefined).catch(() => setError(t('login.oidcError')));
            }}
          >
            {loading ? t('login.submitting') : t('login.oidcButton')}
          </Button>
        </section>
      </main>
    );
  }

  return (
    <main className="bank-login">
      <div className="bank-login-layout">
        <aside className="bank-login-intro">
          <div className="bank-brand">
            <span className="bank-brand-mark" aria-hidden="true">
              B
            </span>
            <strong className="bank-brand-name">Modular BankUI Studio</strong>
          </div>
          <p>{t('login.brandDescription')}</p>
        </aside>
        <div className="bank-login-content">
          <h1>{t('login.title')}</h1>
          <p className="bank-body-note">{t('login.subtitle')}</p>
          <p className="sr-only">
            Les champs Email et Mot de passe sont obligatoires.
          </p>
          <form
            onSubmit={handleSubmit}
            className="space-y-4"
            noValidate
            aria-describedby={error ? 'login-error' : undefined}
          >
            <div>
              <label
                htmlFor="profile"
                className="mb-1 block text-sm font-medium text-slate-700"
              >
                {t('login.profileLabel')}
              </label>
              <select
                id="profile"
                name="profile"
                className="block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                value={profile}
                onChange={(e) => setProfile(e.target.value)}
              >
                <option value={PROFILE_IDS.AGENT}>Agent d'agence</option>
                <option value={PROFILE_IDS.MANAGER}>Manager d'agence</option>
                <option value={PROFILE_IDS.ANALYST}>Analyste audit</option>
                <option value={PROFILE_IDS.ADMIN}>Admin backoffice</option>
                <option value={PROFILE_IDS.SUPER_ADMIN}>
                  Super Admin (tous modules)
                </option>
              </select>
            </div>
            <div>
              <label
                htmlFor="email"
                className="mb-1 block text-sm font-medium text-slate-700"
              >
                {t('login.emailLabel')}{' '}
                <span className="text-error font-normal" aria-hidden="true">
                  (requis)
                </span>
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setFieldErrors((prev) =>
                    prev ? { ...prev, email: undefined } : null
                  );
                }}
                className={`block w-full rounded-md border bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:outline-none focus:ring-1 ${fieldErrors?.email ? 'border-red-500 focus:border-red-500 focus:ring-red-500' : 'border-slate-300 focus:border-primary focus:ring-primary'}`}
                required
                aria-required="true"
                aria-invalid={!!fieldErrors?.email}
                aria-describedby={
                  fieldErrors?.email ? 'email-error' : undefined
                }
              />
              {fieldErrors?.email && (
                <p
                  id="email-error"
                  className="mt-1 text-sm text-red-600"
                  role="alert"
                >
                  {fieldErrors.email}
                </p>
              )}
            </div>
            <div>
              <label
                htmlFor="password"
                className="mb-1 block text-sm font-medium text-slate-700"
              >
                {t('login.passwordLabel')}{' '}
                <span className="text-error font-normal" aria-hidden="true">
                  (requis)
                </span>
              </label>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setFieldErrors((prev) =>
                    prev ? { ...prev, password: undefined } : null
                  );
                }}
                className={`block w-full rounded-md border bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:outline-none focus:ring-1 ${fieldErrors?.password ? 'border-red-500 focus:border-red-500 focus:ring-red-500' : 'border-slate-300 focus:border-primary focus:ring-primary'}`}
                required
                aria-required="true"
                aria-invalid={!!fieldErrors?.password}
                aria-describedby={
                  fieldErrors?.password ? 'password-error' : undefined
                }
              />
              {fieldErrors?.password && (
                <p
                  id="password-error"
                  className="mt-1 text-sm text-red-600"
                  role="alert"
                >
                  {fieldErrors.password}
                </p>
              )}
            </div>
            {error && (
              <p id="login-error" className="text-sm text-error" role="alert">
                {error}
              </p>
            )}
            <Button
              type="submit"
              className="w-full"
              size="md"
              disabled={loading}
            >
              {loading ? t('login.submitting') : t('login.submit')}
            </Button>
          </form>
        </div>
      </div>
    </main>
  );
}
