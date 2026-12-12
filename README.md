# Ticketly: Event Ticket Booking

A full-stack event ticket booking application built test-first: a REST API in Node.js and TypeScript on top of SQLite, and a React single page app styled with Tailwind CSS.

Users browse upcoming events, search and filter them, book a number of tickets, and cancel before the doors open. Admins create and edit events, add seats, and remove events.

![Events dashboard](docs/screenshots/03-events-dashboard.png)

## Contents

- [What it does](#what-it-does)
- [Screenshots](#screenshots)
- [Tech stack and why](#tech-stack-and-why)
- [Architecture](#architecture)
- [API reference](#api-reference)
- [Business rules and where they live](#business-rules-and-where-they-live)
- [Run it locally](#run-it-locally)
- [Deploy](#deploy)
- [Tests and the test report](#tests-and-the-test-report)
- [Project structure](#project-structure)
- [My AI Usage](#my-ai-usage)
- [Limits and what I would do next](#limits-and-what-i-would-do-next)

## What it does

- **Accounts.** Register and sign in. Passwords are hashed with bcrypt, sessions use signed JWTs, and every event and booking endpoint requires a token.
- **Events.** Admins create events with a unique event code, name, venue, category, date and time, ticket price and seat count. Everyone can list upcoming events and search them by name, venue, category, date range and price range.
- **Booking.** Pick a number of tickets and book them. Seats come off the event atomically, and the price per ticket and total are frozen into the booking, so a later price change never rewrites history.
- **Cancelling.** A booking can be cancelled by the person who made it, and only before the event starts. Cancelling returns the seats, and a booking cannot be cancelled twice.
- **Admin console.** Create, edit and delete events, and add seats to an existing event.

### Rules worth calling out

| Rule | Behaviour |
| --- | --- |
| Unique event code | Compared case-insensitively, normalised to upper case, and backed by a unique index in the database. Duplicates get `409 EVENT_CODE_TAKEN`. |
| Ticket count | Must be a whole number of at least 1 and no more than the seats available. Rejections return `400` or `409` and **never** change the seat count. |
| No past events | Booking an event whose start time has passed (or is exactly now) returns `409 EVENT_ALREADY_STARTED`. |
| Booking record | Stores the user, the event, the ticket count, the price per ticket at booking time, the total, the booking timestamp and a status of `confirmed` or `cancelled`. |
| Cancellation | Owner only (`403` otherwise), before the start only, once only, and the seats go back exactly once. |
| Event deletion | An event with confirmed bookings cannot be deleted (`409 EVENT_HAS_BOOKINGS`). |

## Screenshots

All screenshots are captures of this application running locally.

| | |
| --- | --- |
| ![Sign in](docs/screenshots/01-login.png) | ![Register](docs/screenshots/02-register.png) |
| Sign in | Register |
| ![Search and filters](docs/screenshots/04-search-filter.png) | ![Booking modal](docs/screenshots/05-book-modal.png) |
| Search and filters | Choosing tickets, with the total updating live |
| ![Booking confirmed](docs/screenshots/06-booking-confirmed.png) | ![My bookings](docs/screenshots/07-my-bookings.png) |
| Booking confirmed | My bookings, with cancel where the rules allow it |
| ![Admin form](docs/screenshots/10-admin-form.png) | ![Admin events](docs/screenshots/11-admin-events.png) |
| Admin: creating an event | Admin: managing events and seats |

Phone layout (390 x 844):

| | |
| --- | --- |
| ![Events on a phone](docs/screenshots/08-events-mobile.png) | ![My bookings on a phone](docs/screenshots/09-my-bookings-mobile.png) |

### The deployed app

These are captures of the live site at https://event-ticket-booking-kata-q5r5.vercel.app, taken by a script that drives a real browser against the deployment: it registers a new account, searches, books tickets, cancels a booking, switches to the admin account and creates an event.

| | |
| --- | --- |
| ![Live events list](docs/screenshots/live/live-03-events.png) | ![Live search](docs/screenshots/live/live-04-search.png) |
| Events on the deployed site | Search against the deployed API |
| ![Live booking modal](docs/screenshots/live/live-05-book-modal.png) | ![Live booking confirmed](docs/screenshots/live/live-06-booked.png) |
| Booking on the deployed site | Confirmation |
| ![Live my bookings](docs/screenshots/live/live-07-my-bookings.png) | ![Live cancelled](docs/screenshots/live/live-08-cancelled.png) |
| My bookings | After cancelling |
| ![Live admin form](docs/screenshots/live/live-10-admin-form.png) | ![Live admin created](docs/screenshots/live/live-11-admin-created.png) |
| Admin: creating an event | The event created against the deployed database |
| ![Live events on a phone](docs/screenshots/live/live-09-events-mobile.png) | ![Live footer](docs/screenshots/live/live-12-footer.png) |
| Phone layout on the deployed site | Footer, with the source link |

## Tech stack and why

**Backend: Node.js + TypeScript + Express + SQLite.**

- TypeScript on both sides means one language and one type vocabulary for the API contract.
- Express is small and explicit. The interesting work here is the business rules and the tests, and a thin framework keeps those visible instead of buried in decorators.
- SQLite through `better-sqlite3` is a real database in a single file: no server to install, but real SQL, real constraints, real transactions. The unique event code and the non-negative seat count are enforced by the schema, not only by application code. Swapping in PostgreSQL would mean replacing the repository implementations and nothing else.

**Frontend: React + Vite + TypeScript + Tailwind CSS.**

- React for the SPA, React Router for the pages, Vite for the dev server and build.
- Tailwind for a design system that stays consistent and responsive without a pile of bespoke CSS.
- No component library, so the UI is written rather than assembled.

**Design.** The interface follows the visual language studied in [`docs/design/notes.md`](docs/design/notes.md): condensed uppercase display type, a warm cream paper surface with near-black text, one loud accent, square corners with hairline rules, and an editorial serif for the details. Three typefaces carry it (Anton for display, Newsreader for the serif voice, Archivo for UI text) over a five-colour palette.

**Testing: Jest + ts-jest + supertest.**

- Domain rules are tested as units, services are tested against a real in-memory SQLite database with the real schema, and the HTTP contract is tested with supertest against the actual Express app.

## Architecture

The backend is layered so each piece has one reason to change:

```
HTTP route  →  service  →  repository interface  →  SQLite repository
```

- **Routes** (`src/api/routes`) parse and validate requests, call a service, and present the result. They contain no rules.
- **Services** (`src/services`) own the business rules: seat reservation, cancellation windows, code uniqueness, admin checks. They depend on repository *interfaces*.
- **Repositories** (`src/repositories`) own SQL. `interfaces.ts` defines the contracts; `sqlite/` implements them.
- **Domain** (`src/domain`) holds pure rules and types: money in paise, ticket counts, event codes, credential rules, the error hierarchy, the injectable clock.
- **Errors** are one `AppError` family, mapped to HTTP status codes in a single error handler, so every failure returns the same JSON shape:

```json
{ "error": { "code": "NOT_ENOUGH_SEATS", "message": "Only 2 seat(s) are available for this event.", "details": { "requested": 3, "seatsAvailable": 2 } } }
```

Two decisions worth flagging:

1. **Money is integer paise.** Rupees arrive and leave at the API edge; arithmetic happens in paise. `19.99 * 3` in floats is `59.970000000000006`; a booking total cannot be that.
2. **Seats move in a conditional UPDATE.** `UPDATE events SET seats_available = seats_available - ? WHERE id = ? AND seats_available >= ?` makes the check and the write one statement, so two people booking the last seat cannot both win. The seat change and the booking insert run in one transaction, so a failed insert rolls the seats back.

## API reference

All endpoints are under `/api`. Protected endpoints need `Authorization: Bearer <token>`.

| Method | Path | Who | What |
| --- | --- | --- | --- |
| POST | `/auth/register` | anyone | Create an account, returns `{ token, user }` |
| POST | `/auth/login` | anyone | Sign in, returns `{ token, user }` |
| GET | `/auth/me` | signed in | The current user, used to restore a session |
| GET | `/events` | signed in | Upcoming events, soonest first. `?includePast=true` for admins |
| GET | `/events/search` | signed in | `name`, `venue`, `category`, `from`, `to`, `minPrice`, `maxPrice` |
| GET | `/events/:id` | signed in | One event |
| POST | `/events` | admin | Create an event |
| PUT | `/events/:id` | admin | Update an event (seats are not editable here) |
| DELETE | `/events/:id` | admin | Delete an event that has no confirmed bookings |
| POST | `/events/:id/book` | signed in | `{ "tickets": 2 }` |
| POST | `/events/:id/add-seats` | admin | `{ "seats": 50 }` |
| GET | `/bookings/me` | signed in | My bookings, newest first, each with its event and a `canCancel` flag |
| POST | `/bookings/:id/cancel` | booking owner | Cancel and return the seats |

Example:

```bash
# Sign in and keep the token
TOKEN=$(curl -s -X POST http://localhost:4000/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"admin@ticketkata.local","password":"Admin@12345"}' | jq -r .token)

# Create an event
curl -s -X POST http://localhost:4000/api/events \
  -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"code":"ARENA-2027","name":"Arena Nights Live","venue":"Jaipur Exhibition Centre",
       "category":"concert","startsAt":"2027-02-14T18:30:00.000Z",
       "ticketPrice":1800,"seatsAvailable":120}' | jq

# Book two tickets
curl -s -X POST http://localhost:4000/api/events/<event-id>/book \
  -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"tickets":2}' | jq
```

Error codes the API uses: `VALIDATION_ERROR`, `UNAUTHENTICATED`, `FORBIDDEN`, `NOT_FOUND`, `EMAIL_TAKEN`, `EVENT_CODE_TAKEN`, `EVENT_HAS_BOOKINGS`, `NOT_ENOUGH_SEATS`, `EVENT_ALREADY_STARTED`, `BOOKING_ALREADY_CANCELLED`, `ROUTE_NOT_FOUND`, `INTERNAL_ERROR`.

## Business rules and where they live

| Rule | Code |
| --- | --- |
| Ticket count is a whole number of at least 1 and fits the seats left | `backend/src/domain/ticket-count.ts` |
| Money in paise, totals frozen at booking time | `backend/src/domain/money.ts` |
| Event codes normalised and validated | `backend/src/domain/event-code.ts` |
| Unique code, admin checks, search filters | `backend/src/services/event.service.ts` |
| Atomic seat reservation, cancellation window, owner-only cancel | `backend/src/services/booking.service.ts` |
| Unique code and non-negative seats also enforced in the database | `backend/src/db/schema.sql` |

## Run it locally

You need Node.js 20 or newer. Nothing else: SQLite comes bundled with the app.

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env      # defaults are fine for local use
npm run seed              # creates the admin account and four sample events
npm run dev               # http://localhost:4000
```

`npm run seed` is safe to run again: it skips the admin if the email already exists and skips events whose names are already there.

Environment variables (all optional, defaults shown):

| Variable | Default | Meaning |
| --- | --- | --- |
| `PORT` | `4000` | API port |
| `DATABASE_FILE` | `./data/app.db` | SQLite file; created on first run |
| `JWT_SECRET` | development value | Signing key. Required when `NODE_ENV=production` |
| `JWT_EXPIRES_IN` | `2h` | Token lifetime |
| `CORS_ORIGIN` | `*` | Allowed browser origins |
| `PASSWORD_COST` | `10` | bcrypt cost factor |
| `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | seeded admin | Credentials the seed script creates |

### 2. Frontend

```bash
cd frontend
npm install
npm run dev               # http://localhost:5173
```

The Vite dev server proxies `/api` to `http://localhost:4000`, so run both.

For a production build: `npm run build` in `frontend` (output in `frontend/dist`), and `npm run build && npm start` in `backend`.

### 3. Sign in

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@ticketkata.local` | `Admin@12345` |
| Attendee | `demo@ticketly.dev` | `Demo@12345` (register it, or create your own) |

Admin accounts are created by the seed script, not through the public register endpoint: a sign-up form that lets anyone choose "admin" is not a thing you want on the internet. The frontend hides the admin console from regular users and the API refuses the admin routes with `403`.

## Deploy

**Live:** https://event-ticket-booking-kata-q5r5.vercel.app

One Vercel project serves both halves: the React SPA is static output, and the REST API runs as serverless functions on the same domain, so there is nothing to configure for CORS.

Demo accounts on the live site:

| Role | Email | Password |
| --- | --- | --- |
| Attendee | `demo@ticketly.dev` | `Demo@12345` |
| Admin | `admin@ticketkata.local` | `Admin@12345` |

The database behind it is a free Neon Postgres instance, connected to the project through Vercel's marketplace integration, which injects `DATABASE_URL`.

How the pieces fit:

- `server/handler.ts` builds the Express application. It exports a thin Express app whose first request builds the real one: Postgres pool, schema, demo seed for an empty database, then the routes. A misconfiguration therefore answers with a readable JSON error and a log line instead of an opaque platform 500.
- `api/` holds one small entry per route shape (`api/[...route].ts`, `api/auth/login.ts`, `api/events/[id]/book.ts`, and so on). Vercel only turns files directly under `api/` into functions and its catch-all covers a single path segment, so each route shape needs its own file. Every one of them re-exports the same handler, so there is still a single application.
- The connection pool lives at module scope, so a warm function instance reuses it across invocations rather than opening a connection per request. That matters on a free Postgres plan with a small connection limit.
- `DATABASE_URL` is the switch. Set, and the API uses Postgres; unset, and the local server and the tests use SQLite. Both schemas enforce the same rules.
- `JWT_SECRET` must be set in production. The app refuses to boot without it, which is deliberate: a predictable signing key would let anyone mint an admin token.

To seed a Postgres database by hand instead of on first request:

```bash
DATABASE_URL='postgres://...' npm --prefix backend run seed
```

## Tests and the test report

```bash
cd backend
npm test              # 131 tests
npm run test:coverage # with a coverage table
```

The full run, with every test name and the coverage table, is saved in [`docs/test-report.txt`](docs/test-report.txt).

```
Test Suites: 12 passed, 12 total
Tests:       131 passed, 131 total
Statements   : 91.66% ( 528/576 )
Branches     : 72.67% ( 117/161 )
Functions    : 96% ( 120/125 )
Lines        : 91.89% ( 510/555 )
```

What the suites cover:

- **Domain units** (`tests/domain`): money conversion and totals, event code normalisation, ticket count guards, credential rules.
- **Seed** (`tests/seed`): the sample events land at 7:30 pm India time whatever timezone the machine running the seed is in, and the stored instant is UTC.
- **Services** (`tests/services`): registration and login against a real database, event CRUD and search, booking, cancellation, the deletion guard. Time comes from an injectable clock, so "the event has started" is a test, not a sleep.
- **API** (`tests/api`): the HTTP contract through supertest: status codes, error codes, response shapes, token and admin enforcement, seats changing (or not changing) after each request.

The git history follows the red-green-refactor loop for the backend: each area has a failing-test commit followed by the commit that makes it pass.

## Project structure

```
event-ticket-booking-kata/
├── backend/
│   ├── src/
│   │   ├── api/            routes, middleware, presenters, request schemas
│   │   ├── db/             schema.sql and the connection/transaction helpers
│   │   ├── domain/         pure rules: money, ticket counts, event codes, errors, clock
│   │   ├── repositories/   interfaces + SQLite implementations
│   │   ├── services/       auth, events, bookings
│   │   ├── scripts/        seed
│   │   ├── app.ts          wires everything together
│   │   └── server.ts       the HTTP server
│   └── tests/              domain, service and API suites
├── frontend/
│   └── src/
│       ├── api/            typed fetch client
│       ├── components/     layout, event card, booking modal, icons
│       ├── context/        auth and toast providers
│       ├── pages/          events, my bookings, admin, login, register
│       └── lib/            formatting helpers
├── docs/
│   ├── screenshots/        captures of the running app
│   └── test-report.txt     full test run with coverage
└── prompts/                the development conversation with the AI tool
```

## My AI Usage

**Which tools.** I built this with an AI coding assistant driving the work end to end in my editor and terminal, plus the usual search and documentation lookups.

**How I used it.**

- I gave it the specification and worked in vertical slices: domain rules first, then the services, then the HTTP layer, then the UI. For each slice I had it write the failing tests first, run them to see red, then implement until green, then commit both steps separately so the history shows the loop.
- It wrote most of the code, the tests, the README and the seed data. I made the calls that shaped the result: TypeScript on both ends, Express rather than a heavier framework, SQLite rather than an in-memory store, integer paise for money, seats reserved with a conditional `UPDATE` inside a transaction, admin accounts only through the seed script, and `canCancel` computed server-side so the UI cannot disagree with the rules.
- I used it for the tedious-but-fiddly parts too: the Tailwind layout, the responsive breakpoints, the screenshot capture, and the seeding script.
- The full conversation is in [`prompts/`](prompts/) as it was produced, with local paths and credentials redacted. Nothing in it is rewritten or summarised.

**Reflection.**

- **Tests first is what made the speed safe.** The agent can produce a lot of plausible code quickly; the failing test written before it is what tells me whether the code does what the specification says. Several rules only became obvious once I insisted on a test: seats must not move when a booking is rejected, the total must survive a later price change, the seats must come back exactly once on cancel.
- **The specification is the spec, not the summary of it.** The interesting requirements (unique codes, "seats available must not change", "only before the event starts") are sentences, and they are the ones that turn into edge cases. Having the agent restate them as tests before writing code caught a real bug: my first cancellation message did not say the event had started, which is exactly the kind of thing a user sees and a reviewer notices.
- **I still had to review like a reviewer.** AI-written code is confident, and confidently wrong in small ways: a status code that should be 409, a validation rule in two places that could drift, a query that trusts the caller's id. Reading the diff and asking "why this status code" is not optional.
- **Where it was weakest:** knowing when to stop. It will happily add a cache, a queue or a migration framework if you let it. The constraint that helped was the specification: if the PDF does not ask for it, it does not go in.
- **Where it was strongest:** the mechanical consistency. Every endpoint has the same error shape, every test has a name that says what broke, every commit says why. That consistency is what makes the project readable, and it is genuinely hard to keep up by hand over a few hundred files.

## Limits and what I would do next

- **Tokens live in `localStorage`.** Fine for a kata; for production I would move to httpOnly cookies with CSRF protection and add refresh tokens.
- **No rate limiting on login.** A real deployment needs it, plus lockout after repeated failures.
- **No pagination.** Event search returns everything that matches. The repository already takes filters, so cursor pagination is a small change.
- **Seat counts, not seat numbers.** The specification asks for seats available, so there is no seat map. Adding one means a seats table and a reservation step.
- **The seed admin password is in the README.** That is deliberate for a demo; a real deployment would create the first admin through a CLI prompt and force a password change.
