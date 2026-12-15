import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import http from 'http';
import { Server } from 'socket.io';
import { ensureAudioStorageDirectory } from './util/audioStorage.js';
import { getUserRoom } from './util/getUserRoom.js';
import { getSessionRoom } from './util/getSessionRoom.js';
import { startSessionChecks } from './util/startSessionChecks.js';
import { requireTrustedOrigin } from './middleware/requireTrustedOrigin.js';
import sessionMiddleware from './middleware/sessionMiddleware.js';
import { requireSocketAuth } from './middleware/requireSocketAuth.js';
import { errorHandler } from './middleware/errorHandler.js';
import authRouter from './routers/authRouter.js';
import tracksRouter from './routers/tracksRouter.js';
import trackSectionsRouter from './routers/trackSectionsRouter.js';
import sectionsRouter from './routers/sectionsRouter.js';
import loopsRouter from './routers/loopsRouter.js';
import practiceResultsRouter from './routers/practiceResultsRouter.js';
import practiceSnapshotsRouter from './routers/practiceSnapshotsRouter.js';

const app = express();

const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN ?? 'http://localhost:5173';

app.use(helmet());

app.use(cors({
    origin: CLIENT_ORIGIN,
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

const server = http.createServer(app);

const io = new Server(server, {
    cors: {
        origin: CLIENT_ORIGIN,
        credentials: true
    },
    allowRequest: (req, callback) => {
        const origin = req.headers.origin;

        callback(null, origin === CLIENT_ORIGIN);
    }
});

io.engine.use(sessionMiddleware);

io.use(requireSocketAuth);

io.on('connection', (socket) => {
    const userRoom = getUserRoom(socket.data.userId);
    const sessionRoom = getSessionRoom(socket.request.session.id);

    socket.join(userRoom);
    socket.join(sessionRoom);

    startSessionChecks(socket);
});

app.set('notifyLibraryUpdated', (userId) => {
    const room = getUserRoom(userId);

    io.to(room).emit('server-library-updated');
});

app.set('disconnectSessionSockets', (sessionId) => {
    const room = getSessionRoom(sessionId);

    io.in(room).disconnectSockets();
});

const PORT = process.env.PORT ?? 8080;

server.on('error', (error) => {
    console.error('Error starting the server', error);
    process.exitCode = 1;
});

server.listen(PORT, () => {
    console.log('Server is running on port', server.address().port);
});
