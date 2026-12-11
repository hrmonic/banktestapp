/**
 * Adaptateur Reports : démo ou API réelle (catalogue + téléchargement).
 */
import type { ApiClient } from '../api/apiClient';
import type { Report } from '../../modules/reports/types';
import { downloadFile } from '../export/csvExport';

const DEMO_REPORTS: Report[] = [
  {
    id: 'RPT-001',
    name: 'Rapport mensuel agence',
    description: 'Volumes, encours et incidents par agence.',
    format: 'PDF',
  },
  {
    id: 'RPT-002',
    name: 'Rapport incidents cartes',
    description: "Taux d'échec et incidents par canal carte.",
    format: 'XLSX',
  },
  {
    id: 'RPT-003',
    name: 'Rapport conformité KYC',
    description: 'Dossiers en anomalie et niveau de risque.',
    format: 'PDF',
  },
];

export async function listReports(
  api: ApiClient | null,
  signal?: AbortSignal
): Promise<Report[]> {
  if (api) return api.get<Report[]>('/reports', { signal });
  await new Promise((r) => setTimeout(r, 150));
  return [...DEMO_REPORTS];
}

/**
 * La démo livre un texte descriptif. L'API intégrée doit fournir le format annoncé.
 */
export async function downloadReport(
  api: ApiClient | null,
  report: Report,
  signal?: AbortSignal
): Promise<void> {
  signal?.throwIfAborted();
  const identifier = report.id.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 60);
  const filename = identifier || 'rapport';
  if (api) {
    const blob = await api.getBlob(
      `/reports/${encodeURIComponent(report.id)}/download`,
      { signal }
    );
    signal?.throwIfAborted();
    const pdf = report.format === 'PDF';
    const expected = pdf
      ? 'application/pdf'
      : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    if (blob.type.split(';', 1)[0] !== expected) {
      throw new Error('Le type du fichier reçu ne correspond pas au rapport.');
    }
    downloadFile(filename + (pdf ? '.pdf' : '.xlsx'), blob);
    return;
  }
  const content = `Rapport de démonstration\n${report.name}\n${report.description}\n`;
  downloadFile(
    filename + '-demo.txt',
    new Blob([content], { type: 'text/plain;charset=utf-8' })
  );
}
