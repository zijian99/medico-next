import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { LogOut, Menu, Stethoscope, User, X } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

export function Navbar() {
  const { user, backendMode, signOut } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const navItems = !user
    ? [
        { label: 'Find GP', to: '/find-gp' },
        { label: 'About', to: '/about' },
        { label: 'Login', to: '/login' },
        { label: 'Register', to: '/register' },
      ]
    : user.role === 'doctor'
      ? [
          { label: 'Dashboard', to: '/doctor' },
          { label: 'Patient Queue', to: '/doctor/chat' },
          { label: 'About', to: '/about' },
        ]
      : [
          { label: 'Dashboard', to: '/dashboard' },
          { label: 'Doctor Chat', to: '/chat' },
          { label: 'Symptoms', to: '/symptoms' },
          { label: 'Find GP', to: '/find-gp' },
          { label: 'About', to: '/about' },
        ];

  const handleLogout = async () => {
    try {
      await signOut();
      setMobileOpen(false);
      navigate('/');
    } catch (err) {
      console.error('Failed to sign out:', err);
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-3">
          <Link
            to="/"
            className="flex items-center gap-2 font-semibold text-slate-900"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-600 text-white">
              <Stethoscope className="h-5 w-5" />
            </span>
            <span className="text-lg tracking-tight">MediCo</span>
          </Link>

          {backendMode !== 'firebase' && (
            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-800">
              {backendMode === 'mock' ? 'Local Mock' : 'Firebase Emulator'}
            </span>
          )}
        </div>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Primary">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-teal-50 text-teal-700'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}

          {user && (
            <div className="ml-3 flex items-center gap-2 border-l border-slate-200 pl-3">
              {user.role === 'patient' && (
                <Link
                  to="/profile"
                  className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
                >
                  <User className="h-4 w-4" />
                  <span>{user.username}</span>
                </Link>
              )}
              {user.role === 'doctor' && (
                <span className="px-2 text-sm font-medium text-slate-700">
                  {user.username}
                </span>
              )}
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                <LogOut className="h-4 w-4" />
                <span>Logout</span>
              </button>
            </div>
          )}
        </nav>

        <button
          type="button"
          className="inline-flex items-center justify-center rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden"
          onClick={() => setMobileOpen((open) => !open)}
          aria-label="Toggle navigation menu"
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-3 md:hidden">
          <div className="flex flex-col gap-1">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `rounded-lg px-3 py-2 text-sm font-medium ${
                    isActive ? 'bg-teal-50 text-teal-700' : 'text-slate-700'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
            {user && (
              <>
                {user.role === 'patient' && (
                  <Link
                    to="/profile"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700"
                  >
                    Profile & Password
                  </Link>
                )}
                <button
                  type="button"
                  onClick={handleLogout}
                  className="mt-1 rounded-lg border border-slate-200 px-3 py-2 text-left text-sm font-medium text-slate-700"
                >
                  Logout ({user.username})
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
