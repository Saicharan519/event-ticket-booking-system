import { useState, type FormEvent } from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { EVENT_CATEGORIES, INDIAN_CITIES, type EventCategory } from '../../types';
import type { EventSearchParams } from '../../api/events.api';
import { Button } from '../common/Button';

interface SearchFilterBarProps {
  filters: EventSearchParams;
  onChange: (next: EventSearchParams) => void;
  onSearch: () => void;
  onClear: () => void;
  loading?: boolean;
}

export function SearchFilterBar({
  filters,
  onChange,
  onSearch,
  onClear,
  loading = false,
}: SearchFilterBarProps) {
  const [showAdvanced, setShowAdvanced] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSearch();
  };

  const fieldClass =
    'block w-full rounded-lg border border-hairline bg-canvas px-3 py-2 text-sm text-ink transition placeholder:text-ink-subtle focus:border-marquee focus:bg-surface';

  const hasFilters = Object.values(filters).some((v) => Boolean(v && v.trim()));

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-xl border border-hairline bg-surface p-3 shadow-sm sm:p-4"
    >
      <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
        <div className="relative md:col-span-5">
          <label htmlFor="filter-name" className="sr-only">
            Event name
          </label>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle"
            aria-hidden="true"
          />
          <input
            id="filter-name"
            type="text"
            placeholder="Search events by name..."
            value={filters.name ?? ''}
            onChange={(e) => onChange({ ...filters, name: e.target.value })}
            className={`${fieldClass} pl-9`}
          />
        </div>

        <div className="md:col-span-2">
          <label htmlFor="filter-city" className="sr-only">
            City
          </label>
          <select
            id="filter-city"
            value={filters.city ?? ''}
            onChange={(e) => onChange({ ...filters, city: e.target.value })}
            className={fieldClass}
          >
            <option value="">All cities</option>
            {INDIAN_CITIES.map((city) => (
              <option key={city} value={city}>
                {city}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-2">
          <label htmlFor="filter-category" className="sr-only">
            Category
          </label>
          <select
            id="filter-category"
            value={filters.category ?? ''}
            onChange={(e) =>
              onChange({
                ...filters,
                category: e.target.value as EventCategory | '',
              })
            }
            className={fieldClass}
          >
            <option value="">All categories</option>
            {EVENT_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat.charAt(0) + cat.slice(1).toLowerCase()}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2 md:col-span-3">
          <Button type="submit" loading={loading} className="flex-1">
            Search
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={() => setShowAdvanced((v) => !v)}
            aria-expanded={showAdvanced}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Filters</span>
          </Button>
          {hasFilters && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onClear}
              aria-label="Clear filters"
              title="Clear filters"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </Button>
          )}
        </div>
      </div>

      {showAdvanced && (
        <div className="mt-3 grid grid-cols-1 gap-3 border-t border-hairline pt-3 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label
              htmlFor="filter-venue"
              className="mb-1 block text-xs font-medium text-ink-muted"
            >
              Venue
            </label>
            <input
              id="filter-venue"
              type="text"
              placeholder="Stadium or hall"
              value={filters.venue ?? ''}
              onChange={(e) => onChange({ ...filters, venue: e.target.value })}
              className={fieldClass}
            />
          </div>
          <div>
            <label
              htmlFor="filter-min-price"
              className="mb-1 block text-xs font-medium text-ink-muted"
            >
              Min (₹)
            </label>
            <input
              id="filter-min-price"
              type="number"
              min="0"
              step="1"
              placeholder="0"
              value={filters.minPrice ?? ''}
              onChange={(e) =>
                onChange({ ...filters, minPrice: e.target.value })
              }
              className={fieldClass}
            />
          </div>
          <div>
            <label
              htmlFor="filter-max-price"
              className="mb-1 block text-xs font-medium text-ink-muted"
            >
              Max (₹)
            </label>
            <input
              id="filter-max-price"
              type="number"
              min="0"
              step="1"
              placeholder="5000"
              value={filters.maxPrice ?? ''}
              onChange={(e) =>
                onChange({ ...filters, maxPrice: e.target.value })
              }
              className={fieldClass}
            />
          </div>
          <div>
            <label
              htmlFor="filter-start-date"
              className="mb-1 block text-xs font-medium text-ink-muted"
            >
              From date
            </label>
            <input
              id="filter-start-date"
              type="datetime-local"
              value={filters.startDate ?? ''}
              onChange={(e) =>
                onChange({ ...filters, startDate: e.target.value })
              }
              className={fieldClass}
            />
          </div>
          <div>
            <label
              htmlFor="filter-end-date"
              className="mb-1 block text-xs font-medium text-ink-muted"
            >
              To date
            </label>
            <input
              id="filter-end-date"
              type="datetime-local"
              value={filters.endDate ?? ''}
              onChange={(e) =>
                onChange({ ...filters, endDate: e.target.value })
              }
              className={fieldClass}
            />
          </div>
        </div>
      )}
    </form>
  );
}
