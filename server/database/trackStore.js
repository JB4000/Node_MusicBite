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
