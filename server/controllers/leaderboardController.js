
const {
    getMatchLeaderboard
} = require("../services/leaderboardService");

const getLeaderboard = async (req, res) => {
    try {
        const { matchId } = req.params;

        if (!matchId) {
            return res.status(400).json({
                success: false,
                message: "Match ID is required."
            });
        }

        const leaderboard = await getMatchLeaderboard(matchId);

        res.status(200).json({
            success: true,
            matchId,
            totalPlayers: leaderboard.length,
            leaderboard
        });

    } catch (error) {
        console.error("Leaderboard error:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to fetch leaderboard."
        });
    }
};

module.exports = { getLeaderboard };
