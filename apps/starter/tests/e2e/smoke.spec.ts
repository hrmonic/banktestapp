import { test, expect } from '@playwright/test';
import { demoValidConfig, withClientConfig } from './_helpers/config';

const loginPath =
  process.env.BANKUI_E2E_PREVIEW === '1' ? '/#/login' : '/login';

test('login et accès au dashboard (admin par défaut)', async ({ page }) => {
  // Fournit une configuration de démo stable pour éviter toute dépendance
  // à un fichier client.config.json externe pendant les tests.
  await withClientConfig(page, demoValidConfig);

  // Va directement sur la page de login pour éviter toute ambiguïté de routing.
  await page.goto(loginPath);

  // Attend explicitement que le formulaire de login soit prêt.
  await page.getByLabel(/email/i).waitFor();

  await page.getByLabel(/email/i).fill('demo@bank.test');
  await page.getByLabel(/mot de passe/i).fill('password');
  await page.getByRole('button', { name: /se connecter/i }).click();

  await expect(
    page.getByRole('heading', { name: 'Tableau de bord', exact: true })
  ).toBeVisible();
});

test('navigation entre modules activés pour un admin', async ({ page }) => {
  await withClientConfig(page, demoValidConfig);

  await page.goto(loginPath);

  await page.getByLabel(/email/i).waitFor();
  await page.getByLabel(/email/i).fill('demo@bank.test');
  await page.getByLabel(/mot de passe/i).fill('password');
  await page.getByRole('button', { name: /se connecter/i }).click();

  // Accès au module Transactions via la sidebar
  await page
    .getByRole('navigation', { name: 'Navigation principale' })
    .getByRole('link', { name: 'Transactions', exact: true })
    .click();
  await expect(
    page.getByRole('heading', { name: /historique des transactions/i })
  ).toBeVisible();
});

test('un utilisateur sans rôle admin ne voit pas Users & Roles', async ({
  page,
}) => {
  await withClientConfig(page, demoValidConfig);

  await page.goto(loginPath);

  await page.getByLabel(/email/i).waitFor();
  // Choisit explicitement un profil non-admin via le sélecteur de la page.
  await page.getByLabel(/profil de démo/i).selectOption('agent-agence');
  await page.getByLabel(/email/i).fill('demo@bank.test');
  await page.getByLabel(/mot de passe/i).fill('password');
  await page.getByRole('button', { name: /se connecter/i }).click();

  await expect(
    page.getByRole('heading', { name: 'Tableau de bord', exact: true })
  ).toBeVisible();
  // Le lien Users & Roles ne doit pas être présent pour un user standard
  await expect(
    page.getByRole('link', { name: 'Utilisateurs et rôles', exact: true })
  ).toHaveCount(0);
});

test('confirme une approbation de démonstration et actualise la liste', async ({
  page,
}) => {
  await withClientConfig(page, {
    ...demoValidConfig,
    modules: { ...demoValidConfig.modules, approvals: { enabled: true } },
  });
  await page.goto(loginPath);
  await page.getByLabel(/email/i).fill('demo@bank.test');
  await page.getByLabel(/mot de passe/i).fill('password');
  await page.getByRole('button', { name: /se connecter/i }).click();
  await page
    .getByRole('navigation', { name: 'Navigation principale' })
    .getByRole('link', { name: 'Approbations' })
    .click();
  const approval = page.getByRole('row').filter({ hasText: 'APP-001' });
  await approval
    .getByRole('button', { name: 'Approuver', exact: true })
    .click();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Approuver', exact: true })
    .click();
  await expect(approval).toHaveCount(0);
  await expect(
    page.getByRole('row').filter({ hasText: 'APP-002' })
  ).toBeVisible();
});
