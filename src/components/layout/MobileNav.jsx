import { useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { PERSONAL_NAV_ITEMS } from './Sidebar';
import { WorkspaceSwitcher } from './WorkspaceSwitcher';
import { UserNavFooter } from './UserNavFooter';

export function MobileNav({ workspaces = [], onCreateWorkspace }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open]);

  return (
    <header className="border-b border-dashed border-border bg-paper md:hidden">
      <div className="flex h-14 items-center justify-between px-4">
        <NavLink to="/tasks" className="text-base font-extrabold tracking-tight text-charcoal">
          dear<span className="text-olive">.</span>someday<span className="text-olive">.</span>
        </NavLink>
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-expanded={open}
          aria-label={open ? 'Close navigation menu' : 'Open navigation menu'}
          className="rounded-full border border-border bg-paper p-2 text-charcoal hover:bg-sand"
        >
          {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </div>

      {open ? (
        <nav
          aria-label="Mobile navigation"
          className="border-t border-dashed border-border bg-paper px-3.5 pt-3"
        >
          <div className="space-y-0.5">
            {PERSONAL_NAV_ITEMS.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm ${
                    isActive
                      ? 'bg-olive-soft font-semibold text-olive'
                      : 'font-medium text-charcoal-muted hover:bg-sand hover:text-charcoal'
                  }`
                }
              >
                <Icon className="h-4 w-4" strokeWidth={1.75} />
                <span>{label}</span>
              </NavLink>
            ))}
          </div>

          <WorkspaceSwitcher
            workspaces={workspaces}
            onCreateWorkspace={onCreateWorkspace}
            onNavigate={() => setOpen(false)}
          />

          <div className="mt-3">
            <UserNavFooter onNavigate={() => setOpen(false)} />
          </div>
        </nav>
      ) : null}
    </header>
  );
}
