
import api from "./api";

export const getMatchLeaderboard = async (matchId) => {
    const response = await api.get(`/leaderboard/${matchId}`);
    return response.data;
};
