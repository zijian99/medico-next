import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Clock,
  MessageSquare,
  Power,
  ShieldAlert,
  Stethoscope,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { dataProvider } from '@/services/dataProvider';
import type { Appointment, Consultation } from '@/types/models';

export function DoctorDashboardPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [tab, setTab] = useState<'waiting' | 'active' | 'appointments' | 'completed'>('waiting');
  const [consultations, setConsultations] = useState<Consultation[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [available, setAvailable] = useState(user?.available !== false);
  const [loading, setLoading] = useState(true);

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

  const waiting = consultations.filter((c) => c.status === 'waiting');
  const active = consultations.filter((c) => c.status === 'in_progress');
  const completed = consultations.filter((c) => c.status === 'completed');
  const scheduledAppts = appointments.filter((a) => a.status === 'scheduled');

  const handleToggleAvailability = async () => {
    if (!user) return;
    const next = !available;
    try {
      await dataProvider.setDoctorAvailability(user.uid, next);
      setAvailable(next);
      toast(next ? 'You are now Online for patient queue.' : 'Status set to Busy.', 'info');
    } catch {
      toast('Unable to update availability.', 'error');
    }
  };

  const handleAccept = async (consultId: string) => {
    try {
      await dataProvider.acceptConsultation(consultId);
      toast('Consultation accepted. Entering clinical workbench.', 'success');
      navigate(`/doctor/consult/${consultId}`);
    } catch {
      toast('Unable to accept consultation.', 'error');
    }
  };

  const visibleConsults =
    tab === 'waiting' ? waiting : tab === 'active' ? active : completed;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-wider text-teal-700 uppercase">
            Doctor Clinical Workbench
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">{user?.username}</h1>
          <p className="text-xs text-slate-500">
            {user?.specialty || 'General Practice'} · MCR {user?.licenseNo || 'MCR-18492A'}
          </p>
        </div>

        <button
          type="button"
          onClick={handleToggleAvailability}
          className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors ${
            available
              ? 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
              : 'border-slate-300 bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          <Power className="h-4 w-4" />
          <span>{available ? 'Online · Accepting Queue' : 'Busy · Queue Paused'}</span>
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Waiting Queue', value: waiting.length, tone: 'text-amber-700', icon: Clock },
          { label: 'In Progress', value: active.length, tone: 'text-teal-700', icon: Stethoscope },
          { label: 'Scheduled Appts', value: scheduledAppts.length, tone: 'text-sky-700', icon: Calendar },
          { label: 'Completed Visits', value: completed.length, tone: 'text-emerald-700', icon: CheckCircle2 },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.label} className="card-surface p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">{stat.label}</span>
                <Icon className={`h-4 w-4 ${stat.tone}`} />
              </div>
              <p className="mt-2 text-2xl font-bold text-slate-900">{stat.value}</p>
            </div>
          );
        })}
      </div>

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

      {loading ? (
        <div className="space-y-3">
          <div className="h-24 animate-pulse rounded-2xl bg-slate-200/70" />
          <div className="h-24 animate-pulse rounded-2xl bg-slate-200/70" />
        </div>
      ) : tab === 'appointments' ? (
        <div className="space-y-3">
          {scheduledAppts.length === 0 ? (
            <div className="card-surface p-8 text-center text-sm text-slate-500">
              No upcoming appointments scheduled.
            </div>
          ) : (
            scheduledAppts.map((appt) => (
              <div
                key={appt.id}
                className="card-surface flex flex-wrap items-center justify-between gap-4 p-5"
              >
                <div>
                  <h2 className="text-base font-bold text-slate-900">{appt.patientName}</h2>
                  <p className="mt-0.5 text-xs text-slate-600">{appt.reason}</p>
                </div>
                <div className="text-right text-xs font-semibold text-teal-800">
                  {appt.date} · {appt.timeSlot} SGT
                </div>
              </div>
            ))
          )}
        </div>
      ) : visibleConsults.length === 0 ? (
        <div className="card-surface p-8 text-center text-sm text-slate-500">
          No consultations in this queue right now.
        </div>
      ) : (
        <div key={tab} className="animate-step-enter space-y-3">
          {visibleConsults.map((item) => {
            const allergies = item.patientMedicalProfile?.allergies ?? [];
            return (
              <div
                key={item.id}
                className="card-interactive flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-bold text-slate-900">
                      {item.patientName}
                    </h2>
                    {item.patientAge && (
                      <span className="text-xs text-slate-500">
                        {item.patientAge}y · {item.patientGender || 'N/A'}
                      </span>
                    )}
                    {item.symptomReport && (
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          item.symptomReport.severity >= 7
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        Severity {item.symptomReport.severity}/10
                      </span>
                    )}
                  </div>

                  {item.symptomReport && (
                    <p className="text-xs text-slate-600">
                      <strong>Symptoms:</strong> {item.symptomReport.symptoms.join(', ')} (
                      {item.symptomReport.duration})
                      {item.symptomReport.temperatureC
                        ? ` · ${item.symptomReport.temperatureC}°C`
                        : ''}
                    </p>
                  )}

                  {allergies.length > 0 && (
                    <p className="inline-flex items-center gap-1.5 rounded-lg bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-800">
                      <ShieldAlert className="h-3.5 w-3.5 text-rose-600" />
                      Allergies: {allergies.join(', ')}
                    </p>
                  )}

                  {item.clinicalSummary && (
                    <p className="text-xs text-emerald-700">
                      <strong>Diagnosis:</strong> {item.clinicalSummary.diagnosis}
                    </p>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {item.status === 'waiting' ? (
                    <button
                      type="button"
                      onClick={() => handleAccept(item.id)}
                      className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-700"
                    >
                      <AlertTriangle className="h-4 w-4" />
                      <span>Accept Patient</span>
                    </button>
                  ) : (
                    <Link
                      to={`/doctor/consult/${item.id}`}
                      className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
                    >
                      <MessageSquare className="h-4 w-4" />
                      <span>{item.status === 'in_progress' ? 'Open Room' : 'View Record'}</span>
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
