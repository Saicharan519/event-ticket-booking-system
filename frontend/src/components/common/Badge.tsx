import type { ReactNode } from 'react';

type BadgeTone = 'accent' | 'open' | 'low' | 'closed' | 'dark' | 'neutral';

interface BadgeProps {
  tone?: BadgeTone;
  pulse?: boolean;
  className?: string;
  children: ReactNode;
}

const toneClasses: Record<BadgeTone, string> = {
  accent: 'bg-marquee text-white',
  open: 'bg-status-open-soft text-status-open ring-1 ring-status-open/15',
  low: 'bg-status-low-soft text-status-low ring-1 ring-status-low/20',
  closed: 'bg-status-closed-soft text-status-closed ring-1 ring-hairline',
  dark: 'bg-ink/85 text-white backdrop-blur-sm',
  neutral: 'bg-canvas text-ink-muted ring-1 ring-hairline',
};

const dotColors: Record<BadgeTone, string> = {
  accent: 'bg-white',
  open: 'bg-status-open',
  low: 'bg-status-low',
  closed: 'bg-status-closed',
  dark: 'bg-emerald-400',
  neutral: 'bg-ink-subtle',
};

export function Badge({
  tone = 'neutral',
  pulse = false,
  className = '',
  children,
}: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold tracking-wide ${toneClasses[tone]} ${className}`}
    >
      {pulse && (
        <span
          className={`ep-pulse-dot h-1.5 w-1.5 rounded-full ${dotColors[tone]}`}
          aria-hidden="true"
        />
      )}
      {children}
    </span>
  );
}
