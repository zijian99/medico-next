import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CreditCard,
  FileCheck2,
  MapPin,
  Pill,
  Receipt,
  Sparkles,
  Stethoscope,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import {
  aiClinicalProvider,
  type AiPatientExplanation,
} from '@/services/aiProvider';
import { dataProvider } from '@/services/dataProvider';
import type { Consultation } from '@/types/models';

export function RecordsPage() {
  const { user } = useAuth();
  const [consultations, setConsultations] = useState<Consultation[]>([]);
  const [loading, setLoading] = useState(true);
  const [explanations, setExplanations] = useState<Record<string, AiPatientExplanation>>({});
  const [explainingId, setExplainingId] = useState<string | null>(null);

  const handleExplain = async (item: Consultation) => {
    if (explanations[item.id]) {
      setExplanations((prev) => {
        const next = { ...prev };
        delete next[item.id];
        return next;
      });
      return;
    }
    setExplainingId(item.id);
    try {
      const result = await aiClinicalProvider.explainConsultationForPatient(item);
      setExplanations((prev) => ({ ...prev, [item.id]: result }));
    } catch (err) {
      console.error('Failed to generate plain-language guide:', err);
    } finally {
      setExplainingId(null);
    }
  };

  useEffect(() => {
    let active = true;
    async function load() {
      if (!user) return;
      try {
        const list = await dataProvider.listConsultationsForPatient(user.uid);
        if (active) setConsultations(list.filter((c) => c.status === 'completed'));
      } catch (err) {
        console.error('Failed to load records:', err);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [user]);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold tracking-wider text-teal-700 uppercase">
          Medical Records Hub
        </p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900">
          Consultation Summaries, Prescriptions & Digital e-MCs
        </h1>
      </div>

      {loading ? (
        <div className="space-y-4">
          <div className="h-36 animate-pulse rounded-2xl bg-slate-200/70" />
          <div className="h-36 animate-pulse rounded-2xl bg-slate-200/70" />
        </div>
      ) : consultations.length === 0 ? (
        <div className="card-surface p-10 text-center">
          <Stethoscope className="mx-auto h-10 w-10 text-slate-400" />
          <p className="mt-3 text-sm font-medium text-slate-700">
            No completed medical records yet.
          </p>
          <Link
            to="/triage"
            className="mt-4 inline-flex rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700"
          >
            Start a Consultation
          </Link>
        </div>
      ) : (
        <div className="space-y-5">
          {consultations.map((item, idx) => (
            <article
              key={item.id}
              style={{ animationDelay: `${idx * 60}ms` }}
              className="animate-step-enter card-surface overflow-hidden"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/70 px-6 py-4">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    {item.clinicalSummary?.diagnosis || 'Clinical Consultation'}
                  </h2>
                  <p className="text-xs text-slate-500">
                    {item.doctorName} ({item.doctorSpecialty} · {item.doctorLicenseNo}) ·{' '}
                    {new Date(item.completedAt ?? item.createdAt).toLocaleString()}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleExplain(item)}
                    disabled={explainingId === item.id}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50 px-3 py-2 text-xs font-semibold text-teal-800 hover:bg-teal-100 disabled:opacity-50"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>
                      {explainingId === item.id
                        ? 'Explaining...'
                        : explanations[item.id]
                          ? 'Hide AI Guide'
                          : 'Explain in Plain Language'}
                    </span>
                  </button>

                  {item.mc && (
                    <Link
                      to={`/records/mc/${item.id}`}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-700"
                    >
                      <FileCheck2 className="h-4 w-4" />
                      <span>Digital e-MC ({item.mc.days}d)</span>
                    </Link>
                  )}

                  {item.invoice && (
                    <Link
                      to={`/billing/${item.id}`}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold ${
                        item.invoice.status === 'paid'
                          ? 'border border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                          : 'bg-amber-900 text-white hover:bg-amber-800'
                      }`}
                    >
                      {item.invoice.status === 'paid' ? (
                        <>
                          <Receipt className="h-4 w-4" />
                          <span>Receipt (Paid S${item.invoice.totalAmount.toFixed(2)})</span>
                        </>
                      ) : (
                        <>
                          <CreditCard className="h-4 w-4" />
                          <span>Pay Invoice (S${item.invoice.totalAmount.toFixed(2)})</span>
                        </>
                      )}
                    </Link>
                  )}
                </div>
              </div>

              <div className="grid gap-6 p-6 md:grid-cols-2">
                <div className="space-y-3 text-sm">
                  <h3 className="text-xs font-bold tracking-wider text-slate-500 uppercase">
                    Doctor&apos;s Clinical Advice
                  </h3>
                  <p className="leading-relaxed text-slate-700">
                    {item.clinicalSummary?.followUpAdvice || 'Follow medication instructions.'}
                  </p>
                  {item.clinicalSummary?.plan && (
                    <p className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
                      <strong className="text-slate-800">Plan:</strong> {item.clinicalSummary.plan}
                    </p>
                  )}
                  {item.clinicalSummary?.referToPhysicalClinic && (
                    <Link
                      to="/find-gp"
                      className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900"
                    >
                      <MapPin className="h-4 w-4" />
                      <span>Doctor recommended in-person review — Find Nearest Polyclinic</span>
                    </Link>
                  )}
                </div>

                <div className="space-y-3">
                  <h3 className="flex items-center gap-1.5 text-xs font-bold tracking-wider text-slate-500 uppercase">
                    <Pill className="h-4 w-4 text-teal-600" />
                    <span>e-Prescription ({item.prescriptions?.length ?? 0})</span>
                  </h3>
                  {item.prescriptions && item.prescriptions.length > 0 ? (
                    <div className="space-y-2">
                      {item.prescriptions.map((rx) => (
                        <div
                          key={rx.id}
                          className="rounded-xl border border-slate-200 bg-white p-3 text-xs"
                        >
                          <div className="flex justify-between font-semibold text-slate-900">
                            <span>{rx.name}</span>
                            <span>S${rx.price.toFixed(2)}</span>
                          </div>
                          <p className="mt-1 text-slate-600">
                            {rx.dosage} · {rx.frequency} · {rx.duration}
                          </p>
                          <p className="mt-0.5 text-slate-500">{rx.instructions}</p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500">No medication prescribed.</p>
                  )}
                </div>
              </div>

              {explanations[item.id] && (
                <div className="animate-step-enter border-t border-teal-100 bg-teal-50/45 px-6 py-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="inline-flex items-center gap-1.5 text-sm font-bold text-teal-900">
                      <Sparkles className="h-4 w-4 text-teal-600" />
                      <span>Plain-Language Care Guide</span>
                    </h3>
                    <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-teal-800 shadow-2xs">
                      {explanations[item.id].source === 'gemini' ? 'Gemini AI' : 'Local Clinical AI'}
                    </span>
                  </div>

                  <p className="mt-2 text-sm leading-relaxed text-slate-700">
                    {explanations[item.id].whatItMeans}
                  </p>

                  {explanations[item.id].medicationGuide.length > 0 && (
                    <div className="mt-4 space-y-2">
                      <p className="text-xs font-bold tracking-wider text-slate-500 uppercase">
                        Your Simple Medication Schedule
                      </p>
                      <div className="grid gap-2.5 md:grid-cols-2">
                        {explanations[item.id].medicationGuide.map((med) => (
                          <div
                            key={med.name}
                            className="rounded-xl border border-teal-100 bg-white p-3.5 text-xs"
                          >
                            <p className="font-bold text-slate-900">{med.name}</p>
                            <p className="mt-1 font-semibold text-teal-700">{med.schedule}</p>
                            <p className="mt-1 text-slate-600">{med.plainInstructions}</p>
                            <p className="mt-1.5 text-[11px] text-slate-500">{med.allergyNote}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs text-amber-950">
                    <p className="flex items-center gap-1.5 font-bold">
                      <AlertTriangle className="h-3.5 w-3.5 text-amber-700" />
                      <span>When to seek urgent / in-person review</span>
                    </p>
                    <ul className="mt-1.5 space-y-1">
                      {explanations[item.id].whenToSeekCare.map((line) => (
                        <li key={line}>• {line}</li>
                      ))}
                    </ul>
                  </div>

                  <p className="mt-3 text-[11px] text-slate-500">
                    {explanations[item.id].disclaimer}
                  </p>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
