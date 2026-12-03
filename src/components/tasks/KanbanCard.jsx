import { Archive, ArchiveRestore, ArrowLeft, ArrowRight, Copy, Pencil, Trash2 } from 'lucide-react';
import { formatShortDate, isOverdue } from '../../utils/dateUtils';
import { normalizeTaskProgress } from '../../utils/validation';

const PRIORITY_DOTS = {
  high: { color: 'bg-[#EF6C74]', label: 'High priority' },
  normal: { color: 'bg-[#F3C242]', label: 'Normal priority' },
  low: { color: 'bg-[#B87BC9]', label: 'Low priority' },
};

export function KanbanCard({
  task,
  columnTheme,
  assigneeMember = null,
  canMoveLeft,
  canMoveRight,
  onMoveLeft,
  onMoveRight,
  onChangeProgress,
  onEdit,
  onClone,
  onArchive,
  onDelete,
  onDragStart,
  onDragEnd,
}) {
  const progress = normalizeTaskProgress(task.progress, task.status);
  const filledDots = Math.round(progress / 10);
  const dueLabel = formatShortDate(task.dueDate);
  const overdue = task.status !== 'done' && isOverdue(task.dueDate);
  const priorityDot = PRIORITY_DOTS[task.priority] || PRIORITY_DOTS.normal;

  const handleDotClick = (dotIndex) => {
    const target = (dotIndex + 1) * 10;
    const nextProgress = dotIndex === 0 && progress === 10 ? 0 : target;
    onChangeProgress(task, nextProgress);
  };

  return (
    <article
      draggable
      onDragStart={(e) => onDragStart(e, task)}
      onDragEnd={onDragEnd}
      className={`group cursor-grab rounded-2xl border p-3.5 transition-all active:cursor-grabbing ${columnTheme.cardBg} ${columnTheme.borderAccent}`}
    >
      <div className="flex items-center justify-between gap-2 text-[10px] font-semibold">
        <span className={`rounded-full bg-white/85 px-2.5 py-0.5 ${columnTheme.titleColor}`}>
          {assigneeMember ? assigneeMember.displayName || 'Member' : task.priority || 'normal'}
        </span>
        <span className={overdue ? 'text-error-dark font-bold' : columnTheme.titleColor}>
          {dueLabel ? `DUE: ${dueLabel.toUpperCase()}` : 'NO DUE DATE'}
        </span>
      </div>

      <div className="mt-2.5 flex items-start justify-between gap-2">
        <button
          type="button"
          onClick={() => onEdit(task)}
          className={`text-left text-xs font-bold tracking-wide break-words ${columnTheme.titleColor} ${
            task.status === 'done' ? 'line-through opacity-80' : ''
          }`}
        >
          {task.title}
        </button>
        <span
          title={priorityDot.label}
          aria-label={priorityDot.label}
          className={`mt-0.5 h-3 w-3 shrink-0 rounded-full ${priorityDot.color}`}
        />
      </div>

      {task.description ? (
        <p className={`mt-1 line-clamp-2 text-[11px] leading-snug opacity-80 ${columnTheme.titleColor}`}>
          {task.description}
        </p>
      ) : null}

      <div className="mt-3">
        <div className={`flex items-center justify-between text-[10px] font-bold ${columnTheme.titleColor}`}>
          <span>PROGRESS:</span>
          <span>{progress}%</span>
        </div>
        <div
          className="mt-1.5 flex items-center justify-between gap-1"
          role="group"
          aria-label={`Progress ${progress}%`}
        >
          {Array.from({ length: 10 }, (_, idx) => {
            const isFilled = idx < filledDots;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => handleDotClick(idx)}
                title={`Set progress to ${(idx + 1) * 10}%`}
                aria-label={`Set progress to ${(idx + 1) * 10}%`}
                className={`h-3 w-3 rounded-full transition-transform hover:scale-125 ${
                  isFilled ? columnTheme.dotFilled : columnTheme.dotEmpty
                }`}
              />
            );
          })}
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between border-t border-black/5 pt-2">
        <div className="flex items-center gap-1">
          {canMoveLeft ? (
            <button
              type="button"
              onClick={() => onMoveLeft(task)}
              aria-label="Move to previous column"
              title="Move left"
              className={`rounded-full bg-white/70 p-1 transition-colors hover:bg-white ${columnTheme.titleColor}`}
            >
              <ArrowLeft className="h-3 w-3" strokeWidth={2} />
            </button>
          ) : null}
          {canMoveRight ? (
            <button
              type="button"
              onClick={() => onMoveRight(task)}
              aria-label="Move to next column"
              title="Move right"
              className={`rounded-full bg-white/70 p-1 transition-colors hover:bg-white ${columnTheme.titleColor}`}
            >
              <ArrowRight className="h-3 w-3" strokeWidth={2} />
            </button>
          ) : null}
        </div>

        <div className="flex items-center gap-1">
          {onClone ? (
            <button
              type="button"
              onClick={() => onClone(task)}
              aria-label={`Clone "${task.title}"`}
              title="Clone task"
              className={`rounded-full bg-white/70 p-1 transition-colors hover:bg-white ${columnTheme.titleColor}`}
            >
              <Copy className="h-3 w-3" strokeWidth={2} />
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
              className={`rounded-full bg-white/70 p-1 transition-colors hover:bg-white ${columnTheme.titleColor}`}
            >
              {task.isArchived ? (
                <ArchiveRestore className="h-3 w-3" strokeWidth={2} />
              ) : (
                <Archive className="h-3 w-3" strokeWidth={2} />
              )}
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => onEdit(task)}
            aria-label={`Edit "${task.title}"`}
            title="Edit"
            className={`rounded-full bg-white/70 p-1 transition-colors hover:bg-white ${columnTheme.titleColor}`}
          >
            <Pencil className="h-3 w-3" strokeWidth={2} />
          </button>
          <button
            type="button"
            onClick={() => onDelete(task)}
            aria-label={`Delete "${task.title}"`}
            title="Delete"
            className="rounded-full bg-white/70 p-1 text-error-dark transition-colors hover:bg-white"
          >
            <Trash2 className="h-3 w-3" strokeWidth={2} />
          </button>
        </div>
      </div>
    </article>
  );
}
