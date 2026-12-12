import { useState } from 'react';
import type { EventCategory } from '../../types';

interface EventPosterProps {
  posterUrl?: string | null;
  category: EventCategory;
  title: string;
  className?: string;
}

const categoryThemes: Record<
  EventCategory,
  { gradient: string; accent: string; label: string; glyph: JSX.Element }
> = {
  CONCERT: {
    gradient: 'from-rose-600 via-fuchsia-700 to-indigo-900',
    accent: 'bg-rose-400/30',
    label: 'LIVE MUSIC',
    glyph: (
      <svg viewBox="0 0 64 64" className="h-14 w-14 text-white/90" fill="none" stroke="currentColor" strokeWidth="2.5">
        <path d="M24 44V18l24-6v26" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="18" cy="44" r="6" fill="currentColor" fillOpacity="0.2" />
        <circle cx="42" cy="38" r="6" fill="currentColor" fillOpacity="0.2" />
      </svg>
    ),
  },
  CONFERENCE: {
    gradient: 'from-indigo-600 via-violet-700 to-slate-900',
    accent: 'bg-indigo-300/30',
    label: 'SUMMIT & TECH',
    glyph: (
      <svg viewBox="0 0 64 64" className="h-14 w-14 text-white/90" fill="none" stroke="currentColor" strokeWidth="2.5">
        <rect x="14" y="14" width="36" height="24" rx="4" fill="currentColor" fillOpacity="0.15" />
        <path d="M32 38v10M22 48h20" strokeLinecap="round" />
        <path d="M24 26h16M24 31h10" strokeLinecap="round" />
      </svg>
    ),
  },
  SPORTS: {
    gradient: 'from-emerald-600 via-teal-700 to-slate-900',
    accent: 'bg-emerald-300/30',
    label: 'STADIUM LIVE',
    glyph: (
      <svg viewBox="0 0 64 64" className="h-14 w-14 text-white/90" fill="none" stroke="currentColor" strokeWidth="2.5">
        <circle cx="32" cy="32" r="18" fill="currentColor" fillOpacity="0.15" />
        <path d="M16 26c6 2 10 8 10 16M48 26c-6 2-10 8-10 16M14 32h36" strokeLinecap="round" />
      </svg>
    ),
  },
  THEATRE: {
    gradient: 'from-amber-600 via-orange-700 to-rose-950',
    accent: 'bg-amber-300/30',
    label: 'STAGE & DRAMA',
    glyph: (
      <svg viewBox="0 0 64 64" className="h-14 w-14 text-white/90" fill="none" stroke="currentColor" strokeWidth="2.5">
        <path d="M14 18h36v14c0 10-8 18-18 18s-18-8-18-18V18z" fill="currentColor" fillOpacity="0.15" />
        <circle cx="26" cy="29" r="2.2" fill="currentColor" />
        <circle cx="38" cy="29" r="2.2" fill="currentColor" />
        <path d="M25 38c3 3.5 11 3.5 14 0" strokeLinecap="round" />
      </svg>
    ),
  },
  OTHER: {
    gradient: 'from-slate-700 via-indigo-800 to-slate-950',
    accent: 'bg-sky-300/30',
    label: 'EXPERIENCE',
    glyph: (
      <svg viewBox="0 0 64 64" className="h-14 w-14 text-white/90" fill="none" stroke="currentColor" strokeWidth="2.5">
        <path d="M32 14l5.2 10.5L49 26.2l-8.5 8.3 2 11.7L32 40.7 21.5 46.2l2-11.7L15 26.2l11.8-1.7L32 14z" fill="currentColor" fillOpacity="0.18" strokeLinejoin="round" />
      </svg>
    ),
  },
};

export function EventPoster({
  posterUrl,
  category,
  title,
  className = '',
}: EventPosterProps) {
  const [failed, setFailed] = useState(false);
  const theme = categoryThemes[category] ?? categoryThemes.OTHER;

  if (posterUrl && !failed) {
    return (
      <img
        src={posterUrl}
        alt={title}
        onError={() => setFailed(true)}
        className={`h-full w-full object-cover ${className}`}
      />
    );
  }

  return (
    <div
      className={`relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-gradient-to-br ${theme.gradient} ${className}`}
      aria-hidden="true"
    >
      {/* Decorative soft bokeh circles */}
      <div
        className={`absolute -right-8 -top-8 h-32 w-32 rounded-full blur-2xl ${theme.accent}`}
      />
      <div
        className={`absolute -bottom-10 -left-8 h-36 w-36 rounded-full blur-2xl ${theme.accent}`}
      />
      <div className="relative z-10 flex flex-col items-center gap-2">
        {theme.glyph}
        <span className="rounded-full bg-white/15 px-3 py-0.5 text-[10px] font-semibold tracking-[0.18em] text-white/90 backdrop-blur-sm">
          {theme.label}
        </span>
      </div>
    </div>
  );
}
