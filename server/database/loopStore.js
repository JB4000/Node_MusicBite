import db from './connection.js';

const loopColumns = `
    id, track_id AS trackId, name,
    start_time_ms AS startTimeMs,
    end_time_ms AS endTimeMs,
    working_speed AS workingSpeed,
    lead_in_enabled AS leadInEnabled,
    lead_in_duration_ms AS leadInDurationMs,
    preparation_repeat_mode AS preparationRepeatMode,
    created_at AS createdAt,
    updated_at AS updatedAt
`;

function toLoop(row) {
    return {
        ...row,
        leadInEnabled: row.leadInEnabled === 1
    };
}

export function findLoopsByTrackId(trackId) {
    const rows = db.prepare(`
        SELECT ${loopColumns}
        FROM loops
        WHERE track_id = ?
        ORDER BY start_time_ms, id
    `).all(trackId);

    return rows.map(toLoop);
}

function findLoopByIdAndTrackId(loopId, trackId) {
    const row = db.prepare(`
        SELECT ${loopColumns}
        FROM loops
        WHERE id = ? AND track_id = ?
    `).get(loopId, trackId);

    if (!row) {
        return null;
    }

    return toLoop(row);
}

export function createLoop(trackId, loop) {
    db.exec('BEGIN');

    try {
        const result = db.prepare(`
            INSERT INTO loops (
                track_id,
                name,
                start_time_ms,
                end_time_ms,
                working_speed,
                lead_in_enabled,
                lead_in_duration_ms,
                preparation_repeat_mode
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
            trackId,
            loop.name,
            loop.startTimeMs,
            loop.endTimeMs,
            loop.workingSpeed,
            Number(loop.leadInEnabled),
            loop.leadInDurationMs,
            loop.preparationRepeatMode
        );

        const createdLoop = findLoopByIdAndTrackId(result.lastInsertRowid, trackId);

        if (!createdLoop) {
            throw new Error('Failed to retrieve created loop.');
        }

        db.exec('COMMIT');
        return createdLoop;
    } catch (error) {
        if (db.isTransaction) {
            db.exec('ROLLBACK');
        }

        throw error;
    }
}
