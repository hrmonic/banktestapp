/**
 * Point d'entrée de l'application.
 * Config chargée une fois, puis choix du provider d'auth (démo vs OIDC).
 */
import './lib/i18n';
import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, HashRouter } from 'react-router-dom';
import { ConfigProvider } from '@/lib/config/ConfigContext';
import { ConfigGate } from '@/lib/config/ConfigGate';
import './index.css';
import './workspace.css';

const root = document.getElementById('root');
if (!root) throw new Error('Root element #root not found');

const Router =
  import.meta.env.MODE === 'production' ? HashRouter : BrowserRouter;

ReactDOM.createRoot(root).render(
  <React.StrictMode>
    <Router>
      <ConfigProvider>
        <ConfigGate />
      </ConfigProvider>
    </Router>
  </React.StrictMode>
);
