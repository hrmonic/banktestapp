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
  await withClientConfig(page, {
    ...demoValidConfig,
    modules: { ...demoValidConfig.modules, accounts: { enabled: true } },
  });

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
  await page
    .getByRole('navigation', { name: 'Navigation principale' })
    .getByRole('link', { name: 'Comptes', exact: true })
    .click();
  await page
    .getByRole('row')
    .filter({ hasText: 'ACC-0001' })
    .getByRole('link', { name: 'Dupont Marie' })
    .click();
  await expect(
    page.getByRole('heading', { name: 'Dupont Marie', exact: true })
  ).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Suspendre le compte' })
  ).toHaveCount(0);
  await expect(
    page.getByRole('heading', { name: 'Dernières opérations' })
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

test('filtre les comptes, ouvre une fiche et change son statut en démonstration', async ({
  page,
}) => {
  await withClientConfig(page, {
    ...demoValidConfig,
    modules: { ...demoValidConfig.modules, accounts: { enabled: true } },
  });
  await page.goto(loginPath);
  await page.getByLabel(/email/i).fill('demo@bank.test');
  await page.getByLabel(/mot de passe/i).fill('password');
  await page.getByRole('button', { name: /se connecter/i }).click();
  await page
    .getByRole('navigation', { name: 'Navigation principale' })
    .getByRole('link', { name: 'Comptes', exact: true })
    .click();
  await expect(page.getByText('1–10 sur 28')).toBeVisible();
  await page.getByRole('searchbox', { name: 'Recherche' }).fill('ACC-0001');
  await page.getByLabel('Statut', { exact: true }).selectOption('Actif');
  await page.getByRole('button', { name: 'Appliquer', exact: true }).click();
  await expect(page.getByText('1–1 sur 1')).toBeVisible();
  await page.getByRole('link', { name: 'Dupont Marie' }).click();
  await expect(
    page.getByRole('heading', { name: 'Dernières opérations' })
  ).toBeVisible();
  await expect(page.getByText('•••• 0001')).toBeVisible();
  await page.getByRole('button', { name: 'Suspendre le compte' }).click();
  const dialog = page.getByRole('dialog', { name: 'Suspendre le compte' });
  await dialog.getByLabel('Motif de la modification').selectOption('review');
  await dialog.getByRole('button', { name: 'Suspendre le compte' }).click();
  await expect(
    page.getByRole('button', { name: 'Réactiver le compte' })
  ).toBeVisible();
  await page.getByRole('link', { name: 'Retour aux comptes' }).click();
  await expect(
    page.getByText('Aucun compte ne correspond à ces critères.')
  ).toBeVisible();
  await expect(page.getByLabel('Statut', { exact: true })).toHaveValue('Actif');
});
