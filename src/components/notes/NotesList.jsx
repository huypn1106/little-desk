import { StickyNote } from 'lucide-react';
import { EmptyState } from '../common/EmptyState';
import { NoteCard } from './NoteCard';

export function NotesList({
  notes,
  hasMore = false,
  onLoadMore,
  onEdit,
  onTogglePin,
  onToggleArchive,
  onDelete,
  emptyTitle = 'No notes yet',
  emptyDescription = 'Jot down a thought above and press Enter.',
}) {
  if (notes.length === 0) {
    return (
      <EmptyState icon={StickyNote} title={emptyTitle} description={emptyDescription} />
    );
  }

  return (
    <div className="space-y-3">
      <ul className="space-y-2.5">
        {notes.map((note) => (
          <NoteCard
            key={note.id}
            note={note}
            onEdit={onEdit}
            onTogglePin={onTogglePin}
            onToggleArchive={onToggleArchive}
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
            Load more notes
          </button>
        </div>
      ) : null}
    </div>
  );
}
