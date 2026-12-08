import { Button } from '@heroui/react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../auth/hooks/useAuth';

export function NoAccessPage() {
  const { logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate('/login', { replace: true });
  }

  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <div className="w-full max-w-md space-y-4 rounded-xl bg-white p-6 text-center shadow">
        <h1 className="text-xl font-semibold">Esta conta não tem acesso à web</h1>
        <p className="text-sm text-slate-600">
          Alunos e professores usam o aplicativo Gym Management no celular. Se você é dono de uma
          academia, peça ao administrador um convite de acesso.
        </p>
        <Button variant="secondary" onPress={handleLogout}>
          Sair
        </Button>
      </div>
    </main>
  );
}
