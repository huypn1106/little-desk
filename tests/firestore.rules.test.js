import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
} from '@firebase/rules-unit-testing';
import firebase from 'firebase/compat/app';

let testEnv;

const serverTimestamp = () => firebase.firestore.FieldValue.serverTimestamp();

function validProfilePayload(overrides = {}) {
  return {
    displayName: 'Huy',
    email: 'huy@example.com',
    photoURL: null,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    ...overrides,
  };
}

function validPersonalTaskPayload(uid = 'user-1', overrides = {}) {
  return {
    title: 'Write milestone 2 tests',
    description: '',
    status: 'todo',
    priority: 'normal',
    dueDate: null,
    ownerId: uid,
    assigneeId: uid,
    createdBy: uid,
    workspaceId: null,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    ...overrides,
  };
}

function validPersonalNotePayload(uid = 'user-1', overrides = {}) {
  return {
    content: 'A quiet thought for my desk.',
    ownerId: uid,
    workspaceId: null,
    visibility: 'personal',
    isPinned: false,
    isArchived: false,
    createdBy: uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    ...overrides,
  };
}

beforeAll(async () => {
  testEnv = await initializeTestEnvironment({
    projectId: 'demo-dear-someday',
    firestore: {
      rules: readFileSync(resolve(process.cwd(), 'firestore.rules'), 'utf8'),
      host: '127.0.0.1',
      port: 8080,
    },
  });
});

beforeEach(async () => {
  await testEnv.clearFirestore();
});

afterAll(async () => {
  await testEnv.cleanup();
});

describe('Security Rules — users/{uid}', () => {
  it('denies unauthenticated reads and writes across collections', async () => {
    const db = testEnv.unauthenticatedContext().firestore();
    await assertFails(db.collection('users').doc('user-1').get());
    await assertFails(db.collection('users').doc('user-1').set(validProfilePayload()));
    await assertFails(db.collection('tasks').doc('t1').get());
    await assertFails(db.collection('tasks').doc('t1').set(validPersonalTaskPayload()));
  });

  it('allows an authenticated user to create, read, and update their own profile', async () => {
    const db = testEnv.authenticatedContext('user-1').firestore();
    const ref = db.collection('users').doc('user-1');

    await assertSucceeds(ref.set(validProfilePayload()));
    await assertSucceeds(ref.get());
    await assertSucceeds(
      ref.update({
        displayName: 'Huy Updated',
        photoURL: 'https://example.com/avatar.png',
        updatedAt: serverTimestamp(),
      })
    );
  });

  it('denies listing users or accessing another user profile', async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await ctx.firestore().collection('users').doc('user-1').set(validProfilePayload());
    });

    const user2Db = testEnv.authenticatedContext('user-2').firestore();
    await assertFails(user2Db.collection('users').get());
    await assertFails(user2Db.collection('users').doc('user-1').get());
    await assertFails(user2Db.collection('users').doc('user-1').set(validProfilePayload()));
    await assertFails(
      user2Db.collection('users').doc('user-1').update({
        displayName: 'Hijacked',
        updatedAt: serverTimestamp(),
      })
    );
    await assertFails(user2Db.collection('users').doc('user-1').delete());
  });

  it('rejects unknown fields, immutable createdAt edits, and profile deletion', async () => {
    const db = testEnv.authenticatedContext('user-1').firestore();
    const ref = db.collection('users').doc('user-1');

    await assertFails(ref.set(validProfilePayload({ role: 'admin' })));
    await assertSucceeds(ref.set(validProfilePayload()));

    await assertFails(
      ref.update({
        createdAt: firebase.firestore.Timestamp.fromMillis(1000),
        updatedAt: serverTimestamp(),
      })
    );
    await assertFails(
      ref.update({
        extraField: true,
        updatedAt: serverTimestamp(),
      })
    );
    await assertFails(ref.delete());
  });
});

describe('Milestone 2 Security Rules — personal tasks', () => {
  it('allows a user to create, query, read, update, and delete their own personal task', async () => {
    const db = testEnv.authenticatedContext('user-1').firestore();
    const ref = db.collection('tasks').doc('t1');

    await assertSucceeds(ref.set(validPersonalTaskPayload('user-1')));
    await assertSucceeds(ref.get());
    await assertSucceeds(
      db
        .collection('tasks')
        .where('ownerId', '==', 'user-1')
        .where('workspaceId', '==', null)
        .get()
    );
    await assertSucceeds(
      ref.update({
        status: 'review',
        progress: 80,
        priority: 'high',
        updatedAt: serverTimestamp(),
      })
    );
    await assertSucceeds(
      ref.update({
        status: 'done',
        progress: 100,
        isArchived: true,
        updatedAt: serverTimestamp(),
      })
    );
    await assertSucceeds(
      ref.update({
        isArchived: false,
        updatedAt: serverTimestamp(),
      })
    );
    await assertSucceeds(ref.delete());
  });

  it('denies cross-user reads, queries, updates, and deletes on personal tasks', async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await ctx.firestore().collection('tasks').doc('t1').set(validPersonalTaskPayload('user-1'));
    });

    const user2Db = testEnv.authenticatedContext('user-2').firestore();
    await assertFails(user2Db.collection('tasks').doc('t1').get());
    await assertFails(user2Db.collection('tasks').get());
    await assertFails(
      user2Db
        .collection('tasks')
        .where('ownerId', '==', 'user-1')
        .where('workspaceId', '==', null)
        .get()
    );
    await assertFails(
      user2Db.collection('tasks').doc('t1').update({
        title: 'Tampered',
        updatedAt: serverTimestamp(),
      })
    );
    await assertFails(user2Db.collection('tasks').doc('t1').delete());
  });

  it('validates task fields, enums, whitespace titles, and immutable ownership/scope fields', async () => {
    const db = testEnv.authenticatedContext('user-1').firestore();

    await assertFails(
      db.collection('tasks').doc('bad-empty').set(validPersonalTaskPayload('user-1', { title: '   ' }))
    );
    await assertFails(
      db
        .collection('tasks')
        .doc('bad-status')
        .set(validPersonalTaskPayload('user-1', { status: 'archived' }))
    );
    await assertFails(
      db
        .collection('tasks')
        .doc('bad-progress-high')
        .set(validPersonalTaskPayload('user-1', { progress: 120 }))
    );
    await assertFails(
      db
        .collection('tasks')
        .doc('bad-progress-str')
        .set(validPersonalTaskPayload('user-1', { progress: '50' }))
    );
    await assertFails(
      db
        .collection('tasks')
        .doc('bad-archived-str')
        .set(validPersonalTaskPayload('user-1', { isArchived: 'true' }))
    );
    await assertFails(
      db
        .collection('tasks')
        .doc('bad-priority')
        .set(validPersonalTaskPayload('user-1', { priority: 'urgent' }))
    );
    await assertFails(
      db
        .collection('tasks')
        .doc('bad-owner')
        .set(validPersonalTaskPayload('user-1', { ownerId: 'user-2' }))
    );
    await assertFails(
      db
        .collection('tasks')
        .doc('bad-scope')
        .set(validPersonalTaskPayload('user-1', { workspaceId: 'ws-1' }))
    );
    await assertFails(
      db
        .collection('tasks')
        .doc('bad-extra')
        .set(validPersonalTaskPayload('user-1', { unknownField: 123 }))
    );

    const ref = db.collection('tasks').doc('t-immutable');
    await assertSucceeds(ref.set(validPersonalTaskPayload('user-1')));
    await assertFails(
      ref.update({
        workspaceId: 'ws-1',
        updatedAt: serverTimestamp(),
      })
    );
    await assertFails(
      ref.update({
        ownerId: 'user-2',
        updatedAt: serverTimestamp(),
      })
    );
    await assertFails(
      ref.update({
        createdBy: 'user-2',
        updatedAt: serverTimestamp(),
      })
    );
    await assertFails(
      ref.update({
        createdAt: firebase.firestore.Timestamp.fromMillis(1000),
        updatedAt: serverTimestamp(),
      })
    );
  });

  it('keeps unimplemented collections denied for authenticated users', async () => {
    const db = testEnv.authenticatedContext('user-1').firestore();
    await assertFails(db.collection('workspaces').doc('w1').get());
  });
});

describe('Milestone 3 Security Rules — personal notes', () => {
  it('allows a user to create, query, read, pin/archive, update, and delete their own note', async () => {
    const db = testEnv.authenticatedContext('user-1').firestore();
    const ref = db.collection('notes').doc('n1');

    await assertSucceeds(ref.set(validPersonalNotePayload('user-1')));
    await assertSucceeds(ref.get());
    await assertSucceeds(
      db
        .collection('notes')
        .where('ownerId', '==', 'user-1')
        .where('workspaceId', '==', null)
        .where('isArchived', '==', false)
        .get()
    );
    await assertSucceeds(
      ref.update({
        title: 'Updated title',
        description: 'Optional details',
        content: 'Updated title\nOptional details',
        isPinned: true,
        updatedAt: serverTimestamp(),
      })
    );
    await assertSucceeds(
      ref.update({
        isArchived: true,
        isPinned: false,
        updatedAt: serverTimestamp(),
      })
    );
    await assertSucceeds(ref.delete());
  });

  it('supports notes with title and optional description while keeping legacy content-only notes working', async () => {
    const db = testEnv.authenticatedContext('user-1').firestore();

    // Note with explicit title + empty description
    const titledRef = db.collection('notes').doc('n-titled');
    await assertSucceeds(
      titledRef.set(
        validPersonalNotePayload('user-1', {
          title: 'Just a title',
          description: '',
          content: 'Just a title',
        })
      )
    );
    await assertSucceeds(
      titledRef.update({
        title: 'Edited title',
        description: 'Added description',
        content: 'Edited title\nAdded description',
        updatedAt: serverTimestamp(),
      })
    );

    // Legacy note without title/description fields can still be pinned/archived
    const legacyRef = db.collection('notes').doc('n-legacy');
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await ctx.firestore().collection('notes').doc('n-legacy').set(validPersonalNotePayload('user-1'));
    });
    await assertSucceeds(
      legacyRef.update({
        isPinned: true,
        updatedAt: serverTimestamp(),
      })
    );

    // Rejects empty/whitespace or oversized title
    await assertFails(
      db
        .collection('notes')
        .doc('bad-title-empty')
        .set(validPersonalNotePayload('user-1', { title: '   ', description: 'Body' }))
    );
    await assertFails(
      db
        .collection('notes')
        .doc('bad-title-long')
        .set(validPersonalNotePayload('user-1', { title: 'a'.repeat(241), description: '' }))
    );
  });

  it('denies cross-user reads, queries, updates, and deletes on personal notes', async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await ctx.firestore().collection('notes').doc('n1').set(validPersonalNotePayload('user-1'));
    });

    const user2Db = testEnv.authenticatedContext('user-2').firestore();
    await assertFails(user2Db.collection('notes').doc('n1').get());
    await assertFails(user2Db.collection('notes').get());
    await assertFails(
      user2Db
        .collection('notes')
        .where('ownerId', '==', 'user-1')
        .where('workspaceId', '==', null)
        .where('isArchived', '==', false)
        .get()
    );
    await assertFails(
      user2Db.collection('notes').doc('n1').update({
        content: 'Hijacked',
        updatedAt: serverTimestamp(),
      })
    );
    await assertFails(user2Db.collection('notes').doc('n1').delete());
  });

  it('validates note fields, booleans, whitespace content, and immutable scope/ownership fields', async () => {
    const db = testEnv.authenticatedContext('user-1').firestore();

    await assertFails(
      db.collection('notes').doc('bad-empty').set(validPersonalNotePayload('user-1', { content: '   ' }))
    );
    await assertFails(
      db
        .collection('notes')
        .doc('bad-pin')
        .set(validPersonalNotePayload('user-1', { isPinned: 'true' }))
    );
    await assertFails(
      db
        .collection('notes')
        .doc('bad-vis')
        .set(validPersonalNotePayload('user-1', { visibility: 'shared' }))
    );
    await assertFails(
      db
        .collection('notes')
        .doc('bad-ws')
        .set(validPersonalNotePayload('user-1', { workspaceId: 'ws-1' }))
    );
    await assertFails(
      db
        .collection('notes')
        .doc('bad-extra')
        .set(validPersonalNotePayload('user-1', { tag: 'extra' }))
    );

    const ref = db.collection('notes').doc('n-immutable');
    await assertSucceeds(ref.set(validPersonalNotePayload('user-1')));
    await assertFails(
      ref.update({
        visibility: 'shared',
        updatedAt: serverTimestamp(),
      })
    );
    await assertFails(
      ref.update({
        workspaceId: 'ws-1',
        updatedAt: serverTimestamp(),
      })
    );
    await assertFails(
      ref.update({
        ownerId: 'user-2',
        updatedAt: serverTimestamp(),
      })
    );
    await assertFails(
      ref.update({
        createdBy: 'user-2',
        updatedAt: serverTimestamp(),
      })
    );
    await assertFails(
      ref.update({
        createdAt: firebase.firestore.Timestamp.fromMillis(1000),
        updatedAt: serverTimestamp(),
      })
    );
  });
});

describe('Milestone 4 Security Rules — workspaces, members & invites', () => {
  const hash64 = (ch) => ch.repeat(64);
  const futureTimestamp = () =>
    firebase.firestore.Timestamp.fromMillis(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const pastTimestamp = () =>
    firebase.firestore.Timestamp.fromMillis(Date.now() - 60 * 1000);

  async function createWorkspaceAsOwner(db, wsId, ownerUid, name = 'Team Desk') {
    const batch = db.batch();
    batch.set(db.collection('workspaces').doc(wsId), {
      name,
      ownerId: ownerUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(db.collection('workspaces').doc(wsId).collection('members').doc(ownerUid), {
      uid: ownerUid,
      displayName: `User ${ownerUid}`,
      photoURL: null,
      role: 'owner',
      joinedAt: serverTimestamp(),
    });
    await batch.commit();
  }

  it('requires atomic owner membership on workspace creation and blocks non-members', async () => {
    const ownerDb = testEnv.authenticatedContext('owner-1').firestore();
    const outsiderDb = testEnv.authenticatedContext('outsider-1').firestore();

    // Workspace without owner membership doc fails
    await assertFails(
      ownerDb.collection('workspaces').doc('ws-no-member').set({
        name: 'Broken',
        ownerId: 'owner-1',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );

    await assertSucceeds(createWorkspaceAsOwner(ownerDb, 'ws-1', 'owner-1'));
    await assertSucceeds(ownerDb.collection('workspaces').doc('ws-1').get());
    await assertSucceeds(ownerDb.collection('workspaces').doc('ws-1').collection('members').get());

    // Outsider cannot read workspace, member list, or forge owner membership
    await assertFails(outsiderDb.collection('workspaces').doc('ws-1').get());
    await assertFails(outsiderDb.collection('workspaces').doc('ws-1').collection('members').get());
    await assertFails(
      outsiderDb
        .collection('workspaces')
        .doc('ws-1')
        .collection('members')
        .doc('outsider-1')
        .set({
          uid: 'outsider-1',
          displayName: 'Attacker',
          photoURL: null,
          role: 'owner',
          joinedAt: serverTimestamp(),
        })
    );

    // Collection group query works only for caller's own uid
    await assertSucceeds(ownerDb.collectionGroup('members').where('uid', '==', 'owner-1').get());
    await assertFails(outsiderDb.collectionGroup('members').where('uid', '==', 'owner-1').get());
  });

  it('supports owner rename, UID member fallback, member leave, and workspace deletion', async () => {
    const ownerDb = testEnv.authenticatedContext('owner-1').firestore();
    const memberDb = testEnv.authenticatedContext('member-1').firestore();
    const outsiderDb = testEnv.authenticatedContext('outsider-1').firestore();

    await createWorkspaceAsOwner(ownerDb, 'ws-1', 'owner-1');

    // Owner-managed add member by UID
    await assertSucceeds(
      ownerDb
        .collection('workspaces')
        .doc('ws-1')
        .collection('members')
        .doc('member-1')
        .set({
          uid: 'member-1',
          displayName: 'Friend',
          photoURL: null,
          role: 'member',
          joinedAt: serverTimestamp(),
        })
    );

    // Non-owner cannot add members, rename workspace, or promote self
    await assertFails(
      memberDb
        .collection('workspaces')
        .doc('ws-1')
        .collection('members')
        .doc('outsider-1')
        .set({
          uid: 'outsider-1',
          displayName: 'Other',
          photoURL: null,
          role: 'member',
          joinedAt: serverTimestamp(),
        })
    );
    await assertFails(
      memberDb.collection('workspaces').doc('ws-1').update({
        name: 'Hijacked',
        updatedAt: serverTimestamp(),
      })
    );
    await assertFails(
      memberDb
        .collection('workspaces')
        .doc('ws-1')
        .collection('members')
        .doc('member-1')
        .update({ role: 'owner' })
    );
    await assertFails(outsiderDb.collection('workspaces').doc('ws-1').delete());

    // Owner renames workspace; ownerId immutable
    await assertSucceeds(
      ownerDb.collection('workspaces').doc('ws-1').update({
        name: 'Renamed Desk',
        updatedAt: serverTimestamp(),
      })
    );
    await assertFails(
      ownerDb.collection('workspaces').doc('ws-1').update({
        ownerId: 'member-1',
        updatedAt: serverTimestamp(),
      })
    );

    // Member can leave, owner cannot leave alone
    await assertSucceeds(
      memberDb.collection('workspaces').doc('ws-1').collection('members').doc('member-1').delete()
    );
    await assertFails(
      ownerDb.collection('workspaces').doc('ws-1').collection('members').doc('owner-1').delete()
    );

    // Owner deletes workspace + owner member doc in final batch
    const delBatch = ownerDb.batch();
    delBatch.delete(ownerDb.collection('workspaces').doc('ws-1').collection('members').doc('owner-1'));
    delBatch.delete(ownerDb.collection('workspaces').doc('ws-1'));
    await assertSucceeds(delBatch.commit());
  });

  it('validates invite join transactions and blocks invite abuse cases', async () => {
    const ownerDb = testEnv.authenticatedContext('owner-1').firestore();
    const joinerDb = testEnv.authenticatedContext('joiner-1').firestore();
    const attackerDb = testEnv.authenticatedContext('attacker-1').firestore();

    await createWorkspaceAsOwner(ownerDb, 'ws-1', 'owner-1');

    const validInviteId = hash64('a');
    const inviteRefOwner = ownerDb
      .collection('workspaces')
      .doc('ws-1')
      .collection('invites')
      .doc(validInviteId);

    // Non-owner cannot create or list invites
    await assertFails(
      attackerDb
        .collection('workspaces')
        .doc('ws-1')
        .collection('invites')
        .doc(validInviteId)
        .set({
          codeHash: validInviteId,
          createdBy: 'attacker-1',
          expiresAt: futureTimestamp(),
          maxUses: 5,
          useCount: 0,
          revoked: false,
          createdAt: serverTimestamp(),
        })
    );
    await assertFails(
      attackerDb.collection('workspaces').doc('ws-1').collection('invites').get()
    );

    await assertSucceeds(
      inviteRefOwner.set({
        codeHash: validInviteId,
        createdBy: 'owner-1',
        expiresAt: futureTimestamp(),
        maxUses: 2,
        useCount: 0,
        revoked: false,
        createdAt: serverTimestamp(),
      })
    );

    // Abuse 1: join without incrementing invite useCount fails
    await assertFails(
      joinerDb
        .collection('workspaces')
        .doc('ws-1')
        .collection('members')
        .doc('joiner-1')
        .set({
          uid: 'joiner-1',
          displayName: 'Joiner',
          photoURL: null,
          role: 'member',
          inviteId: validInviteId,
          joinedAt: serverTimestamp(),
        })
    );

    // Abuse 2: burn invite useCount without creating member doc fails
    await assertFails(
      joinerDb
        .collection('workspaces')
        .doc('ws-1')
        .collection('invites')
        .doc(validInviteId)
        .update({ useCount: 1 })
    );

    // Abuse 3: self-promote to owner during invite join fails
    const badRoleBatch = joinerDb.batch();
    badRoleBatch.update(
      joinerDb.collection('workspaces').doc('ws-1').collection('invites').doc(validInviteId),
      { useCount: 1 }
    );
    badRoleBatch.set(
      joinerDb.collection('workspaces').doc('ws-1').collection('members').doc('joiner-1'),
      {
        uid: 'joiner-1',
        displayName: 'Joiner',
        photoURL: null,
        role: 'owner',
        inviteId: validInviteId,
        joinedAt: serverTimestamp(),
      }
    );
    await assertFails(badRoleBatch.commit());

    // Valid atomic invite join succeeds
    const validBatch = joinerDb.batch();
    validBatch.update(
      joinerDb.collection('workspaces').doc('ws-1').collection('invites').doc(validInviteId),
      { useCount: 1 }
    );
    validBatch.set(
      joinerDb.collection('workspaces').doc('ws-1').collection('members').doc('joiner-1'),
      {
        uid: 'joiner-1',
        displayName: 'Joiner',
        photoURL: null,
        role: 'member',
        inviteId: validInviteId,
        joinedAt: serverTimestamp(),
      }
    );
    await assertSucceeds(validBatch.commit());

    // Abuse 4: existing member cannot replay invite to inflate useCount
    const replayBatch = joinerDb.batch();
    replayBatch.update(
      joinerDb.collection('workspaces').doc('ws-1').collection('invites').doc(validInviteId),
      { useCount: 2 }
    );
    replayBatch.set(
      joinerDb.collection('workspaces').doc('ws-1').collection('members').doc('joiner-1'),
      {
        uid: 'joiner-1',
        displayName: 'Joiner',
        photoURL: null,
        role: 'member',
        inviteId: validInviteId,
        joinedAt: serverTimestamp(),
      }
    );
    await assertFails(replayBatch.commit());

    // Abuse 5: revoked invite fails
    await assertSucceeds(inviteRefOwner.update({ revoked: true }));
    const revokedBatch = attackerDb.batch();
    revokedBatch.update(
      attackerDb.collection('workspaces').doc('ws-1').collection('invites').doc(validInviteId),
      { useCount: 2 }
    );
    revokedBatch.set(
      attackerDb.collection('workspaces').doc('ws-1').collection('members').doc('attacker-1'),
      {
        uid: 'attacker-1',
        displayName: 'Attacker',
        photoURL: null,
        role: 'member',
        inviteId: validInviteId,
        joinedAt: serverTimestamp(),
      }
    );
    await assertFails(revokedBatch.commit());

    // Abuse 6 & 7: expired or exhausted invite fails (seeded via rules disabled)
    const expiredId = hash64('b');
    const exhaustedId = hash64('c');
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      const col = ctx.firestore().collection('workspaces').doc('ws-1').collection('invites');
      await col.doc(expiredId).set({
        codeHash: expiredId,
        createdBy: 'owner-1',
        expiresAt: pastTimestamp(),
        maxUses: 5,
        useCount: 0,
        revoked: false,
        createdAt: serverTimestamp(),
      });
      await col.doc(exhaustedId).set({
        codeHash: exhaustedId,
        createdBy: 'owner-1',
        expiresAt: futureTimestamp(),
        maxUses: 1,
        useCount: 1,
        revoked: false,
        createdAt: serverTimestamp(),
      });
    });

    for (const badId of [expiredId, exhaustedId]) {
      const b = attackerDb.batch();
      b.update(attackerDb.collection('workspaces').doc('ws-1').collection('invites').doc(badId), {
        useCount: badId === expiredId ? 1 : 2,
      });
      b.set(
        attackerDb.collection('workspaces').doc('ws-1').collection('members').doc('attacker-1'),
        {
          uid: 'attacker-1',
          displayName: 'Attacker',
          photoURL: null,
          role: 'member',
          inviteId: badId,
          joinedAt: serverTimestamp(),
        }
      );
      await assertFails(b.commit());
    }
  });
});

describe('Milestone 5 Security Rules — shared tasks & shared notes', () => {
  async function seedWorkspaceWithMember() {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore();
      await db.collection('workspaces').doc('ws-1').set({
        name: 'Shared Desk',
        ownerId: 'owner-1',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await db.collection('workspaces').doc('ws-1').collection('members').doc('owner-1').set({
        uid: 'owner-1',
        displayName: 'Owner',
        photoURL: null,
        role: 'owner',
        joinedAt: serverTimestamp(),
      });
      await db.collection('workspaces').doc('ws-1').collection('members').doc('member-1').set({
        uid: 'member-1',
        displayName: 'Member',
        photoURL: null,
        role: 'member',
        joinedAt: serverTimestamp(),
      });
    });
  }

  function validSharedTaskPayload(createdBy = 'member-1', overrides = {}) {
    return {
      title: 'Prepare shared agenda',
      description: '',
      status: 'todo',
      priority: 'normal',
      dueDate: null,
      ownerId: null,
      assigneeId: null,
      createdBy,
      workspaceId: 'ws-1',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      ...overrides,
    };
  }

  function validSharedNotePayload(createdBy = 'member-1', overrides = {}) {
    return {
      content: 'Shared meeting notes',
      ownerId: null,
      workspaceId: 'ws-1',
      visibility: 'shared',
      isPinned: false,
      isArchived: false,
      createdBy,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      ...overrides,
    };
  }

  it('allows workspace members to CRUD shared tasks and validates assignee membership', async () => {
    await seedWorkspaceWithMember();
    const ownerDb = testEnv.authenticatedContext('owner-1').firestore();
    const memberDb = testEnv.authenticatedContext('member-1').firestore();
    const outsiderDb = testEnv.authenticatedContext('outsider-1').firestore();

    // Non-member cannot create or read shared tasks
    await assertFails(
      outsiderDb.collection('tasks').doc('st-bad').set(validSharedTaskPayload('outsider-1'))
    );

    // Assigning to a non-member fails
    await assertFails(
      memberDb
        .collection('tasks')
        .doc('st-bad-assign')
        .set(validSharedTaskPayload('member-1', { assigneeId: 'outsider-1' }))
    );

    // Valid shared task assigned to owner-1 succeeds
    await assertSucceeds(
      memberDb
        .collection('tasks')
        .doc('st-1')
        .set(validSharedTaskPayload('member-1', { assigneeId: 'owner-1' }))
    );

    // Members can query and read
    await assertSucceeds(ownerDb.collection('tasks').where('workspaceId', '==', 'ws-1').get());
    await assertSucceeds(ownerDb.collection('tasks').doc('st-1').get());

    // Outsider cannot read, query, update, or delete
    await assertFails(outsiderDb.collection('tasks').doc('st-1').get());
    await assertFails(outsiderDb.collection('tasks').where('workspaceId', '==', 'ws-1').get());
    await assertFails(
      outsiderDb.collection('tasks').doc('st-1').update({
        title: 'Hacked',
        updatedAt: serverTimestamp(),
      })
    );
    await assertFails(outsiderDb.collection('tasks').doc('st-1').delete());

    // Member updates status and reassigns to member-1; reassigning to outsider fails
    await assertSucceeds(
      ownerDb.collection('tasks').doc('st-1').update({
        status: 'doing',
        assigneeId: 'member-1',
        updatedAt: serverTimestamp(),
      })
    );
    await assertFails(
      ownerDb.collection('tasks').doc('st-1').update({
        assigneeId: 'outsider-1',
        updatedAt: serverTimestamp(),
      })
    );

    // Scope switching / immutable field tampering fails
    await assertFails(
      memberDb.collection('tasks').doc('st-1').update({
        ownerId: 'member-1',
        workspaceId: null,
        updatedAt: serverTimestamp(),
      })
    );
    await assertFails(
      memberDb.collection('tasks').doc('st-1').update({
        createdBy: 'owner-1',
        updatedAt: serverTimestamp(),
      })
    );

    await assertSucceeds(ownerDb.collection('tasks').doc('st-1').delete());
  });

  it('allows workspace members to CRUD shared notes and enforces visibility boundaries', async () => {
    await seedWorkspaceWithMember();
    const ownerDb = testEnv.authenticatedContext('owner-1').firestore();
    const memberDb = testEnv.authenticatedContext('member-1').firestore();
    const outsiderDb = testEnv.authenticatedContext('outsider-1').firestore();

    // Seed a personal note for owner-1 to ensure workspace queries never see personal notes
    await assertSucceeds(
      ownerDb.collection('notes').doc('pn-1').set(validPersonalNotePayload('owner-1'))
    );

    // Outsider cannot create shared note
    await assertFails(
      outsiderDb.collection('notes').doc('sn-bad').set(validSharedNotePayload('outsider-1'))
    );

    // Cannot create workspace note with personal visibility
    await assertFails(
      memberDb
        .collection('notes')
        .doc('sn-bad-vis')
        .set(validSharedNotePayload('member-1', { visibility: 'personal' }))
    );

    // Member creates shared note; owner pins, updates, and deletes
    await assertSucceeds(
      memberDb.collection('notes').doc('sn-1').set(validSharedNotePayload('member-1'))
    );
    await assertSucceeds(
      ownerDb
        .collection('notes')
        .where('workspaceId', '==', 'ws-1')
        .where('visibility', '==', 'shared')
        .where('isArchived', '==', false)
        .get()
    );
    await assertSucceeds(
      ownerDb.collection('notes').doc('sn-1').update({
        content: 'Updated shared note',
        isPinned: true,
        updatedAt: serverTimestamp(),
      })
    );

    // Outsider cannot read/query/update/delete shared note
    await assertFails(outsiderDb.collection('notes').doc('sn-1').get());
    await assertFails(
      outsiderDb
        .collection('notes')
        .where('workspaceId', '==', 'ws-1')
        .where('visibility', '==', 'shared')
        .where('isArchived', '==', false)
        .get()
    );
    await assertFails(outsiderDb.collection('notes').doc('sn-1').delete());

    // Member cannot read owner's personal note
    await assertFails(memberDb.collection('notes').doc('pn-1').get());

    // Immutable scope fields cannot be changed
    await assertFails(
      memberDb.collection('notes').doc('sn-1').update({
        visibility: 'personal',
        updatedAt: serverTimestamp(),
      })
    );
    await assertFails(
      memberDb.collection('notes').doc('sn-1').update({
        createdBy: 'owner-1',
        updatedAt: serverTimestamp(),
      })
    );

    await assertSucceeds(ownerDb.collection('notes').doc('sn-1').delete());
  });
});

describe('Milestone 7 QA — 3-account isolation and full workspace lifecycle', () => {
  it('enforces end-to-end boundaries across Owner (A), Invited Member (B), and Outsider (C)', async () => {
    const dbA = testEnv.authenticatedContext('acct-a').firestore();
    const dbB = testEnv.authenticatedContext('acct-b').firestore();
    const dbC = testEnv.authenticatedContext('acct-c').firestore();

    // 1. Account A creates personal task & personal note
    await assertSucceeds(dbA.collection('tasks').doc('pa-task').set(validPersonalTaskPayload('acct-a')));
    await assertSucceeds(dbA.collection('notes').doc('pa-note').set(validPersonalNotePayload('acct-a')));

    // 2. Account A creates a workspace + owner member doc + invite
    const createWsBatch = dbA.batch();
    createWsBatch.set(dbA.collection('workspaces').doc('ws-qa'), {
      name: 'QA Studio',
      ownerId: 'acct-a',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    createWsBatch.set(dbA.collection('workspaces').doc('ws-qa').collection('members').doc('acct-a'), {
      uid: 'acct-a',
      displayName: 'Account A',
      photoURL: null,
      role: 'owner',
      joinedAt: serverTimestamp(),
    });
    await assertSucceeds(createWsBatch.commit());

    const inviteId = 'd'.repeat(64);
    await assertSucceeds(
      dbA.collection('workspaces').doc('ws-qa').collection('invites').doc(inviteId).set({
        codeHash: inviteId,
        createdBy: 'acct-a',
        expiresAt: firebase.firestore.Timestamp.fromMillis(Date.now() + 86400000),
        maxUses: 1,
        useCount: 0,
        revoked: false,
        createdAt: serverTimestamp(),
      })
    );

    // 3. Account B joins via atomic invite transaction
    const joinBatch = dbB.batch();
    joinBatch.update(dbB.collection('workspaces').doc('ws-qa').collection('invites').doc(inviteId), {
      useCount: 1,
    });
    joinBatch.set(dbB.collection('workspaces').doc('ws-qa').collection('members').doc('acct-b'), {
      uid: 'acct-b',
      displayName: 'Account B',
      photoURL: null,
      role: 'member',
      inviteId,
      joinedAt: serverTimestamp(),
    });
    await assertSucceeds(joinBatch.commit());

    // 4. Account B collaborates in workspace, still cannot read A's personal data
    await assertFails(dbB.collection('tasks').doc('pa-task').get());
    await assertFails(dbB.collection('notes').doc('pa-note').get());
    await assertSucceeds(
      dbB.collection('tasks').doc('ws-task').set({
        title: 'Shared QA task',
        description: '',
        status: 'todo',
        priority: 'high',
        dueDate: null,
        ownerId: null,
        assigneeId: 'acct-a',
        createdBy: 'acct-b',
        workspaceId: 'ws-qa',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
    await assertSucceeds(
      dbB.collection('notes').doc('ws-note').set({
        content: 'Shared QA note',
        ownerId: null,
        workspaceId: 'ws-qa',
        visibility: 'shared',
        isPinned: true,
        isArchived: false,
        createdBy: 'acct-b',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );

    // 5. Account C (outsider) cannot use exhausted invite, read workspace, or read personal/shared docs
    const cJoinBatch = dbC.batch();
    cJoinBatch.update(dbC.collection('workspaces').doc('ws-qa').collection('invites').doc(inviteId), {
      useCount: 2,
    });
    cJoinBatch.set(dbC.collection('workspaces').doc('ws-qa').collection('members').doc('acct-c'), {
      uid: 'acct-c',
      displayName: 'Account C',
      photoURL: null,
      role: 'member',
      inviteId,
      joinedAt: serverTimestamp(),
    });
    await assertFails(cJoinBatch.commit());
    await assertFails(dbC.collection('workspaces').doc('ws-qa').get());
    await assertFails(dbC.collection('tasks').doc('ws-task').get());
    await assertFails(dbC.collection('notes').doc('ws-note').get());
    await assertFails(dbC.collection('tasks').doc('pa-task').get());

    // 6. Account A cleans up workspace completely (tasks, notes, invites, members, workspace)
    await assertSucceeds(dbA.collection('tasks').doc('ws-task').delete());
    await assertSucceeds(dbA.collection('notes').doc('ws-note').delete());
    await assertSucceeds(dbA.collection('workspaces').doc('ws-qa').collection('invites').doc(inviteId).delete());
    await assertSucceeds(dbA.collection('workspaces').doc('ws-qa').collection('members').doc('acct-b').delete());
    const finalDel = dbA.batch();
    finalDel.delete(dbA.collection('workspaces').doc('ws-qa').collection('members').doc('acct-a'));
    finalDel.delete(dbA.collection('workspaces').doc('ws-qa'));
    await assertSucceeds(finalDel.commit());
  });
});
