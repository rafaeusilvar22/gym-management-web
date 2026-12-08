import {
  BellAlertIcon,
  BuildingOfficeIcon,
  ClipboardDocumentListIcon,
  CurrencyDollarIcon,
  HomeIcon,
  IdentificationIcon,
  TagIcon,
  UserGroupIcon,
  UsersIcon,
  UserIcon,
} from '@heroicons/react/24/outline';
import type { NavItem } from './Sidebar';

export const PLATFORM_NAV: ReadonlyArray<NavItem> = [
  { to: '/gyms', label: 'Academias', icon: BuildingOfficeIcon },
  { to: '/usuarios', label: 'Usuários', icon: UsersIcon },
];

// Dono: vê tudo que a recepção vê, mais as telas de gestão.
export function tenantNav(tenantId: string): ReadonlyArray<NavItem> {
  return [
    { to: `/gestao/${tenantId}`, label: 'Início', icon: HomeIcon, end: true },
    { to: `/gestao/${tenantId}/alunos`, label: 'Alunos', icon: ClipboardDocumentListIcon },
    { to: `/gestao/${tenantId}/mensalidades`, label: 'Mensalidades', icon: BellAlertIcon },
    { to: `/gestao/${tenantId}/planos`, label: 'Planos', icon: CurrencyDollarIcon },
    { to: `/gestao/${tenantId}/professores`, label: 'Professores', icon: UserGroupIcon },
    { to: `/gestao/${tenantId}/recepcao`, label: 'Recepção', icon: UserIcon },
    { to: `/gestao/${tenantId}/modalidades`, label: 'Modalidades', icon: TagIcon },
    { to: `/gestao/${tenantId}/dados`, label: 'Dados da academia', icon: IdentificationIcon },
  ];
}

// Recepcionista: alunos e mensalidades.
export function receptionNav(tenantId: string): ReadonlyArray<NavItem> {
  return [
    { to: `/gestao/${tenantId}/alunos`, label: 'Alunos', icon: ClipboardDocumentListIcon },
    { to: `/gestao/${tenantId}/mensalidades`, label: 'Mensalidades', icon: BellAlertIcon },
  ];
}
