import { useEffect, useState } from 'react';
import { Outlet } from 'react-router-dom';
import { WifiOff } from 'lucide-react';
import { useKeyboardShortcuts } from '../../hooks/useKeyboardShortcuts';
import { useUserWorkspaces } from '../../hooks/useWorkspace';
import { isFirebaseConfigured, shouldUseEmulators } from '../../services/firebase';
import { MobileNav } from './MobileNav';
import { Sidebar } from './Sidebar';

export function AppShell() {
  const { workspaces, createWorkspace, refresh: refreshWorkspaces } = useUserWorkspaces();
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useKeyboardShortcuts();

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-paper text-charcoal md:flex-row">
      <Sidebar workspaces={workspaces} onCreateWorkspace={createWorkspace} />
      <MobileNav workspaces={workspaces} onCreateWorkspace={createWorkspace} />
      <main className="flex-1 overflow-y-auto">
        {!isOnline ? (
          <div
            role="status"
            className="flex items-center gap-2 border-b border-border bg-warning-soft px-4 py-2 text-xs font-medium text-warning-dark"
          >
            <WifiOff className="h-3.5 w-3.5 shrink-0" />
            <span>You are offline. Changes will sync when your connection returns.</span>
          </div>
        ) : null}
        {!isFirebaseConfigured && !shouldUseEmulators ? (
          <div className="border-b border-border bg-sand px-4 py-2 text-xs text-charcoal-muted">
            Firebase config missing in <code>.env.local</code>. Add your web app config or set{' '}
            <code>VITE_USE_FIREBASE_EMULATORS=true</code>.
          </div>
        ) : null}
        {shouldUseEmulators ? (
          <div className="border-b border-border bg-olive-soft px-4 py-2 text-xs text-olive">
            Connected to local Firebase Emulator Suite mode.
          </div>
        ) : null}
        <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 md:py-8">
          <Outlet context={{ workspaces, refreshWorkspaces }} />
        </div>
      </main>
    </div>
  );
}
