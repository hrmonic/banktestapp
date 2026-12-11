import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';

export default defineConfig({
  plugins: [react({ include: /\.(jsx|tsx)$/, fastRefresh: false })],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./apps/starter/tests/setup.ts'],
    exclude: [
      '**/node_modules/**',
      '**/dist/**',
      '**/.{git,cache,output,vitest}/**',
      'apps/starter/tests/e2e/**',
    ],
    coverage: {
      provider: 'v8',
      reporter: ['text-summary', 'lcov', 'html'],
      include: [
        'apps/starter/src/**/*.{ts,tsx}',
        'packages/ui/src/**/*.{ts,tsx}',
      ],
      thresholds: {
        lines: 35,
        branches: 28,
        'apps/starter/src/lib/auth/oidcIdentity.ts': {
          lines: 95,
          branches: 85,
        },
        'apps/starter/src/lib/security/profilePermissions.ts': {
          lines: 95,
          branches: 85,
        },
      },
    },
  },
  resolve: {
    alias: {
      '@': resolve(__dirname, './apps/starter/src'),
      '@bank/ui': resolve(__dirname, './packages/ui/src'),
    },
  },
});
