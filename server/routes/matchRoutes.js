
const express = require("express");

const router = express.Router();

const {
    getMatches,
    getMatchBalls
} = require("../controllers/matchController");

// Get all matches
router.get("/", getMatches);

// Get ball history
router.get("/:id/balls", getMatchBalls);

module.exports = router;
