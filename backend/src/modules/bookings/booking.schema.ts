import { z } from 'zod';

export const bookingIdParamSchema = z.object({
  id: z.string().uuid('Invalid booking ID format'),
});

export const bookTicketsSchema = z.object({
  tickets: z
    .number({ invalid_type_error: 'Tickets must be a whole number' })
    .int('Tickets must be a whole number')
    .min(1, 'Tickets must be at least 1')
    .max(2_147_483_647, 'Ticket count is too large'),
});

export type BookTicketsInput = z.infer<typeof bookTicketsSchema>;
