
const dns = require("node:dns");

dns.setServers(["8.8.8.8", "8.8.4.4"]);

require("dotenv").config();

const connectDB = require("../config/db");
const Match = require("../models/Match");

const seedMatch = async () => {
    try {
        await connectDB();

        const existingMatch = await Match.findOneAndUpdate(
            { matchId: "demo" },
            {
                $setOnInsert: {
                    team1: {
                        name: "India",
                        shortName: "IND"
                    },
                    team2: {
                        name: "Australia",
                        shortName: "AUS"
                    },
                    status: "live",
                    currentInnings: 1,
                    lastSeq: 0
                }
            },
            {
                returnDocument: "after",
                upsert: true,
                runValidators: true
            }
        );

        console.log("Demo match is ready!");
        console.log("Match ID:", existingMatch.matchId);
        console.log("Current sequence:", existingMatch.lastSeq);

        process.exit(0);

    } catch (error) {
        console.error("Error preparing demo match:", error.message);
        process.exit(1);
    }
};

seedMatch();
