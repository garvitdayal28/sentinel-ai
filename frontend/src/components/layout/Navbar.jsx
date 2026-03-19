/**
 * SENTINEL-AI — Navbar
 * Side navigation with role-aware menu items.
 */

import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Bell,
  User,
  Network,
  Settings,
  Shield,
  LogOut,
} from 'lucide-react';
import useStore from '../../store/useStore';

const NAV_ITEMS = [
  { to: '/overview', label: 'Overview', icon: LayoutDashboard },
  { to: '/alerts', label: 'Alert Feed', icon: Bell },
  { to: '/entity-graph', label: 'Entity Graph', icon: Network },
  { to: '/admin', label: 'Admin Config', icon: Settings, role: 'admin' },
];

export default function Navbar() {
  const authRole = useStore((s) => s.authRole);
  const user = useStore((s) => s.user);
  const logout = useStore((s) => s.logout);

  const visibleItems = NAV_ITEMS.filter(
    (item) => !item.role || item.role === authRole
  );

  return (
    <nav className="fixed left-0 top-0 h-full w-64 bg-[#0f172a] border-r border-[#1e293b] flex flex-col z-40">
      {/* Logo */}
      <div className="p-6 border-b border-[#1e293b]">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-indigo-600/20 flex items-center justify-center">
            <Shield className="w-5 h-5 text-indigo-400" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-white tracking-tight">SENTINEL-AI</h1>
            <p className="text-[10px] text-slate-500 uppercase tracking-widest">Threat Detection</p>
          </div>
        </div>
      </div>

      {/* Nav Links */}
      <div className="flex-1 py-4 px-3 space-y-1">
        {visibleItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors duration-150 ${
                isActive
                  ? 'bg-indigo-600/15 text-indigo-400'
                  : 'text-slate-400 hover:text-white hover:bg-[#1e293b]'
              }`
            }
          >
            <item.icon className="w-4 h-4" />
            {item.label}
          </NavLink>
        ))}
      </div>

      {/* User Info + Logout */}
      <div className="p-4 border-t border-[#1e293b]">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-8 h-8 rounded-full bg-[#334155] flex items-center justify-center">
            <User className="w-4 h-4 text-slate-400" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm text-white truncate">{user?.displayName || 'Analyst'}</p>
            <p className="text-xs text-slate-500 capitalize">{authRole || 'analyst'}</p>
          </div>
        </div>
        <button
          id="logout-btn"
          onClick={logout}
          className="flex items-center gap-2 w-full px-3 py-2 text-sm text-slate-400 hover:text-red-400 rounded-lg hover:bg-red-500/10 transition"
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </button>
      </div>
    </nav>
  );
}
