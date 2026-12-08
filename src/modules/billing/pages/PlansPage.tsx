import { Button, FieldError, Form, Input, Label, ListBox, Select, Table, TextField } from '@heroui/react';
import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Badge } from '../../../shared/components/Badge';
import { api } from '../../../shared/lib/api';
import {
  PERIOD_LABELS,
  formatCents,
  parseReais,
  type BillingPeriod,
  type PlanItem,
} from '../lib/billing';

export function PlansPage() {
  const { tenantId = '' } = useParams();

  const [plans, setPlans] = useState<PlanItem[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [periodicity, setPeriodicity] = useState<BillingPeriod>('MONTHLY');
  const [adding, setAdding] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editPrice, setEditPrice] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    api<PlanItem[]>('/tenant/plans', { tenantId })
      .then((list) => {
        if (active) setPlans(list);
      })
      .catch((err: unknown) => {
        if (active) setLoadError(err instanceof Error ? err.message : 'Erro ao carregar planos');
      });

    return () => {
      active = false;
    };
  }, [tenantId, reloadKey]);

  async function handleAdd(e: React.SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    setActionError(null);

    const priceCents = parseReais(price);
    if (Number.isNaN(priceCents)) {
      setActionError('Informe um valor válido, por exemplo 99,90');
      return;
    }

    setAdding(true);
    try {
      await api<PlanItem>('/tenant/plans', {
        method: 'POST',
        tenantId,
        body: { name: name.trim(), priceCents, periodicity },
      });
      setName('');
      setPrice('');
      setReloadKey((key) => key + 1);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Não foi possível criar o plano');
    } finally {
      setAdding(false);
    }
  }

  async function patchPlan(planId: string, body: Record<string, unknown>, fallback: string) {
    setActionError(null);
    setBusyId(planId);

    try {
      await api<PlanItem>(`/tenant/plans/${planId}`, { method: 'PATCH', tenantId, body });
      setEditingId(null);
      setReloadKey((key) => key + 1);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : fallback);
    } finally {
      setBusyId(null);
    }
  }

  function handleSavePrice(plan: PlanItem) {
    const priceCents = parseReais(editPrice);
    if (Number.isNaN(priceCents)) {
      setActionError('Informe um valor válido, por exemplo 99,90');
      return;
    }
    void patchPlan(plan.id, { priceCents }, 'Não foi possível alterar o valor');
  }

  return (
    <section className="mx-auto max-w-4xl space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold">Planos</h1>
        <p className="text-sm text-slate-500">
          Defina os planos e os valores. Alterar o valor vale só para contratos novos; os contratos atuais mantêm o
          valor combinado.
        </p>
      </header>

      <div className="space-y-4 rounded-xl bg-white p-6 shadow">
        <Form onSubmit={handleAdd} className="flex flex-col gap-4 lg:flex-row lg:items-end">
          <TextField isRequired name="name" value={name} onChange={setName} className="w-full">
            <Label>Nome do plano</Label>
            <Input placeholder="Ex.: Musculação 3x na semana" />
            <FieldError />
          </TextField>

          <TextField isRequired name="price" value={price} onChange={setPrice} className="w-full lg:w-40">
            <Label>Valor (R$)</Label>
            <Input placeholder="99,90" inputMode="decimal" />
            <FieldError />
          </TextField>

          <Select value={periodicity} onChange={(key) => setPeriodicity((key ?? 'MONTHLY') as BillingPeriod)} className="w-full lg:w-48">
            <Label>Periodicidade</Label>
            <Select.Trigger>
              <Select.Value />
              <Select.Indicator />
            </Select.Trigger>
            <Select.Popover>
              <ListBox>
                {(Object.keys(PERIOD_LABELS) as BillingPeriod[]).map((key) => (
                  <ListBox.Item key={key} id={key} textValue={PERIOD_LABELS[key]}>
                    {PERIOD_LABELS[key]}
                    <ListBox.ItemIndicator />
                  </ListBox.Item>
                ))}
              </ListBox>
            </Select.Popover>
          </Select>

          <Button type="submit" isDisabled={adding || name.trim().length < 2 || !price.trim()} className="shrink-0">
            {adding ? 'Criando...' : 'Criar plano'}
          </Button>
        </Form>

        {actionError && (
          <p role="alert" className="text-sm text-red-600">
            {actionError}
          </p>
        )}
      </div>

      {loadError && (
        <p role="alert" className="text-sm text-red-600">
          {loadError}
        </p>
      )}

      <div className="overflow-hidden rounded-xl bg-white shadow">
        <Table variant="secondary">
          <Table.ScrollContainer>
            <Table.Content aria-label="Planos da academia" className="min-w-[560px]">
              <Table.Header>
                <Table.Column className="!rounded-none after:hidden" isRowHeader>Plano</Table.Column>
                <Table.Column className="!rounded-none after:hidden">Valor</Table.Column>
                <Table.Column className="!rounded-none after:hidden">Periodicidade</Table.Column>
                <Table.Column className="!rounded-none after:hidden">Status</Table.Column>
                <Table.Column className="!rounded-none after:hidden">
                  <span className="sr-only">Ações</span>
                </Table.Column>
              </Table.Header>
              <Table.Body
                renderEmptyState={() => (
                  <span className="text-slate-500">{plans ? 'Nenhum plano cadastrado.' : 'Carregando planos...'}</span>
                )}
              >
                {(plans ?? []).map((plan) => {
                  const editing = editingId === plan.id;

                  return (
                    <Table.Row key={plan.id} id={plan.id}>
                      <Table.Cell>
                        <p className="font-medium">{plan.name}</p>
                      </Table.Cell>
                      <Table.Cell>
                        {editing ? (
                          <TextField name="editPrice" value={editPrice} onChange={setEditPrice} className="w-32">
                            <Input inputMode="decimal" aria-label="Novo valor" />
                          </TextField>
                        ) : (
                          formatCents(plan.priceCents)
                        )}
                      </Table.Cell>
                      <Table.Cell>{PERIOD_LABELS[plan.periodicity]}</Table.Cell>
                      <Table.Cell>
                        <Badge tone={plan.active ? 'green' : 'slate'}>{plan.active ? 'Ativo' : 'Desativado'}</Badge>
                      </Table.Cell>
                      <Table.Cell className="text-right">
                        {editing ? (
                          <div className="flex justify-end gap-2">
                            <Button variant="tertiary" size="sm" onPress={() => setEditingId(null)}>
                              Cancelar
                            </Button>
                            <Button size="sm" isDisabled={busyId === plan.id} onPress={() => handleSavePrice(plan)}>
                              Salvar
                            </Button>
                          </div>
                        ) : (
                          <div className="flex justify-end gap-2">
                            <Button
                              variant="secondary"
                              size="sm"
                              isDisabled={busyId === plan.id}
                              onPress={() => {
                                setEditingId(plan.id);
                                setEditPrice((plan.priceCents / 100).toFixed(2).replace('.', ','));
                              }}
                            >
                              Alterar valor
                            </Button>
                            <Button
                              variant="secondary"
                              size="sm"
                              isDisabled={busyId === plan.id}
                              onPress={() =>
                                void patchPlan(plan.id, { active: !plan.active }, 'Não foi possível alterar o plano')
                              }
                            >
                              {plan.active ? 'Desativar' : 'Ativar'}
                            </Button>
                          </div>
                        )}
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
