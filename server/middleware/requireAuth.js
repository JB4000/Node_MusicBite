import { findUserById } from '../database/userStore.js';

export function requireAuth(req, res, next) {
    const userId = req.session.userId;

    if (!userId) {
        return res.status(401).send({
            errorMessage: 'Authentication required'
        });
    }

    const user = findUserById(userId);

    if (!user) {
        return res.status(401).send({
            errorMessage: 'Authentication required'
        });
    }

    req.user = user;

    next();
}
