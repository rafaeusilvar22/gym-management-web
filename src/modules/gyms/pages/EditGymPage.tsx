import { Button, FieldError, Form, Input, Label, ListBox, Select, TextField } from '@heroui/react';
import { ArrowLeftIcon } from '@heroicons/react/24/outline';
import type { Key } from '@heroui/react';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ColorPickerField, parseColor, type Color } from '../../../shared/components/ColorPickerField';
import { api } from '../../../shared/lib/api';
import { formatCnpj } from '../../../shared/lib/format';
import { fetchCities, fetchStates } from '../../../shared/lib/ibge';
import { STATUS_LABELS, type TenantStatus } from '../data/gyms.mock';

type Option = { value: string; label: string };

interface GymDetail {
  id: string;
  name: string;
  slug: string;
  status: TenantStatus;
  city: string | null;
  state: string | null;
  cnpj: string | null;
  branding: { primaryColor?: string; secondaryColor?: string } | null;
  ownerEmail: string | null;
  ownerPending: boolean;
}

const STATUS_OPTIONS: Option[] = [
  { value: 'ACTIVE', label: STATUS_LABELS.ACTIVE },
  { value: 'SUSPENDED', label: STATUS_LABELS.SUSPENDED },
];

export function EditGymPage() {
  const navigate = useNavigate();
  const { gymId = '' } = useParams();

  const [gym, setGym] = useState<GymDetail | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [cnpj, setCnpj] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<Key | null>(null);

  const [states, setStates] = useState<Option[]>([]);
  const [cities, setCities] = useState<Option[]>([]);
  const [loadingCities, setLoadingCities] = useState(false);
  const [selectedState, setSelectedState] = useState<Key | null>(null);
  const [selectedCity, setSelectedCity] = useState<Key | null>(null);

  const [primaryColor, setPrimaryColor] = useState<Color>(() => parseColor('#3B82F6'));
  const [secondaryColor, setSecondaryColor] = useState<Color>(() => parseColor('#64748B'));

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    api<GymDetail>(`/platform/tenants/${gymId}`)
      .then((data) => {
        if (!active) return;
        setGym(data);
        setName(data.name);
        setCnpj(formatCnpj(data.cnpj ?? ''));
        setSelectedStatus(data.status);
        setSelectedState(data.state);
        setSelectedCity(data.city);
        setPrimaryColor(parseColor(data.branding?.primaryColor ?? '#3B82F6'));
        setSecondaryColor(parseColor(data.branding?.secondaryColor ?? '#64748B'));

        if (data.state) {
          setLoadingCities(true);
          fetchCities(data.state)
            .then((list) => {
              if (active) setCities(list);
            })
            .finally(() => {
              if (active) setLoadingCities(false);
            });
        }
      })
      .catch((err: unknown) => {
        if (active) setLoadError(err instanceof Error ? err.message : 'Erro ao carregar academia');
      });

    fetchStates().then((list) => {
      if (active) setStates(list);
    });

    return () => {
      active = false;
    };
  }, [gymId]);

  function handleStateChange(key: Key | null) {
    setSelectedState(key);
    setSelectedCity(null);
    setCities([]);

    if (key) {
      setLoadingCities(true);
      fetchCities(key as string)
        .then(setCities)
        .finally(() => setLoadingCities(false));
    }
  }

  async function handleSubmit(e: React.SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitError(null);
    setSubmitting(true);

    try {
      const digits = cnpj.replace(/\D/g, '');

      await api(`/platform/tenants/${gymId}`, {
        method: 'PATCH',
        body: {
          name: name.trim(),
          cnpj: digits ? digits : null,
          state: selectedState as string,
          city: selectedCity as string,
          branding: {
            primaryColor: primaryColor.toString('hex'),
            secondaryColor: secondaryColor.toString('hex'),
          },
          status: selectedStatus as TenantStatus,
        },
      });

      navigate('/gyms');
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Erro ao salvar academia');
    } finally {
      setSubmitting(false);
    }
  }

  const header = (
    <header className="flex items-center gap-3">
      <Button variant="ghost" size="sm" onPress={() => navigate('/gyms')} aria-label="Voltar">
        <ArrowLeftIcon className="size-4" aria-hidden="true" />
      </Button>
      <h1 className="text-2xl font-semibold">Editar academia</h1>
    </header>
  );

  if (loadError) {
    return (
      <section className="mx-auto max-w-2xl space-y-6">
        {header}
        <p role="alert" className="text-sm text-red-600">{loadError}</p>
      </section>
    );
  }

  if (!gym) {
    return (
      <section className="mx-auto max-w-2xl space-y-6">
        {header}
        <p className="text-sm text-slate-500">Carregando academia...</p>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-2xl space-y-6">
      {header}

      <div className="rounded-xl bg-white p-6 shadow">
        <Form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <TextField isRequired name="name" value={name} onChange={setName} className="w-full">
            <Label>Nome</Label>
            <Input />
            <FieldError />
          </TextField>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <TextField isReadOnly name="slug" value={gym.slug} className="w-full">
              <Label>Identificador (slug)</Label>
              <Input />
            </TextField>

            <TextField name="cnpj" value={cnpj} onChange={(v) => setCnpj(formatCnpj(v))} className="w-full">
              <Label>CNPJ</Label>
              <Input placeholder="00.000.000/0000-00" />
              <FieldError />
            </TextField>
          </div>

          <div className="rounded-lg border border-slate-200 p-4 space-y-4">
            <p className="text-sm font-semibold text-slate-700">Localização</p>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Select
                isRequired
                name="state"
                placeholder="Selecione"
                value={selectedState}
                onChange={handleStateChange}
                className="w-full"
              >
                <Label>Estado</Label>
                <Select.Trigger>
                  <Select.Value />
                  <Select.Indicator />
                </Select.Trigger>
                <Select.Popover>
                  <ListBox>
                    {states.map((s) => (
                      <ListBox.Item key={s.value} id={s.value} textValue={s.label}>
                        {s.label}
                        <ListBox.ItemIndicator />
                      </ListBox.Item>
                    ))}
                  </ListBox>
                </Select.Popover>
              </Select>

              <Select
                isRequired
                isDisabled={!selectedState || loadingCities}
                name="city"
                placeholder={loadingCities ? 'Carregando...' : 'Selecione'}
                value={selectedCity}
                onChange={setSelectedCity}
                className="w-full"
              >
                <Label>Cidade</Label>
                <Select.Trigger>
                  <Select.Value />
                  <Select.Indicator />
                </Select.Trigger>
                <Select.Popover>
                  <ListBox>
                    {cities.map((c) => (
                      <ListBox.Item key={c.value} id={c.value} textValue={c.label}>
                        {c.label}
                        <ListBox.ItemIndicator />
                      </ListBox.Item>
                    ))}
                  </ListBox>
                </Select.Popover>
              </Select>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 p-4 space-y-3">
            <p className="text-sm font-semibold text-slate-700">Identidade visual</p>
            <div className="grid grid-cols-2 gap-4">
              <ColorPickerField label="Cor primária" value={primaryColor} onChange={setPrimaryColor} />
              <ColorPickerField label="Cor secundária" value={secondaryColor} onChange={setSecondaryColor} />
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 p-4 space-y-4">
            <p className="text-sm font-semibold text-slate-700">Status</p>
            <Select
              isRequired
              name="status"
              value={selectedStatus}
              onChange={setSelectedStatus}
              className="w-full sm:w-1/2"
            >
              <Label>Status</Label>
              <Select.Trigger>
                <Select.Value />
                <Select.Indicator />
              </Select.Trigger>
              <Select.Popover>
                <ListBox>
                  {STATUS_OPTIONS.map((s) => (
                    <ListBox.Item key={s.value} id={s.value} textValue={s.label}>
                      {s.label}
                      <ListBox.ItemIndicator />
                    </ListBox.Item>
                  ))}
                </ListBox>
              </Select.Popover>
            </Select>
          </div>

          <div className="rounded-lg border border-slate-200 p-4 space-y-2 text-sm text-slate-600">
            <p className="font-semibold text-slate-700">Dono</p>
            <p>{gym.ownerEmail ?? '—'}{gym.ownerPending ? ' (convite pendente)' : ''}</p>
          </div>

          {submitError && (
            <p role="alert" className="text-sm text-red-600">
              {submitError}
            </p>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" onPress={() => navigate('/gyms')} isDisabled={submitting}>
              Cancelar
            </Button>
            <Button type="submit" isDisabled={submitting}>
              {submitting ? 'Salvando...' : 'Salvar'}
            </Button>
          </div>
        </Form>
      </div>
    </section>
  );
}
