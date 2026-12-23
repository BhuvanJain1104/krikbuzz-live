
const dns = require("node:dns");

dns.setServers(["8.8.8.8", "8.8.4.4"]);

require("dotenv").config();

const connectDB = require("../config/db");
const {
    startBallGenerator,
    stopBallGenerator
} = require("../services/ballGenerator");

const testAutomaticGenerator = async () => {
    try {
        await connectDB();

        console.log("\nStarting automatic ball generation...");
        console.log("The generator will run for 10 seconds.\n");

        startBallGenerator();

        setTimeout(() => {
            stopBallGenerator();

            console.log("\nAutomatic generator test completed!");
            process.exit(0);
        }, 10000);

    } catch (error) {
        console.error("Automatic generator test failed:", error.message);
        process.exit(1);
    }
};

testAutomaticGenerator();
