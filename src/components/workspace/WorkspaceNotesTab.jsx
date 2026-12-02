import { useMemo, useState } from 'react';
import { useToast } from '../../hooks/useToast';
import { filterNotesByQuery, sortNotesPinnedFirst } from '../../services/noteService';
import { QuickCapture } from '../capture/QuickCapture';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { ErrorState } from '../common/ErrorState';
import { LoadingState } from '../common/LoadingState';
import { SearchInput } from '../common/SearchInput';
import { NoteEditor } from '../notes/NoteEditor';
import { NotesList } from '../notes/NotesList';

export function WorkspaceNotesTab({
  workspaceName,
  showArchived,
  onToggleShowArchived,
  notesState,
}) {
  const {
    notes,
    hasMore,
    loading,
    error,
    loadMore,
    retry,
    addNote,
    editNote,
    togglePin,
    toggleArchive,
    removeNote,
  } = notesState;
  const { showToast } = useToast();

  const [searchQuery, setSearchQuery] = useState('');
  const [editingNote, setEditingNote] = useState(null);
  const [deletingNote, setDeletingNote] = useState(null);
  const [actionError, setActionError] = useState(null);

  const visibleNotes = useMemo(() => {
    const filtered = filterNotesByQuery(notes, searchQuery);
    return showArchived ? filtered : sortNotesPinnedFirst(filtered);
  }, [notes, searchQuery, showArchived]);

  const handleCaptureNote = async (input) => {
    const id = await addNote(input);
    showToast('Shared note saved.');
    return id;
  };

  const handleTogglePin = async (note) => {
    setActionError(null);
    try {
      await togglePin(note);
    } catch (err) {
      const msg = err?.message || 'Could not update pin state.';
      setActionError(msg);
      showToast(msg, { variant: 'error' });
    }
  };

  const handleToggleArchive = async (note) => {
    setActionError(null);
    try {
      await toggleArchive(note);
      showToast(note.isArchived ? 'Shared note restored.' : 'Shared note archived.');
    } catch (err) {
      const msg = err?.message || 'Could not update archive state.';
      setActionError(msg);
      showToast(msg, { variant: 'error' });
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingNote) return;
    setActionError(null);
    try {
      await removeNote(deletingNote.id);
      setDeletingNote(null);
      showToast('Shared note deleted.');
    } catch (err) {
      const msg = err?.message || 'Could not delete shared note.';
      setActionError(msg);
      showToast(msg, { variant: 'error' });
      setDeletingNote(null);
    }
  };

  return (
    <div className="space-y-5">
      {!showArchived ? (
        <QuickCapture
          defaultType="note"
          onCaptureNote={handleCaptureNote}
          destinationLabel={workspaceName || 'Shared workspace'}
        />
      ) : null}

      <div className="flex flex-wrap items-center gap-2">
        <SearchInput
          value={searchQuery}
          onChange={setSearchQuery}
          placeholder={
            showArchived
              ? 'Search archived shared notes... (press /)'
              : 'Search shared notes... (press /)'
          }
          ariaLabel="Search shared notes"
        />

        <button
          type="button"
          onClick={onToggleShowArchived}
          className={`rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
            showArchived
              ? 'bg-olive-soft text-olive-hover'
              : 'border border-[rgba(145,158,171,0.32)] bg-paper text-charcoal-muted hover:bg-sand hover:text-charcoal'
          }`}
        >
          {showArchived ? 'Viewing archived' : 'View archived'}
        </button>
      </div>

      {actionError ? (
        <ErrorState
          title="Action failed"
          message={actionError}
          onRetry={() => setActionError(null)}
        />
      ) : null}

      {loading ? <LoadingState label="Loading shared notes..." /> : null}

      {!loading && error ? (
        <ErrorState title="Could not load shared notes" message={error} onRetry={retry} />
      ) : null}

      {!loading && !error ? (
        <NotesList
          notes={visibleNotes}
          hasMore={hasMore}
          onLoadMore={loadMore}
          onEdit={setEditingNote}
          onTogglePin={handleTogglePin}
          onToggleArchive={handleToggleArchive}
          onDelete={setDeletingNote}
          emptyTitle={
            searchQuery
              ? 'No matching notes'
              : showArchived
                ? 'No archived shared notes'
                : 'No shared notes yet'
          }
          emptyDescription={
            searchQuery
              ? 'Try another keyword or load more notes.'
              : showArchived
                ? 'Archived shared notes will appear here.'
                : 'Capture a shared note above for everyone in this workspace.'
          }
        />
      ) : null}

      <NoteEditor
        note={editingNote}
        onSave={editNote}
        onClose={() => setEditingNote(null)}
      />

      <ConfirmDialog
        isOpen={Boolean(deletingNote)}
        title="Delete shared note?"
        description="This note will be permanently removed for all workspace members."
        confirmLabel="Delete"
        destructive
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeletingNote(null)}
      />
    </div>
  );
}
