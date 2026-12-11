import { z } from 'zod';
import {
  accountCurrencies,
  accountTypes,
  type Account,
} from '../../modules/accounts/types';

const storageKey = 'bankui-demo-accounts-v1';

export const demoHolders = [
  'Dupont Marie',
  'SAS TechFinance',
  'Martin Paul',
  'Martin Sophie',
  'Camille Laurent',
  'Alex Robin',
  'Atelier Nord',
  'Lou Bernard',
] as const;

const newDemoAccount = z.object({
  holder: z.enum(demoHolders),
  type: z.enum(accountTypes),
  currency: z.enum(accountCurrencies),
});
export type DemoAccountInput = z.infer<typeof newDemoAccount>;

const saved = z.object({
  created: z.array(newDemoAccount).max(50),
  changes: z.record(
    z.string().regex(/^ACC-(\d{4})$/),
    z.object({
      status: z.enum(['Actif', 'Suspendu']),
      revision: z.number().int().min(2),
    })
  ),
});
type DemoState = z.infer<typeof saved>;
let fallback: DemoState = { created: [], changes: {} };
let storageUnavailable = false;

const fixtures: Account[] = Array.from({ length: 28 }, (_, index) => {
  const serial = String(index + 1).padStart(4, '0');
  return {
    id: 'ACC-' + serial,
    holder: demoHolders[index % demoHolders.length],
    iban: 'FR00 DEMO 0000 0000 0000 ' + serial,
    type: (['Courant', 'Entreprise', 'Épargne'] as const)[index % 3],
    status:
      index === 2 || (index >= 4 && index % 7 === 0)
        ? 'Suspendu'
        : index >= 4 && index % 9 === 0
          ? 'Clôturé'
          : 'Actif',
    balance:
      [3540.75, 987654.12, 12000, 2450.5][index] ??
      (index % 6 === 0 ? -1 : 1) * (index * 931.25 + 502.18),
    currency:
      index < 4 ? 'EUR' : accountCurrencies[index % accountCurrencies.length],
  };
});

function read(): DemoState {
  if (storageUnavailable) return fallback;
  try {
    const raw = sessionStorage.getItem(storageKey);
    if (!raw) return { created: [], changes: {} };
    const result = saved.safeParse(JSON.parse(raw));
    return result.success ? result.data : { created: [], changes: {} };
  } catch {
    return fallback;
  }
}

function persist(state: DemoState) {
  fallback = state;
  try {
    sessionStorage.setItem(storageKey, JSON.stringify(state));
  } catch {
    storageUnavailable = true;
  }
}

export function demoAccounts(state = read()): Account[] {
  const created = state.created.map((input, index): Account => {
    const serial = String(fixtures.length + index + 1).padStart(4, '0');
    return {
      ...input,
      id: 'ACC-' + serial,
      iban: 'FR00 DEMO 0000 0000 0000 ' + serial,
      status: 'Actif',
      balance: 0,
    };
  });
  return [...fixtures, ...created].map((account) => {
    const change = state.changes[account.id];
    return {
      ...account,
      status: change?.status ?? account.status,
      revision: String(change?.revision ?? 1),
    };
  });
}

export function openDemoAccount(input: DemoAccountInput): Account | null {
  const state = read();
  if (state.created.length >= 50) return null;
  state.created.push(newDemoAccount.parse(input));
  persist(state);
  return demoAccounts(state).at(-1) ?? null;
}

export function changeDemoStatus(
  id: string,
  revision: string,
  status: 'Actif' | 'Suspendu'
): Account | null {
  const state = read();
  const current = demoAccounts(state).find((account) => account.id === id);
  if (
    !current ||
    current.revision !== revision ||
    current.status === status ||
    (current.status !== 'Actif' && current.status !== 'Suspendu')
  ) {
    return null;
  }
  state.changes[id] = { status, revision: Number(revision) + 1 };
  persist(state);
  return { ...current, status, revision: String(state.changes[id].revision) };
}
