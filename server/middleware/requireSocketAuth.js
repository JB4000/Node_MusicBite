import { getAuthenticatedUser } from '../util/getAuthenticatedUser.js';

export function requireSocketAuth(socket, next) {
    try {
        const user = getAuthenticatedUser(socket.request.session);

        if (!user) {
            return next(new Error('Authentication required'));
        }

        socket.data.userId = user.id;
    } catch (error) {
        console.error('Socket authentication failed:', error.name);

        return next(new Error('Authentication failed'));
    }

    next();
}
