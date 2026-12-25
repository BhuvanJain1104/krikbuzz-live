
const Match = require("../models/Match");
const Ball = require("../models/Ball");
const Prediction = require("../models/Prediction");

// Submit a prediction for the upcoming over

const createPrediction = async (userId, matchId, predictedBucket) => {
    const allowedBuckets = ["0-5", "6-10", "11+"];

    if (!allowedBuckets.includes(predictedBucket)) {
        throw new Error("Invalid prediction bucket.");
    }

    const session = await Match.startSession();

    try {
        let savedPrediction;

        await session.withTransaction(async () => {
            // Read the match inside the transaction
            const match = await Match.findOne({ matchId }).session(session);

            if (!match) {
                throw new Error("Match not found.");
            }

            if (match.status !== "live") {
                throw new Error(
                    "Predictions are only allowed for live matches."
                );
            }

            const innings = match.currentInnings;
            const inningsScore = match.innings[innings - 1];

            if (
                inningsScore.wickets >= 10 ||
                inningsScore.legalBalls >= 120
            ) {
                throw new Error("The current innings has ended.");
            }

            const over = Math.floor(inningsScore.legalBalls / 6);

            // Write to the same Match document that ball generation updates.
            // This makes the two transactions conflict if they overlap.
            const revisionUpdate = await Match.updateOne(
                {
                    _id: match._id,
                    status: "live",
                    currentInnings: innings,
                    [`innings.${innings - 1}.legalBalls`]:
                        inningsScore.legalBalls
                },
                {
                    $inc: { predictionRevision: 1 }
                },
                { session }
            );

            if (revisionUpdate.modifiedCount !== 1) {
                throw new Error(
                    "Match state changed. Please try again."
                );
            }

            // Check whether a ball has already started this over
            const existingBall = await Ball.findOne({
                matchId,
                innings,
                over
            }).session(session);

            if (existingBall) {
                throw new Error(
                    "Predictions for this over are locked."
                );
            }

            // Create prediction within the same transaction
            const prediction = new Prediction({
                matchId,
                userId,
                innings,
                over,
                predictedBucket
            });

            await prediction.save({ session });

            savedPrediction = prediction;
        });

        return savedPrediction;

    } finally {
        await session.endSession();
    }
};


const settleOverPredictions = async (matchId, innings, over) => {
    // Fetch all deliveries from the completed over
    const balls = await Ball.find({
        matchId,
        innings,
        over
    });

    // Only settle a completed six-ball over
    if (balls.length !== 6) {
        throw new Error(
            "Cannot settle predictions: over is not complete."
        );
    }

    // Calculate total runs
    const actualRuns = balls.reduce(
        (total, ball) => total + ball.runs,
        0
    );

    // Determine actual bucket
    let actualBucket;

    if (actualRuns <= 5) {
        actualBucket = "0-5";
    } else if (actualRuns <= 10) {
        actualBucket = "6-10";
    } else {
        actualBucket = "11+";
    }

    const buckets = ["0-5", "6-10", "11+"];

    // Find pending predictions
    const predictions = await Prediction.find({
        matchId,
        innings,
        over,
        status: "pending"
    });

    let predictionsSettled = 0;

    for (const prediction of predictions) {
        const predictedIndex = buckets.indexOf(
            prediction.predictedBucket
        );

        const actualIndex = buckets.indexOf(actualBucket);

        let points = 0;

        if (predictedIndex === actualIndex) {
            points = 10;
        } else if (
            Math.abs(predictedIndex - actualIndex) === 1
        ) {
            points = 3;
        }

        // Atomic update: only one settlement can change
        // a prediction from pending to settled.
        const result = await Prediction.updateOne(
            {
                _id: prediction._id,
                status: "pending"
            },
            {
                $set: {
                    actualRuns,
                    points,
                    status: "settled"
                }
            }
        );

        if (result.modifiedCount === 1) {
            predictionsSettled++;
        }
    }

    console.log(
        `Predictions settled: ${matchId}, innings ${innings}, ` +
        `over ${over}, runs ${actualRuns}`
    );

    return {
        actualRuns,
        actualBucket,
        predictionsSettled
    };
};

module.exports = {
    createPrediction,
    settleOverPredictions
};