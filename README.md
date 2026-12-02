# dear.someday.

> A little space for things on your mind.

A minimal, indie-styled personal and collaborative task/notes web app built with React, Vite, Tailwind CSS, and Firebase (**Spark plan only**: Authentication, Cloud Firestore, and Firebase Hosting).

## Features

- **Google Sign-In:** Private personal profile in `users/{uid}`; emails are never exposed in shared workspace member lists.
- **Quick Capture:** Type and press `Enter` to save (`Shift+Enter` for multiline). Switch between Task and Note, or convert existing personal items between Task and Note.
- **Personal Space:** Inbox, Today, Upcoming, My Tasks, My Notes (with pin & archive), Completed, and Archived views, plus client-side search over loaded items.
- **Shared Workspaces:** Create/join multiple workspaces via single-use/bounded SHA-256 hashed invite links (`/join/...`) or owner-managed UID addition. Realtime shared tasks (with member assignment), shared notes, and workspace overview.
- **Keyboard Shortcuts:** `c` to focus Quick Capture, `/` or `Cmd/Ctrl+K` to focus Search, `Esc` to close dialogs or unfocus inputs.

## Prerequisites

- Node.js 20+ (tested on Node 22)
- Java 17+ (required for local Firebase Firestore Emulator)

## Local Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Configure environment variables in `.env.local` (copied from `.env.example`):

   ```env
   VITE_FIREBASE_API_KEY=...
   VITE_FIREBASE_AUTH_DOMAIN=...
   VITE_FIREBASE_PROJECT_ID=...
   VITE_FIREBASE_STORAGE_BUCKET=...
   VITE_FIREBASE_MESSAGING_SENDER_ID=...
   VITE_FIREBASE_APP_ID=...
   VITE_USE_FIREBASE_EMULATORS=false
   ```

   For local emulator testing without touching production data, set `VITE_USE_FIREBASE_EMULATORS=true`.

3. Start the Vite dev server:

   ```bash
   npm run dev
   ```

## Tests & Verification

- Unit tests (date utils, validation, sorting/filtering, invite parsing, optimistic rollback):

  ```bash
  npm test
  ```

- Firestore Security Rules tests (runs against local Firestore Emulator):

  ```bash
  npm run test:rules
  ```

- Production bundle build:

  ```bash
  npm run build
  ```

## Deployment (Firebase Spark Plan)

1. Confirm your Firebase project is on the **Spark (no-cost)** plan with **no billing account linked**, and Google Sign-In is enabled in Firebase Authentication.
2. Link your Firebase project (if not already linked in `.firebaserc`):

   ```bash
   npx firebase login
   npx firebase use --add
   ```

3. Deploy Firestore rules and indexes first, then build and deploy Hosting:

   ```bash
   npx firebase deploy --only firestore
   npm run build
   npx firebase deploy --only hosting
   ```

4. Wait 1–3 minutes if any new composite indexes are still building in Firebase Console, then smoke-test the deployed URL.

## Firebase Spark Plan Constraints

- Do not link a billing account or upgrade to Blaze.
- Authentication (Google Sign-In), Cloud Firestore, and Firebase Hosting only.
- No Cloud Functions, Cloud Storage, paid APIs, or external email/indexing services.
- All Firestore listeners are scoped, bounded (`limit`), and cleaned up on unmount.
