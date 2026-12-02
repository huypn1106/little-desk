import { useEffect, useState } from 'react';
import { CheckSquare, X } from 'lucide-react';
import { extractNoteFields, validateNoteInput } from '../../utils/validation';

export function NoteEditor({ note, onSave, onConvertToTask, onClose }) {
  const initialFields = extractNoteFields(note);
  const [title, setTitle] = useState(initialFields.title);
  const [description, setDescription] = useState(initialFields.description);
  const [isPinned, setIsPinned] = useState(Boolean(note?.isPinned));
  const [saving, setSaving] = useState(false);
  const [converting, setConverting] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    const nextFields = extractNoteFields(note);
    setTitle(nextFields.title);
    setDescription(nextFields.description);
    setIsPinned(Boolean(note?.isPinned));
    setError(null);
  }, [note]);

  useEffect(() => {
    if (!note) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [note, onClose]);

  if (!note) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const check = validateNoteInput({
      title,
      description,
      isPinned: note.isArchived ? false : isPinned,
      isArchived: Boolean(note.isArchived),
    });
    if (!check.valid) {
      setError(check.error);
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await onSave(
        note.id,
        {
          title: check.data.title,
          description: check.data.description,
          isPinned: check.data.isPinned,
        },
        note
      );
      onClose();
    } catch (err) {
      setError(err?.message || 'Could not update note.');
    } finally {
      setSaving(false);
    }
  };

  const handleConvert = async () => {
    if (!onConvertToTask) return;
    setConverting(true);
    setError(null);
    try {
      await onConvertToTask(note);
      onClose();
    } catch (err) {
      setError(err?.message || 'Could not convert note to task.');
    } finally {
      setConverting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="note-editor-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/35 p-4"
    >
      <form
        onSubmit={handleSubmit}
        className="dialog-surface w-full max-w-md p-6"
      >
        <div className="flex items-center justify-between border-b border-dashed border-border pb-3">
          <h2 id="note-editor-title" className="text-base font-bold text-charcoal">
            Edit note
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close note editor"
            className="rounded-full p-1.5 text-charcoal-muted hover:bg-sand hover:text-charcoal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-4 text-sm">
          <div>
            <label htmlFor="note-title" className="block text-xs font-semibold text-charcoal-muted">
              Title
            </label>
            <input
              id="note-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Note title (required)..."
              className="input-pill mt-1.5 w-full px-3.5 py-2 text-sm text-charcoal"
              autoFocus
            />
          </div>

          <div>
            <label
              htmlFor="note-description"
              className="block text-xs font-semibold text-charcoal-muted"
            >
              Description
            </label>
            <textarea
              id="note-description"
              rows={5}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional note details..."
              className="mt-1.5 w-full rounded-2xl border border-[rgba(145,158,171,0.32)] bg-paper px-3.5 py-2.5 text-sm text-charcoal placeholder:text-charcoal-muted/70 focus:border-charcoal focus:outline-none"
            />
          </div>

          {!note.isArchived ? (
            <label className="flex items-center gap-2 text-xs font-medium text-charcoal">
              <input
                type="checkbox"
                checked={isPinned}
                onChange={(e) => setIsPinned(e.target.checked)}
                className="rounded border-border accent-olive"
              />
              <span>Pin this note to the top</span>
            </label>
          ) : null}

          {error ? <p className="text-xs font-medium text-error-dark">{error}</p> : null}
        </div>

        <div className="mt-6 flex items-center justify-between gap-2 border-t border-dashed border-border pt-4">
          <div>
            {onConvertToTask && !note.isArchived ? (
              <button
                type="button"
                onClick={handleConvert}
                disabled={saving || converting}
                className="btn-outlined inline-flex items-center gap-1.5 px-3 py-1.5 text-xs disabled:opacity-60"
              >
                <CheckSquare className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>{converting ? 'Converting...' : 'Convert to task'}</span>
              </button>
            ) : null}
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="btn-outlined px-4 py-2 text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || converting}
              className="btn-primary px-4 py-2 text-sm disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
