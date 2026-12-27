
const express = require("express");

const router = express.Router();

const {
    getMatches,
    createMatch,
    getMatchBalls
} = require("../controllers/matchController");

const {
    protect,
    authorizeRoles
} = require("../middleware/authMiddleware");

// Public: Get all matches
router.get("/", getMatches);

// Admin: Create a match with playing XIs
router.post(
    "/",
    protect,
    authorizeRoles("admin"),
    createMatch
);

// Public: Get ball history
router.get("/:id/balls", getMatchBalls);

module.exports = router;
