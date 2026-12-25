
import api from "./api";

// Fetch all available matches
export const getMatches = async () => {
    const response = await api.get("/matches");
    return response.data;
};

// Fetch ball history for a particular match
export const getMatchBalls = async (matchId, since = 0) => {
    const response = await api.get(
        `/matches/${matchId}/balls`,
        {
            params: { since }
        }
    );

    return response.data;
};
