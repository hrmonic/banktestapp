import type { TFunction } from 'i18next';
import { csvLine } from '../../lib/export/csvExport';
import type { Account } from './types';

export function groupedIban(iban: string) {
  return (
    iban
      .replace(/\s/g, '')
      .match(/.{1,4}/g)
      ?.join(' ') ?? ''
  );
}

export function maskedIban(iban: string) {
  return '•••• ' + iban.replace(/\s/g, '').slice(-4);
}

export function currencyAmount(
  value: number,
  currency: string,
  locale: string
) {
  return new Intl.NumberFormat(locale, { style: 'currency', currency }).format(
    value
  );
}

export function accountStatusLabel(status: string, t: TFunction) {
  switch (status) {
    case 'Actif':
      return t('accounts.active');
    case 'Suspendu':
      return t('accounts.suspended');
    case 'Clôturé':
      return t('accounts.closed');
    default:
      return status;
  }
}

export function accountTypeLabel(type: string, t: TFunction) {
  switch (type) {
    case 'Courant':
      return t('accounts.current');
    case 'Épargne':
      return t('accounts.savings');
    case 'Entreprise':
      return t('accounts.business');
    default:
      return type;
  }
}

export function accountCsv(accounts: Account[], t: TFunction) {
  return [
    csvLine([
      t('accounts.reference'),
      t('accounts.holder'),
      'IBAN',
      t('accounts.typeFilter'),
      t('accounts.statusFilter'),
      t('accounts.balance'),
      t('accounts.currencyFilter'),
    ]),
    ...accounts.map((account) =>
      csvLine([
        account.id,
        account.holder,
        maskedIban(account.iban),
        accountTypeLabel(account.type, t),
        accountStatusLabel(account.status, t),
        account.balance,
        account.currency,
      ])
    ),
  ].join('\r\n');
}
