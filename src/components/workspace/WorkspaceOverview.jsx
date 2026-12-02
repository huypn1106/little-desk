import { CheckSquare, StickyNote, UserCheck, Users } from 'lucide-react';
import { formatShortDate } from '../../utils/dateUtils';
import { extractNoteFields } from '../../utils/validation';

export function WorkspaceOverview({
  workspace,
  members,
  tasks = [],
  notes = [],
  currentUid,
  isOwner,
  onSelectTab,
}) {
  const activeTasks = tasks.filter((t) => !t.isArchived);
  const openTasks = activeTasks.filter((t) => t.status !== 'done');
  const assignedToMe = openTasks.filter((t) => t.assigneeId === currentUid);
  const recentTasks = activeTasks.slice(0, 5);
  const recentNotes = notes.slice(0, 5);
  const createdLabel = formatShortDate(workspace?.createdAt);

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-3">
        <button
          type="button"
          onClick={() => onSelectTab('tasks')}
          className="card-surface p-5 text-left transition-transform hover:-translate-y-0.5"
        >
          <div className="flex items-center gap-2 text-xs font-semibold text-charcoal-muted">
            <CheckSquare className="h-4 w-4 text-olive" strokeWidth={1.75} />
            <span>Open tasks</span>
          </div>
          <p className="mt-2.5 text-2xl font-bold text-charcoal">{openTasks.length}</p>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('tasks')}
          className="card-surface p-5 text-left transition-transform hover:-translate-y-0.5"
        >
          <div className="flex items-center gap-2 text-xs font-semibold text-charcoal-muted">
            <UserCheck className="h-4 w-4 text-olive" strokeWidth={1.75} />
            <span>Assigned to you</span>
          </div>
          <p className="mt-2.5 text-2xl font-bold text-charcoal">{assignedToMe.length}</p>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('members')}
          className="card-surface p-5 text-left transition-transform hover:-translate-y-0.5"
        >
          <div className="flex items-center gap-2 text-xs font-semibold text-charcoal-muted">
            <Users className="h-4 w-4 text-olive" strokeWidth={1.75} />
            <span>Members</span>
          </div>
          <p className="mt-2.5 text-2xl font-bold text-charcoal">{members.length}</p>
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="card-surface p-5">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-bold text-charcoal">
              <CheckSquare className="h-4 w-4 text-olive" strokeWidth={1.75} />
              <span>Recently updated tasks</span>
            </h2>
            <button
              type="button"
              onClick={() => onSelectTab('tasks')}
              className="text-xs font-semibold text-olive hover:underline"
            >
              View all
            </button>
          </div>
          {recentTasks.length === 0 ? (
            <p className="mt-3 text-xs text-charcoal-muted">No shared tasks yet.</p>
          ) : (
            <ul className="mt-3 divide-y divide-dashed divide-border text-xs">
              {recentTasks.map((t) => (
                <li key={t.id} className="flex items-center justify-between gap-2 py-2.5">
                  <span
                    className={`truncate font-medium ${
                      t.status === 'done' ? 'text-charcoal-muted line-through' : 'text-charcoal'
                    }`}
                  >
                    {t.title}
                  </span>
                  <span className="shrink-0 rounded-lg bg-sand px-2 py-0.5 text-[11px] font-medium text-charcoal-muted">
                    {t.status}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="card-surface p-5">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-bold text-charcoal">
              <StickyNote className="h-4 w-4 text-olive" strokeWidth={1.75} />
              <span>Recently updated notes</span>
            </h2>
            <button
              type="button"
              onClick={() => onSelectTab('notes')}
              className="text-xs font-semibold text-olive hover:underline"
            >
              View all
            </button>
          </div>
          {recentNotes.length === 0 ? (
            <p className="mt-3 text-xs text-charcoal-muted">No shared notes yet.</p>
          ) : (
            <ul className="mt-3 divide-y divide-dashed divide-border text-xs">
              {recentNotes.map((n) => (
                <li key={n.id} className="flex items-center justify-between gap-2 py-2.5">
                  <span className="truncate font-medium text-charcoal">
                    {extractNoteFields(n).title}
                  </span>
                  {n.isPinned ? (
                    <span className="shrink-0 rounded-lg bg-olive/15 px-2 py-0.5 text-[10px] font-semibold text-olive-hover">
                      pinned
                    </span>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="card-surface px-5 py-3.5 text-xs text-charcoal-muted">
        Your role: <span className="font-semibold text-charcoal">{isOwner ? 'owner' : 'member'}</span>
        {createdLabel ? ` · Created ${createdLabel}` : ''}
      </div>
    </div>
  );
}
