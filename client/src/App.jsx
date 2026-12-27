
import { useEffect, useState } from "react";
import {
    Routes,
    Route,
    Link,
    useNavigate
} from "react-router-dom";

import Home from "./pages/Home";
import MatchCentre from "./pages/MatchCentre";
import Auth from "./pages/Auth";
import PredictionHistory from "./pages/PredictionHistory";
import Leaderboard from "./pages/Leaderboard";
import {
    getCurrentUser,
    logoutUser
} from "./services/authService";

import "./App.css";

function App() {
    const [user, setUser] = useState(null);
    const [authLoading, setAuthLoading] = useState(true);

    const navigate = useNavigate();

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
                console.error(
                    "Session verification failed:",
                    error
                );
                logoutUser();
            } finally {
                setAuthLoading(false);
            }
        };

        verifySession();
    }, []);

    const handleLogout = () => {
        logoutUser();
        setUser(null);
        navigate("/");
    };

    if (authLoading) {
        return (
            <p className="container">
                Checking session...
            </p>
        );
    }

    return (
        <div className="app">

            {/* MAIN NAVBAR */}
            <header className="navbar">

                <Link
                    to="/"
                    className="navbar-brand"
                    aria-label="Krikbuzz Live home"
                >
                    <img
                        src="/krikbuzz-logo.png"
                        alt="Krikbuzz Live logo"
                        className="navbar-logo"
                    />

                    <span className="navbar-brand-name">
                        Krikbuzz <strong>Live</strong>
                    </span>
                </Link>

                <nav className="navbar-actions">

                    <Link to="/" className="navbar-link">
                        Live Cricket Centre
                    </Link>

                    {user ? (
                        <>
                            <span className="navbar-user">
                                Hi, {user.name}
                            </span>

                            <Link
                                to="/predictions"
                                className="navbar-link"
                            >
                                My Predictions
                            </Link>

                            <button
                                className="navbar-logout"
                                onClick={handleLogout}
                            >
                                Logout
                            </button>
                        </>
                    ) : (
                        <Link
                            to="/login"
                            className="navbar-login"
                        >
                            Login
                        </Link>
                    )}

                </nav>
            </header>

            {/* APPLICATION ROUTES */}
            <Routes>
                <Route
                    path="/"
                    element={<Home />}
                />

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

                <Route
                    path="/leaderboard/:matchId"
                    element={<Leaderboard />}
                />

                <Route
                    path="*"
                    element={<Home />}
                />
            </Routes>

        </div>
    );
}

export default App;
