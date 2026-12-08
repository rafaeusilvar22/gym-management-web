// Labels e tipos compartilhados. A lista de academias vem de GET /v1/platform/tenants.
// Os vínculos do usuário (mockMyMemberships) seguem mockados até GET /v1/auth/memberships.

export type TenantType = 'GYM' | 'PERSONAL_TRAINER';
export type TenantStatus = 'ACTIVE' | 'SUSPENDED';
export type MemberRole = 'OWNER' | 'TRAINER' | 'RECEPTIONIST' | 'STUDENT';
export type MembershipStatus = 'ACTIVE' | 'ENDED';

export interface MyMembershipRow {
  tenantId: string;
  name: string;
  type: TenantType;
  role: MemberRole;
  status: MembershipStatus;
  since: string;
}

export const TYPE_LABELS: Record<TenantType, string> = {
  GYM: 'Academia',
  PERSONAL_TRAINER: 'Autônomo',
};

export const STATUS_LABELS: Record<TenantStatus, string> = {
  ACTIVE: 'Ativa',
  SUSPENDED: 'Suspensa',
};

export const ROLE_LABELS: Record<MemberRole, string> = {
  OWNER: 'Dono',
  TRAINER: 'Professor',
  RECEPTIONIST: 'Recepcionista',
  STUDENT: 'Aluno',
};

export const MEMBERSHIP_STATUS_LABELS: Record<MembershipStatus, string> = {
  ACTIVE: 'Ativo',
  ENDED: 'Encerrado',
};

export const mockMyMemberships: MyMembershipRow[] = [
  { tenantId: 't-1', name: 'Academia Vida Ativa', type: 'GYM', role: 'OWNER', status: 'ACTIVE', since: '2026-03-10' },
  { tenantId: 't-2', name: 'Studio Pegada Forte', type: 'GYM', role: 'TRAINER', status: 'ACTIVE', since: '2026-06-02' },
  { tenantId: 't-3', name: 'Personal Marcos Lima', type: 'PERSONAL_TRAINER', role: 'OWNER', status: 'ACTIVE', since: '2026-08-15' },
  { tenantId: 't-4', name: 'Academia Corpo Livre', type: 'GYM', role: 'STUDENT', status: 'ENDED', since: '2026-02-01' },
];

export function formatDate(isoDate: string): string {
  return new Date(`${isoDate}T00:00:00`).toLocaleDateString('pt-BR');
}
