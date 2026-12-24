
const mongoose = require("mongoose");

const predictionSchema = new mongoose.Schema(
    {
        matchId: {
            type: String,
            required: true,
            index: true
        },

        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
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

        predictedBucket: {
            type: String,
            enum: ["0-5", "6-10", "11+"],
            required: true
        },

        actualRuns: {
            type: Number,
            default: null,
            min: 0
        },

        points: {
            type: Number,
            default: 0,
            min: 0
        },

        status: {
            type: String,
            enum: ["pending", "settled"],
            default: "pending"
        }
    },
    { timestamps: true }
);

// One prediction per user for each over of a match.
predictionSchema.index(
    { matchId: 1, innings: 1, over: 1, userId: 1 },
    { unique: true }
);

const Prediction = mongoose.model("Prediction", predictionSchema);

module.exports = Prediction;
