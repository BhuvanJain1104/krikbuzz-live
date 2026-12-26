const express = require("express");
const router = express.Router();

const {
    submitPrediction,
    getMyPredictions
} = require("../controllers/predictionController");

const { protect } = require("../middleware/authMiddleware");

// Submit prediction (logged-in users only)
router.post("/", protect, submitPrediction);

// Get logged-in user's prediction history
router.get("/", protect, getMyPredictions);

module.exports = router;