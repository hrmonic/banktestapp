/**
 * La flèche indique la direction, et la couleur signale l’évolution favorable.
 */
import React from 'react';
import { useTranslation } from 'react-i18next';

type TrendIndicatorProps = {
  value: number;
  label?: string;
  lowerIsBetter?: boolean;
};

export function TrendIndicator({
  value,
  label,
  lowerIsBetter = false,
}: TrendIndicatorProps): React.ReactElement {
  const { t, i18n } = useTranslation();
  const favorable = lowerIsBetter ? value < 0 : value > 0;
  const tone =
    value === 0 ? 'neutral' : favorable ? 'favorable' : 'unfavorable';
  const delta = new Intl.NumberFormat(i18n.resolvedLanguage ?? 'fr-FR', {
    style: 'percent',
    signDisplay: 'exceptZero',
    maximumFractionDigits: 1,
  }).format(value / 100);

  return (
    <div className="bank-trend" data-tone={tone}>
      <strong>{delta}</strong>
      <span>{label ?? t('dashboard.trendPeriod')}</span>
    </div>
  );
}
