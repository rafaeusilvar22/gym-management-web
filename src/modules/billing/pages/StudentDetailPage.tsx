import { Button, Form, Input, Label, ListBox, Select, Table, TextField } from '@heroui/react';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Badge } from '../../../shared/components/Badge';
import { ConfirmModal } from '../../../shared/components/ConfirmModal';
import { RegisterPaymentModal } from '../components/RegisterPaymentModal';
import { api } from '../../../shared/lib/api';
import { formatPhone } from '../../../shared/lib/format';
import {
  METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
  PAYMENT_STATUS_TONES,
  PERIOD_LABELS,
  formatCents,
  formatDate,
  formatDateTime,
  todayIso,
  type PaymentMethod,
  type PlanItem,
  type StudentDetail,
} from '../lib/billing';

interface PaymentRow {
  id: string;
  planName: string;
  amountCents: number;
  periodStart: string;
  periodEnd: string;
  method: PaymentMethod;
  paidAt: string;
  registeredBy: string;
}

export function StudentDetailPage() {
  const { tenantId = '', studentId = '' } = useParams();
  const navigate = useNavigate();

  const [student, setStudent] = useState<StudentDetail | null>(null);
  const [plans, setPlans] = useState<PlanItem[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [planId, setPlanId] = useState('');
  const [startDate, setStartDate] = useState(todayIso());
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [confirmEnd, setConfirmEnd] = useState(false);

  useEffect(() => {
    let active = true;

    Promise.all([
      api<StudentDetail>(`/tenant/students/${studentId}`, { tenantId }),
      api<PlanItem[]>('/tenant/plans', { tenantId }),
    ])
      .then(([studentResult, plansResult]) => {
        if (!active) return;
        setStudent(studentResult);
        setPlans(plansResult.filter((plan) => plan.active));
      })
      .catch((err: unknown) => {
        if (active) setLoadError(err instanceof Error ? err.message : 'Erro ao carregar o aluno');
      });

    return () => {
      active = false;
    };
  }, [tenantId, studentId, reloadKey]);

  async function run(action: () => Promise<unknown>, fallback: string) {
    setActionError(null);
    setBusy(true);

    try {
      await action();
      setReloadKey((key) => key + 1);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : fallback);
    } finally {
      setBusy(false);
    }
  }

  function handleCreateContract(e: React.SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    void run(
      () =>
        api(`/tenant/students/${studentId}/contracts`, {
          method: 'POST',
          tenantId,
          body: { planId, startDate },
        }),
      'Não foi possível criar o contrato',
    );
  }

  function handleEndContract(contractId: string) {
    setConfirmEnd(false);
    void run(
      () => api(`/tenant/contracts/${contractId}/end`, { method: 'POST', tenantId }),
      'Não foi possível encerrar o contrato',
    );
  }

  if (loadError) {
    return (
      <p role="alert" className="text-sm text-red-600">
        {loadError}
      </p>
    );
  }

  if (!student) {
    return <p className="text-slate-500">Carregando aluno...</p>;
  }

  const activeContract = student.contracts.find((contract) => contract.status === 'ACTIVE') ?? null;

  const payments: PaymentRow[] = student.contracts
    .flatMap((contract) =>
      contract.payments.map((payment) => ({
        id: payment.id,
        planName: contract.plan.name,
        amountCents: payment.amountCents,
        periodStart: payment.periodStart,
        periodEnd: payment.periodEnd,
        method: payment.method,
        paidAt: payment.paidAt,
        registeredBy: payment.registeredBy.name ?? payment.registeredBy.email,
      })),
    )
    .sort((a, b) => b.paidAt.localeCompare(a.paidAt));

  return (
    <section className="mx-auto max-w-4xl space-y-6">
      <header className="space-y-2">
        <Button variant="tertiary" size="sm" onPress={() => navigate(`/gestao/${tenantId}/alunos`)}>
          Voltar para alunos
        </Button>
        <h1 className="text-2xl font-semibold">{student.name}</h1>
        <p className="text-sm text-slate-500">
          {[student.phone && formatPhone(student.phone), student.email].filter(Boolean).join(' · ') ||
            'Sem contato cadastrado'}
        </p>
      </header>

      {actionError && (
        <p role="alert" className="text-sm text-red-600">
          {actionError}
        </p>
      )}

      {activeContract ? (
        <div className="space-y-5 rounded-xl bg-white p-6 shadow">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold">{activeContract.plan.name}</h2>
              <p className="text-sm text-slate-500">
                {formatCents(activeContract.priceCents)} · {PERIOD_LABELS[activeContract.periodicity]}
              </p>
            </div>
            {activeContract.paymentStatus && (
              <Badge tone={PAYMENT_STATUS_TONES[activeContract.paymentStatus]}>
                {PAYMENT_STATUS_LABELS[activeContract.paymentStatus]}
              </Badge>
            )}
          </div>

          <dl className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-slate-500">Início do contrato</dt>
              <dd className="font-medium">{formatDate(activeContract.startDate)}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Próximo vencimento</dt>
              <dd className="font-medium">{formatDate(activeContract.nextDueDate)}</dd>
            </div>
          </dl>

          <div className="flex flex-col gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:items-center sm:justify-between">
            <Button isDisabled={busy} onPress={() => setPaymentOpen(true)}>
              Registrar pagamento
            </Button>
            <Button variant="tertiary" isDisabled={busy} onPress={() => setConfirmEnd(true)}>
              Encerrar contrato
            </Button>
          </div>

          <RegisterPaymentModal
            isOpen={paymentOpen}
            tenantId={tenantId}
            contract={{
              id: activeContract.id,
              planName: activeContract.plan.name,
              priceCents: activeContract.priceCents,
              periodicity: activeContract.periodicity,
              nextDueDate: activeContract.nextDueDate,
            }}
            onClose={() => setPaymentOpen(false)}
            onRegistered={() => {
              setPaymentOpen(false);
              setReloadKey((key) => key + 1);
            }}
          />

          <ConfirmModal
            isOpen={confirmEnd}
            onClose={() => setConfirmEnd(false)}
            onConfirm={() => handleEndContract(activeContract.id)}
            title="Encerrar contrato?"
            description="O aluno deixa de ter contrato ativo. O histórico de pagamentos é mantido."
            confirmLabel="Encerrar"
            confirmVariant="danger"
            status="danger"
          />
        </div>
      ) : (
        <div className="space-y-4 rounded-xl bg-white p-6 shadow">
          <div>
            <h2 className="text-lg font-semibold">Sem contrato ativo</h2>
            <p className="text-sm text-slate-500">Escolha um plano e a data de início para criar o contrato.</p>
          </div>

          {plans.length === 0 ? (
            <p className="text-sm text-slate-500">Nenhum plano ativo. O dono da academia cadastra os planos.</p>
          ) : (
            <Form onSubmit={handleCreateContract} className="flex flex-col gap-4 sm:flex-row sm:items-end">
              <Select
                value={planId}
                onChange={(key) => setPlanId(key == null ? '' : String(key))}
                placeholder="Selecione um plano"
                className="w-full"
              >
                <Label>Plano</Label>
                <Select.Trigger>
                  <Select.Value />
                  <Select.Indicator />
                </Select.Trigger>
                <Select.Popover>
                  <ListBox>
                    {plans.map((plan) => (
                      <ListBox.Item key={plan.id} id={plan.id} textValue={plan.name}>
                        {`${plan.name} · ${formatCents(plan.priceCents)} (${PERIOD_LABELS[plan.periodicity].toLowerCase()})`}
                        <ListBox.ItemIndicator />
                      </ListBox.Item>
                    ))}
                  </ListBox>
                </Select.Popover>
              </Select>

              <TextField name="startDate" value={startDate} onChange={setStartDate} className="w-full sm:w-56">
                <Label>Início do contrato</Label>
                <Input type="date" />
              </TextField>

              <Button type="submit" isDisabled={busy || !planId || !startDate} className="shrink-0">
                Criar contrato
              </Button>
            </Form>
          )}
        </div>
      )}

      <div className="space-y-3">
        <h2 className="text-lg font-semibold">Pagamentos</h2>
        <div className="overflow-hidden rounded-xl bg-white shadow">
          <Table variant="secondary">
            <Table.ScrollContainer>
              <Table.Content aria-label="Histórico de pagamentos" className="min-w-[680px]">
                <Table.Header>
                  <Table.Column className="!rounded-none after:hidden" isRowHeader>Período</Table.Column>
                  <Table.Column className="!rounded-none after:hidden">Plano</Table.Column>
                  <Table.Column className="!rounded-none after:hidden">Valor</Table.Column>
                  <Table.Column className="!rounded-none after:hidden">Forma</Table.Column>
                  <Table.Column className="!rounded-none after:hidden">Recebido por</Table.Column>
                  <Table.Column className="!rounded-none after:hidden">Registrado em</Table.Column>
                </Table.Header>
                <Table.Body
                  renderEmptyState={() => <span className="text-slate-500">Nenhum pagamento registrado.</span>}
                >
                  {payments.map((payment) => (
                    <Table.Row key={payment.id} id={payment.id}>
                      <Table.Cell>
                        {formatDate(payment.periodStart)} a {formatDate(payment.periodEnd)}
                      </Table.Cell>
                      <Table.Cell>{payment.planName}</Table.Cell>
                      <Table.Cell>{formatCents(payment.amountCents)}</Table.Cell>
                      <Table.Cell>{METHOD_LABELS[payment.method]}</Table.Cell>
                      <Table.Cell>{payment.registeredBy}</Table.Cell>
                      <Table.Cell>{formatDateTime(payment.paidAt)}</Table.Cell>
                    </Table.Row>
                  ))}
                </Table.Body>
              </Table.Content>
            </Table.ScrollContainer>
          </Table>
        </div>
      </div>
    </section>
  );
}
