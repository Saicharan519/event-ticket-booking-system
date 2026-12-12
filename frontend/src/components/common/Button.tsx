import type { ButtonHTMLAttributes } from 'react';
import { motion } from 'framer-motion';
import { Loader2 } from 'lucide-react';

type Variant = 'primary' | 'secondary' | 'danger' | 'ghost' | 'dark';
type Size = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
}

const variantClasses: Record<Variant, string> = {
  primary:
    'bg-marquee text-white hover:bg-marquee-hover hover:shadow-glow focus-visible:ring-marquee/40',
  secondary:
    'bg-surface text-ink border border-hairline shadow-sm hover:bg-canvas hover:border-slate-300 focus-visible:ring-slate-300',
  danger:
    'bg-red-700 text-white hover:bg-red-800 focus-visible:ring-red-400',
  ghost:
    'bg-transparent text-ink-muted hover:bg-slate-100 hover:text-ink focus-visible:ring-slate-300',
  dark:
    'bg-ink text-white hover:bg-ink-soft focus-visible:ring-ink/40',
};

const sizeClasses: Record<Size, string> = {
  sm: 'px-3 py-1.5 text-xs',
  md: 'px-4 py-2 text-sm',
  lg: 'px-5 py-2.5 text-sm font-semibold',
};

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  className = '',
  children,
  ...props
}: ButtonProps) {
  const isDisabled = Boolean(disabled || loading);

  return (
    <motion.button
      whileTap={isDisabled ? undefined : { scale: 0.97 }}
      transition={{ duration: 0.14 }}
      disabled={isDisabled}
      className={`inline-flex items-center justify-center gap-2 rounded-lg font-medium transition duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${variantClasses[variant]} ${sizeClasses[size]} ${className}`}
      {...(props as Record<string, unknown>)}
    >
      {loading && (
        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
      )}
      {children}
    </motion.button>
  );
}
