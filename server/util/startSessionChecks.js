const SESSION_CHECK_INTERVAL_MS = 60_000;

export function startSessionChecks(socket) {
    let checking = false;

    const timer = setInterval(() => {
        if (checking) {
            return socket.disconnect();
        }

        checking = true;

        socket.request.session.reload((error) => {
            checking = false;

            if (!socket.connected) {
                return;
            }

            const session = socket.request.session;

            if (error || session?.userId !== socket.data.userId || session.cookie.maxAge <= 0) {
                socket.disconnect();
            }
        });
    }, SESSION_CHECK_INTERVAL_MS);

    socket.once('disconnect', () => {
        clearInterval(timer);
    });
}
