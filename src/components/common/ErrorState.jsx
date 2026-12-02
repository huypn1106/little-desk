import { AlertCircle } from 'lucide-react';

export function ErrorState({
  title = 'Something went wrong',
  message = 'Please try again.',
  onRetry,
}) {
  return (
    <div
      role="alert"
      className="rounded-2xl bg-error-soft p-4 text-sm text-error-dark"
    >
      <div className="flex items-start gap-2.5">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-error-main" />
        <div className="flex-1">
          <p className="font-semibold">{title}</p>
          <p className="mt-0.5 text-error-dark/90">{message}</p>
          {onRetry ? (
            <button
              type="button"
              onClick={onRetry}
              className="mt-3 rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-error-dark hover:bg-white/90"
            >
              Try again
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
