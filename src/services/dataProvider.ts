import type {
  Appointment,
  BodyPartId,
  ChatMessage,
  CompleteConsultationPayload,
  Consultation,
  DoctorProfile,
  MedicalProfile,
  PayInvoiceInput,
  RegisterInput,
  SymptomDuration,
  SymptomReport,
  SymptomType,
  UpdateProfileInput,
  UserProfile,
  UserRole,
} from '@/types/models';
import { isMockBackendEnabled } from '@/lib/firebase';
import { firebaseDataProvider } from '@/services/firebaseProvider';
import { mockDataProvider } from '@/services/mockProvider';

export interface CreateSymptomReportInput {
  patientId: string;
  bodyParts: BodyPartId[];
  symptoms: SymptomType[];
  severity: number;
  duration: SymptomDuration;
  temperatureC?: number;
  notes: string;
  redFlagCleared: boolean;
}

export interface CreateAppointmentInput {
  patient: UserProfile;
  doctor: DoctorProfile;
  date: string;
  timeSlot: string;
  reason: string;
  symptomReportId?: string;
}

export interface MedicoDataProvider {
  subscribeAuth(callback: (profile: UserProfile | null) => void): () => void;
  signIn(email: string, password: string, expectedRole: UserRole): Promise<UserProfile>;
  registerPatient(input: RegisterInput): Promise<UserProfile>;
  signOut(): Promise<void>;
  updatePatientProfile(uid: string, input: UpdateProfileInput): Promise<UserProfile>;
  updateMedicalProfile(uid: string, medicalProfile: MedicalProfile): Promise<UserProfile>;
  changePassword(currentPassword: string, newPassword: string): Promise<void>;

  listDoctors(): Promise<DoctorProfile[]>;
  setDoctorAvailability(doctorId: string, available: boolean): Promise<void>;

  submitSymptomReport(input: CreateSymptomReportInput): Promise<SymptomReport>;
  listSymptomReports(patientId: string): Promise<SymptomReport[]>;

  createAppointment(input: CreateAppointmentInput): Promise<Appointment>;
  listAppointmentsForPatient(patientId: string): Promise<Appointment[]>;
  listAppointmentsForDoctor(doctorId: string): Promise<Appointment[]>;
  cancelAppointment(appointmentId: string): Promise<void>;
  startAppointmentSession(appointmentId: string): Promise<Consultation>;

  createConsultation(
    patient: UserProfile,
    doctor: DoctorProfile,
    options?: { symptomReport?: SymptomReport; appointmentId?: string }
  ): Promise<Consultation>;
  getConsultation(consultationId: string): Promise<Consultation | null>;
  subscribeConsultation(
    consultationId: string,
    callback: (consultation: Consultation | null) => void
  ): () => void;
  listConsultationsForDoctor(doctorId: string): Promise<Consultation[]>;
  listConsultationsForPatient(patientId: string): Promise<Consultation[]>;
  acceptConsultation(consultationId: string): Promise<Consultation>;
  cancelConsultation(consultationId: string): Promise<void>;
  completeConsultation(
    consultationId: string,
    payload: CompleteConsultationPayload
  ): Promise<Consultation>;
  payInvoice(consultationId: string, input: PayInvoiceInput): Promise<Consultation>;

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
