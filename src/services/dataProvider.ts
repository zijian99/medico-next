import type {
  BodyPartId,
  ChatMessage,
  Consultation,
  DoctorProfile,
  RegisterInput,
  SymptomReport,
  SymptomType,
  UpdateProfileInput,
  UserProfile,
  UserRole,
} from '@/types/models';
import { isMockBackendEnabled } from '@/lib/firebase';
import { firebaseDataProvider } from '@/services/firebaseProvider';
import { mockDataProvider } from '@/services/mockProvider';

export interface MedicoDataProvider {
  subscribeAuth(callback: (profile: UserProfile | null) => void): () => void;
  signIn(email: string, password: string, expectedRole: UserRole): Promise<UserProfile>;
  registerPatient(input: RegisterInput): Promise<UserProfile>;
  signOut(): Promise<void>;
  updatePatientProfile(uid: string, input: UpdateProfileInput): Promise<UserProfile>;
  changePassword(currentPassword: string, newPassword: string): Promise<void>;

  listDoctors(): Promise<DoctorProfile[]>;
  submitSymptomReport(
    patientId: string,
    bodyParts: BodyPartId[],
    symptoms: SymptomType[],
    notes: string
  ): Promise<SymptomReport>;
  listSymptomReports(patientId: string): Promise<SymptomReport[]>;

  createConsultation(
    patient: UserProfile,
    doctor: DoctorProfile
  ): Promise<Consultation>;
  listConsultationsForDoctor(doctorId: string): Promise<Consultation[]>;
  listConsultationsForPatient(patientId: string): Promise<Consultation[]>;
  completeConsultation(consultationId: string): Promise<void>;

  subscribeMessages(
    consultationId: string,
    callback: (messages: ChatMessage[]) => void
  ): () => void;
  sendMessage(
    consultationId: string,
    sender: { id: string; name: string; role: UserRole | 'system' },
    text: string
  ): Promise<void>;
}

export const dataProvider: MedicoDataProvider = isMockBackendEnabled
  ? mockDataProvider
  : firebaseDataProvider;
