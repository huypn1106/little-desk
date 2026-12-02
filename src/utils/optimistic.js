/**
 * Applies an optimistic patch to a single task in local state and rolls back on failure.
 */
export async function runOptimisticTaskPatch(setTasks, task, patch, persistFn) {
  const previousSnapshot = { ...task };

  setTasks((prev) =>
    prev.map((item) => (item.id === task.id ? { ...item, ...patch } : item))
  );

  try {
    return await persistFn(task, patch);
  } catch (err) {
    setTasks((prev) =>
      prev.map((item) => (item.id === task.id ? previousSnapshot : item))
    );
    throw err;
  }
}

/**
 * Runs an optimistic task status toggle on local state and rolls back on failure.
 */
export async function runOptimisticTaskToggle(setTasks, task, persistFn) {
  const nextStatus = task.status === 'done' ? 'todo' : 'done';
  return runOptimisticTaskPatch(
    setTasks,
    task,
    { status: nextStatus, progress: nextStatus === 'done' ? 100 : 0 },
    (item) => persistFn(item)
  );
}

/**
 * Runs an optimistic note pin toggle on local state and rolls back on failure.
 */
export async function runOptimisticNotePin(setNotes, note, persistFn) {
  const previousPinned = Boolean(note.isPinned);
  setNotes((prev) =>
    prev.map((item) => (item.id === note.id ? { ...item, isPinned: !previousPinned } : item))
  );

  try {
    return await persistFn(note);
  } catch (err) {
    setNotes((prev) =>
      prev.map((item) => (item.id === note.id ? { ...item, isPinned: previousPinned } : item))
    );
    throw err;
  }
}

/**
 * Runs an optimistic note archive/unarchive removal from the current view and restores on failure.
 */
export async function runOptimisticNoteArchive(setNotes, note, persistFn) {
  let originalIndex = -1;
  setNotes((prev) => {
    originalIndex = prev.findIndex((item) => item.id === note.id);
    return prev.filter((item) => item.id !== note.id);
  });

  try {
    return await persistFn(note);
  } catch (err) {
    setNotes((prev) => {
      if (prev.some((item) => item.id === note.id)) return prev;
      const next = [...prev];
      const idx = originalIndex >= 0 && originalIndex <= next.length ? originalIndex : 0;
      next.splice(idx, 0, note);
      return next;
    });
    throw err;
  }
}
