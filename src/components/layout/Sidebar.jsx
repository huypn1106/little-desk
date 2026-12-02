import { NavLink } from 'react-router-dom';
import {
  CheckSquare,
  StickyNote,
  CheckCircle2,
  Archive,
} from 'lucide-react';
import { WorkspaceSwitcher } from './WorkspaceSwitcher';
import { UserNavFooter } from './UserNavFooter';

export const PERSONAL_NAV_ITEMS = [
  { to: '/tasks', label: 'My Tasks', icon: CheckSquare },
  { to: '/notes', label: 'My Notes', icon: StickyNote },
  { to: '/completed', label: 'Completed', icon: CheckCircle2 },
  { to: '/archived', label: 'Archived', icon: Archive },
];

function navLinkClass({ isActive }) {
  return `flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors ${
    isActive
      ? 'bg-olive-soft font-semibold text-olive'
      : 'font-medium text-charcoal-muted hover:bg-sand hover:text-charcoal'
  }`;
}

export function Sidebar({ workspaces = [], onCreateWorkspace }) {
  return (
    <aside className="hidden w-64 shrink-0 border-r border-dashed border-border bg-paper md:flex md:flex-col">
      <div className="flex h-16 items-center px-6">
        <NavLink to="/tasks" className="text-lg font-extrabold tracking-tight text-charcoal">
          dear<span className="text-olive">.</span>someday<span className="text-olive">.</span>
        </NavLink>
      </div>

      <nav aria-label="Personal navigation" className="flex-1 overflow-y-auto px-3.5 py-2">
        <div className="px-3 text-[11px] font-bold tracking-wider text-charcoal-muted uppercase">
          Personal
        </div>
        <div className="mt-2 space-y-0.5">
          {PERSONAL_NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} className={navLinkClass}>
              <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} />
              <span>{label}</span>
            </NavLink>
          ))}
        </div>

        <WorkspaceSwitcher
          workspaces={workspaces}
          onCreateWorkspace={onCreateWorkspace}
        />

        <div className="mt-7 px-3 text-[11px] text-charcoal-muted">
          <span className="font-semibold text-charcoal">Shortcuts:</span>{' '}
          <kbd className="rounded-md border border-border bg-sand px-1.5 py-0.5 font-medium">c</kbd>{' '}
          capture ·{' '}
          <kbd className="rounded-md border border-border bg-sand px-1.5 py-0.5 font-medium">/</kbd>{' '}
          search ·{' '}
          <kbd className="rounded-md border border-border bg-sand px-1.5 py-0.5 font-medium">Esc</kbd>
        </div>
      </nav>

      <UserNavFooter />
    </aside>
  );
}
