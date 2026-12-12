import type { NextFunction, Request, Response } from 'express';
import { eventService, type EventService } from './event.service.js';
import type {
  AddSeatsInput,
  CreateEventInput,
  SearchEventsQuery,
  UpdateEventInput,
} from './event.schema.js';

export class EventController {
  constructor(private readonly service: EventService = eventService) {}

  create = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const event = await this.service.create(req.body as CreateEventInput);
      res.status(201).json({ event });
    } catch (error) {
      next(error);
    }
  };

  list = async (
    _req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const events = await this.service.listUpcoming();
      res.status(200).json({ events });
    } catch (error) {
      next(error);
    }
  };

  search = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const events = await this.service.searchUpcoming(
        req.query as unknown as SearchEventsQuery
      );
      res.status(200).json({ events });
    } catch (error) {
      next(error);
    }
  };

  update = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const event = await this.service.update(
        req.params.id,
        req.body as UpdateEventInput
      );
      res.status(200).json({ event });
    } catch (error) {
      next(error);
    }
  };

  remove = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const id = await this.service.softDelete(req.params.id);
      res.status(200).json({ message: 'Event deleted successfully', id });
    } catch (error) {
      next(error);
    }
  };

  addSeats = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const event = await this.service.addSeats(
        req.params.id,
        (req.body as AddSeatsInput).seats
      );
      res.status(200).json({ event });
    } catch (error) {
      next(error);
    }
  };
}

export const eventController = new EventController();
