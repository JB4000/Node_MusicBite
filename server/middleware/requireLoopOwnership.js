import { findLoopByIdAndUserId } from '../database/loopStore.js';

export function requireLoopOwnership(req, res, next) {
    const loopId = Number(req.params.id);

    if (!Number.isSafeInteger(loopId) || loopId <= 0) {
        return res.status(400).send({
            errorMessage: 'Invalid loop ID'
        });
    }

    const result = findLoopByIdAndUserId(loopId, req.user.id);

    if (!result) {
        return res.status(404).send({
            errorMessage: 'Loop not found'
        });
    }

    req.loop = result.loop;
    req.trackDurationMs = result.trackDurationMs;

    next();
}
