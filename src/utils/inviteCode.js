const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';

/**
 * Generates a cryptographically random invite secret using Web Crypto CSPRNG.
 */
export function generateInviteSecret(length = 24) {
  const bytes = new Uint8Array(length);
  globalThis.crypto.getRandomValues(bytes);
  let code = '';
  for (let i = 0; i < length; i += 1) {
    code += ALPHABET[bytes[i] % ALPHABET.length];
  }
  return code;
}

/**
 * Computes lowercase hex SHA-256 hash of an invite secret.
 * Used as the Firestore invite document ID so non-members cannot list active codes.
 */
export async function hashInviteSecret(secret) {
  const clean = typeof secret === 'string' ? secret.trim() : '';
  const data = new TextEncoder().encode(clean);
  const digest = await globalThis.crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function formatInviteToken(workspaceId, secret) {
  return `${workspaceId}.${secret}`;
}

/**
 * Parses either a full `/join/...` URL or a `<workspaceId>.<secret>` token.
 */
export function parseInviteInput(rawInput) {
  const trimmed = typeof rawInput === 'string' ? rawInput.trim() : '';
  if (!trimmed) return null;

  let candidate = trimmed;
  if (trimmed.includes('/join/')) {
    const afterJoin = trimmed.split('/join/')[1] || '';
    candidate = afterJoin.split(/[?#]/)[0];
  }

  const dotIndex = candidate.indexOf('.');
  if (dotIndex <= 0 || dotIndex === candidate.length - 1) {
    return null;
  }

  const workspaceId = candidate.slice(0, dotIndex).trim();
  const secret = candidate.slice(dotIndex + 1).trim();
  if (!workspaceId || !secret || workspaceId.includes('/') || secret.includes('/')) {
    return null;
  }

  return { workspaceId, secret };
}
