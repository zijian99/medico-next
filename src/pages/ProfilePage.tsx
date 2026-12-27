import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';

export function ProfilePage() {
  const { user, updateProfile, changePassword, signOut } = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState(user?.username ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [postalCode, setPostalCode] = useState(user?.postalCode ?? '');
  const [profilePassword, setProfilePassword] = useState('');
  const [profileStatus, setProfileStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [pwdStatus, setPwdStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [savingPwd, setSavingPwd] = useState(false);

  const handleProfileSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (savingProfile) return;
    setProfileStatus(null);

    if (!username.trim() || !email.trim() || !postalCode.trim() || !profilePassword) {
      setProfileStatus({ type: 'err', text: 'Please fill in all profile fields.' });
      return;
    }
    if (!/^\d{6}$/.test(postalCode.trim())) {
      setProfileStatus({ type: 'err', text: 'Postal code must be 6 digits.' });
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
      setProfileStatus({ type: 'ok', text: 'Profile updated successfully.' });
    } catch {
      setProfileStatus({
        type: 'err',
        text: 'Unable to update profile. Please check your current password.',
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (savingPwd) return;
    setPwdStatus(null);

    if (newPassword.length < 8) {
      setPwdStatus({ type: 'err', text: 'New password must be at least 8 characters.' });
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setPwdStatus({ type: 'err', text: 'New passwords do not match.' });
      return;
    }
    if (newPassword === currentPassword) {
      setPwdStatus({ type: 'err', text: 'New password must differ from current password.' });
      return;
    }

    setSavingPwd(true);
    try {
      await changePassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      // 改密成功后按安全规范退出当前会话并要求重新登录
      await signOut();
      navigate('/login', { replace: true });
    } catch {
      setPwdStatus({
        type: 'err',
        text: 'Unable to update password. Please verify your current password.',
      });
    } finally {
      setSavingPwd(false);
    }
  };

  return (
    <div className="mx-auto grid max-w-4xl gap-6 md:grid-cols-2">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h1 className="text-lg font-bold text-slate-900">Edit Profile</h1>
        <p className="mt-1 text-xs text-slate-500">
          Re-enter your current password to confirm account changes.
        </p>

        {profileStatus && (
          <div
            role="alert"
            className={`mt-4 rounded-lg border px-3 py-2 text-xs ${
              profileStatus.type === 'ok'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                : 'border-red-200 bg-red-50 text-red-700'
            }`}
          >
            {profileStatus.text}
          </div>
        )}

        <form onSubmit={handleProfileSubmit} className="mt-4 space-y-3.5">
          <div>
            <label htmlFor="prof-name" className="block text-sm font-medium text-slate-700">
              Name
            </label>
            <input
              id="prof-name"
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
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
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="prof-postal" className="block text-sm font-medium text-slate-700">
              Postal Code
            </label>
            <input
              id="prof-postal"
              type="text"
              inputMode="numeric"
              maxLength={6}
              required
              value={postalCode}
              onChange={(e) => setPostalCode(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="prof-pwd" className="block text-sm font-medium text-slate-700">
              Current Password
            </label>
            <input
              id="prof-pwd"
              type="password"
              autoComplete="current-password"
              maxLength={128}
              required
              value={profilePassword}
              onChange={(e) => setProfilePassword(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={savingProfile}
            className="w-full rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-50"
          >
            {savingProfile ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-bold text-slate-900">Change Password</h2>
        <p className="mt-1 text-xs text-slate-500">
          You will be signed out after changing your password.
        </p>

        {pwdStatus && (
          <div
            role="alert"
            className={`mt-4 rounded-lg border px-3 py-2 text-xs ${
              pwdStatus.type === 'ok'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                : 'border-red-200 bg-red-50 text-red-700'
            }`}
          >
            {pwdStatus.text}
          </div>
        )}

        <form onSubmit={handlePasswordSubmit} className="mt-4 space-y-3.5">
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
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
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
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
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
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={savingPwd}
            className="w-full rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
          >
            {savingPwd ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      </section>
    </div>
  );
}
