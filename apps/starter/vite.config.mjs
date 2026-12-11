import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';

export default defineConfig({
  base: './',
  plugins: [react()],
  resolve: {
    alias: {
      '@': resolve(__dirname, './src'),
      '@bank/ui': resolve(__dirname, '../../packages/ui/src/index.tsx'),
    },
  },
  server: { port: 5173, host: '127.0.0.1' },
  /**
   * Par défaut Vite utilise les loaders esbuild adaptés (.ts, .tsx, .js, .jsx).
   * Ne pas forcer un loader unique pour tout le src afin que .ts/.tsx soient
   * compilés en TypeScript. Les fichiers .js contenant du JSX doivent être
   * en .jsx ou .tsx (migration vers 100 % TS).
   */
  build: {
    outDir: 'dist',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          router: ['react-router-dom'],
          forms: ['react-hook-form', 'zod'],
          i18n: ['i18next', 'react-i18next'],
          ui: ['@bank/ui'],
        },
      },
    },
  },
  define: { __APP_VERSION__: JSON.stringify(process.env.npm_package_version) },
  optimizeDeps: { exclude: ['lucide-react'] },
});
