import { Link, Navigate } from 'react-router-dom';
import {
  Accessibility,
  Activity,
  ArrowRight,
  CheckCircle2,
  Clock,
  FileCheck2,
  MapPin,
  Pill,
  ShieldCheck,
  Stethoscope,
} from 'lucide-react';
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

  const steps = [
    {
      step: '01',
      title: 'Safe Triage & Body Map',
      desc: 'Screen out emergency red flags, pinpoint pain areas on front/back body diagrams, and attach temperature & severity.',
      icon: Activity,
    },
    {
      step: '02',
      title: 'See a Doctor Now or Book',
      desc: 'Join an on-demand queue with Singapore-registered GPs or schedule a 30-minute consultation slot.',
      icon: Stethoscope,
    },
    {
      step: '03',
      title: 'e-MC, Prescriptions & Delivery',
      desc: 'Receive structured clinical notes, printable Digital MC, medication delivery options, and itemized receipts.',
      icon: FileCheck2,
    },
  ];

  return (
    <div className="space-y-14 py-4">
      <section className="relative overflow-hidden rounded-3xl border border-teal-200/80 bg-gradient-to-br from-white via-[#F1FBFA] to-[#DCF4F1] p-8 text-slate-900 shadow-[0_14px_40px_-22px_rgba(15,160,152,0.26)] sm:p-12 lg:p-16">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-white/90 px-3.5 py-1.5 text-xs font-semibold text-teal-800 shadow-2xs">
              <ShieldCheck className="h-4 w-4 text-teal-600" />
              <span>Accessible Telehealth · Singapore Primary Care Clinic</span>
            </div>

            <h1 className="text-3xl font-bold tracking-tight text-slate-950 sm:text-5xl sm:leading-[1.12]">
              Consult a doctor online in minutes. Receive digital MC &amp; medication seamlessly.
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-slate-600">
              Complete pre-consultation triage, share your allergy profile safely, consult licensed
              doctors in real time, and locate nearby Singapore polyclinics when in-person care is
              needed.
            </p>

            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                to="/login"
                className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-teal-700"
              >
                <span>Start Consultation</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/login?role=doctor"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 hover:border-teal-300 hover:bg-teal-50/50"
              >
                <span>Doctor Portal</span>
              </Link>
              <Link
                to="/find-gp"
                className="inline-flex items-center gap-2 rounded-xl border border-teal-200 bg-white/70 px-5 py-3 text-sm font-medium text-teal-800 hover:bg-white"
              >
                <MapPin className="h-4 w-4" />
                <span>Find Nearest Polyclinic</span>
              </Link>
            </div>

            <div className="flex flex-wrap gap-x-6 gap-y-2 pt-2 text-xs font-medium text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-teal-600" />
                Avg. wait 4–7 mins
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Pill className="h-4 w-4 text-teal-600" />
                Same-day medication delivery
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Accessibility className="h-4 w-4 text-teal-600" />
                Large text &amp; voice input built-in
              </span>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-teal-100 bg-white/95 p-6 shadow-[0_8px_28px_-14px_rgba(12,61,110,0.16)]">
              <p className="text-xs font-bold tracking-wider text-teal-700 uppercase">
                Complete Online Clinic Flow
              </p>
              <ul className="mt-4 space-y-3.5 text-sm">
                {[
                  'Emergency red-flag screening before every consult',
                  'Drug allergy & chronic condition alerts for doctors',
                  'Front & back interactive symptom body map',
                  'Live chat with browser voice-to-text dictation',
                  'Printable Digital Medical Certificate (e-MC) & Receipt',
                  'Interactive Singapore polyclinic map (NHG & SingHealth)',
                ].map((line) => (
                  <li key={line} className="flex items-start gap-2.5 text-slate-700">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section className="space-y-6">
        <div className="max-w-2xl">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            How MediCo works
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Designed around clinical safety, clear documentation, and effortless accessibility.
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {steps.map((item, idx) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                style={{ animationDelay: `${idx * 70}ms` }}
                className="animate-step-enter card-interactive p-6"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="text-xs font-bold tracking-wider text-slate-400">
                    STEP {item.step}
                  </span>
                </div>
                <h3 className="mt-5 text-base font-bold text-slate-900">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      <section className="rounded-2xl border border-rose-200 bg-rose-50/70 p-6">
        <p className="text-sm font-semibold text-rose-900">
          Medical Emergency Disclaimer
        </p>
        <p className="mt-1 text-sm text-rose-800/90">
          MediCo is suitable for mild, non-emergency acute illnesses and routine primary care
          advice. If you experience chest pain, difficulty breathing, sudden weakness, severe
          bleeding, or loss of consciousness, call <strong>995</strong> or visit the nearest A&E
          immediately.
        </p>
      </section>
    </div>
  );
}
