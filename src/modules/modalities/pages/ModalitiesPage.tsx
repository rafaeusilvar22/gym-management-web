import { Button, FieldError, Form, Input, Label, Table, TextField } from '@heroui/react';
import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Badge } from '../../../shared/components/Badge';
import { api } from '../../../shared/lib/api';

interface Modality {
  id: string;
  name: string;
  active: boolean;
}

export function ModalitiesPage() {
  const { tenantId = '' } = useParams();

  const [modalities, setModalities] = useState<Modality[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [name, setName] = useState('');
  const [adding, setAdding] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    api<Modality[]>('/tenant/modalities', { tenantId })
      .then((list) => {
        if (active) setModalities(list);
      })
      .catch((err: unknown) => {
        if (active) setLoadError(err instanceof Error ? err.message : 'Erro ao carregar modalidades');
      });

    return () => {
      active = false;
    };
  }, [tenantId, reloadKey]);

  async function handleAdd(e: React.SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    setActionError(null);
    setAdding(true);

    try {
      await api<Modality>('/tenant/modalities', {
        method: 'POST',
        tenantId,
        body: { name: name.trim() },
      });
      setName('');
      setReloadKey((key) => key + 1);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Não foi possível adicionar a modalidade');
    } finally {
      setAdding(false);
    }
  }

  async function handleToggle(modality: Modality) {
    setActionError(null);
    setBusyId(modality.id);

    try {
      await api<Modality>(`/tenant/modalities/${modality.id}`, {
        method: 'PATCH',
        tenantId,
        body: { active: !modality.active },
      });
      setReloadKey((key) => key + 1);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Não foi possível alterar a modalidade');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="mx-auto max-w-3xl space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold">Modalidades</h1>
        <p className="text-sm text-slate-500">
          Defina as modalidades que a academia oferece. Os professores escolhem entre elas no cadastro.
        </p>
      </header>

      <div className="space-y-4 rounded-xl bg-white p-6 shadow">
        <Form onSubmit={handleAdd} className="flex flex-col gap-4 sm:flex-row sm:items-end">
          <TextField isRequired name="name" value={name} onChange={setName} className="w-full">
            <Label>Nova modalidade</Label>
            <Input placeholder="Ex.: Jiu-jitsu" />
            <FieldError />
          </TextField>
          <Button type="submit" isDisabled={adding || name.trim().length < 2} className="shrink-0">
            {adding ? 'Adicionando...' : 'Adicionar'}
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
            <Table.Content aria-label="Modalidades da academia" className="min-w-[480px]">
              <Table.Header>
                <Table.Column className="!rounded-none after:hidden" isRowHeader>Modalidade</Table.Column>
                <Table.Column className="!rounded-none after:hidden">Status</Table.Column>
                <Table.Column className="!rounded-none after:hidden">
                  <span className="sr-only">Ações</span>
                </Table.Column>
              </Table.Header>
              <Table.Body
                renderEmptyState={() => (
                  <span className="text-slate-500">
                    {modalities ? 'Nenhuma modalidade cadastrada.' : 'Carregando modalidades...'}
                  </span>
                )}
              >
                {(modalities ?? []).map((modality) => (
                  <Table.Row key={modality.id} id={modality.id}>
                    <Table.Cell>
                      <p className="font-medium">{modality.name}</p>
                    </Table.Cell>
                    <Table.Cell>
                      <Badge tone={modality.active ? 'green' : 'slate'}>
                        {modality.active ? 'Ativa' : 'Desativada'}
                      </Badge>
                    </Table.Cell>
                    <Table.Cell className="text-right">
                      <Button
                        variant="secondary"
                        size="sm"
                        isDisabled={busyId === modality.id}
                        onPress={() => void handleToggle(modality)}
                      >
                        {modality.active ? 'Desativar' : 'Ativar'}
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
