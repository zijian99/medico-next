import { Link } from 'react-router-dom';
import { Activity, MapPin, MessageSquare, User } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

export function PatientDashboardPage() {
  const { user } = useAuth();

  const actions = [
    {
      to: '/chat',
      title: 'Chat with a Doctor',
      description: 'Start a live text or voice-assisted medical consultation.',
      icon: MessageSquare,
    },
    {
      to: '/symptoms',
      title: 'Declare Symptoms',
      description: 'Highlight discomfort areas on the body diagram before consulting.',
      icon: Activity,
    },
    {
      to: '/find-gp',
      title: 'Find Nearby GP',
      description: 'Search the closest Singapore polyclinics by GPS or postal code.',
      icon: MapPin,
    },
    {
      to: '/profile',
      title: 'Profile & Security',
      description: 'Update your contact details or change your password.',
      icon: User,
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Welcome back, {user?.username}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          What would you like to do today?
        </p>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        {actions.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-all hover:border-teal-300 hover:shadow-md"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-700 group-hover:bg-teal-600 group-hover:text-white">
                <Icon className="h-5 w-5" />
              </div>
              <h2 className="mt-4 text-lg font-semibold text-slate-900">{item.title}</h2>
              <p className="mt-1 text-sm text-slate-600">{item.description}</p>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
