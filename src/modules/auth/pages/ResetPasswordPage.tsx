import { Button, FieldError, Form, Input, Label, TextField } from '@heroui/react';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../../../shared/lib/api';

interface ResetInfo {
  email: string;
  expiresAt: string;
}

export function ResetPasswordPage() {
  const { token = '' } = useParams();
  const navigate = useNavigate();

  const [info, setInfo] = useState<ResetInfo | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    api<ResetInfo>(`/password-resets/${token}`, { auth: false })
      .then((data) => {
        if (active) setInfo(data);
      })
      .catch((err: unknown) => {
        if (active) setLoadError(err instanceof Error ? err.message : 'Link inválido ou expirado');
      });

    return () => {
      active = false;
    };
  }, [token]);

  async function handleSubmit(e: React.SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitError(null);

    if (password.length < 8) {
      setSubmitError('A senha deve ter pelo menos 8 caracteres');
      return;
    }
    if (password !== confirmPassword) {
      setSubmitError('As senhas não coincidem');
      return;
    }

    setSubmitting(true);

    try {
      await api(`/password-resets/${token}`, {
        method: 'POST',
        auth: false,
        body: { password },
      });
      navigate('/login', { replace: true });
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Não foi possível redefinir a senha');
    } finally {
      setSubmitting(false);
    }
  }

  if (loadError) {
    return (
      <main className="flex min-h-screen items-center justify-center p-6">
        <div className="w-full max-w-md space-y-3 rounded-xl bg-white p-6 text-center shadow">
          <h1 className="text-xl font-semibold">Link indisponível</h1>
          <p role="alert" className="text-sm text-slate-600">
            {loadError}. Peça ao administrador um novo link.
          </p>
        </div>
      </main>
    );
  }

  if (!info) {
    return (
      <main className="flex min-h-screen items-center justify-center p-6">
        <p className="text-sm text-slate-500">Carregando...</p>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <div className="w-full max-w-md space-y-6 rounded-xl bg-white p-6 shadow">
        <header className="space-y-1">
          <h1 className="text-xl font-semibold">Redefinir senha</h1>
          <p className="text-sm text-slate-500">Escolha uma nova senha para a conta {info.email}.</p>
        </header>

        <Form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <TextField isRequired name="password" type="password" value={password} onChange={setPassword} className="w-full">
            <Label>Nova senha</Label>
            <Input />
            <FieldError />
          </TextField>

          <TextField
            isRequired
            name="confirmPassword"
            type="password"
            value={confirmPassword}
            onChange={setConfirmPassword}
            className="w-full"
          >
            <Label>Confirme a nova senha</Label>
            <Input />
            <FieldError />
          </TextField>

          {submitError && (
            <p role="alert" className="text-sm text-red-600">
              {submitError}
            </p>
          )}

          <Button type="submit" isDisabled={submitting} className="w-full">
            {submitting ? 'Salvando...' : 'Salvar nova senha'}
          </Button>
        </Form>
      </div>
    </main>
  );
}
