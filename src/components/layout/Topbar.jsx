import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Bell,
  ChevronDown,
  LogOut,
  Menu,
  PanelLeft,
  Settings,
  UserCircle,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useData } from '../../context/DataContext.jsx';
import { PWAInstallButton } from '../../pwa/PWAInstallPrompt.jsx';
import { formatDateTime } from '../../utils/formatters.js';

const ROUTE_TITLES = [
  { match: '/admin/dashboard', title: 'Dashboard' },
  { match: '/admin/members/new', title: 'Add Member' },
  { match: '/admin/members/', title: 'Member Profile' },
  { match: '/admin/members', title: 'Members Directory' },
  { match: '/admin/life-members/contributions', title: 'Life Member Contributions' },
  { match: '/admin/life-members', title: 'Life Members' },
  { match: '/admin/general-members/contributions', title: 'General Member Contributions' },
  { match: '/admin/general-members', title: 'General Members' },
  { match: '/admin/contributions', title: 'Contributions & Donations' },
  { match: '/admin/events/new', title: 'Create Event' },
  { match: '/admin/events/', title: 'Event Details' },
  { match: '/admin/events', title: 'Events Management' },
  { match: '/admin/expenses', title: 'Expense Management' },
  { match: '/admin/reports', title: 'Financial Reports' },
  { match: '/admin/contact', title: 'Contact Information' },
  { match: '/admin/privacy-policy', title: 'Privacy Policy' },
  { match: '/admin/audit-logs', title: 'Audit Logs' },
  { match: '/admin/settings', title: 'Settings & Data Import' },
];

function getPageTitle(pathname) {
  if (pathname.endsWith('/edit')) {
    if (pathname.includes('/members/')) return 'Edit Member';
    if (pathname.includes('/events/')) return 'Edit Event';
  }
  const found = ROUTE_TITLES.find((r) => pathname.startsWith(r.match));
  return found ? found.title : 'MAAGIC Admin';
}

export function Topbar({
  onOpenMobileMenu,
  onToggleDesktopSidebar,
  onRequestLogout,
}) {
  const { pathname } = useLocation();
  const { user } = useAuth();
  const { auditLogs } = useData();
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const notifRef = useRef(null);
  const profileRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const title = getPageTitle(pathname);
  const recentLogs = auditLogs.slice(0, 5);

  return (
    <header className="no-print sticky top-0 z-20 flex h-14 md:h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 sm:px-6 backdrop-blur-sm">
      <div className="flex items-center gap-3 min-w-0">
        {/* Mobile Sidebar Drawer Trigger */}
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 md:hidden cursor-pointer shrink-0"
        >
          <Menu className="h-4 w-4" />
          <span>Menu</span>
        </button>

        {/* Desktop/Tablet Sidebar Toggle */}
        <button
          type="button"
          onClick={onToggleDesktopSidebar}
          aria-label="Toggle sidebar width"
          title="Toggle sidebar menu"
          className="hidden md:flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-navy-900 cursor-pointer shrink-0"
        >
          <PanelLeft className="h-4 w-4" />
        </button>

        <h1 className="font-display text-base sm:text-lg font-semibold text-slate-900 truncate">
          {title}
        </h1>
      </div>

      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        <div className="hidden sm:block">
          <PWAInstallButton compact />
        </div>

        {/* Notifications Popover */}
        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => {
              setNotifOpen((prev) => !prev);
              setProfileOpen(false);
            }}
            aria-label="Recent administrative activity"
            aria-expanded={notifOpen}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
          >
            <Bell className="h-4 w-4" />
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-xl border border-slate-200 bg-white shadow-xl">
              <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                <p className="text-xs font-semibold text-slate-900">Recent Activity</p>
                <Link
                  to="/admin/audit-logs"
                  onClick={() => setNotifOpen(false)}
                  className="text-xs font-medium text-navy-700 hover:underline"
                >
                  View all
                </Link>
              </div>
              <div className="max-h-72 divide-y divide-slate-100 overflow-y-auto">
                {recentLogs.length === 0 ? (
                  <p className="px-4 py-6 text-center text-xs text-slate-500">
                    No activity recorded yet.
                  </p>
                ) : (
                  recentLogs.map((log) => (
                    <div key={log.id} className="px-4 py-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-900">{log.action}</span>
                        <span className="text-[11px] text-slate-400 whitespace-nowrap">
                          {formatDateTime(log.timestamp)}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-600 line-clamp-2">
                        {log.description}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Admin Profile Menu */}
        <div className="relative" ref={profileRef}>
          <button
            type="button"
            onClick={() => {
              setProfileOpen((prev) => !prev);
              setNotifOpen(false);
            }}
            aria-expanded={profileOpen}
            className="flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-2.5 py-1.5 text-left hover:bg-slate-100 cursor-pointer"
          >
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-navy-900 text-xs font-semibold text-white shrink-0">
              {(user?.name || 'A').charAt(0).toUpperCase()}
            </div>
            <div className="hidden lg:block leading-tight">
              <p className="text-xs font-semibold text-slate-900 whitespace-nowrap">
                {user?.name || 'Administrator'}
              </p>
              <p className="text-[11px] text-slate-500 whitespace-nowrap">{user?.role || 'Admin'}</p>
            </div>
            <ChevronDown className="h-3.5 w-3.5 text-slate-500 hidden sm:block" />
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-56 rounded-xl border border-slate-200 bg-white py-1.5 shadow-xl">
              <div className="border-b border-slate-100 px-3.5 py-2.5">
                <p className="text-xs font-semibold text-slate-900">{user?.name}</p>
                <p className="text-[11px] text-slate-500 truncate">{user?.email}</p>
              </div>
              <Link
                to="/admin/settings"
                onClick={() => setProfileOpen(false)}
                className="flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Settings className="h-4 w-4 text-slate-500" />
                <span>Settings &amp; CSV Import</span>
              </Link>
              <Link
                to="/admin/contact"
                onClick={() => setProfileOpen(false)}
                className="flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <UserCircle className="h-4 w-4 text-slate-500" />
                <span>Organization Profile</span>
              </Link>
              <div className="my-1 border-t border-slate-100" />
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  onRequestLogout();
                }}
                className="flex w-full items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                <span>Logout</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
