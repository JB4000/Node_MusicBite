import session from 'express-session';
import MongoStore from 'connect-mongo';
import mongoClient from '../database/mongoConnection.js';

const sessionKey = process.env.SESSION_KEY;

if (!sessionKey || !sessionKey.trim()) {
    throw new Error('SESSION_KEY must be configured');
}

const sessionStore = MongoStore.create({
    client: mongoClient,
    dbName: process.env.MONGODB_DATABASE,
    collectionName: 'sessions'
});

const sessionMiddleware = session({
    name: 'musicbite.sid',
    secret: sessionKey,
    store: sessionStore,
    resave: false,
    saveUninitialized: false,
    rolling: false,
    cookie: {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 7 * 24 * 60 * 60 * 1000
    }
});

export default sessionMiddleware;
