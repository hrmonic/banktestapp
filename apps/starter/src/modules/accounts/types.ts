import { z } from 'zod';

export const accountTypes = ['Courant', 'Épargne', 'Entreprise'] as const;
export const accountStatuses = ['Actif', 'Suspendu', 'Clôturé'] as const;
export const accountCurrencies = ['EUR', 'GBP', 'USD', 'CHF'] as const;
export const accountSorts = ['reference', 'holder', 'balance'] as const;
export const statusReasons = [
  'client-request',
  'review',
  'case-resolved',
] as const;

export const accountSchema = z.object({
  id: z
    .string()
    .regex(/^[a-zA-Z0-9._-]{1,80}$/)
    .refine((value) => value !== '.' && value !== '..'),
  holder: z.string().min(1).max(180),
  iban: z.string().min(1).max(80),
  type: z.string().min(1).max(80),
  status: z.string().min(1).max(80),
  balance: z.number(),
  currency: z.string().regex(/^[A-Z]{3}$/),
  revision: z.string().min(1).max(128).optional(),
});

export type Account = z.infer<typeof accountSchema>;

export type AccountQuery = {
  search: string;
  status: string;
  type: string;
  currency: string;
  sort: (typeof accountSorts)[number];
  page: number;
  pageSize: number;
};

export const defaultAccountQuery: AccountQuery = {
  search: '',
  status: '',
  type: '',
  currency: '',
  sort: 'reference',
  page: 1,
  pageSize: 10,
};

export type AccountPage = {
  items: Account[];
  total: number | null;
  hasNext: boolean;
};
