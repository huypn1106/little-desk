import { Columns3, List } from 'lucide-react';

export function getStoredTaskViewMode(storageKey, allowBoardView = true) {
  if (!allowBoardView) return 'list';
  if (typeof window === 'undefined') return 'board';
  try {
    return window.localStorage.getItem(storageKey) === 'list' ? 'list' : 'board';
  } catch {
    return 'board';
  }
}

export function TaskViewToggle({ value, onChange }) {
  return (
    <div
      role="group"
      aria-label="Task view mode"
      className="inline-flex rounded-full bg-sand p-1 text-xs"
    >
      <button
        type="button"
        onClick={() => onChange('board')}
        aria-pressed={value === 'board'}
        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-semibold transition-all ${
          value === 'board'
            ? 'bg-paper text-olive shadow-xs'
            : 'text-charcoal-muted hover:text-charcoal'
        }`}
      >
        <Columns3 className="h-3.5 w-3.5" strokeWidth={1.75} />
        <span>Kanban</span>
      </button>
      <button
        type="button"
        onClick={() => onChange('list')}
        aria-pressed={value === 'list'}
        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-semibold transition-all ${
          value === 'list'
            ? 'bg-paper text-olive shadow-xs'
            : 'text-charcoal-muted hover:text-charcoal'
        }`}
      >
        <List className="h-3.5 w-3.5" strokeWidth={1.75} />
        <span>List</span>
      </button>
    </div>
  );
}
