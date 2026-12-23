const dns = require("node:dns");
dns.setServers(["8.8.8.8", "8.8.4.4"]);

require("dotenv").config();

const mongoose = require("mongoose");
const connectDB = require("../config/db");
const Match = require("../models/Match");

const checkDemoMatch = async () => {
    try {
        await connectDB();

        const match = await Match.findOne({ matchId: "demo" });

        if (!match) {
            console.log("Demo match not found.");
            return;
        }

        console.log("Current demo match:");
        console.log(JSON.stringify(match.toObject(), null, 2));

    } catch (error) {
        console.error("Error:", error.message);
    } finally {
        await mongoose.disconnect();
    }
};

checkDemoMatch();