import type { ReactNode } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { useAuth } from '../modules/auth/hooks/useAuth';

// Área da plataforma: só o administrador da plataforma.
export function RequirePlatformAdmin({ children }: { children: ReactNode }) {
  const { user } = useAuth();

  if (!user?.isPlatformAdmin) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}

// Área da academia: dono ou recepcionista daquele tenant.
export function RequireTenantMember({ children }: { children: ReactNode }) {
  const { memberships } = useAuth();
  const { tenantId } = useParams();
  const isMember = memberships.some(
    (m) => (m.role === 'OWNER' || m.role === 'RECEPTIONIST') && m.tenant.id === tenantId,
  );

  if (!isMember) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}

// Telas de gestão da academia: só o dono daquele tenant.
export function RequireTenantOwner({ children }: { children: ReactNode }) {
  const { memberships } = useAuth();
  const { tenantId } = useParams();
  const isOwner = memberships.some((m) => m.role === 'OWNER' && m.tenant.id === tenantId);

  if (!isOwner) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}
