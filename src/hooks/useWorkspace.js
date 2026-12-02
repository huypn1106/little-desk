import { useCallback, useEffect, useState } from 'react';
import {
  addWorkspaceMemberByUid,
  createWorkspace,
  deleteWorkspace,
  leaveWorkspace,
  removeWorkspaceMember,
  renameWorkspace,
  subscribeToUserWorkspaces,
  subscribeToWorkspace,
  subscribeToWorkspaceMembers,
} from '../services/workspaceService';
import {
  createWorkspaceInvite,
  deleteWorkspaceInvite,
  revokeWorkspaceInvite,
  subscribeToWorkspaceInvites,
} from '../services/inviteService';
import { formatFirestoreError } from '../utils/firestoreErrors';
import { useAuth } from './useAuth';

export function useUserWorkspaces() {
  const { user } = useAuth();
  const [workspaces, setWorkspaces] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [refreshToken, setRefreshToken] = useState(0);

  useEffect(() => {
    if (!user?.uid) {
      setWorkspaces([]);
      setLoading(false);
      return undefined;
    }

    setLoading(true);
    setError(null);

    const unsubscribe = subscribeToUserWorkspaces(user.uid, {
      onData: (list) => {
        setWorkspaces(list);
        setLoading(false);
        setError(null);
      },
      onError: (err) => {
        setError(formatFirestoreError(err, 'Could not load workspaces.'));
        setLoading(false);
      },
    });

    return () => unsubscribe();
  }, [user?.uid, refreshToken]);

  const refresh = useCallback(() => {
    setRefreshToken((prev) => prev + 1);
  }, []);

  const create = useCallback(
    async (name) => {
      if (!user?.uid) throw new Error('You must be signed in.');
      return createWorkspace(user, name);
    },
    [user]
  );

  return { workspaces, loading, error, refresh, createWorkspace: create };
}

export function useWorkspace(workspaceId) {
  const { user } = useAuth();
  const [workspace, setWorkspace] = useState(null);
  const [members, setMembers] = useState([]);
  const [invites, setInvites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const isOwner = Boolean(user?.uid && workspace?.ownerId === user.uid);

  useEffect(() => {
    if (!user?.uid || !workspaceId) {
      setWorkspace(null);
      setMembers([]);
      setLoading(false);
      return undefined;
    }

    setLoading(true);
    setError(null);

    let wsLoaded = false;
    let membersLoaded = false;

    const markReady = () => {
      if (wsLoaded && membersLoaded) {
        setLoading(false);
      }
    };

    const unsubWs = subscribeToWorkspace(workspaceId, {
      onData: (ws) => {
        setWorkspace(ws);
        wsLoaded = true;
        markReady();
      },
      onError: (err) => {
        setError(formatFirestoreError(err, 'Could not load workspace.'));
        setLoading(false);
      },
    });

    const unsubMembers = subscribeToWorkspaceMembers(workspaceId, {
      onData: (list) => {
        setMembers(list);
        membersLoaded = true;
        markReady();
      },
      onError: (err) => {
        setError(formatFirestoreError(err, 'Could not load members.'));
        setLoading(false);
      },
    });

    return () => {
      unsubWs();
      unsubMembers();
    };
  }, [user?.uid, workspaceId]);

  useEffect(() => {
    if (!workspaceId || !isOwner) {
      setInvites([]);
      return undefined;
    }

    const unsubInvites = subscribeToWorkspaceInvites(workspaceId, {
      onData: setInvites,
      onError: () => {
        // Non-fatal if invite list fails while owner state transitions.
      },
    });

    return () => unsubInvites();
  }, [workspaceId, isOwner]);

  const rename = useCallback(
    async (newName) => renameWorkspace(workspaceId, newName, workspace?.name),
    [workspaceId, workspace?.name]
  );

  const remove = useCallback(async () => {
    if (!user?.uid) throw new Error('You must be signed in.');
    return deleteWorkspace(workspaceId, user.uid);
  }, [workspaceId, user?.uid]);

  const addMember = useCallback(
    async (uid, displayName) => addWorkspaceMemberByUid(workspaceId, uid, displayName),
    [workspaceId]
  );

  const removeMember = useCallback(
    async (uid) => removeWorkspaceMember(workspaceId, uid),
    [workspaceId]
  );

  const leave = useCallback(async () => {
    if (!user?.uid) throw new Error('You must be signed in.');
    return leaveWorkspace(workspaceId, user.uid);
  }, [workspaceId, user?.uid]);

  const createInvite = useCallback(
    async (options) => {
      if (!user?.uid) throw new Error('You must be signed in.');
      return createWorkspaceInvite(workspaceId, user.uid, options);
    },
    [workspaceId, user?.uid]
  );

  const revokeInvite = useCallback(
    async (inviteId) => revokeWorkspaceInvite(workspaceId, inviteId),
    [workspaceId]
  );

  const deleteInvite = useCallback(
    async (inviteId) => deleteWorkspaceInvite(workspaceId, inviteId),
    [workspaceId]
  );

  return {
    workspace,
    members,
    invites,
    isOwner,
    loading,
    error,
    renameWorkspace: rename,
    deleteWorkspace: remove,
    addMemberByUid: addMember,
    removeMember,
    leaveWorkspace: leave,
    createInvite,
    revokeInvite,
    deleteInvite,
  };
}
