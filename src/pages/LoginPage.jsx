import { Navigate, useLocation } from 'react-router-dom';
import { LogIn } from 'lucide-react';
import { ErrorState } from '../components/common/ErrorState';
import { LoadingState } from '../components/common/LoadingState';
import { useAuth } from '../hooks/useAuth';

export function LoginPage() {
  const { user, loading, isSubmitting, authError, authConfigured, signIn, clearError } = useAuth();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname
    ? `${location.state.from.pathname}${location.state.from.search || ''}`
    : '/tasks';

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-paper">
        <LoadingState label="Checking session..." />
      </div>
    );
  }

  if (user) {
    return <Navigate to={redirectTo} replace />;
  }

  const handleGoogleSignIn = async () => {
    try {
      await signIn();
    } catch {
      // Error state is handled by AuthContext.
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-sand/50 px-4">
      <div className="card-surface w-full max-w-sm p-8">
        <h1 className="text-2xl font-extrabold tracking-tight text-charcoal">
          dear<span className="text-olive">.</span>someday<span className="text-olive">.</span>
        </h1>
        <p className="mt-1.5 text-sm text-charcoal-muted">
          A little space for things on your mind.
        </p>

        {!authConfigured ? (
          <div className="mt-5 rounded-xl bg-warning-soft p-3.5 text-xs text-warning-dark">
            Firebase configuration is missing in <code>.env.local</code>. Add your web app config or
            set <code>VITE_USE_FIREBASE_EMULATORS=true</code>.
          </div>
        ) : null}

        {authError ? (
          <div className="mt-4">
            <ErrorState title="Could not sign in" message={authError} onRetry={clearError} />
          </div>
        ) : null}

        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={!authConfigured || isSubmitting}
          className="btn-primary mt-6 flex w-full items-center justify-center gap-2 px-5 py-3 text-sm disabled:cursor-not-allowed disabled:opacity-60"
        >
          <LogIn className="h-4 w-4" strokeWidth={2} />
          <span>{isSubmitting ? 'Signing in...' : 'Continue with Google'}</span>
        </button>

        <p className="mt-5 text-center text-xs text-charcoal-muted">
          Personal tasks and notes are private to your account by default.
        </p>
      </div>
    </div>
  );
}
