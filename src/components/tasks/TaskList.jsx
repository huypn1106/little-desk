import { useMemo } from 'react';
import { CheckSquare } from 'lucide-react';
import { EmptyState } from '../common/EmptyState';
import { TaskItem } from './TaskItem';

export function TaskList({
  tasks,
  members = null,
  hasMore = false,
  onLoadMore,
  onToggleDone,
  onEdit,
  onClone,
  onArchive,
  onDelete,
  emptyTitle = 'No tasks here',
  emptyDescription = 'Capture a task above to get started.',
}) {
  const memberMap = useMemo(() => {
    if (!members) return null;
    const map = new Map();
    for (const m of members) {
      map.set(m.uid, m.displayName || 'Member');
    }
    return map;
  }, [members]);

  if (tasks.length === 0) {
    return (
      <EmptyState icon={CheckSquare} title={emptyTitle} description={emptyDescription} />
    );
  }

  return (
    <div className="space-y-3">
      <ul className="space-y-2">
        {tasks.map((task) => (
          <TaskItem
            key={task.id}
            task={task}
            assigneeName={
              memberMap && task.assigneeId
                ? memberMap.get(task.assigneeId) || 'Former member'
                : null
            }
            onToggleDone={onToggleDone}
            onEdit={onEdit}
            onClone={onClone}
            onArchive={onArchive}
            onDelete={onDelete}
          />
        ))}
      </ul>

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
