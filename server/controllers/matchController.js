
const Match = require("../models/Match");

// @desc    Get all matches
// @route   GET /api/matches
// @access  Public
const getMatches = async (req, res) => {
    try {
        const matches = await Match.find()
            .select("-__v")
            .sort({ createdAt: -1 })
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

const Ball = require("../models/Ball");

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
    getMatchBalls
};