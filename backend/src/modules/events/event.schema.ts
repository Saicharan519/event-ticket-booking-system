import { EventCategory } from '@prisma/client';
import { z } from 'zod';

const eventCategorySchema = z
  .string()
  .trim()
  .transform((val) => val.toUpperCase())
  .pipe(z.nativeEnum(EventCategory));

const priceSchema = z
  .number({ invalid_type_error: 'Price must be a number' })
  .finite('Price must be a finite number')
  .min(0, 'Price must be non-negative')
  .refine(
    (val) => Math.abs(Math.round(val * 100) - val * 100) < 1e-6,
    'Price must have at most 2 decimal places'
  );

const strictPositiveIntSchema = (label: string) =>
  z
    .number({ invalid_type_error: `${label} must be a whole number` })
    .int(`${label} must be a whole number`)
    .min(1, `${label} must be at least 1`)
    .max(2_147_483_647, `${label} is too large`);

export const eventIdParamSchema = z.object({
  id: z.string().uuid('Invalid event ID format'),
});

const posterUrlSchema = z
  .string()
  .trim()
  .max(500, 'Poster URL must be at most 500 characters')
  .refine(
    (val) => {
      if (val === '') return true;
      if (/^\/posters\/events\/[a-z0-9-]+\.webp$/i.test(val)) return true;
      try {
        const parsed = new URL(val);
        return parsed.protocol === 'https:';
      } catch {
        return false;
      }
    },
    'Poster must be an https:// URL or a local /posters/events/*.webp path'
  )
  .transform((val) => (val === '' ? null : val));

export const createEventSchema = z.object({
  eventCode: z
    .string()
    .trim()
    .min(1, 'Event code is required')
    .max(50, 'Event code must be at most 50 characters')
    .transform((val) => val.toUpperCase()),
  name: z
    .string()
    .trim()
    .min(1, 'Name is required')
    .max(200, 'Name must be at most 200 characters'),
  venue: z
    .string()
    .trim()
    .min(1, 'Venue is required')
    .max(200, 'Venue must be at most 200 characters'),
  city: z
    .string()
    .trim()
    .min(1, 'City is required')
    .max(100, 'City must be at most 100 characters'),
  state: z
    .string()
    .trim()
    .min(1, 'State is required')
    .max(100, 'State must be at most 100 characters'),
  country: z
    .string()
    .trim()
    .min(1, 'Country is required')
    .max(100, 'Country must be at most 100 characters')
    .default('India'),
  posterUrl: posterUrlSchema.nullable().optional(),
  description: z
    .string()
    .trim()
    .max(5000, 'Description must be at most 5000 characters')
    .nullable()
    .optional(),
  category: eventCategorySchema,
  eventDate: z
    .string()
    .datetime({ offset: true, message: 'eventDate must be a valid ISO-8601 datetime' })
    .transform((val) => new Date(val)),
  price: priceSchema,
  availableSeats: z
    .number({ invalid_type_error: 'availableSeats must be a whole number' })
    .int('availableSeats must be a whole number')
    .min(0, 'availableSeats must be non-negative')
    .max(2_147_483_647, 'availableSeats is too large'),
});

// Strict object ensures availableSeats (or other forbidden fields) return 400 Bad Request.
export const updateEventSchema = z
  .object({
    eventCode: z
      .string()
      .trim()
      .min(1, 'Event code cannot be empty')
      .max(50, 'Event code must be at most 50 characters')
      .transform((val) => val.toUpperCase())
      .optional(),
    name: z
      .string()
      .trim()
      .min(1, 'Name cannot be empty')
      .max(200, 'Name must be at most 200 characters')
      .optional(),
    venue: z
      .string()
      .trim()
      .min(1, 'Venue cannot be empty')
      .max(200, 'Venue must be at most 200 characters')
      .optional(),
    city: z
      .string()
      .trim()
      .min(1, 'City cannot be empty')
      .max(100, 'City must be at most 100 characters')
      .optional(),
    state: z
      .string()
      .trim()
      .min(1, 'State cannot be empty')
      .max(100, 'State must be at most 100 characters')
      .optional(),
    country: z
      .string()
      .trim()
      .min(1, 'Country cannot be empty')
      .max(100, 'Country must be at most 100 characters')
      .optional(),
    posterUrl: posterUrlSchema.nullable().optional(),
    description: z
      .string()
      .trim()
      .max(5000, 'Description must be at most 5000 characters')
      .nullable()
      .optional(),
    category: eventCategorySchema.optional(),
    eventDate: z
      .string()
      .datetime({ offset: true, message: 'eventDate must be a valid ISO-8601 datetime' })
      .transform((val) => new Date(val))
      .optional(),
    price: priceSchema.optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export const addSeatsSchema = z.object({
  seats: strictPositiveIntSchema('Seats'),
});

export const searchEventsQuerySchema = z
  .object({
    name: z.string().trim().min(1).optional(),
    venue: z.string().trim().min(1).optional(),
    city: z.string().trim().min(1).optional(),
    category: eventCategorySchema.optional(),
    startDate: z
      .string()
      .datetime({ offset: true, message: 'startDate must be a valid ISO-8601 datetime' })
      .transform((val) => new Date(val))
      .optional(),
    endDate: z
      .string()
      .datetime({ offset: true, message: 'endDate must be a valid ISO-8601 datetime' })
      .transform((val) => new Date(val))
      .optional(),
    minPrice: z.coerce
      .number()
      .finite()
      .min(0, 'minPrice must be non-negative')
      .optional(),
    maxPrice: z.coerce
      .number()
      .finite()
      .min(0, 'maxPrice must be non-negative')
      .optional(),
  })
  .refine(
    (q) =>
      q.minPrice === undefined ||
      q.maxPrice === undefined ||
      q.minPrice <= q.maxPrice,
    { message: 'minPrice cannot be greater than maxPrice' }
  )
  .refine(
    (q) =>
      q.startDate === undefined ||
      q.endDate === undefined ||
      q.startDate <= q.endDate,
    { message: 'startDate cannot be after endDate' }
  );

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
export type AddSeatsInput = z.infer<typeof addSeatsSchema>;
export type SearchEventsQuery = z.infer<typeof searchEventsQuerySchema>;
