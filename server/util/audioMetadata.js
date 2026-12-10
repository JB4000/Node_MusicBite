import { parseFile } from 'music-metadata';

function createAudioValidationError(message) {
    const error = new Error(message);
    error.code = 'INVALID_AUDIO';
    return error;
}

export async function readAudioMetadata(filePath) {
    let metadata;

    try {
        metadata = await parseFile(filePath, {
            duration: true,
            skipCovers: true
        });
    } catch (error) {
        const validationErrorNames = [
            'CouldNotDetermineFileTypeError',
            'UnsupportedFileTypeError',
            'UnexpectedFileContentError',
            'EndOfStreamError'
        ];

        if (validationErrorNames.includes(error.name)) {
            throw createAudioValidationError(
                'Unsupported or invalid audio format.'
            );
        }

        throw error;
    }

    const { container, codec, duration } = metadata.format;

    let mimeType;

    if (
        container === 'MPEG' &&
        ['MPEG 1 Layer 3', 'MPEG 2 Layer 3', 'MPEG 2.5 Layer 3'].includes(codec)
    ) {
        mimeType = 'audio/mpeg';
    } else if (container === 'WAVE' && codec === 'PCM') {
        mimeType = 'audio/wav';
    } else {
        throw createAudioValidationError(
            'Unsupported or invalid audio format.'
        );
    }

    if (!Number.isFinite(duration) || duration <= 0) {
        throw createAudioValidationError('Invalid audio duration.');
    }

    const durationMs = Math.round(duration * 1000);

    if (!Number.isSafeInteger(durationMs) || durationMs <= 0) {
        throw createAudioValidationError('Invalid audio duration.');
    }

    return {
        durationMs,
        mimeType
    };
}
