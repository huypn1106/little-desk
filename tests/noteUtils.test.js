import { describe, expect, it } from 'vitest';
import { filterNotesByQuery, sortNotesPinnedFirst } from '../src/services/noteService';
import {
  extractNoteFields,
  MAX_NOTE_TITLE_LENGTH,
  validateNoteInput,
} from '../src/utils/validation';

describe('note validation and extraction', () => {
  it('requires title, keeps description optional, and validates flags', () => {
    expect(validateNoteInput({ title: '   ', description: 'Has body' }).valid).toBe(false);
    expect(validateNoteInput({ content: '   \n\t  ' }).valid).toBe(false);
    expect(validateNoteInput({ title: 'a'.repeat(MAX_NOTE_TITLE_LENGTH + 1) }).valid).toBe(false);
    expect(validateNoteInput({ title: 'ok', isPinned: 'yes' }).valid).toBe(false);
    expect(validateNoteInput({ title: 'ok', isArchived: 1 }).valid).toBe(false);

    expect(validateNoteInput({ title: '  Remember milk  ' })).toEqual({
      valid: true,
      data: {
        title: 'Remember milk',
        description: '',
        content: 'Remember milk',
        isPinned: false,
        isArchived: false,
      },
    });

    expect(
      validateNoteInput({
        title: '  Weekly sync  ',
        description: '  Review blockers  ',
        isPinned: true,
      })
    ).toEqual({
      valid: true,
      data: {
        title: 'Weekly sync',
        description: 'Review blockers',
        content: 'Weekly sync\nReview blockers',
        isPinned: true,
        isArchived: false,
      },
    });

    // Legacy single-content callers still parse into title + description
    expect(validateNoteInput({ content: '  Remember milk\n2 cartons  ' })).toEqual({
      valid: true,
      data: {
        title: 'Remember milk',
        description: '2 cartons',
        content: 'Remember milk\n2 cartons',
        isPinned: false,
        isArchived: false,
      },
    });
  });

  it('extracts explicit title/description and falls back cleanly for legacy notes', () => {
    expect(
      extractNoteFields({
        title: 'Design system',
        description: 'Check pastel tokens',
        content: 'ignored',
      })
    ).toEqual({
      title: 'Design system',
      description: 'Check pastel tokens',
    });

    expect(extractNoteFields({ title: 'Title only', description: '' })).toEqual({
      title: 'Title only',
      description: '',
    });

    expect(
      extractNoteFields({
        content: 'Legacy first line\nLine two\nLine three',
      })
    ).toEqual({
      title: 'Legacy first line',
      description: 'Line two\nLine three',
    });
  });
});

describe('note sorting and search', () => {
  it('sorts pinned notes first then updatedAt descending', () => {
    const notes = [
      { id: '1', content: 'old unpinned', isPinned: false, updatedAt: new Date(2026, 11, 1) },
      { id: '2', content: 'old pinned', isPinned: true, updatedAt: new Date(2026, 11, 1) },
      { id: '3', content: 'new unpinned', isPinned: false, updatedAt: new Date(2026, 11, 2) },
      { id: '4', content: 'new pinned', isPinned: true, updatedAt: new Date(2026, 11, 2) },
    ];

    expect(sortNotesPinnedFirst(notes).map((n) => n.id)).toEqual(['4', '2', '3', '1']);
  });

  it('filters loaded notes case-insensitively across title, description, and content', () => {
    const notes = [
      { id: '1', title: 'Buy coffee beans', description: '', content: 'Buy coffee beans' },
      { id: '2', title: 'Draft milestone 3', description: 'Check security rules' },
      { id: '3', content: 'Legacy Coffee meeting notes' },
      { id: '4', title: 'Groceries', description: 'Oat milk and espresso' },
    ];

    expect(filterNotesByQuery(notes, 'COFFEE').map((n) => n.id)).toEqual(['1', '3']);
    expect(filterNotesByQuery(notes, 'ESPRESSO').map((n) => n.id)).toEqual(['4']);
    expect(filterNotesByQuery(notes, '   ').map((n) => n.id)).toEqual(['1', '2', '3', '4']);
  });
});
