
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getMatchBalls } from "../services/matchService";

function MatchCentre() {
    const { matchId } = useParams();

    const [balls, setBalls] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [connectionStatus, setConnectionStatus] = useState("Connecting");

    useEffect(() => {
        let socket;
        let cancelled = false;

        const connectToMatch = async () => {
            try {
                setLoading(true);
                setError("");

                // Fetch existing ball history
                const data = await getMatchBalls(matchId);

                if (cancelled) return;

                const historicalBalls = data.balls || [];
                setBalls(historicalBalls);

                // Find the latest received sequence number
                const latestSeq = historicalBalls.reduce(
                    (latest, ball) => Math.max(latest, ball.seq),
                    0
                );

                // Connect only after historical data is loaded
                socket = new WebSocket(
                    `ws://localhost:5000/ws?matchId=${encodeURIComponent(matchId)}&since=${latestSeq}`
                );

                socket.onopen = () => {
                    setConnectionStatus("Connected");
                };

                socket.onmessage = (event) => {
                    const message = JSON.parse(event.data);

                    if (message.type !== "ball") return;

                    setBalls((previousBalls) => {
                        // Prevent duplicate deliveries
                        if (
                            previousBalls.some(
                                (ball) => ball.seq === message.seq
                            )
                        ) {
                            return previousBalls;
                        }

                        return [...previousBalls, message];
                    });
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
                    setError("Unable to load match data.");
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        };

        connectToMatch();

        // Cleanup when leaving the page or changing match
        return () => {
            cancelled = true;

            if (socket) {
                socket.close();
            }
        };
    }, [matchId]);

    return (
        <main className="container">
            <Link to="/">← Back to Matches</Link>

            <h2>Match Centre</h2>

            <div className="match-card">
                <h3>Match: {matchId}</h3>

                <p>
                    WebSocket: {connectionStatus}
                </p>

                <h3>Ball-by-Ball Commentary</h3>

                {loading && <p>Loading deliveries...</p>}

                {error && <p className="error">{error}</p>}

                {!loading && !error && balls.length === 0 && (
                    <p>No deliveries available.</p>
                )}

                <div className="ball-list">
                    {balls.map((ball) => (
                        <div className="ball-item" key={ball.seq}>
                            <strong>
                                {ball.over}.{ball.ball}
                            </strong>

                            <span>{ball.runs} runs</span>

                            <span>
                                {ball.commentary || "Delivery completed"}
                            </span>
                        </div>
                    ))}
                </div>
            </div>
        </main>
    );
}

export default MatchCentre;
