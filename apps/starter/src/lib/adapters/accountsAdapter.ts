import { z } from 'zod';
import { ApiError, type ApiClient } from '../api/apiClient';
import {
  accountSchema,
  defaultAccountQuery,
  type Account,
  type AccountPage,
  type AccountQuery,
  type statusReasons,
} from '../../modules/accounts/types';
import { changeDemoStatus, demoAccounts } from './demoAccounts';

export type ListAccountsParams = {
  status?: string;
  search?: string;
  page?: number;
  limit?: number;
};
const accounts = z.array(accountSchema);
const workspacePage = z.object({
  items: accounts,
  total: z.number().int().nonnegative(),
});

function listParams(params: ListAccountsParams) {
  const query = new URLSearchParams();
  if (params.search) query.set('search', params.search);
  if (params.status) query.set('status', params.status);
  if (params.page != null) query.set('page', String(params.page));
  if (params.limit != null) query.set('limit', String(params.limit));
  return query;
}

const normalize = (value: string) =>
  value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();

function matchingAccounts(query: AccountQuery): Account[] {
  const term = normalize(query.search);
  const compact = term.replace(/[\s-]/g, '');
  return demoAccounts()
    .filter(
      (account) =>
        (!query.status || account.status === query.status) &&
        (!query.type || account.type === query.type) &&
        (!query.currency || account.currency === query.currency) &&
        (!term ||
          normalize(account.holder).includes(term) ||
          (compact !== '' &&
            (normalize(account.id).replace(/-/g, '').includes(compact) ||
              normalize(account.iban).replace(/\s/g, '').includes(compact))))
    )
    .sort((a, b) => {
      const compare =
        query.sort === 'balance'
          ? a.currency.localeCompare(b.currency) || b.balance - a.balance
          : query.sort === 'holder'
            ? a.holder.localeCompare(b.holder, 'fr', { sensitivity: 'base' })
            : 0;
      return compare || a.id.localeCompare(b.id);
    });
}

export async function listAccounts(
  api: ApiClient | null = null,
  params: ListAccountsParams = {},
  signal?: AbortSignal
): Promise<Account[]> {
  if (api) {
    const query = listParams(params).toString();
    return accounts.parse(
      await api.get<unknown>(query ? '/accounts?' + query : '/accounts', {
        signal,
      })
    );
  }
  signal?.throwIfAborted();
  const page = Math.max(1, params.page ?? 1);
  const limit = Math.max(1, params.limit ?? 50);
  return matchingAccounts({
    ...defaultAccountQuery,
    search: params.search ?? '',
    status: params.status ?? '',
  }).slice((page - 1) * limit, page * limit);
}

export async function getAccountsPage(
  api: ApiClient | null,
  query: AccountQuery,
  extended: boolean,
  signal?: AbortSignal
): Promise<AccountPage> {
  const start = (query.page - 1) * query.pageSize;
  if (!api) {
    signal?.throwIfAborted();
    const matches = matchingAccounts(query);
    return {
      items: matches.slice(start, start + query.pageSize),
      total: matches.length,
      hasNext: start + query.pageSize < matches.length,
    };
  }
  const params = {
    search: query.search,
    status: query.status,
    page: query.page,
    limit: query.pageSize,
  };
  if (extended) {
    const search = listParams(params);
    search.set('view', 'workspace');
    search.set('sort', query.sort);
    if (query.type) search.set('type', query.type);
    if (query.currency) search.set('currency', query.currency);
    const page = workspacePage.parse(
      await api.get<unknown>('/accounts?' + search, { signal })
    );
    if (
      page.items.length !==
      Math.max(0, Math.min(query.pageSize, page.total - start))
    ) {
      throw new Error('Invalid accounts pagination');
    }
    return { ...page, hasNext: start + page.items.length < page.total };
  }
  const items = await listAccounts(api, params, signal);
  const hasNext =
    items.length === query.pageSize &&
    (await listAccounts(api, { ...params, page: query.page + 1 }, signal))
      .length > 0;
  return { items, total: null, hasNext };
}

export async function getAccountById(
  id: string,
  api: ApiClient | null = null,
  signal?: AbortSignal
): Promise<Account | null> {
  signal?.throwIfAborted();
  if (!api) return demoAccounts().find((account) => account.id === id) ?? null;
  try {
    const account = accountSchema.parse(
      await api.get<unknown>('/accounts/' + encodeURIComponent(id), { signal })
    );
    if (account.id !== id) throw new Error('Unexpected account reference');
    return account;
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

type StatusChange = {
  status: 'Actif' | 'Suspendu';
  revision: string;
  reason: (typeof statusReasons)[number];
};

export async function updateAccountStatus(
  api: ApiClient | null,
  id: string,
  change: StatusChange,
  signal?: AbortSignal
): Promise<Account> {
  signal?.throwIfAborted();
  if (!api) {
    const changed = changeDemoStatus(id, change.revision, change.status);
    if (!changed) throw new ApiError(409, 'Account updated', false);
    return changed;
  }
  const updated = accountSchema.parse(
    await api.put<unknown>(
      '/accounts/' + encodeURIComponent(id) + '/status',
      change,
      { signal }
    )
  );
  if (
    updated.id !== id ||
    updated.status !== change.status ||
    !updated.revision ||
    updated.revision === change.revision
  ) {
    throw new Error('Invalid update result');
  }
  return updated;
}
