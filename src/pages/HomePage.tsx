import { Link, Navigate } from 'react-router-dom';
import { Activity, MapPin, MessageSquare, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

export function HomePage() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-teal-600" />
      </div>
    );
  }

  if (user) {
    return (
      <Navigate to={user.role === 'doctor' ? '/doctor' : '/dashboard'} replace />
    );
  }

  const features = [
    {
      icon: MessageSquare,
      title: 'Live Doctor Consultation',
      description: 'Connect with an available doctor in real time with optional voice-to-text input.',
    },
    {
      icon: Activity,
      title: 'Visual Symptom Declaration',
      description: 'Pinpoint areas of discomfort on an accessible interactive body diagram.',
    },
    {
      icon: MapPin,
      title: 'Nearest GP & Polyclinic Finder',
      description: 'Locate nearby Singapore polyclinics by GPS or 6-digit postal code.',
    },
  ];

  return (
    <div className="space-y-12 py-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm sm:p-12">
        <div className="max-w-2xl space-y-5">
          <div className="inline-flex items-center gap-2 rounded-full bg-teal-50 px-3 py-1 text-xs font-medium text-teal-700">
            <ShieldCheck className="h-4 w-4" />
            <span>Accessible Telehealth Platform</span>
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-5xl">
            Remote medical consultation built for clarity and ease of use.
          </h1>
          <p className="text-base leading-relaxed text-slate-600">
            MediCo helps patients report mild symptoms, consult doctors through real-time
            messaging, and locate the nearest Singapore polyclinic when in-person care is advised.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              to="/login"
              className="rounded-lg bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-teal-700"
            >
              Get Started
            </Link>
            <Link
              to="/find-gp"
              className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Find Nearest GP
            </Link>
          </div>
        </div>
      </section>

      <section className="grid gap-6 md:grid-cols-3">
        {features.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.title}
              className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
                <Icon className="h-5 w-5" />
              </div>
              <h2 className="text-base font-semibold text-slate-900">{item.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                {item.description}
              </p>
            </div>
          );
        })}
      </section>
    </div>
  );
}
