import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db } from './firebase';
import {
  formatInviteToken,
  generateInviteSecret,
  hashInviteSecret,
  parseInviteInput,
} from '../utils/inviteCode';
import { memberSnapshotFromUser } from './workspaceService';

export async function createWorkspaceInvite(
  workspaceId,
  creatorUid,
  { maxUses = 10, expiresInDays = 7 } = {}
) {
  if (!db || !workspaceId || !creatorUid) {
    throw new Error('Workspace and creator identifiers are required.');
  }

  const boundedMaxUses = Math.min(50, Math.max(1, Number(maxUses) || 10));
  const boundedDays = Math.min(30, Math.max(1, Number(expiresInDays) || 7));

  const secret = generateInviteSecret(24);
  const codeHash = await hashInviteSecret(secret);
  const expiresAt = Timestamp.fromDate(
    new Date(Date.now() + boundedDays * 24 * 60 * 60 * 1000)
  );

  await setDoc(doc(db, 'workspaces', workspaceId, 'invites', codeHash), {
    codeHash,
    createdBy: creatorUid,
    expiresAt,
    maxUses: boundedMaxUses,
    useCount: 0,
    revoked: false,
    createdAt: serverTimestamp(),
  });

  return {
    inviteId: codeHash,
    secret,
    token: formatInviteToken(workspaceId, secret),
    expiresAt: expiresAt.toDate(),
    maxUses: boundedMaxUses,
  };
}

export function subscribeToWorkspaceInvites(workspaceId, { onData, onError }) {
  if (!db || !workspaceId) {
    onData([]);
    return () => {};
  }

  const q = query(
    collection(db, 'workspaces', workspaceId, 'invites'),
    orderBy('createdAt', 'desc'),
    limit(25)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const invites = snapshot.docs.map((d) => ({
        id: d.id,
        ...d.data(),
      }));
      onData(invites);
    },
    (err) => {
      onError?.(err);
    }
  );
}

export async function revokeWorkspaceInvite(workspaceId, inviteId) {
  if (!db || !workspaceId || !inviteId) {
    throw new Error('Workspace and invite identifiers are required.');
  }
  await updateDoc(doc(db, 'workspaces', workspaceId, 'invites', inviteId), {
    revoked: true,
  });
}

export async function deleteWorkspaceInvite(workspaceId, inviteId) {
  if (!db || !workspaceId || !inviteId) {
    throw new Error('Workspace and invite identifiers are required.');
  }
  await deleteDoc(doc(db, 'workspaces', workspaceId, 'invites', inviteId));
}

export async function previewInviteToken(rawInput) {
  if (!db) {
    throw new Error('Firestore is not initialized.');
  }
  const parsed = parseInviteInput(rawInput);
  if (!parsed) {
    throw new Error('Invalid invite link or code format.');
  }

  const inviteId = await hashInviteSecret(parsed.secret);
  const inviteSnap = await getDoc(
    doc(db, 'workspaces', parsed.workspaceId, 'invites', inviteId)
  );

  if (!inviteSnap.exists()) {
    throw new Error('Invite not found or invalid code.');
  }

  const invite = inviteSnap.data();
  if (invite.revoked) {
    throw new Error('This invite has been revoked.');
  }
  if (invite.expiresAt?.toMillis() <= Date.now()) {
    throw new Error('This invite has expired.');
  }
  if ((invite.useCount ?? 0) >= (invite.maxUses ?? 0)) {
    throw new Error('This invite has reached its usage limit.');
  }

  return {
    workspaceId: parsed.workspaceId,
    inviteId,
    invite,
  };
}

export async function joinWorkspaceWithInvite(rawInput, user) {
  if (!db || !user?.uid) {
    throw new Error('You must be signed in to join a workspace.');
  }

  const parsed = parseInviteInput(rawInput);
  if (!parsed) {
    throw new Error('Invalid invite link or code format.');
  }

  const inviteId = await hashInviteSecret(parsed.secret);
  const { workspaceId } = parsed;

  const inviteRef = doc(db, 'workspaces', workspaceId, 'invites', inviteId);
  const memberRef = doc(db, 'workspaces', workspaceId, 'members', user.uid);
  const memberProfile = memberSnapshotFromUser(user);

  return runTransaction(db, async (tx) => {
    const memberSnap = await tx.get(memberRef);
    if (memberSnap.exists()) {
      return { workspaceId, alreadyMember: true };
    }

    const inviteSnap = await tx.get(inviteRef);
    if (!inviteSnap.exists()) {
      throw new Error('Invite not found or invalid code.');
    }

    const invite = inviteSnap.data();
    if (invite.revoked) {
      throw new Error('This invite has been revoked.');
    }
    if (invite.expiresAt?.toMillis() <= Date.now()) {
      throw new Error('This invite has expired.');
    }
    if ((invite.useCount ?? 0) >= (invite.maxUses ?? 0)) {
      throw new Error('This invite has reached its usage limit.');
    }

    tx.update(inviteRef, {
      useCount: (invite.useCount ?? 0) + 1,
    });

    tx.set(memberRef, {
      ...memberProfile,
      role: 'member',
      inviteId,
      joinedAt: serverTimestamp(),
    });

    return { workspaceId, alreadyMember: false };
  });
}
