import { Button, FieldError, Form, Input, Label, ListBox, Select, TextField } from '@heroui/react';
import type { Key } from '@heroui/react';
import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { ColorPickerField, parseColor, type Color } from '../../../shared/components/ColorPickerField';
import { api } from '../../../shared/lib/api';
import { applyAccentTheme, cacheAccentTheme } from '../../../shared/lib/theme';
import { formatCep, formatCnpj, formatPhone } from '../../../shared/lib/format';
import { fetchCities, fetchStates } from '../../../shared/lib/ibge';
import { fetchAddressByCep } from '../../../shared/lib/viacep';

type Option = { value: string; label: string };

interface TenantProfile {
  name: string;
  slug: string;
  cnpj: string | null;
  phone: string | null;
  zipCode: string | null;
  street: string | null;
  number: string | null;
  complement: string | null;
  neighborhood: string | null;
  state: string | null;
  city: string | null;
  branding: { primaryColor?: string; secondaryColor?: string } | null;
}

// Campo vazio vira null na API, que remove o valor guardado.
const orNull = (value: string) => (value.trim() ? value.trim() : null);

export function TenantProfilePage() {
  const { tenantId = '' } = useParams();

  const [loadError, setLoadError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);

  const [name, setName] = useState('');
  const [cnpj, setCnpj] = useState('');
  const [phone, setPhone] = useState('');

  const [zipCode, setZipCode] = useState('');
  const [street, setStreet] = useState('');
  const [number, setNumber] = useState('');
  const [complement, setComplement] = useState('');
  const [neighborhood, setNeighborhood] = useState('');

  const [states, setStates] = useState<Option[]>([]);
  const [cities, setCities] = useState<Option[]>([]);
  const [loadingCities, setLoadingCities] = useState(false);
  const [selectedState, setSelectedState] = useState<Key | null>(null);
  const [selectedCity, setSelectedCity] = useState<Key | null>(null);

  const [primaryColor, setPrimaryColor] = useState<Color>(() => parseColor('#3B82F6'));
  const [secondaryColor, setSecondaryColor] = useState<Color>(() => parseColor('#64748B'));

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    let active = true;

    api<TenantProfile>('/tenant/profile', { tenantId })
      .then((data) => {
        if (!active) return;
        setName(data.name);
        setCnpj(formatCnpj(data.cnpj ?? ''));
        setPhone(formatPhone(data.phone ?? ''));
        setZipCode(formatCep(data.zipCode ?? ''));
        setStreet(data.street ?? '');
        setNumber(data.number ?? '');
        setComplement(data.complement ?? '');
        setNeighborhood(data.neighborhood ?? '');
        setSelectedState(data.state);
        setSelectedCity(data.city);
        setPrimaryColor(parseColor(data.branding?.primaryColor ?? '#3B82F6'));
        setSecondaryColor(parseColor(data.branding?.secondaryColor ?? '#64748B'));
        setLoaded(true);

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
        if (active) setLoadError(err instanceof Error ? err.message : 'Erro ao carregar os dados da academia');
      });

    fetchStates().then((list) => {
      if (active) setStates(list);
    });

    return () => {
      active = false;
    };
  }, [tenantId]);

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

  // Ao informar um CEP válido, preenche rua, bairro, estado e cidade.
  async function handleCepBlur() {
    const address = await fetchAddressByCep(zipCode);
    if (!address) return;

    setStreet(address.logradouro);
    setNeighborhood(address.bairro);

    setSelectedState(address.uf);
    setLoadingCities(true);
    const list = await fetchCities(address.uf);
    setCities(list);
    setLoadingCities(false);
    setSelectedCity(list.find((c) => c.value === address.localidade)?.value ?? null);
  }

  async function handleSubmit(e: React.SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitError(null);
    setSaved(false);
    setSubmitting(true);

    try {
      const digits = cnpj.replace(/\D/g, '');
      const phoneDigits = phone.replace(/\D/g, '');
      const cepDigits = zipCode.replace(/\D/g, '');

      await api('/tenant/profile', {
        method: 'PATCH',
        tenantId,
        body: {
          name: name.trim(),
          cnpj: digits || null,
          phone: phoneDigits || null,
          zipCode: cepDigits || null,
          street: orNull(street),
          number: orNull(number),
          complement: orNull(complement),
          neighborhood: orNull(neighborhood),
          state: selectedState ? (selectedState as string) : undefined,
          city: selectedCity ? (selectedCity as string) : undefined,
          branding: {
            primaryColor: primaryColor.toString('hex'),
            secondaryColor: secondaryColor.toString('hex'),
          },
        },
      });

      // Atualiza o tema na hora, sem precisar recarregar a página.
      applyAccentTheme(primaryColor.toString('hex'));
      cacheAccentTheme(tenantId, primaryColor.toString('hex'));
      setSaved(true);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Erro ao salvar os dados');
    } finally {
      setSubmitting(false);
    }
  }

  if (loadError) {
    return (
      <section className="mx-auto max-w-3xl space-y-6">
        <h1 className="text-2xl font-semibold">Dados da academia</h1>
        <p role="alert" className="text-sm text-red-600">
          {loadError}
        </p>
      </section>
    );
  }

  if (!loaded) {
    return (
      <section className="mx-auto max-w-3xl space-y-6">
        <h1 className="text-2xl font-semibold">Dados da academia</h1>
        <p className="text-sm text-slate-500">Carregando dados...</p>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-3xl space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold">Dados da academia</h1>
        <p className="text-sm text-slate-500">Estas informações aparecem para os alunos e professores.</p>
      </header>

      <div className="rounded-xl bg-white p-6 shadow">
        <Form onSubmit={handleSubmit} className="flex flex-col gap-6">
          <div className="space-y-4">
            <p className="text-sm font-semibold text-slate-700">Dados gerais</p>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <TextField isRequired name="name" value={name} onChange={setName} className="w-full">
                <Label>Nome</Label>
                <Input />
                <FieldError />
              </TextField>

              <TextField name="cnpj" value={cnpj} onChange={(v) => setCnpj(formatCnpj(v))} className="w-full">
                <Label>CNPJ</Label>
                <Input placeholder="00.000.000/0000-00" />
                <FieldError />
              </TextField>

              <TextField name="phone" value={phone} onChange={(v) => setPhone(formatPhone(v))} className="w-full">
                <Label>Telefone</Label>
                <Input placeholder="(00) 00000-0000" />
                <FieldError />
              </TextField>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 p-4 space-y-4">
            <p className="text-sm font-semibold text-slate-700">Endereço</p>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <TextField
                name="zipCode"
                value={zipCode}
                onChange={(v) => setZipCode(formatCep(v))}
                onBlur={handleCepBlur}
                className="w-full"
              >
                <Label>CEP</Label>
                <Input placeholder="00000-000" />
                <FieldError />
              </TextField>

              <TextField name="street" value={street} onChange={setStreet} className="w-full sm:col-span-2">
                <Label>Logradouro</Label>
                <Input />
              </TextField>

              <TextField name="number" value={number} onChange={setNumber} className="w-full">
                <Label>Número</Label>
                <Input />
              </TextField>

              <TextField name="complement" value={complement} onChange={setComplement} className="w-full">
                <Label>Complemento</Label>
                <Input />
              </TextField>

              <TextField name="neighborhood" value={neighborhood} onChange={setNeighborhood} className="w-full">
                <Label>Bairro</Label>
                <Input />
              </TextField>
            </div>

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
    </section>
  );
}
