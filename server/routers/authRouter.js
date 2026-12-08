import { Router } from 'express';
import bcrypt from 'bcrypt';
import { findUserByEmail, createUser } from '../database/userStore.js';
import { signupLimiter } from '../middleware/signupLimiter.js';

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

    return res.status(201).send({
        data: createdUser
    });
});

export default router;
