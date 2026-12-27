import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Printer, ShieldCheck, Stethoscope } from 'lucide-react';
import { dataProvider } from '@/services/dataProvider';
import type { Consultation } from '@/types/models';

export function McCertificatePage() {
  const { id } = useParams();
  const [consultation, setConsultation] = useState<Consultation | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    dataProvider
      .getConsultation(id)
      .then(setConsultation)
      .catch((err) => console.error('Failed to load MC:', err))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-teal-600" />
      </div>
    );
  }

  if (!consultation || !consultation.mc) {
    return (
      <div className="card-surface mx-auto max-w-lg p-8 text-center text-sm text-slate-600">
        No Digital Medical Certificate found for this consultation.
      </div>
    );
  }

  const { mc } = consultation;

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="no-print flex items-center justify-between">
        <Link
          to="/records"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-teal-700"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Records</span>
        </Link>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700"
        >
          <Printer className="h-4 w-4" />
          <span>Print / Save as PDF</span>
        </button>
      </div>

      <article className="print-sheet card-surface p-8 sm:p-10">
        <div className="flex items-start justify-between border-b-2 border-slate-900 pb-6">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-600 text-white">
              <Stethoscope className="h-6 w-6" />
            </span>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-slate-900">
                MediCo Online Clinic (Singapore)
              </h1>
              <p className="text-xs text-slate-500">
                Digital Medical Certificate (e-MC)
              </p>
            </div>
          </div>
          <div className="text-right text-xs">
            <p className="font-mono font-bold text-slate-900">{mc.mcNumber}</p>
            <p className="text-slate-500">
              Issued: {new Date(mc.issuedAt).toLocaleDateString()}
            </p>
          </div>
        </div>

        <div className="mt-6 space-y-5 text-sm text-slate-800">
          <p>
            This is to certify that{' '}
            <strong className="text-base text-slate-950">{consultation.patientName}</strong> was
            examined via remote teleconsultation on{' '}
            <strong>{new Date(mc.issuedAt).toLocaleDateString()}</strong> and is unfit for duty /
            school for:
          </p>

          <div className="grid gap-4 rounded-2xl border border-teal-200 bg-teal-50/60 p-5 sm:grid-cols-3">
            <div>
              <span className="block text-xs text-slate-500">Duration</span>
              <span className="text-lg font-bold text-teal-900">
                {mc.days} Day{mc.days > 1 ? 's' : ''}
              </span>
            </div>
            <div>
              <span className="block text-xs text-slate-500">From Date</span>
              <span className="font-semibold text-slate-900">{mc.startDate}</span>
            </div>
            <div>
              <span className="block text-xs text-slate-500">To Date (Inclusive)</span>
              <span className="font-semibold text-slate-900">{mc.endDate}</span>
            </div>
          </div>

          <div>
            <span className="block text-xs font-semibold tracking-wider text-slate-500 uppercase">
              Clinical Remarks
            </span>
            <p className="mt-1.5 rounded-xl bg-slate-50 p-4 text-sm text-slate-700">
              {mc.remarks}
            </p>
          </div>
        </div>

        <div className="mt-10 flex flex-wrap items-end justify-between gap-4 border-t border-slate-200 pt-6">
          <div>
            <p className="text-sm font-bold text-slate-900">{mc.doctorName}</p>
            <p className="text-xs text-slate-600">{consultation.doctorSpecialty}</p>
            <p className="font-mono text-xs text-slate-500">
              SMC Registration: {mc.doctorLicenseNo}
            </p>
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800">
            <ShieldCheck className="h-4 w-4" />
            <span>Digitally Signed · MediCo Telehealth</span>
          </div>
        </div>
      </article>
    </div>
  );
}
