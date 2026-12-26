
import { useEffect, useState } from "react";
import { Routes, Route, Link, useNavigate } from "react-router-dom";

import Home from "./pages/Home";
import MatchCentre from "./pages/MatchCentre";
import Auth from "./pages/Auth";
import PredictionHistory from "./pages/PredictionHistory";

import { getCurrentUser, logoutUser } from "./services/authService";

import "./App.css";

function App() {
    const [user, setUser] = useState(null);
    const [authLoading, setAuthLoading] = useState(true);

    const navigate = useNavigate();

    // Restore login session after page refresh
    useEffect(() => {
        const verifySession = async () => {
            const token = sessionStorage.getItem("token");

            if (!token) {
                setAuthLoading(false);
                return;
            }

            try {
                const data = await getCurrentUser();
                setUser(data.user);
            } catch (error) {
                console.error("Session verification failed:", error);
                logoutUser();
            } finally {
                setAuthLoading(false);
            }
        };

        verifySession();
    }, []);

    // Logout user
    const handleLogout = () => {
        logoutUser();
        setUser(null);
        navigate("/");
    };

    if (authLoading) {
        return <p className="container">Checking session...</p>;
    }

    return (
        <div className="app">
            <header className="navbar">
                <h1>Krikbuzz Live</h1>

                <div className="navbar-actions">
                    <span>Live Cricket Centre</span>

                    {user ? (
                        <>
                            <span>Hi, {user.name}</span>

                            <Link to="/predictions">
                                My Predictions
                            </Link>

                            <button onClick={handleLogout}>
                                Logout
                            </button>
                        </>
                    ) : (
                        <Link to="/login">Login</Link>
                    )}
                </div>
            </header>

            <Routes>
                <Route path="/" element={<Home />} />

                <Route
                    path="/match/:matchId"
                    element={<MatchCentre user={user} />}
                />

                <Route
                    path="/login"
                    element={<Auth onLogin={setUser} />}
                />

                <Route
                    path="/predictions"
                    element={
                        user ? (
                            <PredictionHistory />
                        ) : (
                            <Auth onLogin={setUser} />
                        )
                    }
                />

                <Route path="*" element={<Home />} />
            </Routes>
        </div>
    );
}

export default App;
