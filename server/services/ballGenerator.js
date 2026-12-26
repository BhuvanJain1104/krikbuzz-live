
const Ball = require("../models/Ball");
const Match = require("../models/Match");
const { addBallEvent } = require("./matchService");
const { getMatchResult } = require("./matchResultService");
const { settleOverPredictions } = require("./predictionService");

let generatorInterval = null;
let isGenerating = false;

const DEFAULT_MATCH_ID = "prediction-test-01";
const INTERVAL_MS = 3000;
const MAX_OVERS = 20;
const MAX_WICKETS = 10;

// Generate one cricket ball event
const generateNextBall = async (matchId = DEFAULT_MATCH_ID) => {
    const match = await Match.findOne({ matchId });

    if (!match) {
        throw new Error(`Match not found: ${matchId}`);
    }

    if (match.status !== "live") {
        console.log(`Match ${matchId} is not live.`);

        if (matchId === DEFAULT_MATCH_ID) {
            stopBallGenerator();
        }

        return null;
    }

    const inningsNumber = match.currentInnings;
    const inningsScore = match.innings[inningsNumber - 1];

    // Check whether the innings has already ended
    if (
        inningsScore.wickets >= MAX_WICKETS ||
        inningsScore.legalBalls >= MAX_OVERS * 6
    ) {
        await completeCurrentInnings(match, matchId);
        return null;
    }

    // Find the latest delivery in the current innings
    const latestBall = await Ball.findOne({
        matchId,
        innings: inningsNumber
    }).sort({ seq: -1 });

    let over = 0;
    let ball = 1;

    if (latestBall) {
        if (latestBall.ball >= 6) {
            over = latestBall.over + 1;
            ball = 1;
        } else {
            over = latestBall.over;
            ball = latestBall.ball + 1;
        }
    }

    // Generate random delivery
    const possibleRuns = [0, 1, 2, 3, 4, 6];

    const runs =
        possibleRuns[Math.floor(Math.random() * possibleRuns.length)];

    const isWicket =
        inningsScore.wickets < MAX_WICKETS &&
        Math.random() < 0.05;

    const commentary = isWicket
        ? "OUT! The batsman has lost his wicket."
        : runs === 0
            ? "Dot ball. No runs scored."
            : runs === 4
                ? "FOUR! Beautiful shot."
                : runs === 6
                    ? "SIX! What a hit!"
                    : `${runs} run(s) taken.`;

    // Save the ball event
    const savedBall = await addBallEvent(matchId, {
        innings: inningsNumber,
        over,
        ball,
        runs,
        batsmanRuns: runs,
        extras: 0,
        isWicket,
        commentary
    });

    // Log ball generation immediately after saving
    console.log(
        `Ball generated | Match: ${matchId} | ` +
        `Innings: ${inningsNumber} | ` +
        `Seq: ${savedBall.seq} | Over: ${over}.${ball} | ` +
        `Runs: ${runs} | Wicket: ${isWicket}`
    );

    // Settle predictions after the sixth ball is saved
    if (savedBall.ball === 6) {
        const settlement = await settleOverPredictions(
            matchId,
            inningsNumber,
            over
        );

        console.log("Prediction settlement:", settlement);
    }

    // Read updated scoreboard
    const updatedMatch = await Match.findOne({ matchId });

    const updatedScore =
        updatedMatch.innings[inningsNumber - 1];

    // Check second-innings result
    if (inningsNumber === 2) {
        const inningsEnded =
            updatedScore.wickets >= MAX_WICKETS ||
            updatedScore.legalBalls >= MAX_OVERS * 6;

        const result = getMatchResult({
            team1Name: updatedMatch.team1.name,
            team2Name: updatedMatch.team2.name,
            firstInningsRuns: updatedMatch.innings[0].runs,
            secondInningsRuns: updatedScore.runs,
            secondInningsWickets: updatedScore.wickets,
            inningsEnded
        });

        if (result) {
            updatedMatch.status = "completed";
            updatedMatch.result = result;

            await updatedMatch.save();

            console.log(
                `MATCH COMPLETED! ${result.message}`
            );

            if (matchId === DEFAULT_MATCH_ID) {
                stopBallGenerator();
            }

            return savedBall;
        }
    }

    // Check whether the current innings has ended
    if (
        updatedScore.wickets >= MAX_WICKETS ||
        updatedScore.legalBalls >= MAX_OVERS * 6
    ) {
        await completeCurrentInnings(updatedMatch, matchId);
    }

    return savedBall;
};

// Complete an innings and determine the result
const completeCurrentInnings = async (
    match,
    matchId = DEFAULT_MATCH_ID
) => {
    if (match.currentInnings === 1) {
        match.currentInnings = 2;

        console.log(
            `First innings completed for ${matchId}. ` +
            "Second innings starting!"
        );
    } else {
        const secondInnings = match.innings[1];

        const result = getMatchResult({
            team1Name: match.team1.name,
            team2Name: match.team2.name,
            firstInningsRuns: match.innings[0].runs,
            secondInningsRuns: secondInnings.runs,
            secondInningsWickets: secondInnings.wickets,
            inningsEnded: true
        });

        match.status = "completed";
        match.result = result;

        console.log(
            `MATCH COMPLETED! ${result.message}`
        );
    }

    await match.save();

    if (
        match.status === "completed" &&
        matchId === DEFAULT_MATCH_ID
    ) {
        stopBallGenerator();
    }
};

// Start automatic generation
const startBallGenerator = () => {
    if (generatorInterval) {
        console.log("Ball generator is already running.");
        return;
    }

    console.log("Automatic ball generation started!");

    generatorInterval = setInterval(async () => {
        if (isGenerating) return;

        isGenerating = true;

        try {
            await generateNextBall(DEFAULT_MATCH_ID);
        } catch (error) {
            console.error(
                "Ball generation failed:",
                error.message
            );
        } finally {
            isGenerating = false;
        }
    }, INTERVAL_MS);
};

// Stop automatic generation
const stopBallGenerator = () => {
    if (generatorInterval) {
        clearInterval(generatorInterval);
        generatorInterval = null;

        console.log("Ball generator stopped.");
    }
};

module.exports = {
    generateNextBall,
    startBallGenerator,
    stopBallGenerator
};
