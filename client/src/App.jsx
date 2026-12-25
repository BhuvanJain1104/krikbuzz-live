
import { Routes, Route } from "react-router-dom";
import Home from "./pages/Home";
import MatchCentre from "./pages/MatchCentre";
import "./App.css";

function App() {
    return (
        <div className="app">
            <header className="navbar">
                <h1>Krikbuzz Live</h1>
                <span>Live Cricket Centre</span>
            </header>

            <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/match/:matchId" element={<MatchCentre />} />
            </Routes>
        </div>
    );
}

export default App;
