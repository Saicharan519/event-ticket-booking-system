import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Calendar, ChevronLeft, ChevronRight, MapPin } from 'lucide-react';
import type { EventItem } from '../../types';
import {
  formatCurrency,
  formatDateTime,
  isEventPast,
  stripSoldOutTag,
} from '../../utils/format';
import { EASE_MARQUEE, HERO_ITEM_VARIANTS } from '../../lib/motion';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';
import { EventPoster } from '../common/EventPoster';

interface FeaturedEventsSliderProps {
  events: EventItem[];
  onBook: (event: EventItem) => void;
  onActiveChange?: (eventId: string) => void;
}

const AUTO_INTERVAL_MS = 5500;

export function FeaturedEventsSlider({
  events,
  onBook,
  onActiveChange,
}: FeaturedEventsSliderProps) {
  const slides = events.slice(0, 5);
  const [activeIndex, setActiveIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [progressKey, setProgressKey] = useState(0);
  const [announcement, setAnnouncement] = useState('');
  const pointerStartX = useRef<number | null>(null);
  const userNavigatedRef = useRef(false);
  const isPaused = hovered || focused;

  useEffect(() => {
    setActiveIndex(0);
    setProgressKey((k) => k + 1);
  }, [slides.length]);

  useEffect(() => {
    const active = slides[activeIndex] ?? slides[0];
    if (active?.id) onActiveChange?.(active.id);
    if (userNavigatedRef.current && active) {
      setAnnouncement(
        `Slide ${activeIndex + 1} of ${slides.length}: ${stripSoldOutTag(active.name)}`
      );
    }
  }, [activeIndex, onActiveChange, slides]);

  useEffect(() => {
    if (slides.length <= 1 || isPaused) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    const timer = window.setInterval(() => {
      userNavigatedRef.current = false;
      setActiveIndex((prev) => (prev + 1) % slides.length);
      setProgressKey((k) => k + 1);
    }, AUTO_INTERVAL_MS);

    return () => window.clearInterval(timer);
  }, [slides.length, isPaused]);

  const current = slides[activeIndex] ?? slides[0];
  if (!current) return null;

  const soldOut = current.availableSeats === 0;
  const started = isEventPast(current.eventDate);
  const cleanTitle = stripSoldOutTag(current.name);

  const goTo = (index: number) => {
    userNavigatedRef.current = true;
    setActiveIndex(((index % slides.length) + slides.length) % slides.length);
    setProgressKey((k) => k + 1);
  };

  const goPrev = () => goTo(activeIndex - 1);
  const goNext = () => goTo(activeIndex + 1);

  const handleKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      goPrev();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      goNext();
    }
  };

  const handlePointerDown = (e: PointerEvent<HTMLElement>) => {
    pointerStartX.current = e.clientX;
  };

  const handlePointerUp = (e: PointerEvent<HTMLElement>) => {
    if (pointerStartX.current === null || slides.length <= 1) return;
    const deltaX = e.clientX - pointerStartX.current;
    pointerStartX.current = null;
    if (Math.abs(deltaX) >= 45) {
      if (deltaX < 0) goNext();
      else goPrev();
    }
  };

  return (
    <section
      role="region"
      aria-roledescription="carousel"
      aria-label="Featured events"
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setFocused(false);
        }
      }}
      style={{ touchAction: 'pan-y' }}
      className="bg-ink text-white outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-marquee/60"
    >
      <div className="mx-auto max-w-[1600px] px-4 pb-10 pt-6 sm:px-8 lg:px-12 lg:pb-12 lg:pt-8">
        <div className="relative overflow-hidden rounded-hero border border-white/10 bg-ink-soft shadow-2xl">
          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Left content with staggered reveal */}
            <div className="relative z-10 flex flex-col justify-between p-6 sm:p-8 lg:col-span-6 lg:p-10">
              <AnimatePresence mode="wait">
                <motion.div
                  key={current.id}
                  initial="hidden"
                  animate="visible"
                  exit={{ opacity: 0, y: -8, transition: { duration: 0.16 } }}
                >
                  <motion.div
                    custom={0}
                    variants={HERO_ITEM_VARIANTS}
                    className="flex flex-wrap items-center gap-2.5 text-xs font-medium text-slate-300"
                  >
                    <Badge tone="accent">
                      {current.category.charAt(0) +
                        current.category.slice(1).toLowerCase()}
                    </Badge>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-marquee" aria-hidden="true" />
                      {current.city}, {current.state}
                    </span>
                  </motion.div>

                  <motion.h1
                    custom={0.05}
                    variants={HERO_ITEM_VARIANTS}
                    className="mt-4 text-3xl font-extrabold leading-[1.06] tracking-tight sm:text-4xl lg:text-[46px]"
                  >
                    {cleanTitle}
                  </motion.h1>

                  <motion.p
                    custom={0.1}
                    variants={HERO_ITEM_VARIANTS}
                    className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm text-slate-300"
                  >
                    <span>{current.venue}</span>
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-4 w-4 text-slate-400" aria-hidden="true" />
                      {formatDateTime(current.eventDate)}
                    </span>
                  </motion.p>

                  <motion.div
                    custom={0.15}
                    variants={HERO_ITEM_VARIANTS}
                    className="mt-7 flex flex-wrap items-center gap-3"
                  >
                    <Button
                      size="lg"
                      disabled={soldOut || started}
                      onClick={() => onBook(current)}
                    >
                      {started
                        ? 'Started'
                        : soldOut
                          ? 'Sold out'
                          : `Book featured · ${formatCurrency(current.price)}`}
                    </Button>
                    <Link
                      to={`/events/${current.id}`}
                      state={{ event: current }}
                      className="rounded-lg border border-white/20 bg-white/5 px-4 py-2.5 text-sm font-medium text-white backdrop-blur-sm transition hover:border-white/40 hover:bg-white/15"
                    >
                      Event details
                    </Link>
                  </motion.div>
                </motion.div>
              </AnimatePresence>

              {/* Progress indicators & arrows */}
              {slides.length > 1 && (
                <div className="mt-8 flex items-center justify-between gap-4 border-t border-white/10 pt-5">
                  <div className="flex items-center gap-1">
                    {slides.map((slide, idx) => {
                      const isActive = idx === activeIndex;
                      return (
                        <button
                          key={slide.id}
                          type="button"
                          aria-label={`Show featured event ${idx + 1}: ${stripSoldOutTag(slide.name)}`}
                          aria-current={isActive}
                          onClick={() => goTo(idx)}
                          className="flex h-6 items-center px-1 focus-visible:ring-offset-ink"
                        >
                          <span
                            className={`relative block h-1.5 overflow-hidden rounded-full transition-all duration-300 ${
                              isActive
                                ? 'w-10 bg-white/30'
                                : 'w-2.5 bg-white/30 hover:bg-white/55'
                            }`}
                          >
                            {isActive && (
                              <span
                                key={`${slide.id}-${progressKey}`}
                                className={`ep-progress-fill block h-full w-full rounded-full bg-marquee ${
                                  isPaused ? 'is-paused' : ''
                                }`}
                              />
                            )}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="mr-1 text-xs tabular-nums text-slate-300">
                      {activeIndex + 1} / {slides.length}
                    </span>
                    <button
                      type="button"
                      onClick={goPrev}
                      aria-label="Previous featured event"
                      className="flex h-8 w-8 items-center justify-center rounded-full border border-white/20 text-white transition hover:bg-white/15 focus-visible:ring-offset-ink"
                    >
                      <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={goNext}
                      aria-label="Next featured event"
                      className="flex h-8 w-8 items-center justify-center rounded-full border border-white/20 text-white transition hover:bg-white/15 focus-visible:ring-offset-ink"
                    >
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              )}

              <div className="sr-only" role="status" aria-live="polite">
                {announcement}
              </div>
            </div>

            {/* Right stage photography with Ken Burns zoom + crossfade */}
            <div className="relative min-h-[240px] overflow-hidden lg:col-span-6 lg:min-h-[360px]">
              <AnimatePresence mode="wait">
                <motion.div
                  key={current.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.42, ease: EASE_MARQUEE }}
                  className="absolute inset-0"
                >
                  <EventPoster
                    posterUrl={current.posterUrl}
                    category={current.category}
                    title={cleanTitle}
                    className={`ep-ken-burns ${isPaused ? 'is-paused' : ''}`}
                  />
                </motion.div>
              </AnimatePresence>
              <div className="pointer-events-none absolute inset-0 hidden bg-gradient-to-r from-ink-soft via-ink-soft/30 to-transparent lg:block" />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink-soft/60 via-transparent to-transparent" />
              <div className="absolute bottom-4 right-4">
                <Badge tone="dark" pulse={!soldOut}>
                  {soldOut
                    ? 'Sold out'
                    : `${current.availableSeats} seats available`}
                </Badge>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
