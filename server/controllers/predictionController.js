
const { createPrediction } = require("../services/predictionService");

// @desc    Submit a prediction
// @route   POST /api/predictions
// @access  Private
const submitPrediction = async (req, res) => {
    try {
        const { matchId, predictedBucket } = req.body;

        if (!matchId || !predictedBucket) {
            return res.status(400).json({
                success: false,
                message: "Match ID and prediction bucket are required."
            });
        }

        const prediction = await createPrediction(
            req.user._id,
            matchId,
            predictedBucket
        );

        res.status(201).json({
            success: true,
            message: "Prediction submitted successfully.",
            prediction
        });

    } catch (error) {
        console.error("Submit prediction error:", error.message);

        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "You have already predicted for this over."
            });
        }

        const clientErrors = [
            "Invalid prediction bucket.",
            "Match not found.",
            "Predictions are only allowed for live matches.",
            "The current innings has ended.",
            "Predictions for this over are locked."
        ];

        const statusCode = clientErrors.includes(error.message) ? 400 : 500;

        res.status(statusCode).json({
            success: false,
            message: error.message || "Failed to submit prediction."
        });
    }
};

module.exports = { submitPrediction };
