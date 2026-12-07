-- Nautilus andmebaasi dump
-- Loodud: 2026-12-07T08:17:28.561Z
PRAGMA foreign_keys = OFF;
BEGIN TRANSACTION;

CREATE TABLE _migrations (name TEXT PRIMARY KEY, applied_at TEXT NOT NULL DEFAULT (datetime('now')));
INSERT INTO "_migrations" ("name", "applied_at") VALUES ('001_init.sql', '2026-12-07 07:42:42');
INSERT INTO "_migrations" ("name", "applied_at") VALUES ('002_english_regions.sql', '2026-12-07 07:42:42');

CREATE TABLE users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  email         TEXT    NOT NULL UNIQUE,
  name          TEXT    NOT NULL,
  password_hash TEXT    NOT NULL,                      -- bcrypt räsi, mitte avatekst
  role          TEXT    NOT NULL DEFAULT 'editor' CHECK (role IN ('admin', 'editor')),
  created_at    TEXT    NOT NULL DEFAULT (datetime('now'))
);
INSERT INTO "users" ("id", "email", "name", "password_hash", "role", "created_at") VALUES (1, 'admin@nautilus-uurimisjaam.ee', 'Administraator', '$2b$12$6y9sGMLT.inwtxxNf60tVuBvYOrYkhVamxYKYLsYP3O1AW0hGJJJ6', 'admin', '2026-12-07 07:42:42');

CREATE TABLE expedition_images (               -- pildid (1 ekspeditsioon : mitu pilti)
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  expedition_id INTEGER NOT NULL REFERENCES expeditions (id) ON DELETE CASCADE,
  base_name     TEXT    NOT NULL,              -- nt "exp-hobelovi-1" või "u/1733-ab12" (üleslaaditud)
  source        TEXT    NOT NULL DEFAULT 'static' CHECK (source IN ('static', 'upload')),
  alt           TEXT    NOT NULL DEFAULT '',
  position      INTEGER NOT NULL DEFAULT 0
);
INSERT INTO "expedition_images" ("id", "expedition_id", "base_name", "source", "alt", "position") VALUES (1, 1, 'scan-silver-lion-1', 'static', '', 0);
INSERT INTO "expedition_images" ("id", "expedition_id", "base_name", "source", "alt", "position") VALUES (2, 1, 'scan-silver-lion-2', 'static', '', 1);
INSERT INTO "expedition_images" ("id", "expedition_id", "base_name", "source", "alt", "position") VALUES (3, 1, 'sonar-silver-lion', 'static', '', 2);
INSERT INTO "expedition_images" ("id", "expedition_id", "base_name", "source", "alt", "position") VALUES (4, 2, 'scan-northern-star-1', 'static', '', 0);
INSERT INTO "expedition_images" ("id", "expedition_id", "base_name", "source", "alt", "position") VALUES (5, 2, 'scan-northern-star-2', 'static', '', 1);
INSERT INTO "expedition_images" ("id", "expedition_id", "base_name", "source", "alt", "position") VALUES (6, 2, 'sonar-northern-star', 'static', '', 2);
INSERT INTO "expedition_images" ("id", "expedition_id", "base_name", "source", "alt", "position") VALUES (7, 3, 'scan-ice-bird-1', 'static', '', 0);
INSERT INTO "expedition_images" ("id", "expedition_id", "base_name", "source", "alt", "position") VALUES (8, 3, 'scan-ice-bird-2', 'static', '', 1);
INSERT INTO "expedition_images" ("id", "expedition_id", "base_name", "source", "alt", "position") VALUES (9, 3, 'sonar-ice-bird', 'static', '', 2);
INSERT INTO "expedition_images" ("id", "expedition_id", "base_name", "source", "alt", "position") VALUES (10, 4, 'scan-polaris-meridian-1', 'static', '', 0);
INSERT INTO "expedition_images" ("id", "expedition_id", "base_name", "source", "alt", "position") VALUES (11, 4, 'scan-polaris-meridian-2', 'static', '', 1);
INSERT INTO "expedition_images" ("id", "expedition_id", "base_name", "source", "alt", "position") VALUES (12, 4, 'sonar-polaris-meridian', 'static', '', 2);
INSERT INTO "expedition_images" ("id", "expedition_id", "base_name", "source", "alt", "position") VALUES (13, 5, 'scan-abyss-crown-1', 'static', '', 0);
INSERT INTO "expedition_images" ("id", "expedition_id", "base_name", "source", "alt", "position") VALUES (14, 5, 'scan-abyss-crown-2', 'static', '', 1);
INSERT INTO "expedition_images" ("id", "expedition_id", "base_name", "source", "alt", "position") VALUES (15, 5, 'sonar-abyss-crown', 'static', '', 2);
INSERT INTO "expedition_images" ("id", "expedition_id", "base_name", "source", "alt", "position") VALUES (16, 6, 'scan-amphora-wreck-1', 'static', '', 0);
INSERT INTO "expedition_images" ("id", "expedition_id", "base_name", "source", "alt", "position") VALUES (17, 6, 'scan-amphora-wreck-2', 'static', '', 1);
INSERT INTO "expedition_images" ("id", "expedition_id", "base_name", "source", "alt", "position") VALUES (18, 6, 'sonar-amphora-wreck', 'static', '', 2);

CREATE TABLE events (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  date         TEXT NOT NULL,
  title        TEXT NOT NULL,
  place        TEXT NOT NULL,
  status       TEXT NOT NULL CHECK (status IN ('free', 'few', 'sold', 'news')),
  status_label TEXT NOT NULL,
  href         TEXT
);
INSERT INTO "events" ("id", "date", "title", "place", "status", "status_label", "href") VALUES (1, '2026-12-10', 'Public lecture: secrets of the Baltic wrecks', 'Nautilus visitor centre, Tallinn', 'news', 'Free', NULL);
INSERT INTO "events" ("id", "date", "title", "place", "status", "status_label", "href") VALUES (2, '2027-01-15', 'Booking opens for the 2027 season', 'Online', 'news', 'News', NULL);
INSERT INTO "events" ("id", "date", "title", "place", "status", "status_label", "href") VALUES (3, '2027-02-20', 'Polaris Meridian 3D model goes public', 'Online', 'news', 'News', NULL);
INSERT INTO "events" ("id", "date", "title", "place", "status", "status_label", "href") VALUES (4, '2027-05-15', 'Expedition: The Silver Lion', 'Baltic Sea', 'few', 'Last seats', '/expeditions/silver-lion');
INSERT INTO "events" ("id", "date", "title", "place", "status", "status_label", "href") VALUES (5, '2027-06-05', 'Expedition: SS Northern Star', 'Gulf of Finland', 'free', 'Open', '/expeditions/northern-star');
INSERT INTO "events" ("id", "date", "title", "place", "status", "status_label", "href") VALUES (6, '2027-09-03', 'Expedition: The Abyss Crown', 'Pacific Ocean', 'sold', 'Sold out', '/expeditions/abyss-crown');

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

CREATE TABLE "expeditions" (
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
INSERT INTO "expeditions" ("id", "slug", "name", "tagline", "description", "region", "place", "coords", "depth_m", "duration_days", "price_eur", "start_date", "seats", "seats_left", "rating", "reviews", "temperature", "visibility", "wreck_type", "wreck_sank", "wreck_length", "wreck_found", "program_json", "included_json", "is_popular", "is_published", "created_at", "updated_at") VALUES (1, 'silver-lion', 'The Silver Lion', 'A 17th-century merchant galleon the cold, brackish Baltic has kept untouched for 370 years.', 'The Silver Lion was a Dutch-built galleon that went down in an autumn storm in 1654, bound from Stockholm to Amsterdam. The Baltic is too fresh for shipworms, so her oak hull, carved stern and even parts of the rigging survive almost as they were built.

Three guests descend with our pilot to 118 metres, circle the wreck and watch our ROV scan the hull into a centimetre-accurate 3D model. The data collected on your dive goes straight into the open Baltic wreck archive.', 'baltic', 'Gotland Deep', '57°41′ N, 19°02′ E', 118, 1, 890, '2027-05-15', 6, 2, 4.9, 128, '4 °C', '8–12 m', 'Dutch galleon', '1654', '34 m', '2021', '[["07:30","Muster at Visby harbour, safety briefing"],["09:00","Descent in the submersible (about 25 minutes)"],["09:30","2.5 hours at the wreck while the ROV scans"],["12:30","Ascent and lunch on the research vessel"],["14:00","First look at the 3D model with the science team"]]', '["A seat in the submersible (3 h underwater)","Safety training and gear","Lunch on the research vessel","Your own copy of the 3D scan","Dive certificate"]', 1, 1, '2026-10-02 12:00:00', '2026-12-07 07:42:42');
INSERT INTO "expeditions" ("id", "slug", "name", "tagline", "description", "region", "place", "coords", "depth_m", "duration_days", "price_eur", "start_date", "seats", "seats_left", "rating", "reviews", "temperature", "visibility", "wreck_type", "wreck_sank", "wreck_length", "wreck_found", "program_json", "included_json", "is_popular", "is_published", "created_at", "updated_at") VALUES (2, 'northern-star', 'SS Northern Star', 'A 1912 passenger steamer that sank upright — the saloon furniture is still behind her portholes.', 'Northern Star carried passengers between Tallinn and Helsinki until a November storm in 1912 opened a leak in her hull. All 46 passengers were rescued, and the ship settled upright on the floor of the Gulf of Finland, 86 metres down.

This is our most beginner-friendly dive: a short descent, gentle current and good visibility. We look at the engine, the bridge and the saloon portholes, and help map how the hull is corroding year by year.', 'baltic', 'Gulf of Finland', '59°48′ N, 24°41′ E', 86, 1, 640, '2027-06-05', 6, 4, 4.8, 214, '5 °C', '6–10 m', 'Passenger steamer', '1912', '52 m', '2016', '[["08:00","Muster at Tallinn Old Harbour"],["09:30","Transit on the research vessel"],["10:30","Descent and two hours at the wreck"],["13:00","Lunch and data review"],["15:30","Back in harbour"]]', '["A seat in the submersible (2.5 h underwater)","Research vessel transfer","Lunch and coffee","Photos and video of your dive"]', 0, 1, '2026-11-12 12:00:00', '2026-12-07 07:42:42');
INSERT INTO "expeditions" ("id", "slug", "name", "tagline", "description", "region", "place", "coords", "depth_m", "duration_days", "price_eur", "start_date", "seats", "seats_left", "rating", "reviews", "temperature", "visibility", "wreck_type", "wreck_sank", "wreck_length", "wreck_found", "program_json", "included_json", "is_popular", "is_published", "created_at", "updated_at") VALUES (3, 'ice-bird', 'The Ice Bird', 'A polar barque from 1897, resting under the Svalbard ice with all three masts still standing.', 'The Ice Bird left Tromsø in 1897 to sail closer to the North Pole than any ship before her. The pack ice crushed her hull; the crew reached the coast in open boats, and the ship sank to 310 metres, where near-freezing water has kept her masts, yards and even the ship’s bell.

Four days out of Longyearbyen. Each day the group makes one descent beneath the ice ceiling, where sunlight filters down turquoise. In the evenings we work through the sonar data with the scientists and draw up an exact map of the wreck.', 'arctic', 'Svalbard', '78°14′ N, 15°38′ E', 310, 4, 7400, '2027-07-12', 6, 3, 5, 47, '−1 °C', '15–20 m', 'Three-masted barque', '1897', '47 m', '2019', '[["Day 1","Arrival in Longyearbyen, safety and cold-water training"],["Day 2","First descent and survey of the wreck"],["Day 3","Scanning the rigging and deck structures"],["Day 4","Final descent and debrief"]]', '["3 descents in the submersible","Berth on the research vessel","All meals","Polar gear and thermal suit","Your own 3D model of the wreck"]', 1, 1, '2026-09-18 12:00:00', '2026-12-07 07:42:42');
INSERT INTO "expeditions" ("id", "slug", "name", "tagline", "description", "region", "place", "coords", "depth_m", "duration_days", "price_eur", "start_date", "seats", "seats_left", "rating", "reviews", "temperature", "visibility", "wreck_type", "wreck_sank", "wreck_length", "wreck_found", "program_json", "included_json", "is_popular", "is_published", "created_at", "updated_at") VALUES (4, 'polaris-meridian', 'Polaris Meridian', 'A freighter lost in a 1961 storm. Her cargo holds have never been seen.', 'The freighter Polaris Meridian was carrying timber and machine parts from Bergen to Reykjavík when her cargo broke loose in a January storm in 1961. The crew was taken off by a nearby ship; the freighter sank to 1,240 metres in the Norwegian Sea.

No sunlight reaches this depth. Our floodlights are the only light this wreck has seen in 65 years. The goal of the expedition is to map the cargo holds and record how deep-sea life has colonised the hull.', 'atlantic', 'Norwegian Sea', '63°02′ N, 3°55′ E', 1240, 3, 12900, '2027-08-09', 4, 4, 4.9, 31, '−0.8 °C', 'floodlight range', 'Cargo ship', '1961', '98 m', '2024', '[["Day 1","Departure from Ålesund, briefing"],["Day 2","90-minute descent and 3 hours at the wreck"],["Day 3","Data analysis and return"]]', '["1 deep descent (6 h in total)","Berth on the research vessel","All meals","Lecture by a deep-sea biologist","Dive certificate"]', 0, 1, '2026-11-20 12:00:00', '2026-12-07 07:42:42');
INSERT INTO "expeditions" ("id", "slug", "name", "tagline", "description", "region", "place", "coords", "depth_m", "duration_days", "price_eur", "start_date", "seats", "seats_left", "rating", "reviews", "temperature", "visibility", "wreck_type", "wreck_sank", "wreck_length", "wreck_found", "program_json", "included_json", "is_popular", "is_published", "created_at", "updated_at") VALUES (5, 'abyss-crown', 'The Abyss Crown', 'A field of hydrothermal vents 6,100 metres down, with a 1970s bathyscaphe lying in the middle.', 'The Abyss Crown is a field of black smokers on the slope of the Philippine Trench, home to a whole ecosystem of tube worms, crabs and fish. In 1974 an uncrewed research bathyscaphe called Crown was lost here; it has rested beside the vents ever since.

This is our deepest and most exceptional expedition. The descent alone takes more than two hours and only two guests go at a time. Every dive gives scientists rare data about life in extreme conditions.', 'pacific', 'Philippine Trench', '10°19′ N, 126°40′ E', 6100, 6, 24900, '2027-09-03', 2, 0, 5, 12, '2 °C', 'floodlight range', 'Bathyscaphe', '1974', '15 m', '2022', '[["Day 1–2","Arrival, medical check and simulator training"],["Day 3","First deep descent"],["Day 4","Rest day and data analysis"],["Day 5","Second deep descent"],["Day 6","Debrief and departure"]]', '["2 deep descents","Berth on the research vessel","Medical check","Simulator training","Your own documentary film"]', 1, 1, '2026-08-30 12:00:00', '2026-12-07 07:42:42');
INSERT INTO "expeditions" ("id", "slug", "name", "tagline", "description", "region", "place", "coords", "depth_m", "duration_days", "price_eur", "start_date", "seats", "seats_left", "rating", "reviews", "temperature", "visibility", "wreck_type", "wreck_sank", "wreck_length", "wreck_found", "program_json", "included_json", "is_popular", "is_published", "created_at", "updated_at") VALUES (6, 'amphora-wreck', 'The Amphora Wreck', 'A Roman cargo ship two thousand years old — more than 300 clay amphorae still lie where she sank.', 'A Roman merchant ship sank off the south coast of Crete around AD 60. The wooden hull is long gone, but at 62 metres a mound of amphorae still lies on the sand — the clay jars that carried wine and olive oil across the whole Mediterranean.

Clear, warm water makes this our most colourful expedition. Over two days we make two descents, count and map the amphorae and help archaeologists work out where the ship sailed from. Nothing is brought to the surface — the wreck stays a protected monument.', 'mediterranean', 'Crete', '34°58′ N, 24°45′ E', 62, 2, 1450, '2027-10-02', 6, 6, 4.8, 96, '19 °C', '20–30 m', 'Roman merchant ship', 'c. AD 60', 'c. 20 m', '2018', '[["Day 1","Muster at Chania harbour, briefing and first descent"],["Day 2","Second descent and a talk by the archaeologist"]]', '["2 descents in the submersible","1 night in a hotel","Lunches on the research vessel","Talk by an archaeologist","Photos and video"]', 1, 1, '2026-11-25 12:00:00', '2026-12-07 07:42:42');
CREATE INDEX idx_images_expedition ON expedition_images (expedition_id, position);
CREATE INDEX idx_expeditions_region ON expeditions (region);
CREATE INDEX idx_expeditions_date ON expeditions (start_date);
COMMIT;
