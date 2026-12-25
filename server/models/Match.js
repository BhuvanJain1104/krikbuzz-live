
const mongoose = require("mongoose");

const inningsScoreSchema = new mongoose.Schema(
    {
        runs: {
            type: Number,
            default: 0,
            min: 0
        },
        wickets: {
            type: Number,
            default: 0,
            min: 0,
            max: 10
        },
        legalBalls: {
            type: Number,
            default: 0,
            min: 0
        },
        extras: {
            type: Number,
            default: 0,
            min: 0
        }
    },
    { _id: false }
);

const matchSchema = new mongoose.Schema(
    {
        matchId: {
            type: String,
            required: true,
            unique: true
        },

        team1: {
            name: { type: String, required: true },
            shortName: { type: String, required: true }
        },

        team2: {
            name: { type: String, required: true },
            shortName: { type: String, required: true }
        },

        status: {
            type: String,
            enum: ["upcoming", "live", "completed"],
            default: "upcoming"
        },
        result: {
            winner: {
                type: String,
                default: null
            },
            message: {
                type: String,
                default: null
            }
        },
        currentInnings: {
            type: Number,
            default: 1,
            min: 1,
            max: 2
        },

        innings: {
            type: [inningsScoreSchema],
            default: () => [
                {},
                {}
            ]
        },

        lastSeq: {
            type: Number,
            default: 0,
            min: 0
        },
        predictionRevision: {
            type: Number,
            default: 0
        }
    },
    { timestamps: true }
);

const Match = mongoose.model("Match", matchSchema);

module.exports = Match;
