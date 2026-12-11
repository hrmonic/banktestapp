import React, { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Routes,
  Route,
  Link,
  useLocation,
  useOutletContext,
} from 'react-router-dom';
import { AlertCircle, ArrowUpRight } from 'lucide-react';
import { Button, Card } from '@bank/ui';
import { usePerfMetrics } from '../../lib/perf/usePerfMetrics';
import { useAuth } from '../../lib/auth/authProvider';
import { MiniLineChart } from '../../components/charts/MiniLineChart';
import { TrendIndicator } from '../../components/charts/TrendIndicator';
import { getActiveRole } from './roleCopy';
import { useApiClient } from '../../lib/api/useApiClient';
import { useDashboardData } from './useDashboardData';
import { DashboardRoleBlock } from './DashboardRoleBlock';
import type { BankModule } from '../../core/types';

function DashboardHome(): React.ReactElement {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const { hash } = useLocation();
  const modulePaths = useOutletContext<string[] | null>();
  usePerfMetrics('dashboard');
  const api = useApiClient();
  const { data, loadError, isLoading, loadData } = useDashboardData(api);
  const {
    kpis,
    alerts,
    balanceHistory,
    transactionsByType,
    recentActivity,
    nextSuggestedActions,
  } = data;

  useEffect(() => {
    if (hash === '#alertes' && !isLoading) {
      const section = document.getElementById('alertes');
      section?.focus({ preventScroll: true });
      section?.scrollIntoView?.({ block: 'start' });
    }
  }, [hash, isLoading]);

  function canOpen(to: string) {
    const path = to.split(/[?#]/, 1)[0];
    return (
      path.startsWith('/') &&
      !path.startsWith('//') &&
      (modulePaths == null ||
        modulePaths.some(
          (base) => path === base || path.startsWith(base + '/')
        ))
    );
  }

  const role = getActiveRole(user?.profile);
  const actions = nextSuggestedActions.filter((action) => canOpen(action.to));
  const locale = i18n.resolvedLanguage ?? 'fr-FR';
  const number = new Intl.NumberFormat(locale);
  const money = new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 2,
    minimumFractionDigits: 0,
  });
  const percent = new Intl.NumberFormat(locale, {
    style: 'percent',
    maximumFractionDigits: 2,
  });
  const emptyMetric = isLoading ? '…' : t('dashboard.unavailable');
  const metrics = [
    {
      label: t('dashboard.balance'),
      value: kpis ? money.format(kpis.totalBalance) : emptyMetric,
      change: kpis?.balanceTrend,
    },
    {
      label: t('dashboard.activeAccounts'),
      value: kpis ? number.format(kpis.activeAccounts) : emptyMetric,
      change: kpis?.accountsTrend,
    },
    {
      label: t('dashboard.incidentRate'),
      value: kpis ? percent.format(kpis.incidentRate) : emptyMetric,
      change: kpis?.incidentTrend,
      lowerIsBetter: true,
    },
  ];
  const maxTransactions = Math.max(
    1,
    ...transactionsByType.map((item) => item.value)
  );
  const statusText = (emptyKey: string) =>
    isLoading ? t('dashboard.loading') : t(emptyKey);

  return (
    <div className="bank-dashboard" aria-busy={isLoading}>
      <header className="bank-page-header">
        <h1>{t('dashboard.title')}</h1>
        <p>{t('dashboard.intro')}</p>
      </header>

      {loadError ? (
        <Card
          variant="error"
          title={t('common.loadErrorTitle')}
          description={loadError}
        >
          <Button type="button" variant="primary" onClick={loadData}>
            {t('common.retry')}
          </Button>
        </Card>
      ) : (
        <>
          <section
            aria-label={t('dashboard.indicators')}
            className="bank-panel bank-metric-strip"
          >
            {metrics.map((metric, index) => (
              <div key={metric.label} className="bank-metric">
                <p className="bank-metric-title">{metric.label}</p>
                <p className="bank-metric-value">{metric.value}</p>
                {metric.change != null && (
                  <TrendIndicator
                    value={metric.change}
                    lowerIsBetter={metric.lowerIsBetter}
                  />
                )}
                {index === 0 && balanceHistory.length > 0 && (
                  <div className="bank-metric-chart">
                    <MiniLineChart
                      data={balanceHistory}
                      height={44}
                      color="var(--bank-chart-fill)"
                    />
                  </div>
                )}
              </div>
            ))}
          </section>

          <div className={actions.length ? 'bank-dashboard-grid' : undefined}>
            {actions.length > 0 && (
              <section
                className="bank-panel"
                aria-labelledby="dashboard-actions"
              >
                <h2 id="dashboard-actions" className="bank-section-title">
                  {t('dashboard.nextActionsTitle')}
                </h2>
                <ul className="bank-action-list">
                  {actions.map((action) => (
                    <li key={action.id}>
                      <Link
                        className="bank-action-link"
                        to={
                          action.fragment
                            ? action.to + '#' + action.fragment
                            : action.to
                        }
                      >
                        {action.label}{' '}
                        <ArrowUpRight
                          size={13}
                          className="inline"
                          aria-hidden="true"
                        />
                      </Link>
                      <p className="bank-body-note">{action.description}</p>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            <DashboardRoleBlock
              role={{
                ...role,
                actions: role.actions.filter((action) => canOpen(action.to)),
              }}
            />
          </div>

          <div className="bank-dashboard-grid">
            <section
              className="bank-panel"
              aria-labelledby="dashboard-activity"
            >
              <h2 id="dashboard-activity" className="bank-section-title">
                {t('dashboard.recentActivity')}
              </h2>
              {recentActivity.length === 0 ? (
                <p className="bank-body-note">
                  {statusText('dashboard.noActivity')}
                </p>
              ) : (
                <ul className="bank-activity-list">
                  {recentActivity.map((activity) => (
                    <li className="bank-activity-item" key={activity.id}>
                      <div>
                        <strong>{activity.title}</strong>
                        <p className="bank-body-note">{activity.description}</p>
                        {activity.link && canOpen(activity.link) && (
                          <Link className="bank-text-link" to={activity.link}>
                            {t('dashboard.activityDetails')}
                          </Link>
                        )}
                      </div>
                      <span className="bank-activity-time">
                        {activity.time}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
            <section
              className="bank-panel"
              aria-labelledby="dashboard-transactions"
            >
              <h2 id="dashboard-transactions" className="bank-section-title">
                {t('dashboard.transactionsByType')}
              </h2>
              {transactionsByType.length === 0 ? (
                <p className="bank-body-note">
                  {statusText('dashboard.noTransactions')}
                </p>
              ) : (
                <ul className="bank-chart-list">
                  {transactionsByType.map((item) => (
                    <li key={item.label}>
                      <span>{item.label}</span>
                      <strong>{number.format(item.value)}</strong>
                      <span className="bank-chart-track" aria-hidden="true">
                        <span
                          className="bank-chart-fill"
                          style={{
                            width:
                              Math.max(
                                0,
                                (item.value / maxTransactions) * 100
                              ) + '%',
                          }}
                        />
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          <section
            className="bank-dashboard-section bank-panel"
            id="alertes"
            tabIndex={-1}
            aria-labelledby="dashboard-alerts"
          >
            <h2 className="bank-section-title" id="dashboard-alerts">
              {t('dashboard.alerts')}
            </h2>
            {alerts.length === 0 ? (
              <p className="bank-body-note">
                {statusText('dashboard.noAlerts')}
              </p>
            ) : (
              <ul className="bank-alert-list">
                {alerts.map((alert) => (
                  <li key={alert.id}>
                    <div className="bank-alert-title">
                      <AlertCircle
                        size={15}
                        className="mr-1 inline"
                        aria-hidden="true"
                      />
                      {alert.title}
                    </div>
                    <p className="bank-body-note">
                      {alert.type} · {alert.description}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}

function DashboardRoutes(): React.ReactElement {
  return (
    <Routes>
      <Route index element={<DashboardHome />} />
    </Routes>
  );
}

const dashboardModule: BankModule = {
  id: 'dashboard',
  name: 'Dashboard',
  basePath: '/dashboard',
  routes: DashboardRoutes,
  sidebarItems: [{ label: 'Dashboard', to: '/dashboard', order: 0 }],
};

export default dashboardModule;
