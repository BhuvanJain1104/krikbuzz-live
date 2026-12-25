
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getMatches } from "../services/matchService";

function Home() {
    const [matches, setMatches] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const fetchMatches = async () => {
            try {
                const data = await getMatches();
                setMatches(data.matches);
            } catch (error) {
                console.error("Failed to fetch matches:", error);
                setError("Unable to load matches. Please try again.");
            } finally {
                setLoading(false);
            }
        };

        fetchMatches();
    }, []);

    return (
        <main className="container">
            <h2>Matches</h2>

            {loading && <p>Loading matches...</p>}

            {error && <p className="error">{error}</p>}

            {!loading && !error && matches.length === 0 && (
                <p>No matches available.</p>
            )}

            <div className="match-list">
                {matches.map((match) => (
                    <Link
                        to={`/match/${match.matchId}`}
                        className="match-card"
                        key={match._id}
                    >
                        <h3>{match.matchId}</h3>
                        <p>Status: {match.status}</p>
                        <span>View Match Centre →</span>
                    </Link>
                ))}
            </div>
        </main>
    );
}

export default Home;
