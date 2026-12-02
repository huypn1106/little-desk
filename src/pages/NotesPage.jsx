import { PersonalNotesSection } from '../components/notes/PersonalNotesSection';

export function NotesPage() {
  return (
    <PersonalNotesSection
      archived={false}
      title="My Notes"
      subtitle="Private notes on your desk. Pinned notes stay at the top."
      showCapture
      emptyTitle="No personal notes yet"
      emptyDescription="Jot down a thought above and press Enter."
    />
  );
}
