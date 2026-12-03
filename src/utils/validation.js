export const TASK_STATUSES = ['todo', 'doing', 'review', 'done'];
export const TASK_PRIORITIES = ['low', 'normal', 'high'];

export function defaultProgressForStatus(status) {
  if (status === 'done') return 100;
  if (status === 'review') return 80;
  if (status === 'doing') return 50;
  return 0;
}

export function normalizeTaskProgress(value, status = 'todo') {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return Math.min(100, Math.max(0, Math.round(value)));
  }
  return defaultProgressForStatus(status);
}

export const MAX_TASK_TITLE_LENGTH = 240;
export const MAX_TASK_DESCRIPTION_LENGTH = 4000;
export const MAX_NOTE_TITLE_LENGTH = 240;
export const MAX_NOTE_CONTENT_LENGTH = 10000;
export const MAX_WORKSPACE_NAME_LENGTH = 80;

export function normalizeTaskTitle(rawTitle) {
  if (typeof rawTitle !== 'string') return '';
  return rawTitle.trim();
}

export function buildCloneTaskTitle(rawTitle = '') {
  const clean = normalizeTaskTitle(rawTitle) || 'Untitled task';
  const match = clean.match(/^(.*?)\s*\(Copy(?:\s+(\d+))?\)$/i);
  const base = match ? match[1].trim() || 'Untitled task' : clean;
  const nextNum = match ? (match[2] ? Number(match[2]) + 1 : 2) : null;
  const suffix = nextNum ? ` (Copy ${nextNum})` : ' (Copy)';
  const maxBaseLen = Math.max(1, MAX_TASK_TITLE_LENGTH - suffix.length);
  return `${base.slice(0, maxBaseLen)}${suffix}`;
}

export function buildCloneTaskDefaults(task) {
  if (!task) return { status: 'todo' };
  const status = TASK_STATUSES.includes(task.status) ? task.status : 'todo';
  return {
    isClone: true,
    title: buildCloneTaskTitle(task.title),
    description: typeof task.description === 'string' ? task.description : '',
    status,
    priority: TASK_PRIORITIES.includes(task.priority) ? task.priority : 'normal',
    progress: normalizeTaskProgress(task.progress, status),
    dueDate: task.dueDate || null,
    assigneeId: task.assigneeId || '',
  };
}

export function validateTaskInput({
  title,
  description = '',
  status = 'todo',
  priority = 'normal',
  progress,
  isArchived,
}) {
  const cleanTitle = normalizeTaskTitle(title);
  if (!cleanTitle) {
    return { valid: false, error: 'Task title cannot be empty.' };
  }
  if (cleanTitle.length > MAX_TASK_TITLE_LENGTH) {
    return {
      valid: false,
      error: `Task title must be ${MAX_TASK_TITLE_LENGTH} characters or less.`,
    };
  }
  const cleanDescription = typeof description === 'string' ? description.trim() : '';
  if (cleanDescription.length > MAX_TASK_DESCRIPTION_LENGTH) {
    return {
      valid: false,
      error: `Description must be ${MAX_TASK_DESCRIPTION_LENGTH} characters or less.`,
    };
  }
  if (!TASK_STATUSES.includes(status)) {
    return { valid: false, error: 'Invalid task status.' };
  }
  if (!TASK_PRIORITIES.includes(priority)) {
    return { valid: false, error: 'Invalid task priority.' };
  }
  if (isArchived !== undefined && typeof isArchived !== 'boolean') {
    return { valid: false, error: 'Invalid task archive state.' };
  }
  const cleanProgress =
    progress === undefined || progress === null
      ? undefined
      : Math.min(100, Math.max(0, Math.round(Number(progress))));
  if (cleanProgress !== undefined && Number.isNaN(cleanProgress)) {
    return { valid: false, error: 'Invalid task progress.' };
  }
  return {
    valid: true,
    data: {
      title: cleanTitle,
      description: cleanDescription,
      status,
      priority,
      ...(cleanProgress !== undefined ? { progress: cleanProgress } : {}),
      ...(isArchived !== undefined ? { isArchived } : {}),
    },
  };
}

export function splitNoteContent(rawContent = '') {
  const clean = typeof rawContent === 'string' ? rawContent.trim() : '';
  if (!clean) return { title: '', description: '' };
  const lines = clean.split('\n');
  const rawFirst = lines[0]?.trim() || '';
  const title = rawFirst.slice(0, MAX_NOTE_TITLE_LENGTH);
  const overflow = rawFirst.slice(MAX_NOTE_TITLE_LENGTH).trim();
  const rest = lines.slice(1).join('\n').trim();
  const description = [overflow, rest].filter(Boolean).join('\n');
  return { title, description };
}

export function extractNoteFields(note) {
  if (!note) return { title: '', description: '' };
  if (typeof note.title === 'string' && note.title.trim()) {
    return {
      title: note.title.trim(),
      description: typeof note.description === 'string' ? note.description.trim() : '',
    };
  }
  return splitNoteContent(note.content || '');
}

export function validateNoteInput({
  title,
  description,
  content,
  isPinned = false,
  isArchived = false,
}) {
  if (typeof isPinned !== 'boolean' || typeof isArchived !== 'boolean') {
    return { valid: false, error: 'Invalid note flags.' };
  }

  if (title !== undefined) {
    const cleanTitle = typeof title === 'string' ? title.trim() : '';
    if (!cleanTitle) {
      return { valid: false, error: 'Note title cannot be empty.' };
    }
    if (cleanTitle.length > MAX_NOTE_TITLE_LENGTH) {
      return {
        valid: false,
        error: `Note title must be ${MAX_NOTE_TITLE_LENGTH} characters or less.`,
      };
    }
    const cleanDescription = typeof description === 'string' ? description.trim() : '';
    if (cleanDescription.length > MAX_NOTE_CONTENT_LENGTH) {
      return {
        valid: false,
        error: `Note description must be ${MAX_NOTE_CONTENT_LENGTH} characters or less.`,
      };
    }
    const combinedContent = cleanDescription
      ? `${cleanTitle}\n${cleanDescription}`
      : cleanTitle;
    return {
      valid: true,
      data: {
        title: cleanTitle,
        description: cleanDescription,
        content: combinedContent,
        isPinned,
        isArchived,
      },
    };
  }

  const cleanContent = typeof content === 'string' ? content.trim() : '';
  if (!cleanContent) {
    return { valid: false, error: 'Note title cannot be empty.' };
  }
  if (cleanContent.length > MAX_NOTE_CONTENT_LENGTH) {
    return {
      valid: false,
      error: `Note content must be ${MAX_NOTE_CONTENT_LENGTH} characters or less.`,
    };
  }
  const derived = splitNoteContent(cleanContent);
  return {
    valid: true,
    data: {
      title: derived.title,
      description: derived.description,
      content: cleanContent,
      isPinned,
      isArchived,
    },
  };
}

export function validateWorkspaceName(rawName) {
  const cleanName = typeof rawName === 'string' ? rawName.trim() : '';
  if (!cleanName) {
    return { valid: false, error: 'Workspace name cannot be empty.' };
  }
  if (cleanName.length > MAX_WORKSPACE_NAME_LENGTH) {
    return {
      valid: false,
      error: `Workspace name must be ${MAX_WORKSPACE_NAME_LENGTH} characters or less.`,
    };
  }
  return { valid: true, name: cleanName };
}
