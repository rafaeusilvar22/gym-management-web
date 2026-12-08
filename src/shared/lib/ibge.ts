const BASE = 'https://servicodados.ibge.gov.br/api/v1/localidades';

interface IbgeState {
  sigla: string;
  nome: string;
}

interface IbgeCity {
  nome: string;
}

export async function fetchStates(): Promise<{ value: string; label: string }[]> {
  const res = await fetch(`${BASE}/estados?orderBy=nome`);
  if (!res.ok) throw new Error('Falha ao carregar estados');
  const data = (await res.json()) as IbgeState[];
  return data.map((s) => ({ value: s.sigla, label: s.nome }));
}

export async function fetchCities(stateCode: string): Promise<{ value: string; label: string }[]> {
  const res = await fetch(`${BASE}/estados/${stateCode}/municipios?orderBy=nome`);
  if (!res.ok) throw new Error('Falha ao carregar cidades');
  const data = (await res.json()) as IbgeCity[];
  return data.map((c) => ({ value: c.nome, label: c.nome }));
}
