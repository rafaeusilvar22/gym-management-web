import { Button } from '@heroui/react';
import { Bars3Icon } from '@heroicons/react/24/outline';
import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar, type NavItem } from './Sidebar';

export function AppLayout({ navItems }: { navItems: ReadonlyArray<NavItem> }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(
    () => localStorage.getItem('gm_sidebar_collapsed') === 'true',
  );

  return (
    <div className="min-h-screen bg-slate-50">
      <Sidebar
        navItems={navItems}
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        collapsed={collapsed}
        onToggle={() =>
          setCollapsed((c) => {
            localStorage.setItem('gm_sidebar_collapsed', String(!c));
            return !c;
          })
        }
      />

      <div
        className={`transition-all duration-300 ease-in-out ${
          collapsed ? 'md:pl-16' : 'md:pl-64'
        }`}
      >
        <header className="flex items-center gap-3 border-b border-slate-200 bg-white px-4 py-3 md:hidden">
          <Button variant="ghost" size="sm" onPress={() => setSidebarOpen(true)} aria-label="Abrir menu">
            <Bars3Icon className="size-5" aria-hidden="true" />
          </Button>
          <span className="font-semibold">Gym Management</span>
        </header>

        <main className="p-6 md:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
