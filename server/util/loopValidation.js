const allowedFields = [
    'name',
    'startTimeMs',
    'endTimeMs',
    'workingSpeed',
    'leadInEnabled',
    'leadInDurationMs',
    'preparationRepeatMode'
];

export function validateLoop(body, trackDurationMs) {
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
        return { errorMessage: 'Expected a loop object' };
    }

    if (Object.keys(body).some((field) => !allowedFields.includes(field))) {
        return { errorMessage: 'Unexpected loop field' };
    }

    const {
        name,
        startTimeMs,
        endTimeMs,
        workingSpeed = 1,
        leadInEnabled = false,
        leadInDurationMs = 0,
        preparationRepeatMode = 'once'
    } = body;

    if (typeof name !== 'string' || !name.trim()) {
        return { errorMessage: 'Loop name is required' };
    }

    const trimmedName = name.trim();

    if (trimmedName.length > 200) {
        return { errorMessage: 'Loop name must be at most 200 characters' };
    }

    if (!Number.isSafeInteger(startTimeMs) || startTimeMs < 0) {
        return { errorMessage: 'Invalid loop start time' };
    }

    if (!Number.isSafeInteger(endTimeMs)) {
        return { errorMessage: 'Invalid loop end time' };
    }

    if (endTimeMs <= startTimeMs) {
        return { errorMessage: 'Loop end must be after loop start' };
    }

    if (!Number.isSafeInteger(trackDurationMs) || trackDurationMs <= 0) {
        throw new Error('Invalid track duration');
    }

    if (endTimeMs > trackDurationMs) {
        return { errorMessage: 'Loop end exceeds track duration' };
    }

    if (!Number.isFinite(workingSpeed) || workingSpeed < 0.25 || workingSpeed > 1.50) {
        return { errorMessage: 'Working speed must be between 0.25 and 1.50' };
    }

    const roundedSpeed = Math.round(workingSpeed * 100) / 100;

    if (Math.abs(workingSpeed - roundedSpeed) > Number.EPSILON) {
        return { errorMessage: 'Working speed must use increments of 0.01' };
    }

    if (typeof leadInEnabled !== 'boolean') {
        return { errorMessage: 'Lead-in enabled must be a boolean' };
    }

    if (!Number.isSafeInteger(leadInDurationMs) || leadInDurationMs < 0) {
        return { errorMessage: 'Invalid lead-in duration' };
    }

    if (preparationRepeatMode !== 'once' && preparationRepeatMode !== 'everyRepeat') {
        return { errorMessage: 'Invalid preparation repeat mode' };
    }

    return {
        loop: {
            name: trimmedName,
            startTimeMs,
            endTimeMs,
            workingSpeed: roundedSpeed,
            leadInEnabled,
            leadInDurationMs,
            preparationRepeatMode
        }
    };
}
