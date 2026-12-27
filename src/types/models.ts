export type UserRole = 'patient' | 'doctor';

export type Gender = 'female' | 'male' | 'other';

export interface UserProfile {
  uid: string;
  username: string;
  email: string;
  role: UserRole;
  postalCode?: string;
  age?: number;
  gender?: Gender;
  specialty?: string;
}

export interface DoctorProfile {
  uid: string;
  name: string;
  email: string;
  specialty: string;
  available: boolean;
}

export type BodyPartId =
  | 'head'
  | 'left_shoulder'
  | 'right_shoulder'
  | 'left_arm'
  | 'right_arm'
  | 'chest'
  | 'stomach'
  | 'left_hand'
  | 'right_hand'
  | 'left_leg'
  | 'right_leg'
  | 'left_foot'
  | 'right_foot';

export type SymptomType =
  | 'Pain'
  | 'Numbness'
  | 'Pressure'
  | 'Burning'
  | 'Tightness'
  | 'Fatigue'
  | 'Trembling'
  | 'Tension';

export interface SymptomReport {
  id: string;
  patientId: string;
  bodyParts: BodyPartId[];
  symptoms: SymptomType[];
  notes: string;
  createdAt: number;
}

export interface Consultation {
  id: string;
  patientId: string;
  patientName: string;
  doctorId: string;
  doctorName: string;
  status: 'active' | 'completed';
  createdAt: number;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderRole: UserRole | 'system';
  text: string;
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
