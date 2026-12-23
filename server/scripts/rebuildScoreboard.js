
const dns = require("node:dns");
dns.setServers(["8.8.8.8", "8.8.4.4"]);

require("dotenv").config();

const mongoose = require("mongoose");
const connectDB = require("../config/db");
const Match = require("../models/Match");
const Ball = require("../models/Ball");

const rebuildScoreboard = async () => {
    try {
        await connectDB();

        const match = await Match.findOne({ matchId: "demo" });

        if (!match) {
            throw new Error("Demo match not found.");
        }

        const balls = await Ball.find({ matchId: "demo" })
            .sort({ seq: 1 })
            .lean();

        const innings = [
            { runs: 0, wickets: 0, legalBalls: 0, extras: 0 },
            { runs: 0, wickets: 0, legalBalls: 0, extras: 0 }
        ];

        for (const ball of balls) {
            const index = ball.innings - 1;

            if (index < 0 || index > 1) {
                throw new Error(`Invalid innings at sequence ${ball.seq}`);
            }

            innings[index].runs += ball.runs;
            innings[index].extras += ball.extras || 0;

            if (ball.isWicket && innings[index].wickets < 10) {
                innings[index].wickets += 1;
            }

            if (
                ball.extraType !== "wide" &&
                ball.extraType !== "no-ball"
            ) {
                innings[index].legalBalls += 1;
            }
        }

        match.innings = innings;
        await match.save();

        console.log("\nScoreboard rebuilt successfully!");
        console.log(JSON.stringify(match.innings, null, 2));

        console.log("\nTotal historical balls processed:", balls.length);

    } catch (error) {
        console.error("Scoreboard rebuild failed:", error.message);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect();
    }
};

rebuildScoreboard();
