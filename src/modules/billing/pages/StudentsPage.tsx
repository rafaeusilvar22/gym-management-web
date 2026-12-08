import { Button, Table } from '@heroui/react';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Badge } from '../../../shared/components/Badge';
import { api } from '../../../shared/lib/api';
import { formatPhone } from '../../../shared/lib/format';
import {
  PAYMENT_STATUS_LABELS,
  PAYMENT_STATUS_TONES,
  PERIOD_LABELS,
  formatDate,
  type StudentListItem,
} from '../lib/billing';

export function StudentsPage() {
  const { tenantId = '' } = useParams();
  const navigate = useNavigate();

  const [students, setStudents] = useState<StudentListItem[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    api<StudentListItem[]>('/tenant/students', { tenantId })
      .then((list) => {
        if (active) setStudents(list);
      })
      .catch((err: unknown) => {
        if (active) setLoadError(err instanceof Error ? err.message : 'Erro ao carregar alunos');
      });

    return () => {
      active = false;
    };
  }, [tenantId]);

  return (
    <section className="mx-auto max-w-5xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold">Alunos</h1>
          <p className="text-sm text-slate-500">Cadastre os alunos e acompanhe as mensalidades.</p>
        </div>
        <Button onPress={() => navigate(`/gestao/${tenantId}/alunos/novo`)}>Novo aluno</Button>
      </header>

      {loadError && (
        <p role="alert" className="text-sm text-red-600">
          {loadError}
        </p>
      )}

      <div className="overflow-hidden rounded-xl bg-white shadow">
        <Table variant="secondary">
          <Table.ScrollContainer>
            <Table.Content aria-label="Alunos da academia" className="min-w-[640px]">
              <Table.Header>
                <Table.Column className="!rounded-none after:hidden" isRowHeader>Aluno</Table.Column>
                <Table.Column className="!rounded-none after:hidden">Plano</Table.Column>
                <Table.Column className="!rounded-none after:hidden">Próximo vencimento</Table.Column>
                <Table.Column className="!rounded-none after:hidden">Situação</Table.Column>
                <Table.Column className="!rounded-none after:hidden">
                  <span className="sr-only">Ações</span>
                </Table.Column>
              </Table.Header>
              <Table.Body
                renderEmptyState={() => (
                  <span className="text-slate-500">
                    {students ? 'Nenhum aluno cadastrado.' : 'Carregando alunos...'}
                  </span>
                )}
              >
                {(students ?? []).map((student) => (
                  <Table.Row key={student.id} id={student.id}>
                    <Table.Cell>
                      <p className="font-medium">{student.name}</p>
                      {student.phone && <p className="text-xs text-slate-500">{formatPhone(student.phone)}</p>}
                    </Table.Cell>
                    <Table.Cell>
                      {student.contract ? (
                        <span>
                          {student.contract.planName}
                          <span className="text-slate-500"> · {PERIOD_LABELS[student.contract.periodicity]}</span>
                        </span>
                      ) : (
                        <span className="text-slate-500">Sem contrato ativo</span>
                      )}
                    </Table.Cell>
                    <Table.Cell>
                      {student.contract ? formatDate(student.contract.nextDueDate) : '—'}
                    </Table.Cell>
                    <Table.Cell>
                      {student.contract ? (
                        <Badge tone={PAYMENT_STATUS_TONES[student.contract.paymentStatus]}>
                          {PAYMENT_STATUS_LABELS[student.contract.paymentStatus]}
                        </Badge>
                      ) : (
                        <Badge tone="slate">Inativo</Badge>
                      )}
                    </Table.Cell>
                    <Table.Cell className="text-right">
                      <Button
                        variant="secondary"
                        size="sm"
                        onPress={() => navigate(`/gestao/${tenantId}/alunos/${student.id}`)}
                      >
                        Abrir
                      </Button>
                    </Table.Cell>
                  </Table.Row>
                ))}
              </Table.Body>
            </Table.Content>
          </Table.ScrollContainer>
        </Table>
      </div>
    </section>
  );
}
