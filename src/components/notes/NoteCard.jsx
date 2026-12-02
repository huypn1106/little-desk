import { Archive, ArchiveRestore, Pencil, Pin, Trash2 } from 'lucide-react';
import { formatShortDate } from '../../utils/dateUtils';
import { extractNoteFields } from '../../utils/validation';

export function NoteCard({
  note,
  onEdit,
  onTogglePin,
  onToggleArchive,
  onDelete,
}) {
  const updatedLabel = formatShortDate(note.updatedAt);
  const { title, description } = extractNoteFields(note);

  return (
    <li className="group rounded-2xl border border-border/80 bg-paper-elevated px-4 py-4 shadow-[0_1px_2px_0_rgba(145,158,171,0.14)] transition-all hover:shadow-[0_8px_16px_-4px_rgba(145,158,171,0.18)]">
      <div className="flex items-start justify-between gap-3">
        <button
          type="button"
          onClick={() => onEdit(note)}
          className="min-w-0 flex-1 text-left"
        >
          <p className="text-sm font-semibold break-words text-charcoal">{title}</p>
          {description ? (
            <p className="mt-1 line-clamp-4 text-xs whitespace-pre-wrap break-words text-charcoal-muted">
              {description}
            </p>
          ) : null}
        </button>

        <div className="flex shrink-0 items-center gap-1">
          {!note.isArchived ? (
            <button
              type="button"
              onClick={() => onTogglePin(note)}
              aria-label={note.isPinned ? 'Unpin note' : 'Pin note'}
              title={note.isPinned ? 'Unpin' : 'Pin'}
              className={`rounded-full p-1.5 transition-colors ${
                note.isPinned
                  ? 'bg-olive-soft text-olive'
                  : 'text-charcoal-muted opacity-100 hover:bg-sand hover:text-charcoal sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100'
              }`}
            >
              <Pin className="h-3.5 w-3.5" strokeWidth={1.75} />
            </button>
          ) : null}

          <button
            type="button"
            onClick={() => onEdit(note)}
            aria-label="Edit note"
            title="Edit"
            className="rounded-full p-1.5 text-charcoal-muted opacity-100 hover:bg-sand hover:text-charcoal sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100"
          >
            <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} />
          </button>

          <button
            type="button"
            onClick={() => onToggleArchive(note)}
            aria-label={note.isArchived ? 'Unarchive note' : 'Archive note'}
            title={note.isArchived ? 'Unarchive' : 'Archive'}
            className="rounded-full p-1.5 text-charcoal-muted opacity-100 hover:bg-sand hover:text-charcoal sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100"
          >
            {note.isArchived ? (
              <ArchiveRestore className="h-3.5 w-3.5" strokeWidth={1.75} />
            ) : (
              <Archive className="h-3.5 w-3.5" strokeWidth={1.75} />
            )}
          </button>

          <button
            type="button"
            onClick={() => onDelete(note)}
            aria-label="Delete note"
            title="Delete"
            className="rounded-full p-1.5 text-charcoal-muted opacity-100 hover:bg-error-soft hover:text-error-dark sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100"
          >
            <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
          </button>
        </div>
      </div>

      <div className="mt-2.5 flex items-center gap-2 text-[11px] text-charcoal-muted">
        {note.isPinned && !note.isArchived ? (
          <span className="rounded-lg bg-olive/15 px-2 py-0.5 font-semibold text-olive-hover">
            pinned
          </span>
        ) : null}
        {note.isArchived ? (
          <span className="rounded-lg bg-sand px-2 py-0.5 font-medium">archived</span>
        ) : null}
        {updatedLabel ? <span>Updated {updatedLabel}</span> : null}
      </div>
    </li>
  );
}
