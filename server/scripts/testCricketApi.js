
const path = require("path");
require("dotenv").config({
    path: path.resolve(__dirname, "../.env")
});

const testCricketApi = async () => {
    try {
        const apiKey = process.env.CRICKET_API_KEY;

        if (!apiKey) {
            throw new Error("CRICKET_API_KEY is missing from server/.env");
        }

        const url = new URL("https://api.cricapi.com/v1/cricScore");
        url.searchParams.set("apikey", apiKey);

        const response = await fetch(url);
        const result = await response.json();

        if (!response.ok || result.status !== "success") {
            throw new Error(
                result.reason || result.message || "Cricket API request failed"
            );
        }

        const matches = result.data || [];

        console.log("\nCRICKET API CONNECTED SUCCESSFULLY!");
        console.log("Total matches returned:", matches.length);

        console.log("\nAPI quota information:");
        console.log(result.info || "Not provided");

        console.log("\nFIRST MATCH RAW DATA:");
        console.log(JSON.stringify(matches[0], null, 2));

        matches.slice(0, 5).forEach((match, index) => {
            console.log(`\n${index + 1}. ${match.name}`);
            console.log("Status:", match.status);
            console.log("Teams:", match.teams?.join(" vs "));
            console.log("Match ID:", match.id);
            console.log("Score:", match.score || "Not available");
        });

    } catch (error) {
        console.error("\nCRICKET API TEST FAILED:");
        console.error(error.message);
        process.exitCode = 1;
    }
};

testCricketApi();
