import { useState } from 'react';
import { useNavigate, useOutletContext, useParams } from 'react-router-dom';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorState } from '../components/common/ErrorState';
import { LoadingState } from '../components/common/LoadingState';
import { InvitePanel } from '../components/workspace/InvitePanel';
import { MemberList } from '../components/workspace/MemberList';
import { WorkspaceNotesTab } from '../components/workspace/WorkspaceNotesTab';
import { WorkspaceOverview } from '../components/workspace/WorkspaceOverview';
import { WorkspaceSettings } from '../components/workspace/WorkspaceSettings';
import { WorkspaceTasksTab } from '../components/workspace/WorkspaceTasksTab';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { useWorkspace } from '../hooks/useWorkspace';
import { useWorkspaceNotes } from '../hooks/useWorkspaceNotes';
import { useWorkspaceTasks } from '../hooks/useWorkspaceTasks';

export function WorkspacePage() {
  const { workspaceId } = useParams();
  const navigate = useNavigate();
  const outletContext = useOutletContext();
  const { user } = useAuth();
  const { showToast } = useToast();
  const {
    workspace,
    members,
    invites,
    isOwner,
    loading,
    error,
    renameWorkspace,
    deleteWorkspace,
    addMemberByUid,
    removeMember,
    leaveWorkspace,
    createInvite,
    revokeInvite,
    deleteInvite,
  } = useWorkspace(workspaceId);

  const [activeTab, setActiveTab] = useState('overview');
  const [showArchivedNotes, setShowArchivedNotes] = useState(false);

  const tasksState = useWorkspaceTasks(workspace ? workspaceId : null);
  const notesState = useWorkspaceNotes(workspace ? workspaceId : null, {
    archived: showArchivedNotes,
  });

  if (loading) {
    return <LoadingState label="Loading workspace..." />;
  }

  if (error) {
    return <ErrorState title="Could not load workspace" message={error} />;
  }

  if (!workspace) {
    return (
      <EmptyState
        title="Workspace not found"
        description="This workspace may have been deleted or you are not a member."
      />
    );
  }

  const tabs = [
    { id: 'overview', label: 'Overview' },
    { id: 'tasks', label: 'Tasks' },
    { id: 'notes', label: 'Notes' },
    { id: 'members', label: `Members (${members.length})` },
    ...(isOwner ? [{ id: 'settings', label: 'Settings' }] : []),
  ];

  const handleRename = async (newName) => {
    const changed = await renameWorkspace(newName);
    if (changed) {
      outletContext?.refreshWorkspaces?.();
      showToast('Workspace renamed.');
    }
    return changed;
  };

  const handleDelete = async () => {
    await deleteWorkspace();
    outletContext?.refreshWorkspaces?.();
    showToast('Workspace deleted.');
    navigate('/tasks', { replace: true });
  };

  const handleLeave = async () => {
    await leaveWorkspace();
    outletContext?.refreshWorkspaces?.();
    showToast('Left workspace.');
    navigate('/tasks', { replace: true });
  };

  return (
    <section className="space-y-5">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-charcoal">{workspace.name}</h1>
        <p className="mt-1 text-sm text-charcoal-muted">
          Shared workspace · {members.length} {members.length === 1 ? 'member' : 'members'}
        </p>
      </header>

      <div className="flex flex-wrap gap-6 border-b border-dashed border-border">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`border-b-2 pb-2.5 text-sm font-semibold transition-colors ${
              activeTab === tab.id
                ? 'border-olive text-charcoal'
                : 'border-transparent text-charcoal-muted hover:text-charcoal'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'overview' ? (
        <WorkspaceOverview
          workspace={workspace}
          members={members}
          tasks={tasksState.tasks}
          notes={notesState.notes}
          currentUid={user?.uid}
          isOwner={isOwner}
          onSelectTab={setActiveTab}
        />
      ) : null}

      {activeTab === 'tasks' ? (
        <WorkspaceTasksTab
          workspaceName={workspace.name}
          members={members}
          tasksState={tasksState}
        />
      ) : null}

      {activeTab === 'notes' ? (
        <WorkspaceNotesTab
          workspaceName={workspace.name}
          showArchived={showArchivedNotes}
          onToggleShowArchived={() => setShowArchivedNotes((prev) => !prev)}
          notesState={notesState}
        />
      ) : null}

      {activeTab === 'members' ? (
        <div className="space-y-5">
          <MemberList
            members={members}
            currentUid={user?.uid}
            isOwner={isOwner}
            onAddMemberByUid={addMemberByUid}
            onRemoveMember={removeMember}
            onLeaveWorkspace={handleLeave}
          />
          {isOwner ? (
            <InvitePanel
              invites={invites}
              onCreateInvite={createInvite}
              onRevokeInvite={revokeInvite}
              onDeleteInvite={deleteInvite}
            />
          ) : null}
        </div>
      ) : null}

      {activeTab === 'settings' && isOwner ? (
        <WorkspaceSettings
          workspace={workspace}
          onRename={handleRename}
          onDelete={handleDelete}
        />
      ) : null}
    </section>
  );
}
