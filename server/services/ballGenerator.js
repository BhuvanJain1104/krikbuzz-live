
const Match = require("../models/Match");
const Ball = require("../models/Ball");

const { addBallEvent } = require("./matchService");
const { getMatchResult } = require("./matchResultService");
const { settleOverPredictions } = require("./predictionService");
const { generateAICommentary } = require("./aiCommentaryService");
const {
    broadcastCommentaryUpdate
} = require("../socket/socketManager");

const INTERVAL_MS = 3000;
const MAX_WICKETS = 10;

let generatorInterval = null;
let activeMatchId = null;
let isGenerating = false;

const randomItem = items =>
    items[Math.floor(Math.random() * items.length)];

const randomRuns = () =>
    randomItem([0, 0, 0, 1, 1, 1, 2, 2, 3, 4, 4, 6]);

const getMaxOvers = (format) => {
    const formatOvers = {
        T20: 20,
        ODI: 50
    };

    const maxOvers = formatOvers[format];

    if (!maxOvers) {
        throw new Error(`Unsupported match format: ${format}`);
    }

    return maxOvers;
};
const getBowlingPlayers = (match, innings) => {
    const bowlingXI = innings === 1
        ? match.playingXI.team2
        : match.playingXI.team1;

    return bowlingXI.filter(player =>
        ["bowler", "all-rounder"].includes(player.role) &&
        player.playerId &&
        player.bowlingStyle
    );
};


const getMaxOversPerBowler = (format) => {
    const limits = {
        T20: 4,
        ODI: 10
    };

    const limit = limits[format];

    if (!limit) {
        throw new Error(`Unsupported match format: ${format}`);
    }

    return limit;
};

const chooseBowler = async (match, innings, overIndex) => {
    const available = getBowlingPlayers(match, innings);

    if (!available.length) {
        throw new Error("No eligible bowlers found in the selected XI.");
    }

    const maxOversPerBowler = getMaxOversPerBowler(match.format);
    const maxLegalBalls = maxOversPerBowler * 6;

    // If this over has already started, retain its original bowler.
    // This also handles wides and no-balls correctly.
    const existingDelivery = await Ball.findOne({
        matchId: match.matchId,
        innings,
        over: overIndex
    }).sort({ seq: -1 });

    if (existingDelivery) {
        return existingDelivery.bowlerId;
    }

    // Count each bowler's legal deliveries in this innings.
    const eligible = [];

    for (const player of available) {
        const legalBallsBowled = await Ball.countDocuments({
            matchId: match.matchId,
            innings,
            bowlerId: player.playerId,
            extraType: { $nin: ["wide", "no-ball"] }
        });

        if (legalBallsBowled < maxLegalBalls) {
            eligible.push(player);
        }
    }

    if (!eligible.length) {
        throw new Error(
            `No bowler has remaining overs in ${match.format}.`
        );
    }

    // Avoid bowling consecutive overs with the same bowler.
    const previousOver = overIndex > 0
        ? await Ball.findOne({
            matchId: match.matchId,
            innings,
            over: overIndex - 1
        }).sort({ seq: -1 })
        : null;

    const previousBowlerId = previousOver?.bowlerId?.toString();

    const alternatives = eligible.filter(
        player =>
            player.playerId.toString() !== previousBowlerId
    );

    if (!alternatives.length) {
        throw new Error(
            "No eligible alternative bowler available for this over."
        );
    }

    return randomItem(alternatives).playerId;
};


const getWicketType = () => randomItem([
    "bowled",
    "caught",
    "lbw",
    "run-out",
    "stumped",
    "hit-wicket",
    "caught-and-bowled"
]);

const generateDelivery = freeHitPending => {
    const chance = Math.random();

    if (chance < 0.045) {
        return {
            runs: 1,
            batsmanRuns: 0,
            extras: 1,
            extraType: "wide",
            isLegalBall: false,
            isWicket: false,
            wicketType: null
        };
    }

    if (chance < 0.065) {
        const batsmanRuns = randomItem([0, 0, 1, 2, 4, 6]);

        return {
            runs: batsmanRuns + 1,
            batsmanRuns,
            extras: 1,
            extraType: "no-ball",
            isLegalBall: false,
            isWicket: false,
            wicketType: null
        };
    }

    if (chance < 0.085) {
        const extras = randomItem([1, 1, 2, 3]);

        return {
            runs: extras,
            batsmanRuns: 0,
            extras,
            extraType: "bye",
            isLegalBall: true,
            isWicket: false,
            wicketType: null
        };
    }

    if (chance < 0.105) {
        const extras = randomItem([1, 1, 2, 3]);

        return {
            runs: extras,
            batsmanRuns: 0,
            extras,
            extraType: "leg-bye",
            isLegalBall: true,
            isWicket: false,
            wicketType: null
        };
    }

    const isWicket = !freeHitPending && Math.random() < 0.055;

    if (isWicket) {
        return {
            runs: 0,
            batsmanRuns: 0,
            extras: 0,
            extraType: null,
            isLegalBall: true,
            isWicket: true,
            wicketType: getWicketType()
        };
    }

    const batsmanRuns = randomRuns();

    return {
        runs: batsmanRuns,
        batsmanRuns,
        extras: 0,
        extraType: null,
        isLegalBall: true,
        isWicket: false,
        wicketType: null
    };
};

const getPlayerName = (match, playerId) => {
    if (!playerId) return "Unknown player";

    const players = [
        ...(match.playingXI?.team1 || []),
        ...(match.playingXI?.team2 || [])
    ];

    const player = players.find(
        item => item.playerId?.toString() === playerId.toString()
    );

    return player?.name || "Unknown player";
};

const createFallbackCommentary = ({
    strikerName,
    bowlerName,
    delivery
}) => {
    if (delivery.isWicket) {
        return `WICKET! ${strikerName} is dismissed by ${bowlerName}.`;
    }

    if (delivery.extraType === "wide") {
        return `Wide from ${bowlerName}.`;
    }

    if (delivery.extraType === "no-ball") {
        return `No-ball from ${bowlerName}. Free hit coming up.`;
    }

    if (delivery.extraType === "bye") {
        return `${delivery.extras} bye(s) taken.`;
    }

    if (delivery.extraType === "leg-bye") {
        return `${delivery.extras} leg-bye(s) taken.`;
    }

    if (delivery.batsmanRuns === 6) {
        return `SIX! ${strikerName} clears the boundary.`;
    }

    if (delivery.batsmanRuns === 4) {
        return `FOUR! ${strikerName} finds the boundary.`;
    }

    return `${strikerName} scores ${delivery.batsmanRuns} run(s) off ${bowlerName}.`;
};

const updateCommentary = async (savedBall, match) => {
    const strikerName = getPlayerName(match, savedBall.strikerId);
    const bowlerName = getPlayerName(match, savedBall.bowlerId);

    const commentary = await generateAICommentary({
        team1Name: match.team1.name,
        team2Name: match.team2.name,
        innings: savedBall.innings,
        over: savedBall.over,
        ball: savedBall.ball,
        runs: savedBall.runs,
        batsmanRuns: savedBall.batsmanRuns,
        extras: savedBall.extras,
        extraType: savedBall.extraType,
        isWicket: savedBall.isWicket,
        wicketType: savedBall.wicketType,
        strikerName,
        bowlerName,
        totalRuns: match.innings[savedBall.innings - 1].runs,
        totalWickets: match.innings[savedBall.innings - 1].wickets,
        legalBalls: match.innings[savedBall.innings - 1].legalBalls
    });

    const finalCommentary = commentary || createFallbackCommentary({
        strikerName,
        bowlerName,
        delivery: savedBall
    });

    await Ball.updateOne(
        { matchId: savedBall.matchId, seq: savedBall.seq },
        { $set: { commentary: finalCommentary } }
    );

    broadcastCommentaryUpdate(
        savedBall.matchId,
        savedBall.seq,
        finalCommentary
    );
};

const completeInnings = async match => {
    if (match.currentInnings === 1) {
        await Match.updateOne(
            { matchId: match.matchId, currentInnings: 1 },
            { $set: { currentInnings: 2 } }
        );

        return;
    }

    const result = getMatchResult({
        team1Name: match.team1.name,
        team2Name: match.team2.name,
        firstInningsRuns: match.innings[0].runs,
        secondInningsRuns: match.innings[1].runs,
        secondInningsWickets: match.innings[1].wickets,
        inningsEnded: true
    });

    await Match.updateOne(
        { matchId: match.matchId },
        {
            $set: {
                status: "completed",
                result: {
                    winner: result?.winner || null,
                    message: result?.message || "Match tied."
                }
            }
        }
    );

    stopBallGenerator();
};

const generateNextBall = async matchId => {
    if (isGenerating) return;

    isGenerating = true;

    try {
        const match = await Match.findOne({ matchId });

        if (!match || match.status !== "live") {
            stopBallGenerator();
            return;
        }

        const inningsNumber = match.currentInnings;
        const inningsIndex = inningsNumber - 1;
        const score = match.innings[inningsIndex];
        const maxOvers = getMaxOvers(match.format);

        const inningsEnded =
            score.wickets >= MAX_WICKETS ||
            score.legalBalls >= maxOvers * 6 ||
            (
                inningsNumber === 2 &&
                score.runs > match.innings[0].runs
            );

        if (inningsEnded) {
            await completeInnings(match);
            return;
        }

        const state = match.playerState[inningsIndex];

        if (!state?.striker || !state?.nonStriker) {
            throw new Error(
                `Missing active batters for innings ${inningsNumber}.`
            );
        }

        const over = Math.floor(score.legalBalls / 6);
        const ballNumber =
            await Ball.countDocuments({
                matchId,
                innings: inningsNumber,
                over
            }) + 1;

        const strikerId = state.striker;
        const bowlerId = await chooseBowler(
            match,
            inningsNumber,
            over
        );

        const delivery = generateDelivery(
            Boolean(state.freeHitPending)
        );

        const savedBall = await addBallEvent(matchId, {
            innings: inningsNumber,
            over,
            ball: ballNumber,
            strikerId,
            bowlerId,
            ...delivery,
            playerOutId: delivery.isWicket ? strikerId : null,
            commentary: "Delivery completed."
        });

        if (
            delivery.isLegalBall &&
            (score.legalBalls + 1) % 6 === 0
        ) {
            await settleOverPredictions(
                matchId,
                inningsNumber,
                over
            );
        }

        const updatedMatch = await Match.findOne({ matchId });

        if (updatedMatch) {
            updateCommentary(savedBall, updatedMatch).catch(error => {
                console.error("Commentary update failed:", error.message);
            });

            const updatedScore = updatedMatch.innings[inningsIndex];

            const overFinished =
                updatedScore.legalBalls >= maxOvers * 6;

            const allOut = updatedScore.wickets >= MAX_WICKETS;

            const chaseFinished =
                inningsNumber === 2 &&
                updatedScore.runs > updatedMatch.innings[0].runs;

            if (overFinished || allOut || chaseFinished) {
                await completeInnings(updatedMatch);
            }
        }
    } catch (error) {
        console.error("Ball generation error:", error.message);
    } finally {
        isGenerating = false;
    }
};

const startBallGenerator = matchId => {
    if (generatorInterval) return;

    activeMatchId = matchId;

    console.log(`Starting cricket simulation for ${matchId}`);

    generatorInterval = setInterval(() => {
        generateNextBall(activeMatchId);
    }, INTERVAL_MS);
};

const stopBallGenerator = () => {
    if (generatorInterval) {
        clearInterval(generatorInterval);
        generatorInterval = null;
    }

    activeMatchId = null;
    isGenerating = false;
};

module.exports = {
    startBallGenerator,
    stopBallGenerator,
    generateNextBall
};
