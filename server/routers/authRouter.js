import { Router } from 'express';
import bcrypt from 'bcrypt';
import { findUserByEmail, createUser } from '../database/userStore.js';
import { signupLimiter } from '../middleware/signupLimiter.js';
import { loginLimiter } from '../middleware/loginLimiter.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { establishSession } from '../util/session.js';

const router = Router();

router.use('/api/auth', (req, res, next) => {
    res.set('Cache-Control', 'no-store');

    next();
});

router.post('/api/auth/signup', signupLimiter, async (req, res) => {
    const { email, password } = req.body ?? {};

    if (typeof email !== 'string' || typeof password !== 'string') {
        return res.status(400).send({
            errorMessage: 'Email and password are required'
        });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(normalizedEmail) || normalizedEmail.length > 254) {
        return res.status(400).send({
            errorMessage: 'Enter a valid email address'
        });
    }

    if (password.length < 8 || Buffer.byteLength(password, 'utf8') > 72) {
        return res.status(400).send({
            errorMessage: 'Password must contain at least 8 characters and no more than 72 bytes'
        });
    }

    const existingUser = findUserByEmail(normalizedEmail);

    if (existingUser) {
        return res.status(409).send({
            errorMessage: 'Unable to create account with these details'
        });
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const user = {
        email: normalizedEmail,
        passwordHash
    };

    const createdUser = createUser(user);

    if (!createdUser) {
        return res.status(409).send({
            errorMessage: 'Unable to create account with these details'
        });
    }

    await establishSession(req, createdUser.id);

    return res.status(201).send({
        data: createdUser
    });
});

router.post('/api/auth/login', loginLimiter, async (req, res) => {
    const { email, password } = req.body ?? {};

    if (typeof email !== 'string' || typeof password !== 'string') {
        return res.status(400).send({
            errorMessage: 'Email and password are required'
        });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(normalizedEmail) || normalizedEmail.length > 254) {
        return res.status(400).send({
            errorMessage: 'Enter a valid email address'
        });
    }

    if (password.length < 8 || Buffer.byteLength(password, 'utf8') > 72) {
        return res.status(400).send({
            errorMessage: 'Invalid password format'
        });
    }

    const user = findUserByEmail(normalizedEmail);

    if (!user) {
        return res.status(401).send({
            errorMessage: 'Invalid email or password'
        });
    }

    const passwordMatches = await bcrypt.compare(password, user.passwordHash);

    if (!passwordMatches) {
        return res.status(401).send({
            errorMessage: 'Invalid email or password'
        });
    }

    await establishSession(req, user.id);

    return res.status(200).send({
        data: {
            id: user.id,
            email: user.email,
            createdAt: user.createdAt
        }
    });
});


router.get('/api/auth/me', requireAuth, (req, res) => {
    return res.send({
        data: req.user
    });
});

router.post('/api/auth/logout', requireAuth, (req, res, next) => {
    const sessionId = req.session.id;

    req.session.destroy((error) => {
        if (error) {
            return next(error);
        }

        res.clearCookie('musicbite.sid');

        const disconnectSessionSockets = req.app.get('disconnectSessionSockets');

        disconnectSessionSockets(sessionId);

        return res.status(204).end();
    });
});

export default router;
