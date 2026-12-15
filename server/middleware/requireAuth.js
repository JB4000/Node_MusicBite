import { getAuthenticatedUser } from '../util/getAuthenticatedUser.js';

export function requireAuth(req, res, next) {
    const user = getAuthenticatedUser(req.session);

    if (!user) {
        return res.status(401).send({
            errorMessage: 'Authentication required'
        });
    }

    req.user = user;

    next();
}
