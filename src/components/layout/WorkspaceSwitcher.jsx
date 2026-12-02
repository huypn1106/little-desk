import { useState } from 'react';
import { FolderKanban, Plus, UserPlus, X } from 'lucide-react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useToast } from '../../hooks/useToast';
import { validateWorkspaceName } from '../../utils/validation';

export function WorkspaceSwitcher({
  workspaces = [],
  onCreateWorkspace,
  onNavigate,
}) {
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const navigate = useNavigate();
  const { showToast } = useToast();

  const handleSubmit = async (e) => {
    e.preventDefault();
    const check = validateWorkspaceName(name);
    if (!check.valid) {
      setError(check.error);
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const workspaceId = await onCreateWorkspace(check.name);
      setName('');
      setCreating(false);
      onNavigate?.();
      showToast(`Created "${check.name}".`);
      navigate(`/workspaces/${workspaceId}`);
    } catch (err) {
      setError(err?.message || 'Could not create workspace.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mt-7">
      <div className="flex items-center justify-between px-3">
        <span className="text-[11px] font-bold tracking-wider text-charcoal-muted uppercase">
          Workspaces
        </span>
        <div className="flex items-center gap-1">
          <NavLink
            to="/join"
            onClick={onNavigate}
            title="Join a workspace"
            aria-label="Join workspace"
            className="rounded-full p-1 text-charcoal-muted hover:bg-sand hover:text-charcoal"
          >
            <UserPlus className="h-3.5 w-3.5" strokeWidth={1.75} />
          </NavLink>
          {onCreateWorkspace ? (
            <button
              type="button"
              onClick={() => {
                setCreating((prev) => !prev);
                setError(null);
              }}
              title="New workspace"
              aria-label={creating ? 'Cancel new workspace' : 'New workspace'}
              className="rounded-full p-1 text-charcoal-muted hover:bg-sand hover:text-charcoal"
            >
              {creating ? (
                <X className="h-3.5 w-3.5" strokeWidth={1.75} />
              ) : (
                <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
              )}
            </button>
          ) : null}
        </div>
      </div>

      {creating ? (
        <form onSubmit={handleSubmit} className="mt-2 space-y-2 px-2">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Workspace name..."
            aria-label="New workspace name"
            autoFocus
            className="input-pill w-full px-3 py-1.5 text-xs text-charcoal placeholder:text-charcoal-muted/70"
          />
          {error ? <p className="text-[11px] text-error-dark">{error}</p> : null}
          <div className="flex justify-end gap-1.5">
            <button
              type="button"
              onClick={() => {
                setCreating(false);
                setError(null);
              }}
              className="btn-outlined px-2.5 py-1 text-[11px]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="btn-primary px-3 py-1 text-[11px] disabled:opacity-60"
            >
              {submitting ? 'Creating...' : 'Create'}
            </button>
          </div>
        </form>
      ) : null}

      <div className="mt-2 space-y-0.5">
        {workspaces.length === 0 ? (
          <p className="px-3 py-1.5 text-xs text-charcoal-muted">
            No shared workspaces yet
          </p>
        ) : (
          workspaces.map((ws) => (
            <NavLink
              key={ws.id}
              to={`/workspaces/${ws.id}`}
              onClick={onNavigate}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors ${
                  isActive
                    ? 'bg-olive-soft font-semibold text-olive'
                    : 'font-medium text-charcoal-muted hover:bg-sand hover:text-charcoal'
                }`
              }
            >
              <FolderKanban className="h-4 w-4 shrink-0" strokeWidth={1.75} />
              <span className="truncate">{ws.name}</span>
            </NavLink>
          ))
        )}
      </div>
    </div>
  );
}
