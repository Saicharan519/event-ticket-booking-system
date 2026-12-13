import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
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
import { EASE_MARQUEE, HERO_ITEM_VARIANTS } from '../lib/motion';
import { Badge } from '../components/common/Badge';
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
    poster: '/posters/events/indie-echoes.webp',
    span: 'md:col-span-7',
  },
  {
    category: 'SPORTS',
    title: 'Stadium sports',
    subtitle: 'Floodlit cricket clashes and championship finals',
    poster: '/posters/events/mumbai-night-t20.webp',
    span: 'md:col-span-5',
  },
  {
    category: 'CONFERENCE',
    title: 'Tech & design summits',
    subtitle: 'Engineering conferences, workshops, and keynote rooms',
    poster: '/posters/events/typescript-summit.webp',
    span: 'md:col-span-4',
  },
  {
    category: 'THEATRE',
    title: 'Theatre & storytelling',
    subtitle: 'Classic auditorium drama and contemporary stage plays',
    poster: '/posters/events/dastangoi.webp',
    span: 'md:col-span-4',
  },
  {
    category: 'OTHER',
    title: 'Comedy & culture',
    subtitle: 'Intimate stand-up sets and weekend cultural evenings',
    poster: '/posters/events/standup-gala.webp',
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

  const handleExploreCity = (city: string) => {
    setSelectedCity(city);
    navigate(isAuthenticated ? '/events' : '/login');
  };

  const handleExploreCategory = (category: EventCategory) => {
    navigate(isAuthenticated ? `/events?category=${category}` : '/login');
  };

  return (
    <div className="bg-canvas">
      {/* Dramatic deep-navy stage hero */}
      <section className="relative overflow-hidden bg-ink text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-marquee/14 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 bottom-0 h-80 w-80 rounded-full bg-slate-300/10 blur-3xl"
        />

        <div className="relative mx-auto grid max-w-[1600px] grid-cols-1 items-center gap-12 px-4 py-14 sm:px-8 lg:grid-cols-12 lg:px-12 lg:py-20">
          <motion.div
            initial="hidden"
            animate="visible"
            className="lg:col-span-6"
          >
            <motion.h1
              custom={0}
              variants={HERO_ITEM_VARIANTS}
              className="text-4xl font-extrabold leading-[1.04] tracking-tight sm:text-5xl lg:text-[58px]"
            >
              Book India&apos;s best{' '}
              <span className="text-marquee">live stages</span> in seconds.
            </motion.h1>

            <motion.p
              custom={0.08}
              variants={HERO_ITEM_VARIANTS}
              className="mt-5 max-w-lg text-base leading-relaxed text-slate-300 sm:text-lg"
            >
              Concerts, cricket clashes, theatre, comedy, and tech summits
              across Mumbai, Bengaluru, Hyderabad, Delhi NCR, Chennai, and
              Pune—priced natively in ₹.
            </motion.p>

            <motion.div
              custom={0.14}
              variants={HERO_ITEM_VARIANTS}
              className="mt-8 flex flex-wrap items-center gap-3"
            >
              <Link to={isAuthenticated ? '/events' : '/register'}>
                <Button size="lg">
                  <span>
                    {isAuthenticated
                      ? 'Explore upcoming events'
                      : 'Explore upcoming events'}
                  </span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </Link>
              {!isAuthenticated && (
                <Link to="/login">
                  <button
                    type="button"
                    className="rounded-lg border border-white/20 bg-white/5 px-5 py-2.5 text-sm font-semibold text-white backdrop-blur-sm transition hover:border-white/40 hover:bg-white/15"
                  >
                    Sign in
                  </button>
                </Link>
              )}
            </motion.div>

            <motion.div
              custom={0.2}
              variants={HERO_ITEM_VARIANTS}
              className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-slate-300"
            >
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                Instant ticket confirmation
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                Transparent ₹ pricing
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CalendarCheck2 className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                Cancel before showtime
              </span>
            </motion.div>
          </motion.div>

          {/* Layered floating preview cards with clean non-overlapping confirmation stub */}
          <div className="relative mx-auto w-full max-w-xl lg:col-span-6 lg:max-w-none">
            <div className="flex flex-col gap-4">
              <div className="relative h-[340px] sm:h-[385px]">
                {/* Left back card */}
                <motion.div
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, delay: 0.12, ease: EASE_MARQUEE }}
                  className="absolute left-0 top-8 w-[55%] overflow-hidden rounded-card border border-white/15 bg-surface text-ink shadow-2xl"
                >
                  <div className="aspect-[16/10] w-full overflow-hidden">
                    <img
                      src="/posters/events/deccan-t20.webp"
                      alt="Floodlit cricket stadium"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="p-3.5">
                    <p className="text-[11px] font-semibold text-marquee">
                      Hyderabad, Telangana
                    </p>
                    <p className="mt-0.5 truncate font-display text-sm font-bold text-ink">
                      Deccan Premier T20 Clash
                    </p>
                    <p className="mt-1 text-xs font-semibold tabular-nums text-ink-muted">
                      From ₹799 · 450 tickets left
                    </p>
                  </div>
                </motion.div>

                {/* Right front card */}
                <motion.div
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, delay: 0.2, ease: EASE_MARQUEE }}
                  className="absolute right-0 top-0 z-10 w-[57%] overflow-hidden rounded-card border border-hairline bg-surface text-ink shadow-2xl"
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden">
                    <img
                      src="/posters/events/indie-echoes.webp"
                      alt="Live music festival stage"
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute left-3 top-3 rounded-lg bg-surface/95 px-2 py-1 text-center shadow-sm">
                      <span className="block text-[9px] font-bold text-marquee">
                        DEC
                      </span>
                      <span className="font-display text-sm font-extrabold leading-none text-ink">
                        22
                      </span>
                    </div>
                  </div>
                  <div className="p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted">
                        <MapPin className="h-3 w-3 text-marquee" aria-hidden="true" />
                        Mumbai
                      </span>
                      <Badge tone="low" pulse>
                        Selling fast
                      </Badge>
                    </div>
                    <p className="mt-1.5 font-display text-base font-bold text-ink">
                      Indie Echoes: Monsoon Tour
                    </p>
                    <div className="mt-3 flex items-center justify-between border-t border-hairline pt-2.5">
                      <span className="font-display text-base font-extrabold tabular-nums text-ink">
                        From ₹1,499
                      </span>
                      <span className="rounded-md bg-marquee px-2.5 py-1 text-xs font-semibold text-white">
                        Book tickets
                      </span>
                    </div>
                  </div>
                </motion.div>
              </div>

              {/* Cleanly anchored booking confirmation stub (zero overlap) */}
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.28, ease: EASE_MARQUEE }}
                className="flex flex-col items-center gap-1.5 sm:items-end"
              >
                <div className="flex w-fit items-center gap-3 rounded-xl border border-white/15 bg-ink-soft/90 px-4 py-2.5 text-white shadow-glass backdrop-blur-md">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400">
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="font-display text-xs font-bold">
                      2 tickets confirmed
                    </p>
                    <p className="text-[11px] tabular-nums text-slate-300">
                      Total ₹2,998 · Cancel anytime before show
                    </p>
                  </div>
                </div>
                <p className="text-[11px] text-slate-400">
                  Sample preview — sign in to browse live availability.
                </p>
              </motion.div>
            </div>
          </div>
        </div>
      </section>

      {/* Curated Live Categories Bento Grid */}
      <section className="mx-auto max-w-[1600px] px-4 py-16 sm:px-8 lg:px-12">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-extrabold text-ink sm:text-3xl">
              Curated live categories
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              Concerts, matches, comedy, theatre, and summits across India.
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
          {BENTO_CATEGORIES.map((item, idx) => (
            <motion.button
              key={item.category}
              type="button"
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.35, delay: idx * 0.05, ease: EASE_MARQUEE }}
              onClick={() => handleExploreCategory(item.category)}
              className={`ep-card-shine group relative h-60 overflow-hidden rounded-card text-left shadow-card transition-shadow duration-300 hover:shadow-card-hover ${item.span}`}
            >
              <img
                src={item.poster}
                alt={item.title}
                className="h-full w-full object-cover transition duration-500 ease-out group-hover:scale-[1.06]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-ink/90 via-ink/30 to-transparent transition group-hover:from-ink/95" />
              <div className="absolute inset-x-0 bottom-0 p-5 text-white">
                <h3 className="text-xl font-bold">{item.title}</h3>
                <p className="mt-1 text-xs text-slate-200">{item.subtitle}</p>
              </div>
            </motion.button>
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
              <motion.button
                key={city.name}
                type="button"
                whileHover={{ y: -2 }}
                transition={{ duration: 0.15 }}
                onClick={() => handleExploreCity(city.name)}
                className="group flex items-center justify-between rounded-card border border-hairline bg-canvas p-4 text-left shadow-sm transition hover:border-marquee/40 hover:bg-surface hover:shadow-card"
              >
                <div>
                  <p className="flex items-center gap-1.5 font-display text-base font-bold text-ink transition group-hover:text-marquee">
                    <MapPin className="h-4 w-4 text-marquee" aria-hidden="true" />
                    {city.name}
                  </p>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    {city.venueHint}
                  </p>
                </div>
                <ArrowRight
                  className="h-4 w-4 text-ink-subtle transition group-hover:translate-x-1 group-hover:text-marquee"
                  aria-hidden="true"
                />
              </motion.button>
            ))}
          </div>
        </div>
      </section>

      {/* How EventPass Works */}
      <section className="mx-auto max-w-[1600px] px-4 py-16 sm:px-8 lg:px-12">
        <h2 className="text-2xl font-extrabold text-ink sm:text-3xl">
          Designed for stress-free ticket drops
        </h2>
        <div className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-3">
          <div className="border-t-2 border-ink pt-4">
            <span className="font-display text-xs font-bold text-marquee">01</span>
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
            <span className="font-display text-xs font-bold text-marquee">02</span>
            <h3 className="mt-2 flex items-center gap-2 text-lg font-bold text-ink">
              <Ticket className="h-4 w-4 text-ink-muted" aria-hidden="true" />
              Instant ticket confirmation
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted">
              Simultaneous requests never oversell ticket inventory. Your ticket unit price
              is locked permanently at the moment you book.
            </p>
          </div>

          <div className="border-t-2 border-ink pt-4">
            <span className="font-display text-xs font-bold text-marquee">03</span>
            <h3 className="mt-2 flex items-center gap-2 text-lg font-bold text-ink">
              <CalendarCheck2 className="h-4 w-4 text-ink-muted" aria-hidden="true" />
              Cancel anytime before showtime
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted">
              Change of plans? Cancel your own booking before the event starts
              and your tickets return to public inventory automatically.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
