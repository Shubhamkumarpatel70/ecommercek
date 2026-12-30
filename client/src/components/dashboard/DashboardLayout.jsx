import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import {
  ChevronDown,
  ExternalLink,
  LogOut,
  Menu,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { APP_NAME } from '../../utils/constants';

export const DashboardLayout = ({
  title,
  subtitle,
  badgeLabel,
  navItems = [],
  theme = 'super-admin',
  children,
}) => {
  const { user, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const isDarkRail = theme === 'super-admin' || theme === 'admin';

  const renderNavLinks = (onNavigate = null) => (
    <nav className="mt-4 flex-1 space-y-1 px-3">
      {navItems.map((item) => {
        const Icon = item.icon;
        if (item.disabled) {
          return (
            <div
              key={item.label}
              className="flex cursor-not-allowed items-center justify-between rounded-lg px-3 py-2 text-sm text-slate-500/70"
              title="Available in upcoming phase"
            >
              <span className="flex items-center gap-2.5">
                {Icon && <Icon className="h-4 w-4" />}
                {item.label}
              </span>
              {item.tag && (
                <span className="rounded bg-slate-800/80 px-1.5 py-0.5 text-[10px] font-medium text-slate-400">
                  {item.tag}
                </span>
              )}
            </div>
          );
        }

        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={() => onNavigate && onNavigate()}
            className={({ isActive }) =>
              `flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                isActive
                  ? isDarkRail
                    ? 'bg-brand-600 text-white shadow-sm'
                    : 'bg-brand-50 text-brand-700'
                  : isDarkRail
                    ? 'text-slate-300 hover:bg-slate-800 hover:text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-navy-900'
              }`
            }
          >
            {Icon && <Icon className="h-4 w-4 shrink-0" />}
            <span className="truncate">{item.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );

  const railBg = isDarkRail ? 'bg-navy-950 text-white' : 'bg-white text-navy-900 border-r border-slate-200';

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Desktop Sidebar */}
      <aside className={`fixed inset-y-0 left-0 z-30 hidden w-64 flex-col lg:flex ${railBg}`}>
        <div className={`flex h-16 items-center gap-2.5 px-5 ${isDarkRail ? 'border-b border-slate-800' : 'border-b border-slate-200'}`}>
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-white">
            <ShieldCheck className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold leading-tight">{APP_NAME}</p>
            {badgeLabel && (
              <p className={`text-[11px] font-medium ${isDarkRail ? 'text-brand-300' : 'text-brand-600'}`}>
                {badgeLabel}
              </p>
            )}
          </div>
        </div>
        {renderNavLinks()}
        <div className={`p-4 ${isDarkRail ? 'border-t border-slate-800' : 'border-t border-slate-200'}`}>
          <Link
            to="/"
            className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition ${
              isDarkRail
                ? 'border-slate-700 text-slate-200 hover:bg-slate-800'
                : 'border-slate-300 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <ExternalLink className="h-3.5 w-3.5" />
            View Public Site
          </Link>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-navy-950/60"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
          <aside className={`relative z-50 flex w-64 flex-col ${railBg}`}>
            <div className={`flex h-16 items-center justify-between px-4 ${isDarkRail ? 'border-b border-slate-800' : 'border-b border-slate-200'}`}>
              <span className="text-sm font-bold">{APP_NAME}</span>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                className="rounded-lg p-1 hover:bg-slate-800/40"
                aria-label="Close sidebar"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderNavLinks(() => setSidebarOpen(false))}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate text-base font-bold text-navy-900 sm:text-lg">{title}</h1>
              {subtitle && <p className="hidden truncate text-xs text-slate-500 sm:block">{subtitle}</p>}
            </div>
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={() => setProfileOpen((v) => !v)}
              className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-left transition hover:bg-slate-50"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-600 text-xs font-bold text-white">
                {(user?.name || 'U').charAt(0).toUpperCase()}
              </span>
              <div className="hidden sm:block">
                <p className="text-xs font-semibold leading-tight text-navy-900">{user?.name}</p>
                <p className="text-[11px] text-slate-500">{user?.role}</p>
              </div>
              <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
            </button>

            {profileOpen && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setProfileOpen(false)} />
                <div className="absolute right-0 z-20 mt-2 w-52 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg">
                  <div className="border-b border-slate-100 px-3 py-2">
                    <p className="truncate text-xs font-semibold text-navy-900">{user?.name}</p>
                    <p className="truncate text-[11px] text-slate-500">{user?.email}</p>
                  </div>
                  <Link
                    to="/"
                    onClick={() => setProfileOpen(false)}
                    className="mt-1 flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Public Website
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      logout();
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Sign out
                  </button>
                </div>
              </>
            )}
          </div>
        </header>

        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
};
