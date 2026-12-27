import { useState, type ReactNode } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Accessibility,
  Activity,
  Calendar,
  Contrast,
  FileText,
  Home,
  LogOut,
  MapPin,
  MessageSquare,
  RotateCcw,
  Stethoscope,
  User,
} from 'lucide-react';
import { useAccessibility, type FontScale } from '@/contexts/AccessibilityContext';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { resetMockDemoState } from '@/services/mockProvider';

export function AppShell({ children }: { children: ReactNode }) {
  const { user, backendMode, signOut } = useAuth();
  const { toast } = useToast();
  const {
    fontScale,
    highContrast,
    reducedMotion,
    setFontScale,
    toggleHighContrast,
    toggleReducedMotion,
    resetPrefs,
  } = useAccessibility();

  const [a11yOpen, setA11yOpen] = useState(false);
  const navigate = useNavigate();

  const desktopLinks = !user
    ? [
        { label: 'Home', to: '/', icon: Home },
        { label: 'Find GP', to: '/find-gp', icon: MapPin },
        { label: 'About', to: '/about', icon: FileText },
      ]
    : user.role === 'doctor'
      ? [
          { label: 'Workbench', to: '/doctor', icon: Stethoscope },
          { label: 'Find GP', to: '/find-gp', icon: MapPin },
          { label: 'About', to: '/about', icon: FileText },
        ]
      : [
          { label: 'Dashboard', to: '/dashboard', icon: Home },
          { label: 'Start Consult', to: '/triage', icon: Activity },
          { label: 'Appointments', to: '/appointments', icon: Calendar },
          { label: 'Records & e-MC', to: '/records', icon: FileText },
          { label: 'Find GP', to: '/find-gp', icon: MapPin },
        ];

  const mobileLinks = !user
    ? [
        { label: 'Home', to: '/', icon: Home },
        { label: 'Find GP', to: '/find-gp', icon: MapPin },
        { label: 'Sign In', to: '/login', icon: User },
      ]
    : user.role === 'doctor'
      ? [
          { label: 'Queue', to: '/doctor', icon: Stethoscope },
          { label: 'Find GP', to: '/find-gp', icon: MapPin },
          { label: 'About', to: '/about', icon: FileText },
        ]
      : [
          { label: 'Home', to: '/dashboard', icon: Home },
          { label: 'Consult', to: '/triage', icon: MessageSquare },
          { label: 'Bookings', to: '/appointments', icon: Calendar },
          { label: 'Records', to: '/records', icon: FileText },
          { label: 'Profile', to: '/profile', icon: User },
        ];

  const handleLogout = async () => {
    try {
      await signOut();
      navigate('/');
    } catch (err) {
      console.error('Failed to sign out:', err);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F7FAFA]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-teal-700 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>

      <header className="no-print sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-[1600px] items-center justify-between gap-4 px-5 sm:px-8 lg:px-12">
          <div className="flex items-center gap-3">
            <Link
              to={user ? (user.role === 'doctor' ? '/doctor' : '/dashboard') : '/'}
              className="flex items-center gap-2.5 font-semibold text-slate-900"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-600 text-white shadow-xs">
                <Stethoscope className="h-5 w-5" />
              </span>
              <div className="leading-tight">
                <span className="block text-base font-bold tracking-tight">MediCo</span>
                <span className="hidden text-[11px] font-medium text-teal-700 sm:block">
                  Singapore Online Clinic
                </span>
              </div>
            </Link>

            {backendMode !== 'firebase' && (
              <div className="hidden items-center gap-1.5 sm:inline-flex">
                <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                  {backendMode === 'mock' ? 'Interactive Demo' : 'Firebase Emulator'}
                </span>
                {backendMode === 'mock' && (
                  <button
                    type="button"
                    onClick={() => {
                      resetMockDemoState();
                      toast('Demo clinic data reset to initial state.', 'info');
                      navigate('/');
                    }}
                    title="Reset demo clinic data"
                    className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600 hover:border-teal-300 hover:text-teal-800"
                  >
                    <RotateCcw className="h-3 w-3" />
                    <span>Reset</span>
                  </button>
                )}
              </div>
            )}
          </div>

          <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary navigation">
            {desktopLinks.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/' || item.to === '/doctor'}
                className={({ isActive }) =>
                  `rounded-xl px-3.5 py-2 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-teal-50 text-teal-800'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <div className="relative">
              <button
                type="button"
                onClick={() => setA11yOpen((open) => !open)}
                aria-expanded={a11yOpen}
                aria-label="Accessibility display settings"
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                  a11yOpen || fontScale !== 'standard' || highContrast
                    ? 'border-teal-600 bg-teal-50 text-teal-800'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Accessibility className="h-4 w-4" />
                <span className="hidden sm:inline">A11y</span>
              </button>

              {a11yOpen && (
                <div className="animate-pop-in absolute right-0 mt-2 w-72 origin-top-right rounded-2xl border border-slate-200 bg-white p-4 shadow-xl">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-semibold text-slate-900">
                      Accessibility Controls
                    </h2>
                    <button
                      type="button"
                      onClick={resetPrefs}
                      className="text-xs font-medium text-teal-700 hover:underline"
                    >
                      Reset
                    </button>
                  </div>

                  <div className="mt-3 space-y-3">
                    <div>
                      <span className="block text-xs font-medium text-slate-600">
                        Text Size
                      </span>
                      <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                        {(
                          [
                            { id: 'standard', label: 'A' },
                            { id: 'large', label: 'A+' },
                            { id: 'xl', label: 'A++' },
                          ] as Array<{ id: FontScale; label: string }>
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setFontScale(opt.id)}
                            className={`rounded-lg border py-1.5 text-xs font-semibold ${
                              fontScale === opt.id
                                ? 'border-teal-600 bg-teal-600 text-white'
                                : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={toggleHighContrast}
                      className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-xs font-medium ${
                        highContrast
                          ? 'border-slate-900 bg-slate-900 text-white'
                          : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2">
                        <Contrast className="h-4 w-4" />
                        High Contrast Mode
                      </span>
                      <span>{highContrast ? 'ON' : 'OFF'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={toggleReducedMotion}
                      className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-xs font-medium ${
                        reducedMotion
                          ? 'border-teal-600 bg-teal-50 text-teal-900'
                          : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span>Reduce Motion</span>
                      <span>{reducedMotion ? 'ON' : 'OFF'}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {!user ? (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="rounded-xl px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-teal-700"
                >
                  Get Care
                </Link>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                {user.role === 'patient' ? (
                  <Link
                    to="/profile"
                    className="hidden items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm font-medium text-slate-800 hover:bg-slate-100 sm:inline-flex"
                  >
                    <User className="h-4 w-4 text-teal-700" />
                    <span>{user.username}</span>
                  </Link>
                ) : (
                  <span className="hidden items-center gap-2 rounded-xl border border-teal-200 bg-teal-50 px-3 py-1.5 text-sm font-medium text-teal-900 sm:inline-flex">
                    <Stethoscope className="h-4 w-4 text-teal-700" />
                    <span>{user.username}</span>
                  </span>
                )}
                <button
                  type="button"
                  onClick={handleLogout}
                  aria-label="Sign out"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                >
                  <LogOut className="h-4 w-4" />
                  <span className="hidden sm:inline">Logout</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <main
        id="main-content"
        className="mx-auto w-full max-w-[1600px] flex-1 px-5 pt-6 pb-24 sm:px-8 lg:px-12 lg:pb-10"
      >
        {children}
      </main>

      <footer className="no-print hidden border-t border-slate-200/80 bg-white py-6 lg:block">
        <div className="mx-auto flex w-full max-w-[1600px] items-center justify-between px-12 text-xs text-slate-500">
          <p>
            MediCo Singapore Online Clinic · For non-emergency care. Call{' '}
            <strong className="text-slate-700">995</strong> for life-threatening emergencies.
          </p>
          <div className="flex gap-4">
            <Link to="/find-gp" className="hover:text-teal-700">
              Polyclinic Directory
            </Link>
            <Link to="/about" className="hover:text-teal-700">
              Clinical Scope
            </Link>
          </div>
        </div>
      </footer>

      <nav
        aria-label="Mobile navigation"
        className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur lg:hidden"
      >
        <div className="grid auto-cols-fr grid-flow-col">
          {mobileLinks.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/' || item.to === '/doctor'}
                className={({ isActive }) =>
                  `flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium ${
                    isActive ? 'text-teal-700' : 'text-slate-500'
                  }`
                }
              >
                <Icon className="h-5 w-5" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
