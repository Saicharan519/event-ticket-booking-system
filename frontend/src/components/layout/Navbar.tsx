import { Link, NavLink, useNavigate } from 'react-router-dom';
import { LogOut, MapPin, Ticket } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCity } from '../../context/CityContext';
import { INDIAN_CITIES } from '../../types';
import { Button } from '../common/Button';

export function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { selectedCity, setSelectedCity } = useCity();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `relative whitespace-nowrap px-1 py-5 text-sm font-medium transition ${
      isActive
        ? 'text-ink after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-marquee'
        : 'text-ink-muted hover:text-ink'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-hairline bg-surface/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-[1600px] items-center justify-between gap-4 px-4 sm:px-8 lg:px-12">
        <div className="flex items-center gap-6">
          <Link
            to="/"
            className="flex items-center gap-2 font-display text-lg font-extrabold tracking-tight text-ink"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-marquee text-white">
              <Ticket className="h-4 w-4" strokeWidth={2.25} aria-hidden="true" />
            </span>
            <span>EventPass</span>
          </Link>

          {isAuthenticated && (
            <div className="relative hidden items-center md:flex">
              <MapPin
                className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-marquee"
                aria-hidden="true"
              />
              <select
                aria-label="Select city"
                value={selectedCity}
                onChange={(e) => setSelectedCity(e.target.value)}
                className="rounded-full border border-hairline bg-canvas py-1.5 pl-8 pr-7 text-xs font-medium text-ink transition hover:border-slate-300 focus:border-marquee focus:bg-surface"
              >
                <option value="">All cities</option>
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
          <nav className="flex items-center gap-5 sm:gap-6">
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
            <div className="ml-1 hidden items-center gap-2.5 border-l border-hairline pl-4 sm:flex">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-ink text-xs font-semibold text-white">
                {(user?.name ?? 'U').charAt(0).toUpperCase()}
              </span>
              <span className="text-sm font-medium text-ink">{user?.name}</span>
              {isAdmin && (
                <span className="rounded-full bg-marquee-soft px-2 py-0.5 text-[11px] font-semibold text-marquee">
                  Admin
                </span>
              )}
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleLogout}
              className="text-ink-muted hover:text-ink"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Log out</span>
            </Button>
          </nav>
        ) : (
          <nav className="flex items-center gap-2">
            <Link
              to="/login"
              className="rounded-lg px-3.5 py-2 text-sm font-medium text-ink-muted transition hover:bg-slate-100 hover:text-ink"
            >
              Sign in
            </Link>
            <Link
              to="/register"
              className="rounded-lg bg-marquee px-4 py-2 text-sm font-medium text-white transition hover:bg-marquee-hover active:scale-[0.985]"
            >
              Sign up
            </Link>
          </nav>
        )}
      </div>
    </header>
  );
}
