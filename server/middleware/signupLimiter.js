import { rateLimit } from 'express-rate-limit';

export const signupLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: {
        errorMessage: 'Too many signup attempts. Please try again later.'
    }
});
