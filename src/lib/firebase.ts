import { initializeApp, type FirebaseApp } from 'firebase/app';
import {
  browserSessionPersistence,
  connectAuthEmulator,
  getAuth,
  setPersistence,
  type Auth,
} from 'firebase/auth';
import {
  connectFirestoreEmulator,
  getFirestore,
  type Firestore,
} from 'firebase/firestore';

// 生产环境仅在显式开启 VITE_DEMO_MODE=true 时启用纯前端交互演示模式；
// 本地开发支持 VITE_USE_MOCK=true 或 VITE_DEMO_MODE=true。
export const isInteractiveDemoMode =
  import.meta.env.VITE_DEMO_MODE === 'true';

export const isMockBackendEnabled =
  isInteractiveDemoMode ||
  (import.meta.env.DEV && import.meta.env.VITE_USE_MOCK === 'true');

export const isFirebaseEmulatorEnabled =
  !isMockBackendEnabled &&
  import.meta.env.VITE_USE_FIREBASE_EMULATOR === 'true';

let appInstance: FirebaseApp | null = null;
let authInstance: Auth | null = null;
let dbInstance: Firestore | null = null;
let emulatorsConnected = false;

function getFirebaseConfig() {
  return {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'demo-api-key',
    authDomain:
      import.meta.env.VITE_FIREBASE_AUTH_DOMAIN ||
      'demo-medico-next.firebaseapp.com',
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'demo-medico-next',
    storageBucket:
      import.meta.env.VITE_FIREBASE_STORAGE_BUCKET ||
      'demo-medico-next.appspot.com',
    messagingSenderId:
      import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '000000000000',
    appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:000000000000:web:demo',
  };
}

// 仅在非 mock 模式下初始化 Firebase，避免纯前端 Demo 触发无效网络请求
export function getFirebaseClients(): { app: FirebaseApp; auth: Auth; db: Firestore } {
  if (!appInstance) {
    appInstance = initializeApp(getFirebaseConfig());
    authInstance = getAuth(appInstance);
    dbInstance = getFirestore(appInstance);

    setPersistence(authInstance, browserSessionPersistence).catch((err) => {
      console.error('Failed to set Firebase auth persistence:', err);
    });
  }

  if (!authInstance || !dbInstance) {
    throw new Error('Firebase clients failed to initialize.');
  }

  if (isFirebaseEmulatorEnabled && !emulatorsConnected) {
    const authHost =
      import.meta.env.VITE_FIREBASE_AUTH_EMULATOR_HOST ||
      'http://127.0.0.1:9099';
    const firestoreHost =
      import.meta.env.VITE_FIREBASE_FIRESTORE_EMULATOR_HOST || '127.0.0.1';
    const firestorePort = Number(
      import.meta.env.VITE_FIREBASE_FIRESTORE_EMULATOR_PORT || '8080'
    );

    connectAuthEmulator(authInstance, authHost, { disableWarnings: true });
    connectFirestoreEmulator(dbInstance, firestoreHost, firestorePort);
    emulatorsConnected = true;
  }

  return { app: appInstance, auth: authInstance, db: dbInstance };
}
