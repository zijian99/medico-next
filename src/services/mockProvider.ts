import type { MedicoDataProvider } from '@/services/dataProvider';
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

// 仅用于本地开发环境（VITE_USE_MOCK=true）的内存模拟后端，不落持久化敏感口令
interface MockAccount {
  profile: UserProfile;
  password: string;
}

const initialDoctors: DoctorProfile[] = [
  {
    uid: 'doc-tan',
    name: 'Dr. Evelyn Tan',
    email: 'doctor@medico.local',
    specialty: 'General Practice',
    available: true,
  },
  {
    uid: 'doc-lim',
    name: 'Dr. Marcus Lim',
    email: 'marcus.lim@medico.local',
    specialty: 'Internal Medicine',
    available: true,
  },
  {
    uid: 'doc-rahman',
    name: 'Dr. Aisha Rahman',
    email: 'aisha.rahman@medico.local',
    specialty: 'Family & Accessibility Care',
    available: true,
  },
];

const accounts = new Map<string, MockAccount>([
  [
    'patient@medico.local',
    {
      profile: {
        uid: 'patient-demo-1',
        username: 'Alex Tan',
        email: 'patient@medico.local',
        role: 'patient',
        postalCode: '569666',
        age: 29,
        gender: 'male',
      },
      password: 'Demo1234!',
    },
  ],
  [
    'doctor@medico.local',
    {
      profile: {
        uid: 'doc-tan',
        username: 'Dr. Evelyn Tan',
        email: 'doctor@medico.local',
        role: 'doctor',
        specialty: 'General Practice',
      },
      password: 'Demo1234!',
    },
  ],
]);

const symptomReports: SymptomReport[] = [
  {
    id: 'report-seed-1',
    patientId: 'patient-demo-1',
    bodyParts: ['head', 'chest'],
    symptoms: ['Fatigue', 'Tension'],
    notes: 'Mild headache since yesterday evening, slightly tired.',
    createdAt: Date.now() - 1000 * 60 * 45,
  },
];

const consultations: Consultation[] = [
  {
    id: 'consult-seed-1',
    patientId: 'patient-demo-1',
    patientName: 'Alex Tan',
    doctorId: 'doc-tan',
    doctorName: 'Dr. Evelyn Tan',
    status: 'active',
    createdAt: Date.now() - 1000 * 60 * 20,
  },
];

const messagesByConsultation = new Map<string, ChatMessage[]>([
  [
    'consult-seed-1',
    [
      {
        id: 'msg-seed-1',
        senderId: 'system',
        senderName: 'MediCo Assistant',
        senderRole: 'system',
        text: 'Connected with Dr. Evelyn Tan (General Practice). Please describe your symptoms.',
        createdAt: Date.now() - 1000 * 60 * 20,
      },
      {
        id: 'msg-seed-2',
        senderId: 'patient-demo-1',
        senderName: 'Alex Tan',
        senderRole: 'patient',
        text: 'Hi Doctor, I have been experiencing a mild headache and fatigue since last night.',
        createdAt: Date.now() - 1000 * 60 * 18,
      },
      {
        id: 'msg-seed-3',
        senderId: 'doc-tan',
        senderName: 'Dr. Evelyn Tan',
        senderRole: 'doctor',
        text: 'Hello Alex. Have you noticed any fever, sore throat, or visual changes?',
        createdAt: Date.now() - 1000 * 60 * 16,
      },
    ],
  ],
]);

let currentUser: UserProfile | null = null;
const authListeners = new Set<(profile: UserProfile | null) => void>();
const messageListeners = new Map<string, Set<(messages: ChatMessage[]) => void>>();

function notifyAuth() {
  authListeners.forEach((listener) => listener(currentUser ? { ...currentUser } : null));
}

function notifyMessages(consultationId: string) {
  const list = messagesByConsultation.get(consultationId) ?? [];
  const listeners = messageListeners.get(consultationId);
  if (!listeners) return;
  const snapshot = list.map((item) => ({ ...item }));
  listeners.forEach((listener) => listener(snapshot));
}

export const mockDataProvider: MedicoDataProvider = {
  subscribeAuth(callback) {
    authListeners.add(callback);
    callback(currentUser ? { ...currentUser } : null);
    return () => {
      authListeners.delete(callback);
    };
  },

  async signIn(email, password, expectedRole: UserRole) {
    const normalized = email.trim().toLowerCase();
    const record = accounts.get(normalized);
    if (!record || record.password !== password || record.profile.role !== expectedRole) {
      throw new Error('Invalid email or password.');
    }
    currentUser = { ...record.profile };
    notifyAuth();
    return { ...currentUser };
  },

  async registerPatient(input: RegisterInput) {
    const normalized = input.email.trim().toLowerCase();
    if (accounts.has(normalized)) {
      throw new Error('Unable to register with this email address.');
    }
    const profile: UserProfile = {
      uid: `patient-${crypto.randomUUID()}`,
      username: input.username.trim(),
      email: normalized,
      role: 'patient',
      postalCode: input.postalCode.trim(),
      age: input.age,
      gender: input.gender,
    };
    accounts.set(normalized, { profile, password: input.password });
    currentUser = { ...profile };
    notifyAuth();
    return { ...profile };
  },

  async signOut() {
    currentUser = null;
    notifyAuth();
  },

  async updatePatientProfile(uid, input: UpdateProfileInput) {
    if (!currentUser || currentUser.uid !== uid) {
      throw new Error('Please sign in again before updating your profile.');
    }
    const existing = accounts.get(currentUser.email.toLowerCase());
    if (!existing || existing.password !== input.currentPassword) {
      throw new Error('Current password verification failed.');
    }

    const nextEmail = input.email.trim().toLowerCase();
    if (nextEmail !== existing.profile.email.toLowerCase() && accounts.has(nextEmail)) {
      throw new Error('Unable to use this email address.');
    }

    const updatedProfile: UserProfile = {
      ...existing.profile,
      username: input.username.trim(),
      email: nextEmail,
      postalCode: input.postalCode.trim(),
    };

    accounts.delete(existing.profile.email.toLowerCase());
    accounts.set(nextEmail, { profile: updatedProfile, password: existing.password });
    currentUser = { ...updatedProfile };
    notifyAuth();
    return { ...updatedProfile };
  },

  async changePassword(currentPassword, newPassword) {
    if (!currentUser) {
      throw new Error('Please sign in again before changing your password.');
    }
    const existing = accounts.get(currentUser.email.toLowerCase());
    if (!existing || existing.password !== currentPassword) {
      throw new Error('Current password verification failed.');
    }
    existing.password = newPassword;
  },

  async listDoctors() {
    return initialDoctors.map((doc) => ({ ...doc }));
  },

  async submitSymptomReport(patientId, bodyParts: BodyPartId[], symptoms: SymptomType[], notes) {
    const report: SymptomReport = {
      id: `report-${crypto.randomUUID()}`,
      patientId,
      bodyParts: [...bodyParts],
      symptoms: [...symptoms],
      notes: notes.trim(),
      createdAt: Date.now(),
    };
    symptomReports.unshift(report);
    return { ...report };
  },

  async listSymptomReports(patientId) {
    return symptomReports
      .filter((report) => report.patientId === patientId)
      .map((report) => ({ ...report }));
  },

  async createConsultation(patient, doctor) {
    const consultation: Consultation = {
      id: `consult-${crypto.randomUUID()}`,
      patientId: patient.uid,
      patientName: patient.username,
      doctorId: doctor.uid,
      doctorName: doctor.name,
      status: 'active',
      createdAt: Date.now(),
    };
    consultations.unshift(consultation);
    messagesByConsultation.set(consultation.id, [
      {
        id: `msg-${crypto.randomUUID()}`,
        senderId: 'system',
        senderName: 'MediCo Assistant',
        senderRole: 'system',
        text: `Connected with ${doctor.name} (${doctor.specialty}). Please describe your symptoms and any relevant medical history.`,
        createdAt: Date.now(),
      },
    ]);
    return { ...consultation };
  },

  async listConsultationsForDoctor(doctorId) {
    return consultations
      .filter((item) => item.doctorId === doctorId)
      .map((item) => ({ ...item }));
  },

  async listConsultationsForPatient(patientId) {
    return consultations
      .filter((item) => item.patientId === patientId)
      .map((item) => ({ ...item }));
  },

  async completeConsultation(consultationId) {
    const target = consultations.find((item) => item.id === consultationId);
    if (target) {
      target.status = 'completed';
    }
  },

  subscribeMessages(consultationId, callback) {
    let listeners = messageListeners.get(consultationId);
    if (!listeners) {
      listeners = new Set();
      messageListeners.set(consultationId, listeners);
    }
    listeners.add(callback);
    callback((messagesByConsultation.get(consultationId) ?? []).map((item) => ({ ...item })));

    return () => {
      listeners?.delete(callback);
    };
  },

  async sendMessage(consultationId, sender, text) {
    const cleaned = text.trim();
    if (!cleaned) return;
    const list = messagesByConsultation.get(consultationId) ?? [];
    list.push({
      id: `msg-${crypto.randomUUID()}`,
      senderId: sender.id,
      senderName: sender.name,
      senderRole: sender.role,
      text: cleaned,
      createdAt: Date.now(),
    });
    messagesByConsultation.set(consultationId, list);
    notifyMessages(consultationId);
  },
};
