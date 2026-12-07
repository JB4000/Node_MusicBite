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
