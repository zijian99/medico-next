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
} from '@/types/models';

function toMillis(value: unknown): number {
  if (value instanceof Timestamp) {
    return value.toMillis();
  }
  if (typeof value === 'number') {
    return value;
  }
  return Date.now();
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
    await setDoc(doc(db, 'Users', uid), {
      username: input.username.trim(),
      email: input.email.trim(),
      age: input.age,
      gender: input.gender,
      postal_code: input.postalCode.trim(),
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
    if (!updated) {
      throw new Error('Unable to load updated profile.');
    }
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
        available: data.available !== false,
      } satisfies DoctorProfile;
    });
  },

  async submitSymptomReport(patientId, bodyParts: BodyPartId[], symptoms: SymptomType[], notes) {
    const { db } = getFirebaseClients();
    const docRef = await addDoc(collection(db, 'Users', patientId, 'SymptomReports'), {
      patientId,
      bodyParts,
      symptoms,
      notes: notes.trim(),
      createdAt: serverTimestamp(),
    });

    return {
      id: docRef.id,
      patientId,
      bodyParts,
      symptoms,
      notes: notes.trim(),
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
        notes: typeof data.notes === 'string' ? data.notes : '',
        createdAt: toMillis(data.createdAt),
      };
    });
  },

  async createConsultation(patient, doctor) {
    const { db } = getFirebaseClients();
    const consultRef = await addDoc(collection(db, 'Consultations'), {
      patientId: patient.uid,
      patientName: patient.username,
      doctorId: doctor.uid,
      doctorName: doctor.name,
      status: 'active',
      createdAt: serverTimestamp(),
    });

    await addDoc(collection(consultRef, 'Messages'), {
      senderId: 'system',
      senderName: 'MediCo Assistant',
      senderRole: 'system',
      text: `Connected with ${doctor.name} (${doctor.specialty}). Please describe your symptoms and any relevant medical history.`,
      createdAt: serverTimestamp(),
    });

    return {
      id: consultRef.id,
      patientId: patient.uid,
      patientName: patient.username,
      doctorId: doctor.uid,
      doctorName: doctor.name,
      status: 'active',
      createdAt: Date.now(),
    } satisfies Consultation;
  },

  async listConsultationsForDoctor(doctorId) {
    const { db } = getFirebaseClients();
    const q = query(
      collection(db, 'Consultations'),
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
        status: data.status === 'completed' ? 'completed' : 'active',
        createdAt: toMillis(data.createdAt),
      } satisfies Consultation;
    });
  },

  async listConsultationsForPatient(patientId) {
    const { db } = getFirebaseClients();
    const q = query(
      collection(db, 'Consultations'),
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
        status: data.status === 'completed' ? 'completed' : 'active',
        createdAt: toMillis(data.createdAt),
      } satisfies Consultation;
    });
  },

  async completeConsultation(consultationId) {
    const { db } = getFirebaseClients();
    await updateDoc(doc(db, 'Consultations', consultationId), {
      status: 'completed',
    });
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
