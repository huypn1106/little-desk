import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      <h1 className="text-2xl font-bold text-charcoal">Page not found</h1>
      <p className="mt-1.5 text-sm text-charcoal-muted">
        The page you are looking for does not exist on this desk.
      </p>
      <Link
        to="/tasks"
        className="btn-primary mt-5 px-5 py-2 text-sm"
      >
        Go to My Tasks
      </Link>
    </div>
  );
}
