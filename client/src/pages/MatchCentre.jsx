import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getMatches, getMatchBalls } from "../services/matchService";
import PredictionPanel from "../components/PredictionPanel";
import LiveChat from "../components/LiveChat";
function MatchCentre({ user }) {
    const { matchId } = useParams();
    const [socketConnection, setSocketConnection] = useState(null);
    const [match, setMatch] = useState(null);
    const [balls, setBalls] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [connectionStatus, setConnectionStatus] = useState("Connecting");
    const lastSeqRef = useRef(0);
    useEffect(() => {
        let socket;
        let cancelled = false;

        const connectToMatch = async () => {
            try {
                setLoading(true);
                setError("");

                // Fetch match details and ball history
                const matchData = await getMatches();
                const selectedMatch = matchData.matches.find(
                    (item) => item.matchId === matchId
                );

                if (!selectedMatch) {
                    throw new Error("Match not found.");
                }

                const ballData = await getMatchBalls(matchId);

                if (cancelled) return;

                const historicalBalls = ballData.balls || [];

                // Calculate innings scores from ball history
                const inningsScores = [1, 2].map((inningsNumber) => {
                    const inningsBalls = historicalBalls.filter(
                        (ball) => ball.innings === inningsNumber
                    );

                    return inningsBalls.reduce(
                        (score, ball) => ({
                            runs: score.runs + ball.runs,
                            wickets: score.wickets + (ball.isWicket ? 1 : 0),
                            legalBalls: score.legalBalls + 1
                        }),
                        { runs: 0, wickets: 0, legalBalls: 0 }
                    );
                });

                setMatch({
                    ...selectedMatch,
                    innings: inningsScores
                });

                setBalls(historicalBalls);

                const latestSeq = historicalBalls.reduce(
                    (latest, ball) => Math.max(latest, ball.seq),
                    0
                );
                lastSeqRef.current = latestSeq;
                // Connect after loading historical data
                socket = new WebSocket(
                    `ws://localhost:5000/ws?matchId=${encodeURIComponent(matchId)}&since=${latestSeq}`
                );
                setSocketConnection(socket);
                socket.onopen = () => {
                    setConnectionStatus("Connected");
                };

                socket.onmessage = (event) => {
                    try {
                        const message = JSON.parse(event.data);

                        if (message.type !== "ball") return;

                        // Ignore duplicate or outdated deliveries
                        if (message.seq <= lastSeqRef.current) return;

                        // Mark this delivery as processed immediately
                        lastSeqRef.current = message.seq;

                        // Add delivery to commentary
                        setBalls((previousBalls) => [...previousBalls, message]);

                        // Update scoreboard exactly once
                        setMatch((previousMatch) => {
                            if (!previousMatch) return previousMatch;

                            const inningsIndex = message.innings - 1;

                            if (inningsIndex < 0 || inningsIndex > 1) {
                                return previousMatch;
                            }

                            const updatedInnings = [...previousMatch.innings];
                            const currentScore = updatedInnings[inningsIndex];

                            updatedInnings[inningsIndex] = {
                                ...currentScore,
                                runs: currentScore.runs + message.runs,
                                wickets:
                                    currentScore.wickets +
                                    (message.isWicket ? 1 : 0),
                                legalBalls: currentScore.legalBalls + 1
                            };

                            return {
                                ...previousMatch,
                                innings: updatedInnings
                            };
                        });

                    } catch (err) {
                        console.error("Invalid WebSocket message:", err);
                    }
                };

                socket.onerror = () => {
                    setConnectionStatus("Connection error");
                };

                socket.onclose = () => {
                    setConnectionStatus("Disconnected");
                };

            } catch (err) {
                if (!cancelled) {
                    console.error("Match connection error:", err);
                    setError(err.message || "Unable to load match data.");
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        };

        connectToMatch();

        return () => {
            cancelled = true;

            if (socket) {
                socket.close();
            }

            setSocketConnection(null);
        };
    }, [matchId]);

    const currentInnings = match
        ? match.innings[match.currentInnings - 1]
        : null;

    const battingTeam = match
        ? match.currentInnings === 1
            ? match.team1
            : match.team2
        : null;

    const overs = currentInnings
        ? Math.floor(currentInnings.legalBalls / 6)
        : 0;

    const remainingBalls = currentInnings
        ? currentInnings.legalBalls % 6
        : 0;

    const runRate =
        currentInnings && currentInnings.legalBalls > 0
            ? (
                currentInnings.runs /
                (currentInnings.legalBalls / 6)
            ).toFixed(2)
            : "0.00";

    return (
        <main className="container">
            <Link to="/">← Back to Matches</Link>

            <h2>Match Centre</h2>

            {loading && <p>Loading match...</p>}
            {error && <p className="error">{error}</p>}

            {!loading && !error && match && (
                <>
                    <div className="match-card scoreboard">
                        <div className="scoreboard-header">
                            <span>
                                {match.team1.name} vs {match.team2.name}
                            </span>

                            <span className={`status ${match.status}`}>
                                {match.status.toUpperCase()}
                            </span>
                        </div>

                        <p className="batting-team">
                            {battingTeam.name} ({battingTeam.shortName})
                        </p>

                        <h1 className="main-score">
                            {currentInnings.runs}/{currentInnings.wickets}
                        </h1>

                        <div className="score-details">
                            <div>
                                <span>Overs</span>
                                <strong>
                                    {overs}.{remainingBalls}
                                </strong>
                            </div>

                            <div>
                                <span>Run Rate</span>
                                <strong>{runRate}</strong>
                            </div>

                            <div>
                                <span>Innings</span>
                                <strong>{match.currentInnings}</strong>
                            </div>
                        </div>

                        <p className="connection-status">
                            WebSocket: {connectionStatus}
                        </p>
                    </div>
                    <div className="match-actions">
                        <Link to={`/leaderboard/${matchId}`}>
                            View Match Leaderboard →
                        </Link>
                    </div>
                    <PredictionPanel
                        matchId={matchId}
                        user={user}
                        legalBalls={currentInnings.legalBalls}
                        matchStatus={match.status}
                    />
                    <LiveChat
                        socket={socketConnection}
                        user={user}
                    />
                    <div className="match-card">
                        <h3>Ball-by-Ball Commentary</h3>

                        {balls.length === 0 && (
                            <p>No deliveries available.</p>
                        )}

                        <div className="ball-list">
                            {balls.map((ball) => (
                                <div
                                    className="ball-item"
                                    key={ball.seq}
                                >
                                    <strong>
                                        {ball.over}.{ball.ball}
                                    </strong>

                                    <span>{ball.runs} runs</span>

                                    <span>
                                        {ball.commentary ||
                                            "Delivery completed"}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>
                </>
            )}
        </main>
    );
}

export default MatchCentre;
