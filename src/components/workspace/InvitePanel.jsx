import { useState } from 'react';
import { Ban, Check, Copy, Link2, Trash2 } from 'lucide-react';
import { formatShortDate } from '../../utils/dateUtils';

export function InvitePanel({ invites, onCreateInvite, onRevokeInvite, onDeleteInvite }) {
  const [maxUses, setMaxUses] = useState(10);
  const [expiresInDays, setExpiresInDays] = useState(7);
  const [creating, setCreating] = useState(false);
  const [latestInvite, setLatestInvite] = useState(null);
  const [copiedKey, setCopiedKey] = useState(null);
  const [error, setError] = useState(null);

  const handleCreate = async (e) => {
    e.preventDefault();
    setCreating(true);
    setError(null);
    try {
      const result = await onCreateInvite({ maxUses, expiresInDays });
      setLatestInvite(result);
    } catch (err) {
      setError(err?.message || 'Could not create invite.');
    } finally {
      setCreating(false);
    }
  };

  const handleCopy = async (key, text) => {
    if (!navigator?.clipboard) return;
    await navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const shareUrl = latestInvite
    ? `${window.location.origin}/join/${latestInvite.token}`
    : '';

  return (
    <div className="space-y-4">
      <form
        onSubmit={handleCreate}
        className="card-surface space-y-3.5 p-5"
      >
        <div className="flex items-center gap-2">
          <Link2 className="h-4 w-4 text-olive" strokeWidth={1.75} />
          <h2 className="text-sm font-bold text-charcoal">Create invite link</h2>
        </div>
        <p className="text-xs text-charcoal-muted">
          Only a SHA-256 hash is stored in Firestore. Copy the invite link right after creation and
          send it manually to friends.
        </p>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <label className="flex items-center gap-1.5 text-charcoal-muted">
            <span>Max uses</span>
            <input
              type="number"
              min={1}
              max={50}
              value={maxUses}
              onChange={(e) => setMaxUses(Number(e.target.value))}
              className="input-pill w-20 px-3 py-1.5 text-charcoal"
            />
          </label>
          <label className="flex items-center gap-1.5 text-charcoal-muted">
            <span>Expires (days)</span>
            <input
              type="number"
              min={1}
              max={30}
              value={expiresInDays}
              onChange={(e) => setExpiresInDays(Number(e.target.value))}
              className="input-pill w-20 px-3 py-1.5 text-charcoal"
            />
          </label>
          <button
            type="submit"
            disabled={creating}
            className="btn-primary ml-auto px-4 py-2 text-xs disabled:opacity-60"
          >
            {creating ? 'Generating...' : 'Generate invite'}
          </button>
        </div>

        {error ? <p className="text-xs font-medium text-error-dark">{error}</p> : null}

        {latestInvite ? (
          <div className="mt-3 space-y-2 rounded-2xl bg-olive-soft p-3.5 text-xs">
            <p className="font-semibold text-olive-hover">
              Invite ready — copy it now (this raw code is shown once):
            </p>
            <div className="flex items-center justify-between gap-2 rounded-xl bg-paper px-3 py-2">
              <code className="truncate text-[11px] text-charcoal">{shareUrl}</code>
              <button
                type="button"
                onClick={() => handleCopy('url', shareUrl)}
                className="btn-outlined inline-flex shrink-0 items-center gap-1 px-2.5 py-1 text-[11px]"
              >
                {copiedKey === 'url' ? (
                  <>
                    <Check className="h-3 w-3 text-olive" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    <span>Copy link</span>
                  </>
                )}
              </button>
            </div>
            <div className="flex items-center justify-between gap-2 rounded-xl bg-paper px-3 py-2">
              <code className="truncate text-[11px] text-charcoal">{latestInvite.token}</code>
              <button
                type="button"
                onClick={() => handleCopy('token', latestInvite.token)}
                className="btn-outlined inline-flex shrink-0 items-center gap-1 px-2.5 py-1 text-[11px]"
              >
                {copiedKey === 'token' ? (
                  <>
                    <Check className="h-3 w-3 text-olive" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    <span>Copy code</span>
                  </>
                )}
              </button>
            </div>
          </div>
        ) : null}
      </form>

      {invites.length > 0 ? (
        <div className="card-surface p-5">
          <h3 className="text-sm font-bold text-charcoal">Issued invites</h3>
          <ul className="mt-2.5 divide-y divide-dashed divide-border text-xs">
            {invites.map((inv) => {
              const expired = inv.expiresAt?.toMillis?.() <= Date.now();
              const exhausted = (inv.useCount ?? 0) >= (inv.maxUses ?? 0);
              const status = inv.revoked
                ? 'revoked'
                : expired
                  ? 'expired'
                  : exhausted
                    ? 'used up'
                    : 'active';

              return (
                <li key={inv.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <code className="text-[11px] text-charcoal-muted">
                        #{inv.id.slice(0, 10)}
                      </code>
                      <span
                        className={`rounded-lg px-2 py-0.5 text-[10px] font-semibold ${
                          status === 'active'
                            ? 'bg-olive/15 text-olive-hover'
                            : 'bg-sand text-charcoal-muted'
                        }`}
                      >
                        {status}
                      </span>
                    </div>
                    <p className="mt-0.5 text-charcoal-muted">
                      Uses: {inv.useCount ?? 0}/{inv.maxUses ?? 0} · Expires{' '}
                      {formatShortDate(inv.expiresAt) || 'soon'}
                    </p>
                  </div>

                  <div className="flex items-center gap-1">
                    {!inv.revoked && !expired && !exhausted ? (
                      <button
                        type="button"
                        onClick={() => onRevokeInvite(inv.id)}
                        title="Revoke invite"
                        aria-label="Revoke invite"
                        className="rounded-full p-1.5 text-charcoal-muted hover:bg-sand hover:text-charcoal"
                      >
                        <Ban className="h-3.5 w-3.5" strokeWidth={1.75} />
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => onDeleteInvite(inv.id)}
                      title="Delete invite record"
                      aria-label="Delete invite record"
                      className="rounded-full p-1.5 text-charcoal-muted hover:bg-error-soft hover:text-error-dark"
                    >
                      <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
