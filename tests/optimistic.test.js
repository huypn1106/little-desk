import { describe, expect, it } from 'vitest';
import {
  runOptimisticNoteArchive,
  runOptimisticNotePin,
  runOptimisticTaskPatch,
  runOptimisticTaskToggle,
} from '../src/utils/optimistic';

describe('optimistic helpers', () => {
  it('toggles task status optimistically and rolls back on error', async () => {
    let tasks = [{ id: 't1', status: 'todo' }];
    const setTasks = (updater) => {
      tasks = updater(tasks);
    };

    await expect(
      runOptimisticTaskToggle(setTasks, tasks[0], async () => {
        expect(tasks[0].status).toBe('done');
        throw new Error('Permission denied');
      })
    ).rejects.toThrow('Permission denied');

    expect(tasks[0].status).toBe('todo');
  });

  it('toggles note pin optimistically and keeps change on success', async () => {
    let notes = [{ id: 'n1', isPinned: false }];
    const setNotes = (updater) => {
      notes = updater(notes);
    };

    await runOptimisticNotePin(setNotes, notes[0], async () => {
      expect(notes[0].isPinned).toBe(true);
      return true;
    });

    expect(notes[0].isPinned).toBe(true);
  });

  it('removes note optimistically on archive and restores snapshot on failure', async () => {
    let notes = [
      { id: 'n1', isArchived: false },
      { id: 'n2', isArchived: false },
    ];
    const setNotes = (updater) => {
      notes = updater(notes);
    };

    await expect(
      runOptimisticNoteArchive(setNotes, notes[0], async () => {
        expect(notes.map((n) => n.id)).toEqual(['n2']);
        throw new Error('Network failed');
      })
    ).rejects.toThrow('Network failed');

    expect(notes.map((n) => n.id)).toEqual(['n1', 'n2']);
  });

  it('applies optimistic Kanban status/progress patch and rolls back on failure', async () => {
    let tasks = [{ id: 't1', status: 'doing', progress: 50 }];
    const setTasks = (updater) => {
      tasks = updater(tasks);
    };

    await expect(
      runOptimisticTaskPatch(
        setTasks,
        tasks[0],
        { status: 'review', progress: 80 },
        async () => {
          expect(tasks[0]).toEqual({ id: 't1', status: 'review', progress: 80 });
          throw new Error('Write failed');
        }
      )
    ).rejects.toThrow('Write failed');

    expect(tasks[0]).toEqual({ id: 't1', status: 'doing', progress: 50 });
  });
});
