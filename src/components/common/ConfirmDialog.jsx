import { useEffect, useRef } from 'react';

export function ConfirmDialog({
  isOpen,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  onConfirm,
  onCancel,
}) {
  const cancelBtnRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return undefined;
    cancelBtnRef.current?.focus();
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onCancel]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/35 p-4"
    >
      <div className="dialog-surface w-full max-w-sm p-6">
        <h2 id="confirm-dialog-title" className="text-base font-bold text-charcoal">
          {title}
        </h2>
        {description ? (
          <p className="mt-2 text-sm text-charcoal-muted">{description}</p>
        ) : null}
        <div className="mt-6 flex justify-end gap-2.5 border-t border-dashed border-border pt-4">
          <button
            ref={cancelBtnRef}
            type="button"
            onClick={onCancel}
            className="btn-outlined px-4 py-2 text-sm"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`rounded-full px-4 py-2 text-sm font-semibold text-white transition-all ${
              destructive
                ? 'bg-error-main hover:bg-error-dark hover:shadow-[0_8px_16px_0_rgba(255,86,48,0.24)]'
                : 'btn-primary'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
