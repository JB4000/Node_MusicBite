import { Router } from 'express';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireTrackOwnership } from '../middleware/requireTrackOwnership.js';

const router = Router();

router.get('/api/tracks/:id/sections', requireAuth, requireTrackOwnership, (req, res) => {
    res.status(501).send({ errorMessage: 'Not implemented yet' });
});

router.post('/api/tracks/:id/sections', requireAuth, requireTrackOwnership, (req, res) => {
    res.status(501).send({ errorMessage: 'Not implemented yet' });
});

export default router;
