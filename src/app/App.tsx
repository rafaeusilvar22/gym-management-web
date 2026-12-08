import { Navigate, Outlet, Route, Routes, useParams } from 'react-router-dom';
import { RequireAuth } from '../modules/auth/components/RequireAuth';
import { LoginPage } from '../modules/auth/pages/LoginPage';
import { EditGymPage } from '../modules/gyms/pages/EditGymPage';
import { GymDetailPage } from '../modules/gyms/pages/GymDetailPage';
import { GymsPage } from '../modules/gyms/pages/GymsPage';
import { NewGymPage } from '../modules/gyms/pages/NewGymPage';
import { InvitePage } from '../modules/invitations/pages/InvitePage';
import { ResetPasswordPage } from '../modules/auth/pages/ResetPasswordPage';
import { UsersPage } from '../modules/users/pages/UsersPage';
import { HomeRedirect } from '../modules/tenant/pages/HomeRedirect';
import { NoAccessPage } from '../modules/tenant/pages/NoAccessPage';
import { TenantProfilePage } from '../modules/tenant/pages/TenantProfilePage';
import { TrainersPage } from '../modules/trainers/pages/TrainersPage';
import { TrainerDetailPage } from '../modules/trainers/pages/TrainerDetailPage';
import { ModalitiesPage } from '../modules/modalities/pages/ModalitiesPage';
import { AppLayout } from './AppLayout';
import { RequirePlatformAdmin, RequireTenantMember, RequireTenantOwner } from './access';
import { PLATFORM_NAV, receptionNav, tenantNav } from './navigation';
import { useAuth } from '../modules/auth/hooks/useAuth';
import { TenantIndexPage } from '../modules/tenant/pages/TenantIndexPage';
import { ReceptionistsPage } from '../modules/reception/pages/ReceptionistsPage';
import { useTenantTheme } from '../modules/tenant/hooks/useTenantTheme';
import { StudentsPage } from '../modules/billing/pages/StudentsPage';
import { NewStudentPage } from '../modules/billing/pages/NewStudentPage';
import { StudentDetailPage } from '../modules/billing/pages/StudentDetailPage';
import { PlansPage } from '../modules/billing/pages/PlansPage';
import { DuesPage } from '../modules/billing/pages/DuesPage';

function TenantLayoutRoute() {
  const { tenantId = '' } = useParams();
  const { memberships } = useAuth();
  useTenantTheme(tenantId);

  const role = memberships.find((m) => m.tenant.id === tenantId)?.role;

  return (
    <RequireTenantMember>
      <AppLayout navItems={role === 'RECEPTIONIST' ? receptionNav(tenantId) : tenantNav(tenantId)} />
    </RequireTenantMember>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/convite/:token" element={<InvitePage />} />
      <Route path="/redefinir-senha/:token" element={<ResetPasswordPage />} />

      <Route
        element={
          <RequireAuth>
            <Outlet />
          </RequireAuth>
        }
      >
        <Route index element={<HomeRedirect />} />
        <Route path="/sem-acesso" element={<NoAccessPage />} />

        {/* Área da plataforma (administrador) */}
        <Route
          element={
            <RequirePlatformAdmin>
              <AppLayout navItems={PLATFORM_NAV} />
            </RequirePlatformAdmin>
          }
        >
          <Route path="/gyms" element={<GymsPage />} />
          <Route path="/gyms/new" element={<NewGymPage />} />
          <Route path="/gyms/:gymId" element={<GymDetailPage />} />
          <Route path="/gyms/:gymId/edit" element={<EditGymPage />} />
          <Route path="/usuarios" element={<UsersPage />} />
        </Route>

        {/* Área da academia ou do autônomo (dono do tenant) */}
        <Route path="/gestao/:tenantId" element={<TenantLayoutRoute />}>
          <Route index element={<TenantIndexPage />} />
          <Route path="alunos" element={<StudentsPage />} />
          <Route path="alunos/novo" element={<NewStudentPage />} />
          <Route path="alunos/:studentId" element={<StudentDetailPage />} />
          <Route path="mensalidades" element={<DuesPage />} />

          {/* Telas de gestão: só o dono da academia */}
          <Route
            element={
              <RequireTenantOwner>
                <Outlet />
              </RequireTenantOwner>
            }
          >
            <Route path="dados" element={<TenantProfilePage />} />
            <Route path="professores" element={<TrainersPage />} />
            <Route path="professores/:membershipId" element={<TrainerDetailPage />} />
            <Route path="modalidades" element={<ModalitiesPage />} />
            <Route path="planos" element={<PlansPage />} />
            <Route path="recepcao" element={<ReceptionistsPage />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
