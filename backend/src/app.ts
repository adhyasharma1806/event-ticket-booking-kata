import cors from 'cors';
import express, { type Express } from 'express';
import type { RuntimeConfig } from './config';
import { createTransactionRunner, type Db, type TransactionRunner } from './db/connection';
import type { BookingRepository, EventRepository, UserRepository } from './repositories/interfaces';
import { systemClock, type Clock } from './domain/clock';
import { SqliteBookingRepository } from './repositories/sqlite/booking.repository';
import { SqliteEventRepository } from './repositories/sqlite/event.repository';
import { SqliteUserRepository } from './repositories/sqlite/user.repository';
import { AuthService } from './services/auth.service';
import { BookingService } from './services/booking.service';
import { EventService } from './services/event.service';
import { createPasswordHasher } from './services/password';
import { TokenService } from './services/token.service';
import { createAuthMiddleware, requireAdmin } from './api/middleware/auth';
import { errorHandler, notFoundHandler } from './api/middleware/error-handler';
import { authRoutes } from './api/routes/auth.routes';
import { bookingRoutes } from './api/routes/booking.routes';
import { eventRoutes } from './api/routes/event.routes';

/**
 * The data access layer as one bundle, so the application does not care which
 * database is behind it: SQLite locally, Postgres on the deployment.
 */
export interface Store {
  users: UserRepository;
  events: EventRepository;
  bookings: BookingRepository;
  transaction: TransactionRunner;
}

/** The local and test store: SQLite through better-sqlite3. */
export function createSqliteStore(db: Db): Store {
  return {
    users: new SqliteUserRepository(db),
    events: new SqliteEventRepository(db),
    bookings: new SqliteBookingRepository(db),
    transaction: createTransactionRunner(db),
  };
}

export interface ApplicationServices {
  auth: AuthService;
  events: EventService;
  bookings: BookingService;
  users: UserRepository;
  tokens: TokenService;
}

/**
 * Builds the whole application (routes, services, repositories) around a
 * database handle. Used by the server, the seed script and the API tests, so
 * tests exercise exactly the wiring that runs in production.
 */
export function createApplication(
  store: Store,
  config: RuntimeConfig,
  clock: Clock = systemClock,
): { app: Express; services: ApplicationServices } {
  const { users, events: eventRepository, bookings: bookingRepository, transaction } = store;
  const hasher = createPasswordHasher(config.passwordCost);
  const tokens = new TokenService(config.jwtSecret, config.jwtExpiresIn);

  const auth = new AuthService(users, hasher, tokens, clock);
  const events = new EventService(eventRepository, clock);
  const bookings = new BookingService(bookingRepository, eventRepository, transaction, clock);

  const authenticate = createAuthMiddleware(users, tokens);

  const app = express();
  app.use(cors({ origin: config.corsOrigin === '*' ? true : config.corsOrigin.split(',') }));
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', time: clock.now().toISOString() });
  });

  app.use('/api/auth', authRoutes({ auth, authenticate }));
  app.use('/api/events', eventRoutes({ events, bookings, authenticate, clock }));
  app.use('/api/bookings', bookingRoutes({ bookings, authenticate, clock }));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return { app, services: { auth, events, bookings, users, tokens } };
}

export { requireAdmin };
