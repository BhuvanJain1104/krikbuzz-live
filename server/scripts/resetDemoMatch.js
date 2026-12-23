
const dns = require("node:dns");

dns.setServers(["8.8.8.8", "8.8.4.4"]);

require("dotenv").config();

const mongoose = require("mongoose");
const connectDB = require("../config/db");
const Match = require("../models/Match");
const Ball = require("../models/Ball");

const resetDemoMatch = async () => {
    let session;

    try {
        await connectDB();

        session = await mongoose.startSession();

        await session.withTransaction(async () => {
            const match = await Match.findOne({
                matchId: "demo"
            }).session(session);

            if (!match) {
                throw new Error("Demo match not found.");
            }

            // Delete only demo match ball events
            const deleteResult = await Ball.deleteMany(
                { matchId: "demo" },
                { session }
            );

            // Reset match state
            match.status = "live";
            match.currentInnings = 1;
            match.lastSeq = 0;

            // Reset both innings
            match.innings = [
                {
                    runs: 0,
                    wickets: 0,
                    legalBalls: 0,
                    extras: 0
                },
                {
                    runs: 0,
                    wickets: 0,
                    legalBalls: 0,
                    extras: 0
                }
            ];

            await match.save({ session });

            console.log(
                `Deleted ${deleteResult.deletedCount} demo ball events.`
            );
            console.log("Both innings reset successfully.");
        });

        console.log("\nDemo match reset successfully!");

    } catch (error) {
        console.error("Reset failed:", error.message);
        process.exitCode = 1;

    } finally {
        if (session) {
            await session.endSession();
        }

        await mongoose.disconnect();
    }
};

resetDemoMatch();
