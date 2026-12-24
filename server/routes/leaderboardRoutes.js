
const express = require("express");
const router = express.Router();

const {
    getLeaderboard
} = require("../controllers/leaderboardController");

// Get match leaderboard
router.get("/:matchId", getLeaderboard);

module.exports = router;
