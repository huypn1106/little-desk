import { PersonalTasksSection } from '../components/tasks/PersonalTasksSection';

export function TasksPage() {
  return (
    <PersonalTasksSection
      view="all"
      title="My Tasks"
      subtitle="All personal tasks, sorted by due date with unscheduled tasks last."
      showCapture
      showFilters
      showStatusFilter
      showDueFilter
      allowBoardView
      sortByDueDate
      emptyTitle="No personal tasks yet"
      emptyDescription="Capture a task above to start your list."
    />
  );
}
