import { useEffect, useState } from 'react';
import { UserPlus } from 'lucide-react';
import { useNavigate, useOutletContext, useParams } from 'react-router-dom';
import { ErrorState } from '../components/common/ErrorState';
import { LoadingState } from '../components/common/LoadingState';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { joinWorkspaceWithInvite, previewInviteToken } from '../services/inviteService';

export function JoinWorkspacePage() {
  const { inviteCode } = useParams();
  const navigate = useNavigate();
  const outletContext = useOutletContext();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [tokenInput, setTokenInput] = useState(inviteCode || '');
  const [preview, setPreview] = useState(null);
  const [checking, setChecking] = useState(Boolean(inviteCode));
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!inviteCode) {
      setPreview(null);
      setChecking(false);
      return;
    }

    let cancelled = false;
    setTokenInput(inviteCode);
    setChecking(true);
    setError(null);

    previewInviteToken(inviteCode)
      .then((info) => {
        if (!cancelled) {
          setPreview(info);
          setChecking(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setPreview(null);
          setError(err?.message || 'Invite is invalid or expired.');
          setChecking(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [inviteCode]);

  const handleJoin = async (e) => {
    e?.preventDefault();
    if (!tokenInput.trim()) {
      setError('Paste an invite link or code first.');
      return;
    }

    setJoining(true);
    setError(null);
    try {
      const result = await joinWorkspaceWithInvite(tokenInput, user);
      outletContext?.refreshWorkspaces?.();
      showToast(result.alreadyMember ? 'Already a member.' : 'Joined workspace.');
      navigate(`/workspaces/${result.workspaceId}`, { replace: true });
    } catch (err) {
      setError(err?.message || 'Could not join workspace.');
      setJoining(false);
    }
  };

  return (
    <section className="mx-auto max-w-3xl space-y-5">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-charcoal">Join Workspace</h1>
        <p className="mt-1 text-sm text-charcoal-muted">
          Accept a workspace invite link or code shared by a workspace owner.
        </p>
      </header>

      {checking ? <LoadingState label="Checking invite..." /> : null}

      {error ? <ErrorState title="Invite check failed" message={error} /> : null}

      {!checking ? (
        <form
          onSubmit={handleJoin}
          className="card-surface space-y-4 p-6"
        >
          {preview ? (
            <div className="rounded-xl bg-olive-soft p-3.5 text-xs font-medium text-olive-hover">
              Valid invite found · Remaining uses:{' '}
              {(preview.invite.maxUses ?? 0) - (preview.invite.useCount ?? 0)}
            </div>
          ) : null}

          <div>
            <label htmlFor="invite-input" className="block text-xs font-semibold text-charcoal-muted">
              Invite link or code
            </label>
            <input
              id="invite-input"
              type="text"
              value={tokenInput}
              onChange={(e) => setTokenInput(e.target.value)}
              placeholder="Paste invite URL or <workspaceId>.<code>..."
              className="input-pill mt-1.5 w-full px-3.5 py-2 text-sm text-charcoal placeholder:text-charcoal-muted/70"
            />
          </div>

          <button
            type="submit"
            disabled={joining || (Boolean(inviteCode) && !preview)}
            className="btn-primary inline-flex items-center gap-1.5 px-5 py-2.5 text-sm disabled:opacity-60"
          >
            <UserPlus className="h-4 w-4" strokeWidth={2} />
            <span>{joining ? 'Joining...' : 'Join workspace'}</span>
          </button>
        </form>
      ) : null}
    </section>
  );
}
