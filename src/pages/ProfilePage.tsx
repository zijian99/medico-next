import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { HeartPulse, KeyRound, Plus, ShieldAlert, User, X } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import type { BloodType, MedicalProfile } from '@/types/models';

const BLOOD_TYPES: BloodType[] = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'Unknown'];

function TagListEditor({
  label,
  placeholder,
  values,
  tone = 'teal',
  onChange,
}: {
  label: string;
  placeholder: string;
  values: string[];
  tone?: 'rose' | 'teal';
  onChange: (next: string[]) => void;
}) {
  const [draft, setDraft] = useState('');

  const addTag = () => {
    const cleaned = draft.trim();
    if (!cleaned) return;
    if (!values.includes(cleaned)) {
      onChange([...values, cleaned]);
    }
    setDraft('');
  };

  return (
    <div>
      <label className="block text-sm font-medium text-slate-700">{label}</label>
      <div className="mt-1.5 flex gap-2">
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              addTag();
            }
          }}
          placeholder={placeholder}
          className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
        />
        <button
          type="button"
          onClick={addTag}
          className="inline-flex items-center gap-1 rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <Plus className="h-4 w-4" />
          Add
        </button>
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {values.length === 0 ? (
          <span className="text-xs text-slate-400">None recorded</span>
        ) : (
          values.map((tag) => (
            <span
              key={tag}
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
                tone === 'rose'
                  ? 'bg-rose-100 text-rose-800'
                  : 'bg-teal-50 text-teal-800'
              }`}
            >
              {tag}
              <button
                type="button"
                aria-label={`Remove ${tag}`}
                onClick={() => onChange(values.filter((v) => v !== tag))}
                className="rounded-full p-0.5 hover:bg-black/10"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))
        )}
      </div>
    </div>
  );
}

export function ProfilePage() {
  const { user, updateProfile, updateMedicalProfile, changePassword, signOut } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [tab, setTab] = useState<'medical' | 'account' | 'security'>('medical');

  const initialMed: MedicalProfile = user?.medicalProfile ?? {
    allergies: [],
    chronicConditions: [],
    currentMedications: [],
    bloodType: 'Unknown',
    emergencyContact: { name: '', relationship: '', phone: '' },
  };

  const [allergies, setAllergies] = useState<string[]>(initialMed.allergies);
  const [conditions, setConditions] = useState<string[]>(initialMed.chronicConditions);
  const [medications, setMedications] = useState<string[]>(initialMed.currentMedications);
  const [bloodType, setBloodType] = useState<BloodType>(initialMed.bloodType);
  const [ecName, setEcName] = useState(initialMed.emergencyContact.name);
  const [ecRel, setEcRel] = useState(initialMed.emergencyContact.relationship);
  const [ecPhone, setEcPhone] = useState(initialMed.emergencyContact.phone);
  const [savingMedical, setSavingMedical] = useState(false);

  const [username, setUsername] = useState(user?.username ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [postalCode, setPostalCode] = useState(user?.postalCode ?? '');
  const [profilePassword, setProfilePassword] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [savingPwd, setSavingPwd] = useState(false);

  const handleSaveMedical = async (e: FormEvent) => {
    e.preventDefault();
    if (savingMedical) return;
    setSavingMedical(true);
    try {
      await updateMedicalProfile({
        allergies,
        chronicConditions: conditions,
        currentMedications: medications,
        bloodType,
        emergencyContact: {
          name: ecName.trim(),
          relationship: ecRel.trim(),
          phone: ecPhone.trim(),
        },
      });
      toast('Medical profile saved and synced for upcoming consultations.', 'success');
    } catch {
      toast('Unable to save medical profile.', 'error');
    } finally {
      setSavingMedical(false);
    }
  };

  const handleProfileSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (savingProfile) return;
    if (!/^\d{6}$/.test(postalCode.trim())) {
      toast('Postal code must be 6 digits.', 'error');
      return;
    }
    setSavingProfile(true);
    try {
      await updateProfile({
        username: username.trim(),
        email: email.trim(),
        postalCode: postalCode.trim(),
        currentPassword: profilePassword,
      });
      setProfilePassword('');
      toast('Account profile updated.', 'success');
    } catch {
      toast('Unable to update account. Please verify your current password.', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (savingPwd) return;
    if (newPassword.length < 8) {
      toast('New password must be at least 8 characters.', 'error');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      toast('New passwords do not match.', 'error');
      return;
    }
    setSavingPwd(true);
    try {
      await changePassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      toast('Password updated. Please sign in again.', 'success');
      await signOut();
      navigate('/login', { replace: true });
    } catch {
      toast('Unable to update password. Please check your current password.', 'error');
    } finally {
      setSavingPwd(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Health Profile & Settings</h1>
        <p className="mt-1 text-sm text-slate-600">
          Doctors automatically see your allergy alerts and medical history during consultations.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'medical', label: 'Medical Profile', icon: HeartPulse },
            { id: 'account', label: 'Account Details', icon: User },
            { id: 'security', label: 'Password & Security', icon: KeyRound },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
                tab === item.id
                  ? 'bg-teal-600 text-white shadow-xs'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {tab === 'medical' && (
        <form key="tab-medical" onSubmit={handleSaveMedical} className="animate-step-enter card-surface space-y-6 p-6 sm:p-8">
          <div className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50/70 p-4 text-xs text-rose-900">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            <span>
              <strong>Medication Safety:</strong> Allergies entered below are pinned in red inside
              the doctor&apos;s consultation workbench before any prescription is issued.
            </span>
          </div>

          <TagListEditor
            label="Drug & Food Allergies"
            placeholder="e.g. Penicillin, Ibuprofen, Peanuts"
            values={allergies}
            tone="rose"
            onChange={setAllergies}
          />

          <TagListEditor
            label="Chronic Medical Conditions"
            placeholder="e.g. Asthma, Hypertension, Allergic Rhinitis"
            values={conditions}
            onChange={setConditions}
          />

          <TagListEditor
            label="Current Regular Medications"
            placeholder="e.g. Cetirizine 10mg PRN"
            values={medications}
            onChange={setMedications}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="blood-type" className="block text-sm font-medium text-slate-700">
                Blood Type
              </label>
              <select
                id="blood-type"
                value={bloodType}
                onChange={(e) => setBloodType(e.target.value as BloodType)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
              >
                {BLOOD_TYPES.map((bt) => (
                  <option key={bt} value={bt}>
                    {bt}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="border-t border-slate-200 pt-5">
            <h2 className="text-sm font-bold text-slate-900">Emergency Contact</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              <input
                type="text"
                placeholder="Contact Name"
                value={ecName}
                onChange={(e) => setEcName(e.target.value)}
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
              />
              <input
                type="text"
                placeholder="Relationship"
                value={ecRel}
                onChange={(e) => setEcRel(e.target.value)}
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
              />
              <input
                type="tel"
                placeholder="+65 9xxx xxxx"
                value={ecPhone}
                onChange={(e) => setEcPhone(e.target.value)}
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={savingMedical}
            className="rounded-xl bg-teal-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-50"
          >
            {savingMedical ? 'Saving...' : 'Save Medical Profile'}
          </button>
        </form>
      )}

      {tab === 'account' && (
        <form key="tab-account" onSubmit={handleProfileSubmit} className="animate-step-enter card-surface max-w-xl space-y-4 p-6 sm:p-8">
          <h2 className="text-base font-bold text-slate-900">Contact & Address Details</h2>
          <div>
            <label htmlFor="prof-name" className="block text-sm font-medium text-slate-700">
              Full Name
            </label>
            <input
              id="prof-name"
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-teal-600 focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="prof-email" className="block text-sm font-medium text-slate-700">
              Email
            </label>
            <input
              id="prof-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-teal-600 focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="prof-postal" className="block text-sm font-medium text-slate-700">
              Singapore Postal Code
            </label>
            <input
              id="prof-postal"
              type="text"
              inputMode="numeric"
              maxLength={6}
              required
              value={postalCode}
              onChange={(e) => setPostalCode(e.target.value.replace(/\D/g, ''))}
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-teal-600 focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="prof-pwd" className="block text-sm font-medium text-slate-700">
              Current Password (Required to Confirm)
            </label>
            <input
              id="prof-pwd"
              type="password"
              autoComplete="current-password"
              maxLength={128}
              required
              value={profilePassword}
              onChange={(e) => setProfilePassword(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-teal-600 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={savingProfile}
            className="rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-50"
          >
            {savingProfile ? 'Saving...' : 'Save Account Changes'}
          </button>
        </form>
      )}

      {tab === 'security' && (
        <form key="tab-security" onSubmit={handlePasswordSubmit} className="animate-step-enter card-surface max-w-xl space-y-4 p-6 sm:p-8">
          <h2 className="text-base font-bold text-slate-900">Change Password</h2>
          <p className="text-xs text-slate-500">
            For account security, you will be signed out after updating your password.
          </p>
          <div>
            <label htmlFor="cur-pwd" className="block text-sm font-medium text-slate-700">
              Current Password
            </label>
            <input
              id="cur-pwd"
              type="password"
              autoComplete="current-password"
              maxLength={128}
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-teal-600 focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="new-pwd" className="block text-sm font-medium text-slate-700">
              New Password
            </label>
            <input
              id="new-pwd"
              type="password"
              autoComplete="new-password"
              maxLength={128}
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-teal-600 focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="confirm-new-pwd" className="block text-sm font-medium text-slate-700">
              Confirm New Password
            </label>
            <input
              id="confirm-new-pwd"
              type="password"
              autoComplete="new-password"
              maxLength={128}
              required
              value={confirmNewPassword}
              onChange={(e) => setConfirmNewPassword(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-teal-600 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={savingPwd}
            className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
          >
            {savingPwd ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      )}
    </div>
  );
}
