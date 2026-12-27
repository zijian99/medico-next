import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff, ShieldCheck, Sparkles, Stethoscope, User } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { ILLUSTRATIONS } from '@/lib/illustrations';
import type { UserRole } from '@/types/models';

export function LoginPage() {
  const [searchParams] = useSearchParams();
  const initialRole: UserRole =
    searchParams.get('role') === 'doctor' ? 'doctor' : 'patient';

  const [role, setRole] = useState<UserRole>(initialRole);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const { signIn, backendMode } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const fillDemoCredentials = (targetRole: UserRole) => {
    setRole(targetRole);
    setEmail(targetRole === 'doctor' ? 'doctor@medico.local' : 'patient@medico.local');
    setPassword('Demo1234!');
    setError(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setError('Please enter your email and password.');
      return;
    }

    setSubmitting(true);
    try {
      const profile = await signIn(trimmedEmail, password, role);
      setPassword('');
      toast(`Welcome back, ${profile.username}`, 'success');
      navigate(role === 'doctor' ? '/doctor' : '/dashboard', { replace: true });
    } catch {
      // 统一失败文案，避免枚举账号是否存在或归属角色
      setError('Invalid email or password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto grid max-w-6xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm lg:grid-cols-12">
      <div className="hidden flex-col justify-between bg-gradient-to-br from-[#0F5552] via-[#136D68] to-[#0B3C3B] p-10 text-white lg:col-span-5 lg:flex">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-teal-200">
            <ShieldCheck className="h-4 w-4" />
            <span>Encrypted Telehealth Portal</span>
          </div>
          <h2 className="mt-5 text-2xl font-bold leading-snug">
            Modern care for patients and clinicians.
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-teal-100/85">
            Access pre-consultation triage, live clinical consultations, digital MCs, and
            e-prescriptions from one unified platform.
          </p>
        </div>

        <div className="my-5 flex justify-center">
          <div className="rounded-3xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm">
            <img
              src={role === 'doctor' ? ILLUSTRATIONS.docMarcus : ILLUSTRATIONS.heroDoctor}
              alt="MediCo chibi clinician"
              className="h-48 w-auto object-contain drop-shadow-md transition-transform duration-300 hover:scale-105"
            />
          </div>
        </div>

        <div className="rounded-2xl border border-white/15 bg-white/10 p-4 text-xs text-teal-100">
          <p className="font-semibold text-white">Accessibility built in</p>
          <p className="mt-1">
            Use the <strong>A11y</strong> menu in the top bar anytime to increase text size or
            enable High Contrast mode.
          </p>
        </div>
      </div>

      <div className="p-8 sm:p-10 lg:col-span-7">
        <h1 className="text-2xl font-bold text-slate-900">Sign in to MediCo</h1>
        <p className="mt-1 text-sm text-slate-600">
          Choose your portal and enter your credentials.
        </p>

        <div className="relative mt-6 grid grid-cols-2 rounded-xl bg-slate-100 p-1">
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute top-1 bottom-1 left-1 w-[calc(50%-0.25rem)] rounded-lg bg-white shadow-xs transition-transform duration-200 ease-out ${
              role === 'doctor' ? 'translate-x-full' : 'translate-x-0'
            }`}
          />
          <button
            type="button"
            onClick={() => {
              setRole('patient');
              setError(null);
            }}
            className={`relative z-10 flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-semibold transition-colors ${
              role === 'patient'
                ? 'text-slate-900'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <User className="h-4 w-4" />
            <span>Patient</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setRole('doctor');
              setError(null);
            }}
            className={`relative z-10 flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-semibold transition-colors ${
              role === 'doctor'
                ? 'text-slate-900'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Stethoscope className="h-4 w-4" />
            <span>Doctor</span>
          </button>
        </div>

        {backendMode !== 'firebase' && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 shrink-0 text-amber-700" />
              <span>
                Demo account ready ({role === 'patient' ? 'Alex Tan' : 'Dr. Evelyn Tan'})
              </span>
            </div>
            <button
              type="button"
              onClick={() => fillDemoCredentials(role)}
              className="rounded-lg bg-amber-900 px-2.5 py-1 text-xs font-semibold text-white hover:bg-amber-800"
            >
              Auto-fill Demo
            </button>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-sm font-medium text-slate-700">
              Email Address
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={role === 'patient' ? 'patient@medico.local' : 'doctor@medico.local'}
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-teal-600 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="login-password" className="block text-sm font-medium text-slate-700">
              Password
            </label>
            <div className="relative mt-1.5">
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                maxLength={128}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-slate-300 py-2.5 pr-10 pl-3.5 text-sm focus:border-teal-600 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute inset-y-0 right-2.5 flex items-center text-slate-400 hover:text-slate-700"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-teal-600 px-4 py-3 text-sm font-semibold text-white shadow-xs hover:bg-teal-700 disabled:opacity-50"
          >
            {submitting
              ? 'Signing in...'
              : `Sign in as ${role === 'doctor' ? 'Doctor' : 'Patient'}`}
          </button>
        </form>

        {role === 'patient' && (
          <p className="mt-6 text-center text-sm text-slate-600">
            New patient?{' '}
            <Link to="/register" className="font-semibold text-teal-700 hover:underline">
              Create your health account
            </Link>
          </p>
        )}
      </div>
    </div>
  );
}
