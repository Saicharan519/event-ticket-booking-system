import { useState, type FormEvent } from 'react';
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
    'block w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 transition placeholder:text-slate-400 focus:border-rose-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-100';

  return (
    <form
      onSubmit={handleSubmit}
      className="mb-6 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm"
    >
      <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
        <div className="md:col-span-4">
          <label
            htmlFor="filter-name"
            className="mb-1 block text-xs font-medium text-slate-600"
          >
            Event name
          </label>
          <input
            id="filter-name"
            type="text"
            placeholder="Search concerts, summits, sports..."
            value={filters.name ?? ''}
            onChange={(e) => onChange({ ...filters, name: e.target.value })}
            className={fieldClass}
          />
        </div>

        <div className="md:col-span-2">
          <label
            htmlFor="filter-city"
            className="mb-1 block text-xs font-medium text-slate-600"
          >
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
          <label
            htmlFor="filter-category"
            className="mb-1 block text-xs font-medium text-slate-600"
          >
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
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-end gap-2 md:col-span-4">
          <Button type="submit" loading={loading} className="flex-1">
            Search
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={() => setShowAdvanced((v) => !v)}
          >
            {showAdvanced ? 'Less' : 'Filters'}
          </Button>
          <Button type="button" variant="ghost" onClick={onClear}>
            Clear
          </Button>
        </div>
      </div>

      {showAdvanced && (
        <div className="mt-4 grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label
              htmlFor="filter-venue"
              className="mb-1 block text-xs font-medium text-slate-600"
            >
              Venue
            </label>
            <input
              id="filter-venue"
              type="text"
              placeholder="e.g. Stadium"
              value={filters.venue ?? ''}
              onChange={(e) => onChange({ ...filters, venue: e.target.value })}
              className={fieldClass}
            />
          </div>
          <div>
            <label
              htmlFor="filter-min-price"
              className="mb-1 block text-xs font-medium text-slate-600"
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
              className="mb-1 block text-xs font-medium text-slate-600"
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
              className="mb-1 block text-xs font-medium text-slate-600"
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
              className="mb-1 block text-xs font-medium text-slate-600"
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
