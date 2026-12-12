import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  MapPin,
} from 'lucide-react';
import type { EventItem } from '../../types';
import { formatCurrency, formatDateTime, isEventPast } from '../../utils/format';
import { Button } from '../common/Button';
import { EventPoster } from '../common/EventPoster';

interface FeaturedEventsSliderProps {
  events: EventItem[];
  onBook: (event: EventItem) => void;
}

export function FeaturedEventsSlider({
  events,
  onBook,
}: FeaturedEventsSliderProps) {
  const slides = events.slice(0, 5);
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    setActiveIndex(0);
  }, [slides.length]);

  useEffect(() => {
    if (slides.length <= 1 || paused) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, 5000);

    return () => window.clearInterval(timer);
  }, [slides.length, paused]);

  if (slides.length === 0) {
    return null;
  }

  const current = slides[activeIndex] ?? slides[0];
  const soldOut = current.availableSeats === 0;
  const started = isEventPast(current.eventDate);

  const goPrev = () =>
    setActiveIndex((prev) => (prev - 1 + slides.length) % slides.length);
  const goNext = () =>
    setActiveIndex((prev) => (prev + 1) % slides.length);

  return (
    <section
      aria-label="Featured events"
      className="bg-ink text-white"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="mx-auto max-w-[1600px] px-4 pb-14 pt-8 sm:px-8 lg:px-12 lg:pb-16 lg:pt-10">
        <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#1B2030] shadow-2xl">
          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Left content */}
            <div className="relative z-10 flex flex-col justify-between p-6 sm:p-10 lg:col-span-6 lg:p-12">
              <div>
                <div className="flex flex-wrap items-center gap-2.5 text-xs font-medium text-slate-300">
                  <span className="rounded-full bg-marquee px-3 py-1 font-semibold text-white">
                    {current.category.charAt(0) +
                      current.category.slice(1).toLowerCase()}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-marquee" aria-hidden="true" />
                    {current.city}, {current.state}
                  </span>
                </div>

                <h1 className="mt-4 text-3xl font-extrabold leading-[1.08] tracking-tight sm:text-4xl lg:text-5xl">
                  {current.name}
                </h1>

                <p className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm text-slate-300">
                  <span>{current.venue}</span>
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="h-4 w-4 text-slate-400" aria-hidden="true" />
                    {formatDateTime(current.eventDate)}
                  </span>
                </p>

                <div className="mt-7 flex flex-wrap items-center gap-3">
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
                    className="rounded-lg border border-white/20 px-4 py-2.5 text-sm font-medium text-white transition hover:border-white/40 hover:bg-white/10"
                  >
                    Event details
                  </Link>
                </div>
              </div>

              {/* Slider navigation & progress dots */}
              {slides.length > 1 && (
                <div className="mt-8 flex items-center justify-between gap-4 border-t border-white/10 pt-5">
                  <div className="flex items-center gap-2">
                    {slides.map((slide, idx) => (
                      <button
                        key={slide.id}
                        type="button"
                        aria-label={`Show featured event ${idx + 1}: ${slide.name}`}
                        aria-current={idx === activeIndex}
                        onClick={() => setActiveIndex(idx)}
                        className={`h-1.5 rounded-full transition-all duration-300 ${
                          idx === activeIndex
                            ? 'w-8 bg-marquee'
                            : 'w-3 bg-white/30 hover:bg-white/50'
                        }`}
                      />
                    ))}
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="mr-1 text-xs tabular-nums text-slate-400">
                      {activeIndex + 1} / {slides.length}
                    </span>
                    <button
                      type="button"
                      onClick={goPrev}
                      aria-label="Previous featured event"
                      className="flex h-8 w-8 items-center justify-center rounded-full border border-white/20 text-white transition hover:bg-white/10"
                    >
                      <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={goNext}
                      aria-label="Next featured event"
                      className="flex h-8 w-8 items-center justify-center rounded-full border border-white/20 text-white transition hover:bg-white/10"
                    >
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Right wide poster stage */}
            <div className="relative min-h-[240px] lg:col-span-6 lg:min-h-[380px]">
              <EventPoster
                key={current.id}
                posterUrl={current.posterUrl}
                category={current.category}
                title={current.name}
                className="transition duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-[#1B2030] via-[#1B2030]/25 to-transparent lg:block hidden" />
              <div className="absolute bottom-4 right-4 rounded-full bg-ink/80 px-3 py-1 text-xs font-medium text-white backdrop-blur-sm">
                {soldOut
                  ? 'Sold out'
                  : `${current.availableSeats} seats available`}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
