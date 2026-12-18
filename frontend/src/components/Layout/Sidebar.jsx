import React from 'react';
import { NavLink } from 'react-router-dom';
import { Monitor, Video, FolderOpen, MessageSquare, LayoutDashboard, Wifi } from 'lucide-react';

const navItems = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/remote/new', icon: Monitor, label: 'Remote Control' },
  { to: '/meeting/new', icon: Video, label: 'Meetings' },
  { to: '/chat', icon: MessageSquare, label: 'Chat' },
  { to: '/files', icon: FolderOpen, label: 'Files' },
];

export function MobileNav() {
  return <nav aria-label="Main menu" className="grid grid-cols-5 bg-dark-800 md:hidden">
    {navItems.map(({ to, label, icon: Icon }) => <NavLink key={to} to={to}
      className={({ isActive }) => 'flex flex-col items-center py-2 text-xs ' + (isActive ? 'text-primary-400' : 'text-dark-200')}>
      <Icon className="mb-1 h-5 w-5" />{label === 'Remote Control' ? 'Remote' : label}
    </NavLink>)}
  </nav>;
}

export default function Sidebar() {
  return (
    <aside className="hidden md:flex w-64 bg-dark-800 border-r border-dark-700 flex-col">
      {/* Logo */}
      <div className="h-16 flex items-center gap-3 px-6 border-b border-dark-700">
        <div className="w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center">
          <Wifi className="w-5 h-5 text-white" />
        </div>
        <span className="text-lg font-bold text-white">RemoteConnect</span>
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-4 px-3">
        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg mb-1 text-sm transition-colors ${
                isActive
                  ? 'bg-primary-600/20 text-primary-400 font-medium'
                  : 'text-dark-300 hover:bg-dark-700 hover:text-dark-100'
              }`
            }
          >
            <Icon className="w-5 h-5" />
            {label}
          </NavLink>
        ))}
      </nav>

      {/* Connection status */}
      <div className="p-4 border-t border-dark-700">
        <div className="flex items-center gap-2 text-xs text-dark-400">
          <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse-slow" />
          Connected to server
        </div>
      </div>
    </aside>
  );
}
