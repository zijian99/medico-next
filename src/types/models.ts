export type UserRole = 'patient' | 'doctor';

export type Gender = 'female' | 'male' | 'other';

export type BloodType = 'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-' | 'O+' | 'O-' | 'Unknown';

export interface EmergencyContact {
  name: string;
  relationship: string;
  phone: string;
}

export interface MedicalProfile {
  allergies: string[];
  chronicConditions: string[];
  currentMedications: string[];
  bloodType: BloodType;
  emergencyContact: EmergencyContact;
}

export interface UserProfile {
  uid: string;
  username: string;
  email: string;
  role: UserRole;
  postalCode?: string;
  age?: number;
  gender?: Gender;
  specialty?: string;
  licenseNo?: string;
  consultationFee?: number;
  available?: boolean;
  medicalProfile?: MedicalProfile;
}

export interface DoctorProfile {
  uid: string;
  name: string;
  email: string;
  specialty: string;
  licenseNo: string;
  consultationFee: number;
  bio: string;
  yearsExperience: number;
  languages: string[];
  available: boolean;
  estimatedWaitMins: number;
}

export type BodyPartId =
  | 'head'
  | 'neck'
  | 'left_shoulder'
  | 'right_shoulder'
  | 'chest'
  | 'stomach'
  | 'upper_back'
  | 'lower_back'
  | 'left_arm'
  | 'right_arm'
  | 'left_hand'
  | 'right_hand'
  | 'left_leg'
  | 'right_leg'
  | 'left_foot'
  | 'right_foot';

export type SymptomType =
  | 'Pain'
  | 'Fever'
  | 'Cough'
  | 'Sore Throat'
  | 'Dizziness'
  | 'Nausea'
  | 'Numbness'
  | 'Pressure'
  | 'Burning'
  | 'Tightness'
  | 'Fatigue'
  | 'Rash';

export type SymptomDuration =
  | 'Less than 24 hours'
  | '1–3 days'
  | '4–7 days'
  | 'More than 1 week';

export interface SymptomReport {
  id: string;
  patientId: string;
  bodyParts: BodyPartId[];
  symptoms: SymptomType[];
  severity: number; // 1-10
  duration: SymptomDuration;
  temperatureC?: number;
  notes: string;
  redFlagCleared: boolean;
  createdAt: number;
}

export type ConsultationStatus = 'waiting' | 'in_progress' | 'completed' | 'cancelled';

export interface PrescriptionItem {
  id: string;
  name: string;
  dosage: string;
  frequency: string;
  duration: string;
  instructions: string;
  price: number;
}

export interface DigitalMC {
  mcNumber: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  days: number;
  remarks: string;
  issuedAt: number;
  doctorName: string;
  doctorLicenseNo: string;
}

export interface ClinicalSummary {
  subjective: string;
  objective: string;
  assessment: string;
  plan: string;
  diagnosis: string;
  followUpAdvice: string;
  referToPhysicalClinic: boolean;
  publishedAt: number;
}

export type FulfillmentMethod = 'delivery' | 'clinic_pickup' | 'none';

export interface InvoiceRecord {
  invoiceNumber: string;
  consultationFee: number;
  medicationFee: number;
  deliveryFee: number;
  totalAmount: number;
  fulfillmentMethod: FulfillmentMethod;
  deliveryAddress?: string;
  status: 'unpaid' | 'paid';
  paymentMethod?: 'card_demo' | 'paynow_demo';
  paidAt?: number;
}

export interface Consultation {
  id: string;
  patientId: string;
  patientName: string;
  patientAge?: number;
  patientGender?: Gender;
  patientMedicalProfile?: MedicalProfile;
  doctorId: string;
  doctorName: string;
  doctorSpecialty: string;
  doctorLicenseNo: string;
  status: ConsultationStatus;
  symptomReport?: SymptomReport;
  appointmentId?: string;
  clinicalSummary?: ClinicalSummary;
  prescriptions?: PrescriptionItem[];
  mc?: DigitalMC;
  invoice?: InvoiceRecord;
  createdAt: number;
  acceptedAt?: number;
  completedAt?: number;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderRole: UserRole | 'system';
  text: string;
  createdAt: number;
}

export type AppointmentStatus = 'scheduled' | 'cancelled' | 'completed';

export interface Appointment {
  id: string;
  patientId: string;
  patientName: string;
  doctorId: string;
  doctorName: string;
  doctorSpecialty: string;
  date: string; // YYYY-MM-DD
  timeSlot: string; // e.g. "10:00"
  reason: string;
  status: AppointmentStatus;
  symptomReportId?: string;
  createdAt: number;
}

export interface GPClinic {
  id: string;
  name: string;
  address: string;
  postal: string;
  contact: string;
  latitude: number;
  longitude: number;
  cluster?: 'NHG' | 'SingHealth';
}

export interface GPClinicWithDistance extends GPClinic {
  distanceKm: number;
}

export interface RegisterInput {
  username: string;
  email: string;
  password: string;
  postalCode: string;
  age: number;
  gender: Gender;
}

export interface UpdateProfileInput {
  username: string;
  email: string;
  postalCode: string;
  currentPassword: string;
}

export interface CompleteConsultationPayload {
  clinicalSummary: Omit<ClinicalSummary, 'publishedAt'>;
  prescriptions: PrescriptionItem[];
  mc?: Omit<DigitalMC, 'mcNumber' | 'issuedAt' | 'doctorName' | 'doctorLicenseNo'>;
  consultationFee: number;
}

export interface PayInvoiceInput {
  fulfillmentMethod: FulfillmentMethod;
  deliveryAddress?: string;
  paymentMethod: 'card_demo' | 'paynow_demo';
}
