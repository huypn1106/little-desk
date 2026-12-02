import { createBrowserRouter, Navigate } from 'react-router-dom';
import { AuthGate } from './AuthGate';
import { AppShell } from '../components/layout/AppShell';
import { LoginPage } from '../pages/LoginPage';
import { TasksPage } from '../pages/TasksPage';
import { NotesPage } from '../pages/NotesPage';
import { CompletedPage } from '../pages/CompletedPage';
import { ArchivedPage } from '../pages/ArchivedPage';
import { WorkspacePage } from '../pages/WorkspacePage';
import { JoinWorkspacePage } from '../pages/JoinWorkspacePage';
import { SettingsPage } from '../pages/SettingsPage';
import { NotFoundPage } from '../pages/NotFoundPage';

export const router = createBrowserRouter([
  {
    path: '/login',
    element: <LoginPage />,
  },
  {
    element: <AuthGate />,
    children: [
      {
        element: <AppShell />,
        children: [
          { index: true, element: <Navigate to="/tasks" replace /> },
          { path: '/inbox', element: <Navigate to="/tasks" replace /> },
          { path: '/today', element: <Navigate to="/tasks" replace /> },
          { path: '/upcoming', element: <Navigate to="/tasks" replace /> },
          { path: '/tasks', element: <TasksPage /> },
          { path: '/notes', element: <NotesPage /> },
          { path: '/completed', element: <CompletedPage /> },
          { path: '/archived', element: <ArchivedPage /> },
          { path: '/workspaces/:workspaceId', element: <WorkspacePage /> },
          { path: '/join/:inviteCode?', element: <JoinWorkspacePage /> },
          { path: '/settings', element: <SettingsPage /> },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
]);
