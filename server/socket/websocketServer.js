
const {
    setWebSocketServer,
    broadcastChatMessage
} = require("./socketManager");

const WebSocket = require("ws");
const jwt = require("jsonwebtoken");

const User = require("../models/User");
const Ball = require("../models/Ball");
const ChatMessage = require("../models/ChatMessage");

const MAX_MESSAGE_LENGTH = 300;
const RATE_LIMIT_WINDOW_MS = 10000;
const MAX_MESSAGES_PER_WINDOW = 5;
const CHAT_HISTORY_LIMIT = 50;

const sendMessage = (ws, payload) => {
    if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify(payload));
    }
};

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

            if (
                !matchId ||
                !Number.isSafeInteger(since) ||
                since < 0
            ) {
                ws.close(1008, "Invalid connection parameters");
                return;
            }

            ws.matchId = matchId;
            ws.isReplaying = true;
            ws.pendingLiveBalls = [];

            ws.user = null;
            ws.messageTimestamps = [];

            console.log(
                `Fan connected to match ${matchId} from seq ${since}`
            );

            ws.on("message", async (rawMessage) => {
                try {
                    const data = JSON.parse(rawMessage.toString());

                    // Retrieve the latest 50 messages.
                    // This is public, so guests can also view chat history.
                    if (data.type === "chat:history") {
                        const history = await ChatMessage.find({
                            matchId: ws.matchId
                        })
                            .sort({ createdAt: -1, _id: -1 })
                            .limit(CHAT_HISTORY_LIMIT)
                            .lean();

                        sendMessage(ws, {
                            type: "chat:history",
                            messages: history.reverse().map((message) => ({
                                id: message._id.toString(),
                                userId: message.userId.toString(),
                                name: message.name,
                                text: message.text,
                                createdAt: message.createdAt
                            }))
                        });

                        return;
                    }

                    // Authenticate using the existing JWT
                    if (data.type === "auth") {
                        if (ws.user) {
                            sendMessage(ws, {
                                type: "auth:error",
                                message: "Already authenticated."
                            });
                            return;
                        }

                        if (
                            typeof data.token !== "string" ||
                            !data.token
                        ) {
                            sendMessage(ws, {
                                type: "auth:error",
                                message: "Authentication token is required."
                            });
                            return;
                        }

                        const decoded = jwt.verify(
                            data.token,
                            process.env.JWT_SECRET
                        );

                        const user = await User.findById(decoded.id)
                            .select("_id name role");

                        if (!user) {
                            sendMessage(ws, {
                                type: "auth:error",
                                message: "User no longer exists. Please log in again."
                            });
                            return;
                        }

                        ws.user = {
                            id: user._id.toString(),
                            name: user.name,
                            role: user.role
                        };

                        sendMessage(ws, {
                            type: "auth:success",
                            user: ws.user
                        });

                        return;
                    }

                    // Only authenticated users can send messages
                    if (data.type === "chat:send") {
                        if (!ws.user) {
                            sendMessage(ws, {
                                type: "chat:error",
                                message: "Please log in to send messages."
                            });
                            return;
                        }

                        if (
                            typeof data.text !== "string" ||
                            !data.text.trim()
                        ) {
                            sendMessage(ws, {
                                type: "chat:error",
                                message: "Message cannot be empty."
                            });
                            return;
                        }

                        const text = data.text.trim();

                        if (text.length > MAX_MESSAGE_LENGTH) {
                            sendMessage(ws, {
                                type: "chat:error",
                                message: `Message cannot exceed ${MAX_MESSAGE_LENGTH} characters.`
                            });
                            return;
                        }

                        // Rate limiting
                        const now = Date.now();

                        ws.messageTimestamps =
                            ws.messageTimestamps.filter(
                                (timestamp) =>
                                    now - timestamp < RATE_LIMIT_WINDOW_MS
                            );

                        if (
                            ws.messageTimestamps.length >=
                            MAX_MESSAGES_PER_WINDOW
                        ) {
                            sendMessage(ws, {
                                type: "chat:error",
                                message: "You're sending messages too quickly. Please wait."
                            });
                            return;
                        }

                        ws.messageTimestamps.push(now);

                        // Save the message before broadcasting it
                        const savedMessage = await ChatMessage.create({
                            matchId: ws.matchId,
                            userId: ws.user.id,
                            name: ws.user.name,
                            text
                        });

                        const chatMessage = {
                            id: savedMessage._id.toString(),
                            userId: ws.user.id,
                            name: savedMessage.name,
                            text: savedMessage.text,
                            createdAt: savedMessage.createdAt
                        };

                        broadcastChatMessage(
                            ws.matchId,
                            chatMessage
                        );

                        return;
                    }

                } catch (error) {
                    if (
                        error.name === "TokenExpiredError" ||
                        error.name === "JsonWebTokenError"
                    ) {
                        sendMessage(ws, {
                            type: "auth:error",
                            message: error.name === "TokenExpiredError"
                                ? "Your session has expired. Please log in again."
                                : "Invalid authentication token."
                        });
                        return;
                    }

                    console.error(
                        "WebSocket message error:",
                        error.message
                    );

                    sendMessage(ws, {
                        type: "chat:error",
                        message: "Unable to process your message."
                    });
                }
            });

            // Retrieve missed cricket deliveries
            const missedBalls = await Ball.find({
                matchId,
                seq: { $gt: since }
            })
                .sort({ seq: 1 })
                .lean();

            let lastSentSeq = since;

            for (const ball of missedBalls) {
                if (ws.readyState !== WebSocket.OPEN) return;

                ws.send(JSON.stringify({
                    type: "ball",
                    ...ball
                }));

                lastSentSeq = Math.max(lastSentSeq, ball.seq);
            }

            // Send balls generated while replay was running
            ws.pendingLiveBalls.sort((a, b) => a.seq - b.seq);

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

            ws.pendingLiveBalls = [];
            ws.isReplaying = false;

            console.log(
                `Replay completed for match ${matchId}. Last sequence: ${lastSentSeq}`
            );

            ws.on("close", () => {
                console.log(`Fan disconnected from match ${matchId}`);
            });

        } catch (error) {
            console.error(
                "WebSocket connection error:",
                error.message
            );

            if (ws.readyState === WebSocket.OPEN) {
                ws.close(1011, "Internal server error");
            }
        }
    });

    console.log("WebSocket endpoint ready at /ws");

    return wss;
};

module.exports = setupWebSocket;
