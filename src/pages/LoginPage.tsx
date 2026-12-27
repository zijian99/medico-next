import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import type { UserRole } from '@/types/models';

export function LoginPage() {
  const [searchParams] = useSearchParams();
  const initialRole: UserRole =
    searchParams.get('role') === 'doctor' ? 'doctor' : 'patient';

  const [role, setRole] = useState<UserRole>(initialRole);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const { signIn, backendMode } = useAuth();
  const navigate = useNavigate();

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
      await signIn(trimmedEmail, password, role);
      setPassword('');
      navigate(role === 'doctor' ? '/doctor' : '/dashboard', { replace: true });
    } catch {
      // 统一失败文案，避免枚举账号存在性或角色
      setError('Invalid email or password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <h1 className="text-2xl font-bold text-slate-900">Sign in to MediCo</h1>
        <p className="mt-1 text-sm text-slate-600">
          Select your portal and sign in with your account credentials.
        </p>

        <div className="mt-6 grid grid-cols-2 rounded-lg bg-slate-100 p-1">
          {(['patient', 'doctor'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => {
                setRole(tab);
                setError(null);
              }}
              className={`rounded-md py-2 text-sm font-medium capitalize transition-colors ${
                role === tab
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {backendMode !== 'firebase' && (
          <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
            <p className="font-medium">Demo credentials ({backendMode})</p>
            <p className="mt-1">
              {role === 'patient'
                ? 'patient@medico.local / Demo1234!'
                : 'doctor@medico.local / Demo1234!'}
            </p>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-slate-700">
              Email
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
              placeholder={role === 'patient' ? 'patient@medico.local' : 'doctor@medico.local'}
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium text-slate-700">
              Password
            </label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              maxLength={128}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-50"
          >
            {submitting ? 'Signing in...' : `Sign in as ${role === 'doctor' ? 'Doctor' : 'Patient'}`}
          </button>
        </form>

        {role === 'patient' && (
          <p className="mt-5 text-center text-sm text-slate-600">
            New to MediCo?{' '}
            <Link to="/register" className="font-medium text-teal-700 hover:underline">
              Create a patient account
            </Link>
          </p>
        )}
      </div>
    </div>
  );
}
