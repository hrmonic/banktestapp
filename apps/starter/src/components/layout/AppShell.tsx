/**
 * Shell principal du backoffice : sidebar (nav issue du registry) + zone de contenu.
 * Sur mobile : sidebar en drawer (ouvert par bouton menu), skip link et focus pour a11y.
 */
import React, { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation, useNavigate, Outlet } from 'react-router-dom';
import * as Dialog from '@radix-ui/react-dialog';
import {
  ArrowLeftRight,
  ClipboardCheck,
  FileBarChart,
  LayoutDashboard,
  Menu,
  Search,
  ShieldCheck,
  Users,
  WalletCards,
  X,
} from 'lucide-react';
import { getSidebarItems } from '../../modules/registry';
import { PageLayout, Button } from '@bank/ui';
import { useEffectivePermissions } from '../../lib/security/rbac';
import { useAuth } from '../../lib/auth/authProvider';
import {
  useSessionInfo,
  useSessionDurationMinutes,
} from '../../lib/session/SessionContext';
import { SafeHtml } from '../../lib/security/SafeHtml';
import { DemoModeBanner } from '../DemoModeBanner';
import { CommandPalette } from '../CommandPalette/CommandPalette';
import { ExportQuickMenu } from '../ExportQuickMenu/ExportQuickMenu';
import { ThemeSelector } from '../ThemeSelector';
import { ThemeToggleIcon } from '../ThemeToggleIcon';
import { ShortcutHelpModal } from '../ShortcutHelpModal';
import {
  useQuickExport,
  QUICK_EXPORT_ACCOUNTS,
  QUICK_EXPORT_AUDIT_7D,
  QUICK_EXPORT_REPORT,
} from '../../lib/useQuickExport';
import { type ClientConfig } from '../../lib/config/clientConfig';

type AppShellProps = {
  config: ClientConfig | null;
};

const navigationIcons = {
  '/dashboard': LayoutDashboard,
  '/accounts': WalletCards,
  '/transactions': ArrowLeftRight,
  '/approvals': ClipboardCheck,
  '/reports': FileBarChart,
  '/users-roles': Users,
  '/audit': ShieldCheck,
};

const controls = new Set(['/reports', '/users-roles', '/audit']);

function isCurrentModule(pathname: string, route: string): boolean {
  return pathname === route || pathname.startsWith(`${route}/`);
}

function SidebarContent({
  config,
  profileLabel,
  items,
  location,
  onLogout,
  onNavigate,
}: {
  config: ClientConfig | null;
  profileLabel: string;
  items: { to: string; label: string }[];
  location: { pathname: string };
  onLogout: () => void;
  onNavigate: () => void;
}): React.ReactElement {
  const { t } = useTranslation();
  const groups = [
    {
      title: t('shell.navOperations'),
      links: items.filter((item) => !controls.has(item.to)),
    },
    {
      title: t('shell.navControl'),
      links: items.filter((item) => controls.has(item.to)),
    },
  ];

  return (
    <>
      <div className="bank-sidebar-header">
        <div className="bank-brand">
          <span className="bank-brand-mark" aria-hidden="true">
            B
          </span>
          <span className="bank-brand-name">
            {config?.branding?.name != null ? (
              <SafeHtml html={String(config.branding.name)} as="span" />
            ) : (
              'Modular BankUI Studio'
            )}
          </span>
        </div>
        <p className="bank-sidebar-role">{profileLabel}</p>
      </div>
      <nav className="bank-navigation" aria-label={t('shell.navigation')}>
        {groups
          .filter(({ links }) => links.length > 0)
          .map(({ title, links }) => (
            <div className="bank-nav-group" key={title}>
              <p className="bank-nav-caption">{title}</p>
              <ul>
                {links.map(({ to, label }) => {
                  const Icon =
                    navigationIcons[to as keyof typeof navigationIcons];
                  return (
                    <li key={to}>
                      <Link
                        to={to}
                        onClick={onNavigate}
                        className="bank-nav-link"
                        aria-current={
                          isCurrentModule(location.pathname, to)
                            ? 'page'
                            : undefined
                        }
                      >
                        {Icon && <Icon size={16} aria-hidden="true" />}
                        {label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
      </nav>
      <div className="bank-sidebar-footer">
        <ThemeSelector densityOnly />
        <SidebarFooter onLogout={onLogout} />
      </div>
    </>
  );
}

function SidebarFooter({
  onLogout,
}: {
  onLogout: () => void;
}): React.ReactElement {
  const { t } = useTranslation();
  const sessionMinutes = useSessionDurationMinutes();
  const { lastLoginAt, lastLoginOrigin } = useSessionInfo();
  return (
    <>
      {sessionMinutes != null && (
        <p className="bank-sidebar-footnote" aria-live="polite">
          {t('shell.sessionActive', 'Session active depuis {{minutes}} min.', {
            minutes: sessionMinutes,
          })}
        </p>
      )}
      {lastLoginAt != null && (
        <p className="bank-sidebar-footnote">
          {t(
            'shell.lastLogin',
            'Dernière connexion : {{date}} depuis {{origin}}.',
            {
              date: lastLoginAt.toLocaleDateString('fr-FR', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              }),
              origin: lastLoginOrigin ?? 'cet appareil',
            }
          )}
        </p>
      )}
      <Button
        type="button"
        variant="secondary"
        size="sm"
        className="w-full"
        onClick={onLogout}
      >
        {t('shell.logout')}
      </Button>
    </>
  );
}

export function AppShell({ config }: AppShellProps): React.ReactElement {
  const { t } = useTranslation();
  const permissions = useEffectivePermissions();
  const navItems = getSidebarItems(config, permissions).map((item) => ({
    ...item,
    label: t(`shell.modules.${item.to.slice(1)}`, item.label),
  }));
  const { runAction } = useQuickExport();
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const profile = user?.profile ?? '';
  const profileLabel = profile ? t(`shell.roles.${profile}`, profile) : '';
  const activeModule = navItems.find(({ to }) =>
    isCurrentModule(location.pathname, to)
  );
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [shortcutHelpOpen, setShortcutHelpOpen] = useState(false);
  const pendingGRef = useRef(false);
  const pendingGTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const wide = window.matchMedia('(min-width: 1024px)');
    const onResize = () => {
      if (wide.matches) setSidebarOpen(false);
    };
    wide.addEventListener('change', onResize);
    return () => wide.removeEventListener('change', onResize);
  }, []);

  const commandPaletteItems = React.useMemo(
    () => [
      ...navItems,
      { to: QUICK_EXPORT_ACCOUNTS, label: t('exportQuick.templateAccounts') },
      { to: QUICK_EXPORT_AUDIT_7D, label: t('exportQuick.templateAudit7d') },
      { to: QUICK_EXPORT_REPORT, label: t('exportQuick.templateReport') },
    ],
    [navItems, t]
  );

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.isComposing || sidebarOpen) return;
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setCommandPaletteOpen((open) => !open);
        return;
      }
      if (
        e.target instanceof HTMLElement &&
        e.target.closest('input, textarea, select, [contenteditable="true"]')
      )
        return;
      if (e.key === '?' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        setShortcutHelpOpen((open) => !open);
        return;
      }
      if (
        e.key.toLowerCase() === 'g' &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey &&
        !e.repeat
      ) {
        pendingGRef.current = true;
        if (pendingGTimeoutRef.current)
          clearTimeout(pendingGTimeoutRef.current);
        pendingGTimeoutRef.current = setTimeout(() => {
          pendingGRef.current = false;
          pendingGTimeoutRef.current = null;
        }, 800);
        return;
      }
      if (
        pendingGRef.current &&
        e.key >= '1' &&
        e.key <= '7' &&
        !e.ctrlKey &&
        !e.metaKey
      ) {
        const index = parseInt(e.key, 10) - 1;
        if (navItems[index]) {
          e.preventDefault();
          navigate(navItems[index].to);
          pendingGRef.current = false;
          if (pendingGTimeoutRef.current) {
            clearTimeout(pendingGTimeoutRef.current);
            pendingGTimeoutRef.current = null;
          }
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      if (pendingGTimeoutRef.current) clearTimeout(pendingGTimeoutRef.current);
    };
  }, [navItems, navigate, sidebarOpen]);

  const handleLogout = (): void => {
    logout();
    navigate('/login', { replace: true });
  };

  const closeDrawer = (): void => setSidebarOpen(false);

  return (
    <>
      <div className="bank-shell">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:px-3 focus:py-2 focus:bg-white focus:text-slate-950 focus:rounded-md focus:ring-2 focus:ring-primary focus:shadow-lg"
          onClick={(event) => {
            event.preventDefault();
            document.getElementById('main-content')?.focus();
          }}
        >
          {t('shell.skipToContent')}
        </a>

        <aside className="bank-sidebar">
          <SidebarContent
            config={config}
            profileLabel={profileLabel}
            items={navItems}
            location={location}
            onLogout={handleLogout}
            onNavigate={closeDrawer}
          />
        </aside>

        <div className="bank-workspace">
          <header className="bank-topbar">
            <div className="bank-topbar-main">
              <Dialog.Root open={sidebarOpen} onOpenChange={setSidebarOpen}>
                <Dialog.Trigger asChild>
                  <button
                    type="button"
                    className="bank-icon-button bank-mobile-trigger"
                    aria-label={t('shell.openNavigation')}
                  >
                    <Menu size={17} aria-hidden="true" />
                  </button>
                </Dialog.Trigger>
                <Dialog.Portal>
                  <Dialog.Overlay className="bank-nav-overlay" />
                  <Dialog.Content
                    className="bank-nav-drawer"
                    aria-describedby={undefined}
                  >
                    <Dialog.Title className="sr-only">
                      {t('shell.navigation')}
                    </Dialog.Title>
                    <Dialog.Close asChild>
                      <button
                        type="button"
                        className="bank-icon-button bank-nav-dismiss"
                        aria-label={t('shell.closeNavigation')}
                      >
                        <X size={17} aria-hidden="true" />
                      </button>
                    </Dialog.Close>
                    <SidebarContent
                      config={config}
                      profileLabel={profileLabel}
                      items={navItems}
                      location={location}
                      onLogout={handleLogout}
                      onNavigate={closeDrawer}
                    />
                  </Dialog.Content>
                </Dialog.Portal>
              </Dialog.Root>
              <span className="bank-module-title">
                {activeModule?.label ?? 'BankUI'}
              </span>
            </div>
            <div className="bank-topbar-actions">
              <button
                type="button"
                className="bank-search-trigger"
                aria-label={t('shell.searchModules')}
                aria-keyshortcuts="Control+K Meta+K"
                title={t('shell.searchModules') + ' (Ctrl K)'}
                onClick={() => setCommandPaletteOpen(true)}
              >
                <Search size={16} aria-hidden="true" />
                <span>{t('shell.searchModules')}</span>
              </button>
              <ExportQuickMenu />
              <ThemeToggleIcon />
            </div>
          </header>
          <DemoModeBanner />
          <main id="main-content" className="bank-main" tabIndex={-1}>
            <PageLayout>
              <Outlet context={navItems.map(({ to }) => to)} />
            </PageLayout>
          </main>
        </div>

        <CommandPalette
          open={commandPaletteOpen}
          onClose={() => setCommandPaletteOpen(false)}
          items={commandPaletteItems}
          onSelect={(to) => {
            if (to.startsWith('action:')) {
              runAction(to);
            } else {
              navigate(to);
            }
            setCommandPaletteOpen(false);
          }}
        />

        <ShortcutHelpModal
          open={shortcutHelpOpen}
          onClose={() => setShortcutHelpOpen(false)}
          sidebarItems={navItems}
        />
      </div>
    </>
  );
}
