import { Router } from 'express';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireTrackOwnership } from '../middleware/requireTrackOwnership.js';

const router = Router();

router.get('/api/tracks/:id/snapshot', requireAuth, requireTrackOwnership, (req, res) => {
    res.status(501).send({ errorMessage: 'Not implemented yet' });
});

router.put('/api/tracks/:id/snapshot', requireAuth, requireTrackOwnership, (req, res) => {
    res.status(501).send({ errorMessage: 'Not implemented yet' });
});

export default router;
