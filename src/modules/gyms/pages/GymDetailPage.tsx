import { useEffect, useState } from 'react';
import { Button, Table } from '@heroui/react';
import { ArrowLeftIcon, LinkIcon, PencilSquareIcon } from '@heroicons/react/24/outline';
import { useNavigate, useParams } from 'react-router-dom';
import { Badge } from '../../../shared/components/Badge';
import { InviteLinkBox } from '../../../shared/components/InviteLinkBox';
import { api } from '../../../shared/lib/api';
import { formatCnpj } from '../../../shared/lib/format';
import { STATUS_LABELS, TYPE_LABELS, type TenantStatus, type TenantType } from '../data/gyms.mock';

interface GymDetail {
  id: string;
  name: string;
  slug: string;
  type: TenantType;
  status: TenantStatus;
  city: string | null;
  state: string | null;
  cnpj: string | null;
  ownerEmail: string | null;
  ownerPending: boolean;
  ownerInviteExpired: boolean;
  activeStudents: number;
  trainers: number;
  createdAt: string;
}

interface AuditEntry {
  id: string;
  action: string;
  payload: Record<string, unknown> | null;
  createdAt: string;
  actorEmail: string | null;
}

interface InviteNotice {
  token: string;
  email: string;
  expiresAt: string;
}

const ACTION_LABELS: Record<string, string> = {
  TENANT_CREATED: 'Academia criada',
  TENANT_UPDATED: 'Dados alterados',
  INVITATION_CREATED: 'Convite criado',
  INVITATION_ACCEPTED: 'Convite aceito',
  OWNER_INVITATION_REISSUED: 'Convite do dono reenviado',
  MEMBERSHIP_UPDATED: 'Vínculo alterado',
};

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
}

function describePayload(payload: Record<string, unknown> | null): string {
  if (!payload) return '';
  if (Array.isArray(payload.changes)) return `Campos: ${payload.changes.join(', ')}`;
  if (typeof payload.email === 'string') return payload.email;
  if (typeof payload.slug === 'string') return `Slug: ${payload.slug}`;
  return '';
}

export function GymDetailPage() {
  const navigate = useNavigate();
  const { gymId = '' } = useParams();

  const [gym, setGym] = useState<GymDetail | null>(null);
  const [audit, setAudit] = useState<AuditEntry[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [invite, setInvite] = useState<InviteNotice | null>(null);
  const [resending, setResending] = useState(false);

  useEffect(() => {
    let active = true;

    Promise.all([
      api<GymDetail>(`/platform/tenants/${gymId}`),
      api<AuditEntry[]>(`/platform/tenants/${gymId}/audit-logs?limit=50`),
    ])
      .then(([detail, history]) => {
        if (!active) return;
        setGym(detail);
        setAudit(history);
      })
      .catch((err: unknown) => {
        if (active) setLoadError(err instanceof Error ? err.message : 'Erro ao carregar academia');
      });

    return () => {
      active = false;
    };
  }, [gymId]);

  async function resendInvite() {
    if (!gym?.ownerEmail) return;
    setActionError(null);
    setResending(true);

    try {
      const created = await api<InviteNotice>(`/platform/tenants/${gym.id}/owner-invitation`, {
        method: 'POST',
        body: { email: gym.ownerEmail },
      });
      setInvite(created);
      setGym({ ...gym, ownerPending: true, ownerInviteExpired: false });
      setAudit(
        await api<AuditEntry[]>(`/platform/tenants/${gymId}/audit-logs?limit=50`),
      );
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Erro ao reenviar convite');
    } finally {
      setResending(false);
    }
  }

  if (loadError) {
    return (
      <section className="mx-auto max-w-4xl space-y-6">
        <Header onBack={() => navigate('/gyms')} title="Academia" />
        <p role="alert" className="text-sm text-red-600">
          {loadError}
        </p>
      </section>
    );
  }

  if (!gym) {
    return (
      <section className="mx-auto max-w-4xl space-y-6">
        <Header onBack={() => navigate('/gyms')} title="Academia" />
        <p className="text-sm text-slate-500">Carregando academia...</p>
      </section>
    );
  }

  const location = gym.city && gym.state ? `${gym.city}/${gym.state}` : '—';
  const showResend = gym.ownerPending || gym.ownerInviteExpired;

  return (
    <section className="mx-auto max-w-4xl space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" isIconOnly onPress={() => navigate('/gyms')} aria-label="Voltar">
            <ArrowLeftIcon className="size-4" aria-hidden="true" />
          </Button>
          <h1 className="text-2xl font-semibold">{gym.name}</h1>
          <Badge tone={gym.status === 'ACTIVE' ? 'green' : 'red'}>{STATUS_LABELS[gym.status]}</Badge>
        </div>
        <Button variant="secondary" onPress={() => navigate(`/gyms/${gym.id}/edit`)}>
          <PencilSquareIcon className="size-4" aria-hidden="true" />
          Editar
        </Button>
      </header>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="space-y-3 rounded-xl bg-white p-6 shadow">
          <h2 className="text-sm font-semibold text-slate-700">Dados</h2>
          <dl className="space-y-2 text-sm">
            <Row label="Tipo" value={TYPE_LABELS[gym.type]} />
            <Row label="Slug" value={gym.slug} />
            <Row label="CNPJ" value={gym.cnpj ? formatCnpj(gym.cnpj) : '—'} />
            <Row label="Cidade/UF" value={location} />
            <Row label="Criada em" value={formatDateTime(gym.createdAt)} />
          </dl>
        </div>

        <div className="space-y-3 rounded-xl bg-white p-6 shadow">
          <h2 className="text-sm font-semibold text-slate-700">Dono</h2>
          <p className="text-sm text-slate-700">{gym.ownerEmail ?? '—'}</p>
          <div className="flex flex-wrap items-center gap-2">
            {gym.ownerPending && <Badge tone="blue">Convite pendente</Badge>}
            {gym.ownerInviteExpired && <Badge tone="red">Convite expirado</Badge>}
            {!gym.ownerPending && !gym.ownerInviteExpired && gym.ownerEmail && (
              <Badge tone="green">Acesso ativo</Badge>
            )}
          </div>
          {showResend && gym.ownerEmail && (
            <Button variant="secondary" size="sm" onPress={resendInvite} isDisabled={resending}>
              <LinkIcon className="size-4" aria-hidden="true" />
              {resending ? 'Gerando...' : 'Reenviar convite'}
            </Button>
          )}
          {actionError && (
            <p role="alert" className="text-sm text-red-600">
              {actionError}
            </p>
          )}
        </div>

        <div className="rounded-xl bg-white p-6 shadow">
          <p className="text-sm text-slate-500">Alunos ativos</p>
          <p className="text-3xl font-semibold tabular-nums">{gym.activeStudents}</p>
        </div>
        <div className="rounded-xl bg-white p-6 shadow">
          <p className="text-sm text-slate-500">Professores</p>
          <p className="text-3xl font-semibold tabular-nums">{gym.trainers}</p>
        </div>
      </div>

      {invite && <InviteLinkBox token={invite.token} email={invite.email} expiresAt={invite.expiresAt} />}

      <div className="space-y-3">
        <h2 className="text-lg font-semibold">Histórico</h2>
        <div className="overflow-hidden rounded-xl bg-white shadow">
          <Table variant="secondary">
            <Table.ScrollContainer>
              <Table.Content aria-label="Histórico de ações da academia" className="min-w-[640px]">
                <Table.Header>
                  <Table.Column isRowHeader className="!rounded-none after:hidden">Data</Table.Column>
                  <Table.Column className="!rounded-none after:hidden">Ação</Table.Column>
                  <Table.Column className="!rounded-none after:hidden">Responsável</Table.Column>
                  <Table.Column className="!rounded-none after:hidden">Detalhes</Table.Column>
                </Table.Header>
                <Table.Body
                  renderEmptyState={() => <span className="text-slate-500">Nenhuma ação registrada.</span>}
                >
                  {audit.map((entry) => (
                    <Table.Row key={entry.id} id={entry.id}>
                      <Table.Cell>{formatDateTime(entry.createdAt)}</Table.Cell>
                      <Table.Cell>{ACTION_LABELS[entry.action] ?? entry.action}</Table.Cell>
                      <Table.Cell>{entry.actorEmail ?? '—'}</Table.Cell>
                      <Table.Cell>{describePayload(entry.payload)}</Table.Cell>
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

function Header({ onBack, title }: { onBack: () => void; title: string }) {
  return (
    <header className="flex items-center gap-3">
      <Button variant="ghost" size="sm" isIconOnly onPress={onBack} aria-label="Voltar">
        <ArrowLeftIcon className="size-4" aria-hidden="true" />
      </Button>
      <h1 className="text-2xl font-semibold">{title}</h1>
    </header>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-slate-500">{label}</dt>
      <dd className="text-right text-slate-800">{value}</dd>
    </div>
  );
}
