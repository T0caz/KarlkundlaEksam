-- 001: algne andmebaasi struktuur
PRAGMA foreign_keys = ON;

CREATE TABLE users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  email         TEXT    NOT NULL UNIQUE,
  name          TEXT    NOT NULL,
  password_hash TEXT    NOT NULL,                      -- bcrypt räsi, mitte avatekst
  role          TEXT    NOT NULL DEFAULT 'editor' CHECK (role IN ('admin', 'editor')),
  created_at    TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE expeditions (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  slug          TEXT    NOT NULL UNIQUE,
  name          TEXT    NOT NULL,                      -- nimi
  tagline       TEXT    NOT NULL DEFAULT '',
  description   TEXT    NOT NULL,                      -- kirjeldus (lõigud tühja reaga eraldatud)
  region        TEXT    NOT NULL CHECK (region IN ('laanemeri', 'arktika', 'atlandi', 'vaikne', 'vahemeri')),
  place         TEXT    NOT NULL,                      -- asukoht
  coords        TEXT    NOT NULL DEFAULT '',
  depth_m       INTEGER NOT NULL CHECK (depth_m BETWEEN 1 AND 11000),   -- sügavus
  duration_days INTEGER NOT NULL CHECK (duration_days BETWEEN 1 AND 30), -- kestus
  price_eur     INTEGER NOT NULL CHECK (price_eur >= 0),                 -- hind
  start_date    TEXT    NOT NULL,                                        -- kuupäev (YYYY-MM-DD)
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
CREATE INDEX idx_expeditions_region ON expeditions (region);
CREATE INDEX idx_expeditions_date ON expeditions (start_date);

CREATE TABLE expedition_images (               -- pildid (1 ekspeditsioon : mitu pilti)
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  expedition_id INTEGER NOT NULL REFERENCES expeditions (id) ON DELETE CASCADE,
  base_name     TEXT    NOT NULL,              -- nt "exp-hobelovi-1" või "u/1733-ab12" (üleslaaditud)
  source        TEXT    NOT NULL DEFAULT 'static' CHECK (source IN ('static', 'upload')),
  alt           TEXT    NOT NULL DEFAULT '',
  position      INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX idx_images_expedition ON expedition_images (expedition_id, position);

CREATE TABLE events (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  date         TEXT NOT NULL,
  title        TEXT NOT NULL,
  place        TEXT NOT NULL,
  status       TEXT NOT NULL CHECK (status IN ('free', 'few', 'sold', 'news')),
  status_label TEXT NOT NULL,
  href         TEXT
);

CREATE TABLE contact_messages (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  name        TEXT    NOT NULL,
  email       TEXT    NOT NULL,
  phone       TEXT    NOT NULL DEFAULT '',
  topic       TEXT    NOT NULL,
  message     TEXT    NOT NULL,
  ip_hash     TEXT,                              -- IP räsi (spämmi jälgimiseks, privaatsus)
  email_sent  INTEGER NOT NULL DEFAULT 0,
  is_read     INTEGER NOT NULL DEFAULT 0,
  created_at  TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE registrations (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  expedition_id INTEGER REFERENCES expeditions (id) ON DELETE SET NULL,
  mode          TEXT    NOT NULL CHECK (mode IN ('register', 'donate')),
  first_name    TEXT    NOT NULL,
  last_name     TEXT    NOT NULL,
  email         TEXT    NOT NULL,
  phone         TEXT    NOT NULL DEFAULT '',
  people        INTEGER NOT NULL DEFAULT 0,
  experience    TEXT    NOT NULL DEFAULT '',
  donation_eur  INTEGER NOT NULL DEFAULT 0,
  monthly       INTEGER NOT NULL DEFAULT 0,
  note          TEXT    NOT NULL DEFAULT '',
  total_eur     INTEGER NOT NULL DEFAULT 0,
  created_at    TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE sessions (
  sid     TEXT    PRIMARY KEY,
  sess    TEXT    NOT NULL,
  expires INTEGER NOT NULL
);
