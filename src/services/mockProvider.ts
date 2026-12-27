import type {
  CreateAppointmentInput,
  CreateSymptomReportInput,
  MedicoDataProvider,
} from '@/services/dataProvider';
import type {
  Appointment,
  ChatMessage,
  CompleteConsultationPayload,
  Consultation,
  DoctorProfile,
  InvoiceRecord,
  MedicalProfile,
  PayInvoiceInput,
  RegisterInput,
  SymptomReport,
  UpdateProfileInput,
  UserProfile,
  UserRole,
} from '@/types/models';

const DELIVERY_FEE_SGD = 8;
const SESSION_STORE_KEY = 'medico_dev_mock_state_v4';

// 仅在 DEV mock 模式使用的演示账号口令留存内存，绝不写入浏览器存储
const demoPasswords = new Map<string, string>([
  ['patient@medico.local', 'Demo1234!'],
  ['doctor@medico.local', 'Demo1234!'],
]);

interface MockStore {
  currentUserEmail: string | null;
  profiles: Record<string, UserProfile>;
  doctors: DoctorProfile[];
  symptomReports: SymptomReport[];
  appointments: Appointment[];
  consultations: Consultation[];
  messagesByConsultation: Record<string, ChatMessage[]>;
}

function createDocCode(prefix: string): string {
  const short = crypto.randomUUID().replace(/-/g, '').slice(0, 8).toUpperCase();
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  return `${prefix}-${datePart}-${short}`;
}

function getDateOffset(daysOffset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  return d.toISOString().slice(0, 10);
}

function createInitialStore(): MockStore {
  const patientMedicalProfile: MedicalProfile = {
    allergies: ['Penicillin', 'Shellfish (mild rash)'],
    chronicConditions: ['Allergic Rhinitis'],
    currentMedications: ['Cetirizine 10mg PRN'],
    bloodType: 'O+',
    emergencyContact: {
      name: 'Rachel Tan',
      relationship: 'Sister',
      phone: '+65 9123 4567',
    },
  };

  const patientProfile: UserProfile = {
    uid: 'patient-demo-1',
    username: 'Alex Tan',
    email: 'patient@medico.local',
    role: 'patient',
    postalCode: '569666',
    age: 29,
    gender: 'male',
    medicalProfile: patientMedicalProfile,
  };

  const doctorProfile: UserProfile = {
    uid: 'doc-tan',
    username: 'Dr. Evelyn Tan',
    email: 'doctor@medico.local',
    role: 'doctor',
    specialty: 'Family Medicine & General Practice',
    licenseNo: 'MCR-18492A',
    consultationFee: 25,
    available: true,
  };

  const doctors: DoctorProfile[] = [
    {
      uid: 'doc-tan',
      name: 'Dr. Evelyn Tan',
      email: 'doctor@medico.local',
      specialty: 'Family Medicine & General Practice',
      licenseNo: 'MCR-18492A',
      consultationFee: 25,
      bio: '11 years managing acute respiratory infections, dermatology, and chronic primary care across Singapore clinics.',
      yearsExperience: 11,
      languages: ['English', 'Mandarin'],
      available: true,
      estimatedWaitMins: 4,
    },
    {
      uid: 'doc-lim',
      name: 'Dr. Marcus Lim',
      email: 'marcus.lim@medico.local',
      specialty: 'Internal Medicine & Chronic Care',
      licenseNo: 'MCR-21904C',
      consultationFee: 32,
      bio: 'Focuses on migraines, hypertension follow-ups, gastrointestinal complaints, and preventive health.',
      yearsExperience: 9,
      languages: ['English', 'Mandarin', 'Hokkien'],
      available: true,
      estimatedWaitMins: 7,
    },
    {
      uid: 'doc-chloe',
      name: 'Dr. Chloe Ng',
      email: 'chloe.ng@medico.local',
      specialty: 'Family & Accessibility Care',
      licenseNo: 'MCR-24118F',
      consultationFee: 25,
      bio: 'Experienced in patient-centered teleconsultations, senior care, and skin / allergy consultations.',
      yearsExperience: 8,
      languages: ['English', 'Mandarin', 'Cantonese'],
      available: true,
      estimatedWaitMins: 5,
    },
  ];

  const activeSymptomReport: SymptomReport = {
    id: 'report-seed-active',
    patientId: 'patient-demo-1',
    bodyParts: ['head', 'neck'],
    symptoms: ['Sore Throat', 'Cough', 'Fatigue'],
    severity: 5,
    duration: '1–3 days',
    temperatureC: 37.6,
    notes: 'Dry cough since yesterday morning, mild sore throat when swallowing, no shortness of breath.',
    redFlagCleared: true,
    createdAt: Date.now() - 1000 * 60 * 35,
  };

  const pastSymptomReport: SymptomReport = {
    id: 'report-seed-past',
    patientId: 'patient-demo-1',
    bodyParts: ['head'],
    symptoms: ['Pain', 'Dizziness'],
    severity: 6,
    duration: 'Less than 24 hours',
    temperatureC: 36.8,
    notes: 'Throbbing tension headache after prolonged screen time.',
    redFlagCleared: true,
    createdAt: Date.now() - 1000 * 60 * 60 * 24 * 12,
  };

  const activeConsultation: Consultation = {
    id: 'consult-seed-active',
    patientId: 'patient-demo-1',
    patientName: 'Alex Tan',
    patientAge: 29,
    patientGender: 'male',
    patientMedicalProfile,
    doctorId: 'doc-tan',
    doctorName: 'Dr. Evelyn Tan',
    doctorSpecialty: 'Family Medicine & General Practice',
    doctorLicenseNo: 'MCR-18492A',
    status: 'in_progress',
    symptomReport: activeSymptomReport,
    createdAt: Date.now() - 1000 * 60 * 25,
    acceptedAt: Date.now() - 1000 * 60 * 22,
  };

  const waitingConsultation: Consultation = {
    id: 'consult-seed-waiting',
    patientId: 'patient-demo-2',
    patientName: 'Mei Ling Ong',
    patientAge: 34,
    patientGender: 'female',
    patientMedicalProfile: {
      allergies: ['Ibuprofen / NSAIDs'],
      chronicConditions: ['Mild Asthma'],
      currentMedications: ['Salbutamol inhaler PRN'],
      bloodType: 'B+',
      emergencyContact: { name: 'Wei Ming Ong', relationship: 'Spouse', phone: '+65 9876 5432' },
    },
    doctorId: 'doc-tan',
    doctorName: 'Dr. Evelyn Tan',
    doctorSpecialty: 'Family Medicine & General Practice',
    doctorLicenseNo: 'MCR-18492A',
    status: 'waiting',
    symptomReport: {
      id: 'report-seed-waiting',
      patientId: 'patient-demo-2',
      bodyParts: ['stomach'],
      symptoms: ['Pain', 'Nausea'],
      severity: 6,
      duration: 'Less than 24 hours',
      temperatureC: 37.1,
      notes: 'Mild abdominal cramping after dinner last night, two episodes of loose stool.',
      redFlagCleared: true,
      createdAt: Date.now() - 1000 * 60 * 8,
    },
    createdAt: Date.now() - 1000 * 60 * 7,
  };

  const completedConsultation: Consultation = {
    id: 'consult-seed-past',
    patientId: 'patient-demo-1',
    patientName: 'Alex Tan',
    patientAge: 29,
    patientGender: 'male',
    patientMedicalProfile,
    doctorId: 'doc-lim',
    doctorName: 'Dr. Marcus Lim',
    doctorSpecialty: 'Internal Medicine & Chronic Care',
    doctorLicenseNo: 'MCR-21904C',
    status: 'completed',
    symptomReport: pastSymptomReport,
    clinicalSummary: {
      subjective: '29M presenting with 1-day bilateral throbbing tension headache after extended work hours. No visual aura, fever, or neck stiffness.',
      objective: 'Alert, coherent via teleconsultation. Afebrile (36.8°C). Red flags absent.',
      assessment: 'Acute tension-type headache, likely triggered by eye strain and dehydration.',
      plan: 'Paracetamol 1g PRN, hydration, screen breaks every 30 minutes. Return or visit GP if headache worsens or persists > 3 days.',
      diagnosis: 'Acute Tension-Type Headache',
      followUpAdvice: 'Rest in a dimly lit room, maintain hydration, and seek in-person review if symptoms persist beyond 72 hours.',
      referToPhysicalClinic: false,
      publishedAt: Date.now() - 1000 * 60 * 60 * 24 * 12 + 1000 * 60 * 15,
    },
    prescriptions: [
      {
        id: 'rx-seed-1',
        name: 'Paracetamol 500mg Tablet',
        dosage: '2 tablets (1000mg)',
        frequency: 'Every 6 hours as needed (max 8 tablets/day)',
        duration: '5 days',
        instructions: 'Take after food. Safe with Penicillin allergy.',
        price: 6,
      },
      {
        id: 'rx-seed-2',
        name: 'Preservative-Free Lubricating Eye Drops',
        dosage: '1–2 drops per eye',
        frequency: '3–4 times daily as needed',
        duration: '14 days',
        instructions: 'Use for screen-related eye strain.',
        price: 12,
      },
    ],
    mc: {
      mcNumber: 'MC-20261215-8A4C91E2',
      startDate: getDateOffset(-12),
      endDate: getDateOffset(-11),
      days: 2,
      remarks: 'Unfit for duty / school due to acute migraine-spectrum tension headache. Advised rest.',
      issuedAt: Date.now() - 1000 * 60 * 60 * 24 * 12 + 1000 * 60 * 15,
      doctorName: 'Dr. Marcus Lim',
      doctorLicenseNo: 'MCR-21904C',
    },
    invoice: {
      invoiceNumber: 'INV-20261215-4F2B10C9',
      consultationFee: 32,
      medicationFee: 18,
      deliveryFee: 8,
      totalAmount: 58,
      fulfillmentMethod: 'delivery',
      deliveryAddress: 'Blk 723 Ang Mo Kio Ave 8, Singapore 569666',
      status: 'paid',
      paymentMethod: 'paynow_demo',
      paidAt: Date.now() - 1000 * 60 * 60 * 24 * 12 + 1000 * 60 * 20,
    },
    createdAt: Date.now() - 1000 * 60 * 60 * 24 * 12,
    acceptedAt: Date.now() - 1000 * 60 * 60 * 24 * 12 + 1000 * 60 * 2,
    completedAt: Date.now() - 1000 * 60 * 60 * 24 * 12 + 1000 * 60 * 15,
  };

  const appointments: Appointment[] = [
    {
      id: 'appt-seed-1',
      patientId: 'patient-demo-1',
      patientName: 'Alex Tan',
      doctorId: 'doc-tan',
      doctorName: 'Dr. Evelyn Tan',
      doctorSpecialty: 'Family Medicine & General Practice',
      date: getDateOffset(0),
      timeSlot: '15:30',
      reason: 'Allergic rhinitis medication review and nasal spray refill',
      status: 'scheduled',
      createdAt: Date.now() - 1000 * 60 * 60 * 4,
    },
    {
      id: 'appt-seed-2',
      patientId: 'patient-demo-1',
      patientName: 'Alex Tan',
      doctorId: 'doc-chloe',
      doctorName: 'Dr. Chloe Ng',
      doctorSpecialty: 'Family & Accessibility Care',
      date: getDateOffset(2),
      timeSlot: '10:30',
      reason: 'General wellness check and skin allergy follow-up',
      status: 'scheduled',
      createdAt: Date.now() - 1000 * 60 * 60 * 2,
    },
  ];

  const messagesByConsultation: Record<string, ChatMessage[]> = {
    'consult-seed-active': [
      {
        id: 'msg-a1',
        senderId: 'system',
        senderName: 'MediCo Triage Desk',
        senderRole: 'system',
        text: 'Pre-consultation symptom report attached (Sore Throat, Cough, Fatigue · Severity 5/10 · 37.6°C).',
        createdAt: Date.now() - 1000 * 60 * 25,
      },
      {
        id: 'msg-a2',
        senderId: 'doc-tan',
        senderName: 'Dr. Evelyn Tan',
        senderRole: 'doctor',
        text: 'Hello Alex! I have reviewed your symptom report and noted your Penicillin allergy. Have you taken a rapid antigen test or any lozenges today?',
        createdAt: Date.now() - 1000 * 60 * 21,
      },
      {
        id: 'msg-a3',
        senderId: 'patient-demo-1',
        senderName: 'Alex Tan',
        senderRole: 'patient',
        text: 'Hi Dr. Tan, ART was negative this morning. I only took honey water so far.',
        createdAt: Date.now() - 1000 * 60 * 18,
      },
    ],
    'consult-seed-waiting': [
      {
        id: 'msg-w1',
        senderId: 'system',
        senderName: 'MediCo Triage Desk',
        senderRole: 'system',
        text: 'Patient Mei Ling Ong joined the queue with symptom report (Stomach Pain, Nausea · Severity 6/10). Note allergy: Ibuprofen / NSAIDs.',
        createdAt: Date.now() - 1000 * 60 * 7,
      },
    ],
    'consult-seed-past': [
      {
        id: 'msg-p1',
        senderId: 'doc-lim',
        senderName: 'Dr. Marcus Lim',
        senderRole: 'doctor',
        text: 'Hi Alex, your clinical summary, prescription, and 2-day digital MC have been published.',
        createdAt: Date.now() - 1000 * 60 * 60 * 24 * 12 + 1000 * 60 * 14,
      },
    ],
  };

  return {
    currentUserEmail: null,
    profiles: {
      'patient@medico.local': patientProfile,
      'doctor@medico.local': doctorProfile,
    },
    doctors,
    symptomReports: [activeSymptomReport, pastSymptomReport],
    appointments,
    consultations: [waitingConsultation, activeConsultation, completedConsultation],
    messagesByConsultation,
  };
}

function loadStore(): MockStore {
  try {
    const raw = sessionStorage.getItem(SESSION_STORE_KEY);
    if (raw) {
      return JSON.parse(raw) as MockStore;
    }
  } catch (err) {
    console.error('Failed to restore mock session store:', err);
  }
  return createInitialStore();
}

let store: MockStore = loadStore();

function persistStore() {
  try {
    sessionStorage.setItem(SESSION_STORE_KEY, JSON.stringify(store));
  } catch (err) {
    console.error('Failed to persist mock session store:', err);
  }
}

const authListeners = new Set<(profile: UserProfile | null) => void>();
const messageListeners = new Map<string, Set<(messages: ChatMessage[]) => void>>();
const consultListeners = new Map<string, Set<(consultation: Consultation | null) => void>>();

function getCurrentProfile(): UserProfile | null {
  if (!store.currentUserEmail) return null;
  const profile = store.profiles[store.currentUserEmail];
  return profile ? structuredClone(profile) : null;
}

function notifyAuth() {
  const current = getCurrentProfile();
  authListeners.forEach((cb) => cb(current));
}

function notifyMessages(consultationId: string) {
  const list = store.messagesByConsultation[consultationId] ?? [];
  const listeners = messageListeners.get(consultationId);
  if (!listeners) return;
  const snap = structuredClone(list);
  listeners.forEach((cb) => cb(snap));
}

function notifyConsultation(consultationId: string) {
  const consult = store.consultations.find((c) => c.id === consultationId) ?? null;
  const listeners = consultListeners.get(consultationId);
  if (!listeners) return;
  const snap = consult ? structuredClone(consult) : null;
  listeners.forEach((cb) => cb(snap));
}

export function resetMockDemoState() {
  try {
    sessionStorage.removeItem(SESSION_STORE_KEY);
  } catch (err) {
    console.error('Failed to clear mock session store:', err);
  }
  store = createInitialStore();
  notifyAuth();
  consultListeners.forEach((_, consultId) => notifyConsultation(consultId));
  messageListeners.forEach((_, consultId) => notifyMessages(consultId));
}

export const mockDataProvider: MedicoDataProvider = {
  subscribeAuth(callback) {
    authListeners.add(callback);
    callback(getCurrentProfile());
    return () => {
      authListeners.delete(callback);
    };
  },

  async signIn(email, password, expectedRole: UserRole) {
    const normalized = email.trim().toLowerCase();
    const profile = store.profiles[normalized];
    const expectedPwd = demoPasswords.get(normalized);
    if (!profile || expectedPwd !== password || profile.role !== expectedRole) {
      throw new Error('Invalid email or password.');
    }
    store.currentUserEmail = normalized;
    persistStore();
    notifyAuth();
    return structuredClone(profile);
  },

  async registerPatient(input: RegisterInput) {
    const normalized = input.email.trim().toLowerCase();
    if (store.profiles[normalized]) {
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
      medicalProfile: {
        allergies: [],
        chronicConditions: [],
        currentMedications: [],
        bloodType: 'Unknown',
        emergencyContact: { name: '', relationship: '', phone: '' },
      },
    };
    store.profiles[normalized] = profile;
    demoPasswords.set(normalized, input.password);
    store.currentUserEmail = normalized;
    persistStore();
    notifyAuth();
    return structuredClone(profile);
  },

  async signOut() {
    store.currentUserEmail = null;
    persistStore();
    notifyAuth();
  },

  async updatePatientProfile(uid, input: UpdateProfileInput) {
    const current = getCurrentProfile();
    if (!current || current.uid !== uid) {
      throw new Error('Please sign in again before updating your profile.');
    }
    const oldKey = current.email.toLowerCase();
    if (demoPasswords.get(oldKey) !== input.currentPassword) {
      throw new Error('Current password verification failed.');
    }
    const nextEmail = input.email.trim().toLowerCase();
    if (nextEmail !== oldKey && store.profiles[nextEmail]) {
      throw new Error('Unable to use this email address.');
    }

    const updated: UserProfile = {
      ...current,
      username: input.username.trim(),
      email: nextEmail,
      postalCode: input.postalCode.trim(),
    };

    delete store.profiles[oldKey];
    store.profiles[nextEmail] = updated;
    const pwd = demoPasswords.get(oldKey) ?? input.currentPassword;
    demoPasswords.delete(oldKey);
    demoPasswords.set(nextEmail, pwd);
    store.currentUserEmail = nextEmail;
    persistStore();
    notifyAuth();
    return structuredClone(updated);
  },

  async updateMedicalProfile(uid, medicalProfile) {
    const current = getCurrentProfile();
    if (!current || current.uid !== uid) {
      throw new Error('Please sign in again before updating your health profile.');
    }
    const key = current.email.toLowerCase();
    const updated: UserProfile = { ...current, medicalProfile: structuredClone(medicalProfile) };
    store.profiles[key] = updated;
    persistStore();
    notifyAuth();
    return structuredClone(updated);
  },

  async changePassword(currentPassword, newPassword) {
    const current = getCurrentProfile();
    if (!current) throw new Error('Please sign in first.');
    const key = current.email.toLowerCase();
    if (demoPasswords.get(key) !== currentPassword) {
      throw new Error('Current password verification failed.');
    }
    demoPasswords.set(key, newPassword);
  },

  async listDoctors() {
    return structuredClone(store.doctors);
  },

  async setDoctorAvailability(doctorId, available) {
    const target = store.doctors.find((d) => d.uid === doctorId);
    if (target) target.available = available;
    const current = getCurrentProfile();
    if (current && current.uid === doctorId) {
      store.profiles[current.email.toLowerCase()] = { ...current, available };
      notifyAuth();
    }
    persistStore();
  },

  async submitSymptomReport(input: CreateSymptomReportInput) {
    const report: SymptomReport = {
      id: `report-${crypto.randomUUID()}`,
      patientId: input.patientId,
      bodyParts: [...input.bodyParts],
      symptoms: [...input.symptoms],
      severity: input.severity,
      duration: input.duration,
      temperatureC: input.temperatureC,
      notes: input.notes.trim(),
      redFlagCleared: input.redFlagCleared,
      createdAt: Date.now(),
    };
    store.symptomReports.unshift(report);
    persistStore();
    return structuredClone(report);
  },

  async listSymptomReports(patientId) {
    return structuredClone(store.symptomReports.filter((r) => r.patientId === patientId));
  },

  async createAppointment(input: CreateAppointmentInput) {
    const appointment: Appointment = {
      id: `appt-${crypto.randomUUID()}`,
      patientId: input.patient.uid,
      patientName: input.patient.username,
      doctorId: input.doctor.uid,
      doctorName: input.doctor.name,
      doctorSpecialty: input.doctor.specialty,
      date: input.date,
      timeSlot: input.timeSlot,
      reason: input.reason.trim(),
      status: 'scheduled',
      symptomReportId: input.symptomReportId,
      createdAt: Date.now(),
    };
    store.appointments.unshift(appointment);
    persistStore();
    return structuredClone(appointment);
  },

  async listAppointmentsForPatient(patientId) {
    return structuredClone(store.appointments.filter((a) => a.patientId === patientId));
  },

  async listAppointmentsForDoctor(doctorId) {
    return structuredClone(store.appointments.filter((a) => a.doctorId === doctorId));
  },

  async cancelAppointment(appointmentId) {
    const appt = store.appointments.find((a) => a.id === appointmentId);
    if (appt) appt.status = 'cancelled';
    persistStore();
  },

  async startAppointmentSession(appointmentId) {
    const appt = store.appointments.find((a) => a.id === appointmentId);
    if (!appt) throw new Error('Appointment not found.');

    const doctor =
      store.doctors.find((d) => d.uid === appt.doctorId) ?? store.doctors[0];
    const patientProfile = Object.values(store.profiles).find(
      (p) => p.uid === appt.patientId
    );
    const linkedReport = appt.symptomReportId
      ? store.symptomReports.find((r) => r.id === appt.symptomReportId)
      : store.symptomReports.find((r) => r.patientId === appt.patientId);

    const consultation: Consultation = {
      id: `consult-${crypto.randomUUID()}`,
      patientId: appt.patientId,
      patientName: appt.patientName,
      patientAge: patientProfile?.age,
      patientGender: patientProfile?.gender,
      patientMedicalProfile: patientProfile?.medicalProfile
        ? structuredClone(patientProfile.medicalProfile)
        : undefined,
      doctorId: doctor.uid,
      doctorName: doctor.name,
      doctorSpecialty: doctor.specialty,
      doctorLicenseNo: doctor.licenseNo,
      status: 'in_progress',
      symptomReport: linkedReport ? structuredClone(linkedReport) : undefined,
      appointmentId: appt.id,
      createdAt: Date.now(),
      acceptedAt: Date.now(),
    };

    appt.status = 'completed';
    store.consultations.unshift(consultation);
    store.messagesByConsultation[consultation.id] = [
      {
        id: `msg-${crypto.randomUUID()}`,
        senderId: 'system',
        senderName: 'MediCo Clinic',
        senderRole: 'system',
        text: `Scheduled appointment (${appt.date} ${appt.timeSlot}) started by ${doctor.name}. Visit reason: ${appt.reason}`,
        createdAt: Date.now(),
      },
    ];
    persistStore();
    return structuredClone(consultation);
  },

  async createConsultation(patient, doctor, options) {
    const consultation: Consultation = {
      id: `consult-${crypto.randomUUID()}`,
      patientId: patient.uid,
      patientName: patient.username,
      patientAge: patient.age,
      patientGender: patient.gender,
      patientMedicalProfile: patient.medicalProfile
        ? structuredClone(patient.medicalProfile)
        : undefined,
      doctorId: doctor.uid,
      doctorName: doctor.name,
      doctorSpecialty: doctor.specialty,
      doctorLicenseNo: doctor.licenseNo,
      status: 'waiting',
      symptomReport: options?.symptomReport ? structuredClone(options.symptomReport) : undefined,
      appointmentId: options?.appointmentId,
      createdAt: Date.now(),
    };
    store.consultations.unshift(consultation);
    store.messagesByConsultation[consultation.id] = [
      {
        id: `msg-${crypto.randomUUID()}`,
        senderId: 'system',
        senderName: 'MediCo Triage Desk',
        senderRole: 'system',
        text: `You are in the live queue for ${doctor.name} (${doctor.specialty}). Estimated wait: ~${doctor.estimatedWaitMins} mins.`,
        createdAt: Date.now(),
      },
    ];
    persistStore();
    return structuredClone(consultation);
  },

  async getConsultation(consultationId) {
    const found = store.consultations.find((c) => c.id === consultationId);
    return found ? structuredClone(found) : null;
  },

  subscribeConsultation(consultationId, callback) {
    let listeners = consultListeners.get(consultationId);
    if (!listeners) {
      listeners = new Set();
      consultListeners.set(consultationId, listeners);
    }
    listeners.add(callback);
    const found = store.consultations.find((c) => c.id === consultationId) ?? null;
    callback(found ? structuredClone(found) : null);

    return () => {
      listeners?.delete(callback);
    };
  },

  async listConsultationsForDoctor(doctorId) {
    return structuredClone(store.consultations.filter((c) => c.doctorId === doctorId));
  },

  async listConsultationsForPatient(patientId) {
    return structuredClone(store.consultations.filter((c) => c.patientId === patientId));
  },

  async acceptConsultation(consultationId) {
    const target = store.consultations.find((c) => c.id === consultationId);
    if (!target) throw new Error('Consultation not found.');
    target.status = 'in_progress';
    target.acceptedAt = Date.now();
    const list = store.messagesByConsultation[consultationId] ?? [];
    list.push({
      id: `msg-${crypto.randomUUID()}`,
      senderId: 'system',
      senderName: 'MediCo Clinic',
      senderRole: 'system',
      text: `${target.doctorName} has joined the consultation.`,
      createdAt: Date.now(),
    });
    store.messagesByConsultation[consultationId] = list;
    persistStore();
    notifyConsultation(consultationId);
    notifyMessages(consultationId);
    return structuredClone(target);
  },

  async cancelConsultation(consultationId) {
    const target = store.consultations.find((c) => c.id === consultationId);
    if (target) {
      target.status = 'cancelled';
      persistStore();
      notifyConsultation(consultationId);
    }
  },

  async completeConsultation(consultationId, payload: CompleteConsultationPayload) {
    const target = store.consultations.find((c) => c.id === consultationId);
    if (!target) throw new Error('Consultation not found.');

    const medicationFee = payload.prescriptions.reduce((sum, item) => sum + item.price, 0);
    const hasMeds = payload.prescriptions.length > 0;
    const invoice: InvoiceRecord = {
      invoiceNumber: createDocCode('INV'),
      consultationFee: payload.consultationFee,
      medicationFee,
      deliveryFee: hasMeds ? DELIVERY_FEE_SGD : 0,
      totalAmount: payload.consultationFee + medicationFee + (hasMeds ? DELIVERY_FEE_SGD : 0),
      fulfillmentMethod: hasMeds ? 'delivery' : 'none',
      status: 'unpaid',
    };

    target.status = 'completed';
    target.completedAt = Date.now();
    target.clinicalSummary = {
      ...payload.clinicalSummary,
      publishedAt: Date.now(),
    };
    target.prescriptions = structuredClone(payload.prescriptions);
    target.mc = payload.mc
      ? {
          ...payload.mc,
          mcNumber: createDocCode('MC'),
          issuedAt: Date.now(),
          doctorName: target.doctorName,
          doctorLicenseNo: target.doctorLicenseNo,
        }
      : undefined;
    target.invoice = invoice;

    const list = store.messagesByConsultation[consultationId] ?? [];
    list.push({
      id: `msg-${crypto.randomUUID()}`,
      senderId: 'system',
      senderName: 'MediCo Clinic',
      senderRole: 'system',
      text: 'Consultation completed. Your clinical summary, prescription, e-MC, and invoice are ready in Health Records.',
      createdAt: Date.now(),
    });
    store.messagesByConsultation[consultationId] = list;

    persistStore();
    notifyConsultation(consultationId);
    notifyMessages(consultationId);
    return structuredClone(target);
  },

  async payInvoice(consultationId, input: PayInvoiceInput) {
    const target = store.consultations.find((c) => c.id === consultationId);
    if (!target || !target.invoice) throw new Error('Invoice not found.');

    const hasMeds = (target.prescriptions?.length ?? 0) > 0;
    const deliveryFee = input.fulfillmentMethod === 'delivery' && hasMeds ? DELIVERY_FEE_SGD : 0;

    target.invoice = {
      ...target.invoice,
      fulfillmentMethod: input.fulfillmentMethod,
      deliveryAddress: input.deliveryAddress?.trim() || undefined,
      deliveryFee,
      totalAmount:
        target.invoice.consultationFee + target.invoice.medicationFee + deliveryFee,
      status: 'paid',
      paymentMethod: input.paymentMethod,
      paidAt: Date.now(),
    };

    persistStore();
    notifyConsultation(consultationId);
    return structuredClone(target);
  },

  subscribeMessages(consultationId, callback) {
    let listeners = messageListeners.get(consultationId);
    if (!listeners) {
      listeners = new Set();
      messageListeners.set(consultationId, listeners);
    }
    listeners.add(callback);
    callback(structuredClone(store.messagesByConsultation[consultationId] ?? []));
    return () => {
      listeners?.delete(callback);
    };
  },

  async sendMessage(consultationId, sender, text) {
    const cleaned = text.trim();
    if (!cleaned) return;
    const list = store.messagesByConsultation[consultationId] ?? [];
    list.push({
      id: `msg-${crypto.randomUUID()}`,
      senderId: sender.id,
      senderName: sender.name,
      senderRole: sender.role,
      text: cleaned,
      createdAt: Date.now(),
    });
    store.messagesByConsultation[consultationId] = list;
    persistStore();
    notifyMessages(consultationId);
  },
};
