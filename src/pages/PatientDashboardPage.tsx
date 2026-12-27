import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Calendar,
  CreditCard,
  FileCheck2,
  MapPin,
  MessageSquare,
  ShieldAlert,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { ILLUSTRATIONS } from '@/lib/illustrations';
import { dataProvider } from '@/services/dataProvider';
import type { Appointment, Consultation } from '@/types/models';

export function PatientDashboardPage() {
  const { user } = useAuth();
  const [consultations, setConsultations] = useState<Consultation[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!user) return;
      try {
        const [consultList, apptList] = await Promise.all([
          dataProvider.listConsultationsForPatient(user.uid),
          dataProvider.listAppointmentsForPatient(user.uid),
        ]);
        if (!active) return;
        setConsultations(consultList);
        setAppointments(apptList);
      } catch (err) {
        console.error('Failed to load dashboard data:', err);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [user]);

  const activeConsult = consultations.find(
    (c) => c.status === 'waiting' || c.status === 'in_progress'
  );
  const unpaidConsult = consultations.find(
    (c) => c.status === 'completed' && c.invoice?.status === 'unpaid'
  );
  const completedConsults = consultations.filter((c) => c.status === 'completed');
  const upcomingAppts = appointments.filter((a) => a.status === 'scheduled');
  const allergies = user?.medicalProfile?.allergies ?? [];

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 rounded-3xl border border-teal-200/70 bg-gradient-to-r from-white via-[#F3FBFA] to-[#E2F6F4] p-6 sm:flex-row sm:items-center">
        <div className="flex items-center gap-4">
          <div className="hidden h-20 w-20 shrink-0 items-end justify-center overflow-hidden rounded-2xl border border-teal-100 bg-white/90 pt-1 shadow-2xs sm:flex">
            <img
              src={ILLUSTRATIONS.heroDoctor}
              alt="MediCo mascot"
              className="h-19 w-auto object-contain"
            />
          </div>
          <div>
            <p className="text-xs font-semibold tracking-wider text-teal-700 uppercase">
              Patient Health Hub
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Good day, {user?.username}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Start a screened teleconsultation, manage bookings, or download your digital MC &amp;
              prescriptions.
            </p>
          </div>
        </div>

        <Link
          to="/triage"
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 py-3 text-sm font-semibold text-white shadow-xs hover:bg-teal-700"
        >
          <Activity className="h-4 w-4" />
          <span>Start New Consultation</span>
        </Link>
      </div>

      {activeConsult && (
        <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-teal-200 bg-teal-50/80 p-5 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-600 text-white">
              <MessageSquare className="h-5 w-5" />
            </span>
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-100 px-2.5 py-0.5 text-xs font-semibold text-teal-800">
                {activeConsult.status === 'waiting'
                  ? 'Waiting in Doctor Queue'
                  : 'Consultation In Progress'}
              </span>
              <h2 className="mt-1 text-base font-bold text-slate-900">
                {activeConsult.doctorName} · {activeConsult.doctorSpecialty}
              </h2>
            </div>
          </div>
          <Link
            to={`/chat/${activeConsult.id}`}
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800"
          >
            <span>Return to Room</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      )}

      {unpaidConsult && unpaidConsult.invoice && (
        <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-amber-200 bg-amber-50 p-5 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <CreditCard className="mt-0.5 h-6 w-6 shrink-0 text-amber-700" />
            <div>
              <h2 className="text-sm font-bold text-amber-950">
                Unpaid Consultation Invoice ({unpaidConsult.invoice.invoiceNumber})
              </h2>
              <p className="mt-0.5 text-xs text-amber-800">
                Total SGD {unpaidConsult.invoice.totalAmount.toFixed(2)} · Complete payment to
                arrange medication delivery and unlock your receipt.
              </p>
            </div>
          </div>
          <Link
            to={`/billing/${unpaidConsult.id}`}
            className="rounded-xl bg-amber-900 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-800"
          >
            Pay & Choose Delivery
          </Link>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link
          to="/triage"
          style={{ animationDelay: '0ms' }}
          className="animate-step-enter card-interactive group p-5"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700 group-hover:bg-teal-600 group-hover:text-white">
            <Activity className="h-5 w-5" />
          </div>
          <h3 className="mt-4 text-base font-bold text-slate-900">See a Doctor Now</h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            Symptom triage, interactive body map & live queue.
          </p>
        </Link>

        <Link
          to="/appointments"
          style={{ animationDelay: '55ms' }}
          className="animate-step-enter card-interactive group p-5"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sky-700 group-hover:bg-sky-600 group-hover:text-white">
            <Calendar className="h-5 w-5" />
          </div>
          <h3 className="mt-4 text-base font-bold text-slate-900">Book Appointment</h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            {upcomingAppts.length} upcoming scheduled slot(s).
          </p>
        </Link>

        <Link
          to="/records"
          style={{ animationDelay: '110ms' }}
          className="animate-step-enter card-interactive group p-5"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 group-hover:bg-emerald-600 group-hover:text-white">
            <FileCheck2 className="h-5 w-5" />
          </div>
          <h3 className="mt-4 text-base font-bold text-slate-900">Records & e-MC</h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            {completedConsults.length} past visit summary & printable e-MCs.
          </p>
        </Link>

        <Link
          to="/find-gp"
          style={{ animationDelay: '165ms' }}
          className="animate-step-enter card-interactive group p-5"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700 group-hover:bg-indigo-600 group-hover:text-white">
            <MapPin className="h-5 w-5" />
          </div>
          <h3 className="mt-4 text-base font-bold text-slate-900">Find Polyclinic</h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            Interactive map of 18 Singapore NHG & SingHealth clinics.
          </p>
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="card-surface p-6 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Recent Health Activity</h2>
            <Link to="/records" className="text-xs font-semibold text-teal-700 hover:underline">
              View All Records
            </Link>
          </div>

          {loading ? (
            <div className="mt-4 space-y-3">
              <div className="h-16 animate-pulse rounded-xl bg-slate-100" />
              <div className="h-16 animate-pulse rounded-xl bg-slate-100" />
            </div>
          ) : completedConsults.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">
              No completed consultations yet. Your clinical summaries and digital MCs will appear
              here.
            </p>
          ) : (
            <div className="mt-4 divide-y divide-slate-100">
              {completedConsults.slice(0, 3).map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3.5"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {item.clinicalSummary?.diagnosis || 'General Consultation'}
                    </p>
                    <p className="text-xs text-slate-500">
                      {item.doctorName} · {new Date(item.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {item.mc && (
                      <Link
                        to={`/records/mc/${item.id}`}
                        className="rounded-lg border border-teal-200 bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-800 hover:bg-teal-100"
                      >
                        e-MC ({item.mc.days}d)
                      </Link>
                    )}
                    <Link
                      to="/records"
                      className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Details
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="card-surface space-y-4 p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Safety & Allergy Profile</h2>
            <Link to="/profile" className="text-xs font-semibold text-teal-700 hover:underline">
              Edit
            </Link>
          </div>

          <div
            className={`rounded-xl border p-3.5 ${
              allergies.length > 0
                ? 'border-rose-200 bg-rose-50/80'
                : 'border-slate-200 bg-slate-50'
            }`}
          >
            <div className="flex items-center gap-2 text-xs font-bold text-rose-900">
              {allergies.length > 0 ? (
                <ShieldAlert className="h-4 w-4 text-rose-600" />
              ) : (
                <UserCheck className="h-4 w-4 text-slate-600" />
              )}
              <span>Drug & Food Allergies</span>
            </div>
            {allergies.length > 0 ? (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {allergies.map((allergy) => (
                  <span
                    key={allergy}
                    className="rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-semibold text-rose-800"
                  >
                    {allergy}
                  </span>
                ))}
              </div>
            ) : (
              <p className="mt-1.5 text-xs text-slate-600">
                No known allergies recorded. Update in Profile if applicable.
              </p>
            )}
          </div>

          <div className="space-y-2 text-xs text-slate-600">
            <p>
              <strong className="text-slate-800">Blood Type:</strong>{' '}
              {user?.medicalProfile?.bloodType || 'Unknown'}
            </p>
            <p>
              <strong className="text-slate-800">Conditions:</strong>{' '}
              {user?.medicalProfile?.chronicConditions.length
                ? user.medicalProfile.chronicConditions.join(', ')
                : 'None recorded'}
            </p>
            <p>
              <strong className="text-slate-800">Current Meds:</strong>{' '}
              {user?.medicalProfile?.currentMedications.length
                ? user.medicalProfile.currentMedications.join(', ')
                : 'None recorded'}
            </p>
          </div>

          {allergies.length === 0 && (
            <div className="flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-xs text-amber-900">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <span>Keep allergies updated so doctors can prescribe safely.</span>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
