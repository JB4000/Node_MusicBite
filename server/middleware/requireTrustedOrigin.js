export function requireTrustedOrigin(req, res, next) {
    const safeMethods = ['GET', 'HEAD', 'OPTIONS'];

    if (safeMethods.includes(req.method)) {
        return next();
    }

    const origin = req.get('Origin');
    const trustedOrigin = process.env.CLIENT_ORIGIN ?? 'http://localhost:5173';

    if (!origin || origin !== trustedOrigin) {
        return res.status(403).send({
            errorMessage: 'Untrusted request origin'
        });
    }

    next();
}
