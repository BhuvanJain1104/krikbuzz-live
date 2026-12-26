const dns = require("node:dns");
dns.setServers(["8.8.8.8", "8.8.4.4"]);
const mongoose = require("mongoose");
const path = require("path");
require("dotenv").config({
    path: path.resolve(__dirname, "../.env")
});

const Match = require("../models/Match");

const createMatch = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI);

        const matchId = "prediction-test-01";

        const existingMatch = await Match.findOne({ matchId });

        if (existingMatch) {
            console.log("Test match already exists:", matchId);
            return;
        }

        const match = await Match.create({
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

        console.log("Live test match created:", match.matchId);
    } catch (error) {
        console.error("Error:", error.message);
    } finally {
        await mongoose.disconnect();
    }
};

createMatch();