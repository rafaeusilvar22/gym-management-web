import { useParams } from 'react-router-dom';
import { useAuth } from '../../auth/hooks/useAuth';
import { Badge } from '../../../shared/components/Badge';

export function TenantHomePage() {
  const { tenantId } = useParams();
  const { memberships } = useAuth();
  const membership = memberships.find((m) => m.tenant.id === tenantId);
  const tenant = membership?.tenant;

  if (!tenant) {
    return null;
  }

  const isGym = tenant.type === 'GYM';

  return (
    <section className="mx-auto max-w-3xl space-y-6">
      <header className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold">{tenant.name}</h1>
        <Badge tone={tenant.status === 'ACTIVE' ? 'green' : 'red'}>
          {tenant.status === 'ACTIVE' ? 'Ativa' : 'Suspensa'}
        </Badge>
      </header>

      {tenant.status === 'SUSPENDED' && (
        <p role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-700">
          Esta {isGym ? 'academia' : 'conta'} está suspensa. Alunos e professores não conseguem acessar até a
          plataforma reativá-la.
        </p>
      )}

      <div className="rounded-xl bg-white p-6 shadow">
        <p className="text-sm text-slate-600">
          Você é dono {isGym ? 'desta academia' : 'desta conta de professor autônomo'}. A gestão de alunos e
          professores será construída nesta área.
        </p>
      </div>
    </section>
  );
}
