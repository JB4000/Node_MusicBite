import { Router } from 'express';
import { requireAuth } from '../middleware/requireAuth.js';

const router = Router();

router.get('/api/results/:id', requireAuth, (req, res) => {
    res.status(501).send({ errorMessage: 'Not implemented yet' });
});

router.delete('/api/results/:id', requireAuth, (req, res) => {
    res.status(501).send({ errorMessage: 'Not implemented yet' });
});

export default router;
