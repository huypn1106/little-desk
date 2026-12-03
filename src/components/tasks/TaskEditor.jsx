import { useEffect, useState } from 'react';
import { Archive, ArchiveRestore, Copy, StickyNote, X } from 'lucide-react';
import { formatDateInput } from '../../utils/dateUtils';
import {
  TASK_PRIORITIES,
  TASK_STATUSES,
  defaultProgressForStatus,
  normalizeTaskProgress,
  validateTaskInput,
} from '../../utils/validation';

export function TaskEditor({
  task,
  createDefaults = null,
  members = null,
  onCreate,
  onSave,
  onClone,
  onToggleArchive,
  onConvertToNote,
  onClose,
}) {
  const isOpen = Boolean(task || createDefaults);
  const isCreate = !task && Boolean(createDefaults);
  const source = task || createDefaults;
  const initialStatus = source?.status || 'todo';

  const [title, setTitle] = useState(source?.title || '');
  const [description, setDescription] = useState(source?.description || '');
  const [status, setStatus] = useState(initialStatus);
  const [priority, setPriority] = useState(source?.priority || 'normal');
  const [progress, setProgress] = useState(normalizeTaskProgress(source?.progress, initialStatus));
  const [dueDate, setDueDate] = useState(formatDateInput(source?.dueDate));
  const [assigneeId, setAssigneeId] = useState(source?.assigneeId || '');
  const [saving, setSaving] = useState(false);
  const [converting, setConverting] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    const nextSource = task || createDefaults;
    const nextStatus = nextSource?.status || 'todo';
    setTitle(nextSource?.title || '');
    setDescription(nextSource?.description || '');
    setStatus(nextStatus);
    setPriority(nextSource?.priority || 'normal');
    setProgress(normalizeTaskProgress(nextSource?.progress, nextStatus));
    setDueDate(formatDateInput(nextSource?.dueDate));
    setAssigneeId(nextSource?.assigneeId || '');
    setError(null);
  }, [task, createDefaults]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleStatusChange = (nextStatus) => {
    const prevDefault = defaultProgressForStatus(status);
    setStatus(nextStatus);
    if (progress === prevDefault) {
      setProgress(defaultProgressForStatus(nextStatus));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const check = validateTaskInput({ title, description, status, priority, progress });
    if (!check.valid) {
      setError(check.error);
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const payload = {
        ...check.data,
        dueDate: dueDate || null,
        ...(members ? { assigneeId: assigneeId || null } : {}),
      };

      if (isCreate && onCreate) {
        await onCreate(payload);
      } else if (task && onSave) {
        await onSave(task.id, payload, task);
      }
      onClose();
    } catch (err) {
      setError(err?.message || (isCreate ? 'Could not create task.' : 'Could not update task.'));
    } finally {
      setSaving(false);
    }
  };

  const handleConvert = async () => {
    if (!onConvertToNote) return;
    setConverting(true);
    setError(null);
    try {
      await onConvertToNote(task);
      onClose();
    } catch (err) {
      setError(err?.message || 'Could not convert task to note.');
    } finally {
      setConverting(false);
    }
  };

  const handleToggleArchive = async () => {
    if (!onToggleArchive) return;
    setSaving(true);
    setError(null);
    try {
      await onToggleArchive(task);
      onClose();
    } catch (err) {
      setError(err?.message || 'Could not update archive state.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="task-editor-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/35 p-4"
    >
      <form
        onSubmit={handleSubmit}
        className="dialog-surface w-full max-w-md p-6"
      >
        <div className="flex items-center justify-between border-b border-dashed border-border pb-3">
          <h2 id="task-editor-title" className="text-base font-bold text-charcoal">
            {isCreate ? (createDefaults?.isClone ? 'Clone task' : 'New task') : 'Edit task'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={isCreate ? 'Close task dialog' : 'Close task editor'}
            className="rounded-full p-1.5 text-charcoal-muted hover:bg-sand hover:text-charcoal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-4 text-sm">
          <div>
            <label htmlFor="task-title" className="flex items-center gap-1 text-xs font-semibold text-charcoal-muted">
              <span>Title</span>
              <span className="text-olive" aria-hidden="true">*</span>
            </label>
            <input
              id="task-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Finish onboarding flow..."
              className="input-pill mt-1.5 w-full px-3.5 py-2 text-sm text-charcoal placeholder:text-charcoal-muted/65"
              autoFocus
            />
          </div>

          <div>
            <label htmlFor="task-desc" className="block text-xs font-semibold text-charcoal-muted">
              Description
            </label>
            <textarea
              id="task-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional notes or context..."
              className="mt-1.5 w-full rounded-2xl border border-[rgba(145,158,171,0.32)] bg-paper px-3.5 py-2.5 text-sm text-charcoal placeholder:text-charcoal-muted/70 focus:border-charcoal focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="task-status" className="block text-xs font-semibold text-charcoal-muted">
                Status
              </label>
              <select
                id="task-status"
                value={status}
                onChange={(e) => handleStatusChange(e.target.value)}
                className="input-pill mt-1.5 w-full px-3 py-2 text-sm text-charcoal"
              >
                {TASK_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="task-priority"
                className="block text-xs font-semibold text-charcoal-muted"
              >
                Priority
              </label>
              <select
                id="task-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="input-pill mt-1.5 w-full px-3 py-2 text-sm text-charcoal"
              >
                {TASK_PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="task-progress" className="block text-xs font-semibold text-charcoal-muted">
                Progress
              </label>
              <span className="text-xs font-bold text-charcoal">{progress}%</span>
            </div>
            <input
              id="task-progress"
              type="range"
              min={0}
              max={100}
              step={10}
              value={progress}
              onChange={(e) => setProgress(Number(e.target.value))}
              className="mt-1.5 w-full accent-olive"
            />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="task-due" className="block text-xs font-semibold text-charcoal-muted">
                Due date
              </label>
              {dueDate ? (
                <button
                  type="button"
                  onClick={() => setDueDate('')}
                  className="text-xs font-medium text-charcoal-muted hover:text-charcoal"
                >
                  Clear date
                </button>
              ) : null}
            </div>
            <input
              id="task-due"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="input-pill mt-1.5 w-full px-3.5 py-2 text-sm text-charcoal"
            />
          </div>

          {members ? (
            <div>
              <label
                htmlFor="task-assignee"
                className="block text-xs font-semibold text-charcoal-muted"
              >
                Assignee
              </label>
              <select
                id="task-assignee"
                value={assigneeId}
                onChange={(e) => setAssigneeId(e.target.value)}
                className="input-pill mt-1.5 w-full px-3 py-2 text-sm text-charcoal"
              >
                <option value="">Unassigned</option>
                {members.map((m) => (
                  <option key={m.uid} value={m.uid}>
                    {m.displayName || 'Member'}
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          {error ? <p className="text-xs font-medium text-error-dark">{error}</p> : null}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-dashed border-border pt-4">
          <div className="flex flex-wrap items-center gap-2">
            {!isCreate && onClone ? (
              <button
                type="button"
                onClick={() => onClone(task)}
                disabled={saving || converting}
                className="btn-outlined inline-flex items-center gap-1.5 px-3 py-1.5 text-xs disabled:opacity-60"
              >
                <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Clone</span>
              </button>
            ) : null}
            {!isCreate && onToggleArchive ? (
              <button
                type="button"
                onClick={handleToggleArchive}
                disabled={saving || converting}
                className="btn-outlined inline-flex items-center gap-1.5 px-3 py-1.5 text-xs disabled:opacity-60"
              >
                {task.isArchived ? (
                  <ArchiveRestore className="h-3.5 w-3.5" strokeWidth={1.75} />
                ) : (
                  <Archive className="h-3.5 w-3.5" strokeWidth={1.75} />
                )}
                <span>{task.isArchived ? 'Restore' : 'Archive'}</span>
              </button>
            ) : null}
            {!isCreate && onConvertToNote ? (
              <button
                type="button"
                onClick={handleConvert}
                disabled={saving || converting}
                className="btn-outlined inline-flex items-center gap-1.5 px-3 py-1.5 text-xs disabled:opacity-60"
              >
                <StickyNote className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>{converting ? 'Converting...' : 'Convert to note'}</span>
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
              {saving ? 'Saving...' : isCreate ? 'Create task' : 'Save'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
