import { Button } from '@heroui/react';
import {
  ArrowRightOnRectangleIcon,
  BuildingOfficeIcon,
  ChevronLeftIcon,
} from '@heroicons/react/24/outline';
import { type ComponentType, type SVGProps, useState } from 'react';
import { NavLink } from 'react-router-dom';
import { ConfirmModal } from '../shared/components/ConfirmModal';
import { useAuth } from '../modules/auth/hooks/useAuth';

type IconComponent = ComponentType<SVGProps<SVGSVGElement>>;

export interface NavItem {
  to: string;
  label: string;
  icon: IconComponent;
  // Quando true, o item só fica ativo na rota exata (evita marcar o início em todas as subrotas).
  end?: boolean;
}

interface SidebarProps {
  navItems: ReadonlyArray<NavItem>;
  open: boolean;
  onClose: () => void;
  collapsed: boolean;
  onToggle: () => void;
}

export function Sidebar({ navItems, open, onClose, collapsed, onToggle }: SidebarProps) {
  const { user, logout } = useAuth();
  const initials = user?.email?.[0]?.toUpperCase() ?? '?';
  const [confirmLogout, setConfirmLogout] = useState(false);

  return (
    <>
      {/* Mobile overlay */}
      {open && (
        <div
          className="fixed inset-0 z-30 bg-black/50 backdrop-blur-sm md:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex flex-col border-r border-slate-200 bg-white md:bg-transparent transition-all duration-300 ease-in-out md:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        } ${collapsed ? 'w-16' : 'w-64'}`}
      >
        {/* Brand + toggle */}
        <div className="flex h-16 shrink-0 items-center border-b border-slate-200 px-3">
          {!collapsed && (
            <div className="flex flex-1 items-center gap-3 overflow-hidden">
              <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[var(--brand)]">
                <BuildingOfficeIcon className="size-4 text-[var(--brand-foreground)]" aria-hidden="true" />
              </div>
              <span className="truncate text-sm font-semibold text-slate-900">Gym Management</span>
            </div>
          )}

          <div className={`hidden md:flex shrink-0 ${collapsed ? 'mx-auto' : 'ml-auto'}`}>
            <Button
              isIconOnly
              variant="ghost"
              size="sm"
              onPress={onToggle}
              aria-label={collapsed ? 'Expandir menu' : 'Recolher menu'}
              className="size-8 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <ChevronLeftIcon
                className={`size-4 transition-transform duration-300 ${collapsed ? 'rotate-180' : ''}`}
                aria-hidden="true"
              />
            </Button>
          </div>
        </div>

        {/* Navigation */}
        <nav aria-label="Principal" className="flex-1 overflow-y-auto px-2 py-4">
          {!collapsed && (
            <p className="mb-2 px-2 text-xs font-semibold uppercase tracking-widest text-slate-400">
              Menu
            </p>
          )}
          <ul className="space-y-0.5">
            {navItems.map(({ to, label, icon: Icon, end }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  end={end}
                  onClick={onClose}
                  title={collapsed ? label : undefined}
                  className={({ isActive }) =>
                    `flex items-center rounded-lg px-2.5 py-2.5 text-sm font-medium transition-colors ${
                      collapsed ? 'justify-center' : 'gap-3'
                    } ${
                      isActive
                        ? 'bg-[var(--brand-soft)] text-[var(--brand-soft-foreground)]'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`
                  }
                >
                  <Icon className="size-5 shrink-0" aria-hidden="true" />
                  {!collapsed && <span>{label}</span>}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        {/* User */}
        <div className="shrink-0 border-t border-slate-200 p-3 space-y-2">
          {collapsed ? (
            <Button
              variant="ghost"
              aria-label={user?.email ?? 'Sair'}
              onPress={() => setConfirmLogout(true)}
              className="mx-auto size-8 min-w-0 rounded-full bg-slate-200 p-0 text-xs font-semibold text-slate-700 hover:bg-slate-300"
            >
              {initials}
            </Button>
          ) : (
            <>
              <div className="flex items-center gap-3 px-1">
                <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-slate-200 text-xs font-semibold text-slate-700">
                  {initials}
                </div>
                <p className="truncate text-sm text-slate-600">{user?.email}</p>
              </div>
              <Button
                variant="secondary"
                className="w-full justify-start"
                onPress={() => setConfirmLogout(true)}
              >
                <ArrowRightOnRectangleIcon className="size-4 shrink-0" aria-hidden="true" />
                Sair
              </Button>
            </>
          )}
        </div>
      </aside>

      <ConfirmModal
        isOpen={confirmLogout}
        onClose={() => setConfirmLogout(false)}
        onConfirm={() => void logout()}
        status="accent"
        confirmVariant="danger"
        title="Sair da conta?"
        description="Você será desconectado e redirecionado para a tela de login."
        confirmLabel="Sair"
      />
    </>
  );
}
