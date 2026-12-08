import { Button, Label, ListBox, Select, Table } from '@heroui/react';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Badge } from '../../../shared/components/Badge';
import { api } from '../../../shared/lib/api';
import {
  PAYMENT_STATUS_LABELS,
  PAYMENT_STATUS_TONES,
  formatCents,
  daysOverdue,
  formatDate,
  type BillingPeriod,
  type PaymentStatus,
} from '../lib/billing';

export interface DueItem {
  contractId: string;
  studentId: string;
  studentName: string;
  phone: string | null;
  planName: string;
  priceCents: number;
  periodicity: BillingPeriod;
  nextDueDate: string;
  paymentStatus: PaymentStatus;
}

const WINDOW_OPTIONS = [
  { value: '7', label: 'Próximos 7 dias' },
  { value: '15', label: 'Próximos 15 dias' },
  { value: '30', label: 'Próximos 30 dias' },
];

// Mensagem pronta para a recepção enviar pelo WhatsApp.
function whatsappUrl(due: DueItem): string | null {
  if (!due.phone) return null;

  const firstName = due.studentName.split(' ')[0];
  const message =
    `Olá, ${firstName}! Tudo bem? Sua mensalidade de ${due.planName} ` +
    `vence em ${formatDate(due.nextDueDate)}, no valor de ${formatCents(due.priceCents)}.`;

  return `https://wa.me/55${due.phone}?text=${encodeURIComponent(message)}`;
}

export function DuesPage() {
  const { tenantId = '' } = useParams();
  const navigate = useNavigate();

  const [days, setDays] = useState('7');
  const [dues, setDues] = useState<DueItem[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setDues(null);

    api<DueItem[]>(`/tenant/charges/upcoming?days=${days}`, { tenantId })
      .then((list) => {
        if (active) setDues(list);
      })
      .catch((err: unknown) => {
        if (active) setLoadError(err instanceof Error ? err.message : 'Erro ao carregar mensalidades');
      });

    return () => {
      active = false;
    };
  }, [tenantId, days]);

  const overdueCount = dues?.filter((due) => due.paymentStatus === 'ATRASADO').length ?? 0;
  const upcomingCount = (dues?.length ?? 0) - overdueCount;

  return (
    <section className="mx-auto max-w-5xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold">Mensalidades a vencer</h1>
          <p className="text-sm text-slate-500">
            Alunos com vencimento na janela escolhida e todos os atrasados, para contato da recepção.
          </p>
        </div>
        <Select
          value={days}
          onChange={(key) => setDays(key == null ? '7' : String(key))}
          className="w-full sm:w-56"
        >
          <Label>Período</Label>
          <Select.Trigger>
            <Select.Value />
            <Select.Indicator />
          </Select.Trigger>
          <Select.Popover>
            <ListBox>
              {WINDOW_OPTIONS.map((option) => (
                <ListBox.Item key={option.value} id={option.value} textValue={option.label}>
                  {option.label}
                  <ListBox.ItemIndicator />
                </ListBox.Item>
              ))}
            </ListBox>
          </Select.Popover>
        </Select>
      </header>

      {dues && (
        <p className="text-sm text-slate-600">
          <span className="font-medium text-red-700">{overdueCount} atrasada(s)</span>
          {' · '}
          <span className="font-medium">{upcomingCount} a vencer</span>
        </p>
      )}

      {loadError && (
        <p role="alert" className="text-sm text-red-600">
          {loadError}
        </p>
      )}

      <div className="overflow-hidden rounded-xl bg-white shadow">
        <Table variant="secondary">
          <Table.ScrollContainer>
            <Table.Content aria-label="Mensalidades a vencer" className="min-w-[800px]">
              <Table.Header>
                <Table.Column className="!rounded-none after:hidden" isRowHeader>Aluno</Table.Column>
                <Table.Column className="!rounded-none after:hidden">Plano</Table.Column>
                <Table.Column className="!rounded-none after:hidden">Vencimento</Table.Column>
                <Table.Column className="!rounded-none after:hidden">Dias de atraso</Table.Column>
                <Table.Column className="!rounded-none after:hidden">Valor</Table.Column>
                <Table.Column className="!rounded-none after:hidden">Situação</Table.Column>
                <Table.Column className="!rounded-none after:hidden">
                  <span className="sr-only">Ações</span>
                </Table.Column>
              </Table.Header>
              <Table.Body
                renderEmptyState={() => (
                  <span className="text-slate-500">
                    {dues ? 'Nenhuma mensalidade a vencer nesse período.' : 'Carregando mensalidades...'}
                  </span>
                )}
              >
                {(dues ?? []).map((due) => {
                  const whatsapp = whatsappUrl(due);

                  return (
                    <Table.Row key={due.contractId} id={due.contractId}>
                      <Table.Cell>
                        <p className="font-medium">{due.studentName}</p>
                        {due.phone ? (
                          <p className="text-xs text-slate-500">{due.phone}</p>
                        ) : (
                          <p className="text-xs text-slate-400">Sem telefone</p>
                        )}
                      </Table.Cell>
                      <Table.Cell>{due.planName}</Table.Cell>
                      <Table.Cell>{formatDate(due.nextDueDate)}</Table.Cell>
                      <Table.Cell>
                        {due.paymentStatus === 'ATRASADO' ? (
                          <span className="font-medium text-red-700">{daysOverdue(due.nextDueDate)} dias</span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </Table.Cell>
                      <Table.Cell>{formatCents(due.priceCents)}</Table.Cell>
                      <Table.Cell>
                        <Badge tone={PAYMENT_STATUS_TONES[due.paymentStatus]}>
                          {PAYMENT_STATUS_LABELS[due.paymentStatus]}
                        </Badge>
                      </Table.Cell>
                      <Table.Cell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="secondary"
                            size="sm"
                            isDisabled={!whatsapp}
                            onPress={() => {
                              if (whatsapp) window.open(whatsapp, '_blank', 'noopener,noreferrer');
                            }}
                          >
                            WhatsApp
                          </Button>
                          <Button
                            variant="tertiary"
                            size="sm"
                            onPress={() => navigate(`/gestao/${tenantId}/alunos/${due.studentId}`)}
                          >
                            Abrir
                          </Button>
                        </div>
                      </Table.Cell>
                    </Table.Row>
                  );
                })}
              </Table.Body>
            </Table.Content>
          </Table.ScrollContainer>
        </Table>
      </div>
    </section>
  );
}
