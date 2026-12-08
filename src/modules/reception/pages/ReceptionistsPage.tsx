import { Button, Table } from '@heroui/react';
import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Badge } from '../../../shared/components/Badge';
import { ConfirmModal } from '../../../shared/components/ConfirmModal';
import { InviteMemberModal } from '../../../shared/components/InviteMemberModal';
import { api } from '../../../shared/lib/api';

interface Receptionist {
  id: string;
  status: 'ACTIVE' | 'ENDED';
  startedAt: string;
  endedAt: string | null;
  user: { id: string; email: string; name: string | null };
}

interface PendingInvitation {
  id: string;
  email: string;
  expiresAt: string;
}

interface ReceptionistsResponse {
  members: Receptionist[];
  pendingInvitations: PendingInvitation[];
}

export function ReceptionistsPage() {
  const { tenantId = '' } = useParams();

  const [data, setData] = useState<ReceptionistsResponse | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [inviteOpen, setInviteOpen] = useState(false);
  const [selected, setSelected] = useState<Receptionist | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    api<ReceptionistsResponse>('/tenant/receptionists', { tenantId })
      .then((result) => {
        if (active) setData(result);
      })
      .catch((err: unknown) => {
        if (active) setLoadError(err instanceof Error ? err.message : 'Erro ao carregar recepcionistas');
      });

    return () => {
      active = false;
    };
  }, [tenantId, reloadKey]);

  // Encerrar ou reativar o vínculo. O histórico continua associado a ele.
  async function handleToggleStatus() {
    if (!selected) return;
    setActionError(null);

    try {
      await api(`/tenant/memberships/${selected.id}`, {
        method: 'PATCH',
        tenantId,
        body: { status: selected.status === 'ACTIVE' ? 'ENDED' : 'ACTIVE' },
      });
      setSelected(null);
      setReloadKey((key) => key + 1);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Não foi possível alterar o vínculo');
    }
  }

  const isActive = selected?.status === 'ACTIVE';

  return (
    <section className="mx-auto max-w-5xl space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold">Recepção</h1>
          <p className="text-sm text-slate-500">
            Recepcionistas cadastram alunos e controlam as mensalidades da academia.
          </p>
        </div>
        <Button onPress={() => setInviteOpen(true)} className="shrink-0">
          Convidar recepcionista
        </Button>
      </header>

      {actionError && (
        <p role="alert" className="text-sm text-red-600">
          {actionError}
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
            <Table.Content aria-label="Recepcionistas da academia" className="min-w-[600px]">
              <Table.Header>
                <Table.Column className="!rounded-none after:hidden" isRowHeader>Recepcionista</Table.Column>
                <Table.Column className="!rounded-none after:hidden">Status</Table.Column>
                <Table.Column className="!rounded-none after:hidden">Desde</Table.Column>
                <Table.Column className="!rounded-none after:hidden">
                  <span className="sr-only">Ações</span>
                </Table.Column>
              </Table.Header>
              <Table.Body
                renderEmptyState={() => (
                  <span className="text-slate-500">
                    {data ? 'Nenhum recepcionista cadastrado ainda.' : 'Carregando recepcionistas...'}
                  </span>
                )}
              >
                {(data?.members ?? []).map((member) => (
                  <Table.Row key={member.id} id={member.id}>
                    <Table.Cell>
                      <div>
                        <p className="font-medium">{member.user.name ?? member.user.email}</p>
                        <p className="text-xs text-slate-500">{member.user.email}</p>
                      </div>
                    </Table.Cell>
                    <Table.Cell>
                      <Badge tone={member.status === 'ACTIVE' ? 'green' : 'slate'}>
                        {member.status === 'ACTIVE' ? 'Ativo' : 'Encerrado'}
                      </Badge>
                    </Table.Cell>
                    <Table.Cell>{new Date(member.startedAt).toLocaleDateString('pt-BR')}</Table.Cell>
                    <Table.Cell className="text-right">
                      <Button variant="secondary" size="sm" onPress={() => setSelected(member)}>
                        {member.status === 'ACTIVE' ? 'Encerrar' : 'Reativar'}
                      </Button>
                    </Table.Cell>
                  </Table.Row>
                ))}
                {(data?.pendingInvitations ?? []).map((pending) => (
                  <Table.Row key={`inv-${pending.id}`} id={`inv-${pending.id}`}>
                    <Table.Cell>
                      <p className="font-medium">{pending.email}</p>
                    </Table.Cell>
                    <Table.Cell>
                      <Badge tone="blue">Convite pendente</Badge>
                    </Table.Cell>
                    <Table.Cell>Expira em {new Date(pending.expiresAt).toLocaleDateString('pt-BR')}</Table.Cell>
                    <Table.Cell />
                  </Table.Row>
                ))}
              </Table.Body>
            </Table.Content>
          </Table.ScrollContainer>
        </Table>
      </div>

      <InviteMemberModal
        role="RECEPTIONIST"
        title="Convidar recepcionista"
        linkTitle="Link de convite para o recepcionista"
        isOpen={inviteOpen}
        tenantId={tenantId}
        onClose={() => setInviteOpen(false)}
        onInvited={() => setReloadKey((key) => key + 1)}
      />

      <ConfirmModal
        isOpen={selected !== null}
        onClose={() => setSelected(null)}
        onConfirm={() => void handleToggleStatus()}
        status="accent"
        confirmVariant={isActive ? 'danger' : 'primary'}
        title={isActive ? 'Encerrar vínculo?' : 'Reativar vínculo?'}
        description={
          isActive
            ? 'O recepcionista deixa de acessar a academia. O histórico é mantido.'
            : 'O recepcionista volta a ter acesso à academia.'
        }
        confirmLabel={isActive ? 'Encerrar' : 'Reativar'}
      />
    </section>
  );
}
