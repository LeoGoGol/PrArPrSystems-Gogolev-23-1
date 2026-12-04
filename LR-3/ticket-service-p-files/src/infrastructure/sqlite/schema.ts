import type { DatabaseSync } from 'node:sqlite';
import { TICKET_STATUSES } from '../../domain/ticket-status';

const statusList = TICKET_STATUSES.map((status) => `'${status}'`).join(', ');

/**
 * Схема соответствует ERD из отчёта (docs/db-erd.mmd).
 * В тестах и демо — SQLite: uuid и timestamptz хранятся как TEXT (ISO-8601, UTC).
 * В продакшене те же таблицы создаются в PostgreSQL 16.
 */
const SCHEMA = `
CREATE TABLE stores (
  store_id   TEXT PRIMARY KEY,
  name       TEXT NOT NULL,
  city       TEXT NOT NULL,
  address    TEXT NOT NULL,
  latitude   REAL NOT NULL,
  longitude  REAL NOT NULL
);

CREATE TABLE skills (
  skill_id INTEGER PRIMARY KEY,
  code     TEXT NOT NULL UNIQUE,
  name     TEXT NOT NULL
);

CREATE TABLE customers (
  customer_id TEXT PRIMARY KEY,
  phone       TEXT NOT NULL UNIQUE,
  email       TEXT,
  full_name   TEXT,
  created_at  TEXT NOT NULL
);

CREATE TABLE consultants (
  consultant_id TEXT PRIMARY KEY,
  store_id      TEXT NOT NULL REFERENCES stores (store_id),
  full_name     TEXT NOT NULL,
  phone         TEXT NOT NULL UNIQUE,
  availability  TEXT NOT NULL CHECK (availability IN ('AVAILABLE', 'BUSY', 'OFF_SHIFT')),
  created_at    TEXT NOT NULL
);

CREATE TABLE consultant_skills (
  consultant_id TEXT    NOT NULL REFERENCES consultants (consultant_id),
  skill_id      INTEGER NOT NULL REFERENCES skills (skill_id),
  PRIMARY KEY (consultant_id, skill_id)
);

CREATE TABLE tickets (
  ticket_id         TEXT PRIMARY KEY,
  customer_id       TEXT    NOT NULL REFERENCES customers (customer_id),
  store_id          TEXT    NOT NULL REFERENCES stores (store_id),
  required_skill_id INTEGER NOT NULL REFERENCES skills (skill_id),
  consultant_id     TEXT REFERENCES consultants (consultant_id),
  device_type       TEXT NOT NULL,
  description       TEXT NOT NULL,
  status            TEXT NOT NULL CHECK (status IN (${statusList})),
  created_at        TEXT NOT NULL,
  updated_at        TEXT NOT NULL,
  closed_at         TEXT,
  rating            INTEGER CHECK (rating BETWEEN 1 AND 5),
  rating_comment    TEXT
);

CREATE TABLE work_entries (
  work_entry_id TEXT PRIMARY KEY,
  ticket_id     TEXT NOT NULL REFERENCES tickets (ticket_id),
  consultant_id TEXT NOT NULL REFERENCES consultants (consultant_id),
  summary       TEXT NOT NULL,
  created_at    TEXT NOT NULL
);
`;

export function applySchema(db: DatabaseSync): void {
  db.exec('PRAGMA foreign_keys = ON');
  db.exec(SCHEMA);
}
