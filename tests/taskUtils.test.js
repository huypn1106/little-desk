import { describe, expect, it } from 'vitest';
import {
  formatDateInput,
  formatShortDate,
  isOverdue,
  isToday,
  isUpcoming,
  parseDateInput,
} from '../src/utils/dateUtils';
import {
  MAX_TASK_TITLE_LENGTH,
  buildCloneTaskDefaults,
  buildCloneTaskTitle,
  normalizeTaskProgress,
  validateTaskInput,
} from '../src/utils/validation';
import { filterTasks, sortTasksByDueDateThenCreatedAt } from '../src/services/taskService';

describe('dateUtils', () => {
  it('parses and formats local YYYY-MM-DD dates consistently', () => {
    const parsed = parseDateInput('2026-12-02');
    expect(parsed).toBeInstanceOf(Date);
    expect(formatDateInput(parsed)).toBe('2026-12-02');
    expect(parseDateInput('2026-02-31')).toBeNull();
    expect(parseDateInput('')).toBeNull();
  });

  it('distinguishes today, upcoming, and overdue in local time', () => {
    const now = new Date(2026, 11, 2, 10, 0, 0);
    const todayNoon = new Date(2026, 11, 2, 12, 0, 0);
    const tomorrowNoon = new Date(2026, 11, 3, 12, 0, 0);
    const yesterdayNoon = new Date(2026, 11, 1, 12, 0, 0);

    expect(isToday(todayNoon, now)).toBe(true);
    expect(isUpcoming(todayNoon, now)).toBe(false);
    expect(isUpcoming(tomorrowNoon, now)).toBe(true);
    expect(isOverdue(yesterdayNoon, now)).toBe(true);
    expect(isOverdue(todayNoon, now)).toBe(false);
    expect(formatShortDate(todayNoon, now)).toBe('Today');
    expect(formatShortDate(tomorrowNoon, now)).toBe('Tomorrow');
  });
});

describe('validation', () => {
  it('rejects whitespace-only titles and invalid enums', () => {
    expect(validateTaskInput({ title: '   ' }).valid).toBe(false);
    expect(validateTaskInput({ title: 'Valid', status: 'bad' }).valid).toBe(false);
    expect(validateTaskInput({ title: 'Valid', priority: 'urgent' }).valid).toBe(false);
    expect(validateTaskInput({ title: 'Valid', isArchived: 'yes' }).valid).toBe(false);
    expect(validateTaskInput({ title: '  Buy milk  ' })).toEqual({
      valid: true,
      data: {
        title: 'Buy milk',
        description: '',
        status: 'todo',
        priority: 'normal',
      },
    });
    expect(
      validateTaskInput({ title: 'Review PR', status: 'review', progress: 80, isArchived: true })
    ).toEqual({
      valid: true,
      data: {
        title: 'Review PR',
        description: '',
        status: 'review',
        priority: 'normal',
        progress: 80,
        isArchived: true,
      },
    });
    expect(normalizeTaskProgress(undefined, 'doing')).toBe(50);
    expect(normalizeTaskProgress(undefined, 'review')).toBe(80);
    expect(normalizeTaskProgress(140, 'todo')).toBe(100);
  });
});

describe('task sorting and filtering', () => {
  it('sorts by dueDate ascending then createdAt descending with null dueDates last', () => {
    const tNullOld = {
      id: '1',
      dueDate: null,
      createdAt: new Date(2026, 11, 1, 9, 0),
    };
    const tNullNew = {
      id: '2',
      dueDate: null,
      createdAt: new Date(2026, 11, 2, 9, 0),
    };
    const tLater = {
      id: '3',
      dueDate: new Date(2026, 11, 5, 12, 0),
      createdAt: new Date(2026, 11, 1, 9, 0),
    };
    const tSooner = {
      id: '4',
      dueDate: new Date(2026, 11, 3, 12, 0),
      createdAt: new Date(2026, 11, 1, 9, 0),
    };

    const sorted = sortTasksByDueDateThenCreatedAt([tNullOld, tLater, tNullNew, tSooner]);
    expect(sorted.map((t) => t.id)).toEqual(['4', '3', '2', '1']);
  });

  it('filters by status, priority, and due date bucket', () => {
    const tasks = [
      { id: '1', status: 'todo', priority: 'high', dueDate: null },
      { id: '2', status: 'done', priority: 'high', dueDate: null },
      { id: '3', status: 'doing', priority: 'normal', dueDate: new Date() },
    ];

    expect(
      filterTasks(tasks, { status: 'todo', priority: 'high', dueFilter: 'nodate' }).map((t) => t.id)
    ).toEqual(['1']);
    expect(filterTasks(tasks, { dueFilter: 'today' }).map((t) => t.id)).toEqual(['3']);
  });

  it('filters by assigneeId including unassigned', () => {
    const tasks = [
      { id: '1', status: 'todo', priority: 'normal', assigneeId: null },
      { id: '2', status: 'todo', priority: 'normal', assigneeId: 'u1' },
      { id: '3', status: 'todo', priority: 'normal', assigneeId: 'u2' },
    ];

    expect(filterTasks(tasks, { assigneeId: 'unassigned' }).map((t) => t.id)).toEqual(['1']);
    expect(filterTasks(tasks, { assigneeId: 'u1' }).map((t) => t.id)).toEqual(['2']);
  });

  it('filters by searchQuery across title and description', () => {
    const tasks = [
      { id: '1', title: 'Deploy rules', description: 'Firestore spark', status: 'todo', priority: 'normal' },
      { id: '2', title: 'Buy coffee', description: 'Dark roast', status: 'todo', priority: 'normal' },
    ];

    expect(filterTasks(tasks, { searchQuery: 'spark' }).map((t) => t.id)).toEqual(['1']);
    expect(filterTasks(tasks, { searchQuery: 'COFFEE' }).map((t) => t.id)).toEqual(['2']);
  });

  it('filters active vs archived tasks while treating legacy undefined isArchived as active', () => {
    const tasks = [
      { id: '1', title: 'Legacy active', status: 'todo' },
      { id: '2', title: 'Explicit active', status: 'done', isArchived: false },
      { id: '3', title: 'Archived done', status: 'done', isArchived: true },
    ];

    expect(filterTasks(tasks, { archived: 'active' }).map((t) => t.id)).toEqual(['1', '2']);
    expect(filterTasks(tasks, { archived: 'archived' }).map((t) => t.id)).toEqual(['3']);
    expect(filterTasks(tasks, { archived: 'all' }).map((t) => t.id)).toEqual(['1', '2', '3']);
  });

  it('builds distinct clone titles within max length and prefills clone defaults', () => {
    expect(buildCloneTaskTitle('Deploy app')).toBe('Deploy app (Copy)');
    expect(buildCloneTaskTitle('Deploy app (Copy)')).toBe('Deploy app (Copy 2)');
    expect(buildCloneTaskTitle('Deploy app (Copy 2)')).toBe('Deploy app (Copy 3)');
    expect(buildCloneTaskTitle('a'.repeat(MAX_TASK_TITLE_LENGTH)).length).toBeLessThanOrEqual(
      MAX_TASK_TITLE_LENGTH
    );

    const due = new Date(2026, 11, 5, 12, 0);
    expect(
      buildCloneTaskDefaults({
        id: 't1',
        title: 'Prepare demo',
        description: 'Slides + notes',
        status: 'review',
        priority: 'high',
        progress: 80,
        dueDate: due,
        assigneeId: 'u-1',
      })
    ).toEqual({
      isClone: true,
      title: 'Prepare demo (Copy)',
      description: 'Slides + notes',
      status: 'review',
      priority: 'high',
      progress: 80,
      dueDate: due,
      assigneeId: 'u-1',
    });
  });
});
