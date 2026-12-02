import { TASK_PRIORITIES, TASK_STATUSES } from '../../utils/validation';

export function TaskFilters({
  status,
  priority,
  dueFilter,
  assigneeId = 'all',
  members = null,
  onStatusChange,
  onPriorityChange,
  onDueFilterChange,
  onAssigneeChange,
  showStatusFilter = true,
  showDueFilter = true,
}) {
  return (
    <div className="flex flex-wrap items-center gap-2 text-xs">
      {showStatusFilter ? (
        <label className="flex items-center gap-1.5 text-charcoal-muted">
          <span>Status</span>
          <select
            value={status}
            onChange={(e) => onStatusChange(e.target.value)}
            className="input-pill px-3 py-1.5 text-charcoal"
          >
            <option value="all">all</option>
            {TASK_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
      ) : null}

      <label className="flex items-center gap-1.5 text-charcoal-muted">
        <span>Priority</span>
        <select
          value={priority}
          onChange={(e) => onPriorityChange(e.target.value)}
          className="input-pill px-3 py-1.5 text-charcoal"
        >
          <option value="all">all</option>
          {TASK_PRIORITIES.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
      </label>

      {showDueFilter ? (
        <label className="flex items-center gap-1.5 text-charcoal-muted">
          <span>Due</span>
          <select
            value={dueFilter}
            onChange={(e) => onDueFilterChange(e.target.value)}
            className="input-pill px-3 py-1.5 text-charcoal"
          >
            <option value="all">all</option>
            <option value="today">today</option>
            <option value="upcoming">upcoming</option>
            <option value="overdue">overdue</option>
            <option value="nodate">no due date</option>
          </select>
        </label>
      ) : null}

      {members && onAssigneeChange ? (
        <label className="flex items-center gap-1.5 text-charcoal-muted">
          <span>Assignee</span>
          <select
            value={assigneeId}
            onChange={(e) => onAssigneeChange(e.target.value)}
            className="input-pill px-3 py-1.5 text-charcoal"
          >
            <option value="all">all</option>
            <option value="unassigned">unassigned</option>
            {members.map((m) => (
              <option key={m.uid} value={m.uid}>
                {m.displayName || 'Member'}
              </option>
            ))}
          </select>
        </label>
      ) : null}
    </div>
  );
}
