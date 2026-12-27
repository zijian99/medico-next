import { Link } from 'react-router-dom';
import {
  Accessibility,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Lock,
  MapPin,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Stethoscope,
} from 'lucide-react';
import { ILLUSTRATIONS } from '@/lib/illustrations';

export function AboutPage() {
  const suitableFor = [
    'Common cold, cough, mild fever, sore throat, viral URTI',
    'Tension headache, mild gastric discomfort, nausea, acute diarrhea',
    'Minor skin rashes, allergic rhinitis flares, eye strain',
    'Routine medication reviews, chronic check-ins, and Digital MCs',
  ];

  const notSuitableFor = [
    'Chest pain, severe shortness of breath, or suspected stroke',
    'Major trauma, uncontrolled bleeding, or acute head injury',
    'Severe abdominal pain or high persistent fever in infants',
    'Controlled substance prescriptions requiring physical examination',
  ];

  const safetyPillars = [
    {
      icon: ShieldAlert,
      title: 'Deterministic 995 Red-Flag Gate',
      desc: 'Every patient completes mandatory emergency screening before entering a queue. Acute cardiac, respiratory, or neurological flags trigger an immediate hard stop with 995 guidance.',
    },
    {
      icon: Stethoscope,
      title: 'Real-Time Drug-Allergy Guard',
      desc: 'Recorded allergies (e.g., Penicillin, NSAIDs, Sulfa) are pinned in red on the doctor workbench and automatically cross-checked against our formulary to block conflicting prescriptions.',
    },
    {
      icon: Sparkles,
      title: 'Human-in-the-Loop Clinical AI',
      desc: 'AI assists with plain-language intake, clinical handoff briefs, and editable SOAP note drafts — but never autonomously diagnoses, prescribes, or issues medical certificates.',
    },
    {
      icon: Lock,
      title: 'Accessibility & Privacy by Design',
      desc: 'Built-in A11y display controls (Large / XL text, High Contrast, Reduced Motion), voice-to-text dictation, role-isolated Firestore rules, and de-identified AI requests.',
    },
  ];

  return (
    <div className="w-full space-y-8">
      <section className="rounded-3xl border border-teal-200/80 bg-gradient-to-br from-white via-[#F1FBFA] to-[#DCF4F1] p-8 sm:p-12">
        <div className="grid items-center gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-white px-3.5 py-1 text-xs font-semibold text-teal-800">
              <ShieldCheck className="h-4 w-4 text-teal-600" />
              <span>Clinical Governance, Safety &amp; Accessibility</span>
            </div>
            <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
              About MediCo Online Clinic
            </h1>
            <p className="mt-4 text-base leading-relaxed text-slate-600">
              MediCo is an accessible Singapore remote primary-care platform connecting patients with
              licensed doctors for everyday medical consultations. From interactive body-map triage
              and allergy-safe prescribing to printable Digital MCs and nearby polyclinic navigation,
              every step is built for clinical clarity and ease of use across all age groups.
            </p>
          </div>

          <div className="lg:col-span-5">
            <div className="flex items-end justify-center gap-2 rounded-2xl border border-teal-100 bg-white/85 px-4 pt-6 pb-3 shadow-xs">
              <img
                src={ILLUSTRATIONS.docEvelyn}
                alt="Dr. Evelyn Tan chibi"
                className="h-40 w-auto object-contain transition-transform duration-300 hover:-translate-y-1"
              />
              <img
                src={ILLUSTRATIONS.docMarcus}
                alt="Dr. Marcus Lim chibi"
                className="h-44 w-auto object-contain transition-transform duration-300 hover:-translate-y-1"
              />
              <img
                src={ILLUSTRATIONS.docAisha}
                alt="Dr. Aisha Rahman chibi"
                className="h-40 w-auto object-contain transition-transform duration-300 hover:-translate-y-1"
              />
            </div>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-bold text-slate-900">
          Clinical Safety &amp; Accessibility Pillars
        </h2>
        <div className="grid gap-5 md:grid-cols-2">
          {safetyPillars.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div key={pillar.title} className="card-interactive p-6">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-bold text-slate-900">{pillar.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{pillar.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      <div className="grid gap-5 md:grid-cols-2">
        <section className="card-surface p-6">
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
            <span>Suitable for Teleconsultation</span>
          </h2>
          <ul className="mt-4 space-y-2.5 text-sm text-slate-600">
            {suitableFor.map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-2xl border border-rose-200 bg-rose-50/50 p-6">
          <h2 className="flex items-center gap-2 text-base font-bold text-rose-900">
            <AlertTriangle className="h-5 w-5 text-rose-600" />
            <span>Seek Emergency / In-Person Care Instead</span>
          </h2>
          <ul className="mt-4 space-y-2.5 text-sm text-rose-900/90">
            {notSuitableFor.map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-500" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="card-surface flex flex-col items-start justify-between gap-5 p-6 sm:flex-row sm:items-center sm:p-8">
        <div className="flex items-start gap-3.5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
            <Accessibility className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Ready to try MediCo or find a nearby Singapore clinic?
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Start an online consultation in minutes or browse all 18 NHG &amp; SingHealth
              polyclinics on our interactive map.
            </p>
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2.5">
          <Link
            to="/login"
            className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-700"
          >
            <span>Start Consult</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            to="/find-gp"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <MapPin className="h-4 w-4 text-teal-700" />
            <span>Polyclinic Map</span>
          </Link>
        </div>
      </section>
    </div>
  );
}
