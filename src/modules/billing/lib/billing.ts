export type BillingPeriod = 'MONTHLY' | 'QUARTERLY' | 'SEMIANNUAL' | 'ANNUAL';
export type PaymentMethod = 'CASH' | 'PIX' | 'CARD' | 'TRANSFER' | 'OTHER';
export type PaymentStatus = 'EM_DIA' | 'VENCE_EM_BREVE' | 'ATRASADO';

export const PERIOD_LABELS: Record<BillingPeriod, string> = {
  MONTHLY: 'Mensal',
  QUARTERLY: 'Trimestral',
  SEMIANNUAL: 'Semestral',
  ANNUAL: 'Anual',
};

export const METHOD_LABELS: Record<PaymentMethod, string> = {
  CASH: 'Dinheiro',
  PIX: 'Pix',
  CARD: 'Cartão',
  TRANSFER: 'Transferência',
  OTHER: 'Outro',
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  EM_DIA: 'Em dia',
  VENCE_EM_BREVE: 'Vence em breve',
  ATRASADO: 'Atrasado',
};

export const PAYMENT_STATUS_TONES: Record<PaymentStatus, 'green' | 'blue' | 'red'> = {
  EM_DIA: 'green',
  VENCE_EM_BREVE: 'blue',
  ATRASADO: 'red',
};

export interface PlanItem {
  id: string;
  name: string;
  priceCents: number;
  periodicity: BillingPeriod;
  active: boolean;
}

export interface StudentListItem {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  contract: {
    id: string;
    planName: string;
    priceCents: number;
    periodicity: BillingPeriod;
    nextDueDate: string;
    paymentStatus: PaymentStatus;
  } | null;
}

export interface PaymentItem {
  id: string;
  amountCents: number;
  periodStart: string;
  periodEnd: string;
  method: PaymentMethod;
  paidAt: string;
  registeredBy: { name: string | null; email: string };
}

export interface ContractItem {
  id: string;
  status: 'ACTIVE' | 'ENDED';
  priceCents: number;
  periodicity: BillingPeriod;
  startDate: string;
  nextDueDate: string;
  endedAt: string | null;
  plan: { id: string; name: string };
  payments: PaymentItem[];
  paymentStatus: PaymentStatus | null;
}

export interface StudentDetail {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  createdAt: string;
  contracts: ContractItem[];
}

export function formatCents(cents: number): string {
  return (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

// Datas de calendário (@db.Date) chegam à meia-noite UTC; por isso o fuso UTC na formatação.
export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('pt-BR', { timeZone: 'UTC' });
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
}

// Aceita "99,90" (pt-BR) ou "99.90". Retorna NaN quando o valor não é um número.
export function parseReais(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return Number.NaN;
  const normalized = trimmed.includes(',') ? trimmed.replace(/\./g, '').replace(',', '.') : trimmed;
  const value = Number(normalized);
  return Number.isFinite(value) ? Math.round(value * 100) : Number.NaN;
}

export function todayIso(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

const PERIOD_MONTHS: Record<BillingPeriod, number> = {
  MONTHLY: 1,
  QUARTERLY: 3,
  SEMIANNUAL: 6,
  ANNUAL: 12,
};

function addMonthsUtc(date: Date, months: number): Date {
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth() + months;
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return new Date(Date.UTC(year, month, Math.min(date.getUTCDate(), lastDay)));
}

// Mesmo cálculo da API: cada período começa onde o anterior termina.
// Devolve o início coberto, o último dia coberto e o próximo vencimento, em ISO.
export function paymentCoverage(nextDueIso: string, periodicity: BillingPeriod, periods: number) {
  let cursor = new Date(nextDueIso);
  for (let i = 0; i < periods; i++) {
    cursor = addMonthsUtc(cursor, PERIOD_MONTHS[periodicity]);
  }
  const lastDay = new Date(cursor.getTime() - 24 * 60 * 60 * 1000);

  return {
    fromIso: nextDueIso,
    toIso: lastDay.toISOString(),
    nextDueIso: cursor.toISOString(),
  };
}

// Dias corridos desde o vencimento até hoje (fuso de São Paulo). Negativo significa que ainda vai vencer.
export function daysOverdue(nextDueIso: string): number {
  const today = new Date(`${todayIso()}T00:00:00Z`);
  const due = new Date(nextDueIso);
  return Math.round((today.getTime() - due.getTime()) / 86_400_000);
}
