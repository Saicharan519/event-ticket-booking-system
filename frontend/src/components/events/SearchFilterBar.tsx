import type { FormEvent } from 'react';
import { EVENT_CATEGORIES, type EventCategory } from '../../types';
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
  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSearch();
  };

  const fieldClass =
    'block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200';

  return (
    <form
      onSubmit={handleSubmit}
      className="mb-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label
            htmlFor="filter-name"
            className="mb-1 block text-xs font-medium text-slate-600"
          >
            Event name
          </label>
          <input
            id="filter-name"
            type="text"
            placeholder="e.g. Rock Fest"
            value={filters.name ?? ''}
            onChange={(e) => onChange({ ...filters, name: e.target.value })}
            className={fieldClass}
          />
        </div>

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
            placeholder="e.g. Grand Arena"
            value={filters.venue ?? ''}
            onChange={(e) => onChange({ ...filters, venue: e.target.value })}
            className={fieldClass}
          />
        </div>

        <div>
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

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label
              htmlFor="filter-min-price"
              className="mb-1 block text-xs font-medium text-slate-600"
            >
              Min ($)
            </label>
            <input
              id="filter-min-price"
              type="number"
              min="0"
              step="0.01"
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
              Max ($)
            </label>
            <input
              id="filter-max-price"
              type="number"
              min="0"
              step="0.01"
              placeholder="500"
              value={filters.maxPrice ?? ''}
              onChange={(e) =>
                onChange({ ...filters, maxPrice: e.target.value })
              }
              className={fieldClass}
            />
          </div>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
        <div className="grid w-full grid-cols-1 gap-3 sm:w-auto sm:grid-cols-2">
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

        <div className="flex gap-2">
          <Button type="button" variant="secondary" onClick={onClear}>
            Clear
          </Button>
          <Button type="submit" loading={loading}>
            Search
          </Button>
        </div>
      </div>
    </form>
  );
}
