import { useCallback, useEffect, useState } from 'react';
import { convertPersonalTaskToNote } from '../services/noteService';
import {
  archiveTasksBatch,
  createPersonalTask,
  deletePersonalTask,
  subscribeToPersonalTasks,
  togglePersonalTaskDone,
  updatePersonalTask,
} from '../services/taskService';
import { formatFirestoreError } from '../utils/firestoreErrors';
import { runOptimisticTaskPatch, runOptimisticTaskToggle } from '../utils/optimistic';
import { useAuth } from './useAuth';

const DEFAULT_PAGE_SIZE = 50;

export function usePersonalTasks(view = 'all', pageSize = DEFAULT_PAGE_SIZE) {
  const { user } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [hasMore, setHasMore] = useState(false);
  const [pageLimit, setPageLimit] = useState(pageSize);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    setPageLimit(pageSize);
  }, [view, pageSize]);

  useEffect(() => {
    if (!user?.uid) {
      setTasks([]);
      setHasMore(false);
      setLoading(false);
      return undefined;
    }

    setLoading(true);
    setError(null);

    const unsubscribe = subscribeToPersonalTasks(user.uid, {
      view,
      pageLimit,
      onData: ({ tasks: nextTasks, hasMore: nextHasMore }) => {
        setTasks(nextTasks);
        setHasMore(nextHasMore);
        setLoading(false);
        setError(null);
      },
      onError: (err) => {
        setError(formatFirestoreError(err, 'Could not load tasks.'));
        setLoading(false);
      },
    });

    return () => unsubscribe();
  }, [user?.uid, view, pageLimit, reloadToken]);

  const loadMore = useCallback(() => {
    setPageLimit((prev) => prev + pageSize);
  }, [pageSize]);

  useEffect(() => {
    if (view !== 'all' || loading || !hasMore || pageLimit >= 250) return;
    const activeCount = tasks.filter((t) => !t.isArchived).length;
    if (activeCount < 25) {
      setPageLimit((prev) => prev + pageSize);
    }
  }, [view, loading, hasMore, pageLimit, tasks, pageSize]);

  const retry = useCallback(() => {
    setReloadToken((prev) => prev + 1);
  }, []);

  const addTask = useCallback(
    async (input) => {
      if (!user?.uid) throw new Error('You must be signed in.');
      return createPersonalTask(user.uid, input);
    },
    [user?.uid]
  );

  const editTask = useCallback(async (taskId, updates, existingTask) => {
    return updatePersonalTask(taskId, updates, existingTask);
  }, []);

  const toggleDone = useCallback(
    async (task) => runOptimisticTaskToggle(setTasks, task, togglePersonalTaskDone),
    []
  );

  const patchTask = useCallback(
    async (task, updates) =>
      runOptimisticTaskPatch(setTasks, task, updates, (item, next) =>
        updatePersonalTask(item.id, next, item)
      ),
    []
  );

  const toggleArchive = useCallback(
    async (task) => patchTask(task, { isArchived: !task.isArchived }),
    [patchTask]
  );

  const archiveTasks = useCallback(async (targetTasks) => {
    const ids = new Set(targetTasks.filter((t) => t?.id && !t.isArchived).map((t) => t.id));
    if (ids.size === 0) return 0;

    let previousList = null;
    setTasks((prev) => {
      previousList = prev;
      return prev.map((item) => (ids.has(item.id) ? { ...item, isArchived: true } : item));
    });

    try {
      return await archiveTasksBatch(targetTasks);
    } catch (err) {
      if (previousList) setTasks(previousList);
      throw err;
    }
  }, []);

  const removeTask = useCallback(async (taskId) => {
    return deletePersonalTask(taskId);
  }, []);

  const convertToNote = useCallback(
    async (task) => {
      if (!user?.uid) throw new Error('You must be signed in.');
      return convertPersonalTaskToNote(user.uid, task);
    },
    [user?.uid]
  );

  return {
    tasks,
    hasMore,
    loading,
    error,
    loadMore,
    retry,
    addTask,
    editTask,
    patchTask,
    toggleDone,
    toggleArchive,
    archiveTasks,
    removeTask,
    convertToNote,
  };
}
