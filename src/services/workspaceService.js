import {
  collection,
  collectionGroup,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db } from './firebase';
import { validateWorkspaceName } from '../utils/validation';

const WORKSPACES_COLLECTION = 'workspaces';

function mapDoc(snapshot) {
  return {
    id: snapshot.id,
    ...snapshot.data(),
  };
}

export function memberSnapshotFromUser(user) {
  return {
    uid: user.uid,
    displayName: (user.displayName || user.email?.split('@')[0] || 'Desk User').slice(0, 120),
    photoURL: user.photoURL ? user.photoURL.slice(0, 2048) : null,
  };
}

export async function createWorkspace(user, rawName) {
  if (!db || !user?.uid) {
    throw new Error('You must be signed in to create a workspace.');
  }

  const check = validateWorkspaceName(rawName);
  if (!check.valid) {
    throw new Error(check.error);
  }

  const workspaceRef = doc(collection(db, WORKSPACES_COLLECTION));
  const memberRef = doc(db, WORKSPACES_COLLECTION, workspaceRef.id, 'members', user.uid);
  const memberProfile = memberSnapshotFromUser(user);

  const batch = writeBatch(db);
  batch.set(workspaceRef, {
    name: check.name,
    ownerId: user.uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  batch.set(memberRef, {
    ...memberProfile,
    role: 'owner',
    joinedAt: serverTimestamp(),
  });

  await batch.commit();
  return workspaceRef.id;
}

export function subscribeToUserWorkspaces(uid, { onData, onError }) {
  if (!db || !uid) {
    onData([]);
    return () => {};
  }

  const membersQuery = query(
    collectionGroup(db, 'members'),
    where('uid', '==', uid),
    limit(50)
  );

  let active = true;

  const unsubscribe = onSnapshot(
    membersQuery,
    async (snapshot) => {
      try {
        const memberships = snapshot.docs
          .map((docSnap) => ({
            workspaceId: docSnap.ref.parent.parent?.id,
            role: docSnap.data().role,
          }))
          .filter((item) => Boolean(item.workspaceId));

        const uniqueMap = new Map();
        for (const m of memberships) {
          if (!uniqueMap.has(m.workspaceId)) {
            uniqueMap.set(m.workspaceId, m.role);
          }
        }

        const workspaceDocs = await Promise.all(
          Array.from(uniqueMap.entries()).map(async ([workspaceId, role]) => {
            try {
              const wsSnap = await getDoc(doc(db, WORKSPACES_COLLECTION, workspaceId));
              if (!wsSnap.exists()) return null;
              return {
                id: wsSnap.id,
                ...wsSnap.data(),
                myRole: role,
              };
            } catch {
              return null;
            }
          })
        );

        if (!active) return;

        const workspaces = workspaceDocs
          .filter(Boolean)
          .sort((a, b) => (a.name || '').localeCompare(b.name || ''));

        onData(workspaces);
      } catch (err) {
        if (active) onError?.(err);
      }
    },
    (err) => {
      if (active) onError?.(err);
    }
  );

  return () => {
    active = false;
    unsubscribe();
  };
}

export function subscribeToWorkspace(workspaceId, { onData, onError }) {
  if (!db || !workspaceId) {
    onData(null);
    return () => {};
  }

  return onSnapshot(
    doc(db, WORKSPACES_COLLECTION, workspaceId),
    (snapshot) => {
      onData(snapshot.exists() ? mapDoc(snapshot) : null);
    },
    (err) => {
      onError?.(err);
    }
  );
}

export function subscribeToWorkspaceMembers(workspaceId, { onData, onError }) {
  if (!db || !workspaceId) {
    onData([]);
    return () => {};
  }

  const q = query(collection(db, WORKSPACES_COLLECTION, workspaceId, 'members'), limit(50));

  return onSnapshot(
    q,
    (snapshot) => {
      const members = snapshot.docs.map(mapDoc).sort((a, b) => {
        if (a.role !== b.role) return a.role === 'owner' ? -1 : 1;
        return (a.displayName || '').localeCompare(b.displayName || '');
      });
      onData(members);
    },
    (err) => {
      onError?.(err);
    }
  );
}

export async function renameWorkspace(workspaceId, rawName, currentName = null) {
  if (!db || !workspaceId) {
    throw new Error('Workspace identifier is required.');
  }

  const check = validateWorkspaceName(rawName);
  if (!check.valid) {
    throw new Error(check.error);
  }

  if (currentName && check.name === currentName) {
    return false;
  }

  await updateDoc(doc(db, WORKSPACES_COLLECTION, workspaceId), {
    name: check.name,
    updatedAt: serverTimestamp(),
  });

  return true;
}

/**
 * Owner-managed fallback: allows a workspace owner to add a trusted member
 * directly using their Firebase UID when invite links are not preferred.
 */
export async function addWorkspaceMemberByUid(workspaceId, rawUid, rawDisplayName = '') {
  if (!db || !workspaceId) {
    throw new Error('Workspace identifier is required.');
  }

  const uid = typeof rawUid === 'string' ? rawUid.trim() : '';
  if (!uid || uid.includes('/') || uid.length > 128) {
    throw new Error('Please enter a valid Firebase UID.');
  }

  const displayName =
    (typeof rawDisplayName === 'string' ? rawDisplayName.trim() : '') ||
    `Member (${uid.slice(0, 6)})`;

  const memberRef = doc(db, WORKSPACES_COLLECTION, workspaceId, 'members', uid);
  const existing = await getDoc(memberRef);
  if (existing.exists()) {
    throw new Error('This user is already a member of the workspace.');
  }

  const batch = writeBatch(db);
  batch.set(memberRef, {
    uid,
    displayName: displayName.slice(0, 120),
    photoURL: null,
    role: 'member',
    joinedAt: serverTimestamp(),
  });
  await batch.commit();
}

export async function removeWorkspaceMember(workspaceId, targetUid) {
  if (!db || !workspaceId || !targetUid) {
    throw new Error('Workspace and member identifiers are required.');
  }
  await deleteDoc(doc(db, WORKSPACES_COLLECTION, workspaceId, 'members', targetUid));
}

export async function leaveWorkspace(workspaceId, currentUid) {
  return removeWorkspaceMember(workspaceId, currentUid);
}

async function deleteCollectionInBatches(docs) {
  const CHUNK_SIZE = 400;
  for (let i = 0; i < docs.length; i += CHUNK_SIZE) {
    const batch = writeBatch(db);
    for (const d of docs.slice(i, i + CHUNK_SIZE)) {
      batch.delete(d.ref);
    }
    await batch.commit();
  }
}

async function deleteWorkspaceScopedDocs(collectionName, workspaceId) {
  const BATCH_LIMIT = 400;
  while (true) {
    const snap = await getDocs(
      query(
        collection(db, collectionName),
        where('workspaceId', '==', workspaceId),
        limit(BATCH_LIMIT)
      )
    );
    if (snap.empty) break;
    await deleteCollectionInBatches(snap.docs);
    if (snap.size < BATCH_LIMIT) break;
  }
}

/**
 * Owner-only workspace cleanup flow (no Cloud Functions on Spark):
 * deletes shared tasks/notes, invites, and non-owner members first, then
 * atomically deletes the owner membership document and the workspace document.
 */
export async function deleteWorkspace(workspaceId, ownerUid) {
  if (!db || !workspaceId || !ownerUid) {
    throw new Error('Workspace and owner identifiers are required.');
  }

  await deleteWorkspaceScopedDocs('tasks', workspaceId);
  await deleteWorkspaceScopedDocs('notes', workspaceId);

  const invitesSnap = await getDocs(
    collection(db, WORKSPACES_COLLECTION, workspaceId, 'invites')
  );
  if (!invitesSnap.empty) {
    await deleteCollectionInBatches(invitesSnap.docs);
  }

  const membersSnap = await getDocs(
    collection(db, WORKSPACES_COLLECTION, workspaceId, 'members')
  );
  const nonOwnerMembers = membersSnap.docs.filter((d) => d.id !== ownerUid);
  if (nonOwnerMembers.length > 0) {
    await deleteCollectionInBatches(nonOwnerMembers);
  }

  const finalBatch = writeBatch(db);
  finalBatch.delete(doc(db, WORKSPACES_COLLECTION, workspaceId, 'members', ownerUid));
  finalBatch.delete(doc(db, WORKSPACES_COLLECTION, workspaceId));
  await finalBatch.commit();
}
