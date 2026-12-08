import { useEffect, useMemo, useState } from 'react';
import { Button, Input, Label, Table, TextField } from '@heroui/react';
import { EyeIcon, LinkIcon, PencilSquareIcon, PlusIcon } from '@heroicons/react/24/outline';
import { useNavigate } from 'react-router-dom';
import { Badge } from '../../../shared/components/Badge';
import { ConfirmModal } from '../../../shared/components/ConfirmModal';
import { FilterSelect } from '../../../shared/components/FilterSelect';
import { RowActionsMenu, type RowAction } from '../../../shared/components/RowActionsMenu';
import { InviteLinkBox } from '../../../shared/components/InviteLinkBox';
import { api } from '../../../shared/lib/api';
import { STATUS_LABELS, type TenantStatus } from '../data/gyms.mock';

export interface GymListItem {
  id: string;
  name: string;
  slug: string;
  status: TenantStatus;
  city: string | null;
  state: string | null;
  ownerEmail: string | null;
  ownerPending: boolean;
  ownerInviteExpired: boolean;
  activeStudents: number;
  trainers: number;
  createdAt: string;
}

interface InviteNotice {
  token: string;
  email: string;
  expiresAt: string;
}

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleDateString('pt-BR');
}

export function GymsPage() {
  const navigate = useNavigate();
  const [gyms, setGyms] = useState<GymListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | TenantStatus>('ALL');
  const [pendingGymId, setPendingGymId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [inviteNotice, setInviteNotice] = useState<InviteNotice | null>(null);

  useEffect(() => {
    let active = true;

    api<GymListItem[]>('/platform/tenants?type=GYM')
      .then((data) => {
        if (active) setGyms(data);
      })
      .catch((err: unknown) => {
        if (active) setLoadError(err instanceof Error ? err.message : 'Erro ao carregar academias');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const rows = useMemo(() => {
    const term = search.trim().toLowerCase();
    return gyms.filter((row) => {
      const matchesSearch = !term || row.name.toLowerCase().includes(term) || row.slug.includes(term);
      const matchesStatus = statusFilter === 'ALL' || row.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [gyms, search, statusFilter]);

  async function toggleStatus(id: string) {
    const gym = gyms.find((g) => g.id === id);
    if (!gym) return;

    const next: TenantStatus = gym.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    setActionError(null);

    try {
      await api(`/platform/tenants/${id}`, { method: 'PATCH', body: { status: next } });
      setGyms((prev) => prev.map((g) => (g.id === id ? { ...g, status: next } : g)));
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Erro ao alterar o status');
    }
  }

  async function resendInvite(gym: GymListItem) {
    if (!gym.ownerEmail) return;
    setActionError(null);
    setInviteNotice(null);

    try {
      const invite = await api<InviteNotice>(`/platform/tenants/${gym.id}/owner-invitation`, {
        method: 'POST',
        body: { email: gym.ownerEmail },
      });
      setInviteNotice(invite);
      setGyms((prev) =>
        prev.map((g) => (g.id === gym.id ? { ...g, ownerPending: true, ownerInviteExpired: false } : g)),
      );
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Erro ao reenviar convite');
    }
  }

  function handleAction(id: string, gymId: string) {
    if (id === 'details') {
      navigate(`/gyms/${gymId}`);
    } else if (id === 'edit') {
      navigate(`/gyms/${gymId}/edit`);
    } else if (id === 'resend-invite') {
      const gym = gyms.find((g) => g.id === gymId);
      if (gym) void resendInvite(gym);
    } else if (id === 'toggle-status') {
      const gym = gyms.find((g) => g.id === gymId);
      if (gym?.status === 'ACTIVE') {
        setPendingGymId(gymId);
      } else {
        void toggleStatus(gymId);
      }
    }
  }

  function getActions(gym: GymListItem): RowAction[] {
    const inviteActions: RowAction[] =
      gym.ownerPending || gym.ownerInviteExpired
        ? [
            {
              id: 'resend-invite',
              label: 'Reenviar convite',
              icon: <LinkIcon className="size-4 shrink-0 text-slate-500" aria-hidden="true" />,
            },
          ]
        : [];

    return [
      {
        id: 'details',
        label: 'Ver detalhes',
        icon: <EyeIcon className="size-4 shrink-0 text-slate-500" aria-hidden="true" />,
      },
      ...inviteActions,
      {
        id: 'edit',
        label: 'Editar',
        icon: <PencilSquareIcon className="size-4 shrink-0 text-slate-500" aria-hidden="true" />,
      },
      {
        id: 'toggle-status',
        label: gym.status === 'ACTIVE' ? 'Suspender' : 'Ativar',
        icon: (
          <span
            className={`inline-block size-2 shrink-0 rounded-full ${
              gym.status === 'ACTIVE' ? 'bg-red-500' : 'bg-emerald-500'
            }`}
            aria-hidden="true"
          />
        ),
        variant: gym.status === 'ACTIVE' ? 'danger' : undefined,
      },
    ];
  }

  const pendingGym = gyms.find((g) => g.id === pendingGymId);

  return (
    <section className="space-y-6">
      <header className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Academias</h1>
        <Button onPress={() => navigate('/gyms/new')}>
          <PlusIcon className="size-4" aria-hidden="true" />
          Nova academia
        </Button>
      </header>

      <div className="flex flex-wrap items-end gap-3">
        <TextField type="search" value={search} onChange={setSearch} className="w-full sm:w-64">
          <Label className="sr-only">Buscar por nome</Label>
          <Input placeholder="Buscar por nome" />
        </TextField>

        <FilterSelect
          label="Status"
          value={statusFilter}
          onChange={(v) => setStatusFilter(v as 'ALL' | TenantStatus)}
          options={[
            { value: 'ALL', label: 'Todos os status' },
            { value: 'ACTIVE', label: 'Ativa' },
            { value: 'SUSPENDED', label: 'Suspensa' },
          ]}
        />
      </div>

      {inviteNotice && (
        <InviteLinkBox token={inviteNotice.token} email={inviteNotice.email} expiresAt={inviteNotice.expiresAt} />
      )}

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
            <Table.Content aria-label="Todas as academias da plataforma" className="min-w-[900px]">
              <Table.Header>
                <Table.Column className="!rounded-none after:hidden" isRowHeader>Nome</Table.Column>
                <Table.Column className="!rounded-none after:hidden">Cidade/UF</Table.Column>
                <Table.Column className="!rounded-none after:hidden">Status</Table.Column>
                <Table.Column className="!rounded-none after:hidden">Dono</Table.Column>
                <Table.Column className="!rounded-none text-right after:hidden">Alunos ativos</Table.Column>
                <Table.Column className="!rounded-none text-right after:hidden">Professores</Table.Column>
                <Table.Column className="!rounded-none after:hidden">Criada em</Table.Column>
                <Table.Column className="!rounded-none after:hidden">
                  <span className="sr-only">Ações</span>
                </Table.Column>
              </Table.Header>
              <Table.Body
                renderEmptyState={() => (
                  <span className="text-slate-500">
                    {loading ? 'Carregando academias...' : 'Nenhuma academia encontrada.'}
                  </span>
                )}
              >
                {rows.map((row) => (
                  <Table.Row key={row.id} id={row.id}>
                    <Table.Cell>
                      <div>
                        <p className="font-medium">{row.name}</p>
                        <p className="text-xs text-slate-500">{row.slug}</p>
                      </div>
                    </Table.Cell>
                    <Table.Cell>{row.city && row.state ? `${row.city}/${row.state}` : '—'}</Table.Cell>
                    <Table.Cell>
                      <Badge tone={row.status === 'ACTIVE' ? 'green' : 'red'}>{STATUS_LABELS[row.status]}</Badge>
                    </Table.Cell>
                    <Table.Cell>
                      <div className="flex flex-col items-start gap-1">
                        <span className="text-slate-600">{row.ownerEmail ?? '—'}</span>
                        {row.ownerPending && <Badge tone="blue">Convite pendente</Badge>}
                        {row.ownerInviteExpired && <Badge tone="red">Convite expirado</Badge>}
                      </div>
                    </Table.Cell>
                    <Table.Cell className="text-right tabular-nums">{row.activeStudents}</Table.Cell>
                    <Table.Cell className="text-right tabular-nums">{row.trainers}</Table.Cell>
                    <Table.Cell>{formatDateTime(row.createdAt)}</Table.Cell>
                    <Table.Cell className="text-right">
                      <RowActionsMenu
                        triggerLabel={`Ações para ${row.name}`}
                        actions={getActions(row)}
                        onAction={(id) => handleAction(id, row.id)}
                      />
                    </Table.Cell>
                  </Table.Row>
                ))}
              </Table.Body>
            </Table.Content>
          </Table.ScrollContainer>
        </Table>
      </div>

      <ConfirmModal
        isOpen={pendingGymId !== null}
        onClose={() => setPendingGymId(null)}
        onConfirm={() => {
          if (pendingGymId) void toggleStatus(pendingGymId);
          setPendingGymId(null);
        }}
        status="warning"
        confirmVariant="danger"
        title="Suspender academia?"
        description={`A academia "${pendingGym?.name}" ficará inacessível para seus alunos e professores. Você pode reativá-la a qualquer momento.`}
        confirmLabel="Suspender"
      />
    </section>
  );
}
