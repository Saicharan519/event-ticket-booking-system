import { Router } from 'express';
import { authenticate } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import { bookingController } from './booking.controller.js';
import { bookingIdParamSchema } from './booking.schema.js';

export const bookingRouter = Router();

bookingRouter.use(authenticate);

bookingRouter.get('/me', bookingController.myBookings);

bookingRouter.post(
  '/:id/cancel',
  validate(bookingIdParamSchema, 'params'),
  bookingController.cancel
);
