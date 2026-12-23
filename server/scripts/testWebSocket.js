
const WebSocket = require("ws");

const ws = new WebSocket(
    "ws://localhost:5000/ws?matchId=demo&since=0"
);

ws.on("open", () => {
    console.log("WebSocket connected successfully!");
    console.log("Waiting for replayed balls...\n");
});

ws.on("message", (data) => {
    const ball = JSON.parse(data.toString());

    console.log("Received ball:");
    console.log("Type:", ball.type);
    console.log("Sequence:", ball.seq);
    console.log("Runs:", ball.runs);
    console.log("Commentary:", ball.commentary);
    console.log("-------------------------");
});

ws.on("error", (error) => {
    console.error("WebSocket error:", error.message);
});

ws.on("close", () => {
    console.log("WebSocket connection closed.");
});

// Close the test after 5 seconds
setTimeout(() => {
    ws.close();
}, 5000);
