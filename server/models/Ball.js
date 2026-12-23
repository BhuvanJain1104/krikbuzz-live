
const mongoose = require("mongoose");

const ballSchema = new mongoose.Schema(
    {
        matchId: {
            type: String,
            required: true,
            index: true
        },

        seq: {
            type: Number,
            required: true,
            min: 1
        },

        innings: {
            type: Number,
            required: true,
            min: 1,
            max: 2
        },

        over: {
            type: Number,
            required: true,
            min: 0
        },

        ball: {
            type: Number,
            required: true,
            min: 1
        },

        runs: {
            type: Number,
            required: true,
            min: 0,
            default: 0
        },

        batsmanRuns: {
            type: Number,
            default: 0,
            min: 0
        },

        extras: {
            type: Number,
            default: 0,
            min: 0
        },

        extraType: {
            type: String,
            enum: ["wide", "no-ball", "bye", "leg-bye", null],
            default: null
        },

        isWicket: {
            type: Boolean,
            default: false
        },

        commentary: {
            type: String,
            default: ""
        }
    },
    { timestamps: true }
);

// A sequence number must be unique within a match.
ballSchema.index(
    { matchId: 1, seq: 1 },
    { unique: true }
);
ballSchema.index(
    { matchId: 1, innings: 1, over: 1, ball: 1 },
    { unique: true }
);
const Ball = mongoose.model("Ball", ballSchema);

module.exports = Ball;
