import { findTrackByIdAndUserId } from '../database/trackStore.js';

export function requireTrackOwnership(req, res, next) {
    const trackId = Number(req.params.id);

    if (!Number.isSafeInteger(trackId) || trackId <= 0) {
        return res.status(400).send({
            errorMessage: 'Invalid track ID'
        });
    }

    const track = findTrackByIdAndUserId(trackId, req.user.id);

    if (!track) {
        return res.status(404).send({
            errorMessage: 'Track not found'
        });
    }

    req.track = track;

    next();
}
