import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertOctagon,
  ArrowLeft,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  Globe,
  MapPin,
  PhoneCall,
  Sparkles,
  Stethoscope,
} from 'lucide-react';
import { BodyMap, getBodyPartLabel } from '@/components/BodyMap';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { getDoctorIllustration } from '@/lib/illustrations';
import { aiClinicalProvider, type AiTriageSuggestion } from '@/services/aiProvider';
import { dataProvider } from '@/services/dataProvider';
import type {
  BodyPartId,
  DoctorProfile,
  SymptomDuration,
  SymptomReport,
  SymptomType,
} from '@/types/models';

const RED_FLAG_CHECKS = [
  'Severe chest pain, tightness, or pressure spreading to arm/jaw',
  'Difficulty breathing, blue lips, or severe shortness of breath at rest',
  'Sudden facial drooping, arm weakness, confusion, or slurred speech',
  'Uncontrolled bleeding, severe trauma, or loss of consciousness',
];

const SYMPTOM_OPTIONS: SymptomType[] = [
  'Pain',
  'Fever',
  'Cough',
  'Sore Throat',
  'Dizziness',
  'Nausea',
  'Numbness',
  'Pressure',
  'Burning',
  'Tightness',
  'Fatigue',
  'Rash',
];

const DURATION_OPTIONS: SymptomDuration[] = [
  'Less than 24 hours',
  '1–3 days',
  '4–7 days',
  'More than 1 week',
];

export function TriagePage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [flagged, setFlagged] = useState<string[]>([]);
  const [consentChecked, setConsentChecked] = useState(false);

  const [bodyParts, setBodyParts] = useState<BodyPartId[]>([]);
  const [symptoms, setSymptoms] = useState<SymptomType[]>([]);
  const [severity, setSeverity] = useState(4);
  const [duration, setDuration] = useState<SymptomDuration>('1–3 days');
  const [temperature, setTemperature] = useState('');
  const [notes, setNotes] = useState('');

  const [aiInput, setAiInput] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiSuggestion, setAiSuggestion] = useState<AiTriageSuggestion | null>(null);

  const [savedReport, setSavedReport] = useState<SymptomReport | null>(null);
  const [doctors, setDoctors] = useState<DoctorProfile[]>([]);
  const [specialtyFilter, setSpecialtyFilter] = useState('All');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    dataProvider
      .listDoctors()
      .then(setDoctors)
      .catch((err) => console.error('Failed to load doctors:', err));
  }, []);

  const hasEmergencyFlag = flagged.length > 0;

  const toggleFlag = (item: string) => {
    setFlagged((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
    );
  };

  const toggleBodyPart = (part: BodyPartId) => {
    setBodyParts((prev) =>
      prev.includes(part) ? prev.filter((x) => x !== part) : [...prev, part]
    );
  };

  const toggleSymptom = (symptom: SymptomType) => {
    setSymptoms((prev) =>
      prev.includes(symptom) ? prev.filter((x) => x !== symptom) : [...prev, symptom]
    );
  };

  const handleAiParse = async (sampleText?: string) => {
    const queryText = (sampleText ?? aiInput).trim();
    if (!queryText || aiLoading) return;
    if (sampleText) setAiInput(sampleText);

    setAiLoading(true);
    try {
      const suggestion = await aiClinicalProvider.parseTriageFromText(queryText);
      setAiSuggestion(suggestion);
      setBodyParts(suggestion.bodyParts);
      setSymptoms(suggestion.symptoms);
      setSeverity(suggestion.severity);
      setDuration(suggestion.duration);
      if (suggestion.temperatureC) {
        setTemperature(String(suggestion.temperatureC));
      }
      setNotes((prev) => (prev.trim() ? prev : queryText));
      if (suggestion.redFlagDetected) {
        toast('Emergency red-flag keywords detected — please review urgent warning.', 'error');
      } else {
        toast('AI auto-filled your body map & symptom fields. Please verify below.', 'success');
      }
    } catch {
      toast('Unable to parse symptoms right now. Please select manually below.', 'error');
    } finally {
      setAiLoading(false);
    }
  };

  const handleSaveIntake = async () => {
    if (!user || submitting) return;
    if (bodyParts.length === 0 || symptoms.length === 0) {
      toast('Please select at least one body area and one symptom.', 'error');
      return;
    }

    const parsedTemp = temperature.trim() ? Number(temperature) : undefined;
    if (parsedTemp !== undefined && (Number.isNaN(parsedTemp) || parsedTemp < 34 || parsedTemp > 43)) {
      toast('Please enter a valid body temperature between 34.0 and 43.0 °C.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const report = await dataProvider.submitSymptomReport({
        patientId: user.uid,
        bodyParts,
        symptoms,
        severity,
        duration,
        temperatureC: parsedTemp,
        notes,
        redFlagCleared: true,
      });
      setSavedReport(report);
      setStep(3);
    } catch {
      toast('Unable to save symptom report. Please try again.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleJoinQueue = async (doctor: DoctorProfile) => {
    if (!user || submitting) return;
    setSubmitting(true);
    try {
      const consultation = await dataProvider.createConsultation(user, doctor, {
        symptomReport: savedReport ?? undefined,
      });
      toast(`Joined live queue for ${doctor.name}`, 'success');
      navigate(`/chat/${consultation.id}`);
    } catch {
      toast('Unable to join doctor queue right now.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const specialties = ['All', ...Array.from(new Set(doctors.map((d) => d.specialty)))];
  const filteredDoctors =
    specialtyFilter === 'All'
      ? doctors
      : doctors.filter((d) => d.specialty === specialtyFilter);

  return (
    <div className="w-full space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-wider text-teal-700 uppercase">
            Pre-Consultation Intake
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">
            Start a Safe Teleconsultation
          </h1>
        </div>

        <ol className="flex items-center gap-2 text-xs font-semibold">
          {[
            { num: 1, label: 'Emergency Check' },
            { num: 2, label: 'Body Map & Symptoms' },
            { num: 3, label: 'Choose Doctor' },
          ].map((s) => (
            <li
              key={s.num}
              className={`rounded-full px-3 py-1 ${
                step === s.num
                  ? 'bg-teal-600 text-white'
                  : step > s.num
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-slate-200/80 text-slate-500'
              }`}
            >
              {s.num}. {s.label}
            </li>
          ))}
        </ol>
      </div>

      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
        <div
          className="h-full rounded-full bg-teal-600 transition-all duration-300 ease-out"
          style={{ width: `${(step / 3) * 100}%` }}
        />
      </div>

      {step === 1 && (
        <section key="step-1" className="animate-step-enter card-surface space-y-6 p-6 sm:p-8">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-700">
              <AlertOctagon className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Step 1 · Emergency Red-Flag Screening
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Before joining an online clinic queue, check if you are experiencing any of the
                following urgent symptoms right now.
              </p>
            </div>
          </div>

          <div className="space-y-2.5">
            {RED_FLAG_CHECKS.map((item) => {
              const checked = flagged.includes(item);
              return (
                <label
                  key={item}
                  className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 text-sm transition-colors ${
                    checked
                      ? 'border-rose-400 bg-rose-50 font-medium text-rose-950'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleFlag(item)}
                    className="mt-0.5 h-4 w-4 accent-rose-600"
                  />
                  <span>{item}</span>
                </label>
              );
            })}
          </div>

          {hasEmergencyFlag ? (
            <div className="rounded-2xl border-2 border-rose-500 bg-rose-50 p-6">
              <h3 className="flex items-center gap-2 text-base font-bold text-rose-900">
                <PhoneCall className="h-5 w-5 text-rose-600" />
                <span>Immediate Emergency Care Required — Call 995</span>
              </h3>
              <p className="mt-2 text-sm text-rose-900/90">
                Based on your selection, online teleconsultation is <strong>not safe</strong> for
                your symptoms. Please call <strong>995 (SCDF Emergency Ambulance)</strong> or go to
                the nearest hospital A&E immediately.
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                <Link
                  to="/find-gp"
                  className="inline-flex items-center gap-2 rounded-xl bg-rose-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-rose-800"
                >
                  <MapPin className="h-4 w-4" />
                  <span>View Nearby Polyclinics / Clinics</span>
                </Link>
              </div>
            </div>
          ) : (
            <div className="space-y-4 border-t border-slate-200 pt-5">
              <label className="flex cursor-pointer items-start gap-3 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={consentChecked}
                  onChange={(e) => setConsentChecked(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-teal-600"
                />
                <span>
                  I confirm none of the emergency symptoms above apply to me, and I consent to a
                  remote primary-care teleconsultation.
                </span>
              </label>

              <button
                type="button"
                disabled={!consentChecked}
                onClick={() => setStep(2)}
                className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-6 py-3 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-40"
              >
                <span>Continue to Symptom Body Map</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </section>
      )}

      {step === 2 && (
        <div key="step-2" className="animate-step-enter space-y-5">
          <section className="rounded-2xl border border-teal-200 bg-gradient-to-r from-teal-50/90 via-white to-teal-50/60 p-5 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-teal-600 text-white">
                  <Sparkles className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    AI Smart Intake Helper
                  </h2>
                  <p className="text-xs text-slate-600">
                    Describe how you feel in one sentence — AI will pre-fill the body map and
                    symptom checklist for you.
                  </p>
                </div>
              </div>
              <span className="rounded-full border border-teal-200 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-teal-800">
                {aiSuggestion?.source === 'gemini' ? 'Gemini AI' : 'Local Clinical AI'}
              </span>
            </div>

            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                value={aiInput}
                onChange={(e) => setAiInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAiParse();
                  }
                }}
                placeholder="e.g. Dry cough and sore throat for 2 days, 37.8°C, mild fatigue..."
                className="flex-1 rounded-xl border border-teal-200 bg-white px-3.5 py-2.5 text-sm focus:border-teal-600 focus:outline-none"
              />
              <button
                type="button"
                disabled={aiLoading || !aiInput.trim()}
                onClick={() => handleAiParse()}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-40"
              >
                <Sparkles className="h-4 w-4" />
                <span>{aiLoading ? 'Analyzing...' : 'Auto-Fill'}</span>
              </button>
            </div>

            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {[
                'Sore throat and dry cough for 2 days, 37.8°C, mild fatigue',
                'Stomach cramping and nausea since last night, severity 6/10',
                'Throbbing headache and dizziness today from screen strain',
              ].map((example) => (
                <button
                  key={example}
                  type="button"
                  onClick={() => handleAiParse(example)}
                  className="rounded-full border border-teal-200/80 bg-white px-2.5 py-1 text-[11px] font-medium text-teal-800 hover:bg-teal-50"
                >
                  Try: &ldquo;{example.slice(0, 38)}…&rdquo;
                </button>
              ))}
            </div>

            {aiSuggestion && (
              <div className="animate-step-enter mt-3 space-y-2.5">
                {aiSuggestion.redFlagDetected && (
                  <div className="rounded-xl border border-rose-300 bg-rose-50 p-3 text-xs font-semibold text-rose-900">
                    Emergency Warning: {aiSuggestion.redFlagReason} Please call 995 or visit A&amp;E
                    immediately instead of using teleconsultation.
                  </div>
                )}
                <div className="rounded-xl border border-teal-100 bg-white/90 p-3 text-xs text-slate-700">
                  <p className="font-semibold text-teal-900">{aiSuggestion.triageSummary}</p>
                  <p className="mt-2 font-medium text-slate-500">
                    Helpful details to mention to your doctor:
                  </p>
                  <ul className="mt-1 space-y-1 text-slate-600">
                    {aiSuggestion.followUpQuestions.map((q) => (
                      <li key={q}>• {q}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </section>

        <section className="card-surface grid gap-8 p-6 sm:p-8 lg:grid-cols-12">
          <div className="flex flex-col items-center rounded-2xl bg-slate-50 p-6 lg:col-span-5">
            <BodyMap selected={bodyParts} onToggle={toggleBodyPart} />
            <div className="mt-4 flex flex-wrap justify-center gap-1.5">
              {bodyParts.length === 0 ? (
                <span className="text-xs text-slate-500">Select one or more affected areas</span>
              ) : (
                bodyParts.map((part) => (
                  <span
                    key={part}
                    className="rounded-full bg-teal-100 px-2.5 py-0.5 text-xs font-semibold text-teal-800"
                  >
                    {getBodyPartLabel(part)}
                  </span>
                ))
              )}
            </div>
          </div>

          <div className="space-y-6 lg:col-span-7">
            <div>
              <h2 className="text-base font-bold text-slate-900">What are you experiencing?</h2>
              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
                {SYMPTOM_OPTIONS.map((symptom) => {
                  const active = symptoms.includes(symptom);
                  return (
                    <button
                      key={symptom}
                      type="button"
                      onClick={() => toggleSymptom(symptom)}
                      className={`rounded-xl border px-3 py-2 text-left text-xs font-semibold transition-colors ${
                        active
                          ? 'border-teal-600 bg-teal-50 text-teal-900'
                          : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {symptom}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <div className="flex items-center justify-between text-sm font-medium text-slate-700">
                  <label htmlFor="severity-range">Discomfort Severity</label>
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                      severity >= 7
                        ? 'bg-rose-100 text-rose-800'
                        : severity >= 4
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-emerald-100 text-emerald-800'
                    }`}
                  >
                    {severity} / 10
                  </span>
                </div>
                <input
                  id="severity-range"
                  type="range"
                  min={1}
                  max={10}
                  value={severity}
                  onChange={(e) => setSeverity(Number(e.target.value))}
                  className="mt-2 w-full accent-teal-600"
                />
              </div>

              <div>
                <label htmlFor="temp-input" className="block text-sm font-medium text-slate-700">
                  Temperature °C (Optional)
                </label>
                <input
                  id="temp-input"
                  type="number"
                  step="0.1"
                  min={34}
                  max={43}
                  value={temperature}
                  onChange={(e) => setTemperature(e.target.value)}
                  placeholder="e.g. 37.6"
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <span className="block text-sm font-medium text-slate-700">How long?</span>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {DURATION_OPTIONS.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setDuration(opt)}
                    className={`rounded-xl border px-3 py-2 text-xs font-medium ${
                      duration === opt
                        ? 'border-teal-600 bg-teal-50 text-teal-900'
                        : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="intake-notes" className="block text-sm font-medium text-slate-700">
                Additional Clinical Notes
              </label>
              <textarea
                id="intake-notes"
                rows={3}
                maxLength={500}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Medications taken today, ART result, triggers..."
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-teal-600 focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Back</span>
              </button>
              <button
                type="button"
                disabled={submitting || Boolean(aiSuggestion?.redFlagDetected)}
                onClick={handleSaveIntake}
                className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-50"
              >
                <span>{submitting ? 'Saving Intake...' : 'Next: Select Doctor'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </section>
        </div>
      )}

      {step === 3 && (
        <section key="step-3" className="animate-step-enter space-y-5">
          {savedReport && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 px-5 py-3.5 text-xs text-emerald-900">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                <span>
                  <strong>Intake ready:</strong> {savedReport.symptoms.join(', ')} · Severity{' '}
                  {savedReport.severity}/10 · {savedReport.duration}
                </span>
              </div>
              <Link
                to={`/appointments?reportId=${savedReport.id}`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-white px-3 py-1.5 font-semibold text-emerald-900 hover:bg-emerald-50"
              >
                <Calendar className="h-3.5 w-3.5" />
                <span>Prefer to Schedule Later?</span>
              </Link>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            {specialties.map((spec) => (
              <button
                key={spec}
                type="button"
                onClick={() => setSpecialtyFilter(spec)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                  specialtyFilter === spec
                    ? 'bg-slate-900 text-white'
                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {spec}
              </button>
            ))}
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {filteredDoctors.map((doctor, idx) => (
              <div
                key={doctor.uid}
                style={{ animationDelay: `${idx * 60}ms` }}
                className="animate-step-enter card-interactive flex flex-col justify-between p-6"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        doctor.available
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      <span className="relative flex h-2 w-2">
                        {doctor.available && (
                          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                        )}
                        <span
                          className={`relative inline-flex h-2 w-2 rounded-full ${
                            doctor.available ? 'bg-emerald-500' : 'bg-slate-400'
                          }`}
                        />
                      </span>
                      {doctor.available ? 'Online Now' : 'Busy'}
                    </span>
                    <span className="text-sm font-bold text-slate-900">
                      SGD {doctor.consultationFee}
                    </span>
                  </div>

                  <div className="mt-3 flex items-center gap-3">
                    <div className="flex h-16 w-16 shrink-0 items-end justify-center overflow-hidden rounded-2xl border border-teal-100 bg-teal-50/70 pt-1">
                      <img
                        src={getDoctorIllustration(doctor.uid, doctor.name)}
                        alt={doctor.name}
                        className="h-15 w-auto object-contain"
                      />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-slate-900">{doctor.name}</h3>
                      <p className="text-xs font-medium text-teal-700">{doctor.specialty}</p>
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        MCR: {doctor.licenseNo} · {doctor.yearsExperience} yrs exp
                      </p>
                    </div>
                  </div>
                  <p className="mt-3 text-xs leading-relaxed text-slate-600">{doctor.bio}</p>

                  <div className="mt-4 space-y-1.5 text-xs text-slate-500">
                    <p className="flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 text-teal-600" />
                      <span>Est. wait: ~{doctor.estimatedWaitMins} mins</span>
                    </p>
                    <p className="flex items-center gap-1.5">
                      <Globe className="h-3.5 w-3.5 text-teal-600" />
                      <span>{doctor.languages.join(', ')}</span>
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!doctor.available || submitting}
                  onClick={() => handleJoinQueue(doctor)}
                  className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-40"
                >
                  <Stethoscope className="h-4 w-4" />
                  <span>Join Live Queue</span>
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
