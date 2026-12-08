import { Navigate } from 'react-router-dom';
import { useAuth } from '../../auth/hooks/useAuth';

export function HomeRedirect() {
  const { user, memberships } = useAuth();

  if (user?.isPlatformAdmin) {
    return <Navigate to="/gyms" replace />;
  }

  const owned = memberships.find((m) => m.role === 'OWNER');

  if (owned) {
    return <Navigate to={`/gestao/${owned.tenant.id}`} replace />;
  }

  const reception = memberships.find((m) => m.role === 'RECEPTIONIST');

  if (reception) {
    return <Navigate to={`/gestao/${reception.tenant.id}`} replace />;
  }

  return <Navigate to="/sem-acesso" replace />;
}
