
const dns = require("node:dns");
dns.setServers(["8.8.8.8", "8.8.4.4"]);

const mongoose = require("mongoose");
const path = require("path");

require("dotenv").config({
    path: path.resolve(__dirname, "../.env")
});

const Match = require("../models/Match");
const Team = require("../models/Team");
const { selectPlayingXI } = require("../services/playingXIService");
const Ball = require("../models/Ball");
const createMatch = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI);

        const matchId = "ai-commentary-test";

        // Remove only the old broken test match.
        await Match.deleteOne({ matchId });

        const team1 = await Team.findOne({
            shortName: "IND",
            isActive: true
        });

        const team2 = await Team.findOne({
            shortName: "AUS",
            isActive: true
        });

        if (!team1 || !team2) {
            throw new Error("India or Australia team not found in database.");
        }

        const playingXI1 = await selectPlayingXI(team1._id, "T20");
        const playingXI2 = await selectPlayingXI(team2._id, "T20");

        const getBattingOrder = (players) => [
            ...players.filter(p => ["batter", "wicketkeeper"].includes(p.role)),
            ...players.filter(p => p.role === "all-rounder"),
            ...players.filter(p => p.role === "bowler")
        ].map(p => p.playerId);

        const battingOrder1 = getBattingOrder(playingXI1);
        const battingOrder2 = getBattingOrder(playingXI2);

        if (battingOrder1.length < 2 || battingOrder2.length < 2) {
            throw new Error("Not enough selected batters to initialize the match.");
        }

        const createPlayerState = (order) => ({
            striker: order[0],
            nonStriker: order[1],
            currentBowler: null,
            battingOrder: order,
            dismissedPlayers: [],
            freeHitPending: false
        });
        // Remove old deliveries belonging only to this test match.
        await Ball.deleteMany({
            matchId: "ai-commentary-test"
        });
        const match = await Match.create({
            matchId,
            team1: {
                name: team1.name,
                shortName: team1.shortName
            },
            team2: {
                name: team2.name,
                shortName: team2.shortName
            },
            format: "T20",
            playingXI: {
                team1: playingXI1,
                team2: playingXI2
            },
            playerState: [
                createPlayerState(battingOrder1),
                createPlayerState(battingOrder2)
            ],
            status: "live",
            currentInnings: 1,
            innings: [
                { runs: 0, wickets: 0, legalBalls: 0, extras: 0 },
                { runs: 0, wickets: 0, legalBalls: 0, extras: 0 }
            ],
            lastSeq: 0
        });
        console.log("\n========== INDIA PLAYING XI ==========");
        console.table(
            playingXI1.map((player, index) => ({
                No: index + 1,
                Name: player.name,
                Role: player.role,
                BowlingStyle: player.bowlingStyle || "N/A"
            }))
        );

        console.log("\n========== AUSTRALIA PLAYING XI ==========");
        console.table(
            playingXI2.map((player, index) => ({
                No: index + 1,
                Name: player.name,
                Role: player.role,
                BowlingStyle: player.bowlingStyle || "N/A"
            }))
        );

        console.log("\nFresh live test match created:", match.matchId);
        console.log("India XI:", playingXI1.length);
        console.log("Australia XI:", playingXI2.length);
    } catch (error) {
        console.error("Error:", error.message);
    } finally {
        await mongoose.disconnect();
    }
};

createMatch();
