import { useMemo, useState } from 'react';
import { Archive, Plus } from 'lucide-react';
import { useToast } from '../../hooks/useToast';
import { filterTasks, sortTasksByDueDateThenCreatedAt } from '../../services/taskService';
import { buildCloneTaskDefaults } from '../../utils/validation';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { ErrorState } from '../common/ErrorState';
import { LoadingState } from '../common/LoadingState';
import { SearchInput } from '../common/SearchInput';
import { KanbanBoard } from '../tasks/KanbanBoard';
import { TaskEditor } from '../tasks/TaskEditor';
import { TaskFilters } from '../tasks/TaskFilters';
import { TaskList } from '../tasks/TaskList';
import { TaskViewToggle, getStoredTaskViewMode } from '../tasks/TaskViewToggle';

const WORKSPACE_VIEW_KEY = 'dear-someday-ws-task-view';

export function WorkspaceTasksTab({
  workspaceName,
  members,
  tasksState,
}) {
  const {
    tasks,
    hasMore,
    loading,
    error,
    loadMore,
    retry,
    addTask,
    editTask,
    patchTask,
    toggleDone,
    toggleArchive,
    archiveTasks,
    removeTask,
  } = tasksState;
  const { showToast } = useToast();

  const [viewMode, setViewMode] = useState(() =>
    getStoredTaskViewMode(WORKSPACE_VIEW_KEY, true)
  );
  const [showArchived, setShowArchived] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [dueFilter, setDueFilter] = useState('all');
  const [assigneeFilter, setAssigneeFilter] = useState('all');
  const [createDefaults, setCreateDefaults] = useState(null);
  const [editingTask, setEditingTask] = useState(null);
  const [deletingTask, setDeletingTask] = useState(null);
  const [actionError, setActionError] = useState(null);

  const handleViewChange = (nextView) => {
    setViewMode(nextView);
    try {
      window.localStorage.setItem(WORKSPACE_VIEW_KEY, nextView);
    } catch {
      // Ignore storage errors.
    }
  };

  const archivedCount = useMemo(() => tasks.filter((t) => t.isArchived).length, [tasks]);

  const visibleTasks = useMemo(() => {
    const filtered = filterTasks(tasks, {
      status: statusFilter,
      priority: priorityFilter,
      dueFilter,
      assigneeId: assigneeFilter,
      archived: showArchived ? 'archived' : 'active',
      searchQuery,
    });
    return sortTasksByDueDateThenCreatedAt(filtered);
  }, [tasks, statusFilter, priorityFilter, dueFilter, assigneeFilter, showArchived, searchQuery]);

  const handleCaptureTask = async (input) => {
    const isClone = Boolean(createDefaults?.isClone);
    const id = await addTask(input);
    showToast(isClone ? 'Shared task cloned.' : 'Shared task saved.');
    return id;
  };

  const handleCloneTask = (task) => {
    setEditingTask(null);
    setCreateDefaults(buildCloneTaskDefaults(task));
  };

  const handleToggleDone = async (task) => {
    setActionError(null);
    try {
      await toggleDone(task);
    } catch (err) {
      const msg = err?.message || 'Could not update task status.';
      setActionError(msg);
      showToast(msg, { variant: 'error' });
    }
  };

  const handlePatchTask = async (task, updates) => {
    setActionError(null);
    try {
      await patchTask(task, updates);
    } catch (err) {
      const msg = err?.message || 'Could not update task.';
      setActionError(msg);
      showToast(msg, { variant: 'error' });
    }
  };

  const handleToggleArchive = async (task) => {
    setActionError(null);
    try {
      await toggleArchive(task);
      showToast(task.isArchived ? 'Shared task restored.' : 'Shared task archived.');
    } catch (err) {
      const msg = err?.message || 'Could not update archive state.';
      setActionError(msg);
      showToast(msg, { variant: 'error' });
    }
  };

  const handleArchiveDone = async (doneTasks) => {
    setActionError(null);
    try {
      const count = await archiveTasks(doneTasks);
      if (count > 0) {
        showToast(`Archived ${count} done ${count === 1 ? 'task' : 'tasks'}.`);
      }
    } catch (err) {
      const msg = err?.message || 'Could not archive done tasks.';
      setActionError(msg);
      showToast(msg, { variant: 'error' });
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingTask) return;
    setActionError(null);
    try {
      await removeTask(deletingTask.id);
      setDeletingTask(null);
      showToast('Shared task deleted.');
    } catch (err) {
      const msg = err?.message || 'Could not delete task.';
      setActionError(msg);
      showToast(msg, { variant: 'error' });
      setDeletingTask(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-medium text-charcoal-muted">
          {showArchived
            ? 'Viewing archived shared tasks. Restore any task to return it to the board.'
            : 'Track shared tasks as a list or Kanban progress board.'}
        </span>
        <div className="flex flex-wrap items-center gap-2">
          {!showArchived ? (
            <button
              type="button"
              data-quick-capture="true"
              onClick={() => setCreateDefaults({ status: 'todo' })}
              className="btn-primary inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs"
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={2.25} />
              <span>New task</span>
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => setShowArchived((prev) => !prev)}
            aria-pressed={showArchived}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
              showArchived
                ? 'border-olive bg-olive-soft text-olive'
                : 'border-border bg-paper text-charcoal-muted hover:bg-sand hover:text-charcoal'
            }`}
          >
            <Archive className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Archived ({archivedCount})</span>
          </button>
          <TaskViewToggle value={viewMode} onChange={handleViewChange} />
        </div>
      </div>

      <div className="space-y-3">
        <SearchInput
          value={searchQuery}
          onChange={setSearchQuery}
          placeholder="Search shared tasks... (press /)"
          ariaLabel="Search shared tasks"
        />

        <TaskFilters
          status={statusFilter}
          priority={priorityFilter}
          dueFilter={dueFilter}
          assigneeId={assigneeFilter}
          members={members}
          onStatusChange={setStatusFilter}
          onPriorityChange={setPriorityFilter}
          onDueFilterChange={setDueFilter}
          onAssigneeChange={setAssigneeFilter}
          showStatusFilter={viewMode === 'list'}
        />
      </div>

      {actionError ? (
        <ErrorState
          title="Action failed"
          message={actionError}
          onRetry={() => setActionError(null)}
        />
      ) : null}

      {loading ? <LoadingState label="Loading shared tasks..." /> : null}

      {!loading && error ? (
        <ErrorState title="Could not load shared tasks" message={error} onRetry={retry} />
      ) : null}

      {!loading && !error ? (
        viewMode === 'board' && !showArchived ? (
          <KanbanBoard
            tasks={visibleTasks}
            members={members}
            hasMore={hasMore}
            onLoadMore={loadMore}
            onPatchTask={handlePatchTask}
            onAddTask={(colStatus) => setCreateDefaults({ status: colStatus })}
            onEdit={setEditingTask}
            onClone={handleCloneTask}
            onArchive={handleToggleArchive}
            onArchiveDone={handleArchiveDone}
            onDelete={setDeletingTask}
          />
        ) : (
          <TaskList
            tasks={visibleTasks}
            members={members}
            hasMore={hasMore}
            onLoadMore={loadMore}
            onToggleDone={handleToggleDone}
            onEdit={setEditingTask}
            onClone={handleCloneTask}
            onArchive={handleToggleArchive}
            onDelete={setDeletingTask}
            emptyTitle={
              searchQuery
                ? 'No matching shared tasks'
                : showArchived
                  ? 'No archived shared tasks'
                  : 'No shared tasks yet'
            }
            emptyDescription={
              searchQuery
                ? 'Try another keyword or load more tasks.'
                : showArchived
                  ? 'Archived tasks from this workspace will appear here as history.'
                  : 'Capture a shared task above for your workspace.'
            }
          />
        )
      ) : null}

      <TaskEditor
        task={editingTask}
        createDefaults={createDefaults}
        members={members}
        onCreate={handleCaptureTask}
        onSave={editTask}
        onClone={handleCloneTask}
        onToggleArchive={handleToggleArchive}
        onClose={() => {
          setEditingTask(null);
          setCreateDefaults(null);
        }}
      />

      <ConfirmDialog
        isOpen={Boolean(deletingTask)}
        title="Delete shared task?"
        description={
          deletingTask
            ? `"${deletingTask.title}" will be permanently removed for all members.`
            : undefined
        }
        confirmLabel="Delete"
        destructive
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeletingTask(null)}
      />
    </div>
  );
}
