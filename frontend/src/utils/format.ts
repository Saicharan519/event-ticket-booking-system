const inrWholeFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const inrDecimalFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatCurrency(amount: string | number): string {
  const num = typeof amount === 'number' ? amount : Number.parseFloat(amount);
  if (!Number.isFinite(num)) return inrWholeFormatter.format(0);
  return Number.isInteger(num)
    ? inrWholeFormatter.format(num)
    : inrDecimalFormatter.format(num);
}

export function stripSoldOutTag(name: string): string {
  return name.replace(/\s*\(\s*sold\s*out\s*\)\s*/gi, ' ').trim();
}

export function formatDateTime(isoString: string): string {
  const date = new Date(isoString);
  return date.toLocaleString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatShortDate(isoString: string): {
  day: string;
  month: string;
  weekday: string;
} {
  const date = new Date(isoString);
  return {
    day: date.toLocaleString('en-IN', { day: '2-digit' }),
    month: date.toLocaleString('en-IN', { month: 'short' }).toUpperCase(),
    weekday: date.toLocaleString('en-IN', { weekday: 'short' }),
  };
}

export function isEventPast(isoString: string): boolean {
  return new Date(isoString).getTime() <= Date.now();
}

export function isThisWeekend(isoString: string): boolean {
  const target = new Date(isoString);
  const now = new Date();
  const diffDays = (target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24);
  const day = target.getDay(); // 0 = Sun, 5 = Fri, 6 = Sat
  return diffDays >= 0 && diffDays <= 7 && (day === 0 || day === 5 || day === 6);
}

export function formatTime(isoString: string): string {
  const date = new Date(isoString);
  return date.toLocaleString('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
  });
}
