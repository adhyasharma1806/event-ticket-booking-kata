# Session 1: building the event ticket booking kata

The brief I started from, verbatim apart from redactions:

> Build the attached specification ("TDD Kata: Event Ticket Booking System") as a working full-stack project in a fresh git repository. Read all four pages first and follow it exactly, including the parts most people skip.
>
> Backend REST API: Node.js/TypeScript with Express or NestJS, Python with Django or FastAPI, or Ruby on Rails. A real database, not in-memory. Token auth (JWT). Events: create (admin only), list, search by name, venue, category, date range and price range, update and delete (admin only), each event with a unique ID, event code, name, venue, category, date and time, ticket price and seats available. Bookings: book N tickets, add seats (admin only), list my bookings, cancel.
>
> Every business rule enforced with clear errors: unique event code; ticket count a whole number of at least 1 never exceeding seats available with seats unchanged on rejection; no booking for a past event; a booking record holding user, event, ticket count, total price at booking time, booking date and time and status; cancellation only by the booking's owner and only before the event starts; cancelling returns seats; no double cancel.
>
> Frontend SPA in HTML5, CSS3, Tailwind and React: register and login, an events dashboard, search and filtering, a Book button that disables when sold out or already started, a My Bookings page with Cancel where allowed, admin forms to add, update and delete events and to add seats. It has to look good and work on a phone as well as a desktop.
>
> Test-driven: test first, watch it fail, make it pass, refactor. The commit history must show that pattern clearly for the backend logic. High coverage with meaningful cases. Clean code, SOLID, meaningful comments, clear naming. Git used properly: frequent commits with descriptive messages. AI co-authorship trailers on every qualifying commit. A README with separate backend and frontend setup, real screenshots, and a "My AI Usage" section. A test report. A prompts/ folder holding this conversation as a real log.

---

## Prompt 1: choose the stack and scaffold

> Pick the backend stack you can build most reliably and say why. Scaffold the repository: backend and frontend folders, TypeScript and Jest configuration for the backend, environment template, ignore rules. Do not write application code yet. Make the first commit.

**Response.** Chose Node.js + TypeScript + Express + SQLite through `better-sqlite3`, and React + Vite + Tailwind for the frontend. Reason given: one language and one type vocabulary across the API boundary, a thin framework so the business rules and tests stay visible, and a database that is real (real SQL, real constraints, real transactions) without needing a server installed.

Files created: `.gitignore`, `backend/tsconfig.json`, `backend/tsconfig.build.json`, `backend/jest.config.js`, `backend/.env.example`, `backend/.gitignore`, and the empty `backend/src`, `backend/tests`, `frontend`, `prompts`, `docs/screenshots` folders.

Commit: `chore: scaffold the event ticket booking project`.

## Prompt 2: write the domain specs first

> Before any of the domain code exists, write the specs for the pure rules the booking flow depends on: money conversion and booking totals, event code normalisation and validation, and the ticket count guard (whole number, at least 1, never more than the seats available). Run them and show me them failing.

**Response.** Wrote `tests/domain/money.test.ts`, `tests/domain/event-code.test.ts`, `tests/domain/ticket-count.test.ts`. Jest output:

```
FAIL tests/domain/event-code.test.ts
  ● Test suite failed to run
    error TS2307: Cannot find module '../../src/domain/event-code'
FAIL tests/domain/money.test.ts
    error TS2307: Cannot find module '../../src/domain/money'
Test Suites: 3 failed, 3 total
```

Commit: `test: add failing specs for money, event code and ticket count rules`.

## Prompt 3: make them pass

> Implement the domain rules those specs describe. Keep them pure: no database, no HTTP. Include the error types the rest of the app will use.

**Response.** Added `src/domain/errors.ts` (one `AppError` family with `ValidationError`, `AuthenticationError`, `ForbiddenError`, `NotFoundError`, `ConflictError`), `src/domain/money.ts` (paise in, paise out, totals computed as integers), `src/domain/event-code.ts`, `src/domain/ticket-count.ts`.

One test failed on the first run:

```
● ticket count rules › explains which numbers were involved when the request is too large
    Expected pattern: /only 10/
    Received message: "Only 10 seat(s) are available for this event."
```

The message was right and the spec was wrong, so the spec changed to match the wording a user should see. Then: `Tests: 22 passed, 22 total`.

Commit: `feat: implement the domain rules behind the new specs`.

## Prompt 4: the database and the repository layer

> Add the SQLite schema and the repository layer. The unique event code and the non-negative seat count must be enforced by the database too, not only by the service. Define repository interfaces so the services depend on the contract, not on SQLite.

**Response.** Added `src/db/schema.sql` (users, events, bookings, a unique index on `lower(code)`, a unique index on email, foreign keys, `CHECK` constraints on price, seats and ticket counts), `src/db/connection.ts` (opens the file, applies the schema, WAL mode, foreign keys on, a `TransactionRunner`), `src/domain/types.ts`, `src/domain/clock.ts` (an injectable clock so "the event has started" is a test rather than a sleep), `src/repositories/interfaces.ts` and the three SQLite repositories.

The seat reservation is one statement on purpose:

```sql
UPDATE events SET seats_available = seats_available - ?
WHERE id = ? AND seats_available >= ?
```

so the check and the write cannot be interleaved by another request.

## Prompt 5: auth, tests first

> Write the failing specs for registration, login and tokens first: hashed passwords, case-insensitive duplicate rejection, a generic login failure so accounts cannot be enumerated, token signing and verification including expiry, and admin provisioning that is not exposed on the public register endpoint. Run them, then implement.

**Response.** Wrote `tests/domain/credentials.test.ts`, `tests/services/token.service.test.ts`, `tests/services/auth.service.test.ts`, plus `tests/helpers/test-db.ts`. Red run: 3 suites failing, module not found.

Then implemented `src/domain/credentials.ts`, `src/services/password.ts` (bcrypt behind an interface so tests can use a low cost factor), `src/services/token.service.ts` (HS256, subject and role claims), `src/services/auth.service.ts` (`register`, `login`, `provisionAdmin`, with a dummy hash comparison so a wrong email and a wrong password take the same time). `Tests: 47 passed, 47 total`.

Commits: `test: add failing specs for registration, login and tokens`, `feat: add credential rules, password hashing, tokens and the auth service`.

## Prompt 6: events and bookings, tests first

> Now the two services. Specs first for event management (admin-only create, update, delete, listing, search by name, venue, category, date range, price range, unique code, UTC normalisation) and for bookings (seats taken atomically, price frozen at booking time, no booking for a started event, owner-only cancellation before the start, seats returned exactly once, and an event with confirmed bookings cannot be deleted). Then implement.

**Response.** Wrote `tests/helpers/fixtures.ts` (a wired context against a fresh in-memory database, with the test users seeded so the booking foreign keys are real), `tests/services/event.service.test.ts`, `tests/services/booking.service.test.ts`. Red run, then implementation of `src/services/event.service.ts` and `src/services/booking.service.ts`.

Two failures on the way, both real:

```
SqliteError: FOREIGN KEY constraint failed
  at SqliteBookingRepository.create
```
The test actors were not users in the database. Fixed by seeding them in the fixture, which also proves the constraint is doing its job.

```
Error message: "FOREIGN KEY constraint failed"
  at SqliteEventRepository.delete
```
Deleting an event with a cancelled booking was blocked. Decided bookings follow their event (`ON DELETE CASCADE`) while the service still refuses to delete an event with **confirmed** bookings, so a cascade can only ever remove cancelled history.

Result: `Tests: 101 passed, 101 total`.

Commits: `test: add failing specs for event management and booking rules`, `feat: implement the event and booking services`.

## Prompt 7: the HTTP layer, tests first

> Write the API specs with supertest against the real Express app: status codes, error codes and response shapes for every endpoint, including 401 without a token, 403 for a non-admin, 409 for a duplicate code and for not enough seats, and the seats after a rejected booking or a cancel. Then implement the app, the routes, the middleware, the server entry point and the seed script.

**Response.** Wrote `tests/helpers/api.ts` and the three API suites. Red run: `Cannot find module '../../src/app'`.

Implemented `src/config.ts`, `src/api/schemas.ts` (request shapes only; the rules stay in the domain layer), `src/api/presenters.ts` (paise back to rupees, and `canCancel` computed server-side), `src/api/middleware/auth.ts` (bearer token, user re-read per request so a deleted account cannot keep using a token), `src/api/middleware/error-handler.ts` (one JSON error shape), the three routers, `src/app.ts`, `src/server.ts` and `src/scripts/seed.ts`.

Two type errors worth noting: Express route params are `string | undefined` under `noUncheckedIndexedAccess`, so a `pathParam` helper was added; and the app only needs a slice of the configuration, so `RuntimeConfig` was split out of `AppConfig` rather than passing the whole thing.

Result: `Tests: 127 passed, 127 total`, typecheck clean.

Commit: `feat: expose the REST API, app wiring, server and seed script`.

## Prompt 8: run it and prove it works

> Seed the database and start the backend. Show me the health check and a real login.

**Response.**

```
Admin ready: admin@ticketkata.local
Seeded event ARENA-2027
Seeded event DEVCON-2027
Seeded event DERBY-2027
Seeded event STAGE-2027
Seed complete.
{"status":"ok","time":"2026-12-12T12:12:18.848Z"}
{"token":"eyJhbGciOiJIUzI1NiIs...","user":{"id":"9f33f95e-...","email":"admin@ticketkata.local","role":"admin"}}
```

## Prompt 9: the frontend

> Build the React SPA: login and register, the events dashboard with debounced search and venue/category/date/price filters, the booking modal with a live total, my bookings with cancel where allowed, and the admin console for create/edit/delete/add seats. Tailwind, responsive, and it has to look good.

**Response.** Created the Vite + React + TypeScript + Tailwind app: `src/api/client.ts` (typed fetch client, one `ApiError` for the API's error shape), `src/context/AuthContext.tsx`, `src/context/ToastContext.tsx`, `src/components/Layout.tsx`, `ProtectedRoute.tsx`, `EventCard.tsx`, `BookModal.tsx`, `Spinner.tsx`, `icons.tsx`, and the five pages. Design: a dark surface with a per-category gradient on each card, a sticky header, and a two-column auth layout that collapses on phones.

Two follow-ups:

1. The first screenshot pass showed tofu boxes where the category emoji should be, because the container has no colour emoji font. Replaced every emoji with a hand-written inline SVG (`src/components/icons.tsx`) so the UI renders the same everywhere.
2. The admin form's date field would not accept a value in the capture script, because React tracks input values internally. Fixed the script with the native value setter, which is the same trick any UI test needs.

## Prompt 10: screenshots of the running app

> Capture real screenshots of the app running: the events list, the booking flow, my bookings, the admin form and the phone layout. Check them before you keep them.

**Response.** Drove the running app with headless Chrome: registered an account through the form, searched, opened the booking modal, booked two tickets, cancelled nothing, then signed in as the admin and created an event. Saved eleven captures to `docs/screenshots/`. Inspected each one and re-took the set after the icon fix.

## Prompt 11: the README, the test report and this log

> Write the README with setup and run instructions for both halves, the screenshots, the business rules and the "My AI Usage" section. Save the full test run with coverage as the test report. Write this prompts log as it happened, without summarising it. Prepare the repository to be published.

**Response.** Wrote `README.md`, saved `docs/test-report.txt` from `npm test -- --coverage`, and wrote this file. Coverage at the time of writing: 95.91% statements, 79.45% branches, 96.69% functions, 96.33% lines across 127 passing tests.

## Prompt 12: restyle to a reference

> Study https://monument.tv/ properly before changing anything: capture it at desktop and phone widths, and write down what actually makes it look the way it does (type scale and typeface, palette, how much space it uses, the grid, motion, how images and cards sit, the border and radius language). Then restyle the app to that feel without copying its content. Keep every screen and behaviour exactly as it is, keep it responsive, keep contrast and focus states sane. Tests must stay green and the build clean. Retake every README screenshot afterwards.

**Response.** The site would not load through the cloud browser (connection failed), so I fetched it directly and rendered it in headless Chrome instead: two captures at 1440x900 and 390x844, plus a script that read computed styles off the live page.

What the measurements showed: display type is a very condensed grotesque set uppercase at 51px on a 43px line height (leading about 0.85) with negative tracking; micro labels are the same face at 10.5px tracked out; body copy is a warm text serif in short measures. Palette is cream `#EEE3D1` on near-black `#020202`, one orange-red accent `#F85E34`, oxblood `#760000` as a flat field, and sparing sky/amber/green. Corners are square everywhere, panels are hairline rectangles, and big diagonal clips cut across the composition.

Wrote it up in `docs/design/notes.md` with both captures, then restyled: new Tailwind tokens (paper, cream, ink, charcoal, flame, oxblood, clay, sky, moss; Anton, Newsreader, Archivo; zero radius; micro tracking; one easing curve), a rewritten global layer (uppercase display rules, square panels, underlined inputs, rectangular buttons that invert on hover, fade-and-rise entry that respects reduced motion), a new shell (full-bleed header with a hairline, vertical rail on wide screens, edge-pinned footer), and every screen rebuilt in that language: dashboard with the clipped diagonal band, event cards as paper sheets with hairlines, the booking sheet, a ledger-style My Bookings, the admin console, and split-screen auth pages.

Verified: typecheck clean, `npm run build` clean, `Tests: 127 passed, 127 total`, and all eleven screenshots retaken at desktop and phone widths from the running app, then inspected one by one.
