import { useEffect, useRef, useState } from 'react';
import { useApiClient } from './api/useApiClient';
import type { ClientConfig } from './config/clientConfig';
import { listAccounts } from './adapters/accountsAdapter';
import { listAuditEvents } from './adapters/auditAdapter';
import { listReports, downloadReport } from './adapters/reportsAdapter';
import { csvLine, downloadBlob } from './export/csvExport';

const templates = [
  { id: 'action:export-accounts', module: 'accounts', key: 'templateAccounts' },
  { id: 'action:export-audit-7d', module: 'audit', key: 'templateAudit7d' },
  { id: 'action:export-report', module: 'reports', key: 'templateReport' },
] as const;

export function getQuickExportItems(
  config: ClientConfig | null,
  modulePaths: readonly string[]
) {
  return templates.filter(
    ({ module }) =>
      modulePaths.includes('/' + module) &&
      config?.modules[module]?.exportEnabled !== false
  );
}

export function useQuickExport(
  config: ClientConfig | null,
  modulePaths: readonly string[]
) {
  const api = useApiClient();
  const running = useRef<AbortController | null>(null);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const items = getQuickExportItems(config, modulePaths);

  useEffect(() => () => running.current?.abort(), []);

  async function runAction(id: string) {
    const template = items.find((item) => item.id === id);
    if (!template || running.current) return;
    const operation = new AbortController();
    const { signal } = operation;
    running.current = operation;
    setLoading(true);
    setFailed(false);
    try {
      if (template.module === 'accounts') {
        const accounts = await listAccounts(api, { limit: 200 }, signal);
        signal.throwIfAborted();
        const header = csvLine([
          'ID',
          'Titulaire',
          'IBAN',
          'Type',
          'Statut',
          'Solde',
          'Devise',
        ]);
        const rows = accounts.map((a) =>
          csvLine([
            a.id,
            a.holder,
            a.iban,
            a.type,
            a.status,
            a.balance,
            a.currency,
          ])
        );
        downloadBlob('comptes-reunion.csv', [header, ...rows].join('\r\n'));
      } else if (template.module === 'audit') {
        const events = await listAuditEvents(api, { limit: 200 }, signal);
        signal.throwIfAborted();
        const cutoff = new Date();
        cutoff.setDate(cutoff.getDate() - 7);
        const header = csvLine([
          'Horodatage',
          'Acteur',
          'Action',
          'Ressource',
          'Détails',
        ]);
        const rows = events
          .filter((event) => new Date(event.at.replace(' ', 'T')) >= cutoff)
          .map((event) =>
            csvLine([
              event.at,
              event.actor,
              event.action,
              event.resource,
              event.details,
            ])
          );
        downloadBlob('audit-7jours.csv', [header, ...rows].join('\r\n'));
      } else {
        const reports = await listReports(api, signal);
        signal.throwIfAborted();
        const report = reports.find((r) => r.format === 'PDF') ?? reports[0];
        if (!report) throw new Error('Aucun rapport disponible');
        await downloadReport(api, report, signal);
      }
    } catch {
      if (!signal.aborted) setFailed(true);
    } finally {
      running.current = null;
      if (!signal.aborted) setLoading(false);
    }
  }

  return { items, runAction, loading, failed };
}
