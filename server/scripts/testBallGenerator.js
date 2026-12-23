
const dns = require("node:dns");

dns.setServers(["8.8.8.8", "8.8.4.4"]);

require("dotenv").config();

const connectDB = require("../config/db");
const { generateNextBall } = require("../services/ballGenerator");

const testGenerator = async () => {
    try {
        await connectDB();

        const ball = await generateNextBall();

        console.log("\nGenerator test successful!");
        console.log("Sequence:", ball.seq);
        console.log("Runs:", ball.runs);
        console.log("Over:", ball.over);
        console.log("Ball:", ball.ball);
        console.log("Commentary:", ball.commentary);

        process.exit(0);

    } catch (error) {
        console.error("Generator test failed:", error.message);
        process.exit(1);
    }
};

testGenerator();
