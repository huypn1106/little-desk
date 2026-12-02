# little desk — Implementation Plan

> A little space for things on your mind.
>
> **Status:** Approved requirements / implementation blueprint  
> **Target:** Small private group (owner + close friends), zero-cost Firebase Spark-only deployment  
> **Authentication:** Google Sign-In  
> **Sharing:** Personal space + shared workspace(s)  
> **Workspace model:** Multiple workspaces per user

---

## 0. Approved requirements and hard constraints

### Product
- A minimal, indie-styled personal and collaborative task/notes web app.
- Fast capture is the primary interaction: type a line, press Enter, save.
- Personal content is private by default.
- Users can create/join multiple shared workspaces.
- Shared workspaces support shared tasks and shared notes.

### Approved
- Google Sign-In only.
- Personal Space + Shared Space.
- Multiple workspaces.
- Small group of trusted users.

### Hard technical constraints
- **Firebase Spark plan only.**
- Do not link a billing account; do not upgrade to Blaze.
- No Cloud Functions, Cloud Run, App Hosting, Storage, paid APIs, or server-side service.
- No email service / custom invitation delivery. Invite links/codes are copied and shared manually.
- No file/image upload.
- Firebase Hosting for deployment.
- Firebase Authentication, Cloud Firestore, Firebase Hosting only.
- App must be usable within Firebase free quotas; usage may be suspended if Spark quotas are exceeded.

### Non-goals for MVP
- Chat, push notifications, email notifications.
- Calendar integration, recurring tasks, AI, attachments.
- Rich-text editor, complex project management, Gantt.
- Public workspaces, external sharing, enterprise roles.

---

## 1. Technology stack

- React + Vite
- JavaScript (not TypeScript)
- Tailwind CSS
- React Router
- Firebase Web SDK (modular v10+ API; use current installed stable version)
  - Firebase Authentication
  - Cloud Firestore
- Lucide React icons
- Optional lightweight state: React Context or Zustand. Avoid adding state library unless needed.
- Firebase Emulator Suite for local testing (Auth + Firestore).

Do not add a backend or Admin SDK. The browser client must access Firestore through Security Rules.

---

## 2. Product information architecture

### Main navigation

**Personal**
- Inbox
- Today
- Upcoming
- My Tasks
- My Notes
- Completed
- Archived (notes)

**Workspaces**
- Workspace switcher/list
- Each workspace:
  - Overview
  - Tasks
  - Notes
  - Members / Invite

**Global**
- Quick Capture
- Search (MVP search scoped to loaded data or simple query patterns; no full-text indexing service)
- Profile / settings
- Sign out

### Primary UX principles
1. Capture first: a single input, minimal fields.
2. Enter saves; Shift+Enter adds a newline for multiline note.
3. Default capture destination is Personal Inbox.
4. A captured item can be switched between Task and Note.
5. Personal data is never shared implicitly.
6. Sharing requires an explicit destination/workspace action.
7. Optional task fields stay hidden until needed.
8. List view first; no Kanban or calendar in MVP.
9. Responsive desktop and mobile layouts.
10. Provide clear loading, empty, error, offline, and permission-denied states.

---

## 3. Feature specifications

### 3.1 Authentication and profile
- Google provider sign-in.
- Sign-out.
- Auth state listener during application bootstrap.
- First sign-in creates/updates profile document.
- Store display name, email, photo URL (optional), createdAt, updatedAt.
- Do not expose profile email unnecessarily to other members.
- On sign-in, route to app; on sign-out, route to login.
- Support account deletion instructions in settings; MVP does not implement destructive account/data deletion workflow without a secure backend.

### 3.2 Personal Inbox and Quick Capture
- Quick capture accepts content and capture type (task/note).
- Default destination: Personal.
- Enter submits single-line item; Shift+Enter inserts newline.
- Reject whitespace-only content.
- Set createdAt and updatedAt server timestamps.
- Personal inbox view shows newest first.
- Allow editing, deleting (confirm), pinning notes, archiving notes.
- Optional task details can be opened in a detail panel/modal.

### 3.3 Personal tasks
Fields:
- title (required)
- description (optional)
- status: `todo | doing | done`
- priority: `low | normal | high` (default `normal`)
- dueDate (optional; store normalized date value)
- ownerId (required; immutable)
- workspaceId (null for personal)
- createdBy (required)
- createdAt, updatedAt

Views:
- Inbox / all tasks
- Today (due date equals local today; explain timezone handling)
- Upcoming (due date after today)
- Completed
- Filters: status, priority, due date
- Sort: due date then createdAt; null due dates last
- Task completion toggle
- Edit and delete

### 3.4 Personal notes
Fields:
- content (required)
- ownerId (required; immutable)
- workspaceId: null
- visibility: `personal`
- isPinned (boolean, default false)
- isArchived (boolean, default false)
- createdAt, updatedAt

Features:
- Create/edit/delete.
- Pin/unpin.
- Archive/unarchive.
- Search by text within the client-side loaded set (MVP).
- Notes must not appear in shared workspace queries.

### 3.5 Workspace management
- User can create multiple workspaces.
- Workspace creator becomes owner.
- Workspace name required, length limited.
- Owner can rename/delete workspace (delete flow must warn; MVP may require deleting associated items/member docs first, or implement a clearly documented owner-only cleanup flow).
- Workspace members have role: `owner | member`.
- MVP supports a single owner and members; no complex permission hierarchy.
- Workspace member list shows display name and avatar if available.

### 3.6 Invitations / join
No email sending and no Cloud Function.

Preferred invite flow:
1. Workspace owner creates an invite document with a random invite code.
2. Code is generated client-side using cryptographically secure randomness.
3. Invite code is stored as a document ID or hashed code (prefer storing a hash where feasible; avoid exposing active codes in workspace documents).
4. Invite can have expiration (e.g. 7 days), usage limit (e.g. 10 joins), and revoked flag.
5. Owner copies link/code and sends it manually.
6. User signs in with Google first.
7. User opens invite route and confirms joining.
8. Client attempts join using transaction/batched write.
9. Security Rules validate the invite and membership constraints as far as possible.

**Security caveat:** Without trusted server code, invite consumption, counters, and membership creation are exposed to client-side logic and must be carefully constrained by Security Rules. If robust anti-abuse invite validation cannot be implemented with rules alone, choose the safer MVP alternative: owner manually adds a user by UID/email after the invitee shares their Firebase UID, or use a one-time invite code with restrictive rule checks. Do not claim client-only invite counters are tamper-proof. Security Rules must not allow a user to grant themselves owner role.

### 3.7 Shared tasks
- Tasks belong to a workspace via workspaceId.
- Members can read workspace tasks.
- Members can create tasks with createdBy equal to their UID.
- Members can edit/delete tasks according to MVP policy: any workspace member may edit/delete shared tasks, except immutable ownership/security fields.
- Assign task to a workspace member or leave unassigned.
- Status, priority, due date, description.
- Realtime updates with Firestore listeners.
- Task assignment must reference a member of the same workspace; Security Rules should validate where practical.

### 3.8 Shared notes
- Shared note belongs to workspace.
- Members can read/create/edit/delete notes.
- Fields: content, workspaceId, createdBy, isPinned, isArchived, createdAt, updatedAt.
- MVP pin/archive are shared properties visible to all members.
- Realtime updates.

### 3.9 Workspace overview
- Small summary, not analytics-heavy:
  - Open tasks
  - Tasks assigned to current user
  - Recently updated shared notes
  - Recently updated tasks
- Avoid costly broad queries; use bounded queries and limits.

### 3.10 Search
- MVP search is client-side over bounded data loaded in the current view, or a simple Firestore query by exact fields where appropriate.
- Firestore is not a full-text search engine.
- No Algolia, Elastic, external indexing, or Cloud Functions.
- Search should not subscribe to every document in every workspace.

---

## 4. Firestore data model

Use root collections and separate membership documents. Do not embed unbounded arrays of tasks, notes, or members in workspace documents.

### `users/{uid}`
```json
{
  "displayName": "string",
  "email": "string",
  "photoURL": "string|null",
  "createdAt": "Timestamp",
  "updatedAt": "Timestamp"
}
```

### `workspaces/{workspaceId}`
```json
{
  "name": "string",
  "ownerId": "uid",
  "createdAt": "Timestamp",
  "updatedAt": "Timestamp"
}
```
Do not store an unrestricted list of members in this document.

### `workspaces/{workspaceId}/members/{uid}`
```json
{
  "uid": "uid",
  "displayName": "string",
  "photoURL": "string|null",
  "role": "owner|member",
  "joinedAt": "Timestamp"
}
```
Member profile snapshots are only display convenience. Avoid storing email unless genuinely needed.

### `workspaces/{workspaceId}/invites/{inviteId}`
```json
{
  "codeHash": "string",
  "createdBy": "uid",
  "expiresAt": "Timestamp",
  "maxUses": 10,
  "useCount": 0,
  "revoked": false,
  "createdAt": "Timestamp"
}
```
Rules and implementation must prevent members from altering owner, role, code hash, expiry, or counters except allowed owner operations. Re-evaluate whether invite code mechanism is safe enough under client-only constraints.

### `tasks/{taskId}`
```json
{
  "title": "string",
  "description": "string",
  "status": "todo|doing|done",
  "priority": "low|normal|high",
  "dueDate": "Timestamp|null",
  "ownerId": "uid|null",
  "assigneeId": "uid|null",
  "createdBy": "uid",
  "workspaceId": "workspaceId|null",
  "createdAt": "Timestamp",
  "updatedAt": "Timestamp"
}
```
For personal tasks: workspaceId null, ownerId = authenticated UID, assigneeId = UID.
For shared tasks: workspaceId set, ownerId null (or omit consistently), assigneeId must be null or a workspace member.

### `notes/{noteId}`
```json
{
  "content": "string",
  "ownerId": "uid|null",
  "workspaceId": "workspaceId|null",
  "visibility": "personal|shared",
  "isPinned": false,
  "isArchived": false,
  "createdBy": "uid",
  "createdAt": "Timestamp",
  "updatedAt": "Timestamp"
}
```
Personal note: ownerId UID, workspaceId null, visibility personal.
Shared note: ownerId null (or omit consistently), workspaceId set, visibility shared.

### Data invariants
- Every personal document has ownerId = current user and workspaceId = null.
- Every shared document has workspaceId set, ownerId null, visibility shared for notes.
- Never change a personal document into a shared document by only changing workspaceId if rules do not permit safe transition. Prefer a controlled copy/create operation and delete the original after success.
- createdBy and createdAt immutable.
- workspaceId immutable after creation in MVP.
- Do not use client-provided role or owner values without rule validation.
- IDs should be random Firestore IDs; do not use email as document ID.

---

## 5. Query patterns and indexes

Queries must be designed around Security Rules; Rules are not filters.

### Personal tasks
- `tasks where ownerId == uid and workspaceId == null orderBy updatedAt desc`
- Today: ownerId == uid, workspaceId == null, dueDate range; client filter status as needed.
- Completed: ownerId == uid, workspaceId == null, status == done.

### Personal notes
- `notes where ownerId == uid and workspaceId == null and isArchived == false orderBy updatedAt desc`
- Pinned notes can use isPinned filter or client ordering within bounded results.
- Archive query uses isArchived == true.

### Workspace tasks
- `tasks where workspaceId == workspaceId orderBy updatedAt desc limit N`
- Assigned: workspaceId == id and assigneeId == uid.
- Use pagination (`limit`, `startAfter`) for longer lists.

### Workspace notes
- `notes where workspaceId == id and visibility == shared and isArchived == false orderBy updatedAt desc limit N`

### Indexes
Create `firestore.indexes.json` for combinations required by these queries. Start with the indexes surfaced by emulator/console errors, then commit definitions. Avoid over-indexing fields unused in queries.

---

## 6. Firestore Security Rules — mandatory design

Rules must be deny-by-default. Security Rules are part of MVP, not a post-launch task.

### Helper functions (conceptual)
- `signedIn()`
- `isSelf(uid)`
- `isWorkspaceMember(workspaceId)`
- `isWorkspaceOwner(workspaceId)`
- `validPersonalTask()`
- `validSharedTask(workspaceId)`
- `validPersonalNote()`
- `validSharedNote(workspaceId)`

### Users
- Authenticated user may read/write own profile document only.
- If workspace members need profile display, use member snapshots in membership documents, not unrestricted user profile reads.
- Restrict fields and field types; users may only update safe profile fields.

### Workspace
- Read workspace only if member.
- Create workspace only when ownerId equals current UID.
- Update workspace only by owner; ownerId immutable.
- Delete only by owner, with safe deletion strategy.
- Members cannot add themselves to membership documents except through a validated invite path.
- Membership roles cannot be changed by members.
- Owner membership document must exist and have owner role.

### Task rules
- Personal task: authenticated user can read/write/delete only if ownerId equals UID and workspaceId is null.
- Shared task: member can read. Member create/update/delete allowed under policy, but must preserve workspaceId and createdBy and validate assignee membership.
- Prevent personal/shared scope switching through update.
- Validate title length, status enum, priority enum, and field types.
- Reject unknown fields where practical.

### Note rules
- Personal notes: owner only.
- Shared notes: workspace members only.
- Prevent visibility/workspaceId/ownerId scope changes through update.
- Validate content length, boolean fields, and field types.
- createdBy and createdAt immutable.

### Invite rules
- Only owner creates/revokes invite.
- Join path must not let arbitrary users create membership documents without a valid invite.
- Security Rules cannot perform trusted cryptographic operations or safely execute complex server-side workflows. Design invite joins conservatively and test abuse cases.
- If rules cannot securely validate join flow, defer invite links in MVP and use owner-managed member addition with a limited procedure rather than weaken rules.

### Testing
- Use Firebase Emulator Suite and `@firebase/rules-unit-testing`.
- Test authenticated and unauthenticated requests.
- Test cross-user personal document reads/writes.
- Test non-member workspace reads/writes.
- Test self-promotion to owner.
- Test assignment to non-member.
- Test changing workspaceId, ownerId, createdBy, visibility.
- Test invite replay, expired invite, revoked invite, use-limit bypass.
- Test deleting workspace/member documents.

---

## 7. Free-tier safety and usage management

- Keep project on Spark. Do not add billing account.
- Use Firestore free quota as a hard design target:
  - 1 GiB stored data
  - 50,000 document reads/day
  - 20,000 document writes/day
  - 20,000 document deletes/day
  - 10 GiB outbound data/month
- Firebase Hosting free quota: target under 10 GB stored and 360 MB/day transfer (verify current Hosting limits before launch).
- Google sign-in is included in Firebase Authentication's no-cost options; do not enable phone authentication or Identity Platform upgrade.
- Avoid Cloud Functions and services requiring Blaze.
- Do not enable paid backup, PITR, TTL deletion, or paid features.
- Firestore listeners should be scoped, bounded, and cleaned up.
- Use pagination for lists.
- Avoid excessive writes: only update documents on actual changes.
- Avoid polling.
- Do not log sensitive note/task content to console.
- Monitor Firebase console usage.
- Understand that Spark quotas can suspend individual services after quota is exceeded until the quota period resets; this is not an automatic bill, but can affect availability.
- Hosting transfer limits and Firebase terms can change; verify quotas at deployment time.

---

## 8. Folder structure

```text
little-desk/
  public/
  src/
    app/
      App.jsx
      router.jsx
      AuthGate.jsx
    components/
      layout/
        AppShell.jsx
        Sidebar.jsx
        MobileNav.jsx
        WorkspaceSwitcher.jsx
      capture/
        QuickCapture.jsx
      tasks/
        TaskList.jsx
        TaskItem.jsx
        TaskEditor.jsx
        TaskFilters.jsx
      notes/
        NotesList.jsx
        NoteCard.jsx
        NoteEditor.jsx
      workspace/
        WorkspaceOverview.jsx
        WorkspaceSettings.jsx
        MemberList.jsx
        InvitePanel.jsx
      common/
        EmptyState.jsx
        LoadingState.jsx
        ErrorState.jsx
        ConfirmDialog.jsx
    pages/
      LoginPage.jsx
      InboxPage.jsx
      TodayPage.jsx
      UpcomingPage.jsx
      TasksPage.jsx
      NotesPage.jsx
      CompletedPage.jsx
      ArchivedPage.jsx
      WorkspacePage.jsx
      JoinWorkspacePage.jsx
      SettingsPage.jsx
      NotFoundPage.jsx
    contexts/
      AuthContext.jsx
    hooks/
      useAuth.js
      usePersonalTasks.js
      usePersonalNotes.js
      useWorkspace.js
      useWorkspaceTasks.js
      useWorkspaceNotes.js
    services/
      firebase.js
      authService.js
      taskService.js
      noteService.js
      workspaceService.js
      inviteService.js
    utils/
      dateUtils.js
      validation.js
      inviteCode.js
    styles/
      index.css
  firebase.json
  firestore.rules
  firestore.indexes.json
  .env.example
  README.md
```

Keep Firestore access inside services/hooks; avoid scattering raw SDK calls throughout UI components.

---

## 9. Implementation milestones and agent tasks

### Milestone 0 — Repo and environment
1. Create Vite React JS project.
2. Install dependencies.
3. Configure Tailwind and Lucide.
4. Set up `.env.example` and Firebase initialization.
5. Add routing and shell layout.
6. Configure Firebase Emulator Suite.
7. Add README with local setup instructions.
**Acceptance:** app starts locally, emulator config works, no secret/API key committed beyond normal Firebase web config (Firebase web config is not a secret; Rules protect data).

### Milestone 1 — Auth and profiles
1. Enable Google provider in Firebase Console.
2. Implement sign-in and sign-out.
3. Implement auth state listener.
4. Create/update profile on sign-in.
5. Build login and profile settings screens.
6. Protect app routes.
**Acceptance:** login works, auth state persists, signed-out user cannot access app pages.

### Milestone 2 — Personal capture and tasks
1. Quick Capture component.
2. Create personal task.
3. Task list and task item.
4. Task editor.
5. Status, priority, due date.
6. Today/Upcoming/Completed views.
7. Personal task query hooks and pagination.
8. Implement rules and rules tests.
**Acceptance:** user CRUDs own tasks; other users cannot read them.

### Milestone 3 — Personal notes
1. Note capture and editor.
2. Notes list.
3. Pin/unpin.
4. Archive/unarchive.
5. Delete with confirmation.
6. Client-side search over loaded notes.
7. Implement note rules/tests.
**Acceptance:** note operations work and personal note privacy is verified.

### Milestone 4 — Workspace and membership
1. Workspace create/list/switch.
2. Owner membership creation.
3. Workspace settings/rename.
4. Member list.
5. Invite flow design review against rules.
6. Implement secure invite flow or owner-managed fallback.
7. Workspace deletion strategy.
**Acceptance:** user can create multiple workspaces and access only workspaces they belong to; membership cannot be forged.

### Milestone 5 — Shared tasks and notes
1. Shared task CRUD.
2. Assignment selector scoped to workspace members.
3. Shared note CRUD.
4. Workspace overview.
5. Realtime listeners with cleanup.
6. Query indexes and pagination.
7. Security Rules tests.
**Acceptance:** members collaborate in realtime; non-members cannot access; member cannot assign task to non-member.

### Milestone 6 — UX polish
1. Responsive layout.
2. Keyboard shortcuts (capture, search, escape).
3. Loading/empty/error states.
4. Optimistic updates only where safe; rollback on failure.
5. Toasts.
6. Accessibility and focus states.
7. Search and filter behavior.
**Acceptance:** usable on desktop and mobile; no duplicate listener or stale data bugs.

### Milestone 7 — Final QA and deployment
1. Review all Security Rules.
2. Run Emulator Suite tests.
3. Test with at least 3 separate accounts.
4. Verify personal/shared boundaries.
5. Verify invite abuse cases.
6. Review query indexes.
7. Check usage/quota plan and Firebase Spark plan.
8. Build production bundle.
9. Deploy Hosting.
10. Smoke-test deployed app.
**Acceptance:** app deployed, security tests pass, billing account not linked, Spark plan confirmed.

---

## 10. Definition of Done

- Google sign-in works.
- Personal Inbox, tasks and notes work.
- Notes can be pinned and archived.
- Tasks support status, priority, due date and optional assignment.
- User can create multiple workspaces.
- Invite/join flow works securely or is replaced with documented safer fallback.
- Workspace tasks and notes are shared and realtime.
- Users can assign tasks only to workspace members.
- Security Rules deny cross-user and non-member access.
- Security Rules tests run in CI/local and pass.
- App responsive and keyboard-friendly.
- Firebase Hosting deployment works.
- Firebase project remains on Spark with no billing account.
- No feature depends on Cloud Functions, Storage, paid APIs or external backend.

---

## 11. Suggested UI styling

- Background: warm off-white / paper.
- Main text: charcoal.
- Accent: muted olive.
- Secondary: sand / beige.
- Small, subtle borders; no heavy shadows.
- Typography: Geist or Inter.
- Use lowercase branding (`little desk.`).
- Favor whitespace, plain lists, quiet icons.
- Avoid excessive cards, gradients, gamification, charts.
- Keep Quick Capture visually prominent.

---

## 12. AI agent working instructions

- Read this plan fully before implementation.
- Implement one milestone at a time; do not skip ahead.
- At each milestone, report changed files, implementation details, tests run, unresolved issues and acceptance status.
- Do not silently change the approved architecture or requirements.
- Do not introduce paid Firebase services or billing.
- Do not use Cloud Functions, Cloud Run, Storage, App Hosting, Firebase AI, external APIs, email providers or other backend services.
- Do not weaken Security Rules to make UI flows work.
- If an invitation/security feature cannot be implemented safely with client-only Firebase and Rules, stop and propose the safer fallback; do not bypass authorization.
- Use JavaScript, not TypeScript.
- Keep code modular, accessible, responsive and documented.
- Do not store secrets in frontend. Firebase web config is public by design; access control must come from Security Rules.
- Update README and tests alongside implementation.
