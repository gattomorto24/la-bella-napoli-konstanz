-- Dedicated names preserve any tables belonging to the preliminary Worker.
PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS lbn_settings (id INTEGER PRIMARY KEY CHECK(id=1), value TEXT NOT NULL CHECK(json_valid(value)));
INSERT OR IGNORE INTO lbn_settings VALUES (1,'{"durationMinutes":90,"hours":{"timeZone":"Europe/Berlin","week":{"0":["17:00","22:00"],"1":["17:00","22:00"],"2":null,"3":["17:00","22:00"],"4":["17:00","22:00"],"5":["17:00","22:00"],"6":["17:00","22:00"]},"exceptions":[]}}');
CREATE TABLE IF NOT EXISTS lbn_sessions (hash TEXT PRIMARY KEY, csrf TEXT NOT NULL, expires INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS lbn_session_expiry ON lbn_sessions(expires);
CREATE TABLE IF NOT EXISTS lbn_rate (key TEXT PRIMARY KEY, count INTEGER NOT NULL, expires INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS lbn_rate_expiry ON lbn_rate(expires);
CREATE TABLE IF NOT EXISTS lbn_tables (
 id TEXT PRIMARY KEY, name TEXT NOT NULL, minCapacity INTEGER NOT NULL CHECK(minCapacity>=1),
 maxCapacity INTEGER NOT NULL CHECK(maxCapacity>=minCapacity AND maxCapacity<=100),
 area TEXT NOT NULL CHECK(area IN ('indoor','terrace')), enabled INTEGER NOT NULL CHECK(enabled IN (0,1))
);
CREATE TABLE IF NOT EXISTS lbn_reservations (
 id TEXT PRIMARY KEY, reference TEXT NOT NULL UNIQUE,
 name TEXT NOT NULL, phone TEXT NOT NULL, email TEXT,
 date TEXT NOT NULL, time TEXT NOT NULL, startMinute INTEGER NOT NULL CHECK(startMinute BETWEEN 0 AND 1439),
 partySize INTEGER NOT NULL CHECK(partySize BETWEEN 1 AND 20),
 seatingPreference TEXT NOT NULL CHECK(seatingPreference IN ('any','indoor','terrace')),
 tableId TEXT REFERENCES lbn_tables(id) ON DELETE RESTRICT,
 notes TEXT NOT NULL DEFAULT '', status TEXT NOT NULL CHECK(status IN ('pending','confirmed','seated','completed','cancelled','no_show')),
 source TEXT NOT NULL CHECK(source IN ('website','telephone','walk_in','manual')),
 locale TEXT NOT NULL CHECK(locale IN ('de','it','en')),
 durationMinutes INTEGER NOT NULL CHECK(durationMinutes BETWEEN 15 AND 360),
 createdAt TEXT NOT NULL, version INTEGER NOT NULL DEFAULT 1,
 history TEXT NOT NULL CHECK(json_valid(history))
);
CREATE INDEX IF NOT EXISTS lbn_reservation_date ON lbn_reservations(date,time);
CREATE INDEX IF NOT EXISTS lbn_reservation_table ON lbn_reservations(tableId,date,status,startMinute);
CREATE TABLE IF NOT EXISTS lbn_idempotency (
 key TEXT PRIMARY KEY, fingerprint TEXT NOT NULL,
 reservationId TEXT NOT NULL REFERENCES lbn_reservations(id) ON DELETE CASCADE,
 expires INTEGER NOT NULL, response TEXT NOT NULL CHECK(json_valid(response))
);
CREATE INDEX IF NOT EXISTS lbn_key_expiry ON lbn_idempotency(expires);
-- Triggers execute within the same SQLite transaction as INSERT / UPDATE.
-- Concurrent Workers cannot race between availability check and assignment.
CREATE TRIGGER IF NOT EXISTS lbn_assign_insert BEFORE INSERT ON lbn_reservations
WHEN NEW.tableId IS NOT NULL AND NEW.status IN ('pending','confirmed','seated')
BEGIN
 SELECT RAISE(ABORT,'table_conflict') WHERE NOT EXISTS (
 SELECT 1 FROM lbn_tables t WHERE t.id=NEW.tableId AND t.enabled=1 AND NEW.partySize BETWEEN t.minCapacity AND t.maxCapacity AND (NEW.seatingPreference='any' OR NEW.seatingPreference=t.area));
 SELECT RAISE(ABORT,'table_conflict') WHERE EXISTS (
 SELECT 1 FROM lbn_reservations r WHERE r.tableId=NEW.tableId AND r.date=NEW.date AND r.status IN ('pending','confirmed','seated') AND r.startMinute<NEW.startMinute+NEW.durationMinutes AND NEW.startMinute<r.startMinute+r.durationMinutes);
END;
CREATE TRIGGER IF NOT EXISTS lbn_assign_update BEFORE UPDATE ON lbn_reservations
WHEN NEW.tableId IS NOT NULL AND NEW.status IN ('pending','confirmed','seated')
BEGIN
 SELECT RAISE(ABORT,'table_conflict') WHERE NOT EXISTS (
 SELECT 1 FROM lbn_tables t WHERE t.id=NEW.tableId AND t.enabled=1 AND NEW.partySize BETWEEN t.minCapacity AND t.maxCapacity AND (NEW.seatingPreference='any' OR NEW.seatingPreference=t.area));
 SELECT RAISE(ABORT,'table_conflict') WHERE EXISTS (
 SELECT 1 FROM lbn_reservations r WHERE r.id<>NEW.id AND r.tableId=NEW.tableId AND r.date=NEW.date AND r.status IN ('pending','confirmed','seated') AND r.startMinute<NEW.startMinute+NEW.durationMinutes AND NEW.startMinute<r.startMinute+r.durationMinutes);
END;
CREATE TRIGGER IF NOT EXISTS lbn_protect_table_delete BEFORE DELETE ON lbn_tables
BEGIN SELECT RAISE(ABORT,'table_conflict') WHERE EXISTS(SELECT 1 FROM lbn_reservations WHERE tableId=OLD.id AND status IN ('pending','confirmed','seated'));
-- Historical rows retain their booking; removing a physical table unassigns its id.
UPDATE lbn_reservations SET tableId=NULL WHERE tableId=OLD.id;
END;
CREATE TRIGGER IF NOT EXISTS lbn_protect_table_update BEFORE UPDATE ON lbn_tables
BEGIN SELECT RAISE(ABORT,'table_conflict') WHERE EXISTS(SELECT 1 FROM lbn_reservations r WHERE r.tableId=OLD.id AND r.status IN ('pending','confirmed','seated') AND (NEW.enabled=0 OR r.partySize<NEW.minCapacity OR r.partySize>NEW.maxCapacity OR (r.seatingPreference<>'any' AND r.seatingPreference<>NEW.area)));
END;
