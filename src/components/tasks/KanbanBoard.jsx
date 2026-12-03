import { useMemo, useState } from 'react';
import { Archive, Play, Plus } from 'lucide-react';
import { defaultProgressForStatus } from '../../utils/validation';
import { KanbanCard } from './KanbanCard';

export const KANBAN_COLUMNS = [
  {
    id: 'todo',
    label: 'TODO LIST',
    cardBg: 'bg-[#E2EEFC]',
    borderAccent: 'border-[#C7DCF6]',
    titleColor: 'text-[#355E99]',
    dotFilled: 'bg-[#4A76B5]',
    dotEmpty: 'bg-[#BDD3EE]',
  },
  {
    id: 'doing',
    label: 'IN PROGRESS',
    cardBg: 'bg-[#DCF4E8]',
    borderAccent: 'border-[#BCE7D2]',
    titleColor: 'text-[#25865C]',
    dotFilled: 'bg-[#2CA370]',
    dotEmpty: 'bg-[#B5DFCB]',
  },
  {
    id: 'review',
    label: 'IN REVIEW',
    cardBg: 'bg-[#FCE0EA]',
    borderAccent: 'border-[#F7C5D6]',
    titleColor: 'text-[#B3496C]',
    dotFilled: 'bg-[#DA6B90]',
    dotEmpty: 'bg-[#F0BBCF]',
  },
  {
    id: 'done',
    label: 'DONE',
    cardBg: 'bg-[#EAE2FA]',
    borderAccent: 'border-[#D5C9F2]',
    titleColor: 'text-[#5A4396]',
    dotFilled: 'bg-[#564095]',
    dotEmpty: 'bg-[#C9BCE8]',
  },
];

function computeNextProgress(task, nextStatus) {
  if (nextStatus === 'done') return 100;
  if (nextStatus === 'todo' && (task.progress === 100 || task.progress === undefined)) return 0;
  if (task.progress === undefined || task.progress === 0 || task.progress === 100) {
    return defaultProgressForStatus(nextStatus);
  }
  return task.progress;
}

export function KanbanBoard({
  tasks,
  members = null,
  hasMore = false,
  onLoadMore,
  onPatchTask,
  onAddTask,
  onEdit,
  onClone,
  onArchive,
  onArchiveDone,
  onDelete,
}) {
  const [draggingTaskId, setDraggingTaskId] = useState(null);
  const [dragOverCol, setDragOverCol] = useState(null);

  const memberMap = useMemo(() => {
    if (!members) return null;
    const map = new Map();
    for (const m of members) {
      map.set(m.uid, m);
    }
    return map;
  }, [members]);

  const tasksByStatus = useMemo(() => {
    const grouped = { todo: [], doing: [], review: [], done: [] };
    for (const task of tasks) {
      const col = grouped[task.status] ? task.status : 'todo';
      grouped[col].push(task);
    }
    return grouped;
  }, [tasks]);

  const moveTaskToStatus = (task, nextStatus) => {
    if (task.status === nextStatus) return;
    onPatchTask(task, {
      status: nextStatus,
      progress: computeNextProgress(task, nextStatus),
    });
  };

  const handleDragStart = (e, task) => {
    setDraggingTaskId(task.id);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', task.id);
  };

  const handleDragEnd = () => {
    setDraggingTaskId(null);
    setDragOverCol(null);
  };

  const handleDrop = (e, colId) => {
    e.preventDefault();
    const taskId = e.dataTransfer.getData('text/plain') || draggingTaskId;
    setDragOverCol(null);
    setDraggingTaskId(null);
    const task = tasks.find((t) => t.id === taskId);
    if (task) {
      moveTaskToStatus(task, colId);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-end gap-4 text-xs text-charcoal-muted">
        <span className="inline-flex items-center gap-1.5 font-medium">
          <span className="h-2.5 w-2.5 rounded-full bg-[#EF6C74]" />
          <span>High</span>
        </span>
        <span className="inline-flex items-center gap-1.5 font-medium">
          <span className="h-2.5 w-2.5 rounded-full bg-[#F3C242]" />
          <span>Normal</span>
        </span>
        <span className="inline-flex items-center gap-1.5 font-medium">
          <span className="h-2.5 w-2.5 rounded-full bg-[#B87BC9]" />
          <span>Low</span>
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {KANBAN_COLUMNS.map((col, colIndex) => {
          const columnTasks = tasksByStatus[col.id] || [];
          const isDropTarget = dragOverCol === col.id;

          return (
            <section
              key={col.id}
              onDragOver={(e) => {
                e.preventDefault();
                if (dragOverCol !== col.id) setDragOverCol(col.id);
              }}
              onDragLeave={() => {
                if (dragOverCol === col.id) setDragOverCol(null);
              }}
              onDrop={(e) => handleDrop(e, col.id)}
              aria-label={col.label}
              className={`flex min-h-[260px] flex-col rounded-2xl border p-3 transition-colors ${
                isDropTarget
                  ? 'border-olive bg-olive-soft/40'
                  : 'border-border bg-paper-elevated'
              }`}
            >
              <header className="mb-3 flex items-center justify-between gap-2 border-b border-border pb-2.5">
                <div className="flex items-center gap-1.5">
                  <Play className="h-3 w-3 fill-charcoal text-charcoal" />
                  <h2 className="text-xs font-extrabold tracking-wider text-charcoal">
                    {col.label}
                  </h2>
                </div>
                <div className="flex items-center gap-1.5">
                  {col.id === 'done' && columnTasks.length > 0 && onArchiveDone ? (
                    <button
                      type="button"
                      onClick={() => onArchiveDone(columnTasks)}
                      title="Archive all done tasks (history stays in Completed)"
                      className="inline-flex items-center gap-1 rounded-full border border-border bg-paper px-2 py-0.5 text-[10px] font-semibold text-charcoal-muted transition-colors hover:border-charcoal/30 hover:bg-sand hover:text-charcoal"
                    >
                      <Archive className="h-2.5 w-2.5" strokeWidth={2} />
                      <span>Clear done</span>
                    </button>
                  ) : null}
                  <span className="rounded-full bg-sand px-2 py-0.5 text-[11px] font-semibold text-charcoal-muted">
                    {columnTasks.length}
                  </span>
                  {onAddTask ? (
                    <button
                      type="button"
                      onClick={() => onAddTask(col.id)}
                      aria-label={`Add task to ${col.label}`}
                      title={`Add task to ${col.label}`}
                      className="flex h-6 w-6 items-center justify-center rounded-full border border-border bg-paper text-charcoal transition-colors hover:border-olive hover:bg-olive-soft hover:text-olive"
                    >
                      <Plus className="h-3.5 w-3.5" strokeWidth={2.25} />
                    </button>
                  ) : null}
                </div>
              </header>

              <div className="flex flex-1 flex-col gap-3">
                {columnTasks.length === 0 ? (
                  <div className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-border/80 p-4 text-center text-[11px] text-charcoal-muted">
                    Drop task here
                  </div>
                ) : (
                  columnTasks.map((task) => (
                    <KanbanCard
                      key={task.id}
                      task={task}
                      columnTheme={col}
                      assigneeMember={
                        memberMap && task.assigneeId ? memberMap.get(task.assigneeId) : null
                      }
                      canMoveLeft={colIndex > 0}
                      canMoveRight={colIndex < KANBAN_COLUMNS.length - 1}
                      onMoveLeft={(t) => moveTaskToStatus(t, KANBAN_COLUMNS[colIndex - 1].id)}
                      onMoveRight={(t) => moveTaskToStatus(t, KANBAN_COLUMNS[colIndex + 1].id)}
                      onChangeProgress={(t, nextProgress) =>
                        onPatchTask(t, { progress: nextProgress })
                      }
                      onEdit={onEdit}
                      onClone={onClone}
                      onArchive={onArchive}
                      onDelete={onDelete}
                      onDragStart={handleDragStart}
                      onDragEnd={handleDragEnd}
                    />
                  ))
                )}
              </div>
            </section>
          );
        })}
      </div>

      {hasMore && onLoadMore ? (
        <div className="pt-2 text-center">
          <button
            type="button"
            onClick={onLoadMore}
            className="btn-outlined px-4 py-1.5 text-xs"
          >
            Load more tasks
          </button>
        </div>
      ) : null}
    </div>
  );
}
