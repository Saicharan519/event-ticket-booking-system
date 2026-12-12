const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatCurrency(amount: string | number): string {
  const num = typeof amount === 'number' ? amount : Number.parseFloat(amount);
  if (!Number.isFinite(num)) return inrFormatter.format(0);
  return inrFormatter.format(num);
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

export function formatShortDate(isoString: string): { day: string; month: string; weekday: string } {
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
