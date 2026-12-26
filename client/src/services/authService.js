
import api from "./api";

// Register a new user
export const signupUser = async (userData) => {
    const response = await api.post("/auth/signup", userData);
    return response.data;
};

// Login an existing user
export const loginUser = async (credentials) => {
    const response = await api.post("/auth/login", credentials);
    return response.data;
};

// Get currently authenticated user
export const getCurrentUser = async () => {
    const response = await api.get("/auth/me");
    return response.data;
};

// Logout user
export const logoutUser = () => {
    sessionStorage.removeItem("token");
};
