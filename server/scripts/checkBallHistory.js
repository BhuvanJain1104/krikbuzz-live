const dns = require("node:dns");
dns.setServers(["8.8.8.8", "8.8.4.4"]);

require("dotenv").config();

const mongoose = require("mongoose");
const connectDB = require("../config/db");
const Ball = require("../models/Ball");

const checkBallHistory = async () => {
    try {
        await connectDB();

        const balls = await Ball.find({ matchId: "demo" })
            .sort({ seq: 1 })
            .limit(5)
            .lean();

        console.log("First five saved balls:");
        console.log(JSON.stringify(balls, null, 2));

    } catch (error) {
        console.error("Error:", error.message);
    } finally {
        await mongoose.disconnect();
    }
};

checkBallHistory();