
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
                {matches.map((match) => {
                    const innings =
                        match.innings[match.currentInnings - 1];

                    const overs = Math.floor(innings.legalBalls / 6);
                    const balls = innings.legalBalls % 6;

                    return (
                        <Link
                            to={`/match/${match.matchId}`}
                            className="match-card"
                            key={match._id}
                        >
                            <span className={`status ${match.status}`}>
                                {match.status.toUpperCase()}
                            </span>

                            <h3>
                                {match.team1.name} vs {match.team2.name}
                            </h3>

                            <p>
                                {match.currentInnings === 1
                                    ? match.team1.shortName
                                    : match.team2.shortName}
                                {" "}
                                {innings.runs}/{innings.wickets}
                            </p>

                            <p>
                                Overs: {overs}.{balls}
                            </p>

                            <span>View Match Centre →</span>
                        </Link>
                    );
                })}
            </div>
        </main>
    );
}

export default Home;
