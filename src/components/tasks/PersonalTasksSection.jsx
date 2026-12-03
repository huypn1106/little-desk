import { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { usePersonalTasks } from '../../hooks/usePersonalTasks';
import { useToast } from '../../hooks/useToast';
import { filterTasks, sortTasksByDueDateThenCreatedAt } from '../../services/taskService';
import { buildCloneTaskDefaults } from '../../utils/validation';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { ErrorState } from '../common/ErrorState';
import { LoadingState } from '../common/LoadingState';
import { SearchInput } from '../common/SearchInput';
import { KanbanBoard } from './KanbanBoard';
import { TaskEditor } from './TaskEditor';
import { TaskFilters } from './TaskFilters';
import { TaskList } from './TaskList';
import { TaskViewToggle, getStoredTaskViewMode } from './TaskViewToggle';

const TASK_VIEW_KEY = 'dear-someday-task-view';

export function PersonalTasksSection({
  view = 'all',
  title,
  subtitle,
  showCapture = false,
  showFilters = true,
  showStatusFilter = true,
  showDueFilter = true,
  allowBoardView = false,
  excludeDone = false,
  archivedFilter = 'active',
  sortByDueDate = true,
  emptyTitle,
  emptyDescription,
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
    convertToNote,
  } = usePersonalTasks(view);
  const { showToast } = useToast();

  const [viewMode, setViewMode] = useState(() =>
    getStoredTaskViewMode(TASK_VIEW_KEY, allowBoardView)
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [dueFilter, setDueFilter] = useState('all');
  const [createDefaults, setCreateDefaults] = useState(null);
  const [editingTask, setEditingTask] = useState(null);
  const [deletingTask, setDeletingTask] = useState(null);
  const [actionError, setActionError] = useState(null);

  const handleViewChange = (nextView) => {
    setViewMode(nextView);
    try {
      window.localStorage.setItem(TASK_VIEW_KEY, nextView);
    } catch {
      // Ignore storage errors.
    }
  };

  const visibleTasks = useMemo(() => {
    const base = excludeDone ? tasks.filter((t) => t.status !== 'done') : tasks;
    const filtered = filterTasks(base, {
      status: statusFilter,
      priority: priorityFilter,
      dueFilter,
      archived: archivedFilter,
      searchQuery,
    });
    return sortByDueDate ? sortTasksByDueDateThenCreatedAt(filtered) : filtered;
  }, [tasks, excludeDone, statusFilter, priorityFilter, dueFilter, archivedFilter, searchQuery, sortByDueDate]);

  const handleCaptureTask = async (input) => {
    const isClone = Boolean(createDefaults?.isClone);
    const id = await addTask(input);
    showToast(isClone ? 'Task cloned.' : 'Task saved.');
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
      showToast(
        task.isArchived
          ? 'Task restored to My Tasks.'
          : 'Task archived (history kept in Completed).'
      );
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
        showToast(
          `Archived ${count} done ${count === 1 ? 'task' : 'tasks'} (history kept in Completed).`
        );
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
      showToast('Task deleted.');
    } catch (err) {
      const msg = err?.message || 'Could not delete task.';
      setActionError(msg);
      showToast(msg, { variant: 'error' });
      setDeletingTask(null);
    }
  };

  const handleConvertToNote = async (task) => {
    await convertToNote(task);
    showToast('Converted task to note.');
  };

  return (
    <section className={`space-y-5 ${viewMode === 'board' ? 'w-full' : 'mx-auto max-w-3xl'}`}>
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-charcoal">{title}</h1>
          {subtitle ? <p className="mt-1 text-sm text-charcoal-muted">{subtitle}</p> : null}
        </div>
        <div className="flex items-center gap-2">
          {showCapture ? (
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
          {allowBoardView ? (
            <TaskViewToggle value={viewMode} onChange={handleViewChange} />
          ) : null}
        </div>
      </header>

      <div className="space-y-3">
        <SearchInput
          value={searchQuery}
          onChange={setSearchQuery}
          placeholder="Search loaded tasks... (press /)"
          ariaLabel="Search tasks"
        />

        {showFilters ? (
          <TaskFilters
            status={statusFilter}
            priority={priorityFilter}
            dueFilter={dueFilter}
            onStatusChange={setStatusFilter}
            onPriorityChange={setPriorityFilter}
            onDueFilterChange={setDueFilter}
            showStatusFilter={showStatusFilter && viewMode === 'list'}
            showDueFilter={showDueFilter}
          />
        ) : null}
      </div>

      {actionError ? (
        <ErrorState
          title="Action failed"
          message={actionError}
          onRetry={() => setActionError(null)}
        />
      ) : null}

      {loading ? <LoadingState label="Loading tasks..." /> : null}

      {!loading && error ? (
        <ErrorState title="Could not load tasks" message={error} onRetry={retry} />
      ) : null}

      {!loading && !error ? (
        viewMode === 'board' ? (
          <KanbanBoard
            tasks={visibleTasks}
            hasMore={hasMore}
            onLoadMore={loadMore}
            onPatchTask={handlePatchTask}
            onAddTask={
              showCapture ? (colStatus) => setCreateDefaults({ status: colStatus }) : undefined
            }
            onEdit={setEditingTask}
            onClone={handleCloneTask}
            onArchive={handleToggleArchive}
            onArchiveDone={archivedFilter === 'active' ? handleArchiveDone : undefined}
            onDelete={setDeletingTask}
          />
        ) : (
          <TaskList
            tasks={visibleTasks}
            hasMore={hasMore}
            onLoadMore={loadMore}
            onToggleDone={handleToggleDone}
            onEdit={setEditingTask}
            onClone={handleCloneTask}
            onArchive={handleToggleArchive}
            onDelete={setDeletingTask}
            emptyTitle={searchQuery ? 'No matching tasks' : emptyTitle}
            emptyDescription={
              searchQuery ? 'Try another keyword or load more tasks.' : emptyDescription
            }
          />
        )
      ) : null}

      <TaskEditor
        task={editingTask}
        createDefaults={createDefaults}
        onCreate={handleCaptureTask}
        onSave={editTask}
        onClone={handleCloneTask}
        onToggleArchive={handleToggleArchive}
        onConvertToNote={handleConvertToNote}
        onClose={() => {
          setEditingTask(null);
          setCreateDefaults(null);
        }}
      />

      <ConfirmDialog
        isOpen={Boolean(deletingTask)}
        title="Delete task?"
        description={
          deletingTask
            ? `"${deletingTask.title}" will be permanently removed.`
            : undefined
        }
        confirmLabel="Delete"
        destructive
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeletingTask(null)}
      />
    </section>
  );
}
