import { Router } from 'express';
import type { RequestHandler } from 'express';
import { actorOf, pathParam, requireAdmin } from '../middleware/auth';
import { asyncHandler } from '../middleware/error-handler';
import { toBookingResponse, toEventResponse } from '../presenters';
import { addSeatsSchema, bookSchema, createEventSchema, listQuerySchema, searchQuerySchema, updateEventSchema } from '../schemas';
import type { BookingService } from '../../services/booking.service';
import type { EventService } from '../../services/event.service';
import type { Clock } from '../../domain/clock';

export interface EventRouteDeps {
  events: EventService;
  bookings: BookingService;
  authenticate: RequestHandler;
  clock: Clock;
}

export function eventRoutes({ events, bookings, authenticate, clock }: EventRouteDeps): Router {
  const router = Router();
  router.use(authenticate);

  // /search is registered before /:id so "search" is never read as an id.
  router.get(
    '/search',
    asyncHandler(async (req, res) => {
      const query = searchQuerySchema.parse(req.query);
      const results = await events.searchEvents(query, actorOf(req));
      res.json({ count: results.length, events: results.map(toEventResponse) });
    }),
  );

  router.get(
    '/',
    asyncHandler(async (req, res) => {
      const { includePast } = listQuerySchema.parse(req.query);
      const results = await events.listEvents(actorOf(req), { includePast });
      res.json({ count: results.length, events: results.map(toEventResponse) });
    }),
  );

  router.get(
    '/:id',
    asyncHandler(async (req, res) => {
      res.json({ event: toEventResponse(await events.getEvent(pathParam(req, 'id'))) });
    }),
  );

  router.post(
    '/',
    requireAdmin,
    asyncHandler(async (req, res) => {
      const input = createEventSchema.parse(req.body);
      const event = await events.createEvent(actorOf(req), input);
      res.status(201).json({ event: toEventResponse(event) });
    }),
  );

  router.put(
    '/:id',
    requireAdmin,
    asyncHandler(async (req, res) => {
      const input = updateEventSchema.parse(req.body);
      const event = await events.updateEvent(actorOf(req), pathParam(req, 'id'), input);
      res.json({ event: toEventResponse(event) });
    }),
  );

  router.delete(
    '/:id',
    requireAdmin,
    asyncHandler(async (req, res) => {
      await events.deleteEvent(actorOf(req), pathParam(req, 'id'));
      res.status(204).send();
    }),
  );

  router.post(
    '/:id/book',
    asyncHandler(async (req, res) => {
      const { tickets } = bookSchema.parse(req.body);
      const booking = await bookings.book(actorOf(req), pathParam(req, 'id'), tickets);
      res.status(201).json({ booking: toBookingResponse(booking, clock.now()) });
    }),
  );

  router.post(
    '/:id/add-seats',
    requireAdmin,
    asyncHandler(async (req, res) => {
      const { seats } = addSeatsSchema.parse(req.body);
      const event = await events.addSeats(actorOf(req), pathParam(req, 'id'), seats);
      res.json({ event: toEventResponse(event) });
    }),
  );

  return router;
}
