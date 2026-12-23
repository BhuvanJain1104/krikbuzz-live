
const dns = require("node:dns");

dns.setServers(["8.8.8.8", "8.8.4.4"]);

require("dotenv").config();

const WebSocket = require("ws");
const connectDB = require("../config/db");
const mongoose = require("mongoose");
const Match = require("../models/Match");

const testLiveBroadcast = async () => {
    let ws;

    try {
        await connectDB();

        // Read the latest sequence before connecting
        const match = await Match.findOne({ matchId: "demo" });

        if (!match) {
            throw new Error("Demo match not found.");
        }

        const currentSeq = match.lastSeq;

        console.log("Current sequence:", currentSeq);

        // Connect after the latest saved event
        ws = new WebSocket(
            `ws://localhost:5000/ws?matchId=demo&since=${currentSeq}`
        );

        ws.on("open", () => {
            console.log("Fan connected successfully!");
            console.log("Waiting for the next automatic ball...\n");
        });

        ws.on("message", (data) => {
            const ball = JSON.parse(data.toString());

            console.log("Live ball received!");
            console.log("Type:", ball.type);
            console.log("Sequence:", ball.seq);
            console.log("Runs:", ball.runs);
            console.log("Commentary:", ball.commentary);

            console.log("\nLive broadcast test successful!");

            ws.close();
            process.exit(0);
        });

        ws.on("error", (error) => {
            console.error("WebSocket error:", error.message);
            process.exit(1);
        });

        setTimeout(() => {
            console.error("Test timed out: No live ball received.");
            ws.close();
            process.exit(1);
        }, 10000);

    } catch (error) {
        console.error("Test failed:", error.message);
        process.exit(1);
    }
};

testLiveBroadcast();
