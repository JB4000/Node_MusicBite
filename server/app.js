import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { ensureAudioStorageDirectory } from './util/audioStorage.js';
import { requireTrustedOrigin } from './middleware/requireTrustedOrigin.js';
import sessionMiddleware from './middleware/sessionMiddleware.js';
import { errorHandler } from './middleware/errorHandler.js';
import authRouter from './routers/authRouter.js';
import tracksRouter from './routers/tracksRouter.js';
import trackSectionsRouter from './routers/trackSectionsRouter.js';
import sectionsRouter from './routers/sectionsRouter.js';
import loopsRouter from './routers/loopsRouter.js';
import practiceResultsRouter from './routers/practiceResultsRouter.js';
import practiceSnapshotsRouter from './routers/practiceSnapshotsRouter.js';

const app = express();

app.use(helmet());

app.use(cors({
    origin: process.env.CLIENT_ORIGIN ?? 'http://localhost:5173',
    credentials: true
}));

app.use('/api', requireTrustedOrigin);

app.use(express.json());
app.use(express.static('public'));

app.use(sessionMiddleware);

// api
app.use(authRouter);
app.use(tracksRouter);
app.use(trackSectionsRouter);
app.use(sectionsRouter);
app.use(loopsRouter);
app.use(practiceResultsRouter);
app.use(practiceSnapshotsRouter);

app.use(errorHandler);

await ensureAudioStorageDirectory();

const PORT = process.env.PORT ?? 8080;

const server = app.listen(PORT, (error) => {
    if (error) {
        console.log('Error starting the server', error);
        return;
    }
    console.log('Server is running on port', server.address().port);
});
