import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowDownToLine, ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { Button } from '@bank/ui';
import { useApiClient } from '../../lib/api/useApiClient';
import { getAccountsPage } from '../../lib/adapters/accountsAdapter';
import { downloadBlob } from '../../lib/export/csvExport';
import { ModuleLoadingFallback } from '../../components/ModuleLoadingFallback';
import {
  accountCsv,
  accountStatusLabel,
  accountTypeLabel,
  currencyAmount,
  maskedIban,
} from './accountPresentation';
import { AccountLoadError, AccountStatus } from './AccountUi';
import { OpenAccountDialog } from './AccountDialogs';
import {
  accountCurrencies,
  accountSorts,
  accountStatuses,
  accountTypes,
  defaultAccountQuery,
  type AccountQuery,
} from './types';
import { useAccountResource } from './useAccountResource';

export function AccountsList({
  query,
  setQuery,
  workspaceQuery,
  allowExport,
  allowOpening,
}: {
  query: AccountQuery;
  setQuery: (query: AccountQuery) => void;
  workspaceQuery: boolean;
  allowExport: boolean;
  allowOpening: boolean;
}) {
  const { t, i18n } = useTranslation();
  const api = useApiClient();
  const navigate = useNavigate();
  const openButton = useRef<HTMLButtonElement>(null);
  const [opening, setOpening] = useState(false);
  const [draft, setDraft] = useState(query);
  const extended = !api || workspaceQuery;
  const load = useCallback(
    (signal: AbortSignal) => getAccountsPage(api, query, extended, signal),
    [api, query, extended]
  );
  const { resource, reload } = useAccountResource(load);
  const data = resource.status === 'ready' ? resource.data : null;

  useEffect(() => {
    if (data?.total != null) {
      const lastPage = Math.max(1, Math.ceil(data.total / query.pageSize));
      if (query.page > lastPage) setQuery({ ...query, page: lastPage });
    }
  }, [data, query, setQuery]);

  const reset = () => {
    const next = { ...defaultAccountQuery, pageSize: query.pageSize };
    setDraft(next);
    setQuery(next);
  };
  const changePage = (page: number) => setQuery({ ...query, page });
  const locale = i18n.resolvedLanguage ?? 'fr';
  const pageStart = (query.page - 1) * query.pageSize;
  const count = data?.items.length ?? 0;
  let summary = '';
  if (data && count > 0) {
    summary =
      data.total === null
        ? t('accounts.rowsOnPage', { count, page: query.page })
        : t('accounts.rowRange', {
            first: pageStart + 1,
            last: pageStart + count,
            total: data.total,
          });
  }
  return (
    <div className="accounts-workspace">
      <header className="bank-page-header accounts-heading">
        <div>
          <h1>{t('accounts.title')}</h1>
          <p>{t('accounts.subtitle')}</p>
        </div>
        {allowOpening && (
          <Button
            ref={openButton}
            type="button"
            onClick={() => setOpening(true)}
          >
            <Plus size={16} aria-hidden="true" /> {t('accounts.openAccount')}
          </Button>
        )}
      </header>

      <form
        className="bank-panel accounts-filters"
        aria-label={t('accounts.filters')}
        onSubmit={(event) => {
          event.preventDefault();
          setQuery({
            ...draft,
            search: draft.search.trim(),
            pageSize: query.pageSize,
            page: 1,
          });
        }}
      >
        <label className="accounts-search">
          {t('accounts.search')}
          <input
            type="search"
            maxLength={120}
            value={draft.search}
            placeholder={t('accounts.searchPlaceholder')}
            onChange={(event) =>
              setDraft({ ...draft, search: event.target.value })
            }
          />
        </label>
        <label>
          <span id="accounts-status-label">{t('accounts.statusFilter')}</span>
          <select
            aria-labelledby="accounts-status-label"
            value={draft.status}
            onChange={(event) =>
              setDraft({ ...draft, status: event.target.value })
            }
          >
            <option value="">{t('accounts.allStatuses')}</option>
            {accountStatuses.map((status) => (
              <option value={status} key={status}>
                {accountStatusLabel(status, t)}
              </option>
            ))}
          </select>
        </label>
        {extended && (
          <>
            <label>
              {t('accounts.typeFilter')}
              <select
                value={draft.type}
                onChange={(event) =>
                  setDraft({ ...draft, type: event.target.value })
                }
              >
                <option value="">{t('accounts.allTypes')}</option>
                {accountTypes.map((type) => (
                  <option value={type} key={type}>
                    {accountTypeLabel(type, t)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {t('accounts.currencyFilter')}
              <select
                value={draft.currency}
                onChange={(event) =>
                  setDraft({ ...draft, currency: event.target.value })
                }
              >
                <option value="">{t('accounts.allCurrencies')}</option>
                {accountCurrencies.map((currency) => (
                  <option key={currency}>{currency}</option>
                ))}
              </select>
            </label>
            <label>
              {t('accounts.sort')}
              <select
                value={draft.sort}
                onChange={(event) =>
                  setDraft({
                    ...draft,
                    sort: event.target.value as AccountQuery['sort'],
                  })
                }
              >
                {accountSorts.map((sort) => (
                  <option value={sort} key={sort}>
                    {t('accounts.sortOptions.' + sort)}
                  </option>
                ))}
              </select>
            </label>
          </>
        )}
        <div className="account-actions">
          <Button type="submit" size="sm">
            {t('accounts.applyFilters')}
          </Button>
          <Button type="button" size="sm" variant="secondary" onClick={reset}>
            {t('accounts.clearFilters')}
          </Button>
        </div>
      </form>

      {resource.status === 'error' ? (
        <AccountLoadError error={resource.error} onRetry={reload} />
      ) : (
        <section
          className="bank-panel accounts-results"
          aria-labelledby="accounts-results"
          aria-busy={resource.status === 'loading'}
        >
          <div className="accounts-results-heading">
            <div>
              <h2 className="bank-section-title" id="accounts-results">
                {t('accounts.directory')}
              </h2>
              <p className="bank-body-note accounts-summary" role="status">
                {summary}
              </p>
            </div>
            {allowExport && (
              <Button
                type="button"
                size="sm"
                variant="secondary"
                disabled={!count}
                onClick={() => {
                  if (data?.items.length)
                    downloadBlob(
                      'comptes-page-' + query.page + '.csv',
                      accountCsv(data.items, t)
                    );
                }}
              >
                <ArrowDownToLine size={15} aria-hidden="true" />{' '}
                {t('accounts.exportPage')}
              </Button>
            )}
          </div>
          {resource.status === 'loading' ? (
            <ModuleLoadingFallback message={t('accounts.loading')} />
          ) : !count ? (
            <div className="accounts-empty">
              <p>{t('accounts.noAccounts')}</p>
              <Button type="button" variant="secondary" onClick={reset}>
                {t('accounts.clearFilters')}
              </Button>
            </div>
          ) : (
            <table className="accounts-table">
              <caption className="sr-only">{t('accounts.directory')}</caption>
              <thead>
                <tr>
                  <th scope="col">{t('accounts.holder')}</th>
                  <th scope="col" className="account-table-secondary">
                    {t('accounts.typeFilter')}
                  </th>
                  <th scope="col">{t('accounts.statusFilter')}</th>
                  <th scope="col" className="account-table-secondary">
                    IBAN
                  </th>
                  <th scope="col" className="account-amount">
                    {t('accounts.balance')}
                  </th>
                </tr>
              </thead>
              <tbody>
                {data?.items.map((account) => (
                  <tr key={account.id}>
                    <th scope="row" data-table-cell>
                      <Link
                        className="bank-action-link"
                        to={'/accounts/' + encodeURIComponent(account.id)}
                      >
                        {account.holder}
                      </Link>
                      <span className="account-reference">{account.id}</span>
                    </th>
                    <td data-table-cell className="account-table-secondary">
                      {accountTypeLabel(account.type, t)}
                    </td>
                    <td data-table-cell>
                      <AccountStatus status={account.status} />
                    </td>
                    <td
                      data-table-cell
                      className="account-table-secondary account-reference"
                    >
                      {maskedIban(account.iban)}
                    </td>
                    <td data-table-cell className="account-amount">
                      {currencyAmount(
                        account.balance,
                        account.currency,
                        locale
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <div className="accounts-pagination">
            <label>
              {t('accounts.pageSize')}
              <select
                value={query.pageSize}
                onChange={(event) =>
                  setQuery({
                    ...query,
                    pageSize: Number(event.target.value),
                    page: 1,
                  })
                }
              >
                {[10, 25, 50].map((size) => (
                  <option key={size}>{size}</option>
                ))}
              </select>
            </label>
            <nav
              aria-label={t('accounts.pagination')}
              className="account-actions"
            >
              <Button
                type="button"
                size="sm"
                variant="secondary"
                disabled={query.page === 1 || !data}
                aria-label={t('accounts.previousPage')}
                onClick={() => changePage(query.page - 1)}
              >
                <ChevronLeft size={16} aria-hidden="true" />
              </Button>
              <span>{t('accounts.page', { page: query.page })}</span>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                disabled={!data?.hasNext}
                aria-label={t('accounts.nextPage')}
                onClick={() => changePage(query.page + 1)}
              >
                <ChevronRight size={16} aria-hidden="true" />
              </Button>
            </nav>
          </div>
        </section>
      )}

      {opening && allowOpening && (
        <OpenAccountDialog
          trigger={openButton}
          onClose={() => setOpening(false)}
          onCreated={(account) => {
            setOpening(false);
            navigate('/accounts/' + encodeURIComponent(account.id));
          }}
        />
      )}
    </div>
  );
}
