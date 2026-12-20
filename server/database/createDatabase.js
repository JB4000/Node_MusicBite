import db from './connection.js';

try {
    db.exec('BEGIN TRANSACTION');

    db.exec(`
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            email TEXT NOT NULL UNIQUE,
            password_hash TEXT NOT NULL,
            created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
        ) STRICT;

        CREATE TABLE IF NOT EXISTS tracks (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            title TEXT NOT NULL CHECK (length(trim(title)) > 0),
            artist TEXT,
            description TEXT,
            duration_ms INTEGER NOT NULL CHECK (duration_ms > 0),
            original_filename TEXT NOT NULL,
            storage_filename TEXT NOT NULL UNIQUE,
            mime_type TEXT NOT NULL,
            file_size_bytes INTEGER NOT NULL CHECK (file_size_bytes > 0),
            created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
            updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        ) STRICT;

        CREATE INDEX IF NOT EXISTS idx_tracks_user_id
        ON tracks(user_id);

        CREATE TABLE IF NOT EXISTS loops (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            track_id INTEGER NOT NULL,
            name TEXT NOT NULL CHECK (length(trim(name)) > 0),
            start_time_ms INTEGER NOT NULL CHECK (start_time_ms >= 0),
            end_time_ms INTEGER NOT NULL CHECK (end_time_ms > start_time_ms),
            working_speed REAL NOT NULL DEFAULT 1.0 CHECK (
                working_speed BETWEEN 0.25 AND 1.50
                AND working_speed = round(working_speed, 2)
            ),
            lead_in_enabled INTEGER NOT NULL DEFAULT 0 CHECK (lead_in_enabled IN (0, 1)),
            lead_in_duration_ms INTEGER NOT NULL DEFAULT 0 CHECK (lead_in_duration_ms >= 0),
            preparation_repeat_mode TEXT NOT NULL DEFAULT 'once'
                CHECK (preparation_repeat_mode IN ('once', 'everyRepeat')),
            created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
            updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
            FOREIGN KEY (track_id) REFERENCES tracks(id) ON DELETE CASCADE
        ) STRICT;

        CREATE INDEX IF NOT EXISTS idx_loops_track_id
        ON loops(track_id);
    `);

    db.exec('COMMIT');
} catch (error) {
    if (db.isTransaction) {
        db.exec('ROLLBACK');
    }

    throw error;
} finally {
    db.close();
}
