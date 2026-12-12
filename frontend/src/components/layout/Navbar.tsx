import { useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { LogOut, Menu, Ticket, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { EASE_MARQUEE, SPRING_PILL } from '../../lib/motion';
import { Button } from '../common/Button';

export function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    setMobileOpen(false);
    logout();
    navigate('/login');
  };

  const navItems = isAuthenticated
    ? [
        { to: '/events', label: 'Events' },
        { to: '/my-bookings', label: 'My Bookings' },
        ...(isAdmin ? [{ to: '/admin/events', label: 'Admin' }] : []),
      ]
    : [];

  return (
    <header className="sticky top-0 z-40 border-b border-hairline bg-surface/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1600px] items-center justify-between gap-4 px-4 sm:px-8 lg:px-12">
        <Link
          to="/"
          onClick={() => setMobileOpen(false)}
          className="flex items-center gap-2.5 font-display text-lg font-extrabold tracking-tight text-ink"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-marquee text-white shadow-sm">
            <Ticket className="h-4 w-4" strokeWidth={2.25} aria-hidden="true" />
          </span>
          <span>EventPass</span>
        </Link>

        {isAuthenticated ? (
          <>
            {/* Desktop nav with sliding layoutId underline */}
            <nav className="hidden items-center gap-6 md:flex" aria-label="Main">
              {navItems.map((item) => {
                const isActive =
                  pathname === item.to ||
                  (item.to === '/events' && pathname.startsWith('/events/'));
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={`relative whitespace-nowrap px-1 py-5 text-sm font-medium transition ${
                      isActive ? 'text-ink' : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    {item.label}
                    {isActive && (
                      <motion.span
                        layoutId="ep-nav-underline"
                        transition={SPRING_PILL}
                        className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-marquee"
                      />
                    )}
                  </NavLink>
                );
              })}

              <div className="ml-1 flex items-center gap-2.5 border-l border-hairline pl-5">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-ink text-xs font-bold text-white">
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
                <span>Log out</span>
              </Button>
            </nav>

            {/* Mobile hamburger */}
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileOpen}
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-hairline bg-surface text-ink transition hover:bg-canvas md:hidden"
            >
              {mobileOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </>
        ) : (
          <nav className="flex items-center gap-2" aria-label="Authentication">
            <Link
              to="/login"
              className="rounded-lg px-3.5 py-2 text-sm font-medium text-ink-muted transition hover:bg-slate-100 hover:text-ink"
            >
              Sign in
            </Link>
            <Link
              to="/register"
              className="rounded-lg bg-marquee px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-marquee-hover hover:shadow-glow"
            >
              Sign up
            </Link>
          </nav>
        )}
      </div>

      {/* Animated mobile drawer */}
      <AnimatePresence>
        {isAuthenticated && mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22, ease: EASE_MARQUEE }}
            className="overflow-hidden border-t border-hairline bg-surface md:hidden"
          >
            <nav
              className="flex flex-col gap-1 px-4 py-3"
              aria-label="Mobile navigation"
            >
              {navItems.map((item) => {
                const isActive = pathname === item.to;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileOpen(false)}
                    className={`rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                      isActive
                        ? 'bg-marquee-soft text-marquee'
                        : 'text-ink hover:bg-canvas'
                    }`}
                  >
                    {item.label}
                  </NavLink>
                );
              })}

              <div className="mt-2 flex items-center justify-between border-t border-hairline pt-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-ink text-xs font-bold text-white">
                    {(user?.name ?? 'U').charAt(0).toUpperCase()}
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-ink">{user?.name}</p>
                    <p className="text-xs text-ink-subtle">{user?.email}</p>
                  </div>
                </div>
                <Button variant="ghost" size="sm" onClick={handleLogout}>
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  <span>Log out</span>
                </Button>
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
