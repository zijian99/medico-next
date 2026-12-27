import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  isFirebaseEmulatorEnabled,
  isMockBackendEnabled,
} from '@/lib/firebase';
import { dataProvider } from '@/services/dataProvider';
import type {
  MedicalProfile,
  RegisterInput,
  UpdateProfileInput,
  UserProfile,
  UserRole,
} from '@/types/models';

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  backendMode: 'mock' | 'emulator' | 'firebase';
  signIn: (email: string, password: string, role: UserRole) => Promise<UserProfile>;
  registerPatient: (input: RegisterInput) => Promise<UserProfile>;
  signOut: () => Promise<void>;
  updateProfile: (input: UpdateProfileInput) => Promise<UserProfile>;
  updateMedicalProfile: (medicalProfile: MedicalProfile) => Promise<UserProfile>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = dataProvider.subscribeAuth((profile) => {
      setUser(profile);
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  const signIn = useCallback(
    async (email: string, password: string, role: UserRole) => {
      const profile = await dataProvider.signIn(email, password, role);
      setUser(profile);
      return profile;
    },
    []
  );

  const registerPatient = useCallback(async (input: RegisterInput) => {
    const profile = await dataProvider.registerPatient(input);
    setUser(profile);
    return profile;
  }, []);

  const signOut = useCallback(async () => {
    await dataProvider.signOut();
    setUser(null);
  }, []);

  const updateProfile = useCallback(
    async (input: UpdateProfileInput) => {
      if (!user) throw new Error('Please sign in first.');
      const updated = await dataProvider.updatePatientProfile(user.uid, input);
      setUser(updated);
      return updated;
    },
    [user]
  );

  const updateMedicalProfile = useCallback(
    async (medicalProfile: MedicalProfile) => {
      if (!user) throw new Error('Please sign in first.');
      const updated = await dataProvider.updateMedicalProfile(user.uid, medicalProfile);
      setUser(updated);
      return updated;
    },
    [user]
  );

  const changePassword = useCallback(
    async (currentPassword: string, newPassword: string) => {
      await dataProvider.changePassword(currentPassword, newPassword);
    },
    []
  );

  const backendMode: AuthContextValue['backendMode'] = isMockBackendEnabled
    ? 'mock'
    : isFirebaseEmulatorEnabled
      ? 'emulator'
      : 'firebase';

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      backendMode,
      signIn,
      registerPatient,
      signOut,
      updateProfile,
      updateMedicalProfile,
      changePassword,
    }),
    [
      user,
      loading,
      backendMode,
      signIn,
      registerPatient,
      signOut,
      updateProfile,
      updateMedicalProfile,
      changePassword,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider.');
  return ctx;
}
