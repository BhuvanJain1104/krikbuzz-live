
const { GoogleGenAI } = require("@google/genai");

const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY
});

const MODEL = "gemini-3.5-flash-lite";

// Free-tier protection.
const MIN_REQUEST_INTERVAL = 5000;
const COOLDOWN_429 = 60000;
const COOLDOWN_503 = 20000;

let lastRequestTime = 0;
let cooldownUntil = 0;
let requestInProgress = false;

const generateAICommentary = async ({
    team1Name,
    team2Name,
    innings,
    over,
    ball,
    runs,
    batsmanRuns,
    extras,
    extraType,
    isWicket,
    wicketType,
    strikerName,
    bowlerName,
    totalRuns,
    totalWickets,
    legalBalls
}) => {
    // Don't send requests when API key is unavailable.
    if (!process.env.GEMINI_API_KEY) {
        return null;
    }

    const now = Date.now();

    // Respect Gemini rate limits.
    if (now < cooldownUntil) {
        return null;
    }

    // Prevent simultaneous API requests.
    if (requestInProgress) {
        return null;
    }

    // Enforce a minimum gap between requests.
    if (now - lastRequestTime < MIN_REQUEST_INTERVAL) {
        return null;
    }

    requestInProgress = true;
    lastRequestTime = now;

    try {
        const battingTeam =
            innings === 1 ? team1Name : team2Name;

        const scoreOvers =
            `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`;

        const deliveryNumber = `${over + 1}.${ball}`;

        const prompt = `
You are a professional live cricket commentator.

Generate ONE natural, engaging cricket commentary sentence.

MATCH INFORMATION:
Match: ${team1Name} vs ${team2Name}
Batting team: ${battingTeam}
Innings: ${innings}

DELIVERY INFORMATION:
Over and ball: ${deliveryNumber}
Striker: ${strikerName}
Bowler: ${bowlerName}
Total runs from delivery: ${runs}
Batsman runs: ${batsmanRuns}
Extras: ${extras}
Extra type: ${extraType || "None"}
Wicket: ${isWicket ? "Yes" : "No"}
Wicket type: ${wicketType || "None"}

CURRENT SCORE:
Score: ${totalRuns}/${totalWickets}
Overs: ${scoreOvers}

STRICT RULES:
1. Use only the supplied facts.
2. Use the actual striker and bowler names supplied above.
3. Never invent player names or events.
4. Never describe a shot, catch, fielding action or pitch condition unless supplied.
5. If it is a wide, clearly mention the wide.
6. If it is a no-ball, mention the no-ball.
7. If it is a bye or leg-bye, identify the correct extra.
8. If a wicket occurred, mention the supplied wicket type without inventing how it happened.
9. Do not describe a wicket when Wicket is No.
10. Do not change any score or delivery figures.
11. Keep commentary natural, varied and under 25 words.
12. Return only the commentary sentence.

Generate the commentary now.
`;

        const response = await ai.models.generateContent({
            model: MODEL,
            contents: prompt,
            config: {
                temperature: 0.35,
                maxOutputTokens: 70
            }
        });

        const commentary = response.text?.trim();

        if (!commentary) {
            return null;
        }

        return commentary.replace(/^["']|["']$/g, "");

    } catch (error) {
        const errorMessage = error.message || "";

        if (
            errorMessage.includes("429") ||
            errorMessage.includes("RESOURCE_EXHAUSTED")
        ) {
            cooldownUntil = Date.now() + COOLDOWN_429;

            console.warn(
                "Gemini quota reached. AI commentary paused for 60 seconds."
            );

        } else if (
            errorMessage.includes("503") ||
            errorMessage.includes("UNAVAILABLE")
        ) {
            cooldownUntil = Date.now() + COOLDOWN_503;

            console.warn(
                "Gemini temporarily unavailable. AI commentary paused for 20 seconds."
            );

        } else {
            console.error(
                "AI commentary generation failed:",
                errorMessage
            );
        }

        return null;

    } finally {
        requestInProgress = false;
    }
};

module.exports = {
    generateAICommentary
};
