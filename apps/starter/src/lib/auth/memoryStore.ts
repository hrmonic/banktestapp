import type { StateStore } from 'oidc-client-ts';

/** Un store distinct par gestionnaire. Aucun jeton ne survit à la page. */
export function createMemoryStateStore(): StateStore {
  const values = new Map<string, string>();
  return {
    async get(key) {
      return values.get(key) ?? null;
    },
    async set(key, value) {
      values.set(key, value);
    },
    async remove(key) {
      const value = values.get(key) ?? null;
      values.delete(key);
      return value;
    },
    async getAllKeys() {
      return [...values.keys()];
    },
  };
}
