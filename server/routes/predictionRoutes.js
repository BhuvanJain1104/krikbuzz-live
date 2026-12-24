
const express = require("express");
const router = express.Router();

const { submitPrediction } = require("../controllers/predictionController");
const { protect } = require("../middleware/authMiddleware");

// Submit prediction (logged-in users only)
router.post("/", protect, submitPrediction);

module.exports = router;
