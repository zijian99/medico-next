import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut, Mic, MicOff, Send } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { dataProvider } from '@/services/dataProvider';
import type { ChatMessage, Consultation, DoctorProfile } from '@/types/models';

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

export function DoctorChatPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [doctors, setDoctors] = useState<DoctorProfile[]>([]);
  const [consultation, setConsultation] = useState<Consultation | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [confirmExit, setConfirmExit] = useState(false);
  const [listening, setListening] = useState(false);

  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!user) return;
      try {
        const [doctorList, existing] = await Promise.all([
          dataProvider.listDoctors(),
          dataProvider.listConsultationsForPatient(user.uid),
        ]);
        if (!active) return;
        setDoctors(doctorList);
        const activeSession = existing.find((item) => item.status === 'active') ?? null;
        setConsultation(activeSession);
      } catch {
        if (active) setError('Unable to load consultations. Please refresh.');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [user]);

  useEffect(() => {
    if (!consultation) return;
    const unsubscribe = dataProvider.subscribeMessages(consultation.id, (nextMessages) => {
      setMessages(nextMessages);
    });
    return unsubscribe;
  }, [consultation]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  const handleStartConsultation = async (doctor: DoctorProfile) => {
    if (!user) return;
    setError(null);
    try {
      const created = await dataProvider.createConsultation(user, doctor);
      setConsultation(created);
    } catch {
      setError('Unable to start a consultation right now.');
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
        { id: user.uid, name: user.username, role: 'patient' },
        text
      );
    } catch {
      setError('Message failed to send. Please try again.');
    }
  };

  const toggleVoiceInput = () => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setError('Speech recognition is not supported in this browser.');
      return;
    }

    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }

    setError(null);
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
    recognition.onerror = () => {
      setListening(false);
    };
    recognition.onend = () => {
      setListening(false);
    };
    recognitionRef.current = recognition;
    recognition.start();
    setListening(true);
  };

  const handleCompleteConsultation = async () => {
    if (!consultation) return;
    try {
      await dataProvider.completeConsultation(consultation.id);
      navigate('/payment');
    } catch {
      setError('Unable to close consultation right now.');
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
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Choose a Doctor</h1>
          <p className="mt-1 text-sm text-slate-600">
            Select an available doctor to start a live consultation session.
          </p>
        </div>

        {error && (
          <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="grid gap-4 md:grid-cols-3">
          {doctors.map((doctor) => (
            <div
              key={doctor.uid}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <div>
                <span className="inline-block rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                  {doctor.available ? 'Available' : 'Busy'}
                </span>
                <h2 className="mt-3 text-lg font-semibold text-slate-900">{doctor.name}</h2>
                <p className="text-sm text-slate-600">{doctor.specialty}</p>
              </div>
              <button
                type="button"
                disabled={!doctor.available}
                onClick={() => handleStartConsultation(doctor)}
                className="mt-5 w-full rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-50"
              >
                Start Consultation
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-[75vh] flex-col rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
        <div>
          <h1 className="text-base font-semibold text-slate-900">
            {consultation.doctorName}
          </h1>
          <p className="text-xs text-slate-500">Live Consultation</p>
        </div>
        <button
          type="button"
          onClick={() => setConfirmExit(true)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          <LogOut className="h-4 w-4" />
          <span>End & Checkout</span>
        </button>
      </div>

      {error && (
        <div role="alert" className="border-b border-red-200 bg-red-50 px-5 py-2 text-xs text-red-700">
          {error}
        </div>
      )}

      <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50 p-5">
        {messages.map((msg) => {
          const isMine = msg.senderId === user?.uid;
          const isSystem = msg.senderRole === 'system';

          if (isSystem) {
            return (
              <div key={msg.id} className="flex justify-center">
                <div className="max-w-lg rounded-lg bg-slate-200/80 px-3 py-1.5 text-center text-xs text-slate-700">
                  {msg.text}
                </div>
              </div>
            );
          }

          return (
            <div
              key={msg.id}
              className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm shadow-xs ${
                  isMine
                    ? 'bg-teal-600 text-white'
                    : 'border border-slate-200 bg-white text-slate-900'
                }`}
              >
                <p
                  className={`text-xs font-medium ${
                    isMine ? 'text-teal-100' : 'text-slate-500'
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

      <form
        onSubmit={handleSend}
        className="flex items-center gap-2 border-t border-slate-200 bg-white p-3"
      >
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Type your message..."
          className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
        />
        <button
          type="button"
          onClick={toggleVoiceInput}
          aria-label={listening ? 'Stop voice input' : 'Start voice input'}
          className={`rounded-lg border p-2 ${
            listening
              ? 'border-red-300 bg-red-50 text-red-600'
              : 'border-slate-300 text-slate-600 hover:bg-slate-50'
          }`}
        >
          {listening ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
        </button>
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700"
        >
          <Send className="h-4 w-4" />
          <span>Send</span>
        </button>
      </form>

      {confirmExit && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
            <h2 className="text-lg font-semibold text-slate-900">
              End this consultation?
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              You will be redirected to the payment summary page.
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmExit(false)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleCompleteConsultation}
                className="rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700"
              >
                End & Proceed
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
