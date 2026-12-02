import { describe, expect, it } from 'vitest';
import {
  formatInviteToken,
  generateInviteSecret,
  hashInviteSecret,
  parseInviteInput,
} from '../src/utils/inviteCode';
import { validateWorkspaceName } from '../src/utils/validation';

describe('inviteCode utilities', () => {
  it('generates random secrets and deterministic SHA-256 hex hashes', async () => {
    const a = generateInviteSecret(24);
    const b = generateInviteSecret(24);
    expect(a).toHaveLength(24);
    expect(b).toHaveLength(24);
    expect(a).not.toBe(b);

    const hashA1 = await hashInviteSecret(a);
    const hashA2 = await hashInviteSecret(a);
    expect(hashA1).toHaveLength(64);
    expect(hashA1).toBe(hashA2);
  });

  it('parses both full join URLs and raw workspace.secret tokens', () => {
    const token = formatInviteToken('ws123', 'AbCdEf123456');
    expect(parseInviteInput(token)).toEqual({
      workspaceId: 'ws123',
      secret: 'AbCdEf123456',
    });
    expect(parseInviteInput(`https://dear-someday.web.app/join/${token}?foo=1`)).toEqual({
      workspaceId: 'ws123',
      secret: 'AbCdEf123456',
    });
    expect(parseInviteInput('invalid-without-dot')).toBeNull();
    expect(parseInviteInput('ws/bad.secret')).toBeNull();
  });
});

describe('workspace validation', () => {
  it('rejects empty names and trims valid names', () => {
    expect(validateWorkspaceName('   ').valid).toBe(false);
    expect(validateWorkspaceName('a'.repeat(81)).valid).toBe(false);
    expect(validateWorkspaceName('  Studio Desk  ')).toEqual({
      valid: true,
      name: 'Studio Desk',
    });
  });
});
