import { Button, FieldError, Form, Input, Label, ListBox, Select, TextField } from '@heroui/react';
import { ArrowLeftIcon } from '@heroicons/react/24/outline';
import type { Key } from '@heroui/react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ColorPickerField, parseColor, type Color } from '../../../shared/components/ColorPickerField';
import { LogoUpload } from '../../../shared/components/LogoUpload';
import { InviteLinkBox } from '../../../shared/components/InviteLinkBox';
import { api } from '../../../shared/lib/api';
import { formatCnpj } from '../../../shared/lib/format';
import { fetchCities, fetchStates } from '../../../shared/lib/ibge';

type Option = { value: string; label: string };

interface CreatedInvite {
  token: string;
  email: string;
  expiresAt: string;
}

function slugify(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function NewGymPage() {
  const navigate = useNavigate();

  // Dados principais
  const [name, setName] = useState('');
  // Logo: a escolha fica na tela, mas o envio depende do bucket de armazenamento (ainda não contratado).
  const [logo, setLogo] = useState<File | null>(null);
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [cnpj, setCnpj] = useState('');

  // Localização (cidade e UF; endereço completo fica para a edição)
  const [states, setStates] = useState<Option[]>([]);
  const [cities, setCities] = useState<Option[]>([]);
  const [loadingStates, setLoadingStates] = useState(true);
  const [loadingCities, setLoadingCities] = useState(false);
  const [selectedState, setSelectedState] = useState<Key | null>(null);
  const [selectedCity, setSelectedCity] = useState<Key | null>(null);

  // Identidade visual
  const [primaryColor, setPrimaryColor] = useState<Color>(() => parseColor('#3B82F6'));
  const [secondaryColor, setSecondaryColor] = useState<Color>(() => parseColor('#64748B'));

  // Dono (o nome é informado pelo próprio dono ao aceitar o convite)
  const [ownerEmail, setOwnerEmail] = useState('');

  // Envio
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [createdInvite, setCreatedInvite] = useState<CreatedInvite | null>(null);

  useEffect(() => {
    fetchStates()
      .then(setStates)
      .finally(() => setLoadingStates(false));
  }, []);

  function loadCities(stateCode: string) {
    setLoadingCities(true);
    fetchCities(stateCode)
      .then(setCities)
      .finally(() => setLoadingCities(false));
  }

  function handleStateChange(key: Key | null) {
    setSelectedState(key);
    setSelectedCity(null);
    setCities([]);
    if (key) loadCities(key as string);
  }

  function handleNameChange(value: string) {
    setName(value);
    if (!slugTouched) setSlug(slugify(value));
  }

  function handleSlugChange(value: string) {
    setSlugTouched(true);
    setSlug(slugify(value));
  }

  async function handleSubmit(e: React.SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitError(null);
    setSubmitting(true);

    // TODO: enviar a logo (logo) quando houver bucket de armazenamento.
    try {
      const result = await api<{ ownerInvitation: CreatedInvite }>('/platform/tenants', {
        method: 'POST',
        body: {
          type: 'GYM',
          name: name.trim(),
          slug,
          cnpj: cnpj.replace(/\D/g, '') || undefined,
          state: selectedState as string,
          city: selectedCity as string,
          branding: {
            primaryColor: primaryColor.toString('hex'),
            secondaryColor: secondaryColor.toString('hex'),
          },
          ownerEmail,
        },
      });
      setCreatedInvite(result.ownerInvitation);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Erro ao cadastrar academia');
    } finally {
      setSubmitting(false);
    }
  }

  if (createdInvite) {
    return (
      <section className="mx-auto max-w-2xl space-y-6">
        <h1 className="text-2xl font-semibold">Academia cadastrada</h1>
        <div className="space-y-5 rounded-xl bg-white p-6 shadow">
          <InviteLinkBox
            token={createdInvite.token}
            email={createdInvite.email}
            expiresAt={createdInvite.expiresAt}
          />
          <div className="flex justify-end">
            <Button onPress={() => navigate('/gyms')}>Ir para academias</Button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-2xl space-y-6">
      <header className="flex items-center gap-3">
        <Button variant="ghost" size="sm" onPress={() => navigate('/gyms')} aria-label="Voltar">
          <ArrowLeftIcon className="size-4" aria-hidden="true" />
        </Button>
        <h1 className="text-2xl font-semibold">Nova Academia</h1>
      </header>

      <div className="rounded-xl bg-white p-6 shadow">
        <Form onSubmit={handleSubmit} className="flex flex-col gap-5">

          {/* Logo + Nome */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
            <LogoUpload label="Logo" value={logo} onChange={setLogo} />
            <TextField isRequired name="name" value={name} onChange={handleNameChange} className="flex-1">
              <Label>Nome</Label>
              <Input placeholder="Nome da academia" />
              <FieldError />
            </TextField>
          </div>

          {/* Slug + CNPJ */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <TextField isRequired name="slug" value={slug} onChange={handleSlugChange} className="w-full">
              <Label>Identificador (slug)</Label>
              <Input placeholder="minha-academia" />
              <FieldError />
            </TextField>

            <TextField
              name="cnpj"
              value={cnpj}
              onChange={(v) => setCnpj(formatCnpj(v))}
              className="w-full"
            >
              <Label>CNPJ</Label>
              <Input placeholder="00.000.000/0000-00" />
              <FieldError />
            </TextField>
          </div>

          {/* Localização */}
          <div className="rounded-lg border border-slate-200 p-4 space-y-4">
            <p className="text-sm font-semibold text-slate-700">Localização</p>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Select
                isRequired
                isDisabled={loadingStates}
                name="state"
                placeholder={loadingStates ? 'Carregando...' : 'Selecione'}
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

          {/* Identidade visual */}
          <div className="rounded-lg border border-slate-200 p-4 space-y-3">
            <p className="text-sm font-semibold text-slate-700">Identidade visual</p>
            <div className="grid grid-cols-2 gap-4">
              <ColorPickerField
                label="Cor primária"
                value={primaryColor}
                onChange={setPrimaryColor}
              />
              <ColorPickerField
                label="Cor secundária"
                value={secondaryColor}
                onChange={setSecondaryColor}
              />
            </div>
          </div>

          {/* Dono */}
          <div className="rounded-lg border border-slate-200 p-4 space-y-4">
            <p className="text-sm font-semibold text-slate-700">Dono</p>
            <TextField
              isRequired
              name="ownerEmail"
              type="email"
              value={ownerEmail}
              onChange={setOwnerEmail}
              className="w-full"
            >
              <Label>E-mail</Label>
              <Input placeholder="email@exemplo.com" />
              <FieldError />
            </TextField>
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
              {submitting ? 'Cadastrando...' : 'Cadastrar'}
            </Button>
          </div>

        </Form>
      </div>
    </section>
  );
}
