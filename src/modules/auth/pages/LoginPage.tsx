import { Button, FieldError, Form, Input, Label, TextField } from '@heroui/react';
import { useState, type FormEvent } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { ApiError } from '../../../shared/lib/api';

export function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (user) {
    return <Navigate to="/" replace />;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      await login(email, password);
      const from = (location.state as { from?: string } | null)?.from ?? '/';
      navigate(from, { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Não foi possível entrar. Tente novamente.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
      <Form onSubmit={handleSubmit} className="w-full max-w-sm space-y-4 rounded-xl bg-white p-8 shadow">
        <h1 className="text-2xl font-semibold">Entrar</h1>

        <TextField isRequired name="email" type="email" value={email} onChange={setEmail} className="w-full">
          <Label>E-mail</Label>
          <Input autoComplete="username" />
          <FieldError />
        </TextField>

        <TextField isRequired name="password" type="password" value={password} onChange={setPassword} className="w-full">
          <Label>Senha</Label>
          <Input autoComplete="current-password" />
          <FieldError />
        </TextField>

        {error && (
          <p role="alert" className="text-sm text-red-600">
            {error}
          </p>
        )}

        <Button type="submit" className="w-full" isDisabled={submitting}>
          {submitting ? 'Entrando...' : 'Entrar'}
        </Button>
      </Form>
    </main>
  );
}
