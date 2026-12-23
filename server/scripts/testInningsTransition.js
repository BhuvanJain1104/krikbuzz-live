
const dns = require("node:dns");
dns.setServers(["8.8.8.8", "8.8.4.4"]);

require("dotenv").config();

const mongoose = require("mongoose");
const connectDB = require("../config/db");
const Match = require("../models/Match");
const { generateNextBall } = require("../services/ballGenerator");

const testInningsTransition = async () => {
    try {
        await connectDB();

        const match = await Match.findOne({ matchId: "demo" });

        if (!match) {
            throw new Error("Demo match not found.");
        }

        if (match.currentInnings !== 1) {
            throw new Error("Test requires the first innings.");
        }

        console.log("Before test:");
        console.log({
            currentInnings: match.currentInnings,
            firstInnings: match.innings[0]
        });

        // Simulate the first innings reaching 10 wickets
        match.innings[0].wickets = 10;
        await match.save();

        // Trigger the generator's innings-completion check
        await generateNextBall();

        const updatedMatch = await Match.findOne({
            matchId: "demo"
        });

        console.log("\nAfter test:");
        console.log({
            currentInnings: updatedMatch.currentInnings,
            status: updatedMatch.status,
            firstInnings: updatedMatch.innings[0],
            secondInnings: updatedMatch.innings[1]
        });

        if (updatedMatch.currentInnings === 2) {
            console.log("\nPASS: Second innings started successfully!");
        } else {
            console.log("\nFAIL: Innings transition did not happen.");
        }

    } catch (error) {
        console.error("Test failed:", error.message);
        process.exitCode = 1;

    } finally {
        await mongoose.disconnect();
    }
};

testInningsTransition();
