import { Link, Outlet } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../common/Button';

export function AdminRoute() {
  const { isAdmin } = useAuth();
  if (!isAdmin) {
    return (
      <main className="mx-auto max-w-lg px-4 py-20 text-center">
        <h1 className="text-2xl font-bold text-slate-900">Access Denied</h1>
        <p className="mt-2 text-sm text-slate-600">
          You need administrator permissions to view this page.
        </p>
        <div className="mt-6">
          <Link to="/events">
            <Button variant="secondary">Back to Events</Button>
          </Link>
        </div>
      </main>
    );
  }
  return <Outlet />;
}
