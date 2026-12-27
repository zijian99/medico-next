import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  FileCheck2,
  MessageSquare,
  Play,
  Power,
  Search,
  ShieldAlert,
  Stethoscope,
  Thermometer,
  XCircle,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { dataProvider } from '@/services/dataProvider';
import type { Appointment, Consultation } from '@/types/models';

function formatWaitMinutes(createdAt: number): string {
  const mins = Math.max(1, Math.round((Date.now() - createdAt) / 60000));
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  return `${hrs}h ${mins % 60}m ago`;
}

export function DoctorDashboardPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [tab, setTab] = useState<'waiting' | 'active' | 'appointments' | 'completed'>('waiting');
  const [searchQuery, setSearchQuery] = useState('');
  const [consultations, setConsultations] = useState<Consultation[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [available, setAvailable] = useState(user?.available !== false);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadData = async () => {
    if (!user) return;
    try {
      const [consultList, apptList] = await Promise.all([
        dataProvider.listConsultationsForDoctor(user.uid),
        dataProvider.listAppointmentsForDoctor(user.uid),
      ]);
      setConsultations(consultList);
      setAppointments(apptList);
    } catch (err) {
      console.error('Failed to load doctor queue:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const waiting = useMemo(
    () =>
      consultations
        .filter((c) => c.status === 'waiting')
        .sort((a, b) => (b.symptomReport?.severity ?? 0) - (a.symptomReport?.severity ?? 0)),
    [consultations]
  );
  const active = useMemo(
    () => consultations.filter((c) => c.status === 'in_progress'),
    [consultations]
  );
  const completed = useMemo(
    () => consultations.filter((c) => c.status === 'completed'),
    [consultations]
  );
  const scheduledAppts = useMemo(
    () => appointments.filter((a) => a.status === 'scheduled'),
    [appointments]
  );

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredConsults = useMemo(() => {
    const base = tab === 'waiting' ? waiting : tab === 'active' ? active : completed;
    if (!normalizedQuery) return base;
    return base.filter((c) => {
      const hay = [
        c.patientName,
        c.symptomReport?.symptoms.join(' ') ?? '',
        c.clinicalSummary?.diagnosis ?? '',
        c.patientMedicalProfile?.allergies.join(' ') ?? '',
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(normalizedQuery);
    });
  }, [tab, waiting, active, completed, normalizedQuery]);

  const filteredAppointments = useMemo(() => {
    if (!normalizedQuery) return scheduledAppts;
    return scheduledAppts.filter((a) =>
      `${a.patientName} ${a.reason} ${a.date}`.toLowerCase().includes(normalizedQuery)
    );
  }, [scheduledAppts, normalizedQuery]);

  const handleToggleAvailability = async () => {
    if (!user) return;
    const next = !available;
    try {
      await dataProvider.setDoctorAvailability(user.uid, next);
      setAvailable(next);
      toast(next ? 'You are now Online for live patient queue.' : 'Queue paused (Busy).', 'info');
    } catch {
      toast('Unable to update availability.', 'error');
    }
  };

  const handleAccept = async (consultId: string) => {
    if (busyId) return;
    setBusyId(consultId);
    try {
      await dataProvider.acceptConsultation(consultId);
      toast('Patient accepted. Opening clinical workbench.', 'success');
      navigate(`/doctor/consult/${consultId}`);
    } catch {
      toast('Unable to accept consultation.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleStartAppointment = async (apptId: string) => {
    if (busyId) return;
    setBusyId(apptId);
    try {
      const consult = await dataProvider.startAppointmentSession(apptId);
      toast('Appointment room started.', 'success');
      navigate(`/doctor/consult/${consult.id}`);
    } catch {
      toast('Unable to start scheduled appointment.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleCancelAppointment = async (apptId: string) => {
    try {
      await dataProvider.cancelAppointment(apptId);
      setAppointments((prev) =>
        prev.map((a) => (a.id === apptId ? { ...a, status: 'cancelled' } : a))
      );
      toast('Appointment cancelled.', 'info');
    } catch {
      toast('Unable to cancel appointment.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-wider text-teal-700 uppercase">
            Doctor Clinical Portal
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900 sm:text-3xl">
            {user?.username}
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            {user?.specialty || 'Family Medicine'} · MCR {user?.licenseNo || 'MCR-18492A'} ·
            Consult Fee SGD {user?.consultationFee ?? 25}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {active[0] && (
            <Link
              to={`/doctor/consult/${active[0].id}`}
              className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-teal-700"
            >
              <MessageSquare className="h-4 w-4" />
              <span>Resume Active Room ({active[0].patientName})</span>
            </Link>
          )}

          <button
            type="button"
            onClick={handleToggleAvailability}
            className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold ${
              available
                ? 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                : 'border-slate-300 bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Power className="h-4 w-4" />
            <span>{available ? 'Online · Accepting Queue' : 'Busy · Paused'}</span>
          </button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            id: 'waiting' as const,
            label: 'Waiting Queue',
            value: waiting.length,
            sub: 'Sorted by severity',
            tone: 'text-amber-600',
            icon: Clock,
          },
          {
            id: 'active' as const,
            label: 'In Consultation',
            value: active.length,
            sub: 'Active live rooms',
            tone: 'text-teal-600',
            icon: Stethoscope,
          },
          {
            id: 'appointments' as const,
            label: 'Scheduled Bookings',
            value: scheduledAppts.length,
            sub: 'Ready to launch',
            tone: 'text-sky-600',
            icon: Calendar,
          },
          {
            id: 'completed' as const,
            label: 'Completed Visits',
            value: completed.length,
            sub: 'Published records',
            tone: 'text-emerald-600',
            icon: CheckCircle2,
          },
        ].map((stat) => {
          const Icon = stat.icon;
          const isSelected = tab === stat.id;
          return (
            <button
              key={stat.id}
              type="button"
              onClick={() => setTab(stat.id)}
              className={`card-interactive p-5 text-left ${
                isSelected ? 'ring-2 ring-teal-500/70' : ''
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">{stat.label}</span>
                <Icon className={`h-4 w-4 ${stat.tone}`} />
              </div>
              <p className="mt-2 text-3xl font-bold text-slate-900">{stat.value}</p>
              <p className="mt-1 text-xs text-slate-500">{stat.sub}</p>
            </button>
          );
        })}
      </div>

      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'waiting', label: `Waiting (${waiting.length})` },
              { id: 'active', label: `Active (${active.length})` },
              { id: 'appointments', label: `Appointments (${scheduledAppts.length})` },
              { id: 'completed', label: `Completed (${completed.length})` },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`rounded-xl px-4 py-2 text-sm font-semibold ${
                tab === item.id
                  ? 'bg-slate-900 text-white'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search patient, symptom, allergy..."
            className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-3.5 pl-10 text-sm focus:border-teal-600 focus:outline-none"
          />
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          <div className="h-28 animate-pulse rounded-2xl bg-slate-200/70" />
          <div className="h-28 animate-pulse rounded-2xl bg-slate-200/70" />
        </div>
      ) : tab === 'appointments' ? (
        <div key="tab-appointments" className="animate-step-enter space-y-3">
          {filteredAppointments.length === 0 ? (
            <div className="card-surface p-10 text-center text-sm text-slate-500">
              No scheduled appointments match your filter.
            </div>
          ) : (
            filteredAppointments.map((appt) => (
              <div
                key={appt.id}
                className="card-interactive flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-bold text-slate-900">{appt.patientName}</h2>
                    <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-800">
                      {appt.date} · {appt.timeSlot} SGT
                    </span>
                  </div>
                  <p className="text-sm text-slate-600">{appt.reason}</p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    disabled={busyId === appt.id}
                    onClick={() => handleStartAppointment(appt.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-50"
                  >
                    <Play className="h-4 w-4" />
                    <span>{busyId === appt.id ? 'Starting...' : 'Start Session'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCancelAppointment(appt.id)}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                  >
                    <XCircle className="h-4 w-4" />
                    <span>Cancel</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      ) : filteredConsults.length === 0 ? (
        <div className="card-surface p-10 text-center text-sm text-slate-500">
          No consultations in this queue right now.
        </div>
      ) : (
        <div key={tab} className="animate-step-enter space-y-3">
          {filteredConsults.map((item) => {
            const allergies = item.patientMedicalProfile?.allergies ?? [];
            const severity = item.symptomReport?.severity;
            return (
              <div
                key={item.id}
                className="card-interactive flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-bold text-slate-900">{item.patientName}</h2>
                    {item.patientAge && (
                      <span className="text-xs text-slate-500">
                        {item.patientAge}y · {item.patientGender || 'N/A'}
                      </span>
                    )}
                    <span className="text-xs text-slate-400">
                      · {formatWaitMinutes(item.createdAt)}
                    </span>
                    {severity !== undefined && (
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          severity >= 7
                            ? 'bg-rose-100 text-rose-800'
                            : severity >= 4
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-emerald-100 text-emerald-800'
                        }`}
                      >
                        Severity {severity}/10
                      </span>
                    )}
                    {item.symptomReport?.temperatureC && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                        <Thermometer className="h-3 w-3" />
                        {item.symptomReport.temperatureC}°C
                      </span>
                    )}
                  </div>

                  {item.symptomReport && (
                    <p className="text-sm text-slate-700">
                      <strong>Chief Complaint:</strong> {item.symptomReport.symptoms.join(', ')} (
                      {item.symptomReport.duration})
                      {item.symptomReport.notes ? ` — "${item.symptomReport.notes}"` : ''}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-2">
                    {allergies.length > 0 && (
                      <span className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-800">
                        <ShieldAlert className="h-3.5 w-3.5 text-rose-600" />
                        Allergies: {allergies.join(', ')}
                      </span>
                    )}

                    {item.clinicalSummary && (
                      <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Dx: {item.clinicalSummary.diagnosis}
                      </span>
                    )}

                    {item.mc && (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-800">
                        <FileCheck2 className="h-3.5 w-3.5" />
                        e-MC {item.mc.days}d
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {item.status === 'waiting' ? (
                    <button
                      type="button"
                      disabled={busyId === item.id}
                      onClick={() => handleAccept(item.id)}
                      className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-teal-700 disabled:opacity-50"
                    >
                      <span>{busyId === item.id ? 'Opening...' : 'Accept Patient'}</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  ) : (
                    <Link
                      to={`/doctor/consult/${item.id}`}
                      className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:border-teal-300 hover:bg-teal-50/40"
                    >
                      <MessageSquare className="h-4 w-4" />
                      <span>{item.status === 'in_progress' ? 'Open Workbench' : 'Review Record'}</span>
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
