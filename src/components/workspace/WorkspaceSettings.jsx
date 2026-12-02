import { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { validateWorkspaceName } from '../../utils/validation';
import { ConfirmDialog } from '../common/ConfirmDialog';

export function WorkspaceSettings({ workspace, onRename, onDelete }) {
  const [name, setName] = useState(workspace?.name || '');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    setName(workspace?.name || '');
  }, [workspace?.name]);

  const handleRename = async (e) => {
    e.preventDefault();
    const check = validateWorkspaceName(name);
    if (!check.valid) {
      setError(check.error);
      return;
    }

    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const changed = await onRename(check.name);
      setMessage(changed ? 'Workspace renamed.' : 'No changes to save.');
    } catch (err) {
      setError(err?.message || 'Could not rename workspace.');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    setDeleting(true);
    setError(null);
    try {
      await onDelete();
    } catch (err) {
      setError(err?.message || 'Could not delete workspace.');
      setDeleting(false);
      setConfirmDelete(false);
    }
  };

  return (
    <div className="space-y-5">
      <form
        onSubmit={handleRename}
        className="card-surface space-y-3.5 p-5"
      >
        <h2 className="text-sm font-bold text-charcoal">Workspace name</h2>
        <div className="flex flex-col gap-2.5 sm:flex-row">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            aria-label="Workspace name"
            className="input-pill flex-1 px-3.5 py-2 text-sm text-charcoal"
          />
          <button
            type="submit"
            disabled={saving}
            className="btn-primary px-5 py-2 text-xs disabled:opacity-60"
          >
            {saving ? 'Saving...' : 'Save name'}
          </button>
        </div>
        {message ? <p className="text-xs font-medium text-olive-hover">{message}</p> : null}
        {error ? <p className="text-xs font-medium text-error-dark">{error}</p> : null}
      </form>

      <div className="rounded-2xl bg-error-soft p-5">
        <h2 className="text-sm font-bold text-error-dark">Delete workspace</h2>
        <p className="mt-1 text-xs text-error-dark/90">
          This permanently removes all shared tasks, shared notes, invites, member records, and
          the workspace itself. This cannot be undone.
        </p>
        <button
          type="button"
          onClick={() => setConfirmDelete(true)}
          disabled={deleting}
          className="mt-3.5 inline-flex items-center gap-1.5 rounded-full bg-error-main px-4 py-2 text-xs font-semibold text-white transition-all hover:bg-error-dark hover:shadow-[0_8px_16px_0_rgba(255,86,48,0.24)] disabled:opacity-60"
        >
          <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
          <span>{deleting ? 'Deleting...' : 'Delete workspace'}</span>
        </button>
      </div>

      <ConfirmDialog
        isOpen={confirmDelete}
        title="Delete this workspace?"
        description={`"${workspace?.name}" and all its membership/invite records will be permanently deleted.`}
        confirmLabel="Delete workspace"
        destructive
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmDelete(false)}
      />
    </div>
  );
}
