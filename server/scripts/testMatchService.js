
const dns = require("node:dns");

dns.setServers(["8.8.8.8", "8.8.4.4"]);

require("dotenv").config();

const connectDB = require("../config/db");
const { getMatchById } = require("../services/matchService");

const testMatchService = async () => {
    try {
        await connectDB();

        const match = await getMatchById("demo");

        console.log("Match retrieved successfully!");
        console.log(match);

        process.exit(0);

    } catch (error) {
        console.error("Test failed:", error.message);
        process.exit(1);
    }
};

testMatchService();
