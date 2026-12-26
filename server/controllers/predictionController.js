const Prediction = require("../models/Prediction");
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
        console.error("Prediction error:", error);

        if (
            error.message === "Predictions for this over are locked." ||
            error.message === "Prediction already submitted."
        ) {
            return res.status(409).json({
                success: false,
                message: error.message
            });
        }

        if (error.message === "Match not found.") {
            return res.status(404).json({
                success: false,
                message: error.message
            });
        }

        return res.status(400).json({
            success: false,
            message: error.message || "Unable to submit prediction."
        });
    }
};
// @desc    Get logged-in user's prediction history
// @route   GET /api/predictions
// @access  Private
const getMyPredictions = async (req, res) => {
    try {
        const predictions = await Prediction.find({
            userId: req.user._id
        }).sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            count: predictions.length,
            predictions
        });
    } catch (error) {
        console.error("Fetch predictions error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to fetch prediction history."
        });
    }
};

module.exports = { submitPrediction, getMyPredictions };
