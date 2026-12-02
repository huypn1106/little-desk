import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from './firebase';
import { toDate } from '../utils/dateUtils';
import {
  MAX_TASK_TITLE_LENGTH,
  extractNoteFields,
  validateNoteInput,
} from '../utils/validation';
import { createPersonalTask, deletePersonalTask } from './taskService';

const NOTES_COLLECTION = 'notes';

function mapNoteDoc(snapshot) {
  return {
    id: snapshot.id,
    ...snapshot.data(),
  };
}

export function buildPersonalNotesQuery(uid, { archived = false, pageLimit = 25 } = {}) {
  if (!db || !uid) return null;

  return query(
    collection(db, NOTES_COLLECTION),
    where('ownerId', '==', uid),
    where('workspaceId', '==', null),
    where('isArchived', '==', archived),
    orderBy('updatedAt', 'desc'),
    limit(pageLimit + 1)
  );
}

function subscribeNotesQuery(q, pageLimit, onData, onError) {
  if (!q) {
    onData({ notes: [], hasMore: false });
    return () => {};
  }

  return onSnapshot(
    q,
    (snapshot) => {
      const docs = snapshot.docs.map(mapNoteDoc);
      const hasMore = docs.length > pageLimit;
      const notes = hasMore ? docs.slice(0, pageLimit) : docs;
      onData({ notes, hasMore });
    },
    (error) => {
      onError?.(error);
    }
  );
}

export function buildWorkspaceNotesQuery(workspaceId, { archived = false, pageLimit = 25 } = {}) {
  if (!db || !workspaceId) return null;

  return query(
    collection(db, NOTES_COLLECTION),
    where('workspaceId', '==', workspaceId),
    where('visibility', '==', 'shared'),
    where('isArchived', '==', archived),
    orderBy('updatedAt', 'desc'),
    limit(pageLimit + 1)
  );
}

export function subscribeToPersonalNotes(
  uid,
  { archived = false, pageLimit = 25, onData, onError }
) {
  return subscribeNotesQuery(
    buildPersonalNotesQuery(uid, { archived, pageLimit }),
    pageLimit,
    onData,
    onError
  );
}

export function subscribeToWorkspaceNotes(
  workspaceId,
  { archived = false, pageLimit = 25, onData, onError }
) {
  return subscribeNotesQuery(
    buildWorkspaceNotesQuery(workspaceId, { archived, pageLimit }),
    pageLimit,
    onData,
    onError
  );
}

export async function createPersonalNote(uid, input) {
  if (!db || !uid) {
    throw new Error('You must be signed in to create a note.');
  }

  const check = validateNoteInput({
    title: input.title,
    description: input.description,
    content: input.content,
    isPinned: input.isPinned ?? false,
    isArchived: input.isArchived ?? false,
  });

  if (!check.valid) {
    throw new Error(check.error);
  }

  const docRef = await addDoc(collection(db, NOTES_COLLECTION), {
    title: check.data.title,
    description: check.data.description,
    content: check.data.content,
    ownerId: uid,
    workspaceId: null,
    visibility: 'personal',
    isPinned: check.data.isPinned,
    isArchived: check.data.isArchived,
    createdBy: uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  return docRef.id;
}

export async function createSharedNote(workspaceId, uid, input) {
  if (!db || !workspaceId || !uid) {
    throw new Error('Workspace and user identifiers are required.');
  }

  const check = validateNoteInput({
    title: input.title,
    description: input.description,
    content: input.content,
    isPinned: input.isPinned ?? false,
    isArchived: input.isArchived ?? false,
  });

  if (!check.valid) {
    throw new Error(check.error);
  }

  const docRef = await addDoc(collection(db, NOTES_COLLECTION), {
    title: check.data.title,
    description: check.data.description,
    content: check.data.content,
    ownerId: null,
    workspaceId,
    visibility: 'shared',
    isPinned: check.data.isPinned,
    isArchived: check.data.isArchived,
    createdBy: uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  return docRef.id;
}

export async function updatePersonalNote(noteId, updates, existingNote = null) {
  if (!db || !noteId) {
    throw new Error('Note identifier is required.');
  }

  const existingFields = existingNote ? extractNoteFields(existingNote) : null;
  const hasTitleOrDescUpdate = updates.title !== undefined || updates.description !== undefined;

  const merged = {
    ...(hasTitleOrDescUpdate
      ? {
          title: updates.title !== undefined ? updates.title : existingFields?.title ?? '',
          description:
            updates.description !== undefined
              ? updates.description
              : existingFields?.description ?? '',
        }
      : {
          content: updates.content !== undefined ? updates.content : existingNote?.content ?? '',
        }),
    isPinned: updates.isPinned !== undefined ? updates.isPinned : existingNote?.isPinned ?? false,
    isArchived:
      updates.isArchived !== undefined ? updates.isArchived : existingNote?.isArchived ?? false,
  };

  const check = validateNoteInput(merged);
  if (!check.valid) {
    throw new Error(check.error);
  }

  const payload = {};
  if (hasTitleOrDescUpdate) {
    payload.title = check.data.title;
    payload.description = check.data.description;
    payload.content = check.data.content;
  } else if (updates.content !== undefined) {
    payload.content = check.data.content;
    payload.title = check.data.title;
    payload.description = check.data.description;
  }
  if (updates.isPinned !== undefined) payload.isPinned = check.data.isPinned;
  if (updates.isArchived !== undefined) payload.isArchived = check.data.isArchived;

  if (existingNote) {
    const unchanged =
      (payload.title === undefined || payload.title === existingNote.title) &&
      (payload.description === undefined ||
        payload.description === (existingNote.description ?? '')) &&
      (payload.content === undefined || payload.content === existingNote.content) &&
      (payload.isPinned === undefined || payload.isPinned === Boolean(existingNote.isPinned)) &&
      (payload.isArchived === undefined ||
        payload.isArchived === Boolean(existingNote.isArchived));

    if (unchanged) return false;
  }

  await updateDoc(doc(db, NOTES_COLLECTION, noteId), {
    ...payload,
    updatedAt: serverTimestamp(),
  });

  return true;
}

export async function togglePersonalNotePin(note) {
  return updatePersonalNote(note.id, { isPinned: !note.isPinned }, note);
}

export async function togglePersonalNoteArchive(note) {
  const nextArchived = !note.isArchived;
  return updatePersonalNote(
    note.id,
    {
      isArchived: nextArchived,
      isPinned: nextArchived ? false : note.isPinned,
    },
    note
  );
}

export async function deletePersonalNote(noteId) {
  if (!db || !noteId) {
    throw new Error('Note identifier is required.');
  }
  await deleteDoc(doc(db, NOTES_COLLECTION, noteId));
}

/**
 * Safely converts a personal note into a personal task by creating the task
 * first and deleting the source note only after creation succeeds.
 */
export async function convertPersonalNoteToTask(uid, note) {
  const { title, description } = extractNoteFields(note);
  const taskId = await createPersonalTask(uid, {
    title: (title || 'Untitled task').slice(0, MAX_TASK_TITLE_LENGTH),
    description,
  });
  await deletePersonalNote(note.id);
  return taskId;
}

/**
 * Safely converts a personal task into a personal note by creating the note
 * first and deleting the source task only after creation succeeds.
 */
export async function convertPersonalTaskToNote(uid, task) {
  const noteId = await createPersonalNote(uid, {
    title: task.title,
    description: task.description ?? '',
  });
  await deletePersonalTask(task.id);
  return noteId;
}

export function sortNotesPinnedFirst(notes) {
  return [...notes].sort((a, b) => {
    if (Boolean(a.isPinned) !== Boolean(b.isPinned)) {
      return a.isPinned ? -1 : 1;
    }
    const timeA = toDate(a.updatedAt)?.getTime() ?? 0;
    const timeB = toDate(b.updatedAt)?.getTime() ?? 0;
    return timeB - timeA;
  });
}

export function filterNotesByQuery(notes, searchQuery = '') {
  const term = searchQuery.trim().toLowerCase();
  if (!term) return notes;
  return notes.filter((note) => {
    const haystack = `${note.title || ''} ${note.description || ''} ${note.content || ''}`.toLowerCase();
    return haystack.includes(term);
  });
}
