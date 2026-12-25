import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { CalendarDays, HandCoins, LayoutDashboard, Menu, Users } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { OfflineBanner } from '../../pwa/PWAInstallPrompt.jsx';
import { ConfirmDialog } from '../common/Modal.jsx';
import { MobileSidebar } from './MobileSidebar.jsx';
import { Sidebar } from './Sidebar.jsx';
import { Topbar } from './Topbar.jsx';

const SIDEBAR_PREF_KEY = 'maagic_sidebar_collapsed';

export function AdminLayout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    try {
      return window.localStorage.getItem(SIDEBAR_PREF_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false);

  const { logout } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const handleToggleSidebar = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(SIDEBAR_PREF_KEY, String(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const handleConfirmLogout = async () => {
    await logout();
    setLogoutDialogOpen(false);
    toast.info('You have been signed out of MAAGIC Admin.');
    navigate('/login', { replace: true });
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Sidebar
        collapsed={sidebarCollapsed}
        onToggleCollapse={handleToggleSidebar}
        onRequestLogout={() => setLogoutDialogOpen(true)}
      />
      <MobileSidebar
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        onRequestLogout={() => setLogoutDialogOpen(true)}
      />

      <div
        className={`flex min-h-screen flex-col transition-[padding] duration-200 ${
          sidebarCollapsed ? 'md:pl-[76px]' : 'md:pl-[256px]'
        }`}
      >
        <Topbar
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onToggleDesktopSidebar={handleToggleSidebar}
          onRequestLogout={() => setLogoutDialogOpen(true)}
        />

        <main className="print-full flex-1 px-4 py-5 sm:px-6 lg:px-8 pb-24 md:pb-10">
          <div className="mx-auto w-full max-w-[1360px]">
            <Outlet />
          </div>
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile Primary Navigation"
        className="no-print fixed bottom-0 left-0 right-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur-md md:hidden pb-safe"
      >
        <div className="grid h-14 grid-cols-5 items-center">
          <NavLink
            to="/admin/dashboard"
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${
                isActive ? 'text-navy-900 font-semibold' : 'text-slate-500'
              }`
            }
          >
            <LayoutDashboard className="h-5 w-5" />
            <span>Dashboard</span>
          </NavLink>
          <NavLink
            to="/admin/members"
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${
                isActive ? 'text-navy-900 font-semibold' : 'text-slate-500'
              }`
            }
          >
            <Users className="h-5 w-5" />
            <span>Members</span>
          </NavLink>
          <NavLink
            to="/admin/events"
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${
                isActive ? 'text-navy-900 font-semibold' : 'text-slate-500'
              }`
            }
          >
            <CalendarDays className="h-5 w-5" />
            <span>Events</span>
          </NavLink>
          <NavLink
            to="/admin/contributions"
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${
                isActive ? 'text-navy-900 font-semibold' : 'text-slate-500'
              }`
            }
          >
            <HandCoins className="h-5 w-5" />
            <span>Finance</span>
          </NavLink>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium text-slate-500 hover:text-navy-900 cursor-pointer"
          >
            <Menu className="h-5 w-5" />
            <span>Menu</span>
          </button>
        </div>
      </nav>

      <OfflineBanner />

      <ConfirmDialog
        isOpen={logoutDialogOpen}
        onClose={() => setLogoutDialogOpen(false)}
        onConfirm={handleConfirmLogout}
        title="Confirm Logout"
        message="Are you sure you want to sign out of MAAGIC Admin?"
        detail="Your locally stored records will remain safe on this device until you sign back in."
        confirmLabel="Logout"
        variant="danger"
      />
    </div>
  );
}
