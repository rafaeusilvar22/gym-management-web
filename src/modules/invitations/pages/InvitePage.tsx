import { Button, FieldError, Form, Input, Label, TextField } from '@heroui/react';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../../../shared/lib/api';

interface InviteInfo {
  tenantName: string;
  email: string;
  role: string;
  expiresAt: string;
  hasAccount: boolean;
}

export function InvitePage() {
  const { token = '' } = useParams();
  const navigate = useNavigate();

  const [info, setInfo] = useState<InviteInfo | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    api<InviteInfo>(`/invitations/${token}`, { auth: false })
      .then((data) => {
        if (active) setInfo(data);
      })
      .catch((err: unknown) => {
        if (active) setLoadError(err instanceof Error ? err.message : 'Convite inválido ou expirado');
      });

    return () => {
      active = false;
    };
  }, [token]);

  async function handleSubmit(e: React.SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!info) return;
    setSubmitError(null);

    if (!info.hasAccount) {
      if (password.length < 8) {
        setSubmitError('A senha deve ter pelo menos 8 caracteres');
        return;
      }
      if (password !== confirmPassword) {
        setSubmitError('As senhas não coincidem');
        return;
      }
    }

    setSubmitting(true);

    try {
      await api(`/invitations/${token}/accept`, {
        method: 'POST',
        auth: false,
        body: info.hasAccount ? { password } : { password, name: name.trim() || undefined },
      });
      navigate('/login', { replace: true });
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Erro ao aceitar o convite');
    } finally {
      setSubmitting(false);
    }
  }

  if (loadError) {
    return (
      <main className="flex min-h-screen items-center justify-center p-6">
        <div className="w-full max-w-md space-y-3 rounded-xl bg-white p-6 text-center shadow">
          <h1 className="text-xl font-semibold">Convite indisponível</h1>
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
        <p className="text-sm text-slate-500">Carregando convite...</p>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <div className="w-full max-w-md space-y-6 rounded-xl bg-white p-6 shadow">
        <header className="space-y-1">
          <h1 className="text-xl font-semibold">Você foi convidado para {info.tenantName}</h1>
          <p className="text-sm text-slate-500">
            {info.hasAccount
              ? 'Já existe uma conta com este e-mail. Digite sua senha para aceitar o convite.'
              : 'Crie sua senha para entrar como dono da academia.'}
          </p>
        </header>

        <Form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <TextField isReadOnly name="email" value={info.email} className="w-full">
            <Label>E-mail</Label>
            <Input />
          </TextField>

          {!info.hasAccount && (
            <TextField name="name" value={name} onChange={setName} className="w-full">
              <Label>Seu nome</Label>
              <Input placeholder="Nome completo" />
              <FieldError />
            </TextField>
          )}

          <TextField isRequired name="password" type="password" value={password} onChange={setPassword} className="w-full">
            <Label>{info.hasAccount ? 'Sua senha' : 'Senha'}</Label>
            <Input />
            <FieldError />
          </TextField>

          {!info.hasAccount && (
            <TextField
              isRequired
              name="confirmPassword"
              type="password"
              value={confirmPassword}
              onChange={setConfirmPassword}
              className="w-full"
            >
              <Label>Confirme a senha</Label>
              <Input />
              <FieldError />
            </TextField>
          )}

          {submitError && (
            <p role="alert" className="text-sm text-red-600">
              {submitError}
            </p>
          )}

          <Button type="submit" isDisabled={submitting} className="w-full">
            {submitting ? 'Aceitando...' : 'Aceitar convite'}
          </Button>
        </Form>
      </div>
    </main>
  );
}
