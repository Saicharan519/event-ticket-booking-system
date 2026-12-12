import { motion } from 'framer-motion';
import type { LucideIcon } from 'lucide-react';
import { SPRING_PILL } from '../../lib/motion';

interface CategoryChipProps {
  label: string;
  active: boolean;
  Icon: LucideIcon;
  layoutGroupId: string;
  onClick: () => void;
}

export function CategoryChip({
  label,
  active,
  Icon,
  layoutGroupId,
  onClick,
}: CategoryChipProps) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`relative inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium transition-colors ${
        active
          ? 'text-white'
          : 'border border-hairline bg-surface text-ink-muted hover:border-slate-300 hover:text-ink'
      }`}
    >
      {active && (
        <motion.span
          layoutId={layoutGroupId}
          transition={SPRING_PILL}
          className="absolute inset-0 rounded-full bg-ink shadow-sm"
        />
      )}
      <Icon
        className="relative z-10 h-3.5 w-3.5"
        strokeWidth={1.9}
        aria-hidden="true"
      />
      <span className="relative z-10">{label}</span>
    </button>
  );
}
