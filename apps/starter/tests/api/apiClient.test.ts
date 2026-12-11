import { describe, it, expect } from 'vitest';
import { createApiClient } from '../../src/lib/api/apiClient';
import type { ClientConfig } from '../../src/lib/config/clientConfig';
import { server } from '../setup';
import { http, HttpResponse } from 'msw';

const baseConfig: ClientConfig = {
  branding: {
    name: 'Demo Bank',
    logo: '/logo.svg',
    primaryColor: '#0055ff',
  },
  modules: {
    dashboard: { enabled: true },
  },
  api: {
    baseUrl: 'https://api.example.com',
    timeout: 5000,
  },
  auth: {
    type: 'oidc',
    issuer: 'https://idp.example.com',
    clientId: 'demo-client-id',
  },
};

describe('apiClient', () => {
  it('rejects absolute URLs', async () => {
    const client = createApiClient(baseConfig);

    await expect(async () => {
      await (client as { get: (url: string) => Promise<unknown> }).get(
        'https://malicious.example.com/evil'
      );
    }).rejects.toThrowError(/Absolute URLs are not allowed/);
  });

  it('prefixes relative paths with api.baseUrl and hits the expected endpoint', async () => {
    const client = createApiClient(baseConfig);

    let calledUrl: string | null = null;

    server.use(
      http.get('https://api.example.com/transactions', ({ request }) => {
        calledUrl = request.url;
        return HttpResponse.json({
          ok: true,
        });
      })
    );

    const result = await client.get<{ ok: boolean }>('/transactions', {
      headers: {
        'X-Test': '1',
      },
    });

    expect(result.ok).toBe(true);
    expect(calledUrl).toBe('https://api.example.com/transactions');
  });

  it('attaches the in-memory credential only for a valid OIDC session', async () => {
    const config: ClientConfig = {
      ...baseConfig,
      auth: {
        type: 'oidc',
        mode: 'oidc',
        issuer: 'https://idp.example.test',
        clientId: 'fixture',
      },
    };
    let token: string | null = 'test-fixture';
    const client = createApiClient(config, () => token);
    let calls = 0;
    server.use(
      http.get('https://api.example.com/transactions', ({ request }) => {
        calls++;
        expect(request.headers.get('authorization')).toBe(
          'Bearer test-fixture'
        );
        expect(request.credentials).toBe('omit');
        expect(request.redirect).toBe('error');
        return HttpResponse.json([]);
      })
    );
    await expect(client.get('/transactions')).resolves.toEqual([]);
    token = null;
    await expect(client.get('/transactions')).rejects.toMatchObject({
      status: 401,
    });
    expect(calls).toBe(1);
  });

  it('retries a transient read and submits a failed write only once', async () => {
    const client = createApiClient({
      ...baseConfig,
      api: { ...baseConfig.api, retry: { count: 1, delayMs: 0 } },
    });
    let reads = 0;
    let writes = 0;
    server.use(
      http.get('https://api.example.com/approvals', () => {
        if (++reads === 1) return new HttpResponse(null, { status: 503 });
        return HttpResponse.json([]);
      }),
      http.post('https://api.example.com/approvals/APP-001/approve', () => {
        writes++;
        return HttpResponse.json(
          { detail: 'Internal upstream detail' },
          { status: 503 }
        );
      })
    );
    await expect(client.get('/approvals')).resolves.toEqual([]);
    await expect(
      client.post('/approvals/APP-001/approve', {})
    ).rejects.toMatchObject({
      status: 503,
      message: 'Le service ne répond pas correctement.',
    });
    expect(reads).toBe(2);
    expect(writes).toBe(1);
  });
});
