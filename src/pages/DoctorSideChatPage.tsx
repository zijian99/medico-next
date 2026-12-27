import { useEffect, useState, type FormEvent } from 'react';
import { Send } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { dataProvider } from '@/services/dataProvider';
import type { ChatMessage, Consultation } from '@/types/models';

export function DoctorSideChatPage() {
  const { user } = useAuth();
  const [consultations, setConsultations] = useState<Consultation[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!user) return;
      try {
        const list = await dataProvider.listConsultationsForDoctor(user.uid);
        if (!active) return;
        setConsultations(list);
        if (list.length > 0) {
          setSelectedId(list[0].id);
        }
      } catch {
        if (active) setError('Unable to load assigned consultations.');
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
    if (!selectedId) {
      setMessages([]);
      return;
    }
    return dataProvider.subscribeMessages(selectedId, setMessages);
  }, [selectedId]);

  const activeConsultation =
    consultations.find((item) => item.id === selectedId) ?? null;

  const handleSend = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !selectedId || !draft.trim()) return;
    const text = draft.trim();
    setDraft('');
    try {
      await dataProvider.sendMessage(
        selectedId,
        { id: user.uid, name: user.username, role: 'doctor' },
        text
      );
    } catch {
      setError('Unable to send message.');
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-teal-600" />
      </div>
    );
  }

  return (
    <div className="grid h-[75vh] gap-4 md:grid-cols-3">
      <aside className="flex flex-col rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-4 py-3">
          <h1 className="text-sm font-semibold text-slate-900">Patient Consultations</h1>
        </div>
        <div className="flex-1 divide-y divide-slate-100 overflow-y-auto">
          {consultations.length === 0 ? (
            <p className="p-4 text-sm text-slate-500">No consultations assigned yet.</p>
          ) : (
            consultations.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedId(item.id)}
                className={`w-full px-4 py-3 text-left transition-colors ${
                  item.id === selectedId ? 'bg-teal-50' : 'hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-slate-900">
                    {item.patientName}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs ${
                      item.status === 'active'
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {item.status}
                  </span>
                </div>
              </button>
            ))
          )}
        </div>
      </aside>

      <section className="flex flex-col rounded-2xl border border-slate-200 bg-white shadow-sm md:col-span-2">
        <div className="border-b border-slate-200 px-5 py-3">
          <h2 className="text-sm font-semibold text-slate-900">
            {activeConsultation ? activeConsultation.patientName : 'Select a consultation'}
          </h2>
        </div>

        {error && (
          <div role="alert" className="border-b border-red-200 bg-red-50 px-5 py-2 text-xs text-red-700">
            {error}
          </div>
        )}

        <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50 p-5">
          {messages.map((msg) => {
            const isDoctorMsg = msg.senderRole === 'doctor';
            const isSystem = msg.senderRole === 'system';
            if (isSystem) {
              return (
                <div key={msg.id} className="flex justify-center">
                  <span className="rounded-lg bg-slate-200/80 px-3 py-1 text-xs text-slate-700">
                    {msg.text}
                  </span>
                </div>
              );
            }
            return (
              <div
                key={msg.id}
                className={`flex ${isDoctorMsg ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm ${
                    isDoctorMsg
                      ? 'bg-teal-600 text-white'
                      : 'border border-slate-200 bg-white text-slate-900'
                  }`}
                >
                  <p
                    className={`text-xs font-medium ${
                      isDoctorMsg ? 'text-teal-100' : 'text-slate-500'
                    }`}
                  >
                    {msg.senderName}
                  </p>
                  <p className="mt-1 whitespace-pre-wrap">{msg.text}</p>
                </div>
              </div>
            );
          })}
        </div>

        <form
          onSubmit={handleSend}
          className="flex items-center gap-2 border-t border-slate-200 p-3"
        >
          <input
            type="text"
            disabled={!activeConsultation}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Write your clinical advice..."
            className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none disabled:bg-slate-100"
          />
          <button
            type="submit"
            disabled={!activeConsultation}
            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
            <span>Send</span>
          </button>
        </form>
      </section>
    </div>
  );
}
