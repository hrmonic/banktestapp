import React from 'react';
import * as Popover from '@radix-ui/react-popover';
import { useTranslation } from 'react-i18next';
import { Download } from 'lucide-react';
import { Button } from '@bank/ui';
import type { useQuickExport } from '../../lib/useQuickExport';

export function ExportQuickMenu({
  exports,
}: {
  exports: ReturnType<typeof useQuickExport>;
}): React.ReactElement | null {
  const { t } = useTranslation();
  if (exports.items.length === 0) return null;
  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          className="bank-export-trigger"
          disabled={exports.loading}
          aria-label={t('exportQuick.label')}
          title={t('exportQuick.label')}
        >
          <Download size={15} aria-hidden="true" />
          <span>{t('exportQuick.label')}</span>
        </Button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="end"
          sideOffset={5}
          aria-label={t('exportQuick.label')}
          className="bank-export-options"
        >
          {exports.items.map(({ id, key }) => (
            <Popover.Close key={id} asChild>
              <button type="button" onClick={() => void exports.runAction(id)}>
                {t('exportQuick.' + key)}
              </button>
            </Popover.Close>
          ))}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
