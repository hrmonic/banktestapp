import type { FormEvent, ReactNode, RefObject } from 'react';
import { useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { useTranslation } from 'react-i18next';
import { Button } from '@bank/ui';
import {
  openDemoAccount,
  demoHolders,
  type DemoAccountInput,
} from '../../lib/adapters/demoAccounts';
import {
  accountCurrencies,
  accountTypes,
  statusReasons,
  type Account,
} from './types';
import { accountTypeLabel } from './accountPresentation';

type DialogFrameProps = {
  title: string;
  description: string;
  onClose: () => void;
  busy?: boolean;
  trigger: RefObject<HTMLButtonElement>;
  children: ReactNode;
};

function AccountDialog({
  title,
  description,
  onClose,
  busy,
  trigger,
  children,
}: DialogFrameProps) {
  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open && !busy) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="account-dialog-overlay" />
        <Dialog.Content
          className="account-dialog bank-panel"
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            trigger.current?.focus();
          }}
        >
          <Dialog.Title className="bank-section-title">{title}</Dialog.Title>
          <Dialog.Description className="bank-body-note">
            {description}
          </Dialog.Description>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function OpenAccountDialog({
  onClose,
  onCreated,
  trigger,
}: {
  onClose: () => void;
  onCreated: (account: Account) => void;
  trigger: RefObject<HTMLButtonElement>;
}) {
  const { t } = useTranslation();
  const [values, setValues] = useState<DemoAccountInput>({
    holder: demoHolders[0],
    type: 'Courant',
    currency: 'EUR',
  });
  const [limit, setLimit] = useState(false);
  function submit(event: FormEvent) {
    event.preventDefault();
    const account = openDemoAccount(values);
    if (account) onCreated(account);
    else setLimit(true);
  }
  return (
    <AccountDialog
      title={t('accounts.openAccount')}
      description={t('accounts.openDemoDetail')}
      onClose={onClose}
      trigger={trigger}
    >
      <form className="account-dialog-form" onSubmit={submit}>
        <label>
          {t('accounts.holder')}
          <select
            value={values.holder}
            onChange={(e) =>
              setValues({
                ...values,
                holder: e.target.value as DemoAccountInput['holder'],
              })
            }
          >
            {demoHolders.map((holder) => (
              <option key={holder}>{holder}</option>
            ))}
          </select>
        </label>
        <label>
          {t('accounts.typeFilter')}
          <select
            value={values.type}
            onChange={(e) =>
              setValues({
                ...values,
                type: e.target.value as DemoAccountInput['type'],
              })
            }
          >
            {accountTypes.map((type) => (
              <option key={type} value={type}>
                {accountTypeLabel(type, t)}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t('accounts.currencyFilter')}
          <select
            value={values.currency}
            onChange={(e) =>
              setValues({
                ...values,
                currency: e.target.value as DemoAccountInput['currency'],
              })
            }
          >
            {accountCurrencies.map((currency) => (
              <option key={currency}>{currency}</option>
            ))}
          </select>
        </label>
        {limit && (
          <p role="alert" className="bank-body-note">
            {t('accounts.openLimit')}
          </p>
        )}
        <div className="account-actions">
          <Dialog.Close asChild>
            <Button type="button" variant="secondary">
              {t('common.close')}
            </Button>
          </Dialog.Close>
          <Button type="submit">{t('accounts.create')}</Button>
        </div>
      </form>
    </AccountDialog>
  );
}

export function AccountStatusDialog({
  action,
  busy,
  onClose,
  onConfirm,
  trigger,
}: {
  action: 'suspend' | 'reactivate';
  busy: boolean;
  onClose: () => void;
  onConfirm: (reason: (typeof statusReasons)[number]) => void;
  trigger: RefObject<HTMLButtonElement>;
}) {
  const { t } = useTranslation();
  const [reason, setReason] = useState<(typeof statusReasons)[number] | ''>('');
  return (
    <AccountDialog
      title={t('accounts.' + action)}
      description={t('accounts.' + action + 'Detail')}
      onClose={onClose}
      busy={busy}
      trigger={trigger}
    >
      <form
        className="account-dialog-form"
        onSubmit={(event) => {
          event.preventDefault();
          if (reason && !busy) onConfirm(reason);
        }}
      >
        <label>
          {t('accounts.reason')}
          <select
            required
            disabled={busy}
            value={reason}
            onChange={(event) => setReason(event.target.value as typeof reason)}
          >
            <option value="">{t('accounts.chooseReason')}</option>
            {statusReasons.map((value) => (
              <option key={value} value={value}>
                {t('accounts.reasons.' + value)}
              </option>
            ))}
          </select>
        </label>
        <div className="account-actions">
          <Dialog.Close asChild>
            <Button type="button" variant="secondary" disabled={busy}>
              {t('common.close')}
            </Button>
          </Dialog.Close>
          <Button type="submit" disabled={!reason || busy}>
            {busy ? t('accounts.saving') : t('accounts.' + action)}
          </Button>
        </div>
      </form>
    </AccountDialog>
  );
}
