export function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <h1 className="text-2xl font-bold text-slate-900">About MediCo</h1>
        <p className="mt-4 text-sm leading-relaxed text-slate-600">
          MediCo is a remote medical consultation web application designed to connect patients
          with healthcare providers for non-emergency consultations. Patients can log their
          symptoms via an accessible body diagram, consult doctors in real time, and locate nearby
          polyclinics across Singapore.
        </p>
        <p className="mt-3 text-sm leading-relaxed text-slate-600">
          Note: MediCo is intended for low-severity illnesses and does not replace emergency or
          in-person physical medical care when advised by a healthcare professional.
        </p>
      </div>
    </div>
  );
}
