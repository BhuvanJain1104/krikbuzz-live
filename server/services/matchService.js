
const mongoose = require("mongoose");
const Match = require("../models/Match");
const Ball = require("../models/Ball");
const { broadcastBall } = require("../socket/socketManager");

// Retrieve match
const getMatchById = async (matchId) => {
    const match = await Match.findOne({ matchId });

    if (!match) {
        throw new Error("Match not found");
    }

    return match;
};

// Save a new ball event and update scoreboard
const addBallEvent = async (matchId, ballData) => {
    const session = await mongoose.startSession();

    try {
        let savedBall;

        await session.withTransaction(async () => {
            // Atomically increment match sequence
            const match = await Match.findOneAndUpdate(
                { matchId },
                { $inc: { lastSeq: 1 } },
                {
                    returnDocument: "after",
                    session
                }
            );

            if (!match) {
                throw new Error("Match not found");
            }

            // Create ball event
            const ball = new Ball({
                ...ballData,
                matchId,
                seq: match.lastSeq
            });

            await ball.save({ session });

            // Calculate total runs scored on this delivery
            const totalRuns = ball.runs;

            // Determine whether delivery is legal
            const isLegalBall =
                ball.extraType !== "wide" &&
                ball.extraType !== "no-ball";

            // Select the correct innings score
            const inningsIndex = ball.innings - 1;

            if (inningsIndex < 0 || inningsIndex > 1) {
                throw new Error("Invalid innings number");
            }

            const score = match.innings[inningsIndex];

            // Update scoreboard
            score.runs += totalRuns;

            if (ball.isWicket) {
                score.wickets += 1;
            }

            if (isLegalBall) {
                score.legalBalls += 1;
            }

            score.extras += ball.extras || 0;

            // Save updated innings score
            match.markModified("innings");
            await match.save({ session });

            savedBall = ball;
        });

        // Broadcast only after successful transaction
        broadcastBall(savedBall);

        return savedBall;

    } finally {
        await session.endSession();
    }
};

module.exports = {
    getMatchById,
    addBallEvent
};
