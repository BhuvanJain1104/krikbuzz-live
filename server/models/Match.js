
const mongoose = require("mongoose");

const playerSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true
        },
        role: {
            type: String,
            enum: ["batter", "wicketkeeper", "all-rounder", "bowler"],
            required: true
        }
    },
    { _id: false }
);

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

const teamSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true
        },
        shortName: {
            type: String,
            required: true
        },
        players: {
            type: [playerSchema],
            default: []
        }
    },
    { _id: false }
);


const selectedPlayerSchema = new mongoose.Schema(
    {
        playerId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Player",
            required: true
        },
        name: {
            type: String,
            required: true
        },
        role: {
            type: String,
            enum: ["batter", "wicketkeeper", "all-rounder", "bowler"],
            required: true
        },
        battingStyle: {
            type: String,
            default: "Right-hand bat"
        },
        bowlingStyle: {
            type: String,
            default: ""
        }
    },
    { _id: false }
);


const inningsPlayerStateSchema = new mongoose.Schema(
    {
        striker: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Player",
            default: null
        },
        nonStriker: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Player",
            default: null
        },
        currentBowler: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Player",
            default: null
        },
        currentBowlerOver: {
            type: Number,
            default: -1
        },
        battingOrder: [{
            type: mongoose.Schema.Types.ObjectId,
            ref: "Player"
        }],
        dismissedPlayers: [{
            type: mongoose.Schema.Types.ObjectId,
            ref: "Player"
        }],

        freeHitPending: {
            type: Boolean,
            default: false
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
            type: teamSchema,
            required: true
        },

        team2: {
            type: teamSchema,
            required: true
        },
        format: {
            type: String,
            enum: ["ODI", "T20"],
            default: "T20"
        },
        matchDate: {
            type: Date,
            default: null
        },
        venue: {
            type: String,
            default: ""
        },
        series: {
            type: String,
            default: ""
        },

        playingXI: {
            team1: {
                type: [selectedPlayerSchema],
                default: []
            },
            team2: {
                type: [selectedPlayerSchema],
                default: []
            }
        },

        playerState: {
            type: [inningsPlayerStateSchema],
            default: () => [{}, {}]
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
            default: () => [{}, {}]
        },

        lastSeq: {
            type: Number,
            default: 0,
            min: 0
        },

        predictionRevision: {
            type: Number,
            default: 0
        },
scorecard: {
            team1: {
                batting: [{
                    playerName: String,
                    dismissal: { type: String, default: "not out" },
                    runs: { type: Number, default: 0 },
                    balls: { type: Number, default: 0 },
                    fours: { type: Number, default: 0 },
                    sixes: { type: Number, default: 0 },
                    strikeRate: { type: Number, default: 0 }
                }],
                bowling: [{
                    playerName: String,
                    overs: { type: String, default: "0.0" },
                    maidens: { type: Number, default: 0 },
                    runs: { type: Number, default: 0 },
                    wickets: { type: Number, default: 0 },
                    economy: { type: Number, default: 0 }
                }]
            },
            team2: {
                batting: [{
                    playerName: String,
                    dismissal: { type: String, default: "not out" },
                    runs: { type: Number, default: 0 },
                    balls: { type: Number, default: 0 },
                    fours: { type: Number, default: 0 },
                    sixes: { type: Number, default: 0 },
                    strikeRate: { type: Number, default: 0 }
                }],
                bowling: [{
                    playerName: String,
                    overs: { type: String, default: "0.0" },
                    maidens: { type: Number, default: 0 },
                    runs: { type: Number, default: 0 },
                    wickets: { type: Number, default: 0 },
                    economy: { type: Number, default: 0 }
                }]
            }
        },
        playerOfMatch: {
            type: String,
            default: ""
        },
        toss: {
            type: String,
            default: ""
        }

    },
    { timestamps: true }
);

const Match = mongoose.model("Match", matchSchema);

module.exports = Match;
