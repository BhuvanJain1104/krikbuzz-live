const mongoose = require("mongoose");
const Match = require("../models/Match");
const Ball = require("../models/Ball");
const { broadcastBall } = require("../socket/socketManager");

const getMatchById = async (matchId) => {
    const match = await Match.findOne({ matchId });

    if (!match) {
        throw new Error("Match not found.");
    }

    return match;
};

const isLegalDelivery = (ball) =>
    ball.extraType !== "wide" &&
    ball.extraType !== "no-ball";

const getCompletedRuns = (ball) => {
    if (ball.extraType === "wide") {
        return Math.max(0, ball.extras - 1);
    }

    if (ball.extraType === "bye" || ball.extraType === "leg-bye") {
        return ball.extras || 0;
    }

    return ball.batsmanRuns || 0;
};

const addBallEvent = async (matchId, ballData) => {
    const session = await mongoose.startSession();

    try {
        let savedBall;

        await session.withTransaction(async () => {
            const match = await Match.findOneAndUpdate(
                { matchId },
                { $inc: { lastSeq: 1 } },
                {
                    returnDocument: "after",
                    session
                }
            );

            if (!match) {
                throw new Error("Match not found.");
            }

            const inningsIndex = ballData.innings - 1;

            if (inningsIndex < 0 || inningsIndex > 1) {
                throw new Error("Invalid innings.");
            }

            const score = match.innings[inningsIndex];
            const state = match.playerState[inningsIndex];

            if (!state) {
                throw new Error("Player state not found.");
            }

            const legal = isLegalDelivery(ballData);

            const ball = new Ball({
                ...ballData,
                matchId,
                seq: match.lastSeq,
                isLegalBall: legal
            });

            await ball.save({ session });

            // Update innings score.
            score.runs += ball.runs;
            score.wickets += ball.isWicket ? 1 : 0;
            score.extras += ball.extras || 0;

            if (legal) {
                score.legalBalls += 1;
            }

            // Rotate batters according to completed runs.
            const completedRuns = getCompletedRuns(ball);

            if (completedRuns % 2 === 1) {
                const previousStriker = state.striker;
                state.striker = state.nonStriker;
                state.nonStriker = previousStriker;
            }

            // Record dismissed batter and select the next batter.
            if (ball.isWicket && ball.playerOutId) {
                const dismissedId = ball.playerOutId.toString();

                if (!state.dismissedPlayers) {
                    state.dismissedPlayers = [];
                }

                const alreadyDismissed = state.dismissedPlayers.some(
                    id => id.toString() === dismissedId
                );

                if (!alreadyDismissed) {
                    state.dismissedPlayers.push(ball.playerOutId);
                }

                if (state.striker?.toString() === dismissedId) {
                    state.striker = null;
                } else if (
                    state.nonStriker?.toString() === dismissedId
                ) {
                    state.nonStriker = null;
                }

                const nextBatter = state.battingOrder.find(id => {
                    const playerId = id.toString();

                    const dismissed = state.dismissedPlayers.some(
                        dismissedPlayer =>
                            dismissedPlayer.toString() === playerId
                    );

                    const alreadyAtCrease =
                        state.striker?.toString() === playerId ||
                        state.nonStriker?.toString() === playerId;

                    return !dismissed && !alreadyAtCrease;
                });

                if (state.striker === null) {
                    state.striker = nextBatter || null;
                } else if (state.nonStriker === null) {
                    state.nonStriker = nextBatter || null;
                }
            }

            // A no-ball creates a free hit.
            // A wide does not consume an existing free hit.
            if (ball.extraType === "no-ball") {
                state.freeHitPending = true;
            } else if (legal) {
                state.freeHitPending = false;
            }

            // Swap ends after six legal deliveries.
            if (legal && score.legalBalls % 6 === 0) {
                const previousStriker = state.striker;
                state.striker = state.nonStriker;
                state.nonStriker = previousStriker;
            }

            state.currentBowler = ball.bowlerId || state.currentBowler;
            state.currentBowlerOver = ball.over;

            match.markModified("innings");
            match.markModified("playerState");

            await match.save({ session });

            savedBall = ball;
        });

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