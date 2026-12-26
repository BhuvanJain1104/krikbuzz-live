
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getMatchLeaderboard } from "../services/leaderboardService";

function Leaderboard() {
    const { matchId } = useParams();

    const [players, setPlayers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const fetchLeaderboard = async () => {
            try {
                setLoading(true);
                setError("");

                const data = await getMatchLeaderboard(matchId);
                setPlayers(data.leaderboard || []);
            } catch (err) {
                console.error("Leaderboard error:", err);
                setError("Unable to load leaderboard. Please try again.");
            } finally {
                setLoading(false);
            }
        };

        fetchLeaderboard();
    }, [matchId]);

    return (
        <main className="container leaderboard-page">
            <Link to={`/match/${matchId}`}>
                ← Back to Match Centre
            </Link>

            <div className="leaderboard-header">
                <div>
                    <p className="leaderboard-eyebrow">
                        KRICKBUZZ LIVE RANKINGS
                    </p>
                    <h2>Match Leaderboard</h2>
                    <p>See who's leading the prediction competition.</p>
                </div>

                <span className="leaderboard-match-id">
                    {matchId}
                </span>
            </div>

            {loading && <p>Loading leaderboard...</p>}

            {error && <p className="error">{error}</p>}

            {!loading && !error && players.length === 0 && (
                <div className="leaderboard-empty">
                    <h3>No rankings yet</h3>
                    <p>
                        Rankings will appear once players have settled
                        predictions.
                    </p>
                </div>
            )}

            {!loading && !error && players.length > 0 && (
                <>
                    <div className="leaderboard-summary">
                        <div>
                            <span>Participants</span>
                            <strong>{players.length}</strong>
                        </div>

                        <div>
                            <span>Top Score</span>
                            <strong>{players[0].totalPoints} pts</strong>
                        </div>
                    </div>

                    <div className="leaderboard-table-wrapper">
                        <table className="leaderboard-table">
                            <thead>
                                <tr>
                                    <th>Rank</th>
                                    <th>Player</th>
                                    <th>Total Points</th>
                                    <th>Correct Predictions</th>
                                    <th>Total Predictions</th>
                                </tr>
                            </thead>

                            <tbody>
                                {players.map((player, index) => (
                                    <tr key={player.userId}>
                                        <td>
                                            <span className={`leaderboard-rank rank-${index + 1}`}>
                                                {index + 1}
                                            </span>
                                        </td>

                                        <td className="leaderboard-player">
                                            {player.name}
                                        </td>

                                        <td className="leaderboard-points">
                                            {player.totalPoints}
                                        </td>

                                        <td>{player.correctPredictions}</td>

                                        <td>{player.totalPredictions}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </>
            )}
        </main>
    );
}

export default Leaderboard;
