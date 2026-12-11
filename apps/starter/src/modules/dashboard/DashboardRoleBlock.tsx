/**
 * Bloc "Mon rôle" du dashboard : titre, description, actions rapides.
 * Composant présentiel uniquement (pas de logique métier).
 */
import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import type { RoleCopy } from './roleCopy';

type DashboardRoleBlockProps = {
  role: RoleCopy;
};

export function DashboardRoleBlock({
  role,
}: DashboardRoleBlockProps): React.ReactElement {
  const { t } = useTranslation();
  return (
    <section className="bank-panel" aria-labelledby="dashboard-role">
      <h2 className="bank-section-title" id="dashboard-role">
        {t('dashboard.role')}
      </h2>
      <p className="bank-role-title">{role.title}</p>
      <p className="bank-body-note">{role.description}</p>
      {role.actions.length > 0 && (
        <div className="bank-quick-links">
          {role.actions.map((action) => (
            <Link key={action.to} to={action.to} className="bank-icon-button">
              {action.label}
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
