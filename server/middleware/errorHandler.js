export function errorHandler(error, req, res, next) {
    if (res.headersSent) {
        return next(error);
    }

    res.type('application/json');

    const status = error.status ?? error.statusCode ?? 500;

    if (status === 400) {
        return res.status(400).send({
            errorMessage: 'Invalid request'
        });
    }

    if (status === 413) {
        return res.status(413).send({
            errorMessage: 'Request body is too large'
        });
    }

    if (Number.isInteger(status) && status >= 400 && status < 500) {
        return res.status(status).send({
            errorMessage: 'Request could not be processed'
        });
    }

    console.error('Unexpected server error:', error.name);

    return res.status(500).send({
        errorMessage: 'Internal server error'
    });
}
