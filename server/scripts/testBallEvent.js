
const dns = require("node:dns");

dns.setServers(["8.8.8.8", "8.8.4.4"]);

require("dotenv").config();

const connectDB = require("../config/db");
const { addBallEvent } = require("../services/matchService");

const testBallEvent = async () => {
    try {
        await connectDB();

        const ball = await addBallEvent("demo", {
            innings: 1,
            over: 0,
            ball: 1,
            runs: 4,
            batsmanRuns: 4,
            extras: 0,
            isWicket: false,
            commentary: "FOUR! Excellent shot by the batsman."
        });

        console.log("Ball event saved successfully!");
        console.log("Sequence:", ball.seq);
        console.log("Runs:", ball.runs);
        console.log("Commentary:", ball.commentary);

        process.exit(0);

    } catch (error) {
        console.error("Ball event test failed:", error.message);
        process.exit(1);
    }
};

testBallEvent();
