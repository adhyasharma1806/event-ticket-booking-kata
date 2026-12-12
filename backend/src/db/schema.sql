-- Schema for the event ticket booking kata.
--
-- Timestamps are stored as ISO 8601 UTC strings: SQLite has no date type and
-- ISO strings sort and compare correctly with plain string operators.
-- Money is stored as integer paise, never as a float.

CREATE TABLE IF NOT EXISTS users (
  id            TEXT PRIMARY KEY,
  name          TEXT NOT NULL,
  email         TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role          TEXT NOT NULL CHECK (role IN ('user', 'admin')),
  created_at    TEXT NOT NULL
);

-- Email uniqueness is case insensitive: Ada@x.com and ada@x.com are one account.
CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email_unique ON users (email COLLATE NOCASE);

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

-- The database itself enforces the unique event code rule.
CREATE UNIQUE INDEX IF NOT EXISTS idx_events_code_unique ON events (code COLLATE NOCASE);
CREATE INDEX IF NOT EXISTS idx_events_starts_at ON events (starts_at);

CREATE TABLE IF NOT EXISTS bookings (
  id                      TEXT PRIMARY KEY,
  user_id                 TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  -- Bookings follow their event when it is deleted. The service refuses to
  -- delete an event that still has confirmed bookings, so a cascade can only
  -- ever remove cancelled history.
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
