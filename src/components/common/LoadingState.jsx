import { Loader2 } from 'lucide-react';

export function LoadingState({ label = 'Loading...' }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center justify-center gap-2 py-12 text-sm text-charcoal-muted"
    >
      <Loader2 className="h-4 w-4 animate-spin text-olive" />
      <span>{label}</span>
    </div>
  );
}
