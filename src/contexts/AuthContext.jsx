import { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import {
  isAuthReady,
  signInWithGoogle,
  signOutUser,
  subscribeToAuthState,
  syncUserProfile,
} from '../services/authService';

export const AuthContext = createContext(null);

function formatAuthError(err) {
  const code = err?.code || '';
  if (code === 'auth/popup-closed-by-user') {
    return 'Sign-in popup was closed before completing.';
  }
  if (code === 'auth/popup-blocked') {
    return 'Sign-in popup was blocked by your browser. Please allow popups and try again.';
  }
  if (code === 'auth/unauthorized-domain') {
    return 'This domain is not authorized in Firebase Authentication settings.';
  }
  if (code === 'permission-denied') {
    return 'Permission denied while syncing your profile. Check Firestore Security Rules.';
  }
  return err?.message || 'Authentication failed. Please try again.';
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const authConfigured = isAuthReady();

  useEffect(() => {
    if (!authConfigured) {
      setLoading(false);
      return undefined;
    }

    let isMounted = true;
    const unsubscribe = subscribeToAuthState(async (firebaseUser) => {
      if (!isMounted) return;

      if (!firebaseUser) {
        setUser(null);
        setProfile(null);
        setLoading(false);
        return;
      }

      setUser(firebaseUser);
      try {
        const synced = await syncUserProfile(firebaseUser);
        if (isMounted) {
          setProfile(synced);
          setAuthError(null);
        }
      } catch (err) {
        if (isMounted) {
          setAuthError(formatAuthError(err));
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, [authConfigured]);

  const signIn = useCallback(async () => {
    setAuthError(null);
    setIsSubmitting(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setAuthError(formatAuthError(err));
      throw err;
    } finally {
      setIsSubmitting(false);
    }
  }, []);

  const signOut = useCallback(async () => {
    setAuthError(null);
    setIsSubmitting(true);
    try {
      await signOutUser();
    } catch (err) {
      setAuthError(formatAuthError(err));
      throw err;
    } finally {
      setIsSubmitting(false);
    }
  }, []);

  const clearError = useCallback(() => setAuthError(null), []);

  const value = useMemo(
    () => ({
      user,
      profile,
      loading,
      isSubmitting,
      authError,
      authConfigured,
      signIn,
      signOut,
      clearError,
    }),
    [user, profile, loading, isSubmitting, authError, authConfigured, signIn, signOut, clearError]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
