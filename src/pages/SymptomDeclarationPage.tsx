import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { BodyMap, BODY_PART_REGIONS } from '@/components/BodyMap';
import { useAuth } from '@/contexts/AuthContext';
import { dataProvider } from '@/services/dataProvider';
import type { BodyPartId, SymptomType } from '@/types/models';

const SYMPTOM_OPTIONS: SymptomType[] = [
  'Pain',
  'Numbness',
  'Pressure',
  'Burning',
  'Tightness',
  'Fatigue',
  'Trembling',
  'Tension',
];

export function SymptomDeclarationPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [selectedParts, setSelectedParts] = useState<BodyPartId[]>([]);
  const [selectedSymptoms, setSelectedSymptoms] = useState<SymptomType[]>([]);
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const togglePart = (part: BodyPartId) => {
    setSelectedParts((prev) =>
      prev.includes(part) ? prev.filter((item) => item !== part) : [...prev, part]
    );
  };

  const toggleSymptom = (symptom: SymptomType) => {
    setSelectedSymptoms((prev) =>
      prev.includes(symptom)
        ? prev.filter((item) => item !== symptom)
        : [...prev, symptom]
    );
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || submitting) return;
    setError(null);

    if (selectedParts.length === 0 || selectedSymptoms.length === 0) {
      setError('Please select at least one body area and one symptom.');
      return;
    }

    setSubmitting(true);
    try {
      await dataProvider.submitSymptomReport(
        user.uid,
        selectedParts,
        selectedSymptoms,
        notes
      );
      navigate('/chat');
    } catch {
      setError('Unable to save your symptom report. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Symptom Declaration</h1>
        <p className="mt-1 text-sm text-slate-600">
          Select the areas where you feel discomfort and check all symptoms that apply.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="grid gap-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:grid-cols-2"
      >
        <div className="flex flex-col items-center justify-center rounded-xl bg-slate-50 p-6">
          <BodyMap selected={selectedParts} onToggle={togglePart} />
          <div className="mt-4 flex flex-wrap justify-center gap-1.5">
            {selectedParts.length === 0 ? (
              <span className="text-xs text-slate-500">No body area selected yet</span>
            ) : (
              selectedParts.map((id) => {
                const label =
                  BODY_PART_REGIONS.find((region) => region.id === id)?.label ?? id;
                return (
                  <span
                    key={id}
                    className="rounded-full bg-teal-100 px-2.5 py-0.5 text-xs font-medium text-teal-800"
                  >
                    {label}
                  </span>
                );
              })
            )}
          </div>
        </div>

        <div className="flex flex-col justify-between space-y-6">
          <div className="space-y-5">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Symptoms</h2>
              <div className="mt-3 grid grid-cols-2 gap-2.5">
                {SYMPTOM_OPTIONS.map((symptom) => {
                  const active = selectedSymptoms.includes(symptom);
                  return (
                    <label
                      key={symptom}
                      className={`flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2 text-sm transition-colors ${
                        active
                          ? 'border-teal-600 bg-teal-50 font-medium text-teal-900'
                          : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={active}
                        onChange={() => toggleSymptom(symptom)}
                        className="accent-teal-600"
                      />
                      <span>{symptom}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div>
              <label htmlFor="symptom-notes" className="block text-sm font-medium text-slate-700">
                Additional Notes (Optional)
              </label>
              <textarea
                id="symptom-notes"
                rows={4}
                maxLength={500}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Duration, severity, triggers, or current medication..."
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-50"
          >
            {submitting ? 'Submitting...' : 'Save & Continue to Doctor Chat'}
          </button>
        </div>
      </form>
    </div>
  );
}
