
const dns = require("node:dns");
dns.setServers(["8.8.8.8", "8.8.4.4"]);

require("dotenv").config();

const mongoose = require("mongoose");
const connectDB = require("../config/db");
const Match = require("../models/Match");
const Ball = require("../models/Ball");
const { generateNextBall } = require("../services/ballGenerator");

const testChaseResult = async () => {
    try {
        await connectDB();

        // Clean up an earlier test run, if any
        await Ball.deleteMany({ matchId: "result-test" });
        await Match.deleteOne({ matchId: "result-test" });

        // Create a controlled second-innings match
        await Match.create({
            matchId: "result-test",
            team1: { name: "India", shortName: "IND" },
            team2: { name: "Australia", shortName: "AUS" },
            status: "live",
            currentInnings: 2,
            innings: [
                { runs: 100, wickets: 0, legalBalls: 120, extras: 0 },
                { runs: 100, wickets: 5, legalBalls: 10, extras: 0 }
            ],
            lastSeq: 0
        });

        // Force the next generated delivery to score at least 1 run
        const originalRandom = Math.random;
        Math.random = () => 0.2;

        try {
            await generateNextBall("result-test");
        } finally {
            Math.random = originalRandom;
        }

        const resultMatch = await Match.findOne({
            matchId: "result-test"
        });

        console.log("\nIntegration test result:");
        console.log({
            status: resultMatch.status,
            winner: resultMatch.result.winner,
            message: resultMatch.result.message
        });

        if (
            resultMatch.status === "completed" &&
            resultMatch.result.winner === "Australia"
        ) {
            console.log("\nPASS: Chase result integration works!");
        } else {
            throw new Error("Chase result integration failed.");
        }

    } catch (error) {
        console.error("Test failed:", error.message);
        process.exitCode = 1;

    } finally {
        await Match.deleteOne({ matchId: "result-test" });
        await Ball.deleteMany({ matchId: "result-test" });
        await mongoose.disconnect();
    }
};

testChaseResult();
