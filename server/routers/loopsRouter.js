import { Router } from 'express';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireLoopOwnership } from '../middleware/requireLoopOwnership.js';
import { deleteLoop, updateLoop } from '../database/loopStore.js';
import { validateLoopUpdate } from '../util/loopValidation.js';

const router = Router();

router.get('/api/loops/:id', requireAuth, requireLoopOwnership, (req, res) => {
    res.status(501).send({ errorMessage: 'Not implemented yet' });
});

router.get('/api/loops/:id/results', requireAuth, requireLoopOwnership, (req, res) => {
    res.status(501).send({ errorMessage: 'Not implemented yet' });
});

router.post('/api/loops/:id/results', requireAuth, requireLoopOwnership, (req, res) => {
    res.status(501).send({ errorMessage: 'Not implemented yet' });
});

router.patch('/api/loops/:id', requireAuth, requireLoopOwnership, (req, res) => {
    const { loop, errorMessage } = validateLoopUpdate(req.body, req.loop, req.trackDurationMs);

    if (errorMessage) {
        return res.status(400).send({ errorMessage });
    }

    const updatedLoop = updateLoop(req.loop.id, req.user.id, loop);

    if (!updatedLoop) {
        return res.status(404).send({ errorMessage: 'Loop not found' });
    }

    res.set('Cache-Control', 'no-store');
    res.status(200).send({ data: updatedLoop });
});

router.delete('/api/loops/:id', requireAuth, requireLoopOwnership, (req, res) => {
    const deleted = deleteLoop(req.loop.id, req.user.id);

    if (!deleted) {
        return res.status(404).send({ errorMessage: 'Loop not found' });
    }

    res.status(204).end();
});

export default router;
