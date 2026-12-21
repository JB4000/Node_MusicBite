import db from './connection.js';

const loopColumns = `
    loops.id, track_id AS trackId, name,
    start_time_ms AS startTimeMs,
    end_time_ms AS endTimeMs,
    working_speed AS workingSpeed,
    lead_in_enabled AS leadInEnabled,
    lead_in_duration_ms AS leadInDurationMs,
    preparation_repeat_mode AS preparationRepeatMode,
    loops.created_at AS createdAt,
    loops.updated_at AS updatedAt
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

export function findLoopByIdAndUserId(loopId, userId) {
    const row = db.prepare(`
        SELECT ${loopColumns}, tracks.duration_ms AS trackDurationMs
        FROM loops
        JOIN tracks ON loops.track_id = tracks.id
        WHERE loops.id = ? AND tracks.user_id = ?
    `).get(loopId, userId);

    if (!row) {
        return null;
    }

    const { trackDurationMs, ...loop } = row;

    return { loop: toLoop(loop), trackDurationMs };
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

export function updateLoop(loopId, userId, loop) {
    db.exec('BEGIN');

    try {
        const result = db.prepare(`
            UPDATE loops
            SET name = ?,
                start_time_ms = ?,
                end_time_ms = ?,
                working_speed = ?,
                lead_in_enabled = ?,
                lead_in_duration_ms = ?,
                preparation_repeat_mode = ?,
                updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
            WHERE id = ?
                AND track_id IN (SELECT id FROM tracks WHERE user_id = ?)
        `).run(
            loop.name,
            loop.startTimeMs,
            loop.endTimeMs,
            loop.workingSpeed,
            Number(loop.leadInEnabled),
            loop.leadInDurationMs,
            loop.preparationRepeatMode,
            loopId,
            userId
        );

        if (result.changes === 0) {
            db.exec('ROLLBACK');
            return null;
        }

        const updated = findLoopByIdAndUserId(loopId, userId);

        if (!updated) {
            throw new Error('Failed to retrieve updated loop.');
        }

        db.exec('COMMIT');
        return updated.loop;
    } catch (error) {
        if (db.isTransaction) {
            db.exec('ROLLBACK');
        }

        throw error;
    }
}

export function deleteLoop(loopId, userId) {
    const result = db.prepare(`
        DELETE FROM loops
        WHERE id = ?
            AND track_id IN (SELECT id FROM tracks WHERE user_id = ?)
    `).run(loopId, userId);

    return result.changes === 1;
}
