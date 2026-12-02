import { useRef, useState } from 'react';
import { CheckSquare, CornerDownLeft, StickyNote } from 'lucide-react';
import { TASK_PRIORITIES } from '../../utils/validation';

export function QuickCapture({
  onCaptureTask,
  onCaptureNote,
  members = null,
  defaultType = 'task',
  placeholder,
  destinationLabel = 'My Desk',
}) {
  const taskSupported = typeof onCaptureTask === 'function';
  const noteSupported = typeof onCaptureNote === 'function';
  const initialType =
    defaultType === 'note' && noteSupported
      ? 'note'
      : taskSupported
        ? 'task'
        : 'note';

  const [captureType, setCaptureType] = useState(initialType);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('normal');
  const [dueDate, setDueDate] = useState('');
  const [assigneeId, setAssigneeId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const titleInputRef = useRef(null);

  const handleSubmit = async (e) => {
    e?.preventDefault();
    const cleanTitle = title.trim();
    const cleanDescription = description.trim();
    if (!cleanTitle) {
      setError(
        captureType === 'note'
          ? 'Note title is required.'
          : 'Task title is required.'
      );
      titleInputRef.current?.focus();
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      if (captureType === 'note' && noteSupported) {
        await onCaptureNote({
          title: cleanTitle,
          description: cleanDescription,
        });
      } else if (taskSupported) {
        await onCaptureTask({
          title: cleanTitle,
          description: cleanDescription,
          priority,
          dueDate: dueDate || null,
          ...(members ? { assigneeId: assigneeId || null } : {}),
        });
      }
      setTitle('');
      setDescription('');
      setDueDate('');
      setPriority('normal');
      setAssigneeId('');
      titleInputRef.current?.focus();
    } catch (err) {
      setError(err?.message || 'Could not save item.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDescriptionKeyDown = (e) => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const titlePlaceholder =
    placeholder ||
    (captureType === 'note' ? 'e.g. Weekend reading list...' : 'e.g. Finish onboarding flow...');

  return (
    <form
      onSubmit={handleSubmit}
      className="card-surface p-5 transition-all focus-within:border-olive/50"
    >
      <div className="mb-4 flex items-center justify-between gap-2">
        <div className="inline-flex rounded-full bg-sand p-1 text-xs">
          {taskSupported ? (
            <button
              type="button"
              onClick={() => {
                setCaptureType('task');
                setError(null);
              }}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-semibold transition-all ${
                captureType === 'task'
                  ? 'bg-paper text-olive shadow-xs'
                  : 'text-charcoal-muted hover:text-charcoal'
              }`}
            >
              <CheckSquare className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Task</span>
            </button>
          ) : null}
          {noteSupported ? (
            <button
              type="button"
              onClick={() => {
                setCaptureType('note');
                setError(null);
              }}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-semibold transition-all ${
                captureType === 'note'
                  ? 'bg-paper text-olive shadow-xs'
                  : 'text-charcoal-muted hover:text-charcoal'
              }`}
            >
              <StickyNote className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Note</span>
            </button>
          ) : null}
        </div>

        <span className="rounded-full bg-sand px-2.5 py-0.5 text-[11px] font-medium text-charcoal-muted">
          {destinationLabel}
        </span>
      </div>

      <div className="space-y-3">
        <div>
          <label
            htmlFor="quick-capture-title"
            className="mb-1.5 flex items-center gap-1 text-[11px] font-semibold text-charcoal-muted"
          >
            <span>{captureType === 'note' ? 'Note title' : 'Task title'}</span>
            <span className="text-olive" aria-hidden="true">
              *
            </span>
          </label>
          <input
            id="quick-capture-title"
            ref={titleInputRef}
            type="text"
            data-quick-capture="true"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (error) setError(null);
            }}
            placeholder={titlePlaceholder}
            aria-label={captureType === 'note' ? 'Note title' : 'Task title'}
            className="w-full rounded-xl border border-border bg-paper-elevated px-3.5 py-2.5 text-sm font-semibold text-charcoal placeholder:font-normal placeholder:text-charcoal-muted/65 transition-colors focus:border-olive focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="quick-capture-description"
            className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-charcoal-muted"
          >
            <span>Description</span>
            <span className="font-normal text-charcoal-muted/75">(optional)</span>
          </label>
          <textarea
            id="quick-capture-description"
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            onKeyDown={handleDescriptionKeyDown}
            placeholder="Add extra context, links, or details..."
            aria-label={captureType === 'note' ? 'Note description' : 'Task description'}
            className="w-full resize-none rounded-xl border border-border/80 bg-sand/45 px-3.5 py-2 text-xs text-charcoal placeholder:text-charcoal-muted/65 transition-colors focus:border-olive focus:bg-paper-elevated focus:outline-none"
          />
        </div>
      </div>

      {captureType === 'task' ? (
        <div className="mt-3.5 flex flex-wrap items-center gap-3 border-t border-dashed border-border pt-3 text-xs">
          <label className="flex items-center gap-1.5 text-charcoal-muted">
            <span>Priority</span>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
              className="input-pill px-2.5 py-1 text-charcoal"
            >
              {TASK_PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </label>

          <label className="flex items-center gap-1.5 text-charcoal-muted">
            <span>Due</span>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="input-pill px-2.5 py-1 text-charcoal"
            />
          </label>

          {members ? (
            <label className="flex items-center gap-1.5 text-charcoal-muted">
              <span>Assign</span>
              <select
                value={assigneeId}
                onChange={(e) => setAssigneeId(e.target.value)}
                className="input-pill px-2.5 py-1 text-charcoal"
              >
                <option value="">Unassigned</option>
                {members.map((m) => (
                  <option key={m.uid} value={m.uid}>
                    {m.displayName || 'Member'}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
        </div>
      ) : null}

      {error ? <p className="mt-2 text-xs font-medium text-error-dark">{error}</p> : null}

      <div className="mt-3 flex items-center justify-between border-t border-dashed border-border pt-3">
        <span className="text-[11px] text-charcoal-muted">
          Enter in title (or Cmd/Ctrl+Enter in description) to save
        </span>

        <button
          type="submit"
          disabled={submitting}
          className="btn-primary inline-flex items-center gap-1.5 px-4 py-1.5 text-xs disabled:opacity-60"
        >
          <CornerDownLeft className="h-3.5 w-3.5" strokeWidth={2} />
          <span>{submitting ? 'Saving...' : 'Save'}</span>
        </button>
      </div>
    </form>
  );
}
