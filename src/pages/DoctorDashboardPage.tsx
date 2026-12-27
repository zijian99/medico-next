import { Link } from 'react-router-dom';
import { MessageSquareText } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

export function DoctorDashboardPage() {
  const { user } = useAuth();

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Welcome, {user?.username}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          {user?.specialty || 'General Practice'} · Doctor Consultation Portal
        </p>
      </div>

      <Link
        to="/doctor/chat"
        className="block max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-all hover:border-teal-300 hover:shadow-md"
      >
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
          <MessageSquareText className="h-5 w-5" />
        </div>
        <h2 className="mt-4 text-lg font-semibold text-slate-900">
          Open Patient Consultation Queue
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          View assigned patient sessions and respond in real time.
        </p>
      </Link>
    </div>
  );
}
