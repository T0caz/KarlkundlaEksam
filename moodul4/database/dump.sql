-- Nautilus andmebaasi dump
-- Loodud: 2026-11-30T09:14:59.938Z
PRAGMA foreign_keys = OFF;
BEGIN TRANSACTION;

CREATE TABLE _migrations (name TEXT PRIMARY KEY, applied_at TEXT NOT NULL DEFAULT (datetime('now')));
INSERT INTO "_migrations" ("name", "applied_at") VALUES ('001_init.sql', '2026-11-30 09:06:55');

CREATE TABLE users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  email         TEXT    NOT NULL UNIQUE,
  name          TEXT    NOT NULL,
  password_hash TEXT    NOT NULL,                      -- bcrypt räsi, mitte avatekst
  role          TEXT    NOT NULL DEFAULT 'editor' CHECK (role IN ('admin', 'editor')),
  created_at    TEXT    NOT NULL DEFAULT (datetime('now'))
);
INSERT INTO "users" ("id", "email", "name", "password_hash", "role", "created_at") VALUES (1, 'admin@nautilus-uurimisjaam.ee', 'Administraator', '$2b$12$Ni7uCozZuaVPe90sUQeb2eBblfOLDrNOY2I3.Cya/X1GRmhDUdi.q', 'admin', '2026-11-30 09:06:56');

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
INSERT INTO "expeditions" ("id", "slug", "name", "tagline", "description", "region", "place", "coords", "depth_m", "duration_days", "price_eur", "start_date", "seats", "seats_left", "rating", "reviews", "temperature", "visibility", "wreck_type", "wreck_sank", "wreck_length", "wreck_found", "program_json", "included_json", "is_popular", "is_published", "created_at", "updated_at") VALUES (1, 'hobelovi', 'Hõbelõvi galeon', '17. sajandi kaubalaev, mida Läänemere külm ja magedavõitu vesi on 370 aastat puutumatuna hoidnud.', 'Hõbelõvi oli Hollandis ehitatud galeon, mis uppus 1654. aasta sügistormis teel Stockholmist Amsterdami. Läänemere madal soolsus ei sobi laevaussidele, mistõttu on laeva tammepuust kere, ahtrikaunistused ja isegi osa taglasest säilinud peaaegu algsel kujul.

Sukeldume kolmekesi Nautiluse allveelaevaga 118 meetri sügavusele, tiirleme ümber vraki ning vaatame, kuidas meie ROV-robot skaneerib kere sentimeetri täpsusega 3D-mudeliks. Sinu sukeldumise ajal kogutud andmed lähevad otse Läänemere vrakkide avatud andmebaasi.', 'laanemeri', 'Gotlandi süvik', '57°41′ N, 19°02′ E', 118, 1, 890, '2027-05-15', 6, 2, 4.9, 128, '4 °C', '8–12 m', 'Galeon', '1654', '34 m', '2021', '[["07:30","Kogunemine Visby sadamas ja ohutusinstruktaaž"],["09:00","Laskumine allveelaevaga (umbes 25 minutit)"],["09:30","2,5 tundi vraki juures, ROV-skaneerimine"],["12:30","Tõus pinnale ja lõuna uurimislaeval"],["14:00","3D-mudeli esmane ülevaade koos teadlastega"]]', '["Koht allveelaevas (3 h vee all)","Ohutuskoolitus ja varustus","Lõuna uurimislaeval","Isiklik 3D-skaneeringu koopia","Sukeldumistunnistus"]', 1, 1, '2026-10-02 12:00:00', '2026-11-30 09:06:56');
INSERT INTO "expeditions" ("id", "slug", "name", "tagline", "description", "region", "place", "coords", "depth_m", "duration_days", "price_eur", "start_date", "seats", "seats_left", "rating", "reviews", "temperature", "visibility", "wreck_type", "wreck_sank", "wreck_length", "wreck_found", "program_json", "included_json", "is_popular", "is_published", "created_at", "updated_at") VALUES (2, 'pohjataht', 'Aurik Põhjatäht', '1912. aastal tormis lekkima hakanud reisiaurik, mille illuminaatorite taga on säilinud salongide sisustus.', 'Põhjatäht vedas reisijaid Tallinna ja Helsingi vahel, kuni 1912. aasta novembritormis tekkis kerre leke. Kõik 46 reisijat päästeti, kuid laev vajus Soome lahe keskel 86 meetri sügavusele, kus see püstiasendis tänini seisab.

See on meie algajasõbralikem ekspeditsioon: lühike laskumine, rahulik hoovus ja hea nähtavus. Vaatleme laeva aurumasinat, kaptenisilda ja salongide illuminaatoreid ning aitame kaardistada kere korrosiooni muutusi.', 'laanemeri', 'Soome laht', '59°48′ N, 24°41′ E', 86, 1, 640, '2027-06-05', 6, 4, 4.8, 214, '5 °C', '6–10 m', 'Reisiaurik', '1912', '52 m', '2016', '[["08:00","Kogunemine Tallinna Vanasadamas"],["09:30","Sõit uurimislaevaga vraki kohale"],["10:30","Laskumine ja 2 tundi vraki juures"],["13:00","Lõuna ja andmete ülevaade"],["15:30","Tagasi sadamas"]]', '["Koht allveelaevas (2,5 h vee all)","Transport uurimislaevaga","Lõuna ja kohv","Fotod ja videod sukeldumisest"]', 0, 1, '2026-11-12 12:00:00', '2026-11-30 09:06:56');
INSERT INTO "expeditions" ("id", "slug", "name", "tagline", "description", "region", "place", "coords", "depth_m", "duration_days", "price_eur", "start_date", "seats", "seats_left", "rating", "reviews", "temperature", "visibility", "wreck_type", "wreck_sank", "wreck_length", "wreck_found", "program_json", "included_json", "is_popular", "is_published", "created_at", "updated_at") VALUES (3, 'jaalind', 'Parklaev Jäälind', '1897. aasta polaarekspeditsiooni laev, mis puhkab Svalbardi jää all püstiste mastidega.', 'Jäälind lahkus 1897. aastal Tromsøst, et jõuda põhjapoolusele lähemale kui ükski laev enne teda. Jää surus kere puruks ja meeskond jõudis paatidega rannikule, kuid laev vajus 310 meetri sügavusele, kus jääkülm vesi on hoidnud alles mastid, raad ja isegi laevakella.

Neljapäevane ekspeditsioon algab Longyearbyenist. Iga päev teeb rühm ühe laskumise jäälae alla, kus päikesevalgus paistab läbi jää türkiissinisena. Õhtuti analüüsime koos teadlastega sonariandmeid ja koostame vrakist täpse kaardi.', 'arktika', 'Svalbard', '78°14′ N, 15°38′ E', 310, 4, 7400, '2027-07-12', 6, 3, 5, 47, '−1 °C', '15–20 m', 'Kolmemastiline parklaev', '1897', '47 m', '2019', '[["1. päev","Saabumine Longyearbyeni, ohutus- ja külmakoolitus"],["2. päev","Esimene laskumine ja vraki ülevaatus"],["3. päev","Taglase ja tekiehitiste skaneerimine"],["4. päev","Viimane laskumine ja kokkuvõte"]]', '["3 laskumist allveelaevaga","Majutus uurimislaeval","Kõik toidukorrad","Polaarvarustus ja termokostüüm","Isiklik 3D-mudel vrakist"]', 1, 1, '2026-09-18 12:00:00', '2026-11-30 09:06:56');
INSERT INTO "expeditions" ("id", "slug", "name", "tagline", "description", "region", "place", "coords", "depth_m", "duration_days", "price_eur", "start_date", "seats", "seats_left", "rating", "reviews", "temperature", "visibility", "wreck_type", "wreck_sank", "wreck_length", "wreck_found", "program_json", "included_json", "is_popular", "is_published", "created_at", "updated_at") VALUES (4, 'polaris', 'Polaris Meridian', '1961. aasta tormis uppunud kaubalaev, mille lastiruumid on siiani avastamata.', 'Kaubalaev Polaris Meridian vedas puitu ja masinaosi Bergenist Reykjavíki, kui 1961. aasta jaanuaritormis lasti kinnitused purunesid. Meeskond päästeti naaberlaevale, laev aga vajus Norra meres 1240 meetri sügavusele.

Sellele sügavusele ei ulatu ükski päikesekiir. Meie allveelaeva prožektorid on ainsad valgusallikad, mida see vrakk on 65 aasta jooksul näinud. Ekspeditsiooni eesmärk on kaardistada laeva lastiruumid ja jälgida, kuidas süvamere elustik on vraki asustanud.', 'atlandi', 'Norra meri', '63°02′ N, 3°55′ E', 1240, 3, 12900, '2027-08-09', 4, 4, 4.9, 31, '−0,8 °C', 'prožektori valgusvihk', 'Kaubalaev', '1961', '98 m', '2024', '[["1. päev","Väljasõit Ålesundist, instruktaaž"],["2. päev","Laskumine (90 min) ja 3 tundi vraki juures"],["3. päev","Andmete analüüs ja tagasisõit"]]', '["1 süvalaskumine (kokku 6 h)","Majutus uurimislaeval","Kõik toidukorrad","Süvamere bioloogi loeng","Sukeldumistunnistus"]', 0, 1, '2026-11-20 12:00:00', '2026-11-30 09:06:56');
INSERT INTO "expeditions" ("id", "slug", "name", "tagline", "description", "region", "place", "coords", "depth_m", "duration_days", "price_eur", "start_date", "seats", "seats_left", "rating", "reviews", "temperature", "visibility", "wreck_type", "wreck_sank", "wreck_length", "wreck_found", "program_json", "included_json", "is_popular", "is_published", "created_at", "updated_at") VALUES (5, 'kuristiku-kroon', 'Kuristiku kroon', 'Hüdrotermaalsete allikate väli 6100 meetri sügavusel ja selle keskel lebav 1970. aastate batüskaaf.', 'Kuristiku krooniks nimetatakse Filipiini süviku nõlval asuvat mustade suitsetajate välja, mille ümber elab terve ökosüsteem torujaid usse, krabisid ja kalu. 1974. aastal kaotati siin kontroll mehitamata uurimisbatüskaafi Kroon üle ning see on sestpeale lebanud otse allikate kõrval.

See on meie sügavaim ja kõige erilisem ekspeditsioon. Laskumine kestab üle kahe tunni ning korraga osaleb ainult kaks külalist. Iga sukeldumine annab teadlastele haruldasi andmeid elu kohta äärmuslikes tingimustes.', 'vaikne', 'Filipiini süvik', '10°19′ N, 126°40′ E', 6100, 6, 24900, '2027-09-03', 2, 0, 5, 12, '2 °C', 'prožektori valgusvihk', 'Batüskaaf', '1974', '15 m', '2022', '[["1.–2. päev","Saabumine, tervisekontroll ja simulaatoriõpe"],["3. päev","Esimene süvalaskumine"],["4. päev","Puhkepäev ja andmete analüüs"],["5. päev","Teine süvalaskumine"],["6. päev","Kokkuvõte ja tagasisõit"]]', '["2 süvalaskumist","Majutus uurimislaeval","Tervisekontroll","Simulaatoriõpe","Isiklik dokumentaalvideo"]', 1, 1, '2026-08-30 12:00:00', '2026-11-30 09:06:56');
INSERT INTO "expeditions" ("id", "slug", "name", "tagline", "description", "region", "place", "coords", "depth_m", "duration_days", "price_eur", "start_date", "seats", "seats_left", "rating", "reviews", "temperature", "visibility", "wreck_type", "wreck_sank", "wreck_length", "wreck_found", "program_json", "included_json", "is_popular", "is_published", "created_at", "updated_at") VALUES (6, 'amfoorad', 'Amfooride laev', 'Kaks tuhat aastat vana Rooma kaubalaev, mille lastist on säilinud üle 300 savikannu.', 'Rooma kaubalaev uppus umbes 60. aastal pKr Kreeta lõunarannikul. Puidust kere on ammu lagunenud, kuid 62 meetri sügavusel liival lebab endiselt kuhi amfoore — savikannusid, milles veeti veini ja oliiviõli üle kogu Vahemere.

Hele ja soe vesi teeb sellest kõige värvikama ekspeditsiooni. Kahe päeva jooksul teeme kaks laskumist, loendame ja kaardistame amfoore ning aitame arheoloogidel mõista, kust laev teele asus. Esemeid me pinnale ei too — vrakk jääb kaitstud mälestiseks.', 'vahemeri', 'Kreeta', '34°58′ N, 24°45′ E', 62, 2, 1450, '2027-10-02', 6, 6, 4.8, 96, '19 °C', '20–30 m', 'Rooma kaubalaev', '≈ 60 pKr', '≈ 20 m', '2018', '[["1. päev","Kogunemine Chania sadamas, instruktaaž ja esimene laskumine"],["2. päev","Teine laskumine ja arheoloogi loeng"]]', '["2 laskumist allveelaevaga","1 öö hotellis","Lõunad uurimislaeval","Arheoloogi loeng","Fotod ja videod"]', 1, 1, '2026-11-25 12:00:00', '2026-11-30 09:06:56');

CREATE TABLE expedition_images (               -- pildid (1 ekspeditsioon : mitu pilti)
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  expedition_id INTEGER NOT NULL REFERENCES expeditions (id) ON DELETE CASCADE,
  base_name     TEXT    NOT NULL,              -- nt "exp-hobelovi-1" või "u/1733-ab12" (üleslaaditud)
  source        TEXT    NOT NULL DEFAULT 'static' CHECK (source IN ('static', 'upload')),
  alt           TEXT    NOT NULL DEFAULT '',
  position      INTEGER NOT NULL DEFAULT 0
);
INSERT INTO "expedition_images" ("id", "expedition_id", "base_name", "source", "alt", "position") VALUES (1, 1, 'exp-hobelovi-1', 'static', '', 0);
INSERT INTO "expedition_images" ("id", "expedition_id", "base_name", "source", "alt", "position") VALUES (2, 1, 'exp-hobelovi-2', 'static', '', 1);
INSERT INTO "expedition_images" ("id", "expedition_id", "base_name", "source", "alt", "position") VALUES (3, 1, 'sonar-hobelovi', 'static', '', 2);
INSERT INTO "expedition_images" ("id", "expedition_id", "base_name", "source", "alt", "position") VALUES (4, 2, 'exp-pohjataht-1', 'static', '', 0);
INSERT INTO "expedition_images" ("id", "expedition_id", "base_name", "source", "alt", "position") VALUES (5, 2, 'exp-pohjataht-2', 'static', '', 1);
INSERT INTO "expedition_images" ("id", "expedition_id", "base_name", "source", "alt", "position") VALUES (6, 2, 'sonar-pohjataht', 'static', '', 2);
INSERT INTO "expedition_images" ("id", "expedition_id", "base_name", "source", "alt", "position") VALUES (7, 3, 'exp-jaalind-1', 'static', '', 0);
INSERT INTO "expedition_images" ("id", "expedition_id", "base_name", "source", "alt", "position") VALUES (8, 3, 'exp-jaalind-2', 'static', '', 1);
INSERT INTO "expedition_images" ("id", "expedition_id", "base_name", "source", "alt", "position") VALUES (9, 3, 'sonar-jaalind', 'static', '', 2);
INSERT INTO "expedition_images" ("id", "expedition_id", "base_name", "source", "alt", "position") VALUES (10, 4, 'exp-polaris-1', 'static', '', 0);
INSERT INTO "expedition_images" ("id", "expedition_id", "base_name", "source", "alt", "position") VALUES (11, 4, 'exp-polaris-2', 'static', '', 1);
INSERT INTO "expedition_images" ("id", "expedition_id", "base_name", "source", "alt", "position") VALUES (12, 4, 'sonar-polaris', 'static', '', 2);
INSERT INTO "expedition_images" ("id", "expedition_id", "base_name", "source", "alt", "position") VALUES (13, 5, 'exp-kuristiku-kroon-1', 'static', '', 0);
INSERT INTO "expedition_images" ("id", "expedition_id", "base_name", "source", "alt", "position") VALUES (14, 5, 'exp-kuristiku-kroon-2', 'static', '', 1);
INSERT INTO "expedition_images" ("id", "expedition_id", "base_name", "source", "alt", "position") VALUES (15, 5, 'sonar-kuristiku-kroon', 'static', '', 2);
INSERT INTO "expedition_images" ("id", "expedition_id", "base_name", "source", "alt", "position") VALUES (16, 6, 'exp-amfoorad-1', 'static', '', 0);
INSERT INTO "expedition_images" ("id", "expedition_id", "base_name", "source", "alt", "position") VALUES (17, 6, 'exp-amfoorad-2', 'static', '', 1);
INSERT INTO "expedition_images" ("id", "expedition_id", "base_name", "source", "alt", "position") VALUES (18, 6, 'sonar-amfoorad', 'static', '', 2);

CREATE TABLE events (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  date         TEXT NOT NULL,
  title        TEXT NOT NULL,
  place        TEXT NOT NULL,
  status       TEXT NOT NULL CHECK (status IN ('free', 'few', 'sold', 'news')),
  status_label TEXT NOT NULL,
  href         TEXT
);
INSERT INTO "events" ("id", "date", "title", "place", "status", "status_label", "href") VALUES (1, '2026-12-10', 'Avalik loeng „Läänemere vrakkide saladused”', 'Nautiluse külastuskeskus, Tallinn', 'news', 'Tasuta', NULL);
INSERT INTO "events" ("id", "date", "title", "place", "status", "status_label", "href") VALUES (2, '2027-01-15', '2027. aasta hooaja registreerimine algab', 'Veebis', 'news', 'Uudis', NULL);
INSERT INTO "events" ("id", "date", "title", "place", "status", "status_label", "href") VALUES (3, '2027-02-20', 'Polaris Meridiani 3D-mudel avalikustatakse', 'Veebis', 'news', 'Uudis', NULL);
INSERT INTO "events" ("id", "date", "title", "place", "status", "status_label", "href") VALUES (4, '2027-05-15', 'Ekspeditsioon: Hõbelõvi galeon', 'Läänemeri', 'few', 'Viimased kohad', '/ekspeditsioonid/hobelovi');
INSERT INTO "events" ("id", "date", "title", "place", "status", "status_label", "href") VALUES (5, '2027-06-05', 'Ekspeditsioon: Aurik Põhjatäht', 'Soome laht', 'free', 'Kohti vaba', '/ekspeditsioonid/pohjataht');
INSERT INTO "events" ("id", "date", "title", "place", "status", "status_label", "href") VALUES (6, '2027-09-03', 'Ekspeditsioon: Kuristiku kroon', 'Vaikne ookean', 'sold', 'Välja müüdud', '/ekspeditsioonid/kuristiku-kroon');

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
CREATE INDEX idx_expeditions_region ON expeditions (region);
CREATE INDEX idx_expeditions_date ON expeditions (start_date);
CREATE INDEX idx_images_expedition ON expedition_images (expedition_id, position);
COMMIT;
