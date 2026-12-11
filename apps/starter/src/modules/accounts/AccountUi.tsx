import { useTranslation } from 'react-i18next';
import { Button, Card } from '@bank/ui';
import { ApiError } from '../../lib/api/apiClient';
import { accountStatusLabel } from './accountPresentation';

export function AccountStatus({ status }: { status: string }) {
  const { t } = useTranslation();
  const tone =
    status === 'Actif'
      ? 'positive'
      : status === 'Suspendu'
        ? 'caution'
        : 'neutral';
  return (
    <span className="account-status" data-tone={tone}>
      {accountStatusLabel(status, t)}
    </span>
  );
}

export function AccountLoadError({
  error,
  onRetry,
}: {
  error: unknown;
  onRetry: () => void;
}) {
  const { t } = useTranslation();
  const reason =
    error instanceof ApiError && error.status === 403
      ? t('accounts.accessDenied')
      : error instanceof ApiError && error.status === 401
        ? t('accounts.sessionExpired')
        : t('accounts.loadError');
  return (
    <Card title={t('common.loadErrorTitle')} variant="error">
      <p className="bank-body-note mb-3" role="alert">
        {reason}
      </p>
      <Button type="button" onClick={onRetry}>
        {t('common.retry')}
      </Button>
    </Card>
  );
}
