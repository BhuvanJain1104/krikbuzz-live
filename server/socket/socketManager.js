
let wss = null;

// Register the WebSocket server
const setWebSocketServer = (server) => {
    wss = server;
};

// Broadcast a saved ball to connected fans
const broadcastBall = (ball) => {
    if (!wss) {
        console.log("WebSocket server is not available.");
        return;
    }

    const message = JSON.stringify({
        type: "ball",
        ...ball.toObject()
    });

    wss.clients.forEach((client) => {
        if (
            client.readyState !== 1 ||
            client.matchId !== ball.matchId
        ) {
            return;
        }

        // If replay is running, temporarily store the new ball
        if (client.isReplaying) {
            client.pendingLiveBalls.push(ball.toObject());
            return;
        }

        // Otherwise send the ball immediately
        client.send(message);
    });
};

module.exports = {
    setWebSocketServer,
    broadcastBall
};
