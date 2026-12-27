
const Match = require("../models/Match");
const Team = require("../models/Team");
const Ball = require("../models/Ball");

const {
    selectPlayingXI
} = require("../services/playingXIService");

// @desc    Get all matches
// @route   GET /api/matches
// @access  Public
const getMatches = async (req, res) => {
    try {
        const matches = await Match.find()
            .select("-__v")
            .sort({ matchDate: -1, createdAt: -1 })
            .lean();

        res.status(200).json({
            success: true,
            count: matches.length,
            matches
        });
    } catch (error) {
        console.error("Get matches error:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to retrieve matches."
        });
    }
};

// @desc    Create a match with selected playing XIs
// @route   POST /api/matches
// @access  Protected (admin)
const createMatch = async (req, res) => {
    try {
        const {
            matchId,
            team1Id,
            team2Id,
            format = "T20"
        } = req.body;

        if (!matchId || !team1Id || !team2Id) {
            return res.status(400).json({
                success: false,
                message: "Match ID and both team IDs are required."
            });
        }

        if (!["ODI", "T20"].includes(format)) {
            return res.status(400).json({
                success: false,
                message: "Format must be ODI or T20."
            });
        }

        if (team1Id === team2Id) {
            return res.status(400).json({
                success: false,
                message: "A team cannot play against itself."
            });
        }

        const existingMatch = await Match.findOne({ matchId });

        if (existingMatch) {
            return res.status(409).json({
                success: false,
                message: "A match with this ID already exists."
            });
        }

        const [team1, team2] = await Promise.all([
            Team.findById(team1Id),
            Team.findById(team2Id)
        ]);

        if (!team1 || !team2) {
            return res.status(404).json({
                success: false,
                message: "One or both teams were not found."
            });
        }

        const [team1XI, team2XI] = await Promise.all([
            selectPlayingXI(team1._id, format),
            selectPlayingXI(team2._id, format)
        ]);

        const createBattingOrder = (playingXI) => {
            const batters = playingXI.filter(
                player => player.role === "batter"
            );

            const wicketkeepers = playingXI.filter(
                player => player.role === "wicketkeeper"
            );

            const allRounders = playingXI.filter(
                player => player.role === "all-rounder"
            );

            const bowlers = playingXI.filter(
                player => player.role === "bowler"
            );

            return [
                ...batters,
                ...wicketkeepers,
                ...allRounders,
                ...bowlers
            ];
        };

        const team1BattingOrder = createBattingOrder(team1XI);
        const team2BattingOrder = createBattingOrder(team2XI);

        if (team1BattingOrder.length < 2 || team2BattingOrder.length < 2) {
            throw new Error("Both teams must have at least two batting players.");
        }

        const match = await Match.create({
            matchId,
            format,

            team1: {
                name: team1.name,
                shortName: team1.shortName
            },

            team2: {
                name: team2.name,
                shortName: team2.shortName
            },

            playingXI: {
                team1: team1XI,
                team2: team2XI
            },

            playerState: [
                {
                    striker: team1BattingOrder[0].playerId,
                    nonStriker: team1BattingOrder[1].playerId,
                    currentBowler: null,
                    battingOrder: team1BattingOrder.map(player => player.playerId)
                },
                {
                    striker: team2BattingOrder[0].playerId,
                    nonStriker: team2BattingOrder[1].playerId,
                    currentBowler: null,
                    battingOrder: team2BattingOrder.map(player => player.playerId)
                }
            ],

            status: "upcoming",
            currentInnings: 1
        });

        res.status(201).json({
            success: true,
            message: "Match created successfully.",
            match
        });

    } catch (error) {
        console.error("Create match error:", error.message);

        res.status(500).json({
            success: false,
            message: error.message || "Failed to create match."
        });
    }
};

// @desc    Get ball history for a match
// @route   GET /api/matches/:id/balls?since=0
// @access  Public
const getMatchBalls = async (req, res) => {
    try {
        const { id } = req.params;
        const since = Number(req.query.since ?? 0);

        if (!Number.isSafeInteger(since) || since < 0) {
            return res.status(400).json({
                message: "Invalid sequence number."
            });
        }

        const balls = await Ball.find({
            matchId: id,
            seq: { $gt: since }
        })
            .sort({ seq: 1 })
            .lean();

        res.status(200).json({ balls });

    } catch (error) {
        console.error("Get match balls error:", error.message);

        res.status(500).json({
            message: "Failed to retrieve ball history."
        });
    }
};

module.exports = {
    getMatches,
    createMatch,
    getMatchBalls
};
