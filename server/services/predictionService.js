
const Match = require("../models/Match");
const Ball = require("../models/Ball");
const Prediction = require("../models/Prediction");

// Submit a prediction for the upcoming over
const createPrediction = async (userId, matchId, predictedBucket) => {
    const allowedBuckets = ["0-5", "6-10", "11+"];

    if (!allowedBuckets.includes(predictedBucket)) {
        throw new Error("Invalid prediction bucket.");
    }

    const match = await Match.findOne({ matchId });

    if (!match) {
        throw new Error("Match not found.");
    }

    if (match.status !== "live") {
        throw new Error("Predictions are only allowed for live matches.");
    }

    const innings = match.currentInnings;
    const inningsScore = match.innings[innings - 1];

    if (
        inningsScore.wickets >= 10 ||
        inningsScore.legalBalls >= 120
    ) {
        throw new Error("The current innings has ended.");
    }

    // Calculate the upcoming over (zero-based)
    const over = Math.floor(inningsScore.legalBalls / 6);

    // Reject predictions if the over has already started
    const existingBall = await Ball.findOne({
        matchId,
        innings,
        over
    });

    if (existingBall) {
        throw new Error("Predictions for this over are locked.");
    }

    const prediction = await Prediction.create({
        matchId,
        userId,
        innings,
        over,
        predictedBucket
    });

    return prediction;
};

const settleOverPredictions = async (matchId, innings, over) => {
    // Fetch all deliveries from the completed over
    const balls = await Ball.find({
        matchId,
        innings,
        over
    });

    // Calculate total runs scored in the over
    const actualRuns = balls.reduce(
        (total, ball) => total + ball.runs,
        0
    );

    // Determine the actual runs bucket
    let actualBucket;

    if (actualRuns <= 5) {
        actualBucket = "0-5";
    } else if (actualRuns <= 10) {
        actualBucket = "6-10";
    } else {
        actualBucket = "11+";
    }

    // Award points to pending predictions
    const predictions = await Prediction.find({
        matchId,
        innings,
        over,
        status: "pending"
    });

    for (const prediction of predictions) {
        let points = 0;

        if (prediction.predictedBucket === actualBucket) {
            points = 10;
        } else {
            const buckets = ["0-5", "6-10", "11+"];

            const predictedIndex = buckets.indexOf(
                prediction.predictedBucket
            );

            const actualIndex = buckets.indexOf(actualBucket);

            if (Math.abs(predictedIndex - actualIndex) === 1) {
                points = 3;
            }
        }

        prediction.actualRuns = actualRuns;
        prediction.points = points;
        prediction.status = "settled";

        await prediction.save();
    }

    console.log(
        `Predictions settled: ${matchId}, innings ${innings}, over ${over}, runs ${actualRuns}`
    );

    return {
        actualRuns,
        actualBucket,
        predictionsSettled: predictions.length
    };
};
module.exports = {
    createPrediction,
    settleOverPredictions
};