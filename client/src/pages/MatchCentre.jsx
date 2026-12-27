
import {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState
} from "react";
import { Link, useParams } from "react-router-dom";
import {
    getMatches,
    getMatchBalls
} from "../services/matchService";
import PredictionPanel from "../components/PredictionPanel";
import LiveChat from "../components/LiveChat";

const getId = id =>
    id?._id?.toString() || id?.toString() || "";

const isLegalDelivery = ball =>
    ball.isLegalBall !== false &&
    ball.extraType !== "wide" &&
    ball.extraType !== "no-ball";

const getPlayer = (match, playerId) => {
    const id = getId(playerId);

    return [
        ...(match?.playingXI?.team1 || []),
        ...(match?.playingXI?.team2 || [])
    ].find(player => getId(player.playerId) === id);
};

const getDisplayBallNumber = (ball, allBalls) => {
    return allBalls.filter(delivery =>
        delivery.innings === ball.innings &&
        delivery.over === ball.over &&
        delivery.seq < ball.seq &&
        isLegalDelivery(delivery)
    ).length + 1;
};

const getBattingScorecard = (match, balls, innings) => {
    const battingXI = innings === 1
        ? match.playingXI?.team1 || []
        : match.playingXI?.team2 || [];

    return battingXI.map(player => {
        const playerId = getId(player.playerId);

        const deliveries = balls.filter(ball =>
            ball.innings === innings &&
            getId(ball.strikerId) === playerId
        );

        const dismissal = balls.find(ball =>
            ball.innings === innings &&
            ball.isWicket &&
            getId(ball.playerOutId) === playerId
        );

        const runs = deliveries.reduce(
            (total, ball) => total + (ball.batsmanRuns || 0),
            0
        );

        const ballsFaced = deliveries.filter(
            ball => ball.extraType !== "wide"
        ).length;

        const fours = deliveries.filter(
            ball => ball.batsmanRuns === 4
        ).length;

        const sixes = deliveries.filter(
            ball => ball.batsmanRuns === 6
        ).length;

        return {
            ...player,
            runs,
            ballsFaced,
            fours,
            sixes,
            hasBatted: deliveries.length > 0,
            strikeRate: ballsFaced
                ? ((runs / ballsFaced) * 100).toFixed(2)
                : "0.00",
            dismissal
        };
    });
};

const getBowlingScorecard = (match, balls, innings) => {
    const bowlingXI = innings === 1
        ? match.playingXI?.team2 || []
        : match.playingXI?.team1 || [];

    return bowlingXI.map(player => {
        const playerId = getId(player.playerId);

        const deliveries = balls.filter(ball =>
            ball.innings === innings &&
            getId(ball.bowlerId) === playerId
        );

        const legalBalls = deliveries.filter(isLegalDelivery).length;

        const runsConceded = deliveries.reduce((total, ball) => {
            if (
                ball.extraType === "bye" ||
                ball.extraType === "leg-bye"
            ) {
                return total;
            }

            return total + ball.runs;
        }, 0);

        const wickets = deliveries.filter(ball =>
            ball.isWicket &&
            ![
                "run-out",
                "retired-out",
                "obstructing-the-field"
            ].includes(ball.wicketType)
        ).length;

        return {
            ...player,
            overs: `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`,
            legalBalls,
            runsConceded,
            wickets,
            economy: legalBalls
                ? (runsConceded / (legalBalls / 6)).toFixed(2)
                : "0.00"
        };
    }).filter(player => player.legalBalls > 0);
};

const formatDate = date => {
    if (!date) return "Not available";

    return new Date(date).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "long",
        year: "numeric"
    });
};

function MatchCentre({ user }) {
    const { matchId } = useParams();

    const [socketConnection, setSocketConnection] = useState(null);
    const [match, setMatch] = useState(null);
    const [balls, setBalls] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [connectionStatus, setConnectionStatus] =
        useState("Connecting");
    const [scorecardInnings, setScorecardInnings] = useState(1);

    const lastSeqRef = useRef(0);

    const isImportedMatch = match?.isHistorical === true;

    const refreshMatch = useCallback(async () => {
        try {
            const response = await getMatches();

            const selectedMatch = response.matches.find(
                item => item.matchId === matchId
            );

            if (selectedMatch) {
                setMatch(selectedMatch);
            }
        } catch (err) {
            console.error("Match refresh failed:", err);
        }
    }, [matchId]);

    useEffect(() => {
        let socket;
        let cancelled = false;

        const loadMatch = async () => {
            try {
                setLoading(true);
                setError("");

                const response = await getMatches();

                const selectedMatch = response.matches.find(
                    item => item.matchId === matchId
                );

                if (!selectedMatch) {
                    throw new Error("Match not found.");
                }

                if (cancelled) return;

                setMatch(selectedMatch);

                // Imported completed/upcoming matches use stored scorecards.
                // They do not need a live WebSocket connection.
                if (selectedMatch.isHistorical) {
                    setBalls([]);
                    setConnectionStatus("Historical match");
                    return;
                }

                const ballData = await getMatchBalls(matchId);

                if (cancelled) return;

                const historicalBalls = ballData.balls || [];
                setBalls(historicalBalls);

                const latestSeq = historicalBalls.reduce(
                    (latest, ball) => Math.max(latest, ball.seq),
                    0
                );

                lastSeqRef.current = latestSeq;

                const wsBaseUrl =
                    import.meta.env.VITE_WS_URL ||
                    "ws://localhost:5000/ws";

                socket = new WebSocket(
                    `${wsBaseUrl}?matchId=${encodeURIComponent(matchId)}&since=${latestSeq}`
                );

                setSocketConnection(socket);

                socket.onopen = () => {
                    setConnectionStatus("Connected");
                };

                socket.onmessage = event => {
                    try {
                        const message = JSON.parse(event.data);

                        if (message.type === "commentary:update") {
                            setBalls(previous =>
                                previous.map(ball =>
                                    ball.seq === message.seq
                                        ? {
                                            ...ball,
                                            commentary: message.commentary
                                        }
                                        : ball
                                )
                            );
                            return;
                        }

                        if (message.type !== "ball") return;
                        if (message.seq <= lastSeqRef.current) return;

                        lastSeqRef.current = message.seq;

                        setBalls(previous => [...previous, message]);
                        refreshMatch();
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
                    console.error("Match loading error:", err);
                    setError(err.message || "Unable to load match data.");
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        };

        loadMatch();

        return () => {
            cancelled = true;

            if (socket) socket.close();

            setSocketConnection(null);
        };
    }, [matchId, refreshMatch]);

    useEffect(() => {
        if (!matchId || isImportedMatch) return;

        const interval = setInterval(refreshMatch, 5000);

        return () => clearInterval(interval);
    }, [matchId, refreshMatch, isImportedMatch]);

    const selectedInnings = scorecardInnings;

    const selectedInningsData = match?.innings?.[selectedInnings - 1] || {};

    const selectedBattingTeam = match
        ? selectedInnings === 1
            ? match.team1
            : match.team2
        : null;

    const selectedBowlingTeam = match
        ? selectedInnings === 1
            ? match.team2
            : match.team1
        : null;

    const battingScorecard = useMemo(() => {
        if (!match) return [];

        if (isImportedMatch) {
            const teamScorecard = selectedInnings === 1
                ? match.scorecard?.team1
                : match.scorecard?.team2;

            return teamScorecard?.batting || [];
        }

        return getBattingScorecard(match, balls, selectedInnings);
    }, [match, balls, selectedInnings, isImportedMatch]);

    const bowlingScorecard = useMemo(() => {
        if (!match) return [];

        if (isImportedMatch) {
            const teamScorecard = selectedInnings === 1
                ? match.scorecard?.team2
                : match.scorecard?.team1;

            return teamScorecard?.bowling || [];
        }

        return getBowlingScorecard(match, balls, selectedInnings);
    }, [match, balls, selectedInnings, isImportedMatch]);

    const currentInnings = match
        ? match.innings?.[(match.currentInnings || 1) - 1] || {}
        : {};

    const battingTeam = match
        ? (match.currentInnings || 1) === 1
            ? match.team1
            : match.team2
        : null;

    const currentBalls = balls.filter(
        ball => ball.innings === (match?.currentInnings || 1)
    );

    const playerState = match?.playerState?.[
        (match?.currentInnings || 1) - 1
    ];

    const striker = playerState
        ? getPlayer(match, playerState.striker)
        : null;

    const nonStriker = playerState
        ? getPlayer(match, playerState.nonStriker)
        : null;

    const currentBowler = playerState
        ? getPlayer(match, playerState.currentBowler)
        : null;

    const overs = Math.floor((currentInnings.legalBalls || 0) / 6);
    const remainingBalls = (currentInnings.legalBalls || 0) % 6;

    const runRate = currentInnings.legalBalls > 0
        ? (
            currentInnings.runs /
            (currentInnings.legalBalls / 6)
        ).toFixed(2)
        : "0.00";

    if (loading) {
        return (
            <main className="container">
                <p>Loading match...</p>
            </main>
        );
    }

    if (error || !match) {
        return (
            <main className="container">
                <Link to="/">← Back to Matches</Link>
                <p className="error">{error || "Match not found."}</p>
            </main>
        );
    }

    const format = match.formatLabel ||
        (match.format === "T20" && isImportedMatch
            ? "T20I"
            : match.format);

    return (
        <main className="container match-centre-page">
            <Link to="/">← Back to Matches</Link>

            <h2>Match Centre</h2>

            {/* Match header */}
            <section className="match-card scoreboard">
                <div className="scoreboard-header">
                    <span>
                        {match.team1.name} vs {match.team2.name}
                    </span>

                    <span className={`status ${match.status}`}>
                        {match.status.toUpperCase()}
                    </span>
                </div>

                <p>
                    {match.series || "International Cricket"} · {format}
                </p>

                {match.matchDate && (
                    <p>{formatDate(match.matchDate)}</p>
                )}

                {match.venue && <p>Venue: {match.venue}</p>}

                {isImportedMatch ? (
                    <div className="innings-summary">
                        {[1, 2].map(number => {
                            const innings = match.innings?.[number - 1] || {};
                            const team = number === 1
                                ? match.team1
                                : match.team2;

                            return (
                                <div key={number} className="score-details">
                                    <strong>{team.name}</strong>
                                    <strong>
                                        {innings.runs ?? 0}/
                                        {innings.wickets ?? 0}
                                    </strong>
                                    <span>
                                        {Math.floor((innings.legalBalls || 0) / 6)}.
                                        {(innings.legalBalls || 0) % 6} overs
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                ) : (
                    <>
                        <p className="batting-team">
                            {battingTeam?.name} ({battingTeam?.shortName})
                        </p>

                        <h1 className="main-score">
                            {currentInnings.runs ?? 0}/
                            {currentInnings.wickets ?? 0}
                        </h1>

                        <div className="score-details">
                            <div>
                                <span>Overs</span>
                                <strong>{overs}.{remainingBalls}</strong>
                            </div>

                            <div>
                                <span>Run Rate</span>
                                <strong>{runRate}</strong>
                            </div>

                            <div>
                                <span>Innings</span>
                                <strong>{match.currentInnings || 1}</strong>
                            </div>

                            <div>
                                <span>Extras</span>
                                <strong>{currentInnings.extras || 0}</strong>
                            </div>
                        </div>

                        <p className="connection-status">
                            WebSocket: {connectionStatus}
                        </p>
                    </>
                )}

                {match.status === "completed" && match.result?.message && (
                    <h3>{match.result.message}</h3>
                )}
            </section>

            {/* Imported match information */}
            {isImportedMatch && (
                <section className="match-card scorecard-section">
                    <h3>Match Information</h3>

                    <p>
                        <strong>Series:</strong>{" "}
                        {match.series || "Not available"}
                    </p>

                    <p>
                        <strong>Venue:</strong>{" "}
                        {match.venue || "Not available"}
                    </p>

                    <p>
                        <strong>Toss:</strong>{" "}
                        {match.toss || "Not available"}
                    </p>

                    <p>
                        <strong>Player of the Match:</strong>{" "}
                        {match.playerOfMatch || "Not available"}
                    </p>
                </section>
            )}

            {/* Live-only features */}
            {!isImportedMatch && (
                <>
                    <section className="match-card live-players">
                        <h3>At the Crease</h3>

                        <div className="live-player-grid">
                            <div>
                                <span>Striker</span>
                                <strong>{striker?.name || "—"}</strong>
                            </div>

                            <div>
                                <span>Non-striker</span>
                                <strong>{nonStriker?.name || "—"}</strong>
                            </div>

                            <div>
                                <span>Bowler</span>
                                <strong>{currentBowler?.name || "—"}</strong>
                            </div>
                        </div>
                    </section>

                    <div className="match-actions">
                        <Link to={`/leaderboard/${matchId}`}>
                            View Match Leaderboard →
                        </Link>
                    </div>

                    <PredictionPanel
                        matchId={matchId}
                        user={user}
                        legalBalls={currentInnings.legalBalls || 0}
                        matchStatus={match.status}
                    />

                    <LiveChat
                        socket={socketConnection}
                        user={user}
                    />
                </>
            )}

            {/* Innings selector */}
            <section className="match-card innings-summary">
                <h3>Innings Scores</h3>

                {[1, 2].map(number => {
                    const innings = match.innings?.[number - 1] || {};
                    const team = number === 1
                        ? match.team1
                        : match.team2;

                    return (
                        <button
                            key={number}
                            type="button"
                            className={`innings-score-button ${selectedInnings === number ? "active" : ""
                                }`}
                            onClick={() => setScorecardInnings(number)}
                        >
                            <span className="innings-team">
                                <strong>
                                    {number === 1
                                        ? "1st Innings"
                                        : "2nd Innings"}
                                </strong>
                                <span>{team.name}</span>
                            </span>

                            <strong className="innings-total">
                                {innings.runs ?? 0}/{innings.wickets ?? 0}
                            </strong>

                            <small>
                                {Math.floor((innings.legalBalls || 0) / 6)}.
                                {(innings.legalBalls || 0) % 6} overs
                            </small>
                        </button>
                    );
                })}
            </section>

            {/* Batting scorecard */}
            <section className="match-card scorecard-section">
                <div className="scorecard-heading">
                    <div>
                        <h3>Batting Scorecard</h3>
                        <p>{selectedBattingTeam.name}</p>
                    </div>

                    <span className="scorecard-total">
                        {selectedInningsData.runs ?? 0}/
                        {selectedInningsData.wickets ?? 0}
                    </span>
                </div>

                <div className="scorecard-innings-switch">
                    <button
                        type="button"
                        className={selectedInnings === 1 ? "active" : ""}
                        onClick={() => setScorecardInnings(1)}
                    >
                        1st Innings
                    </button>

                    <button
                        type="button"
                        className={selectedInnings === 2 ? "active" : ""}
                        onClick={() => setScorecardInnings(2)}
                    >
                        2nd Innings
                    </button>
                </div>

                <div className="scorecard-table-wrapper">
                    <table className="scorecard-table">
                        <thead>
                            <tr>
                                <th>Batter</th>
                                <th>Dismissal</th>
                                <th>R</th>
                                <th>B</th>
                                <th>4s</th>
                                <th>6s</th>
                                <th>SR</th>
                            </tr>
                        </thead>

                        <tbody>
                            {battingScorecard.length === 0 ? (
                                <tr>
                                    <td colSpan="7">
                                        {isImportedMatch
                                            ? "Player scorecard data has not been imported yet."
                                            : "No batting data available."}
                                    </td>
                                </tr>
                            ) : (
                                battingScorecard.map((player, index) => {
                                    const name =
                                        player.name || player.playerName;

                                    const dismissal =
                                        typeof player.dismissal === "object"
                                            ? player.dismissal?.wicketType
                                            : player.dismissal;

                                    return (
                                        <tr
                                            key={
                                                player.playerId ||
                                                player.playerName ||
                                                index
                                            }
                                        >
                                            <td>
                                                <strong>{name}</strong>
                                                {player.role && (
                                                    <small className="player-role">
                                                        {player.role}
                                                    </small>
                                                )}
                                            </td>

                                            <td>
                                                {dismissal ||
                                                    (player.hasBatted
                                                        ? "Not out"
                                                        : "Did not bat")}
                                            </td>

                                            <td>{player.runs ?? 0}</td>
                                            <td>
                                                {player.ballsFaced ??
                                                    player.balls ?? 0}
                                            </td>
                                            <td>{player.fours ?? 0}</td>
                                            <td>{player.sixes ?? 0}</td>
                                            <td>{player.strikeRate ?? "0.00"}</td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>
            </section>

            {/* Bowling scorecard */}
            <section className="match-card scorecard-section">
                <h3>Bowling Scorecard — {selectedBowlingTeam.name}</h3>

                <div className="scorecard-table-wrapper">
                    <table className="scorecard-table">
                        <thead>
                            <tr>
                                <th>Bowler</th>
                                <th>O</th>
                                <th>M</th>
                                <th>R</th>
                                <th>W</th>
                                <th>Eco</th>
                            </tr>
                        </thead>

                        <tbody>
                            {bowlingScorecard.length === 0 ? (
                                <tr>
                                    <td colSpan="6">
                                        {isImportedMatch
                                            ? "Bowling scorecard data has not been imported yet."
                                            : "No bowling figures available."}
                                    </td>
                                </tr>
                            ) : (
                                bowlingScorecard.map((player, index) => (
                                    <tr
                                        key={
                                            player.playerId ||
                                            player.playerName ||
                                            index
                                        }
                                    >
                                        <td>
                                            <strong>
                                                {player.name ||
                                                    player.playerName}
                                            </strong>
                                            {player.role && (
                                                <small className="player-role">
                                                    {player.role}
                                                </small>
                                            )}
                                        </td>

                                        <td>{player.overs || "0.0"}</td>
                                        <td>{player.maidens ?? 0}</td>
                                        <td>
                                            {player.runsConceded ??
                                                player.runs ?? 0}
                                        </td>
                                        <td>{player.wickets ?? 0}</td>
                                        <td>{player.economy ?? "0.00"}</td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </section>

            {/* Ball-by-ball commentary for simulator matches */}
            {!isImportedMatch && (
                <section className="match-card">
                    <h3>
                        Ball-by-Ball Commentary — {battingTeam?.name}
                    </h3>

                    {currentBalls.length === 0 && (
                        <p>No deliveries available.</p>
                    )}

                    <div className="ball-list">
                        {[...currentBalls]
                            .sort((a, b) => b.seq - a.seq)
                            .map(ball => {
                                const displayBall =
                                    getDisplayBallNumber(ball, currentBalls);

                                const extraLabel =
                                    ball.extraType === "no-ball"
                                        ? " NB"
                                        : ball.extraType === "wide"
                                            ? " WD"
                                            : "";

                                return (
                                    <div
                                        className="ball-item"
                                        key={ball.seq}
                                    >
                                        <strong>
                                            {ball.over}.{displayBall}
                                            {extraLabel}
                                        </strong>

                                        <span>
                                            {ball.isWicket
                                                ? "WICKET"
                                                : ball.extraType
                                                    ? ball.extraType.toUpperCase()
                                                    : `${ball.runs} runs`}
                                        </span>

                                        <span>
                                            {ball.commentary ||
                                                "Delivery completed"}
                                        </span>
                                    </div>
                                );
                            })}
                    </div>
                </section>
            )}
        </main>
    );
}

export default MatchCentre;
