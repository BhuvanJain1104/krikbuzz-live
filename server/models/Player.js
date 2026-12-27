
const mongoose = require("mongoose");

const playerSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true
        },

        teamId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Team",
            required: true
        },

        role: {
            type: String,
            enum: ["batter", "wicketkeeper", "all-rounder", "bowler"],
            required: true
        },

        battingStyle: {
            type: String,
            enum: ["Right-hand bat", "Left-hand bat"],
            default: "Right-hand bat"
        },

        bowlingStyle: {
            type: String,
            default: ""
        },

        formats: {
            type: [String],
            enum: ["ODI", "T20"],
            default: ["ODI", "T20"]
        },

        isActive: {
            type: Boolean,
            default: true
        }
    },
    { timestamps: true }
);

playerSchema.index(
    { teamId: 1, name: 1 },
    { unique: true }
);

module.exports =
    mongoose.models.Player || mongoose.model("Player", playerSchema);
