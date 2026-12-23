
const { setWebSocketServer } = require("./socketManager");
const WebSocket = require("ws");
const Ball = require("../models/Ball");

const setupWebSocket = (server) => {
    const wss = new WebSocket.Server({
        server,
        path: "/ws"
    });

    setWebSocketServer(wss);

    wss.on("connection", async (ws, request) => {
        try {
            const url = new URL(
                request.url,
                `http://${request.headers.host}`
            );

            const matchId = url.searchParams.get("matchId");
            const since = Number(url.searchParams.get("since") || 0);

            // Validate connection parameters
            if (
                !matchId ||
                !Number.isSafeInteger(since) ||
                since < 0
            ) {
                ws.close(1008, "Invalid connection parameters");
                return;
            }

            // Store the match and prepare replay buffer
            ws.matchId = matchId;
            ws.isReplaying = true;
            ws.pendingLiveBalls = [];

            console.log(
                `Fan connected to match ${matchId} from seq ${since}`
            );

            // Retrieve previously missed balls
            const missedBalls = await Ball.find({
                matchId,
                seq: { $gt: since }
            })
                .sort({ seq: 1 })
                .lean();

            let lastSentSeq = since;

            // Send historical events first
            for (const ball of missedBalls) {
                if (ws.readyState !== WebSocket.OPEN) return;

                ws.send(JSON.stringify({
                    type: "ball",
                    ...ball
                }));

                lastSentSeq = Math.max(lastSentSeq, ball.seq);
            }

            // Sort events that arrived during replay
            ws.pendingLiveBalls.sort((a, b) => a.seq - b.seq);

            // Send buffered events without duplicates
            for (const ball of ws.pendingLiveBalls) {
                if (ws.readyState !== WebSocket.OPEN) return;

                if (ball.seq > lastSentSeq) {
                    ws.send(JSON.stringify({
                        type: "ball",
                        ...ball
                    }));

                    lastSentSeq = ball.seq;
                }
            }

            // Replay is complete; future events can be sent directly
            ws.pendingLiveBalls = [];
            ws.isReplaying = false;

            console.log(
                `Replay completed for match ${matchId}. Last sequence: ${lastSentSeq}`
            );

            ws.on("close", () => {
                console.log(`Fan disconnected from match ${matchId}`);
            });

        } catch (error) {
            console.error("WebSocket connection error:", error.message);

            if (ws.readyState === WebSocket.OPEN) {
                ws.close(1011, "Internal server error");
            }
        }
    });

    console.log("WebSocket endpoint ready at /ws");

    return wss;
};

module.exports = setupWebSocket;
