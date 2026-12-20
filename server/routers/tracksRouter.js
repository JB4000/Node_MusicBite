import { Router } from 'express';
import path from 'path';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireTrackOwnership } from '../middleware/requireTrackOwnership.js';
import { audioUpload } from '../middleware/audioUpload.js';
import {
    findTracksByUserId,
    createTrack,
    findTrackStorageByIdAndUserId
} from '../database/trackStore.js';
import { validateLoop } from '../util/loopValidation.js';
import { createLoop, findLoopsByTrackId } from '../database/loopStore.js';
import { readAudioMetadata } from '../util/audioMetadata.js';
import {
    deleteAudioFile,
    getAudioFilePath
} from '../util/audioStorage.js';

const router = Router();

function validateTrackFields(body, originalFilename) {
    const allowedFields = ['title', 'artist', 'description'];

    const hasInvalidFields = Object.keys(body).some((field) =>
        !allowedFields.includes(field) || typeof body[field] !== 'string'
    );

    if (hasInvalidFields) {
        return null;
    }

    const title = body.title?.trim() || path.parse(originalFilename).name.trim();
    const artist = body.artist?.trim() || null;
    const description = body.description?.trim() || null;

    if (
        !title ||
        title.length > 200 ||
        (artist && artist.length > 200) ||
        (description && description.length > 2000)
    ) {
        return null;
    }

    return {
        title,
        artist,
        description
    };
}

router.get('/api/tracks', requireAuth, (req, res) => {
    const tracks = findTracksByUserId(req.user.id);

    res.set('Cache-Control', 'no-store');
    res.send({ data: tracks });
});

router.get('/api/tracks/:id', requireAuth, requireTrackOwnership, (req, res) => {
    res.set('Cache-Control', 'no-store');
    res.send({ data: req.track });
});

router.get('/api/tracks/:id/loops', requireAuth, requireTrackOwnership, (req, res) => {
    const loops = findLoopsByTrackId(req.track.id);

    res.set('Cache-Control', 'no-store');
    res.send({ data: loops });
});

router.get('/api/tracks/:id/audio', requireAuth, requireTrackOwnership, (req, res, next) => {
    const trackStorage = findTrackStorageByIdAndUserId(
        req.track.id,
        req.user.id
    );

    if (!trackStorage) {
        return res.status(404).send({
            errorMessage: 'Track not found'
        });
    }

    const audioFilePath = getAudioFilePath(trackStorage.storageFilename);

    res.set('Cache-Control', 'no-store');
    res.type(trackStorage.mimeType);

    res.sendFile(audioFilePath, { cacheControl: false }, (error) => {
        if (error) {
            if (error.code === 'ECONNABORTED') {
                return;
            }

            if (error.code === 'ENOENT') {
                error.status = 500;
            }

            next(error);
        }
    });
});

router.post('/api/tracks/:id/loops', requireAuth, requireTrackOwnership, (req, res) => {
    const { loop, errorMessage } = validateLoop(req.body, req.track.durationMs);

    if (errorMessage) {
        return res.status(400).send({ errorMessage });
    }

    const createdLoop = createLoop(req.track.id, loop);

    res.set('Cache-Control', 'no-store');
    res.status(201).send({ data: createdLoop });
});

router.post('/api/tracks', requireAuth, audioUpload, async (req, res, next) => {
    if (!req.file) {
        return res.status(400).send({
            errorMessage: 'An audio file is required'
        });
    }

    let createdTrack;

    try {
        const fields = validateTrackFields(
            req.body,
            req.file.originalname
        );

        if (!fields) {
            const error = new Error('Invalid track fields');
            error.status = 400;
            throw error;
        }

        const audioMetadata = await readAudioMetadata(req.file.path);

        createdTrack = createTrack({
            userId: req.user.id,
            ...fields,
            durationMs: audioMetadata.durationMs,
            originalFilename: req.file.originalname,
            storageFilename: req.file.filename,
            mimeType: audioMetadata.mimeType,
            fileSizeBytes: req.file.size
        });
    } catch (error) {
        try {
            await deleteAudioFile(req.file.filename);
        } catch (cleanupError) {
            console.error('Failed to remove uploaded audio:', cleanupError.name);
            return next(cleanupError);
        }

        if (error.code === 'INVALID_AUDIO') {
            return res.status(415).send({
                errorMessage: 'Unsupported or invalid audio file'
            });
        }

        return next(error);
    }

    res.set('Cache-Control', 'no-store');
    res.status(201).send({ data: createdTrack });

    try {
        const notifyLibraryUpdated = req.app.get('notifyLibraryUpdated');

        notifyLibraryUpdated(req.user.id);
    } catch (error) {
        console.error('Library notification failed:', error.name);
    }
});

router.patch('/api/tracks/:id', requireAuth, requireTrackOwnership, (req, res) => {
    res.status(501).send({ errorMessage: 'Not implemented yet' });
});

router.delete('/api/tracks/:id', requireAuth, requireTrackOwnership, (req, res) => {
    res.status(501).send({ errorMessage: 'Not implemented yet' });
});

export default router;
