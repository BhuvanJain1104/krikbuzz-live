
const Player = require("../models/Player");

const shuffle = (items) => {
    const result = [...items];

    for (let i = result.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [result[i], result[j]] = [result[j], result[i]];
    }

    return result;
};

const BOWLING_CATEGORIES = {
    spinner: [
        "Right-arm leg-break",
        "Right-arm off-break",
        "Slow left-arm orthodox"
    ],

    fastPacer: [
        "Right-arm fast",
        "Left-arm fast"
    ],

    mediumPacer: [
        "Right-arm medium",
        "Left-arm medium"
    ]
};

const selectPlayingXI = async (teamId, format) => {
    if (!["ODI", "T20"].includes(format)) {
        throw new Error("Invalid match format.");
    }

    const players = await Player.find({
        teamId,
        isActive: true,
        formats: format
    }).lean();

    if (players.length < 11) {
        throw new Error(
            `At least 11 active ${format} players are required.`
        );
    }

    const wicketkeepers = shuffle(
        players.filter(player => player.role === "wicketkeeper")
    );

    const batters = shuffle(
        players.filter(player => player.role === "batter")
    );

    const allRounders = shuffle(
        players.filter(player => player.role === "all-rounder")
    );

    const spinners = shuffle(
        players.filter(player =>
            player.role === "bowler" &&
            BOWLING_CATEGORIES.spinner.includes(player.bowlingStyle)
        )
    );

    const fastPacers = shuffle(
        players.filter(player =>
            player.role === "bowler" &&
            BOWLING_CATEGORIES.fastPacer.includes(player.bowlingStyle)
        )
    );

    const mediumPacers = shuffle(
        players.filter(player =>
            player.role === "bowler" &&
            BOWLING_CATEGORIES.mediumPacer.includes(player.bowlingStyle)
        )
    );

    const selected = [];

    const addPlayers = (list, count, category) => {
        if (list.length < count) {
            throw new Error(
                `Not enough ${category} available for ${format} Playing XI. Required: ${count}, available: ${list.length}.`
            );
        }

        for (const player of list) {
            if (count <= 0) break;

            const alreadySelected = selected.some(
                item => item._id.toString() === player._id.toString()
            );

            if (!alreadySelected) {
                selected.push(player);
                count--;
            }
        }

        if (count > 0) {
            throw new Error(
                `Unable to select the required number of ${category}.`
            );
        }
    };

    // Balanced Playing XI.
    addPlayers(wicketkeepers, 1, "wicketkeepers");
    addPlayers(batters, 4, "specialist batters");
    addPlayers(allRounders, 2, "all-rounders");
    addPlayers(spinners, 2, "spinners");
    addPlayers(fastPacers, 1, "fast pacers");
    addPlayers(mediumPacers, 1, "medium pacers");

    if (selected.length !== 11) {
        throw new Error(
            `Invalid Playing XI. Expected 11 players, got ${selected.length}.`
        );
    }

    if (!selected.some(player => player.role === "wicketkeeper")) {
        throw new Error("A wicketkeeper-batter is required.");
    }

    return selected.map(player => ({
        playerId: player._id,
        name: player.name,
        role: player.role,
        battingStyle: player.battingStyle,
        bowlingStyle: player.bowlingStyle
    }));
};

module.exports = { selectPlayingXI };
