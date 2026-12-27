import { AlertTriangle, CheckCircle2, ShieldCheck } from 'lucide-react';

export function AboutPage() {
  const suitableFor = [
    'Common cold, cough, mild fever, sore throat',
    'Tension headache, mild gastric discomfort, nausea',
    'Minor skin rashes, allergic rhinitis, eye strain',
    'Routine medication reviews and follow-up clinical advice',
  ];

  const notSuitableFor = [
    'Chest pain, severe shortness of breath, or suspected stroke',
    'Major trauma, uncontrolled bleeding, or head injury',
    'Severe abdominal pain or high persistent fever in infants',
    'Controlled substance prescriptions requiring physical exam',
  ];

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <section className="card-surface p-8">
        <div className="inline-flex items-center gap-2 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800">
          <ShieldCheck className="h-4 w-4" />
          <span>Clinical Governance & Scope</span>
        </div>
        <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-900">
          About MediCo Online Clinic
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-600">
          MediCo is an accessible remote primary-care web application designed for patients and
          clinicians in Singapore. Every consultation begins with structured red-flag screening,
          medical allergy verification, and an accessible symptom body map so doctors have clear
          clinical context before advising treatment.
        </p>
      </section>

      <div className="grid gap-5 md:grid-cols-2">
        <section className="card-surface p-6">
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
            <span>Suitable for Teleconsultation</span>
          </h2>
          <ul className="mt-4 space-y-2.5 text-sm text-slate-600">
            {suitableFor.map((item) => (
              <li key={item} className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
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
              <li key={item} className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-500" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
