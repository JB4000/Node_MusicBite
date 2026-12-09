import { Router } from 'express';
import { requireAuth } from '../middleware/requireAuth.js';

const router = Router();

router.get('/api/loops/:id', requireAuth, (req, res) => {
    res.status(501).send({ errorMessage: 'Not implemented yet' });
});

router.get('/api/loops/:id/results', requireAuth, (req, res) => {
    res.status(501).send({ errorMessage: 'Not implemented yet' });
});

router.post('/api/loops/:id/results', requireAuth, (req, res) => {
    res.status(501).send({ errorMessage: 'Not implemented yet' });
});

router.patch('/api/loops/:id', requireAuth, (req, res) => {
    res.status(501).send({ errorMessage: 'Not implemented yet' });
});

router.delete('/api/loops/:id', requireAuth, (req, res) => {
    res.status(501).send({ errorMessage: 'Not implemented yet' });
});

export default router;
