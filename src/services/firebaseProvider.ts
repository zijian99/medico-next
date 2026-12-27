import {
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  onAuthStateChanged,
  reauthenticateWithCredential,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  updateEmail,
  updatePassword,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { getFirebaseClients } from '@/lib/firebase';
import type {
  CreateAppointmentInput,
  CreateSymptomReportInput,
  MedicoDataProvider,
} from '@/services/dataProvider';
import type {
  Appointment,
  BodyPartId,
  ChatMessage,
  CompleteConsultationPayload,
  Consultation,
  ConsultationStatus,
  DoctorProfile,
  InvoiceRecord,
  MedicalProfile,
  PayInvoiceInput,
  RegisterInput,
  SymptomDuration,
  SymptomReport,
  SymptomType,
  UpdateProfileInput,
  UserProfile,
} from '@/types/models';

const DELIVERY_FEE_SGD = 8;

function toMillis(value: unknown): number {
  if (value instanceof Timestamp) return value.toMillis();
  if (typeof value === 'number') return value;
  return Date.now();
}

function generateDocCode(prefix: string): string {
  const short = crypto.randomUUID().replace(/-/g, '').slice(0, 8).toUpperCase();
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  return `${prefix}-${datePart}-${short}`;
}

function parseMedicalProfile(raw: unknown): MedicalProfile | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const obj = raw as Record<string, unknown>;
  const ec = (obj.emergencyContact && typeof obj.emergencyContact === 'object'
    ? obj.emergencyContact
    : {}) as Record<string, unknown>;
  return {
    allergies: Array.isArray(obj.allergies) ? obj.allergies.map(String) : [],
    chronicConditions: Array.isArray(obj.chronicConditions)
      ? obj.chronicConditions.map(String)
      : [],
    currentMedications: Array.isArray(obj.currentMedications)
      ? obj.currentMedications.map(String)
      : [],
    bloodType:
      typeof obj.bloodType === 'string'
        ? (obj.bloodType as MedicalProfile['bloodType'])
        : 'Unknown',
    emergencyContact: {
      name: typeof ec.name === 'string' ? ec.name : '',
      relationship: typeof ec.relationship === 'string' ? ec.relationship : '',
      phone: typeof ec.phone === 'string' ? ec.phone : '',
    },
  };
}

function mapConsultation(id: string, data: Record<string, unknown>): Consultation {
  const statusRaw = data.status;
  const status: ConsultationStatus =
    statusRaw === 'waiting' ||
    statusRaw === 'in_progress' ||
    statusRaw === 'completed' ||
    statusRaw === 'cancelled'
      ? statusRaw
      : 'waiting';

  return {
    id,
    patientId: String(data.patientId ?? ''),
    patientName: String(data.patientName ?? 'Patient'),
    patientAge: typeof data.patientAge === 'number' ? data.patientAge : undefined,
    patientGender:
      data.patientGender === 'female' ||
      data.patientGender === 'male' ||
      data.patientGender === 'other'
        ? data.patientGender
        : undefined,
    patientMedicalProfile: parseMedicalProfile(data.patientMedicalProfile),
    doctorId: String(data.doctorId ?? ''),
    doctorName: String(data.doctorName ?? 'Doctor'),
    doctorSpecialty: String(data.doctorSpecialty ?? 'General Practice'),
    doctorLicenseNo: String(data.doctorLicenseNo ?? 'MCR-00000A'),
    status,
    symptomReport: data.symptomReport as SymptomReport | undefined,
    appointmentId: typeof data.appointmentId === 'string' ? data.appointmentId : undefined,
    clinicalSummary: data.clinicalSummary as Consultation['clinicalSummary'],
    prescriptions: Array.isArray(data.prescriptions)
      ? (data.prescriptions as Consultation['prescriptions'])
      : undefined,
    mc: data.mc as Consultation['mc'],
    invoice: data.invoice as Consultation['invoice'],
    createdAt: toMillis(data.createdAt),
    acceptedAt: data.acceptedAt ? toMillis(data.acceptedAt) : undefined,
    completedAt: data.completedAt ? toMillis(data.completedAt) : undefined,
  };
}

async function resolveProfile(uid: string, fallbackEmail: string): Promise<UserProfile | null> {
  const { db } = getFirebaseClients();

  const doctorSnap = await getDoc(doc(db, 'Doctors', uid));
  if (doctorSnap.exists()) {
    const data = doctorSnap.data();
    return {
      uid,
      username: typeof data.name === 'string' ? data.name : 'Doctor',
      email: typeof data.email === 'string' ? data.email : fallbackEmail,
      role: 'doctor',
      specialty: typeof data.specialty === 'string' ? data.specialty : 'General Practice',
      licenseNo: typeof data.licenseNo === 'string' ? data.licenseNo : 'MCR-00000A',
      consultationFee:
        typeof data.consultationFee === 'number' ? data.consultationFee : 25,
      available: data.available !== false,
    };
  }

  const userSnap = await getDoc(doc(db, 'Users', uid));
  if (userSnap.exists()) {
    const data = userSnap.data();
    return {
      uid,
      username: typeof data.username === 'string' ? data.username : 'Patient',
      email: typeof data.email === 'string' ? data.email : fallbackEmail,
      role: 'patient',
      postalCode: typeof data.postal_code === 'string' ? data.postal_code : '',
      age: typeof data.age === 'number' ? data.age : Number(data.age || 0) || undefined,
      gender:
        data.gender === 'female' || data.gender === 'male' || data.gender === 'other'
          ? data.gender
          : undefined,
      medicalProfile: parseMedicalProfile(data.medicalProfile),
    };
  }

  return null;
}

export const firebaseDataProvider: MedicoDataProvider = {
  subscribeAuth(callback) {
    const { auth } = getFirebaseClients();
    return onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        callback(null);
        return;
      }
      try {
        const profile = await resolveProfile(firebaseUser.uid, firebaseUser.email ?? '');
        callback(profile);
      } catch (err) {
        console.error('Failed to resolve user profile:', err);
        callback(null);
      }
    });
  },

  async signIn(email, password, expectedRole) {
    const { auth } = getFirebaseClients();
    const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
    const profile = await resolveProfile(credential.user.uid, credential.user.email ?? email);

    if (!profile || profile.role !== expectedRole) {
      await firebaseSignOut(auth);
      throw new Error('Invalid email or password.');
    }
    return profile;
  },

  async registerPatient(input: RegisterInput) {
    const { auth, db } = getFirebaseClients();
    const credential = await createUserWithEmailAndPassword(
      auth,
      input.email.trim(),
      input.password
    );
    const uid = credential.user.uid;
    const defaultMedicalProfile: MedicalProfile = {
      allergies: [],
      chronicConditions: [],
      currentMedications: [],
      bloodType: 'Unknown',
      emergencyContact: { name: '', relationship: '', phone: '' },
    };

    await setDoc(doc(db, 'Users', uid), {
      username: input.username.trim(),
      email: input.email.trim(),
      age: input.age,
      gender: input.gender,
      postal_code: input.postalCode.trim(),
      medicalProfile: defaultMedicalProfile,
      createdAt: serverTimestamp(),
    });

    return {
      uid,
      username: input.username.trim(),
      email: input.email.trim(),
      role: 'patient',
      age: input.age,
      gender: input.gender,
      postalCode: input.postalCode.trim(),
      medicalProfile: defaultMedicalProfile,
    };
  },

  async signOut() {
    const { auth } = getFirebaseClients();
    await firebaseSignOut(auth);
  },

  async updatePatientProfile(uid, input: UpdateProfileInput) {
    const { auth, db } = getFirebaseClients();
    const currentUser = auth.currentUser;
    if (!currentUser || currentUser.uid !== uid || !currentUser.email) {
      throw new Error('Please sign in again before updating your profile.');
    }

    const cred = EmailAuthProvider.credential(currentUser.email, input.currentPassword);
    await reauthenticateWithCredential(currentUser, cred);

    const nextEmail = input.email.trim();
    if (nextEmail !== currentUser.email) {
      await updateEmail(currentUser, nextEmail);
    }

    await updateDoc(doc(db, 'Users', uid), {
      username: input.username.trim(),
      email: nextEmail,
      postal_code: input.postalCode.trim(),
    });

    const updated = await resolveProfile(uid, nextEmail);
    if (!updated) throw new Error('Unable to load updated profile.');
    return updated;
  },

  async updateMedicalProfile(uid, medicalProfile) {
    const { db } = getFirebaseClients();
    await updateDoc(doc(db, 'Users', uid), { medicalProfile });
    const updated = await resolveProfile(uid, '');
    if (!updated) throw new Error('Unable to load updated profile.');
    return updated;
  },

  async changePassword(currentPassword, newPassword) {
    const { auth } = getFirebaseClients();
    const currentUser = auth.currentUser;
    if (!currentUser || !currentUser.email) {
      throw new Error('Please sign in again before changing your password.');
    }
    const cred = EmailAuthProvider.credential(currentUser.email, currentPassword);
    await reauthenticateWithCredential(currentUser, cred);
    await updatePassword(currentUser, newPassword);
  },

  async listDoctors() {
    const { db } = getFirebaseClients();
    const snapshot = await getDocs(collection(db, 'Doctors'));
    return snapshot.docs.map((item) => {
      const data = item.data();
      return {
        uid: item.id,
        name: typeof data.name === 'string' ? data.name : 'Dr. On-Duty',
        email: typeof data.email === 'string' ? data.email : '',
        specialty: typeof data.specialty === 'string' ? data.specialty : 'General Practice',
        licenseNo: typeof data.licenseNo === 'string' ? data.licenseNo : 'MCR-00000A',
        consultationFee: typeof data.consultationFee === 'number' ? data.consultationFee : 25,
        bio: typeof data.bio === 'string' ? data.bio : 'Singapore-registered general practitioner.',
        yearsExperience: typeof data.yearsExperience === 'number' ? data.yearsExperience : 8,
        languages: Array.isArray(data.languages) ? data.languages.map(String) : ['English'],
        available: data.available !== false,
        estimatedWaitMins:
          typeof data.estimatedWaitMins === 'number' ? data.estimatedWaitMins : 5,
      } satisfies DoctorProfile;
    });
  },

  async setDoctorAvailability(doctorId, available) {
    const { db } = getFirebaseClients();
    await updateDoc(doc(db, 'Doctors', doctorId), { available });
  },

  async submitSymptomReport(input: CreateSymptomReportInput) {
    const { db } = getFirebaseClients();
    const payload = {
      patientId: input.patientId,
      bodyParts: input.bodyParts,
      symptoms: input.symptoms,
      severity: input.severity,
      duration: input.duration,
      temperatureC: input.temperatureC ?? null,
      notes: input.notes.trim(),
      redFlagCleared: input.redFlagCleared,
      createdAt: serverTimestamp(),
    };
    const docRef = await addDoc(
      collection(db, 'Users', input.patientId, 'SymptomReports'),
      payload
    );
    return {
      id: docRef.id,
      patientId: input.patientId,
      bodyParts: input.bodyParts,
      symptoms: input.symptoms,
      severity: input.severity,
      duration: input.duration,
      temperatureC: input.temperatureC,
      notes: input.notes.trim(),
      redFlagCleared: input.redFlagCleared,
      createdAt: Date.now(),
    } satisfies SymptomReport;
  },

  async listSymptomReports(patientId) {
    const { db } = getFirebaseClients();
    const q = query(
      collection(db, 'Users', patientId, 'SymptomReports'),
      orderBy('createdAt', 'desc')
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map((item) => {
      const data = item.data();
      return {
        id: item.id,
        patientId,
        bodyParts: Array.isArray(data.bodyParts) ? (data.bodyParts as BodyPartId[]) : [],
        symptoms: Array.isArray(data.symptoms) ? (data.symptoms as SymptomType[]) : [],
        severity: typeof data.severity === 'number' ? data.severity : 3,
        duration: (typeof data.duration === 'string'
          ? data.duration
          : '1–3 days') as SymptomDuration,
        temperatureC: typeof data.temperatureC === 'number' ? data.temperatureC : undefined,
        notes: typeof data.notes === 'string' ? data.notes : '',
        redFlagCleared: data.redFlagCleared !== false,
        createdAt: toMillis(data.createdAt),
      };
    });
  },

  async createAppointment(input: CreateAppointmentInput) {
    const { db } = getFirebaseClients();
    const docRef = await addDoc(collection(db, 'Appointments'), {
      patientId: input.patient.uid,
      patientName: input.patient.username,
      doctorId: input.doctor.uid,
      doctorName: input.doctor.name,
      doctorSpecialty: input.doctor.specialty,
      date: input.date,
      timeSlot: input.timeSlot,
      reason: input.reason.trim(),
      status: 'scheduled',
      symptomReportId: input.symptomReportId ?? null,
      createdAt: serverTimestamp(),
    });

    return {
      id: docRef.id,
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
  },

  async listAppointmentsForPatient(patientId) {
    const { db } = getFirebaseClients();
    const q = query(
      collection(db, 'Appointments'),
      where('patientId', '==', patientId),
      orderBy('createdAt', 'desc')
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map((item) => {
      const data = item.data();
      return {
        id: item.id,
        patientId: String(data.patientId ?? patientId),
        patientName: String(data.patientName ?? 'Patient'),
        doctorId: String(data.doctorId ?? ''),
        doctorName: String(data.doctorName ?? 'Doctor'),
        doctorSpecialty: String(data.doctorSpecialty ?? 'General Practice'),
        date: String(data.date ?? ''),
        timeSlot: String(data.timeSlot ?? ''),
        reason: String(data.reason ?? ''),
        status:
          data.status === 'cancelled' || data.status === 'completed'
            ? data.status
            : 'scheduled',
        symptomReportId:
          typeof data.symptomReportId === 'string' ? data.symptomReportId : undefined,
        createdAt: toMillis(data.createdAt),
      } satisfies Appointment;
    });
  },

  async listAppointmentsForDoctor(doctorId) {
    const { db } = getFirebaseClients();
    const q = query(
      collection(db, 'Appointments'),
      where('doctorId', '==', doctorId),
      orderBy('createdAt', 'desc')
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map((item) => {
      const data = item.data();
      return {
        id: item.id,
        patientId: String(data.patientId ?? ''),
        patientName: String(data.patientName ?? 'Patient'),
        doctorId: String(data.doctorId ?? doctorId),
        doctorName: String(data.doctorName ?? 'Doctor'),
        doctorSpecialty: String(data.doctorSpecialty ?? 'General Practice'),
        date: String(data.date ?? ''),
        timeSlot: String(data.timeSlot ?? ''),
        reason: String(data.reason ?? ''),
        status:
          data.status === 'cancelled' || data.status === 'completed'
            ? data.status
            : 'scheduled',
        symptomReportId:
          typeof data.symptomReportId === 'string' ? data.symptomReportId : undefined,
        createdAt: toMillis(data.createdAt),
      } satisfies Appointment;
    });
  },

  async cancelAppointment(appointmentId) {
    const { db } = getFirebaseClients();
    await updateDoc(doc(db, 'Appointments', appointmentId), { status: 'cancelled' });
  },

  async startAppointmentSession(appointmentId) {
    const { db } = getFirebaseClients();
    const apptRef = doc(db, 'Appointments', appointmentId);
    const apptSnap = await getDoc(apptRef);
    if (!apptSnap.exists()) throw new Error('Appointment not found.');
    const apptData = apptSnap.data();

    const doctorSnap = await getDoc(doc(db, 'Doctors', String(apptData.doctorId ?? '')));
    const doctorData = doctorSnap.exists() ? doctorSnap.data() : {};
    const patientSnap = await getDoc(doc(db, 'Users', String(apptData.patientId ?? '')));
    const patientData = patientSnap.exists() ? patientSnap.data() : {};

    const consultRef = await addDoc(collection(db, 'Consultations'), {
      patientId: String(apptData.patientId ?? ''),
      patientName: String(apptData.patientName ?? 'Patient'),
      patientAge: typeof patientData.age === 'number' ? patientData.age : null,
      patientGender: typeof patientData.gender === 'string' ? patientData.gender : null,
      patientMedicalProfile: patientData.medicalProfile ?? null,
      doctorId: String(apptData.doctorId ?? ''),
      doctorName: String(apptData.doctorName ?? doctorData.name ?? 'Doctor'),
      doctorSpecialty: String(
        apptData.doctorSpecialty ?? doctorData.specialty ?? 'General Practice'
      ),
      doctorLicenseNo: String(doctorData.licenseNo ?? 'MCR-00000A'),
      status: 'in_progress',
      appointmentId,
      createdAt: serverTimestamp(),
      acceptedAt: serverTimestamp(),
    });

    await updateDoc(apptRef, { status: 'completed' });
    await addDoc(collection(consultRef, 'Messages'), {
      senderId: 'system',
      senderName: 'MediCo Clinic',
      senderRole: 'system',
      text: `Scheduled appointment (${String(apptData.date ?? '')} ${String(
        apptData.timeSlot ?? ''
      )}) started. Reason: ${String(apptData.reason ?? '')}`,
      createdAt: serverTimestamp(),
    });

    const createdSnap = await getDoc(consultRef);
    if (!createdSnap.exists()) throw new Error('Failed to create consultation.');
    return mapConsultation(createdSnap.id, createdSnap.data());
  },

  async createConsultation(patient, doctor, options) {
    const { db } = getFirebaseClients();
    const consultRef = await addDoc(collection(db, 'Consultations'), {
      patientId: patient.uid,
      patientName: patient.username,
      patientAge: patient.age ?? null,
      patientGender: patient.gender ?? null,
      patientMedicalProfile: patient.medicalProfile ?? null,
      doctorId: doctor.uid,
      doctorName: doctor.name,
      doctorSpecialty: doctor.specialty,
      doctorLicenseNo: doctor.licenseNo,
      status: 'waiting',
      symptomReport: options?.symptomReport ?? null,
      appointmentId: options?.appointmentId ?? null,
      createdAt: serverTimestamp(),
    });

    await addDoc(collection(consultRef, 'Messages'), {
      senderId: 'system',
      senderName: 'MediCo Triage Desk',
      senderRole: 'system',
      text: `You are in the queue for ${doctor.name} (${doctor.specialty}). Estimated wait: ~${doctor.estimatedWaitMins} mins. Feel free to leave additional details while waiting.`,
      createdAt: serverTimestamp(),
    });

    return {
      id: consultRef.id,
      patientId: patient.uid,
      patientName: patient.username,
      patientAge: patient.age,
      patientGender: patient.gender,
      patientMedicalProfile: patient.medicalProfile,
      doctorId: doctor.uid,
      doctorName: doctor.name,
      doctorSpecialty: doctor.specialty,
      doctorLicenseNo: doctor.licenseNo,
      status: 'waiting',
      symptomReport: options?.symptomReport,
      appointmentId: options?.appointmentId,
      createdAt: Date.now(),
    };
  },

  async getConsultation(consultationId) {
    const { db } = getFirebaseClients();
    const snap = await getDoc(doc(db, 'Consultations', consultationId));
    if (!snap.exists()) return null;
    return mapConsultation(snap.id, snap.data());
  },

  subscribeConsultation(consultationId, callback) {
    const { db } = getFirebaseClients();
    return onSnapshot(
      doc(db, 'Consultations', consultationId),
      (snap) => {
        callback(snap.exists() ? mapConsultation(snap.id, snap.data()) : null);
      },
      (err) => {
        console.error('Failed to subscribe consultation:', err);
      }
    );
  },

  async listConsultationsForDoctor(doctorId) {
    const { db } = getFirebaseClients();
    const q = query(
      collection(db, 'Consultations'),
      where('doctorId', '==', doctorId),
      orderBy('createdAt', 'desc')
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map((item) => mapConsultation(item.id, item.data()));
  },

  async listConsultationsForPatient(patientId) {
    const { db } = getFirebaseClients();
    const q = query(
      collection(db, 'Consultations'),
      where('patientId', '==', patientId),
      orderBy('createdAt', 'desc')
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map((item) => mapConsultation(item.id, item.data()));
  },

  async acceptConsultation(consultationId) {
    const { db } = getFirebaseClients();
    const ref = doc(db, 'Consultations', consultationId);
    await updateDoc(ref, {
      status: 'in_progress',
      acceptedAt: serverTimestamp(),
    });
    await addDoc(collection(ref, 'Messages'), {
      senderId: 'system',
      senderName: 'MediCo Clinic',
      senderRole: 'system',
      text: 'The doctor has joined the consultation room.',
      createdAt: serverTimestamp(),
    });
    const snap = await getDoc(ref);
    if (!snap.exists()) throw new Error('Consultation not found.');
    return mapConsultation(snap.id, snap.data());
  },

  async cancelConsultation(consultationId) {
    const { db } = getFirebaseClients();
    await updateDoc(doc(db, 'Consultations', consultationId), {
      status: 'cancelled',
    });
  },

  async completeConsultation(consultationId, payload: CompleteConsultationPayload) {
    const { db } = getFirebaseClients();
    const ref = doc(db, 'Consultations', consultationId);
    const existingSnap = await getDoc(ref);
    if (!existingSnap.exists()) throw new Error('Consultation not found.');
    const existing = mapConsultation(existingSnap.id, existingSnap.data());

    const medicationFee = payload.prescriptions.reduce((sum, item) => sum + item.price, 0);
    const hasMeds = payload.prescriptions.length > 0;
    const invoice: InvoiceRecord = {
      invoiceNumber: generateDocCode('INV'),
      consultationFee: payload.consultationFee,
      medicationFee,
      deliveryFee: hasMeds ? DELIVERY_FEE_SGD : 0,
      totalAmount: payload.consultationFee + medicationFee + (hasMeds ? DELIVERY_FEE_SGD : 0),
      fulfillmentMethod: hasMeds ? 'delivery' : 'none',
      status: 'unpaid',
    };

    const mc = payload.mc
      ? {
          ...payload.mc,
          mcNumber: generateDocCode('MC'),
          issuedAt: Date.now(),
          doctorName: existing.doctorName,
          doctorLicenseNo: existing.doctorLicenseNo,
        }
      : null;

    await updateDoc(ref, {
      status: 'completed',
      completedAt: serverTimestamp(),
      clinicalSummary: { ...payload.clinicalSummary, publishedAt: Date.now() },
      prescriptions: payload.prescriptions,
      mc,
      invoice,
    });

    await addDoc(collection(ref, 'Messages'), {
      senderId: 'system',
      senderName: 'MediCo Clinic',
      senderRole: 'system',
      text: 'Consultation completed. Your clinical summary, prescription, and invoice are now available in Health Records.',
      createdAt: serverTimestamp(),
    });

    const updatedSnap = await getDoc(ref);
    if (!updatedSnap.exists()) throw new Error('Consultation not found.');
    return mapConsultation(updatedSnap.id, updatedSnap.data());
  },

  async payInvoice(consultationId, input: PayInvoiceInput) {
    const { db } = getFirebaseClients();
    const ref = doc(db, 'Consultations', consultationId);
    const snap = await getDoc(ref);
    if (!snap.exists()) throw new Error('Consultation not found.');
    const consult = mapConsultation(snap.id, snap.data());
    if (!consult.invoice) throw new Error('No invoice found for this consultation.');

    const deliveryFee =
      input.fulfillmentMethod === 'delivery' && (consult.prescriptions?.length ?? 0) > 0
        ? DELIVERY_FEE_SGD
        : 0;
    const updatedInvoice: InvoiceRecord = {
      ...consult.invoice,
      fulfillmentMethod: input.fulfillmentMethod,
      deliveryAddress: input.deliveryAddress?.trim() || undefined,
      deliveryFee,
      totalAmount:
        consult.invoice.consultationFee + consult.invoice.medicationFee + deliveryFee,
      status: 'paid',
      paymentMethod: input.paymentMethod,
      paidAt: Date.now(),
    };

    await updateDoc(ref, { invoice: updatedInvoice });
    return { ...consult, invoice: updatedInvoice };
  },

  subscribeMessages(consultationId, callback) {
    const { db } = getFirebaseClients();
    const q = query(
      collection(db, 'Consultations', consultationId, 'Messages'),
      orderBy('createdAt', 'asc')
    );
    return onSnapshot(
      q,
      (snapshot) => {
        const list: ChatMessage[] = snapshot.docs.map((item) => {
          const data = item.data();
          const role =
            data.senderRole === 'doctor' || data.senderRole === 'patient'
              ? data.senderRole
              : 'system';
          return {
            id: item.id,
            senderId: String(data.senderId ?? ''),
            senderName: String(data.senderName ?? 'Unknown'),
            senderRole: role,
            text: String(data.text ?? ''),
            createdAt: toMillis(data.createdAt),
          };
        });
        callback(list);
      },
      (err) => {
        console.error('Failed to subscribe consultation messages:', err);
      }
    );
  },

  async sendMessage(consultationId, sender, text) {
    const { db } = getFirebaseClients();
    const cleaned = text.trim();
    if (!cleaned) return;
    await addDoc(collection(db, 'Consultations', consultationId, 'Messages'), {
      senderId: sender.id,
      senderName: sender.name,
      senderRole: sender.role,
      text: cleaned,
      createdAt: serverTimestamp(),
    });
  },
};
