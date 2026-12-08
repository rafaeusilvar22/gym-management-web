import { Button, Table } from '@heroui/react';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Badge } from '../../../shared/components/Badge';
import { api } from '../../../shared/lib/api';
import { InviteMemberModal } from '../../../shared/components/InviteMemberModal';

interface Trainer {
  id: string;
  status: 'ACTIVE' | 'ENDED';
  startedAt: string;
  endedAt: string | null;
  cref: string | null;
  modalities: { id: string; name: string; active: boolean }[];
  user: { id: string; email: string; name: string | null };
}

interface PendingInvitation {
  id: string;
  email: string;
  expiresAt: string;
}

interface TrainersResponse {
  trainers: Trainer[];
  pendingInvitations: PendingInvitation[];
}

export function TrainersPage() {
  const { tenantId = '' } = useParams();
  const navigate = useNavigate();

  const [data, setData] = useState<TrainersResponse | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [inviteOpen, setInviteOpen] = useState(false);

  useEffect(() => {
    let active = true;

    api<TrainersResponse>('/tenant/trainers', { tenantId })
      .then((result) => {
        if (active) setData(result);
      })
      .catch((err: unknown) => {
        if (active) setLoadError(err instanceof Error ? err.message : 'Erro ao carregar professores');
      });

    return () => {
      active = false;
    };
  }, [tenantId, reloadKey]);

  // Convites pendentes aparecem junto dos professores, com badge próprio.
  const rows = data
    ? [
        ...data.trainers.map((trainer) => ({ kind: 'trainer' as const, key: trainer.id, trainer })),
        ...data.pendingInvitations.map((pending) => ({ kind: 'invitation' as const, key: `inv-${pending.id}`, pending })),
      ]
    : [];

  return (
    <section className="mx-auto max-w-5xl space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold">Professores</h1>
          <p className="text-sm text-slate-500">
            Convide professores pelo e-mail e acompanhe quem está ativo na academia.
          </p>
        </div>
        <Button onPress={() => setInviteOpen(true)} className="shrink-0">
          Convidar professor
        </Button>
      </header>

      <InviteMemberModal
        role="TRAINER"
        title="Convidar professor"
        linkTitle="Link de convite para o professor"
        isOpen={inviteOpen}
        tenantId={tenantId}
        onClose={() => setInviteOpen(false)}
        onInvited={() => setReloadKey((key) => key + 1)}
      />

      {loadError && (
        <p role="alert" className="text-sm text-red-600">
          {loadError}
        </p>
      )}

      <div className="overflow-hidden rounded-xl bg-white shadow">
        <Table variant="secondary">
          <Table.ScrollContainer>
            <Table.Content aria-label="Professores da academia" className="min-w-[720px]">
              <Table.Header>
                <Table.Column className="!rounded-none after:hidden" isRowHeader>Professor</Table.Column>
                <Table.Column className="!rounded-none after:hidden">CREF</Table.Column>
                <Table.Column className="!rounded-none after:hidden">Modalidades</Table.Column>
                <Table.Column className="!rounded-none after:hidden">Status</Table.Column>
                <Table.Column className="!rounded-none after:hidden">Desde</Table.Column>
                <Table.Column className="!rounded-none after:hidden">
                  <span className="sr-only">Ações</span>
                </Table.Column>
              </Table.Header>
              <Table.Body
                renderEmptyState={() => (
                  <span className="text-slate-500">
                    {data ? 'Nenhum professor cadastrado ainda.' : 'Carregando professores...'}
                  </span>
                )}
              >
                {rows.map((row) =>
                  row.kind === 'trainer' ? (
                    <Table.Row key={row.key} id={row.key}>
                      <Table.Cell>
                        <div>
                          <p className="font-medium">{row.trainer.user.name ?? row.trainer.user.email}</p>
                          <p className="text-xs text-slate-500">{row.trainer.user.email}</p>
                        </div>
                      </Table.Cell>
                      <Table.Cell>{row.trainer.cref ?? '—'}</Table.Cell>
                      <Table.Cell>{row.trainer.modalities.length ? row.trainer.modalities.map((m) => m.name).join(', ') : '—'}</Table.Cell>
                      <Table.Cell>
                        <Badge tone={row.trainer.status === 'ACTIVE' ? 'green' : 'slate'}>
                          {row.trainer.status === 'ACTIVE' ? 'Ativo' : 'Encerrado'}
                        </Badge>
                      </Table.Cell>
                      <Table.Cell>{new Date(row.trainer.startedAt).toLocaleDateString('pt-BR')}</Table.Cell>
                      <Table.Cell className="text-right">
                        <Button
                          variant="secondary"
                          size="sm"
                          onPress={() => navigate(`/gestao/${tenantId}/professores/${row.trainer.id}`)}
                        >
                          Ver
                        </Button>
                      </Table.Cell>
                    </Table.Row>
                  ) : (
                    <Table.Row key={row.key} id={row.key}>
                      <Table.Cell>
                        <p className="font-medium">{row.pending.email}</p>
                      </Table.Cell>
                      <Table.Cell>—</Table.Cell>
                      <Table.Cell>—</Table.Cell>
                      <Table.Cell>
                        <Badge tone="blue">Convite pendente</Badge>
                      </Table.Cell>
                      <Table.Cell>
                        Expira em {new Date(row.pending.expiresAt).toLocaleDateString('pt-BR')}
                      </Table.Cell>
                      <Table.Cell />
                    </Table.Row>
                  ),
                )}
              </Table.Body>
            </Table.Content>
          </Table.ScrollContainer>
        </Table>
      </div>
    </section>
  );
}
