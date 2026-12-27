import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertOctagon,
  ArrowLeft,
  CheckCircle2,
  ClipboardList,
  FileCheck2,
  Pill,
  Plus,
  Send,
  ShieldAlert,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { BodyMap, getBodyPartLabel } from '@/components/BodyMap';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import {
  aiClinicalProvider,
  type AiDoctorBrief,
} from '@/services/aiProvider';
import { dataProvider } from '@/services/dataProvider';
import type { ChatMessage, Consultation, PrescriptionItem } from '@/types/models';

const QUICK_DOCTOR_PHRASES = [
  'Have you recorded any fever above 38.0°C?',
  'Any shortness of breath or chest discomfort?',
  'Confirmed your allergy profile before prescribing.',
  'Please seek in-person review if symptoms worsen after 48 hours.',
];

const COMMON_MEDS: Array<Omit<PrescriptionItem, 'id'>> = [
  {
    name: 'Paracetamol 500mg Tablet',
    dosage: '2 tablets (1000mg)',
    frequency: 'Every 6 hours PRN (max 8 tabs/day)',
    duration: '5 days',
    instructions: 'Take after food for fever or pain.',
    price: 6,
  },
  {
    name: 'Dextromethorphan Cough Syrup',
    dosage: '10ml',
    frequency: '3 times daily after food',
    duration: '5 days',
    instructions: 'For dry cough relief. May cause mild drowsiness.',
    price: 10,
  },
  {
    name: 'Cetirizine 10mg Tablet',
    dosage: '1 tablet',
    frequency: 'Once daily at night',
    duration: '7 days',
    instructions: 'For allergic rhinitis or itch.',
    price: 8,
  },
  {
    name: 'Oral Rehydration Salts (ORS)',
    dosage: '1 sachet in 200ml water',
    frequency: 'After each loose stool',
    duration: '3 days',
    instructions: 'Sip slowly to stay hydrated.',
    price: 5,
  },
  {
    name: 'Amoxicillin 500mg Capsule',
    dosage: '1 capsule',
    frequency: '3 times daily for bacterial infection',
    duration: '5 days',
    instructions: 'Complete full course (Penicillin class — allergy-checked).',
    price: 14,
  },
  {
    name: 'Ibuprofen 400mg Tablet',
    dosage: '1 tablet',
    frequency: 'Every 8 hours after food PRN',
    duration: '5 days',
    instructions: 'NSAID anti-inflammatory (allergy-checked).',
    price: 8,
  },
];

function addDaysIso(startIso: string, days: number): string {
  const date = new Date(startIso);
  date.setDate(date.getDate() + Math.max(0, days - 1));
  return date.toISOString().slice(0, 10);
}

export function DoctorWorkbenchPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [queue, setQueue] = useState<Consultation[]>([]);
  const [consultation, setConsultation] = useState<Consultation | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [rightTab, setRightTab] = useState<'chart' | 'clinical'>('chart');

  // Clinical documentation state
  const [diagnosis, setDiagnosis] = useState('');
  const [subjective, setSubjective] = useState('');
  const [objective, setObjective] = useState('Alert and coherent via teleconsultation; red flags absent.');
  const [assessment, setAssessment] = useState('');
  const [plan, setPlan] = useState('');
  const [followUpAdvice, setFollowUpAdvice] = useState(
    'Hydrate well, monitor temperature, and visit a polyclinic/A&E if symptoms worsen or fail to improve in 48–72 hours.'
  );
  const [referPhysical, setReferPhysical] = useState(false);

  const [prescriptions, setPrescriptions] = useState<PrescriptionItem[]>([]);
  const [medName, setMedName] = useState('');
  const [medDosage, setMedDosage] = useState('');
  const [medFreq, setMedFreq] = useState('');
  const [medDuration, setMedDuration] = useState('5 days');
  const [medPrice, setMedPrice] = useState('10');

  const [issueMc, setIssueMc] = useState(true);
  const [mcStartDate, setMcStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [mcDays, setMcDays] = useState(2);
  const [mcRemarks, setMcRemarks] = useState('Unfit for duty / school. Advised rest and recovery.');
  const [publishing, setPublishing] = useState(false);

  const [aiBrief, setAiBrief] = useState<AiDoctorBrief | null>(null);
  const [draftingSoap, setDraftingSoap] = useState(false);
  const [isAiDraft, setIsAiDraft] = useState(false);

  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!user) return;
    dataProvider
      .listConsultationsForDoctor(user.uid)
      .then(setQueue)
      .catch((err) => console.error('Failed to load doctor queue:', err));
  }, [user, id]);

  useEffect(() => {
    if (!id) return;
    const unsubConsult = dataProvider.subscribeConsultation(id, (next) => {
      setConsultation(next);
      if (next?.symptomReport && !subjective) {
        setSubjective(
          `Presenting with ${next.symptomReport.symptoms.join(', ')} (${next.symptomReport.duration}, severity ${next.symptomReport.severity}/10). ${next.symptomReport.notes}`
        );
      }
    });
    const unsubMsgs = dataProvider.subscribeMessages(id, setMessages);
    return () => {
      unsubConsult();
      unsubMsgs();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  useEffect(() => {
    if (!consultation) return;
    let active = true;
    aiClinicalProvider
      .generateDoctorBrief(consultation, messages)
      .then((brief) => {
        if (active) setAiBrief(brief);
      })
      .catch((err) => console.error('Failed to generate doctor AI brief:', err));
    return () => {
      active = false;
    };
  }, [consultation, messages.length]);

  const handleDraftSoapWithAi = async () => {
    if (!consultation || draftingSoap) return;
    setDraftingSoap(true);
    try {
      const draftNote = await aiClinicalProvider.draftSoapNotes(consultation, messages);
      setDiagnosis(draftNote.diagnosis);
      setSubjective(draftNote.subjective);
      setObjective(draftNote.objective);
      setAssessment(draftNote.assessment);
      setPlan(draftNote.plan);
      setFollowUpAdvice(draftNote.followUpAdvice);
      setReferPhysical(draftNote.referToPhysicalClinic);
      setIsAiDraft(true);
      toast('AI SOAP draft populated. Please review carefully before publishing.', 'success');
    } catch {
      toast('Unable to draft SOAP notes right now.', 'error');
    } finally {
      setDraftingSoap(false);
    }
  };

  const handleSend = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !consultation || !draft.trim()) return;
    const text = draft.trim();
    setDraft('');
    try {
      await dataProvider.sendMessage(
        consultation.id,
        { id: user.uid, name: user.username, role: 'doctor' },
        text
      );
    } catch {
      toast('Failed to send message.', 'error');
    }
  };

  const addQuickMed = (med: Omit<PrescriptionItem, 'id'>) => {
    setPrescriptions((prev) => [...prev, { ...med, id: crypto.randomUUID() }]);
  };

  const addCustomMed = () => {
    if (!medName.trim() || !medDosage.trim() || !medFreq.trim()) {
      toast('Enter medication name, dosage, and frequency.', 'error');
      return;
    }
    const priceNum = Math.max(0, Number(medPrice) || 0);
    setPrescriptions((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        name: medName.trim(),
        dosage: medDosage.trim(),
        frequency: medFreq.trim(),
        duration: medDuration.trim() || '5 days',
        instructions: 'Take as directed by physician.',
        price: priceNum,
      },
    ]);
    setMedName('');
    setMedDosage('');
    setMedFreq('');
  };

  const handleCompleteConsultation = async (e: FormEvent) => {
    e.preventDefault();
    if (!consultation || publishing) return;
    if (!diagnosis.trim()) {
      toast('Please enter a primary diagnosis before completing.', 'error');
      return;
    }
    const conflicts = aiClinicalProvider.checkAllergyConflicts(
      consultation.patientMedicalProfile?.allergies ?? [],
      prescriptions
    );
    if (conflicts.length > 0) {
      toast(
        `Blocked: ${conflicts[0].medicationName} conflicts with patient allergy (${conflicts[0].matchedAllergy}). Remove it before publishing.`,
        'error'
      );
      return;
    }

    setPublishing(true);
    try {
      await dataProvider.completeConsultation(consultation.id, {
        clinicalSummary: {
          diagnosis: diagnosis.trim(),
          subjective: subjective.trim(),
          objective: objective.trim(),
          assessment: assessment.trim() || diagnosis.trim(),
          plan: plan.trim() || followUpAdvice.trim(),
          followUpAdvice: followUpAdvice.trim(),
          referToPhysicalClinic: referPhysical,
        },
        prescriptions,
        mc: issueMc
          ? {
              startDate: mcStartDate,
              endDate: addDaysIso(mcStartDate, mcDays),
              days: mcDays,
              remarks: mcRemarks.trim(),
            }
          : undefined,
        consultationFee: user?.consultationFee ?? 25,
      });
      toast('Consultation completed! Summary, e-MC & invoice published to patient.', 'success');
      navigate('/doctor');
    } catch {
      toast('Unable to complete consultation.', 'error');
    } finally {
      setPublishing(false);
    }
  };

  if (!consultation) {
    return (
      <div className="card-surface p-8 text-center text-sm text-slate-500">
        Loading consultation room...
      </div>
    );
  }

  const allergies = consultation.patientMedicalProfile?.allergies ?? [];
  const isCompleted = consultation.status === 'completed';
  const allergyConflicts = aiClinicalProvider.checkAllergyConflicts(allergies, prescriptions);
  const smartQuestions = aiBrief?.suggestedQuestions ?? QUICK_DOCTOR_PHRASES;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/doctor"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-teal-700"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Doctor Queue</span>
        </Link>

        {consultation.status === 'waiting' && (
          <button
            type="button"
            onClick={async () => {
              await dataProvider.acceptConsultation(consultation.id);
              toast('Patient accepted into active room.', 'success');
            }}
            className="rounded-xl bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-700"
          >
            Accept Patient Now
          </button>
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        {/* Left column: Queue switcher */}
        <aside className="card-surface hidden h-[78vh] flex-col overflow-hidden lg:col-span-3 lg:flex">
          <div className="border-b border-slate-200 px-4 py-3">
            <h2 className="text-xs font-bold tracking-wider text-slate-500 uppercase">
              Clinic Queue
            </h2>
          </div>
          <div className="flex-1 divide-y divide-slate-100 overflow-y-auto">
            {queue.map((item) => (
              <Link
                key={item.id}
                to={`/doctor/consult/${item.id}`}
                className={`block px-4 py-3 transition-colors ${
                  item.id === consultation.id ? 'bg-teal-50' : 'hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-sm font-semibold text-slate-900">
                    {item.patientName}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      item.status === 'waiting'
                        ? 'bg-amber-100 text-amber-800'
                        : item.status === 'in_progress'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {item.status}
                  </span>
                </div>
                {item.symptomReport && (
                  <p className="mt-1 truncate text-xs text-slate-500">
                    {item.symptomReport.symptoms.join(', ')}
                  </p>
                )}
              </Link>
            ))}
          </div>
        </aside>

        {/* Center column: Live Chat */}
        <section className="card-surface flex h-[78vh] flex-col overflow-hidden lg:col-span-5">
          <div className="border-b border-slate-200 px-4 py-3">
            <h1 className="text-sm font-bold text-slate-900">
              {consultation.patientName}
              {consultation.patientAge ? ` · ${consultation.patientAge}y` : ''}
            </h1>
            <p className="text-xs text-slate-500">Status: {consultation.status}</p>
          </div>

          {allergies.length > 0 && (
            <div className="flex items-center gap-2 border-b border-rose-200 bg-rose-50 px-4 py-2 text-xs font-bold text-rose-800">
              <ShieldAlert className="h-4 w-4 shrink-0 text-rose-600" />
              <span>ALLERGY ALERT: {allergies.join(', ')}</span>
            </div>
          )}

          <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50/70 p-4">
            {messages.map((msg) => {
              const isDoctor = msg.senderRole === 'doctor';
              if (msg.senderRole === 'system') {
                return (
                  <div key={msg.id} className="flex justify-center">
                    <span className="rounded-lg bg-slate-200/80 px-3 py-1 text-center text-[11px] text-slate-700">
                      {msg.text}
                    </span>
                  </div>
                );
              }
              return (
                <div
                  key={msg.id}
                  className={`animate-msg-in flex ${isDoctor ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-sm ${
                      isDoctor
                        ? 'bg-teal-600 text-white'
                        : 'border border-slate-200 bg-white text-slate-900'
                    }`}
                  >
                    <p
                      className={`text-[11px] font-semibold ${
                        isDoctor ? 'text-teal-100' : 'text-slate-500'
                      }`}
                    >
                      {msg.senderName}
                    </p>
                    <p className="mt-1 whitespace-pre-wrap">{msg.text}</p>
                  </div>
                </div>
              );
            })}
            <div ref={bottomRef} />
          </div>

          {!isCompleted && (
            <div className="border-t border-slate-200 bg-white p-3">
              <div className="mb-2 flex flex-wrap items-center gap-1">
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-teal-700">
                  <Sparkles className="h-3 w-3" />
                  AI Ask:
                </span>
                {smartQuestions.map((phrase) => (
                  <button
                    key={phrase}
                    type="button"
                    onClick={() => setDraft((prev) => (prev ? `${prev} ${phrase}` : phrase))}
                    className="rounded-full border border-teal-200/80 bg-teal-50/60 px-2 py-0.5 text-[10px] font-medium text-teal-900 hover:bg-teal-100"
                  >
                    + {phrase}
                  </button>
                ))}
              </div>
              <form onSubmit={handleSend} className="flex gap-2">
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Type clinical advice..."
                  className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 rounded-xl bg-teal-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-teal-700"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
            </div>
          )}
        </section>

        {/* Right column: Patient Clinical Chart & Disposition Actions */}
        <section className="card-surface flex h-[78vh] flex-col overflow-hidden lg:col-span-4">
          <div className="grid grid-cols-2 border-b border-slate-200 bg-slate-50 p-1.5">
            <button
              type="button"
              onClick={() => setRightTab('chart')}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold ${
                rightTab === 'chart'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ClipboardList className="h-3.5 w-3.5" />
              <span>Patient Chart</span>
            </button>
            <button
              type="button"
              onClick={() => setRightTab('clinical')}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold ${
                rightTab === 'clinical'
                  ? 'bg-white text-teal-800 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <FileCheck2 className="h-3.5 w-3.5" />
              <span>Rx, e-MC & Close</span>
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4">
            {rightTab === 'chart' ? (
              <div key="right-chart" className="animate-step-enter space-y-4 text-xs">
                {aiBrief && (
                  <div className="rounded-xl border border-teal-200 bg-teal-50/60 p-3">
                    <div className="flex items-center justify-between">
                      <p className="inline-flex items-center gap-1.5 font-bold text-teal-900">
                        <Sparkles className="h-3.5 w-3.5 text-teal-600" />
                        <span>AI Clinical Handoff Brief</span>
                      </p>
                      <span className="text-[10px] font-semibold text-teal-700">
                        {aiBrief.source === 'gemini' ? 'Gemini' : 'Local AI'}
                      </span>
                    </div>
                    <ul className="mt-2 space-y-1 text-slate-700">
                      {aiBrief.handoffBullets.map((bullet) => (
                        <li key={bullet}>• {bullet}</li>
                      ))}
                    </ul>
                    <div className="mt-2 flex flex-wrap gap-1">
                      {aiBrief.differentials.map((diff) => (
                        <span
                          key={diff}
                          className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-teal-800 shadow-2xs"
                        >
                          DDx: {diff}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-3">
                  <p className="font-bold text-rose-900">Allergies</p>
                  <p className="mt-1 text-rose-800">
                    {allergies.length ? allergies.join(', ') : 'NKDA (No known drug allergies)'}
                  </p>
                </div>

                <div className="space-y-1.5 rounded-xl bg-slate-50 p-3 text-slate-700">
                  <p>
                    <strong>Conditions:</strong>{' '}
                    {consultation.patientMedicalProfile?.chronicConditions.join(', ') || 'None'}
                  </p>
                  <p>
                    <strong>Current Meds:</strong>{' '}
                    {consultation.patientMedicalProfile?.currentMedications.join(', ') || 'None'}
                  </p>
                  <p>
                    <strong>Blood Type:</strong>{' '}
                    {consultation.patientMedicalProfile?.bloodType || 'Unknown'}
                  </p>
                </div>

                {consultation.symptomReport ? (
                  <div className="space-y-3 rounded-xl border border-slate-200 p-3">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900">Pre-Consult Triage</span>
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 font-bold text-amber-800">
                        {consultation.symptomReport.severity}/10
                      </span>
                    </div>
                    <BodyMap selected={consultation.symptomReport.bodyParts} readOnly />
                    <div className="flex flex-wrap gap-1">
                      {consultation.symptomReport.bodyParts.map((part) => (
                        <span
                          key={part}
                          className="rounded-full bg-teal-50 px-2 py-0.5 font-medium text-teal-800"
                        >
                          {getBodyPartLabel(part)}
                        </span>
                      ))}
                    </div>
                    <p className="text-slate-700">
                      <strong>Symptoms:</strong> {consultation.symptomReport.symptoms.join(', ')}
                    </p>
                    <p className="text-slate-700">
                      <strong>Duration:</strong> {consultation.symptomReport.duration}
                      {consultation.symptomReport.temperatureC
                        ? ` · Temp ${consultation.symptomReport.temperatureC}°C`
                        : ''}
                    </p>
                    {consultation.symptomReport.notes && (
                      <p className="rounded-lg bg-slate-50 p-2 text-slate-700">
                        {consultation.symptomReport.notes}
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="text-slate-500">No symptom diagram attached.</p>
                )}
              </div>
            ) : isCompleted ? (
              <div className="space-y-3 text-xs">
                <div className="flex items-center gap-2 rounded-xl bg-emerald-50 p-3 font-semibold text-emerald-800">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Clinical summary & invoice published.</span>
                </div>
                <p>
                  <strong>Diagnosis:</strong> {consultation.clinicalSummary?.diagnosis}
                </p>
                <p>
                  <strong>Advice:</strong> {consultation.clinicalSummary?.followUpAdvice}
                </p>
                {consultation.mc && (
                  <p>
                    <strong>Digital MC:</strong> {consultation.mc.mcNumber} ({consultation.mc.days}{' '}
                    days, {consultation.mc.startDate} to {consultation.mc.endDate})
                  </p>
                )}
              </div>
            ) : (
              <form key="right-clinical" onSubmit={handleCompleteConsultation} className="animate-step-enter space-y-4 text-xs">
                <div className="flex items-center justify-between gap-2 rounded-xl border border-teal-200 bg-teal-50/60 p-2.5">
                  <div>
                    <p className="font-bold text-teal-900">AI Documentation Copilot</p>
                    <p className="text-[10px] text-slate-600">
                      {isAiDraft
                        ? 'AI Draft loaded — physician verification required'
                        : 'Auto-draft SOAP notes from chat & triage'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleDraftSoapWithAi}
                    disabled={draftingSoap}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-teal-600 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-teal-700 disabled:opacity-50"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>{draftingSoap ? 'Drafting...' : 'Draft SOAP'}</span>
                  </button>
                </div>

                {allergyConflicts.length > 0 && (
                  <div
                    role="alert"
                    className="rounded-xl border-2 border-rose-500 bg-rose-50 p-3 text-rose-900"
                  >
                    <p className="flex items-center gap-1.5 font-bold text-rose-800">
                      <AlertOctagon className="h-4 w-4 shrink-0 text-rose-600" />
                      <span>DRUG-ALLERGY CONFLICT DETECTED</span>
                    </p>
                    <ul className="mt-1.5 space-y-1 text-[11px]">
                      {allergyConflicts.map((c) => (
                        <li key={`${c.medicationName}-${c.matchedAllergy}`}>
                          <strong>{c.medicationName}</strong> ↔ Allergy:{' '}
                          <strong>{c.matchedAllergy}</strong> ({c.reason})
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div>
                  <label className="block font-semibold text-slate-700">
                    Primary Diagnosis *
                  </label>
                  <input
                    type="text"
                    required
                    value={diagnosis}
                    onChange={(e) => setDiagnosis(e.target.value)}
                    placeholder="e.g. Acute Upper Respiratory Tract Infection (URTI)"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs focus:border-teal-600 focus:outline-none"
                  />
                </div>

                <div className="grid gap-2">
                  <label className="font-semibold text-slate-700">SOAP Notes</label>
                  <textarea
                    rows={2}
                    value={subjective}
                    onChange={(e) => setSubjective(e.target.value)}
                    placeholder="Subjective..."
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs focus:border-teal-600 focus:outline-none"
                  />
                  <textarea
                    rows={2}
                    value={objective}
                    onChange={(e) => setObjective(e.target.value)}
                    placeholder="Objective..."
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs focus:border-teal-600 focus:outline-none"
                  />
                  <input
                    type="text"
                    value={assessment}
                    onChange={(e) => setAssessment(e.target.value)}
                    placeholder="Assessment..."
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs focus:border-teal-600 focus:outline-none"
                  />
                  <textarea
                    rows={2}
                    value={plan}
                    onChange={(e) => setPlan(e.target.value)}
                    placeholder="Treatment Plan..."
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs focus:border-teal-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700">
                    Patient Follow-up Advice
                  </label>
                  <textarea
                    rows={2}
                    value={followUpAdvice}
                    onChange={(e) => setFollowUpAdvice(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs focus:border-teal-600 focus:outline-none"
                  />
                  <label className="mt-2 flex items-center gap-2 text-slate-700">
                    <input
                      type="checkbox"
                      checked={referPhysical}
                      onChange={(e) => setReferPhysical(e.target.checked)}
                      className="accent-teal-600"
                    />
                    <span>Recommend in-person GP / Polyclinic follow-up</span>
                  </label>
                </div>

                {/* e-Prescription Builder */}
                <div className="space-y-2 rounded-xl border border-slate-200 p-3">
                  <p className="flex items-center gap-1.5 font-bold text-slate-900">
                    <Pill className="h-3.5 w-3.5 text-teal-600" />
                    <span>e-Prescription ({prescriptions.length})</span>
                  </p>
                  <div className="flex flex-wrap gap-1">
                    {COMMON_MEDS.map((med) => (
                      <button
                        key={med.name}
                        type="button"
                        onClick={() => addQuickMed(med)}
                        className="rounded-lg border border-teal-200 bg-teal-50 px-2 py-1 text-[10px] font-semibold text-teal-800 hover:bg-teal-100"
                      >
                        + {med.name.split(' ')[0]} (S${med.price})
                      </button>
                    ))}
                  </div>

                  {prescriptions.map((rx) => (
                    <div
                      key={rx.id}
                      className="flex items-start justify-between gap-2 rounded-lg bg-slate-50 p-2"
                    >
                      <div>
                        <p className="font-semibold text-slate-900">
                          {rx.name} · S${rx.price}
                        </p>
                        <p className="text-[11px] text-slate-600">
                          {rx.dosage} · {rx.frequency} · {rx.duration}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setPrescriptions((prev) => prev.filter((item) => item.id !== rx.id))
                        }
                        aria-label="Remove medication"
                        className="text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}

                  <div className="grid grid-cols-2 gap-1.5 pt-1">
                    <input
                      type="text"
                      placeholder="Custom med name"
                      value={medName}
                      onChange={(e) => setMedName(e.target.value)}
                      className="col-span-2 rounded-lg border border-slate-300 px-2 py-1.5 text-xs"
                    />
                    <input
                      type="text"
                      placeholder="Dosage"
                      value={medDosage}
                      onChange={(e) => setMedDosage(e.target.value)}
                      className="rounded-lg border border-slate-300 px-2 py-1.5 text-xs"
                    />
                    <input
                      type="text"
                      placeholder="Frequency"
                      value={medFreq}
                      onChange={(e) => setMedFreq(e.target.value)}
                      className="rounded-lg border border-slate-300 px-2 py-1.5 text-xs"
                    />
                    <input
                      type="text"
                      placeholder="Duration"
                      value={medDuration}
                      onChange={(e) => setMedDuration(e.target.value)}
                      className="rounded-lg border border-slate-300 px-2 py-1.5 text-xs"
                    />
                    <input
                      type="number"
                      min={0}
                      placeholder="Price SGD"
                      value={medPrice}
                      onChange={(e) => setMedPrice(e.target.value)}
                      className="rounded-lg border border-slate-300 px-2 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      onClick={addCustomMed}
                      className="col-span-2 inline-flex items-center justify-center gap-1 rounded-lg border border-slate-300 py-1.5 font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <Plus className="h-3.5 w-3.5" /> Add Custom Medication
                    </button>
                  </div>
                </div>

                {/* Digital MC Issuer */}
                <div className="space-y-2 rounded-xl border border-slate-200 p-3">
                  <label className="flex items-center gap-2 font-bold text-slate-900">
                    <input
                      type="checkbox"
                      checked={issueMc}
                      onChange={(e) => setIssueMc(e.target.checked)}
                      className="accent-teal-600"
                    />
                    <span>Issue Digital Medical Certificate (e-MC)</span>
                  </label>
                  {issueMc && (
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <div>
                        <span className="block text-[11px] text-slate-500">Start Date</span>
                        <input
                          type="date"
                          value={mcStartDate}
                          onChange={(e) => setMcStartDate(e.target.value)}
                          className="mt-0.5 w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs"
                        />
                      </div>
                      <div>
                        <span className="block text-[11px] text-slate-500">Days</span>
                        <input
                          type="number"
                          min={1}
                          max={14}
                          value={mcDays}
                          onChange={(e) => setMcDays(Math.max(1, Number(e.target.value) || 1))}
                          className="mt-0.5 w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs"
                        />
                      </div>
                      <textarea
                        rows={2}
                        value={mcRemarks}
                        onChange={(e) => setMcRemarks(e.target.value)}
                        className="col-span-2 rounded-lg border border-slate-300 px-2 py-1.5 text-xs"
                      />
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={publishing}
                  className="w-full rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-50"
                >
                  {publishing ? 'Publishing...' : 'Complete & Publish Summary / e-MC'}
                </button>
              </form>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
