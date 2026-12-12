import { Router } from 'express';
import type { RequestHandler } from 'express';
import { actorOf, pathParam } from '../middleware/auth';
import { asyncHandler } from '../middleware/error-handler';
import { toBookingResponse } from '../presenters';
import type { BookingService } from '../../services/booking.service';
import type { Clock } from '../../domain/clock';

export interface BookingRouteDeps {
  bookings: BookingService;
  authenticate: RequestHandler;
  clock: Clock;
}

export function bookingRoutes({ bookings, authenticate, clock }: BookingRouteDeps): Router {
  const router = Router();
  router.use(authenticate);

  router.get(
    '/me',
    asyncHandler(async (req, res) => {
      const now = clock.now();
      const mine = await bookings.listMyBookings(actorOf(req));
      res.json({ count: mine.length, bookings: mine.map((booking) => toBookingResponse(booking, now)) });
    }),
  );

  router.post(
    '/:id/cancel',
    asyncHandler(async (req, res) => {
      const cancelled = await bookings.cancel(actorOf(req), pathParam(req, 'id'));
      res.json({ booking: toBookingResponse(cancelled, clock.now()) });
    }),
  );

  return router;
}
