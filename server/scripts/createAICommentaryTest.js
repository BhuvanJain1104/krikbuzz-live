const dns = require("node:dns");
dns.setServers(["8.8.8.8", "8.8.4.4"]);
const mongoose = require("mongoose");
const path = require("path");
require("dotenv").config({
    path: path.resolve(__dirname, "../.env")
});
const mongoose = require("mongoose");
const Match = require("../models/Match");

const createAICommentaryTest = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI);

        const matchId = "ai-commentary-test";

        const existingMatch = await Match.findOne({ matchId });

        if (existingMatch) {
            console.log(`Test match already exists: ${matchId}`);
            return;
        }

        await Match.create({
            matchId,
            team1: {
                name: "India",
                shortName: "IND"
            },
            team2: {
                name: "Australia",
                shortName: "AUS"
            },
            status: "live",
            currentInnings: 1
        });

        console.log(`AI commentary test match created: ${matchId}`);

    } catch (error) {
        console.error("AI commentary test failed:", error.message);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect();
    }
};

createAICommentaryTest();
