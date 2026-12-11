import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Copy, Eye, EyeOff } from 'lucide-react';
import { Button } from '@bank/ui';
import { ApiError } from '../../lib/api/apiClient';
import type { ApiClient } from '../../lib/api/apiClient';
import { useApiClient } from '../../lib/api/useApiClient';
import {
  getAccountById,
  updateAccountStatus,
} from '../../lib/adapters/accountsAdapter';
import { listTransactions } from '../../lib/adapters/transactionsAdapter';
import { ModuleLoadingFallback } from '../../components/ModuleLoadingFallback';
import { AccountStatusDialog } from './AccountDialogs';
import { AccountLoadError, AccountStatus } from './AccountUi';
import {
  accountTypeLabel,
  currencyAmount,
  groupedIban,
  maskedIban,
} from './accountPresentation';
import { useAccountResource } from './useAccountResource';
import type { statusReasons } from './types';

function AccountActivity({ id, api }: { id: string; api: ApiClient | null }) {
  const { t, i18n } = useTranslation();
  const load = useCallback(
    async (signal: AbortSignal) => {
      const rows = await listTransactions(
        api,
        { accountId: id, limit: 6 },
        signal
      );
      if (rows.some((row) => row.accountId !== id))
        throw new Error('Unexpected account activity');
      return rows.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6);
    },
    [api, id]
  );
  const { resource, reload } = useAccountResource(load);
  return (
    <section
      className="bank-panel account-activity"
      aria-labelledby="account-activity"
    >
      <h2 className="bank-section-title" id="account-activity">
        {t('accounts.activity')}
      </h2>
      {resource.status === 'loading' && (
        <ModuleLoadingFallback message={t('accounts.loadingActivity')} />
      )}
      {resource.status === 'error' && (
        <AccountLoadError error={resource.error} onRetry={reload} />
      )}
      {resource.status === 'ready' &&
        (resource.data.length === 0 ? (
          <p className="bank-body-note">{t('accounts.noActivity')}</p>
        ) : (
          <ul className="bank-activity-list">
            {resource.data.map((item) => (
              <li
                className="bank-activity-item account-activity-row"
                key={item.id}
              >
                <div>
                  <strong>{item.type}</strong>
                  <p className="bank-body-note">
                    {item.date} · {item.status}
                  </p>
                </div>
                <span className="account-amount">
                  {currencyAmount(
                    item.amount,
                    item.currency,
                    i18n.resolvedLanguage ?? 'fr'
                  )}
                </span>
              </li>
            ))}
          </ul>
        ))}
    </section>
  );
}

export function AccountDetails({
  id,
  allowStatusChange,
  allowActivity,
}: {
  id: string;
  allowStatusChange: boolean;
  allowActivity: boolean;
}) {
  const { t, i18n } = useTranslation();
  const api = useApiClient();
  const [visibleIban, setVisibleIban] = useState(false);
  const [copyStatus, setCopyStatus] = useState('');
  const [confirmation, setConfirmation] = useState<'suspend' | 'reactivate'>();
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{
    type: 'success' | 'error';
    text: string;
  }>();
  const statusButton = useRef<HTMLButtonElement>(null);
  const operation = useRef<AbortController | null>(null);
  const load = useCallback(
    (signal: AbortSignal) => getAccountById(id, api, signal),
    [id, api]
  );
  const { resource, reload, replace } = useAccountResource(load);
  const account = resource.status === 'ready' ? resource.data : null;

  useEffect(() => () => operation.current?.abort(), []);

  async function changeStatus(reason: (typeof statusReasons)[number]) {
    if (
      !allowStatusChange ||
      !account?.revision ||
      !confirmation ||
      operation.current
    )
      return;
    if (account.status !== (confirmation === 'suspend' ? 'Actif' : 'Suspendu'))
      return;
    const controller = new AbortController();
    operation.current = controller;
    setSaving(true);
    setNotice(undefined);
    try {
      const updated = await updateAccountStatus(
        api,
        account.id,
        {
          status: confirmation === 'suspend' ? 'Suspendu' : 'Actif',
          revision: account.revision,
          reason,
        },
        controller.signal
      );
      if (!controller.signal.aborted) {
        replace(updated);
        setNotice({ type: 'success', text: t('accounts.statusUpdated') });
      }
    } catch (error) {
      if (!controller.signal.aborted) {
        const conflict =
          error instanceof ApiError &&
          (error.status === 409 || error.status === 412);
        setNotice({
          type: 'error',
          text: t(
            conflict ? 'accounts.statusConflict' : 'accounts.statusUnconfirmed'
          ),
        });
        reload();
      }
    } finally {
      operation.current = null;
      if (!controller.signal.aborted) {
        setSaving(false);
        setConfirmation(undefined);
      }
    }
  }

  return (
    <div className="accounts-workspace">
      <Link to="/accounts" className="account-back bank-text-link">
        <ArrowLeft size={16} aria-hidden="true" /> {t('accounts.backToList')}
      </Link>
      {notice && (
        <p
          className="account-notice"
          data-tone={notice.type}
          role={notice.type === 'error' ? 'alert' : 'status'}
        >
          {notice.text}
        </p>
      )}
      {resource.status === 'loading' && (
        <ModuleLoadingFallback message={t('accounts.loadingDetail')} />
      )}
      {resource.status === 'error' && (
        <AccountLoadError error={resource.error} onRetry={reload} />
      )}
      {resource.status === 'ready' && !account && (
        <section className="bank-panel">
          <h1 className="bank-section-title">{t('accounts.notFound')}</h1>
        </section>
      )}
      {account && (
        <>
          <header className="bank-page-header accounts-heading">
            <div>
              <h1>{account.holder}</h1>
              <p>
                {account.id} · {accountTypeLabel(account.type, t)}
              </p>
            </div>
            {allowStatusChange &&
              account.revision &&
              (account.status === 'Actif' || account.status === 'Suspendu') && (
                <Button
                  ref={statusButton}
                  type="button"
                  variant="secondary"
                  onClick={() =>
                    setConfirmation(
                      account.status === 'Actif' ? 'suspend' : 'reactivate'
                    )
                  }
                >
                  {t(
                    account.status === 'Actif'
                      ? 'accounts.suspend'
                      : 'accounts.reactivate'
                  )}
                </Button>
              )}
          </header>
          <section
            className="bank-panel account-details"
            aria-labelledby="account-details"
          >
            <h2 id="account-details" className="bank-section-title">
              {t('accounts.detailTitle')}
            </h2>
            <dl>
              <div>
                <dt>{t('accounts.balance')}</dt>
                <dd className="account-detail-balance">
                  {currencyAmount(
                    account.balance,
                    account.currency,
                    i18n.resolvedLanguage ?? 'fr'
                  )}
                </dd>
              </div>
              <div>
                <dt>{t('accounts.statusFilter')}</dt>
                <dd>
                  <AccountStatus status={account.status} />
                </dd>
              </div>
              <div>
                <dt>{t('accounts.currencyFilter')}</dt>
                <dd>{account.currency}</dd>
              </div>
              <div className="account-detail-iban">
                <dt>IBAN</dt>
                <dd>
                  <span className="account-reference">
                    {visibleIban
                      ? groupedIban(account.iban)
                      : maskedIban(account.iban)}
                  </span>
                  <div className="account-actions">
                    <Button
                      variant="secondary"
                      size="sm"
                      type="button"
                      aria-expanded={visibleIban}
                      onClick={() => {
                        setVisibleIban(!visibleIban);
                        setCopyStatus('');
                      }}
                    >
                      {visibleIban ? (
                        <EyeOff size={16} aria-hidden="true" />
                      ) : (
                        <Eye size={16} aria-hidden="true" />
                      )}
                      {t(
                        visibleIban
                          ? 'accounts.hideIban'
                          : 'accounts.revealIban'
                      )}
                    </Button>
                    {visibleIban && (
                      <Button
                        variant="secondary"
                        size="sm"
                        type="button"
                        onClick={async () => {
                          try {
                            await navigator.clipboard.writeText(
                              account.iban.replace(/\s/g, '')
                            );
                            setCopyStatus(t('accounts.ibanCopied'));
                          } catch {
                            setCopyStatus(t('accounts.copyFailed'));
                          }
                        }}
                      >
                        <Copy size={15} aria-hidden="true" />{' '}
                        {t('accounts.copyIban')}
                      </Button>
                    )}
                  </div>
                  {copyStatus && (
                    <p className="bank-body-note" role="status">
                      {copyStatus}
                    </p>
                  )}
                </dd>
              </div>
            </dl>
          </section>
          {allowActivity && <AccountActivity id={account.id} api={api} />}
        </>
      )}
      {confirmation && account && (
        <AccountStatusDialog
          action={confirmation}
          busy={saving}
          trigger={statusButton}
          onClose={() => setConfirmation(undefined)}
          onConfirm={(reason) => void changeStatus(reason)}
        />
      )}
    </div>
  );
}
