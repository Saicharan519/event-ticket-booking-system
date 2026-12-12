import type { NextFunction, Request, Response } from 'express';
import { bookingService, type BookingService } from './booking.service.js';
import type { BookTicketsInput } from './booking.schema.js';

export class BookingController {
  constructor(private readonly service: BookingService = bookingService) {}

  book = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const booking = await this.service.bookTickets(
        req.user!.id,
        req.params.id,
        (req.body as BookTicketsInput).tickets
      );
      res.status(201).json({ booking });
    } catch (error) {
      next(error);
    }
  };

  myBookings = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const bookings = await this.service.listMyBookings(req.user!.id);
      res.status(200).json({ bookings });
    } catch (error) {
      next(error);
    }
  };

  cancel = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const booking = await this.service.cancelBooking(
        req.params.id,
        req.user!.id
      );
      res.status(200).json({ booking });
    } catch (error) {
      next(error);
    }
  };
}

export const bookingController = new BookingController();
