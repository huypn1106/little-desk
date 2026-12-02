import { PersonalNotesSection } from '../components/notes/PersonalNotesSection';
import { PersonalTasksSection } from '../components/tasks/PersonalTasksSection';

export function ArchivedPage() {
  return (
    <div className="space-y-10">
      <PersonalTasksSection
        view="all"
        archivedFilter="archived"
        title="Archived tasks"
        subtitle="Tasks archived from your board. Restore to return a task to My Tasks."
        showCapture={false}
        showFilters={false}
        sortByDueDate={false}
        emptyTitle="No archived tasks"
        emptyDescription="Tasks you archive individually or via Clear done will appear here."
      />

      <PersonalNotesSection
        archived
        title="Archived notes"
        subtitle="Archived personal notes. Unarchive to return a note to your desk."
        showCapture={false}
        emptyTitle="No archived notes"
        emptyDescription="Notes you archive will appear here."
      />
    </div>
  );
}
