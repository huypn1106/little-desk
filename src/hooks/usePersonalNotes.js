import { useCallback, useEffect, useState } from 'react';
import {
  convertPersonalNoteToTask,
  createPersonalNote,
  deletePersonalNote,
  subscribeToPersonalNotes,
  togglePersonalNoteArchive,
  togglePersonalNotePin,
  updatePersonalNote,
} from '../services/noteService';
import { formatFirestoreError } from '../utils/firestoreErrors';
import { runOptimisticNoteArchive, runOptimisticNotePin } from '../utils/optimistic';
import { useAuth } from './useAuth';

const DEFAULT_PAGE_SIZE = 25;

export function usePersonalNotes({ archived = false, pageSize = DEFAULT_PAGE_SIZE } = {}) {
  const { user } = useAuth();
  const [notes, setNotes] = useState([]);
  const [hasMore, setHasMore] = useState(false);
  const [pageLimit, setPageLimit] = useState(pageSize);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    setPageLimit(pageSize);
  }, [archived, pageSize]);

  useEffect(() => {
    if (!user?.uid) {
      setNotes([]);
      setHasMore(false);
      setLoading(false);
      return undefined;
    }

    setLoading(true);
    setError(null);

    const unsubscribe = subscribeToPersonalNotes(user.uid, {
      archived,
      pageLimit,
      onData: ({ notes: nextNotes, hasMore: nextHasMore }) => {
        setNotes(nextNotes);
        setHasMore(nextHasMore);
        setLoading(false);
        setError(null);
      },
      onError: (err) => {
        setError(formatFirestoreError(err, 'Could not load notes.'));
        setLoading(false);
      },
    });

    return () => unsubscribe();
  }, [user?.uid, archived, pageLimit, reloadToken]);

  const loadMore = useCallback(() => {
    setPageLimit((prev) => prev + pageSize);
  }, [pageSize]);

  const retry = useCallback(() => {
    setReloadToken((prev) => prev + 1);
  }, []);

  const addNote = useCallback(
    async (input) => {
      if (!user?.uid) throw new Error('You must be signed in.');
      return createPersonalNote(user.uid, input);
    },
    [user?.uid]
  );

  const editNote = useCallback(async (noteId, updates, existingNote) => {
    return updatePersonalNote(noteId, updates, existingNote);
  }, []);

  const togglePin = useCallback(
    async (note) => runOptimisticNotePin(setNotes, note, togglePersonalNotePin),
    []
  );

  const toggleArchive = useCallback(
    async (note) => runOptimisticNoteArchive(setNotes, note, togglePersonalNoteArchive),
    []
  );

  const removeNote = useCallback(async (noteId) => {
    return deletePersonalNote(noteId);
  }, []);

  const convertToTask = useCallback(
    async (note) => {
      if (!user?.uid) throw new Error('You must be signed in.');
      return convertPersonalNoteToTask(user.uid, note);
    },
    [user?.uid]
  );

  return {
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
  };
}
