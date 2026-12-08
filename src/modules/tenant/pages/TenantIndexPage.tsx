import { Navigate, useParams } from 'react-router-dom';
import { useAuth } from '../../auth/hooks/useAuth';
import { TenantHomePage } from './TenantHomePage';

// Início da academia. A recepção cai direto na lista de alunos.
export function TenantIndexPage() {
  const { tenantId = '' } = useParams();
  const { memberships } = useAuth();
  const role = memberships.find((m) => m.tenant.id === tenantId)?.role;

  if (role === 'RECEPTIONIST') {
    return <Navigate to={`/gestao/${tenantId}/alunos`} replace />;
  }

  return <TenantHomePage />;
}
