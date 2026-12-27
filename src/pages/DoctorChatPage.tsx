import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Activity,
  CheckCircle2,
  Clock,
  CreditCard,
  FileCheck2,
  Mic,
  MicOff,
  Send,
  XCircle,
} from 'lucide-react';
import { getBodyPartLabel } from '@/components/BodyMap';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { dataProvider } from '@/services/dataProvider';
import type { ChatMessage, Consultation } from '@/types/models';

interface BrowserSpeechRecognition {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start: () => void;
  stop: () => void;
  onresult: ((event: { results: ArrayLike<{ 0: { transcript: string } }> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
}

type SpeechRecognitionCtor = new () => BrowserSpeechRecognition;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

const QUICK_PATIENT_REPLIES = [
  'No fever so far',
  'Symptoms started yesterday',
  'I need an MC for work/school',
  'I have no other medications',
];

export function DoctorChatPage() {
  const { id: routeId } = useParams();
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [consultationId, setConsultationId] = useState<string | null>(routeId ?? null);
  const [consultation, setConsultation] = useState<Consultation | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(true);
  const [listening, setListening] = useState(false);

  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let active = true;
    async function resolveSession() {
      if (!user) return;
      if (routeId) {
        setConsultationId(routeId);
        setLoading(false);
        return;
      }
      try {
        const list = await dataProvider.listConsultationsForPatient(user.uid);
        if (!active) return;
        const current = list.find(
          (item) => item.status === 'in_progress' || item.status === 'waiting'
        );
        setConsultationId(current?.id ?? null);
      } catch (err) {
        console.error('Failed to resolve consultation:', err);
      } finally {
        if (active) setLoading(false);
      }
    }
    resolveSession();
    return () => {
      active = false;
    };
  }, [user, routeId]);

  useEffect(() => {
    if (!consultationId) return;
    const unsubConsult = dataProvider.subscribeConsultation(consultationId, setConsultation);
    const unsubMsgs = dataProvider.subscribeMessages(consultationId, setMessages);
    return () => {
      unsubConsult();
      unsubMsgs();
    };
  }, [consultationId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages.length]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  const handleSend = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !consultation || !draft.trim() || consultation.status === 'completed') return;
    const text = draft.trim();
    setDraft('');
    try {
      await dataProvider.sendMessage(
        consultation.id,
        { id: user.uid, name: user.username, role: 'patient' },
        text
      );
    } catch {
      toast('Message failed to send.', 'error');
    }
  };

  const toggleVoiceInput = () => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      toast('Speech recognition is not supported in this browser.', 'error');
      return;
    }
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    const recognition = new Ctor();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-US';
    recognition.onresult = (event) => {
      const transcript = Array.from(event.results)
        .map((item) => item[0]?.transcript ?? '')
        .join('');
      setDraft(transcript);
    };
    recognition.onerror = () => setListening(false);
    recognition.onend = () => setListening(false);
    recognitionRef.current = recognition;
    recognition.start();
    setListening(true);
  };

  const handleCancelQueue = async () => {
    if (!consultation) return;
    try {
      await dataProvider.cancelConsultation(consultation.id);
      toast('Left consultation queue.', 'info');
      navigate('/dashboard');
    } catch {
      toast('Unable to cancel queue right now.', 'error');
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-teal-600" />
      </div>
    );
  }

  if (!consultation) {
    return (
      <div className="card-surface mx-auto max-w-lg p-8 text-center">
        <Activity className="mx-auto h-10 w-10 text-teal-600" />
        <h1 className="mt-4 text-xl font-bold text-slate-900">No Active Consultation</h1>
        <p className="mt-2 text-sm text-slate-600">
          Complete a quick pre-consultation triage to join a doctor&apos;s live queue.
        </p>
        <Link
          to="/triage"
          className="mt-5 inline-flex rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-700"
        >
          Start Pre-Consultation Triage
        </Link>
      </div>
    );
  }

  const isClosed = consultation.status === 'completed' || consultation.status === 'cancelled';

  return (
    <div className="grid gap-5 lg:grid-cols-12">
      <div className="flex h-[calc(100vh-10.5rem)] min-h-[600px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm lg:col-span-8">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-bold text-slate-900">
                {consultation.doctorName}
              </h1>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  consultation.status === 'in_progress'
                    ? 'bg-emerald-100 text-emerald-800'
                    : consultation.status === 'waiting'
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-slate-100 text-slate-600'
                }`}
              >
                {consultation.status === 'waiting'
                  ? 'Waiting in Queue'
                  : consultation.status === 'in_progress'
                    ? 'In Consultation'
                    : consultation.status}
              </span>
            </div>
            <p className="text-xs text-slate-500">
              {consultation.doctorSpecialty} · MCR {consultation.doctorLicenseNo}
            </p>
          </div>

          <div className="flex items-center gap-2">
            {consultation.status === 'waiting' && (
              <button
                type="button"
                onClick={handleCancelQueue}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
              >
                <XCircle className="h-3.5 w-3.5" />
                <span>Leave Queue</span>
              </button>
            )}
            {consultation.status === 'completed' && (
              <Link
                to={`/billing/${consultation.id}`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-700"
              >
                <CreditCard className="h-3.5 w-3.5" />
                <span>Summary & Checkout</span>
              </Link>
            )}
          </div>
        </div>

        {consultation.status === 'waiting' && (
          <div className="flex items-center gap-2 border-b border-amber-200 bg-amber-50 px-5 py-2.5 text-xs text-amber-900">
            <Clock className="h-4 w-4 shrink-0 text-amber-700" />
            <span>
              Your symptom report has been forwarded. The doctor will accept your session shortly —
              you can add extra details below while waiting.
            </span>
          </div>
        )}

        {consultation.status === 'completed' && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-200 bg-emerald-50 px-5 py-3 text-xs text-emerald-900">
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              Consultation completed by {consultation.doctorName}.
            </span>
            <div className="flex gap-2">
              {consultation.mc && (
                <Link
                  to={`/records/mc/${consultation.id}`}
                  className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 font-semibold text-emerald-900 shadow-xs"
                >
                  <FileCheck2 className="h-3.5 w-3.5" />
                  View e-MC
                </Link>
              )}
              <Link
                to={`/billing/${consultation.id}`}
                className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-2.5 py-1 font-semibold text-white"
              >
                Proceed to Billing
              </Link>
            </div>
          </div>
        )}

        <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50/70 p-5">
          {messages.map((msg) => {
            const isMine = msg.senderId === user?.uid;
            if (msg.senderRole === 'system') {
              return (
                <div key={msg.id} className="flex justify-center">
                  <div className="max-w-lg rounded-xl bg-slate-200/75 px-3.5 py-1.5 text-center text-xs text-slate-700">
                    {msg.text}
                  </div>
                </div>
              );
            }
            return (
              <div
                key={msg.id}
                className={`animate-msg-in flex ${isMine ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm shadow-xs ${
                    isMine
                      ? 'rounded-br-sm bg-teal-600 text-white'
                      : 'rounded-bl-sm border border-slate-200 bg-white text-slate-900'
                  }`}
                >
                  <div className="flex items-center justify-between gap-4">
                    <span
                      className={`text-[11px] font-semibold ${
                        isMine ? 'text-teal-100' : 'text-slate-500'
                      }`}
                    >
                      {msg.senderName}
                    </span>
                    <span
                      className={`text-[10px] ${
                        isMine ? 'text-teal-200' : 'text-slate-400'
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

        {!isClosed && (
          <div className="border-t border-slate-200 bg-white p-3">
            <div className="mb-2 flex flex-wrap gap-1.5">
              {QUICK_PATIENT_REPLIES.map((phrase) => (
                <button
                  key={phrase}
                  type="button"
                  onClick={() => setDraft((prev) => (prev ? `${prev} ${phrase}` : phrase))}
                  className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:border-teal-300 hover:text-teal-800"
                >
                  + {phrase}
                </button>
              ))}
            </div>
            <form onSubmit={handleSend} className="flex items-center gap-2">
              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder={
                  listening ? 'Listening... speak clearly into microphone' : 'Write a message to your doctor...'
                }
                className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-teal-600 focus:outline-none"
              />
              <button
                type="button"
                onClick={toggleVoiceInput}
                aria-label={listening ? 'Stop voice dictation' : 'Start voice dictation'}
                className={`rounded-xl border p-2.5 transition-colors ${
                  listening
                    ? 'animate-pulse border-rose-400 bg-rose-50 text-rose-600'
                    : 'border-slate-300 text-slate-600 hover:bg-slate-50'
                }`}
              >
                {listening ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
              </button>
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
      </div>

      <aside className="space-y-4 lg:col-span-4">
        <div className="card-surface p-5">
          <h2 className="text-sm font-bold text-slate-900">Attached Symptom Summary</h2>
          {consultation.symptomReport ? (
            <div className="mt-3 space-y-3 text-xs text-slate-600">
              <div>
                <span className="font-semibold text-slate-800">Areas:</span>
                <div className="mt-1 flex flex-wrap gap-1">
                  {consultation.symptomReport.bodyParts.map((part) => (
                    <span
                      key={part}
                      className="rounded-full bg-teal-50 px-2 py-0.5 font-medium text-teal-800"
                    >
                      {getBodyPartLabel(part)}
                    </span>
                  ))}
                </div>
              </div>
              <p>
                <strong className="text-slate-800">Symptoms:</strong>{' '}
                {consultation.symptomReport.symptoms.join(', ')}
              </p>
              <p>
                <strong className="text-slate-800">Severity:</strong>{' '}
                {consultation.symptomReport.severity}/10 · {consultation.symptomReport.duration}
              </p>
              {consultation.symptomReport.temperatureC && (
                <p>
                  <strong className="text-slate-800">Temperature:</strong>{' '}
                  {consultation.symptomReport.temperatureC}°C
                </p>
              )}
              {consultation.symptomReport.notes && (
                <p className="rounded-xl bg-slate-50 p-2.5 text-slate-700">
                  {consultation.symptomReport.notes}
                </p>
              )}
            </div>
          ) : (
            <p className="mt-2 text-xs text-slate-500">No symptom diagram attached.</p>
          )}
        </div>

        <div className="card-surface p-5">
          <h2 className="text-sm font-bold text-slate-900">Shared Medical Safety Card</h2>
          <div className="mt-3 space-y-2 text-xs text-slate-600">
            <p>
              <strong className="text-rose-700">Allergies:</strong>{' '}
              {consultation.patientMedicalProfile?.allergies.length
                ? consultation.patientMedicalProfile.allergies.join(', ')
                : 'None recorded'}
            </p>
            <p>
              <strong className="text-slate-800">Conditions:</strong>{' '}
              {consultation.patientMedicalProfile?.chronicConditions.length
                ? consultation.patientMedicalProfile.chronicConditions.join(', ')
                : 'None'}
            </p>
            <p>
              <strong className="text-slate-800">Current Meds:</strong>{' '}
              {consultation.patientMedicalProfile?.currentMedications.length
                ? consultation.patientMedicalProfile.currentMedications.join(', ')
                : 'None'}
            </p>
          </div>
        </div>
      </aside>
    </div>
  );
}
