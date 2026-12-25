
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

    }catch (error) {
    if (error.code === 11000) {
        return res.status(409).json({
            success: false,
            message: "You have already predicted this over."
        });
    }

    console.error("Submit prediction error:", error.message);

    res.status(400).json({
        success: false,
        message: error.message
    });
}
};

module.exports = { submitPrediction };
