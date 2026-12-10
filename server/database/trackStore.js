import db from './connection.js';

export function findTracksByUserId(userId) {
    return db.prepare(`
        SELECT id, user_id AS userId, title, artist, description,
            duration_ms AS durationMs,
            original_filename AS originalFilename,
            mime_type AS mimeType,
            file_size_bytes AS fileSizeBytes,
            created_at AS createdAt,
            updated_at AS updatedAt
        FROM tracks
        WHERE user_id = ?
        ORDER BY id
    `).all(userId);
}

export function findTrackByIdAndUserId(trackId, userId) {
    return db.prepare(`
        SELECT id, user_id AS userId, title, artist, description,
            duration_ms AS durationMs,
            original_filename AS originalFilename,
            mime_type AS mimeType,
            file_size_bytes AS fileSizeBytes,
            created_at AS createdAt,
            updated_at AS updatedAt
        FROM tracks
        WHERE id = ? AND user_id = ?
    `).get(trackId, userId);
}

export function createTrack(track) {
    db.exec('BEGIN');

    try {
        const result = db.prepare(`
            INSERT INTO tracks (
                user_id,
                title,
                artist,
                description,
                duration_ms,
                original_filename,
                storage_filename,
                mime_type,
                file_size_bytes
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
            track.userId,
            track.title,
            track.artist,
            track.description,
            track.durationMs,
            track.originalFilename,
            track.storageFilename,
            track.mimeType,
            track.fileSizeBytes
        );

        const createdTrack = findTrackByIdAndUserId(
            result.lastInsertRowid,
            track.userId
        );

        if (!createdTrack) {
            throw new Error('Failed to retrieve created track.');
        }

        db.exec('COMMIT');

        return createdTrack;
    } catch (error) {
        if (db.isTransaction) {
            db.exec('ROLLBACK');
        }

        throw error;
    }
}

export function findTrackStorageByIdAndUserId(trackId, userId) {
    return db.prepare(`
        SELECT storage_filename AS storageFilename,
            mime_type AS mimeType
        FROM tracks
        WHERE id = ? AND user_id = ?
    `).get(trackId, userId);
}
