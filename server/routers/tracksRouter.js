import { Router } from 'express';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireTrackOwnership } from '../middleware/requireTrackOwnership.js';
import { findTracksByUserId } from '../database/trackStore.js';

const router = Router();

router.get('/api/tracks', requireAuth, (req, res) => {
    const tracks = findTracksByUserId(req.user.id);

    res.send({ data: tracks });
});

router.get('/api/tracks/:id', requireAuth, requireTrackOwnership, (req, res) => {
    res.send({ data: req.track });
});

router.get('/api/tracks/:id/loops', requireAuth, requireTrackOwnership, (req, res) => {
    res.status(501).send({ errorMessage: 'Not implemented yet' });
});

router.get('/api/tracks/:id/audio', requireAuth, requireTrackOwnership, (req, res) => {
    res.status(501).send({ errorMessage: 'Not implemented yet' });
});

router.post('/api/tracks/:id/loops', requireAuth, requireTrackOwnership, (req, res) => {
    res.status(501).send({ errorMessage: 'Not implemented yet' });
});

router.post('/api/tracks', requireAuth, (req, res) => {
    res.status(501).send({ errorMessage: 'Not implemented yet' });
});

router.patch('/api/tracks/:id', requireAuth, requireTrackOwnership, (req, res) => {
    res.status(501).send({ errorMessage: 'Not implemented yet' });
});

router.delete('/api/tracks/:id', requireAuth, requireTrackOwnership, (req, res) => {
    res.status(501).send({ errorMessage: 'Not implemented yet' });
});

export default router;
