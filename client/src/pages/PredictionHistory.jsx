
import { useEffect, useState } from "react";
import { getMyPredictions } from "../services/predictionService";
import { formatIST } from "../utils/formatDate";

function PredictionHistory() {
    const [predictions, setPredictions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const fetchPredictions = async () => {
            try {
                const data = await getMyPredictions();
                setPredictions(data.predictions || []);
            } catch (err) {
                setError(
                    err.response?.data?.message ||
                    "Unable to load prediction history."
                );
            } finally {
                setLoading(false);
            }
        };

        fetchPredictions();
    }, []);

    const settled = predictions.filter(p => p.status === "settled").length;
    const pending = predictions.filter(p => p.status === "pending").length;
    const totalPoints = predictions.reduce(
        (total, p) => total + (p.points || 0), 0
    );

    if (loading) {
        return <p className="history-message">Loading predictions...</p>;
    }

    if (error) {
        return <p className="history-message error">{error}</p>;
    }

    return (
        <main className="prediction-history">
            <div className="history-header">
                <div>
                    <h1>My Prediction History</h1>
                    <p>Track your predictions and performance.</p>
                </div>
            </div>

            <section className="history-stats">
                <div className="history-stat-card">
                    <span>Total Predictions</span>
                    <h2>{predictions.length}</h2>
                </div>

                <div className="history-stat-card">
                    <span>Settled</span>
                    <h2>{settled}</h2>
                </div>

                <div className="history-stat-card">
                    <span>Pending</span>
                    <h2>{pending}</h2>
                </div>

                <div className="history-stat-card">
                    <span>Total Points</span>
                    <h2>{totalPoints}</h2>
                </div>
            </section>

            <section className="history-list">
                <h2>All Predictions</h2>

                {predictions.length === 0 ? (
                    <p className="history-empty">
                        You haven't submitted any predictions yet.
                    </p>
                ) : (
                    predictions.map(prediction => (
                        <article
                            key={prediction._id}
                            className="prediction-history-card"
                        >
                            <div className="history-card-top">
                                <div>
                                    <h3>{prediction.matchId}</h3>
                                    <span className="history-over">
                                        Innings {prediction.innings} · Over {prediction.over + 1}
                                    </span>
                                </div>

                                <span className={`history-status ${prediction.status}`}>
                                    {prediction.status}
                                </span>
                            </div>

                            <div className="history-card-details">
                                <div>
                                    <span>Predicted</span>
                                    <strong>{prediction.predictedBucket} runs</strong>
                                </div>

                                <div>
                                    <span>Actual runs</span>
                                    <strong>
                                        {prediction.actualRuns ?? "Awaiting result"}
                                    </strong>
                                </div>

                                <div>
                                    <span>Points earned</span>
                                    <strong className="history-points">
                                        {prediction.points}
                                    </strong>
                                </div>
                            </div>

                            <div className="history-card-footer">
                                <span>
                                    Submitted: {formatIST(prediction.createdAt)}
                                </span>
                            </div>
                        </article>
                    ))
                )}
            </section>
        </main>
    );
}

export default PredictionHistory;
