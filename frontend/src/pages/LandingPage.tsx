import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CalendarCheck2,
  CheckCircle2,
  MapPin,
  ShieldCheck,
  Ticket,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCity } from '../context/CityContext';
import { useReveal } from '../hooks/useReveal';
import { Button } from '../components/common/Button';
import type { EventCategory } from '../types';

const BENTO_CATEGORIES: Array<{
  category: EventCategory;
  title: string;
  subtitle: string;
  poster: string;
  span: string;
}> = [
  {
    category: 'CONCERT',
    title: 'Concerts & indie tours',
    subtitle: 'Open-air festivals, acoustic nights, and arena headliners',
    poster: '/posters/concert.jpg',
    span: 'md:col-span-7',
  },
  {
    category: 'SPORTS',
    title: 'Stadium sports',
    subtitle: 'Floodlit cricket clashes and championship finals',
    poster: '/posters/sports.jpg',
    span: 'md:col-span-5',
  },
  {
    category: 'CONFERENCE',
    title: 'Tech & design summits',
    subtitle: 'Engineering conferences, workshops, and keynote rooms',
    poster: '/posters/conference.jpg',
    span: 'md:col-span-4',
  },
  {
    category: 'THEATRE',
    title: 'Theatre & storytelling',
    subtitle: 'Classic auditorium drama and contemporary stage plays',
    poster: '/posters/theatre.jpg',
    span: 'md:col-span-4',
  },
  {
    category: 'OTHER',
    title: 'Comedy & culture',
    subtitle: 'Intimate stand-up sets and weekend cultural evenings',
    poster: '/posters/other.jpg',
    span: 'md:col-span-4',
  },
];

const FEATURED_CITIES = [
  { name: 'Mumbai', venueHint: 'Mahalaxmi Racecourse & NCPA' },
  { name: 'Bengaluru', venueHint: 'BIEC & Koramangala Stages' },
  { name: 'Hyderabad', venueHint: 'Rajiv Gandhi Stadium & Shilpakala' },
  { name: 'Delhi NCR', venueHint: 'Kamani Auditorium & JLN' },
  { name: 'Chennai', venueHint: 'Music Academy & Chepauk' },
  { name: 'Pune', venueHint: 'Bal Gandharva & Balewadi' },
];

export function LandingPage() {
  const { isAuthenticated } = useAuth();
  const { setSelectedCity } = useCity();
  const navigate = useNavigate();

  const bentoReveal = useReveal<HTMLElement>();
  const stepsReveal = useReveal<HTMLElement>();

  const handleExploreCity = (city: string) => {
    setSelectedCity(city);
    navigate(isAuthenticated ? '/events' : '/login');
  };

  const handleExploreCategory = (category: EventCategory) => {
    navigate(
      isAuthenticated ? `/events?category=${category}` : '/login'
    );
  };

  return (
    <div className="bg-canvas">
      {/* Light, airy editorial hero with layered floating ticket showcase */}
      <section className="overflow-hidden border-b border-hairline bg-gradient-to-b from-[#EEF1F8] via-[#F5F6FA] to-canvas">
        <div className="mx-auto grid max-w-[1600px] grid-cols-1 items-center gap-12 px-4 py-14 sm:px-8 lg:grid-cols-12 lg:px-12 lg:py-20">
          <div className="lg:col-span-6">
            <h1 className="ep-animate-hero text-4xl font-extrabold leading-[1.06] tracking-tight text-ink sm:text-5xl lg:text-[56px]">
              Book India&apos;s best{' '}
              <span className="text-marquee">live stages</span> in seconds.
            </h1>

            <p className="ep-animate-hero-delay-1 mt-5 max-w-lg text-base leading-relaxed text-ink-muted sm:text-lg">
              Concerts, tech summits, floodlit T20 matches, and theatre across
              Mumbai, Bengaluru, Hyderabad, Delhi NCR, Chennai, and Pune—priced
              natively in ₹ with real-time seat protection.
            </p>

            <div className="ep-animate-hero-delay-2 mt-8 flex flex-wrap items-center gap-3">
              {isAuthenticated ? (
                <Link to="/events">
                  <Button size="lg">
                    <span>Explore upcoming events</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </Link>
              ) : (
                <>
                  <Link to="/register">
                    <Button size="lg">
                      <span>Get started free</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </Link>
                  <Link to="/login">
                    <Button variant="secondary" size="lg">
                      Sign in
                    </Button>
                  </Link>
                </>
              )}
            </div>

            <div className="ep-animate-hero-delay-2 mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-ink-muted">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-status-open" aria-hidden="true" />
                Zero overselling concurrency guard
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-status-open" aria-hidden="true" />
                Locked-in ₹ price history
              </span>
            </div>
          </div>

          {/* Floating layered ticket & poster composition (inspired by pttrns + District) */}
          <div className="relative mx-auto w-full max-w-lg lg:col-span-6 lg:max-w-none">
            <div className="relative h-[370px] sm:h-[420px]">
              {/* Back left: Sports card */}
              <div className="ep-float-slow absolute left-0 top-6 w-[62%] overflow-hidden rounded-xl border border-white/80 bg-surface shadow-xl">
                <div className="aspect-[16/10] w-full overflow-hidden">
                  <img
                    src="/posters/sports.jpg"
                    alt="Floodlit cricket stadium"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="p-3.5">
                  <p className="text-[11px] font-medium text-marquee">
                    Hyderabad, Telangana
                  </p>
                  <p className="mt-0.5 truncate font-display text-sm font-bold text-ink">
                    Deccan Premier T20 Clash
                  </p>
                  <p className="mt-1 text-xs font-semibold tabular-nums text-ink-muted">
                    ₹799.00 · 450 seats left
                  </p>
                </div>
              </div>

              {/* Front right: Concert hero pass */}
              <div className="ep-float-delayed absolute right-0 top-0 z-10 w-[64%] overflow-hidden rounded-xl border border-hairline bg-surface shadow-2xl">
                <div className="relative aspect-[16/10] w-full overflow-hidden">
                  <img
                    src="/posters/concert.jpg"
                    alt="Live music festival stage"
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute left-3 top-3 rounded-md bg-surface/95 px-2 py-1 text-center shadow-sm">
                    <span className="block text-[9px] font-bold text-marquee">
                      DEC
                    </span>
                    <span className="font-display text-sm font-extrabold leading-none text-ink">
                      22
                    </span>
                  </div>
                </div>
                <div className="p-4">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted">
                      <MapPin className="h-3 w-3 text-marquee" aria-hidden="true" />
                      Mumbai
                    </span>
                    <span className="rounded-full bg-teal-50 px-2 py-0.5 text-[10px] font-semibold text-status-open">
                      Selling fast
                    </span>
                  </div>
                  <p className="mt-1 font-display text-base font-bold text-ink">
                    Indie Echoes: Monsoon Tour
                  </p>
                  <div className="mt-3 flex items-center justify-between border-t border-hairline pt-2.5">
                    <span className="font-display text-base font-extrabold tabular-nums text-ink">
                      ₹1,499.00
                    </span>
                    <span className="rounded-md bg-marquee px-2.5 py-1 text-xs font-semibold text-white">
                      Book tickets
                    </span>
                  </div>
                </div>
              </div>

              {/* Bottom floating confirmation stub */}
              <div className="ep-animate-hero-delay-2 absolute bottom-2 left-8 z-20 flex items-center gap-3 rounded-xl border border-hairline bg-surface px-4 py-3 shadow-lg">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-teal-50 text-status-open">
                  <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="font-display text-xs font-bold text-ink">
                    2 tickets confirmed
                  </p>
                  <p className="text-[11px] tabular-nums text-ink-muted">
                    Locked at ₹2,998.00 · Cancel anytime before show
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Editorial Bento Categories */}
      <section
        ref={bentoReveal.ref}
        className={`ep-reveal mx-auto max-w-[1600px] px-4 py-16 sm:px-8 lg:px-12 ${
          bentoReveal.visible ? 'is-visible' : ''
        }`}
      >
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-extrabold text-ink sm:text-3xl">
              Curated live categories
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              Sample preview of the five event categories supported across EventPass.
            </p>
          </div>
          <Link
            to={isAuthenticated ? '/events' : '/login'}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-marquee hover:text-marquee-hover"
          >
            <span>View all events</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
          {BENTO_CATEGORIES.map((item) => (
            <button
              key={item.category}
              type="button"
              onClick={() => handleExploreCategory(item.category)}
              className={`group relative h-60 overflow-hidden rounded-xl text-left ${item.span}`}
            >
              <img
                src={item.poster}
                alt={item.title}
                className="h-full w-full object-cover transition duration-500 ease-out group-hover:scale-[1.04]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-ink/90 via-ink/35 to-transparent transition group-hover:from-ink/95" />
              <div className="absolute inset-x-0 bottom-0 p-5 text-white">
                <h3 className="text-xl font-bold">{item.title}</h3>
                <p className="mt-1 text-xs text-slate-200">{item.subtitle}</p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Cities Across India */}
      <section className="border-y border-hairline bg-surface py-14">
        <div className="mx-auto max-w-[1600px] px-4 sm:px-8 lg:px-12">
          <h2 className="text-2xl font-extrabold text-ink">
            Happening across India
          </h2>
          <p className="mt-1 text-sm text-ink-muted">
            Pick a city to jump straight into upcoming local events.
          </p>

          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURED_CITIES.map((city) => (
              <button
                key={city.name}
                type="button"
                onClick={() => handleExploreCity(city.name)}
                className="group flex items-center justify-between rounded-xl border border-hairline bg-canvas p-4 text-left transition hover:border-marquee/50 hover:bg-surface"
              >
                <div>
                  <p className="flex items-center gap-1.5 font-display text-base font-bold text-ink group-hover:text-marquee">
                    <MapPin className="h-4 w-4 text-marquee" aria-hidden="true" />
                    {city.name}
                  </p>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    {city.venueHint}
                  </p>
                </div>
                <ArrowRight
                  className="h-4 w-4 text-ink-subtle transition group-hover:translate-x-0.5 group-hover:text-marquee"
                  aria-hidden="true"
                />
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* How EventPass Works (01 / 02 / 03 sequence) */}
      <section
        ref={stepsReveal.ref}
        className={`ep-reveal mx-auto max-w-[1600px] px-4 py-16 sm:px-8 lg:px-12 ${
          stepsReveal.visible ? 'is-visible' : ''
        }`}
      >
        <h2 className="text-2xl font-extrabold text-ink sm:text-3xl">
          Designed for stress-free ticket drops
        </h2>
        <div className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-3">
          <div className="border-t-2 border-ink pt-4">
            <span className="font-display text-xs font-bold text-marquee">
              01
            </span>
            <h3 className="mt-2 flex items-center gap-2 text-lg font-bold text-ink">
              <MapPin className="h-4 w-4 text-ink-muted" aria-hidden="true" />
              Search by city, venue, or ₹ budget
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted">
              Filter live upcoming shows by city, category, date window, or
              price range without ever seeing expired events.
            </p>
          </div>

          <div className="border-t-2 border-ink pt-4">
            <span className="font-display text-xs font-bold text-marquee">
              02
            </span>
            <h3 className="mt-2 flex items-center gap-2 text-lg font-bold text-ink">
              <Ticket className="h-4 w-4 text-ink-muted" aria-hidden="true" />
              Atomic seat locking
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted">
              Simultaneous requests never oversell seats. Your ticket unit price
              is captured permanently at the moment you book.
            </p>
          </div>

          <div className="border-t-2 border-ink pt-4">
            <span className="font-display text-xs font-bold text-marquee">
              03
            </span>
            <h3 className="mt-2 flex items-center gap-2 text-lg font-bold text-ink">
              <CalendarCheck2 className="h-4 w-4 text-ink-muted" aria-hidden="true" />
              Cancel anytime before showtime
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted">
              Change of plans? Cancel your own booking before the event starts
              and your seats return to public inventory automatically.
            </p>
          </div>
        </div>
      </section>

      {/* Clean Footer */}
      <footer className="border-t border-hairline bg-surface py-8">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-4 px-4 text-xs text-ink-muted sm:px-8 lg:px-12">
          <p className="font-display text-sm font-bold text-ink">EventPass</p>
          <div className="flex items-center gap-5">
            <Link to="/events" className="hover:text-ink">
              Events
            </Link>
            <Link to="/login" className="hover:text-ink">
              Sign in
            </Link>
            <Link to="/register" className="hover:text-ink">
              Create account
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
