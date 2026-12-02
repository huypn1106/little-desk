import { LogOut, Settings } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { ThemeColorPicker } from '../common/ThemeColorPicker';

export function UserNavFooter({ onNavigate }) {
  const { user, profile, signOut, isSubmitting } = useAuth();
  const displayName = profile?.displayName || user?.displayName || 'Desk User';
  const photoURL = profile?.photoURL || user?.photoURL || null;

  const handleSignOut = async () => {
    try {
      await signOut();
      onNavigate?.();
    } catch {
      // AuthContext stores any sign-out error.
    }
  };

  return (
    <div className="space-y-2 border-t border-dashed border-border p-3.5">
      <ThemeColorPicker compact />

      <NavLink
        to="/settings"
        onClick={onNavigate}
        className={({ isActive }) =>
          `flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm transition-colors ${
            isActive
              ? 'bg-olive-soft font-semibold text-olive'
              : 'font-medium text-charcoal-muted hover:bg-sand hover:text-charcoal'
          }`
        }
      >
        <Settings className="h-4 w-4 shrink-0" strokeWidth={1.75} />
        <span>Settings</span>
      </NavLink>

      <div className="flex items-center justify-between gap-2 rounded-xl bg-sand px-3 py-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          {photoURL ? (
            <img
              src={photoURL}
              alt={displayName}
              referrerPolicy="no-referrer"
              className="h-8 w-8 shrink-0 rounded-full object-cover"
            />
          ) : (
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-olive-soft text-xs font-bold text-olive-hover">
              {displayName.slice(0, 1).toUpperCase()}
            </div>
          )}
          <span className="truncate text-xs font-semibold text-charcoal">{displayName}</span>
        </div>

        <button
          type="button"
          onClick={handleSignOut}
          disabled={isSubmitting}
          aria-label="Sign out"
          title="Sign out"
          className="rounded-full p-1.5 text-charcoal-muted transition-colors hover:bg-white hover:text-charcoal disabled:opacity-50"
        >
          <LogOut className="h-3.5 w-3.5" strokeWidth={1.75} />
        </button>
      </div>
    </div>
  );
}
