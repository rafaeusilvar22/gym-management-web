import { Button, FieldError, Form, Input, Label, TextField } from '@heroui/react';
import { useState } from 'react';
import { CopyLinkBox } from '../../../shared/components/CopyLinkBox';
import { api } from '../../../shared/lib/api';
import { buildPasswordResetLink } from '../../../shared/lib/password-reset';

interface PasswordResetLink {
  email: string;
  token: string;
  expiresAt: string;
}

export function UsersPage() {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [link, setLink] = useState<PasswordResetLink | null>(null);

  async function handleSubmit(e: React.SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLink(null);
    setSubmitting(true);

    try {
      const created = await api<PasswordResetLink>('/platform/password-reset-links', {
        method: 'POST',
        body: { email: email.trim() },
      });
      setLink(created);
      setEmail('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível gerar o link');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="mx-auto max-w-2xl space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold">Usuários</h1>
        <p className="text-sm text-slate-500">
          Gere um link para a pessoa redefinir a senha. Por enquanto o link é enviado manualmente.
        </p>
      </header>

      <div className="space-y-5 rounded-xl bg-white p-6 shadow">
        <Form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <TextField isRequired name="email" type="email" value={email} onChange={setEmail} className="w-full">
            <Label>E-mail do usuário</Label>
            <Input placeholder="pessoa@exemplo.com" />
            <FieldError />
          </TextField>

          {error && (
            <p role="alert" className="text-sm text-red-600">
              {error}
            </p>
          )}

          <div className="flex justify-end">
            <Button type="submit" isDisabled={submitting}>
              {submitting ? 'Gerando...' : 'Gerar link de redefinição'}
            </Button>
          </div>
        </Form>

        {link && (
          <CopyLinkBox
            title="Link de redefinição de senha"
            description={`Envie este link para ${link.email}. Ele funciona uma vez e expira em ${new Date(link.expiresAt).toLocaleString('pt-BR')}. Gerar um novo link invalida este.`}
            link={buildPasswordResetLink(link.token)}
          />
        )}
      </div>
    </section>
  );
}
