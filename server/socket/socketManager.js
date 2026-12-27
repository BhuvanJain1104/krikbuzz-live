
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

        if (client.isReplaying) {
            client.pendingLiveBalls.push(ball.toObject());
            return;
        }

        client.send(message);
    });
};

// Broadcast an AI commentary update without changing the score
const broadcastCommentaryUpdate = (matchId, seq, commentary) => {
    if (!wss) return;

    const message = JSON.stringify({
        type: "commentary:update",
        matchId,
        seq,
        commentary
    });

    wss.clients.forEach((client) => {
        if (
            client.readyState === 1 &&
            client.matchId === matchId
        ) {
            client.send(message);
        }
    });
};

// Broadcast a chat message to everyone watching the same match
const broadcastChatMessage = (matchId, chatMessage) => {
    if (!wss) return;

    const message = JSON.stringify({
        type: "chat:message",
        message: chatMessage
    });

    wss.clients.forEach((client) => {
        if (
            client.readyState === 1 &&
            client.matchId === matchId
        ) {
            client.send(message);
        }
    });
};

module.exports = {
    setWebSocketServer,
    broadcastBall,
    broadcastCommentaryUpdate,
    broadcastChatMessage
};
