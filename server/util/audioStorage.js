import path from 'path';
import { mkdir, unlink } from 'fs/promises';
import { randomUUID } from 'crypto';

export const audioStorageDirectory = path.resolve(
    import.meta.dirname,
    '../storage/audio'
);

export async function ensureAudioStorageDirectory() {
    await mkdir(audioStorageDirectory, { recursive: true });
}

export function generateStorageFilename() {
    return randomUUID();
}

export function getAudioFilePath(storageFilename) {
    return path.join(audioStorageDirectory, storageFilename);
}

export async function deleteAudioFile(storageFilename) {
    await unlink(getAudioFilePath(storageFilename));
}
