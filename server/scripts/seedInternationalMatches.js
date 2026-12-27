
const dns = require("node:dns");
dns.setServers(["8.8.8.8", "8.8.4.4"]);

const mongoose = require("mongoose");
const path = require("path");

require("dotenv").config({
    path: path.resolve(__dirname, "../.env")
});


const Match = require("../models/Match");

const internationalMatches = [
    // Upcoming men's international fixtures.
    {
        matchId: "intl-ind-zim-odi-2027-01-03",
        team1: { name: "India", shortName: "IND" },
        team2: { name: "Zimbabwe", shortName: "ZIM" },
        format: "ODI",
        formatLabel: "ODI",
        status: "upcoming",
        matchDate: new Date("2027-01-03T08:00:00Z"),
        series: "India vs Zimbabwe",
        venue: "India",
        isHistorical: true
    },
    {
        matchId: "intl-ind-zim-odi-2027-01-06",
        team1: { name: "India", shortName: "IND" },
        team2: { name: "Zimbabwe", shortName: "ZIM" },
        format: "ODI",
        formatLabel: "ODI",
        status: "upcoming",
        matchDate: new Date("2027-01-06T08:00:00Z"),
        series: "India vs Zimbabwe",
        venue: "India",
        isHistorical: true
    },
    {
        matchId: "intl-ind-zim-odi-2027-01-09",
        team1: { name: "India", shortName: "IND" },
        team2: { name: "Zimbabwe", shortName: "ZIM" },
        format: "ODI",
        formatLabel: "ODI",
        status: "upcoming",
        matchDate: new Date("2027-01-09T08:00:00Z"),
        series: "India vs Zimbabwe",
        venue: "India",
        isHistorical: true
    },
    {
        matchId: "intl-sa-eng-odi-2027-01-10",
        team1: { name: "South Africa", shortName: "SA" },
        team2: { name: "England", shortName: "ENG" },
        format: "ODI",
        formatLabel: "ODI",
        status: "upcoming",
        matchDate: new Date("2027-01-10T08:00:00Z"),
        series: "South Africa vs England",
        venue: "South Africa",
        isHistorical: true
    },
    {
        matchId: "intl-nz-sl-odi-2027-01-15",
        team1: { name: "New Zealand", shortName: "NZ" },
        team2: { name: "Sri Lanka", shortName: "SL" },
        format: "ODI",
        formatLabel: "ODI",
        status: "upcoming",
        matchDate: new Date("2027-01-15T01:00:00Z"),
        series: "New Zealand vs Sri Lanka",
        venue: "New Zealand",
        isHistorical: true
    },

    // Completed international T20I matches

    {
        matchId: "intl-ind-sl-t20i-2026-12-24",
        team1: { name: "India", shortName: "IND" },
        team2: { name: "Sri Lanka", shortName: "SL" },
        format: "T20",
        formatLabel: "T20I",
        status: "completed",
        matchDate: new Date("2026-12-24T00:00:00Z"),
        series: "Sri Lanka tour of India",
        venue: "India",
        isHistorical: true,
        innings: [
            { runs: 191, wickets: 8, legalBalls: 120 },
            { runs: 161, wickets: 7, legalBalls: 120 }
        ],
        result: {
            winner: "India",
            message: "India won by 30 runs."
        }
    },
    {
        matchId: "intl-sl-ind-t20i-2026-12-22",
        team1: { name: "Sri Lanka", shortName: "SL" },
        team2: { name: "India", shortName: "IND" },
        format: "T20",
        formatLabel: "T20I",
        status: "completed",
        matchDate: new Date("2026-12-22T00:00:00Z"),
        series: "Sri Lanka tour of India",
        venue: "India",
        isHistorical: true,
        innings: [
            { runs: 168, wickets: 8, legalBalls: 120 },
            { runs: 169, wickets: 5, legalBalls: 99 }
        ],
        result: {
            winner: "India",
            message: "India won by 5 wickets."
        }
    },
    {
        matchId: "intl-aus-eng-t20i-2026-12-02",
        team1: { name: "Australia", shortName: "AUS" },
        team2: { name: "England", shortName: "ENG" },
        format: "T20",
        formatLabel: "T20I",
        status: "completed",
        matchDate: new Date("2026-12-02T00:00:00Z"),
        series: "England tour of Australia",
        venue: "Australia",
        isHistorical: true,
        innings: [
            { runs: 164, wickets: 10, legalBalls: 118 },
            { runs: 131, wickets: 10, legalBalls: 116 }
        ],
        result: {
            winner: "Australia",
            message: "Australia won by 33 runs."
        }
    },
    {
        matchId: "intl-ban-sa-t20i-2026-12-10",
        team1: { name: "Bangladesh", shortName: "BAN" },
        team2: { name: "South Africa", shortName: "SA" },
        format: "T20",
        formatLabel: "T20I",
        status: "completed",
        matchDate: new Date("2026-12-10T00:00:00Z"),
        series: "Bangladesh tour of South Africa",
        venue: "South Africa",
        isHistorical: true,
        innings: [
            { runs: 208, wickets: 4, legalBalls: 120 },
            { runs: 214, wickets: 3, legalBalls: 117 }
        ],
        result: {
            winner: "South Africa",
            message: "South Africa won by 7 wickets."
        }
    },
    {
        matchId: "intl-tha-uzb-t20i-2026-12-25",
        team1: { name: "Thailand", shortName: "THA" },
        team2: { name: "Uzbekistan", shortName: "UZB" },
        format: "T20",
        formatLabel: "T20I",
        status: "completed",
        matchDate: new Date("2026-12-25T00:00:00Z"),
        series: "Uzbekistan in Thailand T20I Series",
        venue: "Thailand",
        isHistorical: true,
        innings: [
            { runs: 138, wickets: 7, legalBalls: 120 },
            { runs: 61, wickets: 10, legalBalls: 101 }
        ],
        result: {
            winner: "Thailand",
            message: "Thailand won by 77 runs."
        }
    },

    // Completed men's international ODI matches

    {
        matchId: "intl-sl-ind-odi-2026-12-19",
        team1: { name: "Sri Lanka", shortName: "SL" },
        team2: { name: "India", shortName: "IND" },
        format: "ODI",
        formatLabel: "ODI",
        status: "completed",
        matchDate: new Date("2026-12-19T00:00:00Z"),
        series: "Sri Lanka tour of India",
        venue: "India",
        isHistorical: true,
        innings: [
            { runs: 311, wickets: 5, legalBalls: 300 },
            { runs: 314, wickets: 1, legalBalls: 284 }
        ],
        result: {
            winner: "India",
            message: "India won by 9 wickets."
        }
    },
    {
        matchId: "intl-ind-sl-odi-2026-12-16",
        team1: { name: "India", shortName: "IND" },
        team2: { name: "Sri Lanka", shortName: "SL" },
        format: "ODI",
        formatLabel: "ODI",
        status: "completed",
        matchDate: new Date("2026-12-16T00:00:00Z"),
        series: "Sri Lanka tour of India",
        venue: "India",
        isHistorical: true,
        innings: [
            { runs: 397, wickets: 8, legalBalls: 300 },
            { runs: 301, wickets: 10, legalBalls: 238 }
        ],
        result: {
            winner: "India",
            message: "India won by 96 runs."
        }
    },
    {
        matchId: "intl-ind-sl-odi-2026-12-13",
        team1: { name: "India", shortName: "IND" },
        team2: { name: "Sri Lanka", shortName: "SL" },
        format: "ODI",
        formatLabel: "ODI",
        status: "completed",
        matchDate: new Date("2026-12-13T00:00:00Z"),
        series: "Sri Lanka tour of India",
        venue: "India",
        isHistorical: true,
        innings: [
            { runs: 340, wickets: 10, legalBalls: 299 },
            { runs: 345, wickets: 4, legalBalls: 253 }
        ],
        result: {
            winner: "Sri Lanka",
            message: "Sri Lanka won by 6 wickets."
        }
    },
    {
        matchId: "intl-ban-sa-odi-2026-12-07",
        team1: { name: "Bangladesh", shortName: "BAN" },
        team2: { name: "South Africa", shortName: "SA" },
        format: "ODI",
        formatLabel: "ODI",
        status: "completed",
        matchDate: new Date("2026-12-07T00:00:00Z"),
        series: "Bangladesh tour of South Africa",
        venue: "South Africa",
        isHistorical: true,
        innings: [
            { runs: 271, wickets: 9, legalBalls: 300 },
            { runs: 274, wickets: 7, legalBalls: 288 }
        ],
        result: {
            winner: "South Africa",
            message: "South Africa won by 3 wickets."
        }
    },
    {
        matchId: "intl-sa-ban-odi-2026-12-04",
        team1: { name: "South Africa", shortName: "SA" },
        team2: { name: "Bangladesh", shortName: "BAN" },
        format: "ODI",
        formatLabel: "ODI",
        status: "completed",
        matchDate: new Date("2026-12-04T00:00:00Z"),
        series: "Bangladesh tour of South Africa",
        venue: "South Africa",
        isHistorical: true,
        innings: [
            { runs: 357, wickets: 8, legalBalls: 300 },
            { runs: 234, wickets: 9, legalBalls: 238 }
        ],
        result: {
            winner: "South Africa",
            message: "South Africa won by 123 runs."
        }
    },


];

async function seedInternationalMatches() {
    try {
        const mongoUri =
            process.env.MONGO_URI ||
            process.env.MONGODB_URI ||
            process.env.MONGO_URL;

        if (!mongoUri) {
            throw new Error(
                "MongoDB connection variable not found in server/.env"
            );
        }

        await mongoose.connect(mongoUri);
        console.log("MongoDB connected.");

        let inserted = 0;
        let updated = 0;

        for (const matchData of internationalMatches) {
            const existing = await Match.findOne({
                matchId: matchData.matchId
            });

            if (existing) {
                await Match.updateOne(
                    { matchId: matchData.matchId },
                    { $set: matchData },
                    { runValidators: true }
                );
                updated++;
            } else {
                await Match.create({
                    ...matchData,
                    playingXI: { team1: [], team2: [] },
                    playerState: [{}, {}],
                    innings: matchData.innings || [{}, {}],
                    currentInnings: 1,
                    lastSeq: 0
                });
                inserted++;
            }
        }

        console.log("International match seeding complete.");
        console.log(`Inserted: ${inserted}`);
        console.log(`Updated: ${updated}`);
        console.log("Existing unrelated matches were left untouched.");

    } catch (error) {
        console.error("International match seeding failed:", error);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect();
    }
}

seedInternationalMatches();
