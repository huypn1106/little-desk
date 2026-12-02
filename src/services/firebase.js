import { initializeApp, getApps } from 'firebase/app';
import { getAuth, connectAuthEmulator } from 'firebase/auth';
import { getFirestore, connectFirestoreEmulator } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

const requiredKeys = ['apiKey', 'authDomain', 'projectId', 'appId'];

export const isFirebaseConfigured = requiredKeys.every(
  (key) => Boolean(firebaseConfig[key] && String(firebaseConfig[key]).trim())
);

const shouldUseEmulators = import.meta.env.VITE_USE_FIREBASE_EMULATORS === 'true';

// When running solely against local emulators before real web config is added,
// Firebase SDK still requires non-empty projectId/apiKey values.
const effectiveConfig = isFirebaseConfigured
  ? firebaseConfig
  : shouldUseEmulators
    ? {
        apiKey: 'demo-api-key',
        authDomain: 'demo-dear-someday.firebaseapp.com',
        projectId: firebaseConfig.projectId || 'demo-dear-someday',
        appId: '1:000000000000:web:demo000000000000',
      }
    : null;

let app = null;
let auth = null;
let db = null;
let emulatorsConnected = false;

if (effectiveConfig) {
  app = getApps().length > 0 ? getApps()[0] : initializeApp(effectiveConfig);
  auth = getAuth(app);
  db = getFirestore(app);

  if (shouldUseEmulators && !emulatorsConnected) {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
    connectFirestoreEmulator(db, '127.0.0.1', 8080);
    emulatorsConnected = true;
  }
}

export { app, auth, db, shouldUseEmulators };
