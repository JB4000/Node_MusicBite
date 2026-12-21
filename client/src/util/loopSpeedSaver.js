import { fetchPatch } from './fetch.js';
import { authStore } from '../stores/authStore.js';

const SAVE_DELAY_MS = 500;

export function scheduleSpeedSave(loop) {
    const save = loop.speedSave;

    clearTimeout(save.timerId);
    save.pending = true;
    save.error = '';

    save.timerId = setTimeout(() => {
        saveLoopSpeed(loop);
    }, SAVE_DELAY_MS);
}

export async function saveLoopSpeed(loop) {
    const save = loop.speedSave;

    clearTimeout(save.timerId);
    save.timerId = null;

    if (save.inProgress || !save.pending) {
        return;
    }

    save.inProgress = true;
    save.pending = false;
    save.error = '';

    try {
        await fetchPatch(`/api/loops/${loop.id}`, {
            workingSpeed: loop.speedPercentage / 100
        });
    } catch (error) {
        if (error.status === 401) {
            clearTimeout(save.timerId);
            save.timerId = null;
            save.pending = false;
            authStore.setUnauthenticated();
            return;
        }

        if (!save.pending) {
            save.pending = true;
            save.error = 'Could not save loop speed.';
        }
    } finally {
        save.inProgress = false;

        if (save.pending && save.timerId === null && !save.error) {
            await saveLoopSpeed(loop);
        }
    }
}
