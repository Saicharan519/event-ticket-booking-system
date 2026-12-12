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
