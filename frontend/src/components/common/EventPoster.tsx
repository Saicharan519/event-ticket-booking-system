import { useState } from 'react';
import {
  Drama,
  Mic2,
  Music2,
  Sparkles,
  Trophy,
  type LucideIcon,
} from 'lucide-react';
import type { EventCategory } from '../../types';

interface EventPosterProps {
  posterUrl?: string | null;
  category: EventCategory;
  title: string;
  className?: string;
}

const DEFAULT_POSTERS: Record<EventCategory, string> = {
  CONCERT: '/posters/events/indie-echoes.webp',
  CONFERENCE: '/posters/events/typescript-summit.webp',
  SPORTS: '/posters/events/deccan-t20.webp',
  THEATRE: '/posters/events/dastangoi.webp',
  OTHER: '/posters/events/standup-gala.webp',
};

const categoryArtwork: Record<
  EventCategory,
  { bg: string; stripe: string; ink: string; label: string; Icon: LucideIcon }
> = {
  CONCERT: { bg: '#1E1B2E', stripe: '#E63946', ink: '#FDECEE', label: 'Music', Icon: Music2 },
  CONFERENCE: { bg: '#16243A', stripe: '#3B82F6', ink: '#E8F0FE', label: 'Conference', Icon: Mic2 },
  SPORTS: { bg: '#102A26', stripe: '#0F766E', ink: '#E6F7F4', label: 'Sports', Icon: Trophy },
  THEATRE: { bg: '#2E1919', stripe: '#D97706', ink: '#FEF3DC', label: 'Theatre', Icon: Drama },
  OTHER: { bg: '#222634', stripe: '#8B5CF6', ink: '#F1EEFF', label: 'Experience', Icon: Sparkles },
};

export function EventPoster({
  posterUrl,
  category,
  title,
  className = '',
}: EventPosterProps) {
  const [srcFailed, setSrcFailed] = useState(false);
  const [defaultFailed, setDefaultFailed] = useState(false);

  const primarySrc = posterUrl && !srcFailed ? posterUrl : null;
  const fallbackSrc = !defaultFailed ? DEFAULT_POSTERS[category] : null;
  const activeSrc = primarySrc ?? fallbackSrc;

  if (activeSrc) {
    return (
      <img
        src={activeSrc}
        alt={title}
        onError={() => {
          if (primarySrc) {
            setSrcFailed(true);
          } else {
            setDefaultFailed(true);
          }
        }}
        className={`h-full w-full object-cover ${className}`}
      />
    );
  }

  const art = categoryArtwork[category] ?? categoryArtwork.OTHER;
  const Icon = art.Icon;

  return (
    <div
      className={`relative flex h-full w-full items-center justify-center overflow-hidden ${className}`}
      style={{ backgroundColor: art.bg }}
      aria-hidden="true"
    >
      <div
        className="relative z-10 flex flex-col items-center gap-2"
        style={{ color: art.ink }}
      >
        <Icon className="h-7 w-7" strokeWidth={1.75} />
        <span className="font-display text-xs font-semibold tracking-wide">
          {art.label}
        </span>
      </div>
    </div>
  );
}
