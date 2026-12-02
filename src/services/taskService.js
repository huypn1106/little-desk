import {
  Timestamp,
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
  writeBatch,
} from 'firebase/firestore';
import { db } from './firebase';
import {
  endOfLocalDay,
  isOverdue,
  isToday,
  isUpcoming,
  parseDateInput,
  startOfLocalDay,
  toDate,
} from '../utils/dateUtils';
import { validateTaskInput } from '../utils/validation';

const TASKS_COLLECTION = 'tasks';

function mapTaskDoc(snapshot) {
  return {
    id: snapshot.id,
    ...snapshot.data(),
  };
}

function normalizeDueDate(dueDate) {
  if (!dueDate) return null;
  if (dueDate instanceof Timestamp) return dueDate;
  if (typeof dueDate === 'string') {
    const parsed = parseDateInput(dueDate);
    return parsed ? Timestamp.fromDate(parsed) : null;
  }
  const date = toDate(dueDate);
  return date ? Timestamp.fromDate(date) : null;
}

export function buildPersonalTasksQuery(uid, view = 'all', pageLimit = 25) {
  if (!db || !uid) return null;

  const baseRef = collection(db, TASKS_COLLECTION);
  const fetchLimit = pageLimit + 1;

  if (view === 'today') {
    const start = Timestamp.fromDate(startOfLocalDay());
    const end = Timestamp.fromDate(endOfLocalDay());
    return query(
      baseRef,
      where('ownerId', '==', uid),
      where('workspaceId', '==', null),
      where('dueDate', '>=', start),
      where('dueDate', '<=', end),
      orderBy('dueDate', 'asc'),
      limit(fetchLimit)
    );
  }

  if (view === 'upcoming') {
    const end = Timestamp.fromDate(endOfLocalDay());
    return query(
      baseRef,
      where('ownerId', '==', uid),
      where('workspaceId', '==', null),
      where('dueDate', '>', end),
      orderBy('dueDate', 'asc'),
      limit(fetchLimit)
    );
  }

  if (view === 'completed') {
    return query(
      baseRef,
      where('ownerId', '==', uid),
      where('workspaceId', '==', null),
      where('status', '==', 'done'),
      orderBy('updatedAt', 'desc'),
      limit(fetchLimit)
    );
  }

  return query(
    baseRef,
    where('ownerId', '==', uid),
    where('workspaceId', '==', null),
    orderBy('updatedAt', 'desc'),
    limit(fetchLimit)
  );
}

function subscribeTasksQuery(q, pageLimit, onData, onError) {
  if (!q) {
    onData({ tasks: [], hasMore: false });
    return () => {};
  }

  return onSnapshot(
    q,
    (snapshot) => {
      const docs = snapshot.docs.map(mapTaskDoc);
      const hasMore = docs.length > pageLimit;
      const tasks = hasMore ? docs.slice(0, pageLimit) : docs;
      onData({ tasks, hasMore });
    },
    (error) => {
      onError?.(error);
    }
  );
}

export function buildWorkspaceTasksQuery(workspaceId, pageLimit = 25) {
  if (!db || !workspaceId) return null;

  return query(
    collection(db, TASKS_COLLECTION),
    where('workspaceId', '==', workspaceId),
    orderBy('updatedAt', 'desc'),
    limit(pageLimit + 1)
  );
}

export function subscribeToPersonalTasks(uid, { view = 'all', pageLimit = 25, onData, onError }) {
  return subscribeTasksQuery(buildPersonalTasksQuery(uid, view, pageLimit), pageLimit, onData, onError);
}

export function subscribeToWorkspaceTasks(workspaceId, { pageLimit = 25, onData, onError }) {
  return subscribeTasksQuery(
    buildWorkspaceTasksQuery(workspaceId, pageLimit),
    pageLimit,
    onData,
    onError
  );
}

export async function createPersonalTask(uid, input) {
  if (!db || !uid) {
    throw new Error('You must be signed in to create a task.');
  }

  const check = validateTaskInput({
    title: input.title,
    description: input.description ?? '',
    status: input.status ?? 'todo',
    priority: input.priority ?? 'normal',
    ...(input.progress !== undefined ? { progress: input.progress } : {}),
  });

  if (!check.valid) {
    throw new Error(check.error);
  }

  const dueDate = normalizeDueDate(input.dueDate);

  const docRef = await addDoc(collection(db, TASKS_COLLECTION), {
    title: check.data.title,
    description: check.data.description,
    status: check.data.status,
    priority: check.data.priority,
    ...(check.data.progress !== undefined ? { progress: check.data.progress } : {}),
    isArchived: false,
    dueDate,
    ownerId: uid,
    assigneeId: uid,
    createdBy: uid,
    workspaceId: null,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  return docRef.id;
}

export async function createSharedTask(workspaceId, uid, input) {
  if (!db || !workspaceId || !uid) {
    throw new Error('Workspace and user identifiers are required.');
  }

  const check = validateTaskInput({
    title: input.title,
    description: input.description ?? '',
    status: input.status ?? 'todo',
    priority: input.priority ?? 'normal',
    ...(input.progress !== undefined ? { progress: input.progress } : {}),
  });

  if (!check.valid) {
    throw new Error(check.error);
  }

  const dueDate = normalizeDueDate(input.dueDate);
  const assigneeId = input.assigneeId ? String(input.assigneeId).trim() : null;

  const docRef = await addDoc(collection(db, TASKS_COLLECTION), {
    title: check.data.title,
    description: check.data.description,
    status: check.data.status,
    priority: check.data.priority,
    ...(check.data.progress !== undefined ? { progress: check.data.progress } : {}),
    isArchived: false,
    dueDate,
    ownerId: null,
    assigneeId: assigneeId || null,
    createdBy: uid,
    workspaceId,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  return docRef.id;
}

export async function updatePersonalTask(
  taskId,
  updates,
  existingTask = null,
  { allowAssignee = false } = {}
) {
  if (!db || !taskId) {
    throw new Error('Task identifier is required.');
  }

  const merged = {
    title: updates.title !== undefined ? updates.title : existingTask?.title ?? '',
    description:
      updates.description !== undefined ? updates.description : existingTask?.description ?? '',
    status: updates.status !== undefined ? updates.status : existingTask?.status ?? 'todo',
    priority:
      updates.priority !== undefined ? updates.priority : existingTask?.priority ?? 'normal',
    ...(updates.progress !== undefined ? { progress: updates.progress } : {}),
    ...(updates.isArchived !== undefined ? { isArchived: updates.isArchived } : {}),
  };

  const check = validateTaskInput(merged);
  if (!check.valid) {
    throw new Error(check.error);
  }

  const payload = {};
  if (updates.title !== undefined) payload.title = check.data.title;
  if (updates.description !== undefined) payload.description = check.data.description;
  if (updates.status !== undefined) payload.status = check.data.status;
  if (updates.priority !== undefined) payload.priority = check.data.priority;
  if (updates.progress !== undefined) payload.progress = check.data.progress;
  if (updates.isArchived !== undefined) payload.isArchived = check.data.isArchived;
  if (updates.dueDate !== undefined) payload.dueDate = normalizeDueDate(updates.dueDate);
  if (allowAssignee && updates.assigneeId !== undefined) {
    payload.assigneeId = updates.assigneeId ? String(updates.assigneeId).trim() : null;
  }

  if (existingTask) {
    const unchanged =
      (payload.title === undefined || payload.title === existingTask.title) &&
      (payload.description === undefined || payload.description === existingTask.description) &&
      (payload.status === undefined || payload.status === existingTask.status) &&
      (payload.priority === undefined || payload.priority === existingTask.priority) &&
      (payload.progress === undefined || payload.progress === existingTask.progress) &&
      (payload.isArchived === undefined ||
        payload.isArchived === Boolean(existingTask.isArchived)) &&
      (payload.assigneeId === undefined ||
        payload.assigneeId === (existingTask.assigneeId ?? null)) &&
      (payload.dueDate === undefined ||
        (toDate(payload.dueDate)?.getTime() ?? null) ===
          (toDate(existingTask.dueDate)?.getTime() ?? null));

    if (unchanged) return false;
  }

  await updateDoc(doc(db, TASKS_COLLECTION, taskId), {
    ...payload,
    updatedAt: serverTimestamp(),
  });

  return true;
}

export async function updateSharedTask(taskId, updates, existingTask = null) {
  return updatePersonalTask(taskId, updates, existingTask, { allowAssignee: true });
}

export async function togglePersonalTaskDone(task) {
  const nextStatus = task.status === 'done' ? 'todo' : 'done';
  return updatePersonalTask(
    task.id,
    { status: nextStatus, progress: nextStatus === 'done' ? 100 : 0 },
    task
  );
}

export async function toggleTaskArchive(task) {
  return updatePersonalTask(
    task.id,
    { isArchived: !task.isArchived },
    task
  );
}

export async function archiveTasksBatch(tasks) {
  if (!db) {
    throw new Error('Firestore is not configured.');
  }
  const targets = tasks.filter((t) => t?.id && !t.isArchived);
  if (targets.length === 0) return 0;

  const CHUNK_SIZE = 450;
  for (let i = 0; i < targets.length; i += CHUNK_SIZE) {
    const batch = writeBatch(db);
    for (const task of targets.slice(i, i + CHUNK_SIZE)) {
      batch.update(doc(db, TASKS_COLLECTION, task.id), {
        isArchived: true,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  }
  return targets.length;
}

export async function deletePersonalTask(taskId) {
  if (!db || !taskId) {
    throw new Error('Task identifier is required.');
  }
  await deleteDoc(doc(db, TASKS_COLLECTION, taskId));
}

export function sortTasksByDueDateThenCreatedAt(tasks) {
  return [...tasks].sort((a, b) => {
    const dueA = toDate(a.dueDate);
    const dueB = toDate(b.dueDate);

    if (dueA && dueB) {
      const diff = dueA.getTime() - dueB.getTime();
      if (diff !== 0) return diff;
    } else if (dueA && !dueB) {
      return -1;
    } else if (!dueA && dueB) {
      return 1;
    }

    const createdA = toDate(a.createdAt)?.getTime() ?? 0;
    const createdB = toDate(b.createdAt)?.getTime() ?? 0;
    return createdB - createdA;
  });
}

export function filterTasks(
  tasks,
  {
    status = 'all',
    priority = 'all',
    dueFilter = 'all',
    assigneeId = 'all',
    archived = 'all',
    searchQuery = '',
  } = {}
) {
  const now = new Date();
  const term = searchQuery.trim().toLowerCase();
  return tasks.filter((task) => {
    if (archived === 'active' && task.isArchived) return false;
    if (archived === 'archived' && !task.isArchived) return false;
    if (status !== 'all' && task.status !== status) return false;
    if (priority !== 'all' && task.priority !== priority) return false;
    if (assigneeId === 'unassigned' && Boolean(task.assigneeId)) return false;
    if (assigneeId !== 'all' && assigneeId !== 'unassigned' && task.assigneeId !== assigneeId) {
      return false;
    }

    if (dueFilter === 'today' && !isToday(task.dueDate, now)) return false;
    if (dueFilter === 'upcoming' && !isUpcoming(task.dueDate, now)) return false;
    if (dueFilter === 'overdue' && (!isOverdue(task.dueDate, now) || task.status === 'done')) {
      return false;
    }
    if (dueFilter === 'nodate' && Boolean(task.dueDate)) return false;

    if (term) {
      const haystack = `${task.title || ''} ${task.description || ''}`.toLowerCase();
      if (!haystack.includes(term)) return false;
    }

    return true;
  });
}
