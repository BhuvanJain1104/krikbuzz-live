
const dns = require("node:dns");
dns.setServers(["8.8.8.8", "8.8.4.4"]);

const mongoose = require("mongoose");
const path = require("path");

require("dotenv").config({
    path: path.resolve(__dirname, "../.env")
});

const Team = require("../models/Team");
const Player = require("../models/Player");

// Each country must have exactly:
// 4 batters, 3 wicketkeepers, 3 spinners,
// 4 fast pacers, 2 medium pacers, 4 all-rounders.

const teamsData = [
    {
        name: "India",
        shortName: "IND",
        batters: ["Rohit Sharma", "Virat Kohli", "Shubman Gill", "Suryakumar Yadav"],
        wicketkeepers: ["KL Rahul", "Ishan Kishan", "Rishabh Pant"],
        spinners: ["Kuldeep Yadav", "Yuzvendra Chahal", "Varun Chakravarthy"],
        fastPacers: ["Jasprit Bumrah", "Mohammed Siraj", "Arshdeep Singh", "Mayank Yadav"],
        mediumPacers: ["Harshit Rana", "Shardul Thakur"],
        allRounders: ["Hardik Pandya", "Ravindra Jadeja", "Axar Patel", "Washington Sundar"]
    },
    {
        name: "Australia",
        shortName: "AUS",
        batters: ["Travis Head", "Steve Smith", "Marnus Labuschagne", "Tim David"],
        wicketkeepers: ["Alex Carey", "Josh Inglis", "Matthew Wade"],
        spinners: ["Adam Zampa", "Tanveer Sangha", "Todd Murphy"],
        fastPacers: ["Pat Cummins", "Mitchell Starc", "Josh Hazlewood", "Nathan Ellis"],
        mediumPacers: ["Sean Abbott", "Marcus Stoinis"],
        allRounders: ["Glenn Maxwell", "Mitchell Marsh", "Cameron Green", "Cooper Connolly"]
    },
    {
        name: "England",
        shortName: "ENG",
        batters: ["Joe Root", "Harry Brook", "Ben Duckett", "Dawid Malan"],
        wicketkeepers: ["Jos Buttler", "Phil Salt", "Jonny Bairstow"],
        spinners: ["Adil Rashid", "Rehan Ahmed", "Tom Hartley"],
        fastPacers: ["Jofra Archer", "Mark Wood", "Olly Stone", "Josh Tongue"],
        mediumPacers: ["Chris Woakes", "David Willey"],
        allRounders: ["Ben Stokes", "Sam Curran", "Moeen Ali", "Will Jacks"]
    },
    {
        name: "Pakistan",
        shortName: "PAK",
        batters: ["Babar Azam", "Fakhar Zaman", "Imam-ul-Haq", "Saim Ayub"],
        wicketkeepers: ["Mohammad Rizwan", "Usman Khan", "Azam Khan"],
        spinners: ["Shadab Khan", "Abrar Ahmed", "Usman Tariq"],
        fastPacers: ["Shaheen Afridi", "Naseem Shah", "Haris Rauf", "Mohammad Hasnain"],
        mediumPacers: ["Faheem Ashraf", "Hasan Ali"],
        allRounders: ["Mohammad Nawaz", "Salman Agha", "Iftikhar Ahmed", "Aamer Jamal"]
    },
    {
        name: "South Africa",
        shortName: "SA",
        batters: ["David Miller", "Reeza Hendricks", "Rassie van der Dussen", "Dewald Brevis"],
        wicketkeepers: ["Quinton de Kock", "Ryan Rickelton", "Heinrich Klaasen"],
        spinners: ["Keshav Maharaj", "Tabraiz Shamsi", "Bjorn Fortuin"],
        fastPacers: ["Kagiso Rabada", "Anrich Nortje", "Lungi Ngidi", "Gerald Coetzee"],
        mediumPacers: ["Wayne Parnell", "Andile Phehlukwayo"],
        allRounders: ["Aiden Markram", "Marco Jansen", "George Linde", "Wiaan Mulder"]
    },
    {
        name: "New Zealand",
        shortName: "NZ",
        batters: ["Kane Williamson", "Finn Allen", "Mark Chapman", "Henry Nicholls"],
        wicketkeepers: ["Devon Conway", "Tom Latham", "Tim Seifert"],
        spinners: ["Ish Sodhi", "Mitchell Santner", "Ajaz Patel"],
        fastPacers: ["Lockie Ferguson", "Trent Boult", "Matt Henry", "Adam Milne"],
        mediumPacers: ["Tim Southee", "Kyle Jamieson"],
        allRounders: ["Daryl Mitchell", "Glenn Phillips", "Rachin Ravindra", "James Neesham"]
    },
    {
        name: "Sri Lanka",
        shortName: "SL",
        batters: ["Pathum Nissanka", "Charith Asalanka", "Kusal Perera", "Avishka Fernando"],
        wicketkeepers: ["Kusal Mendis", "Niroshan Dickwella", "Dinesh Chandimal"],
        spinners: ["Wanindu Hasaranga", "Maheesh Theekshana", "Dunith Wellalage"],
        fastPacers: ["Dushmantha Chameera", "Matheesha Pathirana", "Eshan Malinga", "Lahiru Kumara"],
        mediumPacers: ["Nuwan Thushara", "Kasun Rajitha"],
        allRounders: ["Dasun Shanaka", "Kamindu Mendis", "Angelo Mathews", "Dhananjaya de Silva"]
    },
    {
        name: "Bangladesh",
        shortName: "BAN",
        batters: ["Najmul Hossain Shanto", "Tanzid Hasan", "Towhid Hridoy", "Soumya Sarkar"],
        wicketkeepers: ["Litton Das", "Mushfiqur Rahim", "Jaker Ali"],
        spinners: ["Rishad Hossain", "Nasum Ahmed", "Taijul Islam"],
        fastPacers: ["Taskin Ahmed", "Shoriful Islam", "Tanzim Hasan Sakib", "Ebadot Hossain"],
        mediumPacers: ["Mustafizur Rahman", "Hasan Mahmud"],
        allRounders: ["Shakib Al Hasan", "Mehidy Hasan Miraz", "Mahmudullah", "Mahedi Hasan"]
    },
    {
        name: "Afghanistan",
        shortName: "AFG",
        batters: ["Ibrahim Zadran", "Sediqullah Atal", "Darwish Rasooli", "Najibullah Zadran"],
        wicketkeepers: ["Rahmanullah Gurbaz", "Mohammad Ishaq", "Ikram Alikhil"],
        spinners: ["Rashid Khan", "Mujeeb Ur Rahman", "Noor Ahmad"],
        fastPacers: ["Fazalhaq Farooqi", "Naveen-ul-Haq", "Zia Ur Rahman", "Shapoor Zadran"],
        mediumPacers: ["Gulbadin Naib", "Azmatullah Omarzai"],
        allRounders: ["Mohammad Nabi", "Karim Janat", "Sharafuddin Ashraf", "Qais Ahmad"]
    },
    {
        name: "West Indies",
        shortName: "WI",
        batters: ["Brandon King", "Shimron Hetmyer", "Nicholas Pooran", "Rovman Powell"],
        wicketkeepers: ["Shai Hope", "Johnson Charles", "Andre Fletcher"],
        spinners: ["Akeal Hosein", "Gudakesh Motie", "Yannic Cariah"],
        fastPacers: ["Alzarri Joseph", "Shamar Joseph", "Jayden Seales", "Obed McCoy"],
        mediumPacers: ["Jason Holder", "Odean Smith"],
        allRounders: ["Andre Russell", "Roston Chase", "Romario Shepherd", "Sherfane Rutherford"]
    },
    {
        name: "Zimbabwe",
        shortName: "ZIM",
        batters: ["Brian Bennett", "Ben Curran", "Dion Myers", "Tony Munyonga"],
        wicketkeepers: ["Clive Madande", "Tadiwanashe Marumani", "Richmond Mutumbami"],
        spinners: ["Graeme Cremer", "Wellington Masakadza", "Brandon Mavuta"],
        fastPacers: ["Blessing Muzarabani", "Richard Ngarava", "Tendai Chatara", "Tinotenda Maposa"],
        mediumPacers: ["Bradley Evans", "Luke Jongwe"],
        allRounders: ["Sikandar Raza", "Ryan Burl", "Sean Williams", "Roy Kaia"]
    },
    {
        name: "Ireland",
        shortName: "IRE",

        batters: [
            "Paul Stirling",
            "Harry Tector",
            "Andrew Balbirnie",
            "Ross Adair"
        ],

        wicketkeepers: [
            "Lorcan Tucker",
            "Neil Rock",
            "Stephen Doheny"
        ],

        spinners: [
            "Ben White",
            "Andy McBrine",
            "Matthew Humphreys"
        ],

        fastPacers: [
            "Josh Little",
            "Craig Young",
            "Mark Adair",
            "Barry McCarthy"
        ],

        mediumPacers: [
            "Curtis Campher",
            "Graham Hume"
        ],

        allRounders: [
            "George Dockrell",
            "Gareth Delany",
            "Fionn Hand",
            "Tim Tector"
        ]
    }
];

const REQUIRED_COUNTS = {
    batters: 4,
    wicketkeepers: 3,
    spinners: 3,
    fastPacers: 4,
    mediumPacers: 2,
    allRounders: 4
};

const bowlingStyles = {
    spinners: [
        "Right-arm leg-break",
        "Right-arm off-break",
        "Slow left-arm orthodox"
    ],
    fastPacers: [
        "Right-arm fast",
        "Left-arm fast"
    ],
    mediumPacers: [
        "Right-arm medium",
        "Left-arm medium"
    ],
    allRounders: [
        "Right-arm medium",
        "Right-arm off-break",
        "Left-arm orthodox",
        "Right-arm fast-medium"
    ]
};

function createPlayers(team) {
    const players = [];

    for (const [category, requiredCount] of Object.entries(REQUIRED_COUNTS)) {
        const names = team[category];

        if (!Array.isArray(names) || names.length !== requiredCount) {
            throw new Error(
                `${team.shortName}: ${category} must contain exactly ${requiredCount} players.`
            );
        }

        names.forEach((name, index) => {
            let role = "bowler";
            let bowlingStyle = "";

            if (category === "batters") {
                role = "batter";
            } else if (category === "wicketkeepers") {
                role = "wicketkeeper";
            } else if (category === "allRounders") {
                role = "all-rounder";
                bowlingStyle =
                    bowlingStyles.allRounders[index % bowlingStyles.allRounders.length];
            } else {
                bowlingStyle =
                    bowlingStyles[category][index % bowlingStyles[category].length];
            }

            players.push({
                name,
                role,
                battingStyle: "Right-hand bat",
                bowlingStyle,
                category
            });
        });
    }

    const uniqueNames = new Set(players.map(player => player.name));

    if (uniqueNames.size !== 20) {
        throw new Error(`${team.shortName}: duplicate player names found.`);
    }

    return players;
}

async function seedCricketData() {
    try {
        if (!process.env.MONGODB_URI) {
            throw new Error("MONGODB_URI is missing from server/.env");
        }

        if (teamsData.length !== 12) {
            throw new Error("Expected exactly 12 countries.");
        }

        // Validate all squads before deleting existing records.
        for (const team of teamsData) {
            const players = createPlayers(team);

            if (players.length !== 20) {
                throw new Error(`${team.shortName}: squad must contain 20 players.`);
            }
        }

        await mongoose.connect(process.env.MONGODB_URI);
        console.log("MongoDB connected successfully.");

        console.log("Deleting previous player records...");
        const deleteResult = await Player.deleteMany({});
        console.log("Previous player records deleted:", deleteResult.deletedCount);

        let totalPlayers = 0;

        for (const data of teamsData) {
            const team = await Team.findOneAndUpdate(
                { shortName: data.shortName },
                {
                    $set: {
                        name: data.name,
                        shortName: data.shortName,
                        country: data.name,
                        isActive: true
                    }
                },
                {
                    upsert: true,
                    returnDocument: "after",
                    runValidators: true
                }
            );

            const players = createPlayers(data).map(player => ({
                name: player.name,
                teamId: team._id,
                role: player.role,
                battingStyle: player.battingStyle,
                bowlingStyle: player.bowlingStyle,
                formats: ["ODI", "T20"],
                isActive: true
            }));

            await Player.insertMany(players);
            totalPlayers += players.length;

            console.log(`${data.shortName}: inserted ${players.length} players.`);
        }

        console.log("--------------------------------");
        console.log("Verifying saved player records...");

        let verificationFailed = false;

        for (const data of teamsData) {
            const team = await Team.findOne({ shortName: data.shortName });

            const actualCount = await Player.countDocuments({
                teamId: team._id,
                isActive: true
            });

            const formatCounts = await Promise.all([
                Player.countDocuments({
                    teamId: team._id,
                    isActive: true,
                    formats: "ODI"
                }),
                Player.countDocuments({
                    teamId: team._id,
                    isActive: true,
                    formats: "T20"
                })
            ]);

            const categoryCounts = {
                batters: await Player.countDocuments({
                    teamId: team._id,
                    role: "batter",
                    isActive: true
                }),
                wicketkeepers: await Player.countDocuments({
                    teamId: team._id,
                    role: "wicketkeeper",
                    isActive: true
                }),
                allRounders: await Player.countDocuments({
                    teamId: team._id,
                    role: "all-rounder",
                    isActive: true
                }),
                spinners: await Player.countDocuments({
                    teamId: team._id,
                    role: "bowler",
                    bowlingStyle: {
                        $in: bowlingStyles.spinners
                    },
                    isActive: true
                }),
                fastPacers: await Player.countDocuments({
                    teamId: team._id,
                    role: "bowler",
                    bowlingStyle: {
                        $in: bowlingStyles.fastPacers
                    },
                    isActive: true
                }),
                mediumPacers: await Player.countDocuments({
                    teamId: team._id,
                    role: "bowler",
                    bowlingStyle: {
                        $in: bowlingStyles.mediumPacers
                    },
                    isActive: true
                })
            };

            console.log(`\n${data.name} (${data.shortName})`);
            console.log("Total players:", actualCount);
            console.log("ODI / T20:", `${formatCounts[0]} / ${formatCounts[1]}`);
            console.table(categoryCounts);

            if (
                actualCount !== 20 ||
                formatCounts[0] !== 20 ||
                formatCounts[1] !== 20 ||
                Object.keys(REQUIRED_COUNTS).some(key => {
                    const databaseKey = {
                        batters: "batters",
                        wicketkeepers: "wicketkeepers",
                        spinners: "spinners",
                        fastPacers: "fastPacers",
                        mediumPacers: "mediumPacers",
                        allRounders: "allRounders"
                    }[key];

                    return categoryCounts[databaseKey] !== REQUIRED_COUNTS[key];
                })
            ) {
                verificationFailed = true;
                console.error(`Verification failed for ${data.shortName}.`);
            }
        }

        console.log("\n--------------------------------");

        if (verificationFailed) {
            throw new Error("One or more country squads failed verification.");
        }

        const teamCount = await Team.countDocuments();
        const playerCount = await Player.countDocuments();

        console.log("Cricket data seeding completed successfully.");
        console.log("Teams in database:", teamCount);
        console.log("Players in database:", playerCount);
        console.log("Players per country: 20");
        console.log("Total player records inserted:", totalPlayers);
        console.log("All players eligible for ODI and T20.");
        console.log("--------------------------------");

    } catch (error) {
        console.error("Seeding failed:", error);
        process.exitCode = 1;
    } finally {
        if (mongoose.connection.readyState !== 0) {
            await mongoose.disconnect();
        }
    }
}

seedCricketData();
