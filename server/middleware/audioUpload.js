import multer from 'multer';
import {
    audioStorageDirectory,
    generateStorageFilename
} from '../util/audioStorage.js';

const storage = multer.diskStorage({
    destination: audioStorageDirectory,
    filename: (req, file, callback) => {
        callback(null, generateStorageFilename());
    }
});

const upload = multer({
    storage,
    limits: {
        fileSize: 250_000_000,
        files: 1,
        fields: 3,
        fieldSize: 10_000,
        parts: 5
    }
});

const uploadSingleAudio = upload.single('audio');

export function audioUpload(req, res, next) {
    uploadSingleAudio(req, res, (error) => {
        if (error instanceof multer.MulterError) {
            error.status = error.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
        }

        next(error);
    });
}
