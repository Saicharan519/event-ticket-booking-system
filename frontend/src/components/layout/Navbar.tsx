import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useCity } from '../../context/CityContext';
import { INDIAN_CITIES } from '../../types';
import { Button } from '../common/Button';
import { Badge } from '../common/Badge';

export function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { selectedCity, setSelectedCity } = useCity();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `rounded-lg px-3 py-1.5 text-sm font-medium transition ${
      isActive
        ? 'bg-rose-50 text-rose-700'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex items-center gap-4">
          <Link
            to={isAuthenticated ? '/events' : '/login'}
            className="flex items-center gap-2.5 text-lg font-extrabold tracking-tight text-slate-900 font-display"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-rose-500 to-rose-700 text-xs font-extrabold text-white shadow-sm shadow-rose-500/30">
              EP
            </span>
            <span className="hidden sm:inline">
              Event<span className="text-rose-600">Pass</span>
            </span>
          </Link>

          {isAuthenticated && (
            <div className="relative hidden items-center md:flex">
              <span
                className="pointer-events-none absolute left-2.5 text-rose-500"
                aria-hidden="true"
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 21s-6-5.3-6-10a6 6 0 1112 0c0 4.7-6 10-6 10z" />
                  <circle cx="12" cy="11" r="2.2" />
                </svg>
              </span>
              <select
                aria-label="Select city"
                value={selectedCity}
                onChange={(e) => setSelectedCity(e.target.value)}
                className="rounded-full border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-7 text-xs font-semibold text-slate-700 transition hover:border-slate-300 focus:border-rose-400 focus:outline-none focus:ring-2 focus:ring-rose-100"
              >
                <option value="">All Cities (India)</option>
                {INDIAN_CITIES.map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {isAuthenticated ? (
          <nav className="flex items-center gap-1 sm:gap-2">
            <NavLink to="/events" className={navLinkClass}>
              Events
            </NavLink>
            <NavLink to="/my-bookings" className={navLinkClass}>
              My Bookings
            </NavLink>
            {isAdmin && (
              <NavLink to="/admin/events" className={navLinkClass}>
                Admin
              </NavLink>
            )}
            <div className="ml-2 hidden items-center gap-2 border-l border-slate-200 pl-3 sm:flex">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-900 text-xs font-semibold text-white">
                {(user?.name ?? 'U').charAt(0).toUpperCase()}
              </span>
              <span className="text-sm font-medium text-slate-700">
                {user?.name}
              </span>
              {isAdmin && <Badge tone="rose">Admin</Badge>}
            </div>
            <Button variant="ghost" size="sm" onClick={handleLogout}>
              Log out
            </Button>
          </nav>
        ) : (
          <nav className="flex items-center gap-2">
            <Link
              to="/login"
              className="rounded-xl px-3.5 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
            >
              Sign in
            </Link>
            <Link
              to="/register"
              className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white shadow-sm shadow-rose-600/20 transition hover:bg-rose-700"
            >
              Sign up
            </Link>
          </nav>
        )}
      </div>
    </header>
  );
}
