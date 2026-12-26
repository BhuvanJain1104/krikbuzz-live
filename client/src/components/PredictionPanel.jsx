import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { submitPrediction } from "../services/predictionService";

function PredictionPanel({ matchId, user, legalBalls, matchStatus }) {
    const [selectedBucket, setSelectedBucket] = useState("");
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const [submitted, setSubmitted] = useState(false);

    const currentOver = Math.floor(legalBalls / 6);
    const currentBall = legalBalls % 6;
    const isOverStarted = currentBall > 0;
    const isLocked = isOverStarted || submitted;
    useEffect(() => {
        setSelectedBucket("");
        setMessage("");
        setError("");
        setSubmitted(false);
    }, [currentOver]);
    const handleSubmit = async () => {
        if (!selectedBucket) {
            setError("Please select a prediction.");
            return;
        }

        setLoading(true);
        setError("");
        setMessage("");

        try {
            const data = await submitPrediction(matchId, selectedBucket);

            setSubmitted(true);
            setMessage(data.message || "Prediction submitted successfully!");
        } catch (err) {
            const status = err.response?.status;
            const errorMessage = err.response?.data?.message;

            if (status === 409) {
                setError(errorMessage || "Predictions for this over are locked.");
                setSubmitted(true);
            } else {
                setError(
                    errorMessage || "Could not submit prediction. Please try again."
                );
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <section className="prediction-panel">
            <h2>Predict the Next Over</h2>

            {!user ? (
                <p>
                    <Link to="/login">Login</Link> to submit your prediction.
                </p>
            ) : matchStatus !== "live" ? (
                <p>Predictions are available only during live matches.</p>
            ) : submitted ? (
                <p className="prediction-success">{message}</p>
            ) : (
                <>
                    <p>
                        Predict the total runs in over {currentOver + 1}.
                    </p>

                    <div className="prediction-options">
                        {["0-5", "6-10", "11+"].map((bucket) => (
                            <button
                                key={bucket}
                                type="button"
                                className={
                                    selectedBucket === bucket
                                        ? "prediction-option selected"
                                        : "prediction-option"
                                }
                                onClick={() => setSelectedBucket(bucket)}
                                disabled={loading || isLocked}
                            >
                                {bucket} runs
                            </button>
                        ))}
                    </div>
                    {isLocked ? (
                        <p className="error">
                            Predictions for this over are locked.
                        </p>
                    ) : (
                        error && <p className="error">{error}</p>
                    )}
                    <button
                        type="button"
                        className="prediction-submit"
                        onClick={handleSubmit}
                        disabled={loading || !selectedBucket || isLocked}
                    >
                        {loading ? "Submitting..." : "Submit Prediction"}
                    </button>
                </>
            )}

            <p className="prediction-scoring">
                Correct: 10 points | Adjacent: 3 points | Other: 0 points
            </p>
        </section>
    );
}

export default PredictionPanel;
