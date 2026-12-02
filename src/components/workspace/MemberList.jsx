import { useState } from 'react';
import { LogOut, Trash2, UserPlus } from 'lucide-react';
import { ConfirmDialog } from '../common/ConfirmDialog';

export function MemberList({
  members,
  currentUid,
  isOwner,
  onAddMemberByUid,
  onRemoveMember,
  onLeaveWorkspace,
}) {
  const [targetUid, setTargetUid] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [confirmTarget, setConfirmTarget] = useState(null);
  const [confirmLeave, setConfirmLeave] = useState(false);

  const handleAddByUid = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await onAddMemberByUid(targetUid, displayName);
      setTargetUid('');
      setDisplayName('');
    } catch (err) {
      setError(err?.message || 'Could not add member.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmRemove = async () => {
    if (!confirmTarget) return;
    setError(null);
    try {
      await onRemoveMember(confirmTarget.uid);
    } catch (err) {
      setError(err?.message || 'Could not remove member.');
    } finally {
      setConfirmTarget(null);
    }
  };

  const handleConfirmLeave = async () => {
    setError(null);
    try {
      await onLeaveWorkspace();
    } catch (err) {
      setError(err?.message || 'Could not leave workspace.');
    } finally {
      setConfirmLeave(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="card-surface p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-charcoal">
            Members ({members.length})
          </h2>
          {!isOwner ? (
            <button
              type="button"
              onClick={() => setConfirmLeave(true)}
              className="btn-outlined inline-flex items-center gap-1.5 px-3 py-1.5 text-xs"
            >
              <LogOut className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Leave workspace</span>
            </button>
          ) : null}
        </div>

        <ul className="mt-3 divide-y divide-dashed divide-border">
          {members.map((member) => {
            const isSelf = member.uid === currentUid;
            return (
              <li key={member.uid} className="flex items-center justify-between gap-3 py-3">
                <div className="flex min-w-0 items-center gap-3">
                  {member.photoURL ? (
                    <img
                      src={member.photoURL}
                      alt={member.displayName || 'Member'}
                      referrerPolicy="no-referrer"
                      className="h-9 w-9 shrink-0 rounded-full object-cover"
                    />
                  ) : (
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-olive-soft text-xs font-bold text-olive-hover">
                      {(member.displayName || 'M').slice(0, 1).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-charcoal">
                      {member.displayName || 'Member'}
                      {isSelf ? (
                        <span className="ml-1.5 text-xs font-normal text-charcoal-muted">
                          (you)
                        </span>
                      ) : null}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <span
                    className={`rounded-lg px-2.5 py-0.5 text-[11px] font-semibold ${
                      member.role === 'owner'
                        ? 'bg-olive/15 text-olive-hover'
                        : 'bg-sand text-charcoal-muted'
                    }`}
                  >
                    {member.role}
                  </span>

                  {isOwner && member.role !== 'owner' ? (
                    <button
                      type="button"
                      onClick={() => setConfirmTarget(member)}
                      aria-label={`Remove ${member.displayName || 'member'}`}
                      className="rounded-full p-1.5 text-charcoal-muted hover:bg-error-soft hover:text-error-dark"
                    >
                      <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </button>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      {isOwner ? (
        <form
          onSubmit={handleAddByUid}
          className="card-surface space-y-3.5 p-5"
        >
          <div className="flex items-center gap-2">
            <UserPlus className="h-4 w-4 text-olive" strokeWidth={1.75} />
            <h3 className="text-sm font-bold text-charcoal">Add member directly by UID</h3>
          </div>
          <p className="text-xs text-charcoal-muted">
            Ask your friend to copy their Firebase UID from Settings and paste it here.
          </p>

          <div className="grid gap-2.5 sm:grid-cols-2">
            <input
              type="text"
              value={targetUid}
              onChange={(e) => setTargetUid(e.target.value)}
              placeholder="Friend's Firebase UID"
              aria-label="Friend Firebase UID"
              className="input-pill px-3.5 py-2 text-xs text-charcoal placeholder:text-charcoal-muted/70"
            />
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Display name (optional)"
              aria-label="Member display name"
              className="input-pill px-3.5 py-2 text-xs text-charcoal placeholder:text-charcoal-muted/70"
            />
          </div>

          {error ? <p className="text-xs font-medium text-error-dark">{error}</p> : null}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting || !targetUid.trim()}
              className="btn-primary px-4 py-2 text-xs disabled:opacity-60"
            >
              {submitting ? 'Adding...' : 'Add member'}
            </button>
          </div>
        </form>
      ) : null}

      <ConfirmDialog
        isOpen={Boolean(confirmTarget)}
        title="Remove member?"
        description={
          confirmTarget
            ? `${confirmTarget.displayName || 'This user'} will lose access to this workspace.`
            : undefined
        }
        confirmLabel="Remove"
        destructive
        onConfirm={handleConfirmRemove}
        onCancel={() => setConfirmTarget(null)}
      />

      <ConfirmDialog
        isOpen={confirmLeave}
        title="Leave workspace?"
        description="You will lose access to this workspace's shared tasks and notes."
        confirmLabel="Leave"
        destructive
        onConfirm={handleConfirmLeave}
        onCancel={() => setConfirmLeave(false)}
      />
    </div>
  );
}
