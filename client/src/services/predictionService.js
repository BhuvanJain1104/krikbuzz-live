import api from "./api";

// Submit a prediction
export const submitPrediction = async (matchId, predictedBucket) => {
    const response = await api.post("/predictions", {
        matchId,
        predictedBucket
    });

    return response.data;
};

// Fetch logged-in user's prediction history
export const getMyPredictions = async () => {
    const response = await api.get("/predictions");

    return response.data;
};