import { useState } from 'react';
import { Copy, Check, LogOut, Palette, ShieldAlert } from 'lucide-react';
import { ErrorState } from '../components/common/ErrorState';
import { ThemeColorPicker } from '../components/common/ThemeColorPicker';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { isFirebaseConfigured, shouldUseEmulators } from '../services/firebase';

export function SettingsPage() {
  const { user, profile, signOut, isSubmitting, authError, clearError } = useAuth();
  const { showToast } = useToast();
  const [copiedUid, setCopiedUid] = useState(false);

  const displayName = profile?.displayName || user?.displayName || 'Desk User';
  const email = profile?.email || user?.email || '';
  const photoURL = profile?.photoURL || user?.photoURL || null;

  const handleCopyUid = async () => {
    if (!user?.uid || !navigator?.clipboard) return;
    await navigator.clipboard.writeText(user.uid);
    setCopiedUid(true);
    setTimeout(() => setCopiedUid(false), 1800);
  };

  const handleSignOut = async () => {
    try {
      await signOut();
    } catch {
      // Error state is handled by AuthContext.
    }
  };

  return (
    <section className="mx-auto max-w-3xl space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-charcoal">Settings</h1>
        <p className="mt-1 text-sm text-charcoal-muted">Account profile and app details.</p>
      </header>

      {authError ? (
        <ErrorState title="Session notice" message={authError} onRetry={clearError} />
      ) : null}

      <div className="card-surface p-6">
        <div className="flex items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3.5">
            {photoURL ? (
              <img
                src={photoURL}
                alt={displayName}
                referrerPolicy="no-referrer"
                className="h-12 w-12 shrink-0 rounded-full object-cover"
              />
            ) : (
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-olive-soft text-sm font-bold text-olive-hover">
                {displayName.slice(0, 1).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-charcoal">{displayName}</p>
              {email ? <p className="truncate text-xs text-charcoal-muted">{email}</p> : null}
            </div>
          </div>

          <button
            type="button"
            onClick={handleSignOut}
            disabled={isSubmitting}
            className="btn-outlined inline-flex shrink-0 items-center gap-1.5 px-3.5 py-2 text-xs disabled:opacity-60"
          >
            <LogOut className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>{isSubmitting ? 'Signing out...' : 'Sign out'}</span>
          </button>
        </div>

        <div className="mt-5 border-t border-dashed border-border pt-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-medium text-charcoal-muted">Your Firebase UID</span>
            <div className="flex items-center gap-2">
              <code className="rounded-lg bg-sand px-2 py-1 text-[11px] font-medium text-charcoal">
                {user?.uid}
              </code>
              <button
                type="button"
                onClick={handleCopyUid}
                aria-label="Copy Firebase UID"
                className="btn-outlined inline-flex items-center gap-1 px-2.5 py-1 text-[11px]"
              >
                {copiedUid ? (
                  <>
                    <Check className="h-3 w-3 text-olive" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
          </div>
          <p className="mt-2 text-charcoal-muted">
            Your email is kept private on your own profile document and is not shared with other
            workspace members.
          </p>
        </div>
      </div>

      <div className="card-surface p-6">
        <div className="flex items-center gap-2">
          <Palette className="h-4 w-4 text-olive" strokeWidth={1.75} />
          <h2 className="text-sm font-bold text-charcoal">Theme color</h2>
        </div>
        <p className="mt-1 mb-4 text-xs text-charcoal-muted">
          Choose a pastel accent color for dear.someday. Saved locally in this browser.
        </p>
        <ThemeColorPicker
          onSelect={(preset) => showToast(`Switched to ${preset.label}.`)}
        />
      </div>

      <div className="card-surface p-6 text-sm">
        <h2 className="text-sm font-bold text-charcoal">Environment</h2>
        <div className="mt-3 space-y-2.5 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-charcoal-muted">Firebase web config</span>
            <span className="font-semibold text-charcoal">
              {isFirebaseConfigured ? 'Configured' : 'Using emulator fallback'}
            </span>
          </div>
          <div className="flex items-center justify-between border-t border-dashed border-border pt-2.5">
            <span className="text-charcoal-muted">Emulator mode</span>
            <span className="font-semibold text-charcoal">
              {shouldUseEmulators ? 'Enabled' : 'Disabled'}
            </span>
          </div>
        </div>
      </div>

      <div className="card-surface p-6">
        <div className="flex items-start gap-2.5">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-charcoal-muted" strokeWidth={1.75} />
          <div>
            <h2 className="text-sm font-bold text-charcoal">Account deletion</h2>
            <p className="mt-1 text-xs leading-relaxed text-charcoal-muted">
              Because dear.someday. runs entirely on Firebase Spark without a custom backend server,
              self-service full account and cross-workspace data wiping is not automated in this
              MVP. To remove your data, delete your personal tasks and notes inside the app, leave
              or delete your owned workspaces, and revoke access from your Google Account
              permissions or contact the project owner.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
