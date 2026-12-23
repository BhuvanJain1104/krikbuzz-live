
const { getMatchResult } = require("../services/matchResultService");

const testCases = [
    {
        name: "Australia wins by reaching target",
        input: {
            team1Name: "India",
            team2Name: "Australia",
            firstInningsRuns: 150,
            secondInningsRuns: 151,
            secondInningsWickets: 3,
            inningsEnded: false
        },
        expected: "Australia won by 7 wickets."
    },
    {
        name: "India wins by runs",
        input: {
            team1Name: "India",
            team2Name: "Australia",
            firstInningsRuns: 150,
            secondInningsRuns: 120,
            secondInningsWickets: 10,
            inningsEnded: true
        },
        expected: "India won by 30 runs."
    },
    {
        name: "Match tied",
        input: {
            team1Name: "India",
            team2Name: "Australia",
            firstInningsRuns: 150,
            secondInningsRuns: 150,
            secondInningsWickets: 10,
            inningsEnded: true
        },
        expected: "Match tied."
    },
    {
        name: "Match is still in progress",
        input: {
            team1Name: "India",
            team2Name: "Australia",
            firstInningsRuns: 150,
            secondInningsRuns: 100,
            secondInningsWickets: 3,
            inningsEnded: false
        },
        expected: null
    }
];

let passed = 0;

for (const test of testCases) {
    const result = getMatchResult(test.input);

    const actual = result ? result.message : null;
    const success = actual === test.expected;

    console.log(
        `${success ? "PASS" : "FAIL"}: ${test.name}`
    );

    if (!success) {
        console.log("Expected:", test.expected);
        console.log("Actual:", actual);
    } else {
        passed++;
    }
}

console.log(`\nResults: ${passed}/${testCases.length} tests passed.`);

if (passed !== testCases.length) {
    process.exitCode = 1;
}
