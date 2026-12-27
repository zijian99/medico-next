/**
 * 向本地 Firebase Auth / Firestore Emulator 写入完整演示账号、健康档案与医生目录。
 * 运行前先执行 `pnpm emulators`。
 */
const PROJECT_ID = process.env.FIREBASE_PROJECT_ID || 'demo-medico-next';
const AUTH_BASE = process.env.AUTH_EMULATOR_HOST || 'http://127.0.0.1:9099';
const FIRESTORE_BASE = process.env.FIRESTORE_EMULATOR_HOST || 'http://127.0.0.1:8080';

async function createEmulatorUser(email, password, displayName) {
  const res = await fetch(
    `${AUTH_BASE}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-api-key`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email,
        password,
        displayName,
        returnSecureToken: true,
      }),
    }
  );
  const data = await res.json();
  if (!res.ok) {
    throw new Error(`Auth seed failed for ${email}: ${JSON.stringify(data)}`);
  }
  return data.localId;
}

async function writeDoc(path, fields) {
  const res = await fetch(
    `${FIRESTORE_BASE}/v1/projects/${PROJECT_ID}/databases/(default)/documents/${path}`,
    {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer owner',
      },
      body: JSON.stringify({ fields }),
    }
  );
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Firestore seed failed for ${path}: ${text}`);
  }
}

async function main() {
  const patientUid = await createEmulatorUser('patient@medico.local', 'Demo1234!', 'Alex Tan');
  const doctorUid = await createEmulatorUser('doctor@medico.local', 'Demo1234!', 'Dr. Evelyn Tan');

  await writeDoc(`Users/${patientUid}`, {
    username: { stringValue: 'Alex Tan' },
    email: { stringValue: 'patient@medico.local' },
    postal_code: { stringValue: '569666' },
    age: { integerValue: '29' },
    gender: { stringValue: 'male' },
    medicalProfile: {
      mapValue: {
        fields: {
          allergies: { arrayValue: { values: [{ stringValue: 'Penicillin' }] } },
          chronicConditions: { arrayValue: { values: [{ stringValue: 'Allergic Rhinitis' }] } },
          currentMedications: { arrayValue: { values: [{ stringValue: 'Cetirizine 10mg PRN' }] } },
          bloodType: { stringValue: 'O+' },
          emergencyContact: {
            mapValue: {
              fields: {
                name: { stringValue: 'Rachel Tan' },
                relationship: { stringValue: 'Sister' },
                phone: { stringValue: '+65 9123 4567' },
              },
            },
          },
        },
      },
    },
  });

  await writeDoc(`Doctors/${doctorUid}`, {
    name: { stringValue: 'Dr. Evelyn Tan' },
    email: { stringValue: 'doctor@medico.local' },
    specialty: { stringValue: 'Family Medicine & General Practice' },
    licenseNo: { stringValue: 'MCR-18492A' },
    consultationFee: { integerValue: '25' },
    bio: { stringValue: '10+ years in primary care and acute respiratory management in Singapore.' },
    yearsExperience: { integerValue: '11' },
    languages: {
      arrayValue: {
        values: [{ stringValue: 'English' }, { stringValue: 'Mandarin' }],
      },
    },
    available: { booleanValue: true },
    estimatedWaitMins: { integerValue: '5' },
  });

  console.log('Seeded Firebase Emulator accounts:');
  console.log('  Patient: patient@medico.local / Demo1234!');
  console.log('  Doctor : doctor@medico.local  / Demo1234!');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
