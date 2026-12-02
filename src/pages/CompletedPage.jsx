import { PersonalTasksSection } from '../components/tasks/PersonalTasksSection';

export function CompletedPage() {
  return (
    <PersonalTasksSection
      view="completed"
      archivedFilter="all"
      title="Completed"
      subtitle="Full history of finished tasks, including tasks archived from your board."
      showFilters
      showStatusFilter={false}
      showDueFilter={false}
      sortByDueDate={false}
      emptyTitle="No completed tasks yet"
      emptyDescription="Tasks you mark as done will stay here as history."
    />
  );
}
