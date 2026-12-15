import { findUserById } from '../database/userStore.js';

export function getAuthenticatedUser(session) {
    const userId = session?.userId;

    if (!userId) {
        return;
    }

    return findUserById(userId);
}
