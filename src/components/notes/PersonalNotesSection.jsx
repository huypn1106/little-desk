import { useMemo, useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { usePersonalNotes } from '../../hooks/usePersonalNotes';
import { useToast } from '../../hooks/useToast';
import { filterNotesByQuery, sortNotesPinnedFirst } from '../../services/noteService';
import { createPersonalTask } from '../../services/taskService';
import { QuickCapture } from '../capture/QuickCapture';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { ErrorState } from '../common/ErrorState';
import { LoadingState } from '../common/LoadingState';
import { SearchInput } from '../common/SearchInput';
import { NoteEditor } from './NoteEditor';
import { NotesList } from './NotesList';

export function PersonalNotesSection({
  archived = false,
  title,
  subtitle,
  showCapture = false,
  emptyTitle,
  emptyDescription,
}) {
  const { user } = useAuth();
  const { showToast } = useToast();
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
    convertToTask,
  } = usePersonalNotes({ archived });

  const [searchQuery, setSearchQuery] = useState('');
  const [editingNote, setEditingNote] = useState(null);
  const [deletingNote, setDeletingNote] = useState(null);
  const [actionError, setActionError] = useState(null);

  const visibleNotes = useMemo(() => {
    const filtered = filterNotesByQuery(notes, searchQuery);
    return archived ? filtered : sortNotesPinnedFirst(filtered);
  }, [notes, searchQuery, archived]);

  const handleCaptureNote = async (input) => {
    const id = await addNote(input);
    showToast('Note saved.');
    return id;
  };

  const handleCaptureTask = async (input) => {
    const id = await createPersonalTask(user?.uid, input);
    showToast('Task saved.');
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
      showToast(note.isArchived ? 'Note restored.' : 'Note archived.');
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
      showToast('Note deleted.');
    } catch (err) {
      const msg = err?.message || 'Could not delete note.';
      setActionError(msg);
      showToast(msg, { variant: 'error' });
      setDeletingNote(null);
    }
  };

  const handleConvertToTask = async (note) => {
    await convertToTask(note);
    showToast('Converted note to task.');
  };

  return (
    <section className="mx-auto max-w-3xl space-y-5">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-charcoal">{title}</h1>
        {subtitle ? <p className="mt-1 text-sm text-charcoal-muted">{subtitle}</p> : null}
      </header>

      {showCapture ? (
        <QuickCapture
          defaultType="note"
          onCaptureNote={handleCaptureNote}
          onCaptureTask={handleCaptureTask}
        />
      ) : null}

      <SearchInput
        value={searchQuery}
        onChange={setSearchQuery}
        placeholder={archived ? 'Search archived notes... (press /)' : 'Search loaded notes... (press /)'}
        ariaLabel="Search notes"
      />

      {actionError ? (
        <ErrorState
          title="Action failed"
          message={actionError}
          onRetry={() => setActionError(null)}
        />
      ) : null}

      {loading ? <LoadingState label="Loading notes..." /> : null}

      {!loading && error ? (
        <ErrorState title="Could not load notes" message={error} onRetry={retry} />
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
          emptyTitle={searchQuery ? 'No matching notes' : emptyTitle}
          emptyDescription={
            searchQuery ? 'Try a different keyword or load more notes.' : emptyDescription
          }
        />
      ) : null}

      <NoteEditor
        note={editingNote}
        onSave={editNote}
        onConvertToTask={handleConvertToTask}
        onClose={() => setEditingNote(null)}
      />

      <ConfirmDialog
        isOpen={Boolean(deletingNote)}
        title="Delete note?"
        description="This note will be permanently removed."
        confirmLabel="Delete"
        destructive
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeletingNote(null)}
      />
    </section>
  );
}
