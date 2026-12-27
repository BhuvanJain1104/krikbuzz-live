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
        strikerId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Player",
            default: null
        },
        bowlerId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Player",
            default: null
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
        isLegalBall: {
            type: Boolean,
            default: true
        },
        isWicket: {
            type: Boolean,
            default: false
        },
        wicketType: {
            type: String,
            enum: [
                "bowled",
                "caught",
                "lbw",
                "run-out",
                "stumped",
                "hit-wicket",
                "caught-and-bowled",
                "retired-out",
                "obstructing-the-field",
                null
            ],
            default: null
        },
        playerOutId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Player",
            default: null
        },
        fielderId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Player",
            default: null
        },
        commentary: {
            type: String,
            default: ""
        }
    },
    { timestamps: true }
);

// A delivery is uniquely identified by its sequence number.
// Multiple wides/no-balls may share the same displayed ball number.
ballSchema.index(
    { matchId: 1, seq: 1 },
    { unique: true }
);

ballSchema.index(
    { matchId: 1, innings: 1, seq: 1 }
);

const Ball =
    mongoose.models.Ball || mongoose.model("Ball", ballSchema);

module.exports = Ball;