const Match = require("../models/Match");
const Ball = require("../models/Ball");
const Prediction = require("../models/Prediction");

const ALLOWED_BUCKETS = ["0-5", "6-10", "11+"];

const getMaxOvers = (format) =>
    format === "ODI" ? 50 : 20;

// Submit a prediction for the upcoming over.
const createPrediction = async (userId, matchId, predictedBucket) => {
    if (!ALLOWED_BUCKETS.includes(predictedBucket)) {
        throw new Error("Invalid prediction bucket.");
    }

    const session = await Match.startSession();

    try {
        let savedPrediction;

        await session.withTransaction(async () => {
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
            const maxOvers = getMaxOvers(match.format);

            if (
                inningsScore.wickets >= 10 ||
                inningsScore.legalBalls >= maxOvers * 6
            ) {
                throw new Error("The current innings has ended.");
            }

            const over = Math.floor(inningsScore.legalBalls / 6);

            // Ensure prediction and ball-generation transactions
            // conflict if the match state changes simultaneously.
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

            // Predictions close as soon as the first delivery starts.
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

// Settle predictions after six legal deliveries.
const settleOverPredictions = async (matchId, innings, over) => {
    const balls = await Ball.find({
        matchId,
        innings,
        over
    }).sort({ seq: 1 });

    const legalDeliveries = balls.filter(
        ball =>
            ball.isLegalBall !== false &&
            ball.extraType !== "wide" &&
            ball.extraType !== "no-ball"
    );

    if (legalDeliveries.length !== 6) {
        throw new Error(
            `Cannot settle predictions: over has ${legalDeliveries.length} legal deliveries.`
        );
    }

    // Include runs from all deliveries, including wides and no-balls.
    const actualRuns = balls.reduce(
        (total, ball) => total + ball.runs,
        0
    );

    let actualBucket;

    if (actualRuns <= 5) {
        actualBucket = "0-5";
    } else if (actualRuns <= 10) {
        actualBucket = "6-10";
    } else {
        actualBucket = "11+";
    }

    const predictions = await Prediction.find({
        matchId,
        innings,
        over,
        status: "pending"
    });

    let predictionsSettled = 0;

    for (const prediction of predictions) {
        const predictedIndex = ALLOWED_BUCKETS.indexOf(
            prediction.predictedBucket
        );

        const actualIndex = ALLOWED_BUCKETS.indexOf(actualBucket);

        let points = 0;

        if (predictedIndex === actualIndex) {
            points = 10;
        } else if (
            Math.abs(predictedIndex - actualIndex) === 1
        ) {
            points = 3;
        }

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