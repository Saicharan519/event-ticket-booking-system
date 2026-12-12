import { Link } from 'react-router-dom';
import { Ticket } from 'lucide-react';

export function Footer() {
  return (
    <footer className="mt-auto border-t border-hairline bg-surface">
      <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-4 px-4 py-7 text-xs text-ink-muted sm:px-8 lg:px-12">
        <div className="flex items-center gap-2.5">
          <span className="flex h-6 w-6 items-center justify-center rounded-md bg-marquee text-white">
            <Ticket className="h-3.5 w-3.5" strokeWidth={2.25} aria-hidden="true" />
          </span>
          <span className="font-display text-sm font-bold text-ink">EventPass</span>
          <span className="hidden text-ink-subtle sm:inline">
            Live concerts, sports, comedy &amp; summits across India.
          </span>
        </div>

        <nav aria-label="Footer" className="flex flex-wrap items-center gap-5">
          <Link to="/events" className="transition hover:text-ink">
            Explore events
          </Link>
          <Link to="/my-bookings" className="transition hover:text-ink">
            Wallet &amp; bookings
          </Link>
          <Link to="/login" className="transition hover:text-ink">
            Sign in
          </Link>
          <Link to="/register" className="transition hover:text-ink">
            Create account
          </Link>
        </nav>
      </div>
    </footer>
  );
}
