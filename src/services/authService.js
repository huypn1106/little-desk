import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { auth, db, isFirebaseConfigured, shouldUseEmulators } from './firebase';

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export function isAuthReady() {
  return Boolean(auth && db && (isFirebaseConfigured || shouldUseEmulators));
}

export function subscribeToAuthState(callback) {
  if (!auth) {
    callback(null);
    return () => {};
  }
  return onAuthStateChanged(auth, callback);
}

export async function signInWithGoogle() {
  if (!auth) {
    throw new Error('Firebase Auth is not configured. Check .env.local.');
  }
  const credential = await signInWithPopup(auth, googleProvider);
  return credential.user;
}

export async function signOutUser() {
  if (!auth) return;
  await firebaseSignOut(auth);
}

/**
 * Ensures `users/{uid}` exists and matches the user's current Google profile.
 * Avoids redundant writes on subsequent sign-ins when profile fields are unchanged.
 */
export async function syncUserProfile(user) {
  if (!db || !user?.uid) return null;

  const userRef = doc(db, 'users', user.uid);
  const nextProfile = {
    displayName: (user.displayName || user.email?.split('@')[0] || 'Desk User').slice(0, 120),
    email: (user.email || '').slice(0, 320),
    photoURL: user.photoURL ? user.photoURL.slice(0, 2048) : null,
  };

  const snap = await getDoc(userRef);

  if (!snap.exists()) {
    await setDoc(userRef, {
      ...nextProfile,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return nextProfile;
  }

  const existing = snap.data();
  const hasChanged =
    existing.displayName !== nextProfile.displayName ||
    existing.email !== nextProfile.email ||
    (existing.photoURL ?? null) !== nextProfile.photoURL;

  if (hasChanged) {
    await updateDoc(userRef, {
      ...nextProfile,
      updatedAt: serverTimestamp(),
    });
  }

  return {
    displayName: existing.displayName ?? nextProfile.displayName,
    email: existing.email ?? nextProfile.email,
    photoURL: existing.photoURL ?? nextProfile.photoURL,
    ...nextProfile,
  };
}
