import { NavLink } from 'react-router-dom';
import {
  Award,
  BarChart3,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Contact,
  FileSpreadsheet,
  HandCoins,
  LayoutDashboard,
  LogOut,
  ReceiptIndianRupee,
  Settings,
  ShieldCheck,
  UserCheck,
  Users,
  WalletCards,
} from 'lucide-react';

export const NAV_GROUPS = [
  {
    label: 'Overview',
    items: [
      { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard, end: true },
    ],
  },
  {
    label: 'Members',
    items: [
      { to: '/admin/members', label: 'All Members', icon: Users, end: false },
      { to: '/admin/general-members', label: 'General Members', icon: UserCheck, end: true },
      { to: '/admin/life-members', label: 'Life Members', icon: Award, end: true },
    ],
  },
  {
    label: 'Events & Finance',
    items: [
      { to: '/admin/events', label: 'Events', icon: CalendarDays, end: false },
      { to: '/admin/contributions', label: 'Contributions & Donations', icon: HandCoins, end: true },
      {
        to: '/admin/general-members/contributions',
        label: 'General Contributions',
        icon: WalletCards,
        end: true,
      },
      {
        to: '/admin/life-members/contributions',
        label: 'Life Contributions',
        icon: FileSpreadsheet,
        end: true,
      },
      { to: '/admin/expenses', label: 'Expenses', icon: ReceiptIndianRupee, end: true },
      { to: '/admin/reports', label: 'Financial Reports', icon: BarChart3, end: true },
    ],
  },
  {
    label: 'Organization',
    items: [
      { to: '/admin/contact', label: 'Contact Information', icon: Contact, end: true },
      { to: '/admin/privacy-policy', label: 'Privacy Policy', icon: ShieldCheck, end: true },
      { to: '/admin/audit-logs', label: 'Audit Logs', icon: ClipboardList, end: true },
      { to: '/admin/settings', label: 'Settings & Import', icon: Settings, end: true },
    ],
  },
];

export function SidebarContent({
  collapsed = false,
  onToggleCollapse,
  onNavigate,
  onRequestLogout,
  showCollapseToggle = false,
}) {
  return (
    <div className="flex h-full flex-col bg-navy-900 text-slate-100 select-none">
      {/* Brand Header */}
      <div
        className={`flex items-center border-b border-white/10 py-4 ${
          collapsed ? 'justify-center px-2' : 'justify-between gap-2 px-4'
        }`}
      >
        <div className={`flex items-center gap-3 min-w-0 ${collapsed ? 'justify-center' : ''}`}>
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 border border-amber-400/60 font-display text-lg font-extrabold text-white">
            M
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <p className="font-display text-base font-bold tracking-tight text-white truncate">
                MAAGIC Admin
              </p>
              <p className="text-[11px] text-slate-300 truncate">GIC BBK Alumni</p>
            </div>
          )}
        </div>

        {showCollapseToggle && !collapsed && (
          <button
            type="button"
            onClick={onToggleCollapse}
            title="Collapse sidebar"
            aria-label="Collapse sidebar"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Expand button when collapsed */}
      {showCollapseToggle && collapsed && (
        <div className="flex justify-center border-b border-white/10 py-2">
          <button
            type="button"
            onClick={onToggleCollapse}
            title="Expand sidebar"
            aria-label="Expand sidebar"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Navigation Links */}
      <nav
        className="flex-1 overflow-y-auto px-2.5 py-4 space-y-5"
        aria-label="Main Sidebar Navigation"
      >
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            {!collapsed ? (
              <p className="px-3 pb-1.5 text-[11px] font-semibold tracking-wide text-slate-400">
                {group.label}
              </p>
            ) : (
              <div className="mx-2 mb-2 border-t border-white/10 first:hidden" aria-hidden="true" />
            )}
            <ul className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      end={item.end}
                      onClick={onNavigate}
                      title={collapsed ? item.label : undefined}
                      className={({ isActive }) =>
                        `flex min-h-[40px] items-center rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                          collapsed ? 'justify-center px-2 py-2' : 'gap-3 px-3 py-2'
                        } ${
                          isActive
                            ? 'bg-white text-navy-900 font-semibold shadow-xs'
                            : 'text-slate-200 hover:bg-white/10 hover:text-white'
                        }`
                      }
                    >
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      {!collapsed && <span className="truncate">{item.label}</span>}
                    </NavLink>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Logout Action */}
      <div className="border-t border-white/10 p-2.5">
        <button
          type="button"
          onClick={onRequestLogout}
          title={collapsed ? 'Logout' : undefined}
          className={`flex min-h-[42px] w-full items-center rounded-lg text-sm font-medium text-rose-200 transition-colors hover:bg-rose-500/20 hover:text-white cursor-pointer ${
            collapsed ? 'justify-center px-2 py-2' : 'gap-3 px-3 py-2'
          }`}
        >
          <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
          {!collapsed && <span>Logout</span>}
        </button>
      </div>
    </div>
  );
}

export function Sidebar({ collapsed, onToggleCollapse, onRequestLogout }) {
  return (
    <aside
      className={`no-print md:fixed md:inset-y-0 md:left-0 md:z-30 md:flex md:flex-col border-r border-navy-950/20 transition-[width] duration-200 ${
        collapsed ? 'md:w-[76px]' : 'md:w-[256px]'
      }`}
    >
      <SidebarContent
        collapsed={collapsed}
        onToggleCollapse={onToggleCollapse}
        onRequestLogout={onRequestLogout}
        showCollapseToggle
      />
    </aside>
  );
}
