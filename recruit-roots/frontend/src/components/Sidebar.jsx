import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  FileSearch,
  Briefcase,
  MessageSquare,
  Shield,
  LogOut,
  Menu,
  X,
  Moon,
  Sun,
} from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import Logo from './Logo';

const links = [
  { to: '/app/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/app/resume', icon: FileSearch, label: 'Resume Analyzer' },
  { to: '/app/jobs', icon: Briefcase, label: 'Job Tracker' },
  { to: '/app/chat', icon: MessageSquare, label: 'AI Chatbot' },
];

export default function Sidebar() {
  const { user, logout } = useAuth();
  const { darkMode, toggleTheme } = useTheme();
  const [open, setOpen] = useState(false);

  const nav = (
    <>
      <div className="border-b border-brand-border p-4">
        <Logo compact />
      </div>
      <nav className="flex-1 space-y-1 p-3">
        {links.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            onClick={() => setOpen(false)}
            className={({ isActive }) =>
              `nav-link ${isActive ? 'nav-link-active' : ''}`
            }
          >
            <Icon size={20} />
            {label}
          </NavLink>
        ))}
        {user?.role === 'admin' && (
          <NavLink
            to="/app/admin"
            onClick={() => setOpen(false)}
            className={({ isActive }) =>
              `nav-link ${isActive ? 'nav-link-active' : ''}`
            }
          >
            <Shield size={20} />
            Admin Panel
          </NavLink>
        )}
      </nav>
      <div className="border-t border-brand-border p-4 space-y-2">
        <button
          type="button"
          onClick={toggleTheme}
          className="nav-link w-full"
        >
          {darkMode ? <Sun size={20} /> : <Moon size={20} />}
          {darkMode ? 'Light mode' : 'Dark mode'}
        </button>
        <div className="rounded-sm bg-white/5 px-3 py-2 text-xs">
          <p className="font-medium text-white truncate">{user?.name}</p>
          <p className="text-brand-muted truncate">{user?.email}</p>
          <p className="mt-1 text-brand-gold">Profile score: {user?.profileScore ?? 0}/100</p>
        </div>
        <button type="button" onClick={logout} className="nav-link w-full text-red-400 hover:text-red-300">
          <LogOut size={20} />
          Sign out
        </button>
      </div>
    </>
  );

  return (
    <>
      <button
        type="button"
        className="fixed left-4 top-4 z-50 rounded-sm bg-brand-card p-2 lg:hidden border border-brand-border"
        onClick={() => setOpen(!open)}
        aria-label="Menu"
      >
        {open ? <X size={24} /> : <Menu size={24} />}
      </button>
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-brand-border bg-brand-card/95 backdrop-blur-xl transition-transform lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {nav}
      </aside>
      {open && (
        <div
          className="fixed inset-0 z-30 bg-black/60 lg:hidden"
          onClick={() => setOpen(false)}
          aria-hidden
        />
      )}
    </>
  );
}
