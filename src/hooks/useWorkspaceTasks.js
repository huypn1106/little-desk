import { useCallback, useEffect, useState } from 'react';
import {
  archiveTasksBatch,
  createSharedTask,
  deletePersonalTask,
  subscribeToWorkspaceTasks,
  updateSharedTask,
} from '../services/taskService';
import { formatFirestoreError } from '../utils/firestoreErrors';
import { runOptimisticTaskPatch, runOptimisticTaskToggle } from '../utils/optimistic';
import { useAuth } from './useAuth';

const DEFAULT_PAGE_SIZE = 50;

export function useWorkspaceTasks(workspaceId, pageSize = DEFAULT_PAGE_SIZE) {
  const { user } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [hasMore, setHasMore] = useState(false);
  const [pageLimit, setPageLimit] = useState(pageSize);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    setPageLimit(pageSize);
  }, [workspaceId, pageSize]);

  useEffect(() => {
    if (!user?.uid || !workspaceId) {
      setTasks([]);
      setHasMore(false);
      setLoading(false);
      return undefined;
    }

    setLoading(true);
    setError(null);

    const unsubscribe = subscribeToWorkspaceTasks(workspaceId, {
      pageLimit,
      onData: ({ tasks: nextTasks, hasMore: nextHasMore }) => {
        setTasks(nextTasks);
        setHasMore(nextHasMore);
        setLoading(false);
        setError(null);
      },
      onError: (err) => {
        setError(formatFirestoreError(err, 'Could not load workspace tasks.'));
        setLoading(false);
      },
    });

    return () => unsubscribe();
  }, [user?.uid, workspaceId, pageLimit, reloadToken]);

  const loadMore = useCallback(() => {
    setPageLimit((prev) => prev + pageSize);
  }, [pageSize]);

  useEffect(() => {
    if (loading || !hasMore || pageLimit >= 250) return;
    const activeCount = tasks.filter((t) => !t.isArchived).length;
    if (activeCount < 25) {
      setPageLimit((prev) => prev + pageSize);
    }
  }, [loading, hasMore, pageLimit, tasks, pageSize]);

  const retry = useCallback(() => {
    setReloadToken((prev) => prev + 1);
  }, []);

  const addTask = useCallback(
    async (input) => {
      if (!user?.uid || !workspaceId) throw new Error('Workspace session is required.');
      return createSharedTask(workspaceId, user.uid, input);
    },
    [user?.uid, workspaceId]
  );

  const editTask = useCallback(async (taskId, updates, existingTask) => {
    return updateSharedTask(taskId, updates, existingTask);
  }, []);

  const toggleDone = useCallback(
    async (task) =>
      runOptimisticTaskToggle(setTasks, task, (item) => {
        const nextStatus = item.status === 'done' ? 'todo' : 'done';
        return updateSharedTask(
          item.id,
          { status: nextStatus, progress: nextStatus === 'done' ? 100 : 0 },
          item
        );
      }),
    []
  );

  const patchTask = useCallback(
    async (task, updates) =>
      runOptimisticTaskPatch(setTasks, task, updates, (item, next) =>
        updateSharedTask(item.id, next, item)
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
  };
}
