import db from './connection.js';

export function findLoopsByTrackId(trackId) {
    const loops = db.prepare(`
        SELECT id, track_id AS trackId, name,
            start_time_ms AS startTimeMs,
            end_time_ms AS endTimeMs,
            working_speed AS workingSpeed,
            lead_in_enabled AS leadInEnabled,
            lead_in_duration_ms AS leadInDurationMs,
            preparation_repeat_mode AS preparationRepeatMode,
            created_at AS createdAt,
            updated_at AS updatedAt
        FROM loops
        WHERE track_id = ?
        ORDER BY start_time_ms, id
    `).all(trackId);

    return loops.map((loop) => ({
        ...loop,
        leadInEnabled: loop.leadInEnabled === 1
    }));
}
