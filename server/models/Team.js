
const mongoose = require("mongoose");

const teamSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true
        },

        shortName: {
            type: String,
            required: true,
            uppercase: true,
            trim: true,
            unique: true
        },

        country: {
            type: String,
            required: true,
            trim: true
        },

        logo: {
            type: String,
            default: ""
        },

        isActive: {
            type: Boolean,
            default: true
        }
    },
    { timestamps: true }
);

module.exports =
    mongoose.models.Team || mongoose.model("Team", teamSchema);
