import { Button, FieldError, Form, Input, Label, TextField } from '@heroui/react';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../../../shared/lib/api';
import { formatPhone } from '../../../shared/lib/format';

export function NewStudentPage() {
  const { tenantId = '' } = useParams();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const created = await api<{ id: string; name: string }>('/tenant/students', {
        method: 'POST',
        tenantId,
        body: {
          name: name.trim(),
          email: email.trim() || null,
          phone: phone.trim() || null,
        },
      });
      navigate(`/gestao/${tenantId}/alunos/${created.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível cadastrar o aluno');
      setSubmitting(false);
    }
  }

  return (
    <section className="mx-auto max-w-xl space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold">Novo aluno</h1>
        <p className="text-sm text-slate-500">Depois de cadastrar, você poderá criar o contrato com um plano.</p>
      </header>

      <div className="space-y-4 rounded-xl bg-white p-6 shadow">
        <Form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <TextField isRequired name="name" value={name} onChange={setName}>
            <Label>Nome</Label>
            <Input placeholder="Nome completo" />
            <FieldError />
          </TextField>

          <TextField name="email" type="email" value={email} onChange={setEmail}>
            <Label>E-mail (opcional)</Label>
            <Input placeholder="aluno@exemplo.com" />
            <FieldError />
          </TextField>

          <TextField name="phone" value={phone} onChange={(value) => setPhone(formatPhone(value))}>
            <Label>Telefone (opcional)</Label>
            <Input placeholder="(00) 00000-0000" inputMode="tel" />
            <FieldError />
          </TextField>

          {error && (
            <p role="alert" className="text-sm text-red-600">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-3">
            <Button variant="tertiary" onPress={() => navigate(`/gestao/${tenantId}/alunos`)}>
              Cancelar
            </Button>
            <Button type="submit" isDisabled={submitting || name.trim().length < 2}>
              {submitting ? 'Salvando...' : 'Cadastrar aluno'}
            </Button>
          </div>
        </Form>
      </div>
    </section>
  );
}
