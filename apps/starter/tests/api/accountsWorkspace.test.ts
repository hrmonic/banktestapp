import { http, HttpResponse } from 'msw';
import { createApiClient } from '../../src/lib/api/apiClient';
import {
  getAccountById,
  getAccountsPage,
  updateAccountStatus,
} from '../../src/lib/adapters/accountsAdapter';
import { defaultAccountQuery } from '../../src/modules/accounts/types';
import { server } from '../setup';
import { testClientConfig } from '../testConfig';

const fixture = {
  id: 'ACC-0001',
  holder: 'Compte de test',
  iban: 'FR00 DEMO 0000 0001',
  balance: 100,
  currency: 'EUR',
  type: 'Courant',
  status: 'Actif',
  revision: 'v1',
};

it('transmet les filtres au backend de registre et utilise le total du serveur', async () => {
  server.use(
    http.get('https://api.test.com/accounts', ({ request }) => {
      const query = new URL(request.url).searchParams;
      expect(Object.fromEntries(query)).toEqual({
        search: 'Compte',
        status: 'Actif',
        page: '1',
        limit: '10',
        view: 'workspace',
        sort: 'holder',
        type: 'Courant',
        currency: 'EUR',
      });
      return HttpResponse.json({ items: [fixture], total: 1 });
    })
  );
  const page = await getAccountsPage(
    createApiClient(testClientConfig),
    {
      ...defaultAccountQuery,
      search: 'Compte',
      status: 'Actif',
      type: 'Courant',
      currency: 'EUR',
      sort: 'holder',
    },
    true
  );
  expect(page).toEqual({ items: [fixture], total: 1, hasNext: false });
});

it('n’annonce pas une page inexistante quand l’API historique renvoie une dernière page pleine', async () => {
  server.use(
    http.get('https://api.test.com/accounts', ({ request }) =>
      HttpResponse.json(
        new URL(request.url).searchParams.get('page') === '1' ? [fixture] : []
      )
    )
  );
  const page = await getAccountsPage(
    createApiClient(testClientConfig),
    { ...defaultAccountQuery, pageSize: 1 },
    false
  );
  expect(page).toEqual({ items: [fixture], total: null, hasNext: false });
});

it('distingue l’absence de compte d’un refus de lecture', async () => {
  server.use(
    http.get(
      'https://api.test.com/accounts/:id',
      ({ params }) =>
        new HttpResponse(null, { status: params.id === 'ACC-0001' ? 403 : 404 })
    )
  );
  const api = createApiClient(testClientConfig);
  await expect(getAccountById('ACC-0001', api)).rejects.toMatchObject({
    status: 403,
  });
  await expect(getAccountById('ACC-0002', api)).resolves.toBeNull();
});

it('utilise la version et le motif fournis pour effectuer une seule mutation de statut', async () => {
  const change = {
    status: 'Suspendu',
    revision: 'v1',
    reason: 'review',
  } as const;
  let calls = 0;
  server.use(
    http.put(
      'https://api.test.com/accounts/ACC-0001/status',
      async ({ request }) => {
        calls++;
        expect(await request.json()).toEqual(change);
        return HttpResponse.json({
          ...fixture,
          status: 'Suspendu',
          revision: 'v2',
        });
      }
    )
  );
  await expect(
    updateAccountStatus(createApiClient(testClientConfig), fixture.id, change)
  ).resolves.toMatchObject({
    status: 'Suspendu',
    revision: 'v2',
  });
  expect(calls).toBe(1);
});
