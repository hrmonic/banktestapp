import { describe, expect, it } from 'vitest';
import { mapOidcIdentity } from '../../src/lib/auth/oidcIdentity';
import { createMemoryStateStore } from '../../src/lib/auth/memoryStore';
import { csvLine } from '../../src/lib/export/csvExport';
import { getQuickExportItems } from '../../src/lib/useQuickExport';
import type { ClientConfig } from '../../src/lib/config/clientConfig';

describe('Frontières BankUI', () => {
  it('attribue uniquement le profil BankUI explicitement reconnu', () => {
    expect(
      mapOidcIdentity({
        sub: 'synthetic-01',
        role: 'agent-agence',
        name: 'Test',
      })
    ).toEqual({
      name: 'Test',
      profile: 'agent-agence',
      roles: [],
    });
    expect(mapOidcIdentity({ sub: 'synthetic-02' })).toBeNull();
    expect(
      mapOidcIdentity({ sub: 'synthetic-03', role: 'external-profile' })
    ).toBeNull();
    expect(mapOidcIdentity({ role: 'admin-backoffice' })).toBeNull();
    expect(
      mapOidcIdentity({
        sub: 'synthetic-04',
        role: 'agent-agence',
        profile: 'admin-backoffice',
      })
    ).toBeNull();
  });

  it('isole et efface les données entre gestionnaires de session', async () => {
    const session = createMemoryStateStore();
    const another = createMemoryStateStore();
    await session.set('session', 'fixture');
    expect(await another.get('session')).toBeNull();
    expect(await session.remove('session')).toBe('fixture');
    expect(await session.getAllKeys()).toEqual([]);
  });

  it('préserve les nombres et sérialise le texte comme texte littéral', () => {
    expect(csvLine(['Crédit, achat', -12.5, 'Agence "Nord"'])).toBe(
      '"Crédit, achat",-12.5,"Agence ""Nord"""'
    );
    expect(csvLine(['=texte', ' +texte', '\tlibellé'])).toBe(
      "'=texte,' +texte,'\tlibellé"
    );
  });

  it('ne propose que les exports des modules accessibles et configurés', () => {
    const config: ClientConfig = {
      branding: { name: 'BankUI' },
      api: { baseUrl: 'https://api.example.test' },
      modules: { accounts: { exportEnabled: false }, audit: {}, reports: {} },
    };
    expect(
      getQuickExportItems(config, ['/accounts', '/reports']).map(
        (item) => item.module
      )
    ).toEqual(['reports']);
    expect(getQuickExportItems(config, ['/transactions'])).toEqual([]);
  });
});
