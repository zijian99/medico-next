import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertOctagon,
  ArrowLeft,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileCheck2,
  FileText,
  History,
  Pill,
  Plus,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Trash2,
  Zap,
} from 'lucide-react';
import { BodyMap, getBodyPartLabel } from '@/components/BodyMap';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { aiClinicalProvider, type AiDoctorBrief } from '@/services/aiProvider';
import { dataProvider } from '@/services/dataProvider';
import type { ChatMessage, Consultation, PrescriptionItem } from '@/types/models';

interface FormularyItem extends Omit<PrescriptionItem, 'id'> {
  category: 'Analgesics' | 'Respiratory' | 'GI' | 'Allergy' | 'Antibiotics';
}

const SINGAPORE_FORMULARY: FormularyItem[] = [
  {
    category: 'Analgesics',
    name: 'Paracetamol 500mg Tablet',
    dosage: '2 tablets (1000mg)',
    frequency: 'Every 6 hours PRN (max 8 tabs/day)',
    duration: '5 days',
    instructions: 'Take after food for fever or pain relief.',
    price: 6,
  },
  {
    category: 'Analgesics',
    name: 'Ibuprofen 400mg Tablet',
    dosage: '1 tablet (400mg)',
    frequency: 'Every 8 hours after food PRN',
    duration: '5 days',
    instructions: 'NSAID anti-inflammatory. Avoid if gastric ulcer or NSAID allergy.',
    price: 8,
  },
  {
    category: 'Respiratory',
    name: 'Dextromethorphan Cough Syrup',
    dosage: '10ml',
    frequency: '3 times daily after food',
    duration: '5 days',
    instructions: 'For dry cough suppression. May cause mild drowsiness.',
    price: 10,
  },
  {
    category: 'Respiratory',
    name: 'Difflam Anti-Inflammatory Lozenges',
    dosage: '1 lozenge',
    frequency: 'Every 3 hours as needed',
    duration: '5 days',
    instructions: 'Dissolve slowly in mouth for sore throat relief.',
    price: 9,
  },
  {
    category: 'Respiratory',
    name: 'Fluimucil Acetylcysteine 600mg',
    dosage: '1 effervescent tablet in water',
    frequency: 'Once daily after breakfast',
    duration: '5 days',
    instructions: 'Mucolytic for productive cough with phlegm.',
    price: 14,
  },
  {
    category: 'GI',
    name: 'Oral Rehydration Salts (ORS)',
    dosage: '1 sachet in 200ml cool water',
    frequency: 'After each loose stool',
    duration: '3 days',
    instructions: 'Sip slowly to replace fluid and electrolytes.',
    price: 5,
  },
  {
    category: 'GI',
    name: 'Omeprazole 20mg Capsule',
    dosage: '1 capsule',
    frequency: 'Once daily 30 mins before breakfast',
    duration: '14 days',
    instructions: 'For gastric acid reflux or dyspepsia.',
    price: 12,
  },
  {
    category: 'Allergy',
    name: 'Cetirizine 10mg Tablet',
    dosage: '1 tablet (10mg)',
    frequency: 'Once daily at bedtime',
    duration: '7 days',
    instructions: 'Non-drowsy antihistamine for allergic rhinitis or urticaria.',
    price: 8,
  },
  {
    category: 'Antibiotics',
    name: 'Amoxicillin 500mg Capsule',
    dosage: '1 capsule (500mg)',
    frequency: '3 times daily',
    duration: '5 days',
    instructions: 'Complete full course. Penicillin class — verify allergy status.',
    price: 14,
  },
];

interface ClinicalProtocol {
  id: string;
  label: string;
  diagnosis: string;
  assessment: string;
  plan: string;
  followUpAdvice: string;
  medNames: string[];
  mcDays: number;
  mcRemarks: string;
}

const CLINICAL_PROTOCOLS: ClinicalProtocol[] = [
  {
    id: 'urti',
    label: 'Viral URTI Protocol',
    diagnosis: 'Acute Viral Upper Respiratory Tract Infection (URTI)',
    assessment: 'Uncomplicated acute viral URTI; alert, conversant, no respiratory distress.',
    plan: 'Symptomatic management with antipyretic, cough suppressant, throat lozenges, hydration, and rest.',
    followUpAdvice:
      'Rest, drink plenty of warm fluids, and monitor temperature. Visit a polyclinic or A&E if fever >38.5°C persists beyond 48 hours or shortness of breath develops.',
    medNames: ['Paracetamol 500mg Tablet', 'Dextromethorphan Cough Syrup', 'Difflam Anti-Inflammatory Lozenges'],
    mcDays: 2,
    mcRemarks: 'Unfit for duty / school due to acute viral URTI. Advised home rest.',
  },
  {
    id: 'age',
    label: 'Acute Gastroenteritis',
    diagnosis: 'Acute Gastroenteritis (AGE), Mild',
    assessment: 'Mild acute gastroenteritis without clinical red flags of severe dehydration.',
    plan: 'Oral rehydration therapy (ORS), bland low-fat diet, avoid dairy/spicy food for 48 hours.',
    followUpAdvice:
      'Take small frequent sips of ORS. Seek immediate in-person review if unable to keep fluids down, blood in stool, or severe abdominal pain occurs.',
    medNames: ['Oral Rehydration Salts (ORS)', 'Paracetamol 500mg Tablet'],
    mcDays: 2,
    mcRemarks: 'Unfit for duty / school due to acute gastroenteritis. Advised oral hydration and rest.',
  },
  {
    id: 'headache',
    label: 'Tension Headache',
    diagnosis: 'Acute Tension-Type Headache',
    assessment: 'Primary tension-type headache without neurological red flags or meningism.',
    plan: 'Simple analgesia (allergy-checked), ergonomic screen breaks, hydration, and rest.',
    followUpAdvice:
      'Rest in a quiet dimly lit space and hydrate well. Seek urgent care if sudden thunderclap pain, visual loss, or neck stiffness appears.',
    medNames: ['Paracetamol 500mg Tablet'],
    mcDays: 1,
    mcRemarks: 'Unfit for duty / school due to acute tension headache. Advised rest.',
  },
  {
    id: 'rhinitis',
    label: 'Allergic Rhinitis',
    diagnosis: 'Allergic Rhinitis Flare',
    assessment: 'Mild-to-moderate allergic rhinitis flare with nasal congestion and sneezing.',
    plan: 'Daily second-generation antihistamine and allergen avoidance.',
    followUpAdvice:
      'Take antihistamine consistently for 7 days and minimize dust/pollen exposure. Follow up if sinus pain or persistent fever develops.',
    medNames: ['Cetirizine 10mg Tablet'],
    mcDays: 0,
    mcRemarks: 'Fit for duty with oral medication.',
  },
];

function addDaysIso(startIso: string, days: number): string {
  const date = new Date(startIso);
  date.setDate(date.getDate() + Math.max(0, days - 1));
  return date.toISOString().slice(0, 10);
}

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function DoctorWorkbenchPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [queue, setQueue] = useState<Consultation[]>([]);
  const [consultation, setConsultation] = useState<Consultation | null>(null);
  const [patientHistory, setPatientHistory] = useState<Consultation[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [elapsedSec, setElapsedSec] = useState(0);

  const [workspaceTab, setWorkspaceTab] = useState<'chart' | 'soap' | 'rx' | 'finalize'>('chart');

  // SOAP & Diagnosis state
  const [diagnosis, setDiagnosis] = useState('');
  const [subjective, setSubjective] = useState('');
  const [objective, setObjective] = useState(
    'Alert, oriented, and speaking comfortably in full sentences via teleconsultation. No respiratory distress observed.'
  );
  const [assessment, setAssessment] = useState('');
  const [plan, setPlan] = useState('');
  const [followUpAdvice, setFollowUpAdvice] = useState(
    'Hydrate well, monitor symptoms, and visit a Singapore polyclinic or A&E if symptoms worsen or persist beyond 48–72 hours.'
  );
  const [referPhysical, setReferPhysical] = useState(false);

  // Rx state
  const [prescriptions, setPrescriptions] = useState<PrescriptionItem[]>([]);
  const [rxSearch, setRxSearch] = useState('');
  const [rxCategory, setRxCategory] = useState<'All' | FormularyItem['category']>('All');
  const [customName, setCustomName] = useState('');
  const [customDosage, setCustomDosage] = useState('');
  const [customFreq, setCustomFreq] = useState('');
  const [customDuration, setCustomDuration] = useState('5 days');
  const [customInstructions, setCustomInstructions] = useState('Take after food as directed.');
  const [customPrice, setCustomPrice] = useState('10');

  // e-MC state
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
      .catch((err) => console.error('Failed to load queue:', err));
  }, [user, id]);

  useEffect(() => {
    if (!id) return;
    const unsubConsult = dataProvider.subscribeConsultation(id, (next) => {
      setConsultation(next);
      if (next?.symptomReport && !subjective) {
        setSubjective(
          `${next.patientAge ? `${next.patientAge}y ` : ''}${next.patientGender ?? 'Patient'} presenting with ${next.symptomReport.symptoms.join(', ')} for ${next.symptomReport.duration} (severity ${next.symptomReport.severity}/10${
            next.symptomReport.temperatureC ? `, temp ${next.symptomReport.temperatureC}°C` : ''
          }). ${next.symptomReport.notes}`
        );
      }
      if (next?.patientId) {
        dataProvider
          .listConsultationsForPatient(next.patientId)
          .then((list) =>
            setPatientHistory(list.filter((c) => c.id !== next.id && c.status === 'completed'))
          )
          .catch((err) => console.error('Failed to load patient history:', err));
      }
    });
    const unsubMsgs = dataProvider.subscribeMessages(id, setMessages);
    return () => {
      unsubConsult();
      unsubMsgs();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // 实时问诊计时器
  useEffect(() => {
    if (!consultation || consultation.status !== 'in_progress') return;
    const startMs = consultation.acceptedAt ?? consultation.createdAt;
    const tick = () => setElapsedSec(Math.max(0, Math.floor((Date.now() - startMs) / 1000)));
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [consultation]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages.length]);

  useEffect(() => {
    if (!consultation) return;
    let active = true;
    aiClinicalProvider
      .generateDoctorBrief(consultation, messages)
      .then((brief) => {
        if (active) setAiBrief(brief);
      })
      .catch((err) => console.error('Failed to build doctor AI brief:', err));
    return () => {
      active = false;
    };
  }, [consultation, messages.length]);

  const allergies = consultation?.patientMedicalProfile?.allergies ?? [];
  const allergyConflicts = useMemo(
    () => aiClinicalProvider.checkAllergyConflicts(allergies, prescriptions),
    [allergies, prescriptions]
  );

  const filteredFormulary = useMemo(() => {
    const q = rxSearch.trim().toLowerCase();
    return SINGAPORE_FORMULARY.filter((med) => {
      const catOk = rxCategory === 'All' || med.category === rxCategory;
      const textOk = !q || `${med.name} ${med.instructions} ${med.category}`.toLowerCase().includes(q);
      return catOk && textOk;
    });
  }, [rxSearch, rxCategory]);

  const handleSend = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !consultation || !draft.trim() || consultation.status === 'completed') return;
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

  const applyClinicalProtocol = (protocol: ClinicalProtocol) => {
    setDiagnosis(protocol.diagnosis);
    setAssessment(protocol.assessment);
    setPlan(protocol.plan);
    setFollowUpAdvice(protocol.followUpAdvice);

    const safeAdded: PrescriptionItem[] = [];
    const skipped: string[] = [];

    for (const name of protocol.medNames) {
      const item = SINGAPORE_FORMULARY.find((f) => f.name === name);
      if (!item) continue;
      const conflict = aiClinicalProvider.checkAllergyConflicts(allergies, [item]);
      if (conflict.length > 0) {
        skipped.push(`${item.name} (${conflict[0].matchedAllergy})`);
      } else {
        safeAdded.push({
          id: crypto.randomUUID(),
          name: item.name,
          dosage: item.dosage,
          frequency: item.frequency,
          duration: item.duration,
          instructions: item.instructions,
          price: item.price,
        });
      }
    }

    setPrescriptions(safeAdded);
    if (protocol.mcDays > 0) {
      setIssueMc(true);
      setMcDays(protocol.mcDays);
      setMcRemarks(protocol.mcRemarks);
    } else {
      setIssueMc(false);
    }

    if (skipped.length > 0) {
      toast(
        `Applied ${protocol.label}. Auto-skipped allergy-conflicting med(s): ${skipped.join(', ')}.`,
        'info'
      );
    } else {
      toast(`Applied ${protocol.label} (${safeAdded.length} safe meds pre-loaded).`, 'success');
    }
  };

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
      toast('AI SOAP draft populated — please verify clinically.', 'success');
    } catch {
      toast('Unable to draft SOAP notes.', 'error');
    } finally {
      setDraftingSoap(false);
    }
  };

  const addFormularyMed = (med: FormularyItem) => {
    const conflicts = aiClinicalProvider.checkAllergyConflicts(allergies, [med]);
    setPrescriptions((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        name: med.name,
        dosage: med.dosage,
        frequency: med.frequency,
        duration: med.duration,
        instructions: med.instructions,
        price: med.price,
      },
    ]);
    if (conflicts.length > 0) {
      toast(
        `WARNING: ${med.name} conflicts with recorded allergy (${conflicts[0].matchedAllergy})!`,
        'error'
      );
    }
  };

  const addCustomMed = () => {
    if (!customName.trim() || !customDosage.trim() || !customFreq.trim()) {
      toast('Enter medication name, dosage, and frequency.', 'error');
      return;
    }
    const nextItem: PrescriptionItem = {
      id: crypto.randomUUID(),
      name: customName.trim(),
      dosage: customDosage.trim(),
      frequency: customFreq.trim(),
      duration: customDuration.trim() || '5 days',
      instructions: customInstructions.trim() || 'Take as directed.',
      price: Math.max(0, Number(customPrice) || 0),
    };
    setPrescriptions((prev) => [...prev, nextItem]);
    setCustomName('');
    setCustomDosage('');
    setCustomFreq('');
    toast(`Added ${nextItem.name} to prescription.`, 'success');
  };

  const handlePublish = async () => {
    if (!consultation || publishing) return;
    if (!diagnosis.trim()) {
      setWorkspaceTab('soap');
      toast('Please enter a Primary Diagnosis before completing.', 'error');
      return;
    }
    if (allergyConflicts.length > 0) {
      setWorkspaceTab('rx');
      toast(
        `Blocked: Remove allergy-conflicting drug (${allergyConflicts[0].medicationName}) first.`,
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
      toast('Published clinical summary, e-MC & invoice to patient.', 'success');
      navigate('/doctor');
    } catch {
      toast('Unable to publish consultation.', 'error');
    } finally {
      setPublishing(false);
    }
  };

  if (!consultation) {
    return (
      <div className="card-surface p-10 text-center text-sm text-slate-500">
        Loading clinical workspace...
      </div>
    );
  }

  const isCompleted = consultation.status === 'completed';
  const consultFee = user?.consultationFee ?? 25;
  const medsTotal = prescriptions.reduce((sum, item) => sum + item.price, 0);
  const activeQueueItems = queue.filter(
    (q) => q.status === 'waiting' || q.status === 'in_progress'
  );

  return (
    <div className="space-y-4">
      {/* Top Patient Switcher & Status Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <Link
            to="/doctor"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Queue</span>
          </Link>

          <div className="flex flex-wrap items-center gap-1.5">
            {activeQueueItems.map((item) => (
              <Link
                key={item.id}
                to={`/doctor/consult/${item.id}`}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold ${
                  item.id === consultation.id
                    ? 'bg-teal-600 text-white shadow-xs'
                    : 'border border-slate-200 bg-white text-slate-700 hover:border-teal-300'
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    item.status === 'in_progress' ? 'bg-emerald-300' : 'bg-amber-400'
                  }`}
                />
                <span>{item.patientName}</span>
              </Link>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {consultation.status === 'in_progress' && (
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50 px-3 py-1.5 font-mono text-xs font-bold text-teal-900">
              <Clock className="h-3.5 w-3.5 text-teal-600" />
              <span>Elapsed {formatDuration(elapsedSec)}</span>
            </span>
          )}
          {consultation.status === 'waiting' && (
            <button
              type="button"
              onClick={async () => {
                await dataProvider.acceptConsultation(consultation.id);
                toast('Patient accepted into active consultation.', 'success');
              }}
              className="rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700"
            >
              Accept Patient Now
            </button>
          )}
        </div>
      </div>

      {/* Patient Clinical Header Banner */}
      <div className="card-surface flex flex-wrap items-center justify-between gap-4 px-5 py-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
            <Stethoscope className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-bold text-slate-900">{consultation.patientName}</h1>
              <span className="text-xs font-medium text-slate-500">
                {consultation.patientAge ? `${consultation.patientAge}y` : 'Age N/A'} ·{' '}
                {consultation.patientGender ?? 'N/A'} · Blood{' '}
                {consultation.patientMedicalProfile?.bloodType ?? 'Unknown'}
              </span>
            </div>
            {consultation.symptomReport && (
              <p className="text-xs text-slate-600">
                {consultation.symptomReport.symptoms.join(', ')} · Severity{' '}
                <strong>{consultation.symptomReport.severity}/10</strong> ·{' '}
                {consultation.symptomReport.duration}
                {consultation.symptomReport.temperatureC
                  ? ` · ${consultation.symptomReport.temperatureC}°C`
                  : ''}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {allergies.length > 0 ? (
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-rose-300 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-800">
              <ShieldAlert className="h-4 w-4 text-rose-600" />
              <span>ALLERGIES: {allergies.join(', ')}</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800">
              <ShieldCheck className="h-4 w-4" />
              <span>NKDA</span>
            </span>
          )}
        </div>
      </div>

      {/* Spacious 2-Column Clinical Split (45% Chat / 55% Spacious Clinical Workspace) */}
      <div className="grid items-start gap-5 lg:grid-cols-12">
        {/* Left: Live Patient Chat */}
        <section className="card-surface flex h-[calc(100vh-14.5rem)] min-h-[600px] flex-col overflow-hidden lg:col-span-5">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
            <h2 className="text-sm font-bold text-slate-900">Live Consultation Chat</h2>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                consultation.status === 'in_progress'
                  ? 'bg-emerald-100 text-emerald-800'
                  : consultation.status === 'waiting'
                    ? 'bg-amber-100 text-amber-800'
                    : 'bg-slate-100 text-slate-600'
              }`}
            >
              {consultation.status}
            </span>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50/70 p-4">
            {messages.map((msg) => {
              const isDoctor = msg.senderRole === 'doctor';
              if (msg.senderRole === 'system') {
                return (
                  <div key={msg.id} className="flex justify-center">
                    <span className="rounded-xl bg-slate-200/80 px-3.5 py-1.5 text-center text-xs text-slate-700">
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
                    className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm shadow-2xs ${
                      isDoctor
                        ? 'rounded-br-sm bg-teal-600 text-white'
                        : 'rounded-bl-sm border border-slate-200 bg-white text-slate-900'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-4">
                      <span
                        className={`text-[11px] font-semibold ${
                          isDoctor ? 'text-teal-100' : 'text-slate-500'
                        }`}
                      >
                        {msg.senderName}
                      </span>
                      <span
                        className={`text-[10px] ${
                          isDoctor ? 'text-teal-200' : 'text-slate-400'
                        }`}
                      >
                        {new Date(msg.createdAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                    <p className="mt-1 whitespace-pre-wrap leading-relaxed">{msg.text}</p>
                  </div>
                </div>
              );
            })}
            <div ref={bottomRef} />
          </div>

          {!isCompleted && (
            <div className="border-t border-slate-200 bg-white p-4">
              {aiBrief && aiBrief.suggestedQuestions.length > 0 && (
                <div className="mb-2.5 flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-teal-700">
                    <Sparkles className="h-3.5 w-3.5" />
                    AI Ask:
                  </span>
                  {aiBrief.suggestedQuestions.map((phrase) => (
                    <button
                      key={phrase}
                      type="button"
                      onClick={() => setDraft((prev) => (prev ? `${prev} ${phrase}` : phrase))}
                      className="rounded-full border border-teal-200 bg-teal-50/70 px-2.5 py-1 text-xs font-medium text-teal-900 hover:bg-teal-100"
                    >
                      + {phrase}
                    </button>
                  ))}
                </div>
              )}

              <form onSubmit={handleSend} className="flex gap-2">
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Write clinical question or advice..."
                  className="flex-1 rounded-xl border border-slate-300 px-4 py-2.5 text-sm focus:border-teal-600 focus:outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-700"
                >
                  <Send className="h-4 w-4" />
                  <span>Send</span>
                </button>
              </form>
            </div>
          )}
        </section>

        {/* Right: Spacious 4-Tab Clinical Workspace */}
        <section className="card-surface flex min-h-[calc(100vh-14.5rem)] flex-col overflow-hidden lg:col-span-7">
          <div className="grid grid-cols-2 gap-1.5 border-b border-slate-200 bg-slate-50 p-2 sm:grid-cols-4">
            {(
              [
                { id: 'chart', label: 'Chart & History', icon: ClipboardList },
                { id: 'soap', label: 'SOAP & Dx', icon: FileText },
                {
                  id: 'rx',
                  label: `Prescriptions (${prescriptions.length})`,
                  icon: Pill,
                  alert: allergyConflicts.length > 0,
                },
                { id: 'finalize', label: 'e-MC & Publish', icon: FileCheck2 },
              ] as const
            ).map((t) => {
              const Icon = t.icon;
              const active = workspaceTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setWorkspaceTab(t.id)}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-semibold transition-all ${
                    active
                      ? 'bg-white text-teal-800 shadow-xs ring-1 ring-teal-200'
                      : 'text-slate-600 hover:bg-white/60 hover:text-slate-900'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{t.label}</span>
                  {'alert' in t && t.alert && (
                    <span className="h-2 w-2 rounded-full bg-rose-500" />
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex-1 overflow-y-auto p-6">
            {/* TAB 1: CHART & PAST HISTORY */}
            {workspaceTab === 'chart' && (
              <div key="ws-chart" className="animate-step-enter space-y-6">
                {aiBrief && (
                  <div className="rounded-2xl border border-teal-200 bg-teal-50/50 p-5">
                    <div className="flex items-center justify-between">
                      <h3 className="inline-flex items-center gap-2 text-sm font-bold text-teal-900">
                        <Sparkles className="h-4 w-4 text-teal-600" />
                        <span>AI Clinical Handoff Brief</span>
                      </h3>
                      <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-teal-800">
                        {aiBrief.source === 'gemini' ? 'Gemini AI' : 'Local Clinical AI'}
                      </span>
                    </div>
                    <ul className="mt-3 space-y-1.5 text-sm text-slate-700">
                      {aiBrief.handoffBullets.map((b) => (
                        <li key={b}>• {b}</li>
                      ))}
                    </ul>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {aiBrief.differentials.map((ddx) => (
                        <span
                          key={ddx}
                          className="rounded-full border border-teal-200 bg-white px-3 py-1 text-xs font-semibold text-teal-900"
                        >
                          DDx: {ddx}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div className="grid gap-5 md:grid-cols-2">
                  <div className="rounded-2xl border border-slate-200 p-5">
                    <h3 className="text-sm font-bold text-slate-900">Pre-Consult Triage & Body Map</h3>
                    {consultation.symptomReport ? (
                      <div className="mt-4 space-y-3 text-sm">
                        <BodyMap selected={consultation.symptomReport.bodyParts} readOnly />
                        <div className="flex flex-wrap gap-1.5">
                          {consultation.symptomReport.bodyParts.map((part) => (
                            <span
                              key={part}
                              className="rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-800"
                            >
                              {getBodyPartLabel(part)}
                            </span>
                          ))}
                        </div>
                        {consultation.symptomReport.notes && (
                          <p className="rounded-xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-700">
                            {consultation.symptomReport.notes}
                          </p>
                        )}
                      </div>
                    ) : (
                      <p className="mt-3 text-sm text-slate-500">No body map submitted.</p>
                    )}
                  </div>

                  <div className="space-y-4">
                    <div className="rounded-2xl border border-slate-200 p-5 text-sm">
                      <h3 className="font-bold text-slate-900">Medical Background</h3>
                      <div className="mt-3 space-y-2 text-slate-700">
                        <p>
                          <strong className="text-slate-900">Chronic Conditions:</strong>{' '}
                          {consultation.patientMedicalProfile?.chronicConditions.join(', ') || 'None'}
                        </p>
                        <p>
                          <strong className="text-slate-900">Regular Meds:</strong>{' '}
                          {consultation.patientMedicalProfile?.currentMedications.join(', ') || 'None'}
                        </p>
                        <p>
                          <strong className="text-slate-900">Emergency Contact:</strong>{' '}
                          {consultation.patientMedicalProfile?.emergencyContact.name
                            ? `${consultation.patientMedicalProfile.emergencyContact.name} (${consultation.patientMedicalProfile.emergencyContact.relationship}) · ${consultation.patientMedicalProfile.emergencyContact.phone}`
                            : 'Not provided'}
                        </p>
                      </div>
                    </div>

                    <div className="rounded-2xl border border-slate-200 p-5">
                      <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                        <History className="h-4 w-4 text-teal-600" />
                        <span>Past Clinic Visits ({patientHistory.length})</span>
                      </h3>
                      {patientHistory.length === 0 ? (
                        <p className="mt-2 text-xs text-slate-500">No previous visits on record.</p>
                      ) : (
                        <div className="mt-3 space-y-2.5">
                          {patientHistory.map((visit) => (
                            <div
                              key={visit.id}
                              className="rounded-xl bg-slate-50 p-3 text-xs text-slate-700"
                            >
                              <div className="flex items-center justify-between font-semibold text-slate-900">
                                <span>{visit.clinicalSummary?.diagnosis || 'Consultation'}</span>
                                <span className="text-slate-400">
                                  {new Date(visit.createdAt).toLocaleDateString()}
                                </span>
                              </div>
                              <p className="mt-1 text-slate-600">
                                {visit.doctorName}
                                {visit.prescriptions?.length
                                  ? ` · Rx: ${visit.prescriptions.map((r) => r.name.split(' ')[0]).join(', ')}`
                                  : ''}
                                {visit.mc ? ` · MC ${visit.mc.days}d` : ''}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: SOAP & DIAGNOSIS */}
            {workspaceTab === 'soap' && (
              <div key="ws-soap" className="animate-step-enter space-y-5">
                {isCompleted ? (
                  <div className="space-y-3 rounded-2xl bg-emerald-50 p-5 text-sm text-emerald-950">
                    <p className="font-bold">Published Diagnosis: {consultation.clinicalSummary?.diagnosis}</p>
                    <p><strong>S:</strong> {consultation.clinicalSummary?.subjective}</p>
                    <p><strong>O:</strong> {consultation.clinicalSummary?.objective}</p>
                    <p><strong>A:</strong> {consultation.clinicalSummary?.assessment}</p>
                    <p><strong>P:</strong> {consultation.clinicalSummary?.plan}</p>
                  </div>
                ) : (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-teal-200 bg-teal-50/50 p-4">
                      <div>
                        <p className="flex items-center gap-1.5 text-sm font-bold text-teal-900">
                          <Zap className="h-4 w-4 text-teal-600" />
                          <span>1-Click Clinical Order Sets & AI Draft</span>
                        </p>
                        <p className="text-xs text-slate-600">
                          Pre-populate SOAP, safe first-line Rx, and MC — auto-skipping patient allergies.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleDraftSoapWithAi}
                        disabled={draftingSoap}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-700 disabled:opacity-50"
                      >
                        <Sparkles className="h-4 w-4" />
                        <span>{draftingSoap ? 'Drafting...' : 'AI Draft from Chat'}</span>
                      </button>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {CLINICAL_PROTOCOLS.map((proto) => (
                        <button
                          key={proto.id}
                          type="button"
                          onClick={() => applyClinicalProtocol(proto)}
                          className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:border-teal-400 hover:bg-teal-50/50"
                        >
                          + {proto.label}
                        </button>
                      ))}
                    </div>

                    {isAiDraft && (
                      <p className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-medium text-amber-900">
                        AI Draft loaded — physician verification is required before publishing.
                      </p>
                    )}

                    <div className="space-y-4">
                      <div>
                        <label className="block text-sm font-semibold text-slate-800">
                          Primary Working Diagnosis *
                        </label>
                        <input
                          type="text"
                          value={diagnosis}
                          onChange={(e) => setDiagnosis(e.target.value)}
                          placeholder="e.g. Acute Viral Upper Respiratory Tract Infection (URTI)"
                          className="mt-1.5 w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm focus:border-teal-600 focus:outline-none"
                        />
                      </div>

                      <div className="grid gap-4 md:grid-cols-2">
                        <div>
                          <label className="block text-sm font-semibold text-slate-800">
                            Subjective (History & Symptoms)
                          </label>
                          <textarea
                            rows={4}
                            value={subjective}
                            onChange={(e) => setSubjective(e.target.value)}
                            className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm leading-relaxed focus:border-teal-600 focus:outline-none"
                          />
                        </div>

                        <div>
                          <label className="block text-sm font-semibold text-slate-800">
                            Objective (Teleconsult Findings)
                          </label>
                          <textarea
                            rows={4}
                            value={objective}
                            onChange={(e) => setObjective(e.target.value)}
                            className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm leading-relaxed focus:border-teal-600 focus:outline-none"
                          />
                        </div>

                        <div>
                          <label className="block text-sm font-semibold text-slate-800">
                            Assessment
                          </label>
                          <textarea
                            rows={3}
                            value={assessment}
                            onChange={(e) => setAssessment(e.target.value)}
                            placeholder="Clinical impression and differential considerations..."
                            className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm leading-relaxed focus:border-teal-600 focus:outline-none"
                          />
                        </div>

                        <div>
                          <label className="block text-sm font-semibold text-slate-800">
                            Clinical Plan
                          </label>
                          <textarea
                            rows={3}
                            value={plan}
                            onChange={(e) => setPlan(e.target.value)}
                            placeholder="Treatment plan, hydration, red-flag return advice..."
                            className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm leading-relaxed focus:border-teal-600 focus:outline-none"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-semibold text-slate-800">
                          Patient-Facing Follow-Up Advice
                        </label>
                        <textarea
                          rows={3}
                          value={followUpAdvice}
                          onChange={(e) => setFollowUpAdvice(e.target.value)}
                          className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm leading-relaxed focus:border-teal-600 focus:outline-none"
                        />
                        <label className="mt-3 flex cursor-pointer items-center gap-2.5 text-sm text-slate-700">
                          <input
                            type="checkbox"
                            checked={referPhysical}
                            onChange={(e) => setReferPhysical(e.target.checked)}
                            className="h-4 w-4 accent-teal-600"
                          />
                          <span>
                            Attach in-person Singapore Polyclinic / GP referral link to patient
                            summary
                          </span>
                        </label>
                      </div>

                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => setWorkspaceTab('rx')}
                          className="rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-700"
                        >
                          Next: Prescriptions (Rx) →
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}

            {/* TAB 3: PRESCRIPTIONS (RX) & FORMULARY */}
            {workspaceTab === 'rx' && (
              <div key="ws-rx" className="animate-step-enter space-y-5">
                {allergyConflicts.length > 0 && (
                  <div
                    role="alert"
                    className="rounded-2xl border-2 border-rose-500 bg-rose-50 p-4 text-sm text-rose-900"
                  >
                    <p className="flex items-center gap-2 font-bold text-rose-800">
                      <AlertOctagon className="h-5 w-5 text-rose-600" />
                      <span>DRUG-ALLERGY CONFLICT — PUBLISHING BLOCKED</span>
                    </p>
                    <ul className="mt-2 space-y-1 text-xs">
                      {allergyConflicts.map((c) => (
                        <li key={`${c.medicationName}-${c.matchedAllergy}`}>
                          • <strong>{c.medicationName}</strong> conflicts with{' '}
                          <strong>{c.matchedAllergy}</strong> — {c.reason}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Active Prescription Cart */}
                <div className="rounded-2xl border border-slate-200 p-5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-slate-900">
                      Active Prescription ({prescriptions.length} item
                      {prescriptions.length === 1 ? '' : 's'})
                    </h3>
                    <span className="text-sm font-bold text-teal-800">
                      Medication Subtotal: SGD {medsTotal.toFixed(2)}
                    </span>
                  </div>

                  {prescriptions.length === 0 ? (
                    <p className="mt-3 text-sm text-slate-500">
                      No medications added yet. Pick from the formulary below or enter a custom item.
                    </p>
                  ) : (
                    <div className="mt-3 space-y-2.5">
                      {prescriptions.map((rx) => {
                        const conflict = allergyConflicts.find((c) => c.medicationName === rx.name);
                        return (
                          <div
                            key={rx.id}
                            className={`flex items-start justify-between gap-3 rounded-xl border p-3.5 ${
                              conflict
                                ? 'border-rose-400 bg-rose-50'
                                : 'border-slate-200 bg-slate-50/70'
                            }`}
                          >
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="text-sm font-bold text-slate-900">{rx.name}</p>
                                <span className="text-xs font-semibold text-teal-800">
                                  SGD {rx.price.toFixed(2)}
                                </span>
                                {conflict && (
                                  <span className="rounded-full bg-rose-600 px-2 py-0.5 text-[10px] font-bold text-white">
                                    CONFLICT: {conflict.matchedAllergy}
                                  </span>
                                )}
                              </div>
                              <p className="mt-1 text-xs text-slate-700">
                                {rx.dosage} · {rx.frequency} · {rx.duration}
                              </p>
                              <p className="mt-0.5 text-xs text-slate-500">{rx.instructions}</p>
                            </div>
                            {!isCompleted && (
                              <button
                                type="button"
                                onClick={() =>
                                  setPrescriptions((prev) => prev.filter((p) => p.id !== rx.id))
                                }
                                aria-label={`Remove ${rx.name}`}
                                className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-100 hover:text-rose-700"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {!isCompleted && (
                  <>
                    {/* Searchable Formulary */}
                    <div className="space-y-3 rounded-2xl border border-slate-200 p-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-sm font-bold text-slate-900">
                          Singapore Primary-Care Formulary
                        </h3>
                        <div className="relative w-full sm:w-60">
                          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                          <input
                            type="text"
                            value={rxSearch}
                            onChange={(e) => setRxSearch(e.target.value)}
                            placeholder="Search formulary..."
                            className="w-full rounded-xl border border-slate-300 py-2 pr-3 pl-9 text-sm focus:border-teal-600 focus:outline-none"
                          />
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {(['All', 'Analgesics', 'Respiratory', 'GI', 'Allergy', 'Antibiotics'] as const).map(
                          (cat) => (
                            <button
                              key={cat}
                              type="button"
                              onClick={() => setRxCategory(cat)}
                              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                                rxCategory === cat
                                  ? 'bg-slate-900 text-white'
                                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                              }`}
                            >
                              {cat}
                            </button>
                          )
                        )}
                      </div>

                      <div className="grid gap-2.5 sm:grid-cols-2">
                        {filteredFormulary.map((med) => {
                          const preCheck = aiClinicalProvider.checkAllergyConflicts(allergies, [
                            med,
                          ]);
                          const hasRisk = preCheck.length > 0;
                          return (
                            <div
                              key={med.name}
                              className={`flex flex-col justify-between rounded-xl border p-3.5 ${
                                hasRisk
                                  ? 'border-rose-200 bg-rose-50/40'
                                  : 'border-slate-200 bg-white'
                              }`}
                            >
                              <div>
                                <div className="flex items-start justify-between gap-2">
                                  <p className="text-sm font-semibold text-slate-900">{med.name}</p>
                                  <span className="shrink-0 text-xs font-bold text-slate-700">
                                    S${med.price}
                                  </span>
                                </div>
                                <p className="mt-1 text-xs text-slate-600">
                                  {med.dosage} · {med.frequency}
                                </p>
                                {hasRisk && (
                                  <p className="mt-1.5 text-xs font-bold text-rose-700">
                                    ⚠ Allergy Risk: {preCheck[0].matchedAllergy}
                                  </p>
                                )}
                              </div>
                              <button
                                type="button"
                                onClick={() => addFormularyMed(med)}
                                className={`mt-3 w-full rounded-lg py-1.5 text-xs font-semibold ${
                                  hasRisk
                                    ? 'border border-rose-300 bg-white text-rose-700 hover:bg-rose-50'
                                    : 'bg-teal-50 text-teal-800 hover:bg-teal-100'
                                }`}
                              >
                                + Add to Rx
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Custom Medication Builder */}
                    <div className="space-y-3 rounded-2xl border border-slate-200 p-5">
                      <h3 className="text-sm font-bold text-slate-900">Add Custom Medication</h3>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <input
                          type="text"
                          placeholder="Medication name & strength"
                          value={customName}
                          onChange={(e) => setCustomName(e.target.value)}
                          className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm sm:col-span-2"
                        />
                        <input
                          type="text"
                          placeholder="Dosage (e.g. 1 tablet)"
                          value={customDosage}
                          onChange={(e) => setCustomDosage(e.target.value)}
                          className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                        />
                        <input
                          type="text"
                          placeholder="Frequency (e.g. Twice daily)"
                          value={customFreq}
                          onChange={(e) => setCustomFreq(e.target.value)}
                          className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                        />
                        <input
                          type="text"
                          placeholder="Duration (e.g. 5 days)"
                          value={customDuration}
                          onChange={(e) => setCustomDuration(e.target.value)}
                          className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                        />
                        <input
                          type="number"
                          min={0}
                          placeholder="Price (SGD)"
                          value={customPrice}
                          onChange={(e) => setCustomPrice(e.target.value)}
                          className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                        />
                        <input
                          type="text"
                          placeholder="Special instructions"
                          value={customInstructions}
                          onChange={(e) => setCustomInstructions(e.target.value)}
                          className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm sm:col-span-2"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={addCustomMed}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <Plus className="h-4 w-4" />
                        <span>Add Custom Medication</span>
                      </button>
                    </div>

                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => setWorkspaceTab('finalize')}
                        className="rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-700"
                      >
                        Next: e-MC & Finalize →
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}

            {/* TAB 4: E-MC & FINALIZE */}
            {workspaceTab === 'finalize' && (
              <div key="ws-finalize" className="animate-step-enter space-y-6">
                {isCompleted ? (
                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-sm text-emerald-900">
                    <p className="flex items-center gap-2 font-bold">
                      <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                      <span>This consultation has already been published.</span>
                    </p>
                    {consultation.mc && (
                      <p className="mt-2">
                        Issued e-MC: <strong>{consultation.mc.mcNumber}</strong> ({consultation.mc.days}{' '}
                        days: {consultation.mc.startDate} to {consultation.mc.endDate})
                      </p>
                    )}
                  </div>
                ) : (
                  <>
                    <div className="rounded-2xl border border-slate-200 p-5">
                      <label className="flex cursor-pointer items-center gap-2.5 text-base font-bold text-slate-900">
                        <input
                          type="checkbox"
                          checked={issueMc}
                          onChange={(e) => setIssueMc(e.target.checked)}
                          className="h-4 w-4 accent-teal-600"
                        />
                        <span>Issue Digital Medical Certificate (e-MC)</span>
                      </label>

                      {issueMc && (
                        <div className="mt-4 space-y-4">
                          <div className="grid gap-4 sm:grid-cols-2">
                            <div>
                              <label className="block text-sm font-medium text-slate-700">
                                Start Date
                              </label>
                              <input
                                type="date"
                                value={mcStartDate}
                                onChange={(e) => setMcStartDate(e.target.value)}
                                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                              />
                            </div>
                            <div>
                              <label className="block text-sm font-medium text-slate-700">
                                Number of Days
                              </label>
                              <div className="mt-1.5 flex items-center gap-2">
                                {[1, 2, 3, 5].map((d) => (
                                  <button
                                    key={d}
                                    type="button"
                                    onClick={() => setMcDays(d)}
                                    className={`rounded-xl border px-3 py-2 text-xs font-bold ${
                                      mcDays === d
                                        ? 'border-teal-600 bg-teal-600 text-white'
                                        : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                                    }`}
                                  >
                                    {d}d
                                  </button>
                                ))}
                                <input
                                  type="number"
                                  min={1}
                                  max={14}
                                  value={mcDays}
                                  onChange={(e) => setMcDays(Math.max(1, Number(e.target.value) || 1))}
                                  className="w-16 rounded-xl border border-slate-300 px-2.5 py-2 text-center text-sm"
                                />
                              </div>
                            </div>
                          </div>

                          <div>
                            <label className="block text-sm font-medium text-slate-700">
                              Certificate Remarks
                            </label>
                            <textarea
                              rows={3}
                              value={mcRemarks}
                              onChange={(e) => setMcRemarks(e.target.value)}
                              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                            />
                          </div>

                          {/* Live e-MC Mini Preview */}
                          <div className="rounded-xl border border-teal-200 bg-teal-50/50 p-4 text-xs text-slate-700">
                            <p className="font-bold text-teal-900">Live Digital e-MC Preview</p>
                            <p className="mt-1">
                              Certifies <strong>{consultation.patientName}</strong> unfit for duty /
                              school for <strong>{mcDays} day(s)</strong> ({mcStartDate} to{' '}
                              {addDaysIso(mcStartDate, mcDays)}).
                            </p>
                            <p className="mt-1 text-slate-500">
                              Signed by {user?.username} · MCR {user?.licenseNo || 'MCR-18492A'}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Pre-Publish Review & Safety Checklist */}
                    <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-5 space-y-3 text-sm">
                      <h3 className="font-bold text-slate-900">Pre-Publish Clinical Review</h3>
                      <div className="space-y-1.5 text-xs">
                        <p className={diagnosis.trim() ? 'text-emerald-700 font-semibold' : 'text-rose-700 font-semibold'}>
                          {diagnosis.trim()
                            ? `✓ Diagnosis: ${diagnosis}`
                            : '✕ Primary Diagnosis is still empty (complete in SOAP & Dx tab)'}
                        </p>
                        <p className={allergyConflicts.length === 0 ? 'text-emerald-700 font-semibold' : 'text-rose-700 font-semibold'}>
                          {allergyConflicts.length === 0
                            ? '✓ Allergy Safety Check Passed (0 drug conflicts)'
                            : `✕ ${allergyConflicts.length} Drug-Allergy Conflict(s) must be resolved`}
                        </p>
                        <p className="text-slate-700">
                          • Prescriptions: <strong>{prescriptions.length} item(s)</strong> (SGD{' '}
                          {medsTotal.toFixed(2)})
                        </p>
                        <p className="text-slate-700">
                          • Estimated Patient Bill: <strong>SGD {(consultFee + medsTotal).toFixed(2)}</strong>{' '}
                          (+ SGD 8 if doorstep delivery selected)
                        </p>
                      </div>

                      <button
                        type="button"
                        disabled={publishing || !diagnosis.trim() || allergyConflicts.length > 0}
                        onClick={handlePublish}
                        className="mt-3 w-full rounded-xl bg-teal-600 px-5 py-3 text-sm font-semibold text-white shadow-xs hover:bg-teal-700 disabled:opacity-40"
                      >
                        {publishing
                          ? 'Publishing Clinical Record...'
                          : 'Complete Consultation & Publish Summary / e-MC / Invoice'}
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
