import { Archive, ArchiveRestore, Check, Copy, Pencil, Trash2, User } from 'lucide-react';
import { formatShortDate, isOverdue } from '../../utils/dateUtils';

const PRIORITY_STYLES = {
  high: 'bg-error-soft text-error-dark',
  low: 'bg-sand text-charcoal-muted',
};

export function TaskItem({
  task,
  assigneeName = null,
  onToggleDone,
  onEdit,
  onClone,
  onArchive,
  onDelete,
}) {
  const isDone = task.status === 'done';
  const overdue = !isDone && isOverdue(task.dueDate);
  const dueLabel = formatShortDate(task.dueDate);

  return (
    <li className="group flex items-start justify-between gap-3 rounded-2xl border border-border/80 bg-paper-elevated px-4 py-3.5 shadow-[0_1px_2px_0_rgba(145,158,171,0.14)] transition-all hover:shadow-[0_8px_16px_-4px_rgba(145,158,171,0.18)]">
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <button
          type="button"
          onClick={() => onToggleDone(task)}
          aria-label={isDone ? `Mark "${task.title}" as not done` : `Mark "${task.title}" as done`}
          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors ${
            isDone
              ? 'border-olive bg-olive text-white'
              : 'border-charcoal-muted/40 bg-paper hover:border-olive'
          }`}
        >
          {isDone ? <Check className="h-3 w-3" strokeWidth={2.5} /> : null}
        </button>

        <div className="min-w-0 flex-1">
          <button
            type="button"
            onClick={() => onEdit(task)}
            className={`text-left text-sm font-medium break-words ${
              isDone ? 'text-charcoal-muted line-through' : 'text-charcoal'
            }`}
          >
            {task.title}
          </button>

          {task.description ? (
            <p className="mt-0.5 line-clamp-2 text-xs text-charcoal-muted">{task.description}</p>
          ) : null}

          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            {task.status === 'doing' || task.status === 'review' ? (
              <span className="rounded-lg bg-olive/15 px-2 py-0.5 text-[11px] font-semibold text-olive-hover">
                {task.status === 'review' ? 'in review' : 'doing'}
              </span>
            ) : null}

            {task.isArchived ? (
              <span className="rounded-lg bg-sand px-2 py-0.5 text-[11px] font-semibold text-charcoal-muted">
                Archived
              </span>
            ) : null}

            {typeof task.progress === 'number' && task.progress > 0 && task.status !== 'done' ? (
              <span className="rounded-lg bg-sand px-2 py-0.5 text-[11px] font-medium text-charcoal-muted">
                {task.progress}%
              </span>
            ) : null}

            {task.priority && task.priority !== 'normal' ? (
              <span
                className={`rounded-lg px-2 py-0.5 text-[11px] font-semibold ${
                  PRIORITY_STYLES[task.priority] || ''
                }`}
              >
                {task.priority}
              </span>
            ) : null}

            {dueLabel ? (
              <span
                className={`rounded-lg px-2 py-0.5 text-[11px] font-medium ${
                  overdue
                    ? 'bg-error-soft font-semibold text-error-dark'
                    : 'bg-sand text-charcoal-muted'
                }`}
              >
                {dueLabel}
              </span>
            ) : null}

            {assigneeName ? (
              <span className="inline-flex items-center gap-1 rounded-lg bg-sand px-2 py-0.5 text-[11px] font-medium text-charcoal">
                <User className="h-3 w-3 text-charcoal-muted" strokeWidth={1.75} />
                <span>{assigneeName}</span>
              </span>
            ) : null}
          </div>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
        {onClone ? (
          <button
            type="button"
            onClick={() => onClone(task)}
            aria-label={`Clone "${task.title}"`}
            title="Clone task"
            className="rounded-full p-1.5 text-charcoal-muted hover:bg-sand hover:text-charcoal"
          >
            <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />
          </button>
        ) : null}
        {onArchive ? (
          <button
            type="button"
            onClick={() => onArchive(task)}
            aria-label={
              task.isArchived
                ? `Restore "${task.title}" from archive`
                : `Archive "${task.title}"`
            }
            title={task.isArchived ? 'Restore from archive' : 'Archive'}
            className="rounded-full p-1.5 text-charcoal-muted hover:bg-sand hover:text-charcoal"
          >
            {task.isArchived ? (
              <ArchiveRestore className="h-3.5 w-3.5" strokeWidth={1.75} />
            ) : (
              <Archive className="h-3.5 w-3.5" strokeWidth={1.75} />
            )}
          </button>
        ) : null}
        <button
          type="button"
          onClick={() => onEdit(task)}
          aria-label={`Edit "${task.title}"`}
          className="rounded-full p-1.5 text-charcoal-muted hover:bg-sand hover:text-charcoal"
        >
          <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} />
        </button>
        <button
          type="button"
          onClick={() => onDelete(task)}
          aria-label={`Delete "${task.title}"`}
          className="rounded-full p-1.5 text-charcoal-muted hover:bg-error-soft hover:text-error-dark"
        >
          <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
        </button>
      </div>
    </li>
  );
}
