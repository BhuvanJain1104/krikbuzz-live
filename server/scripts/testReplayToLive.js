
const WebSocket = require("ws");
const dns = require("node:dns");

dns.setServers(["8.8.8.8", "8.8.4.4"]);
require("dotenv").config();

const connectDB = require("../config/db");
const Match = require("../models/Match");

const testReplayToLive = async () => {
    let ws;

    try {
        await connectDB();

        const match = await Match.findOne({ matchId: "demo" });

        if (!match) {
            throw new Error("Demo match not found.");
        }

        const startingSeq = match.lastSeq - 5;

        console.log("Starting sequence:", startingSeq);
        console.log("Connecting to WebSocket...\n");

        ws = new WebSocket(
            `ws://localhost:5000/ws?matchId=demo&since=${startingSeq}`
        );

        let receivedCount = 0;
        let lastSeq = startingSeq;

        ws.on("open", () => {
            console.log("WebSocket connected!");
        });

        ws.on("message", (data) => {
            const event = JSON.parse(data.toString());

            if (event.type !== "ball") return;

            if (event.seq !== lastSeq + 1) {
                console.error(
                    `Sequence error! Expected ${lastSeq + 1}, received ${event.seq}`
                );
                ws.close();
                process.exitCode = 1;
                return;
            }

            lastSeq = event.seq;
            receivedCount++;

            console.log(
                `Received seq ${event.seq} | ${event.commentary}`
            );

            if (receivedCount === 8) {
                console.log("\nReplay-to-live test passed!");
                console.log("All events arrived in correct order.");
                ws.close();
            }
        });

        ws.on("close", async () => {
            console.log("WebSocket disconnected.");
            await require("mongoose").disconnect();
        });

        ws.on("error", (error) => {
            console.error("WebSocket error:", error.message);
            process.exitCode = 1;
        });

        setTimeout(() => {
            if (receivedCount < 8) {
                console.error("\nTest timed out.");
                ws.terminate();
                process.exitCode = 1;
            }
        }, 15000);

    } catch (error) {
        console.error("Test failed:", error.message);
        process.exitCode = 1;
        await require("mongoose").disconnect();
    }
};

testReplayToLive();
