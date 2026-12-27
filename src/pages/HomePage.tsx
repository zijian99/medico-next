import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import {
  Accessibility,
  Activity,
  ArrowRight,
  Brain,
  CheckCircle2,
  ChevronDown,
  Clock,
  FileCheck2,
  Globe,
  HeartPulse,
  MapPin,
  Pill,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Thermometer,
  Truck,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { ILLUSTRATIONS } from '@/lib/illustrations';

const CLINIC_METRICS = [
  { value: '4–7 mins', label: 'Average live doctor wait' },
  { value: 'SGD 25', label: 'Transparent consult fee from' },
  { value: '18 Clinics', label: 'NHG & SingHealth polyclinics mapped' },
  { value: '100% Digital', label: 'Printable e-MC, Rx & receipts' },
];

const CONDITIONS_TREATED = [
  {
    icon: Thermometer,
    title: 'Fever, Cough & Flu',
    items: 'Sore throat, dry or wet cough, mild fever, nasal congestion, viral URTI',
  },
  {
    icon: Activity,
    title: 'Stomach & Digestive',
    items: 'Mild gastroenteritis, nausea, acid reflux, bloating, gastric discomfort',
  },
  {
    icon: Brain,
    title: 'Headache & Fatigue',
    items: 'Tension headaches, screen-related eye strain, dizziness, mild body aches',
  },
  {
    icon: Sparkles,
    title: 'Skin & Allergies',
    items: 'Allergic rhinitis flares, mild rashes, itchiness, hives, antihistamine reviews',
  },
  {
    icon: HeartPulse,
    title: 'Routine Follow-Ups',
    items: 'Medication reviews, symptom tracking, post-visit care check-ins',
  },
  {
    icon: FileCheck2,
    title: 'e-MC & Escalation',
    items: 'Clinically indicated Digital MCs and direct referral to nearby Singapore GPs',
  },
];

const FEATURED_DOCTORS = [
  {
    name: 'Dr. Evelyn Tan',
    specialty: 'Family Medicine & General Practice',
    mcr: 'MCR-18492A',
    exp: '11 yrs exp',
    languages: 'English · Mandarin',
    fee: 'SGD 25',
    avatar: ILLUSTRATIONS.docEvelyn,
    bio: 'Experienced in acute respiratory care, dermatology, and accessible teleconsultations.',
  },
  {
    name: 'Dr. Marcus Lim',
    specialty: 'Internal Medicine & Chronic Care',
    mcr: 'MCR-21904C',
    exp: '9 yrs exp',
    languages: 'English · Mandarin · Hokkien',
    fee: 'SGD 32',
    avatar: ILLUSTRATIONS.docMarcus,
    bio: 'Focuses on migraines, gastric complaints, hypertension reviews, and preventive care.',
  },
  {
    name: 'Dr. Chloe Ng',
    specialty: 'Family & Accessibility Care',
    mcr: 'MCR-24118F',
    exp: '8 yrs exp',
    languages: 'English · Mandarin · Cantonese',
    fee: 'SGD 25',
    avatar: ILLUSTRATIONS.docChloe,
    bio: 'Dedicated to patient-friendly primary care, senior consultations, and allergy management.',
  },
];

const FAQS = [
  {
    q: 'Are MediCo Digital Medical Certificates (e-MC) printable for employers and schools?',
    a: 'Yes. Whenever a doctor determines medical leave is clinically appropriate, a signed Digital MC with a unique certificate number, MCR registration, and rest dates is published to your Health Records with one-click Print / Save as PDF support.',
  },
  {
    q: 'How does MediCo keep prescriptions safe if I have drug allergies?',
    a: 'Your allergies (such as Penicillin or NSAIDs) are pinned in red at the top of the doctor’s clinical workbench and automatically cross-checked against our formulary before any prescription can be published.',
  },
  {
    q: 'How does the built-in AI assistant help without replacing the doctor?',
    a: 'AI helps patients turn a plain sentence into a structured body map and translates post-visit medical jargon into an easy daily schedule. On the doctor side, AI drafts editable SOAP notes only — every diagnosis, prescription, and e-MC requires physician review and approval.',
  },
  {
    q: 'Can elderly or accessibility-focused patients use MediCo easily?',
    a: 'Yes. The top bar includes an always-available A11y panel for Large / Extra-Large text, High Contrast mode, and Reduced Motion, while the consultation room supports browser voice-to-text dictation.',
  },
  {
    q: 'What if my doctor advises an in-person examination?',
    a: 'Your consultation summary will include a direct referral button to our interactive Singapore Polyclinic Map covering all 18 NHG and SingHealth polyclinics ranked by distance from your GPS or 6-digit postal code.',
  },
];

export function HomePage() {
  const { user, loading } = useAuth();
  const [openFaq, setOpenFaq] = useState<number | null>(0);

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
      desc: 'Screen out emergency red flags, describe symptoms in one sentence with AI auto-fill, or pinpoint areas on the front/back body diagram.',
      icon: Activity,
    },
    {
      step: '02',
      title: 'See a Doctor Now or Book',
      desc: 'Join an on-demand queue with Singapore-registered doctors or schedule a 30-minute consultation slot at your preferred time.',
      icon: Stethoscope,
    },
    {
      step: '03',
      title: 'e-MC, Prescriptions & Delivery',
      desc: 'Receive structured clinical notes, plain-language medication schedules, printable Digital MC, and same-day medication delivery.',
      icon: FileCheck2,
    },
  ];

  return (
    <div className="space-y-14 py-2">
      {/* Hero */}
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

            <p className="max-w-2xl text-base leading-relaxed text-slate-600">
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
            <div className="relative flex flex-col items-center">
              <div className="relative flex w-full items-center justify-center rounded-3xl border border-teal-100/90 bg-white/80 p-5 shadow-[0_12px_32px_-16px_rgba(15,160,152,0.28)] backdrop-blur-sm">
                <img
                  src={ILLUSTRATIONS.heroDoctor}
                  alt="MediCo chibi clinic doctor holding digital tablet"
                  className="h-72 w-auto object-contain drop-shadow-[0_10px_18px_rgba(15,160,152,0.18)] transition-transform duration-300 hover:scale-[1.03] sm:h-80"
                />
              </div>

              <div className="-mt-6 z-10 w-[94%] rounded-2xl border border-teal-100 bg-white/95 p-5 shadow-[0_10px_28px_-14px_rgba(15,23,42,0.14)]">
                <p className="text-[11px] font-bold tracking-wider text-teal-700 uppercase">
                  Complete Online Clinic Flow
                </p>
                <div className="mt-3 grid gap-2 text-xs text-slate-700 sm:grid-cols-2">
                  {[
                    '995 Red-flag safety check',
                    'AI symptom body map',
                    'Allergy conflict guard',
                    'Printable e-MC & delivery',
                  ].map((line) => (
                    <span key={line} className="flex items-center gap-1.5 font-medium">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-teal-600" />
                      <span>{line}</span>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Clinic Metrics Strip */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {CLINIC_METRICS.map((m) => (
          <div key={m.label} className="card-surface px-6 py-5">
            <p className="text-2xl font-bold tracking-tight text-teal-700">{m.value}</p>
            <p className="mt-1 text-sm text-slate-600">{m.label}</p>
          </div>
        ))}
      </section>

      {/* 3-Step Flow */}
      <section className="space-y-6">
        <div className="max-w-2xl">
          <p className="text-xs font-bold tracking-wider text-teal-700 uppercase">
            Seamless Care Journey
          </p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            How MediCo works
          </h2>
          <p className="mt-1.5 text-sm text-slate-600">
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

      {/* Conditions We Treat */}
      <section className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-xs font-bold tracking-wider text-teal-700 uppercase">
              Primary Care Scope
            </p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Conditions commonly treated online
            </h2>
          </div>
          <Link
            to="/about"
            className="text-sm font-semibold text-teal-700 hover:underline"
          >
            Read full clinical scope →
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {CONDITIONS_TREATED.map((c) => {
            const Icon = c.icon;
            return (
              <div key={c.title} className="card-interactive p-6">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-bold text-slate-900">{c.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{c.items}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Meet Our On-Duty Doctors */}
      <section className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-xs font-bold tracking-wider text-teal-700 uppercase">
              Singapore-Registered Clinicians
            </p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Meet our on-duty medical team
            </h2>
          </div>
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-700 hover:underline"
          >
            <span>Book or join live queue</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {FEATURED_DOCTORS.map((doc) => (
            <div key={doc.mcr} className="card-interactive flex flex-col justify-between overflow-hidden">
              <div className="relative flex h-56 items-end justify-center bg-gradient-to-b from-teal-50/90 via-[#F2FBFA] to-white px-4 pt-4">
                <span className="absolute top-4 left-4 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-emerald-700 shadow-2xs">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  Available
                </span>
                <span className="absolute top-4 right-4 rounded-full bg-white/95 px-3 py-1 text-xs font-bold text-slate-900 shadow-2xs">
                  {doc.fee}
                </span>
                <img
                  src={doc.avatar}
                  alt={doc.name}
                  className="h-48 w-auto object-contain drop-shadow-sm transition-transform duration-300 hover:scale-105"
                />
              </div>

              <div className="flex flex-1 flex-col justify-between p-6 pt-4">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">{doc.name}</h3>
                  <p className="text-xs font-semibold text-teal-700">{doc.specialty}</p>
                  <p className="mt-1 text-xs text-slate-400">
                    {doc.mcr} · {doc.exp}
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-slate-600">{doc.bio}</p>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1.5">
                    <Globe className="h-3.5 w-3.5 text-teal-600" />
                    {doc.languages}
                  </span>
                  <Link
                    to="/login"
                    className="font-semibold text-teal-700 hover:underline"
                  >
                    Consult →
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Transparent Pricing & Fulfillment */}
      <section className="grid gap-6 lg:grid-cols-2">
        <div className="card-surface flex flex-col justify-between p-8">
          <div>
            <span className="inline-block rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-800">
              Transparent Consultation Pricing
            </span>
            <h2 className="mt-4 text-2xl font-bold text-slate-900">
              SGD 25 – 32 <span className="text-sm font-normal text-slate-500">/ session</span>
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Flat primary-care consultation fee with zero hidden platform surcharges.
            </p>
            <ul className="mt-5 space-y-2.5 text-sm text-slate-700">
              {[
                'Pre-consultation red-flag screening & AI-assisted symptom intake',
                'Live 1-to-1 doctor chat with voice-to-text support',
                'Structured clinical summary & plain-language care guide',
                'Printable Digital Medical Certificate (e-MC) when indicated',
              ].map((line) => (
                <li key={line} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>
          <Link
            to="/register"
            className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 py-3 text-sm font-semibold text-white hover:bg-teal-700"
          >
            <span>Create Free Patient Account</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="card-surface flex flex-col justify-between p-8">
          <div>
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
              <div>
                <span className="inline-block rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-800">
                  Medication Fulfillment
                </span>
                <h2 className="mt-4 text-2xl font-bold text-slate-900">
                  SGD 8 Delivery{' '}
                  <span className="text-sm font-normal text-slate-500">or Free Pickup</span>
                </h2>
                <p className="mt-2 max-w-md text-sm text-slate-600">
                  Every prescription is allergy-checked before dispensing and billed transparently
                  with an itemized receipt.
                </p>
              </div>
              <div className="shrink-0 overflow-hidden rounded-2xl border border-teal-100 bg-teal-50/50 p-1.5">
                <img
                  src={ILLUSTRATIONS.careDelivery}
                  alt="MediCo chibi medication delivery mascot"
                  className="h-28 w-28 rounded-xl object-cover"
                />
              </div>
            </div>
            <div className="mt-5 space-y-3">
              <div className="flex items-start gap-3 rounded-2xl bg-slate-50 p-4">
                <Truck className="mt-0.5 h-5 w-5 shrink-0 text-teal-600" />
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    Same-Day Doorstep Delivery (3–4 hours)
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600">
                    Islandwide Singapore courier directly to your home or office postal code.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3 rounded-2xl bg-slate-50 p-4">
                <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-teal-600" />
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    Partner Clinic Self-Pickup &amp; Polyclinic Locator
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600">
                    Free self-collection or instant directions to the nearest NHG / SingHealth
                    polyclinic.
                  </p>
                </div>
              </div>
            </div>
          </div>
          <Link
            to="/find-gp"
            className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 hover:border-teal-300 hover:bg-teal-50/40"
          >
            <MapPin className="h-4 w-4 text-teal-700" />
            <span>Explore Singapore Polyclinic Map</span>
          </Link>
        </div>
      </section>

      {/* FAQ Accordion */}
      <section className="space-y-5">
        <div>
          <p className="text-xs font-bold tracking-wider text-teal-700 uppercase">
            Common Questions
          </p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Frequently Asked Questions
          </h2>
        </div>

        <div className="divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white">
          {FAQS.map((faq, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={faq.q}>
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left text-sm font-bold text-slate-900 hover:bg-slate-50"
                >
                  <span>{faq.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-slate-500 transition-transform duration-200 ${
                      isOpen ? 'rotate-180 text-teal-700' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="animate-step-enter px-6 pb-5 text-sm leading-relaxed text-slate-600">
                    {faq.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Emergency Disclaimer */}
      <section className="flex items-start gap-3.5 rounded-2xl border border-rose-200 bg-rose-50/75 p-6">
        <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
        <div>
          <p className="text-sm font-bold text-rose-900">Medical Emergency Disclaimer</p>
          <p className="mt-1 text-sm text-rose-800/90">
            MediCo is designed for mild, non-emergency acute illnesses and routine primary care
            advice. If you experience chest pain, difficulty breathing, sudden weakness, severe
            bleeding, or loss of consciousness, call <strong>995</strong> or visit the nearest A&amp;E
            immediately.
          </p>
        </div>
      </section>
    </div>
  );
}
