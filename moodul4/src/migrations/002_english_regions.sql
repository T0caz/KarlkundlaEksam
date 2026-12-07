-- 002: v2 redesign — English region keys.
-- SQLite cannot change a CHECK constraint in place, so the table is rebuilt
-- (the documented 12-step procedure: foreign keys are switched off by migrate.js around this file).
CREATE TABLE expeditions_new (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  slug          TEXT    NOT NULL UNIQUE,
  name          TEXT    NOT NULL,
  tagline       TEXT    NOT NULL DEFAULT '',
  description   TEXT    NOT NULL,
  region        TEXT    NOT NULL CHECK (region IN ('baltic', 'arctic', 'atlantic', 'pacific', 'mediterranean')),
  place         TEXT    NOT NULL,
  coords        TEXT    NOT NULL DEFAULT '',
  depth_m       INTEGER NOT NULL CHECK (depth_m BETWEEN 1 AND 11000),
  duration_days INTEGER NOT NULL CHECK (duration_days BETWEEN 1 AND 30),
  price_eur     INTEGER NOT NULL CHECK (price_eur >= 0),
  start_date    TEXT    NOT NULL,
  seats         INTEGER NOT NULL DEFAULT 6 CHECK (seats BETWEEN 1 AND 50),
  seats_left    INTEGER NOT NULL DEFAULT 6 CHECK (seats_left >= 0),
  rating        REAL    NOT NULL DEFAULT 5.0,
  reviews       INTEGER NOT NULL DEFAULT 0,
  temperature   TEXT    NOT NULL DEFAULT '',
  visibility    TEXT    NOT NULL DEFAULT '',
  wreck_type    TEXT    NOT NULL DEFAULT '',
  wreck_sank    TEXT    NOT NULL DEFAULT '',
  wreck_length  TEXT    NOT NULL DEFAULT '',
  wreck_found   TEXT    NOT NULL DEFAULT '',
  program_json  TEXT    NOT NULL DEFAULT '[]',
  included_json TEXT    NOT NULL DEFAULT '[]',
  is_popular    INTEGER NOT NULL DEFAULT 0,
  is_published  INTEGER NOT NULL DEFAULT 1,
  created_at    TEXT    NOT NULL DEFAULT (datetime('now')),
  updated_at    TEXT    NOT NULL DEFAULT (datetime('now'))
);
INSERT INTO expeditions_new
SELECT id, slug, name, tagline, description,
  CASE region WHEN 'laanemeri' THEN 'baltic' WHEN 'arktika' THEN 'arctic' WHEN 'atlandi' THEN 'atlantic' WHEN 'vaikne' THEN 'pacific' WHEN 'vahemeri' THEN 'mediterranean' ELSE region END,
  place, coords, depth_m, duration_days, price_eur, start_date, seats, seats_left, rating, reviews, temperature, visibility,
  wreck_type, wreck_sank, wreck_length, wreck_found, program_json, included_json, is_popular, is_published, created_at, updated_at
FROM expeditions;
DROP TABLE expeditions;
ALTER TABLE expeditions_new RENAME TO expeditions;
CREATE INDEX idx_expeditions_region ON expeditions (region);
CREATE INDEX idx_expeditions_date ON expeditions (start_date);
