/**
 * Postgres schema, kept as a string so the serverless bundle always has it
 * without relying on file inclusion rules.
 *
 * Mirrors the SQLite schema: ISO 8601 UTC text timestamps, integer paise, and
 * the same constraints, so both databases enforce the same rules.
 */
export const POSTGRES_SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id            TEXT PRIMARY KEY,
  name          TEXT NOT NULL,
  email         TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role          TEXT NOT NULL CHECK (role IN ('user', 'admin')),
  created_at    TEXT NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email_unique ON users (lower(email));

CREATE TABLE IF NOT EXISTS events (
  id              TEXT PRIMARY KEY,
  code            TEXT NOT NULL,
  name            TEXT NOT NULL,
  venue           TEXT NOT NULL,
  category        TEXT NOT NULL,
  starts_at       TEXT NOT NULL,
  price_paise     INTEGER NOT NULL CHECK (price_paise >= 0),
  seats_available INTEGER NOT NULL CHECK (seats_available >= 0),
  created_at      TEXT NOT NULL,
  updated_at      TEXT NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_events_code_unique ON events (lower(code));
CREATE INDEX IF NOT EXISTS idx_events_starts_at ON events (starts_at);

CREATE TABLE IF NOT EXISTS bookings (
  id                      TEXT PRIMARY KEY,
  user_id                 TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  event_id                TEXT NOT NULL REFERENCES events (id) ON DELETE CASCADE,
  tickets                 INTEGER NOT NULL CHECK (tickets >= 1),
  price_paise_at_booking  INTEGER NOT NULL CHECK (price_paise_at_booking >= 0),
  total_paise             INTEGER NOT NULL CHECK (total_paise >= 0),
  status                  TEXT NOT NULL CHECK (status IN ('confirmed', 'cancelled')),
  booked_at               TEXT NOT NULL,
  cancelled_at            TEXT
);

CREATE INDEX IF NOT EXISTS idx_bookings_user ON bookings (user_id, booked_at DESC);
CREATE INDEX IF NOT EXISTS idx_bookings_event ON bookings (event_id, status);
`;
