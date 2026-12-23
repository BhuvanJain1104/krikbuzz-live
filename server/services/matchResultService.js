
const getMatchResult = ({
    team1Name,
    team2Name,
    firstInningsRuns,
    secondInningsRuns,
    secondInningsWickets,
    inningsEnded
}) => {
    const target = firstInningsRuns + 1;

    // Chasing team reaches the target
    if (secondInningsRuns >= target) {
        const wicketsRemaining = 10 - secondInningsWickets;

        return {
            winner: team2Name,
            message: `${team2Name} won by ${wicketsRemaining} wickets.`
        };
    }

    // Match is not finished yet
    if (!inningsEnded) {
        return null;
    }

    // First team wins
    if (secondInningsRuns < firstInningsRuns) {
        const runDifference = firstInningsRuns - secondInningsRuns;

        return {
            winner: team1Name,
            message: `${team1Name} won by ${runDifference} runs.`
        };
    }

    // Scores are equal
    return {
        winner: null,
        message: "Match tied."
    };
};

module.exports = { getMatchResult };
