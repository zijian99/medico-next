import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Calendar, Clock, Stethoscope, XCircle } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { dataProvider } from '@/services/dataProvider';
import type { Appointment, DoctorProfile } from '@/types/models';

const TIME_SLOTS = [
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '14:00',
  '14:30',
  '15:00',
  '15:30',
  '16:00',
  '19:00',
  '19:30',
];

function getTomorrowIso(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
}

export function AppointmentsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const reportId = searchParams.get('reportId') ?? undefined;

  const [doctors, setDoctors] = useState<DoctorProfile[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [selectedDoctorId, setSelectedDoctorId] = useState('');
  const [date, setDate] = useState(getTomorrowIso());
  const [timeSlot, setTimeSlot] = useState('10:00');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadData = async () => {
    if (!user) return;
    try {
      const [docList, apptList] = await Promise.all([
        dataProvider.listDoctors(),
        dataProvider.listAppointmentsForPatient(user.uid),
      ]);
      setDoctors(docList);
      setAppointments(apptList);
      if (docList.length > 0 && !selectedDoctorId) {
        setSelectedDoctorId(docList[0].uid);
      }
    } catch (err) {
      console.error('Failed to load appointments:', err);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const handleBook = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || submitting) return;
    const doctor = doctors.find((d) => d.uid === selectedDoctorId);
    if (!doctor) {
      toast('Please select a doctor.', 'error');
      return;
    }
    if (!reason.trim()) {
      toast('Please briefly describe the reason for your visit.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const created = await dataProvider.createAppointment({
        patient: user,
        doctor,
        date,
        timeSlot,
        reason,
        symptomReportId: reportId,
      });
      setAppointments((prev) => [created, ...prev]);
      setReason('');
      toast(`Appointment booked with ${doctor.name} on ${date} at ${timeSlot}.`, 'success');
    } catch {
      toast('Unable to book appointment.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = async (id: string) => {
    try {
      await dataProvider.cancelAppointment(id);
      setAppointments((prev) =>
        prev.map((item) => (item.id === id ? { ...item, status: 'cancelled' } : item))
      );
      toast('Appointment cancelled.', 'info');
    } catch {
      toast('Unable to cancel appointment.', 'error');
    }
  };

  const handleCheckIn = async (appt: Appointment) => {
    if (!user) return;
    const doctor = doctors.find((d) => d.uid === appt.doctorId) ?? doctors[0];
    if (!doctor) return;
    try {
      const consult = await dataProvider.createConsultation(user, doctor, {
        appointmentId: appt.id,
      });
      toast(`Checked in for your session with ${doctor.name}.`, 'success');
      navigate(`/chat/${consult.id}`);
    } catch {
      toast('Unable to check in right now.', 'error');
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <section className="card-surface p-6 lg:col-span-5">
        <h1 className="text-xl font-bold text-slate-900">Schedule an Appointment</h1>
        <p className="mt-1 text-xs text-slate-600">
          Reserve a 30-minute video/chat consultation slot with your preferred doctor.
        </p>

        <form onSubmit={handleBook} className="mt-5 space-y-4">
          <div>
            <label htmlFor="appt-doctor" className="block text-sm font-medium text-slate-700">
              Select Doctor
            </label>
            <select
              id="appt-doctor"
              value={selectedDoctorId}
              onChange={(e) => setSelectedDoctorId(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-teal-600 focus:outline-none"
            >
              {doctors.map((doc) => (
                <option key={doc.uid} value={doc.uid}>
                  {doc.name} — {doc.specialty} (SGD {doc.consultationFee})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="appt-date" className="block text-sm font-medium text-slate-700">
              Preferred Date
            </label>
            <input
              id="appt-date"
              type="date"
              min={new Date().toISOString().slice(0, 10)}
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
            />
          </div>

          <div>
            <span className="block text-sm font-medium text-slate-700">Time Slot (SGT)</span>
            <div className="mt-2 grid grid-cols-4 gap-2">
              {TIME_SLOTS.map((slot) => (
                <button
                  key={slot}
                  type="button"
                  onClick={() => setTimeSlot(slot)}
                  className={`rounded-lg border py-1.5 text-xs font-semibold ${
                    timeSlot === slot
                      ? 'border-teal-600 bg-teal-600 text-white'
                      : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {slot}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="appt-reason" className="block text-sm font-medium text-slate-700">
              Reason for Visit
            </label>
            <textarea
              id="appt-reason"
              rows={3}
              required
              maxLength={300}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Follow-up on blood pressure medication, persistent cough..."
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-50"
          >
            {submitting ? 'Booking...' : 'Confirm Appointment'}
          </button>
        </form>
      </section>

      <section className="space-y-4 lg:col-span-7">
        <h2 className="text-lg font-bold text-slate-900">Your Appointments</h2>
        {appointments.length === 0 ? (
          <div className="card-surface p-8 text-center text-sm text-slate-500">
            You have no scheduled appointments yet.
          </div>
        ) : (
          appointments.map((appt) => (
            <div key={appt.id} className="card-surface p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <span
                    className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                      appt.status === 'scheduled'
                        ? 'bg-teal-50 text-teal-800'
                        : appt.status === 'completed'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {appt.status}
                  </span>
                  <h3 className="mt-2 text-base font-bold text-slate-900">{appt.doctorName}</h3>
                  <p className="text-xs text-teal-700">{appt.doctorSpecialty}</p>
                </div>

                <div className="text-right text-xs text-slate-600">
                  <p className="inline-flex items-center gap-1 font-semibold text-slate-900">
                    <Calendar className="h-3.5 w-3.5 text-teal-600" />
                    {appt.date}
                  </p>
                  <p className="mt-1 flex items-center justify-end gap-1">
                    <Clock className="h-3.5 w-3.5 text-slate-400" />
                    {appt.timeSlot} SGT
                  </p>
                </div>
              </div>

              <p className="mt-3 rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-700">
                {appt.reason}
              </p>

              {appt.status === 'scheduled' && (
                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleCheckIn(appt)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-700"
                  >
                    <Stethoscope className="h-3.5 w-3.5" />
                    <span>Check In Now</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCancel(appt.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    <span>Cancel</span>
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </section>
    </div>
  );
}
