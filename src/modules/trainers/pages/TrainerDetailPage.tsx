import { Button, Checkbox, CheckboxGroup, FieldError, Form, Input, Label, TextField } from '@heroui/react';
import { ArrowLeftIcon } from '@heroicons/react/24/outline';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Badge } from '../../../shared/components/Badge';
import { ConfirmModal } from '../../../shared/components/ConfirmModal';
import { api } from '../../../shared/lib/api';
import { formatPhone } from '../../../shared/lib/format';

interface Modality {
  id: string;
  name: string;
  active: boolean;
}

interface Trainer {
  id: string;
  status: 'ACTIVE' | 'ENDED';
  startedAt: string;
  endedAt: string | null;
  phone: string | null;
  cref: string | null;
  modalities: Modality[];
  user: { id: string; email: string; name: string | null };
}

interface TrainersResponse {
  trainers: Trainer[];
}

const orNull = (value: string) => (value.trim() ? value.trim() : null);

export function TrainerDetailPage() {
  const { tenantId = '', membershipId = '' } = useParams();
  const navigate = useNavigate();

  const [trainer, setTrainer] = useState<Trainer | null>(null);
  const [allModalities, setAllModalities] = useState<Modality[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [phone, setPhone] = useState('');
  const [cref, setCref] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const [confirmChangeStatus, setConfirmChangeStatus] = useState(false);
  const [statusError, setStatusError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    Promise.all([
      api<TrainersResponse>('/tenant/trainers', { tenantId }),
      api<Modality[]>('/tenant/modalities', { tenantId }),
    ])
      .then(([trainersResult, modalitiesResult]) => {
        if (!active) return;
        const found = trainersResult.trainers.find((t) => t.id === membershipId);
        if (!found) {
          setLoadError('Professor não encontrado');
          return;
        }
        setTrainer(found);
        setAllModalities(modalitiesResult);
        setPhone(formatPhone(found.phone ?? ''));
        setCref(found.cref ?? '');
        setSelectedIds(found.modalities.map((m) => m.id));
      })
      .catch((err: unknown) => {
        if (active) setLoadError(err instanceof Error ? err.message : 'Erro ao carregar professor');
      });

    return () => {
      active = false;
    };
  }, [tenantId, membershipId]);

  // Modalidades ativas, mais as desativadas que o professor já tinha (mantidas, mas sem poder adicionar).
  const options = allModalities.filter(
    (m) => m.active || selectedIds.includes(m.id) || trainer?.modalities.some((t) => t.id === m.id),
  );

  async function handleSave(e: React.SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitError(null);
    setSaved(false);
    setSubmitting(true);

    try {
      await api(`/tenant/trainers/${membershipId}`, {
        method: 'PATCH',
        tenantId,
        body: {
          phone: phone.replace(/\D/g, '') || null,
          cref: orNull(cref),
          modalityIds: selectedIds,
        },
      });
      setSaved(true);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Erro ao salvar dados do professor');
    } finally {
      setSubmitting(false);
    }
  }

  // Encerrar ou reativar o vínculo. O histórico continua associado a ele.
  async function handleToggleStatus() {
    if (!trainer) return;
    setStatusError(null);

    try {
      await api(`/tenant/memberships/${membershipId}`, {
        method: 'PATCH',
        tenantId,
        body: { status: trainer.status === 'ACTIVE' ? 'ENDED' : 'ACTIVE' },
      });
      navigate(`/gestao/${tenantId}/professores`);
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : 'Não foi possível alterar o vínculo');
    }
  }

  const header = (
    <header className="flex items-center gap-3">
      <Button variant="ghost" size="sm" onPress={() => navigate(`/gestao/${tenantId}/professores`)} aria-label="Voltar">
        <ArrowLeftIcon className="size-4" aria-hidden="true" />
      </Button>
      <h1 className="text-2xl font-semibold">Professor</h1>
    </header>
  );

  if (loadError) {
    return (
      <section className="mx-auto max-w-2xl space-y-6">
        {header}
        <p role="alert" className="text-sm text-red-600">
          {loadError}
        </p>
      </section>
    );
  }

  if (!trainer) {
    return (
      <section className="mx-auto max-w-2xl space-y-6">
        {header}
        <p className="text-sm text-slate-500">Carregando professor...</p>
      </section>
    );
  }

  const isActive = trainer.status === 'ACTIVE';

  return (
    <section className="mx-auto max-w-2xl space-y-6">
      {header}

      <div className="flex flex-wrap items-center gap-3">
        <p className="text-lg font-semibold">{trainer.user.name ?? trainer.user.email}</p>
        <Badge tone={isActive ? 'green' : 'slate'}>{isActive ? 'Ativo' : 'Encerrado'}</Badge>
      </div>

      <div className="space-y-5 rounded-xl bg-white p-6 shadow">
        <TextField isReadOnly name="email" value={trainer.user.email} className="w-full">
          <Label>E-mail</Label>
          <Input />
        </TextField>

        <Form onSubmit={handleSave} className="flex flex-col gap-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <TextField name="phone" value={phone} onChange={(v) => setPhone(formatPhone(v))} className="w-full">
              <Label>Telefone</Label>
              <Input placeholder="(00) 00000-0000" />
              <FieldError />
            </TextField>

            <TextField name="cref" value={cref} onChange={setCref} className="w-full">
              <Label>CREF</Label>
              <Input placeholder="Opcional" />
              <FieldError />
            </TextField>
          </div>

          <div className="space-y-3">
            <p className="text-sm font-medium text-slate-700">Modalidades que ensina</p>
            {options.length === 0 ? (
              <p className="text-sm text-slate-500">
                A academia ainda não tem modalidades. Cadastre-as na página Modalidades.
              </p>
            ) : (
              <CheckboxGroup aria-label="Modalidades que ensina" value={selectedIds} onChange={setSelectedIds}>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {options.map((modality) => {
                    const wasLinked = trainer.modalities.some((m) => m.id === modality.id);
                    return (
                      <Checkbox
                        key={modality.id}
                        value={modality.id}
                        isDisabled={!modality.active && !wasLinked}
                      >
                        <Checkbox.Control>
                          <Checkbox.Indicator />
                        </Checkbox.Control>
                        <Checkbox.Content>
                          <Label>
                            {modality.name}
                            {!modality.active && ' (desativada)'}
                          </Label>
                        </Checkbox.Content>
                      </Checkbox>
                    );
                  })}
                </div>
              </CheckboxGroup>
            )}
          </div>

          {submitError && (
            <p role="alert" className="text-sm text-red-600">
              {submitError}
            </p>
          )}

          <div className="flex items-center justify-end gap-3">
            {saved && <p className="text-sm text-emerald-700">Dados salvos.</p>}
            <Button type="submit" isDisabled={submitting}>
              {submitting ? 'Salvando...' : 'Salvar dados'}
            </Button>
          </div>
        </Form>
      </div>

      <div className="space-y-3 rounded-xl bg-white p-6 shadow">
        <p className="text-sm font-semibold text-slate-700">Vínculo com a academia</p>
        <p className="text-sm text-slate-500">
          {isActive
            ? 'Encerrar o vínculo remove o professor da academia, mas o histórico é mantido.'
            : 'Reativar o vínculo devolve o professor à academia com o mesmo histórico.'}
        </p>
        {statusError && (
          <p role="alert" className="text-sm text-red-600">
            {statusError}
          </p>
        )}
        <div className="flex justify-end">
          <Button variant="secondary" onPress={() => setConfirmChangeStatus(true)}>
            {isActive ? 'Encerrar vínculo' : 'Reativar vínculo'}
          </Button>
        </div>
      </div>

      <ConfirmModal
        isOpen={confirmChangeStatus}
        onClose={() => setConfirmChangeStatus(false)}
        onConfirm={() => void handleToggleStatus()}
        status="accent"
        confirmVariant={isActive ? 'danger' : 'primary'}
        title={isActive ? 'Encerrar vínculo?' : 'Reativar vínculo?'}
        description={
          isActive
            ? 'O professor deixa de acessar a academia. Os dados e o histórico são mantidos.'
            : 'O professor volta a ter acesso à academia.'
        }
        confirmLabel={isActive ? 'Encerrar' : 'Reativar'}
      />
    </section>
  );
}
