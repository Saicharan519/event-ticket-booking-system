import { Router } from 'express';
import { Role } from '@prisma/client';
import { authenticate } from '../../middleware/auth.middleware.js';
import { requireRole } from '../../middleware/role.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import { eventController } from './event.controller.js';
import { bookingController } from '../bookings/booking.controller.js';
import { bookTicketsSchema } from '../bookings/booking.schema.js';
import {
  addSeatsSchema,
  createEventSchema,
  eventIdParamSchema,
  searchEventsQuerySchema,
  updateEventSchema,
} from './event.schema.js';

export const eventRouter = Router();

// All Events endpoints are JWT-protected per assessment specification.
eventRouter.use(authenticate);

// Mount /search BEFORE /:id so "search" is never parsed as an event ID.
eventRouter.get(
  '/search',
  validate(searchEventsQuerySchema, 'query'),
  eventController.search
);

eventRouter.get('/', eventController.list);

eventRouter.post(
  '/',
  requireRole(Role.ADMIN),
  validate(createEventSchema),
  eventController.create
);

eventRouter.put(
  '/:id',
  requireRole(Role.ADMIN),
  validate(eventIdParamSchema, 'params'),
  validate(updateEventSchema),
  eventController.update
);

eventRouter.delete(
  '/:id',
  requireRole(Role.ADMIN),
  validate(eventIdParamSchema, 'params'),
  eventController.remove
);

eventRouter.post(
  '/:id/book',
  validate(eventIdParamSchema, 'params'),
  validate(bookTicketsSchema),
  bookingController.book
);

eventRouter.post(
  '/:id/add-seats',
  requireRole(Role.ADMIN),
  validate(eventIdParamSchema, 'params'),
  validate(addSeatsSchema),
  eventController.addSeats
);
