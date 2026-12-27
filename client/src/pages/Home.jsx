
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getMatches } from "../services/matchService";

const TEAM_FLAGS = {
    IND: "in", AUS: "au", ENG: "gb-eng", PAK: "pk",
    NZ: "nz", SA: "za", SL: "lk", BAN: "bd",
    AFG: "af", WI: "gb-wls", IRE: "ie", ZIM: "zw",
    NEP: "np", KUW: "kw", CAN: "ca", UGA: "ug",
    NAM: "na", UAE: "ae", JER: "je", ITA: "it",
    THA: "th", PHI: "ph", SIN: "sg", UZB: "uz", THA: "th",
    UZB: "uz"
};

const getFlagUrl = team => {
    const code = TEAM_FLAGS[team?.shortName];
    return code ? `https://flagcdn.com/w80/${code}.png` : null;
};

const formatOvers = balls =>
    `${Math.floor((balls || 0) / 6)}.${(balls || 0) % 6}`;

const formatMatchDate = date => {
    if (!date) return "";

    return new Date(date).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });
};

function TeamIdentity({ team }) {
    const flag = getFlagUrl(team);

    return (
        <div className="match-team-identity">
            {flag ? (
                <img
                    src={flag}
                    alt={`${team.name} flag`}
                    className="match-team-flag"
                    loading="lazy"
                />
            ) : (
                <span className="match-team-flag-fallback">🏏</span>
            )}

            <div>
                <strong>{team.name}</strong>
                <small>{team.shortName}</small>
            </div>
        </div>
    );
}

function MatchCard({ match }) {
    const first = match.innings?.[0] || {};
    const second = match.innings?.[1] || {};

    const completed = match.status === "completed";
    const format = match.formatLabel ||
        (match.format === "T20" && match.isHistorical ? "T20I" : match.format);

    return (
        <Link
            to={`/match/${match.matchId}`}
            className="match-card match-result-card"
        >
            <div className="match-card-top">
                <span className={`status ${match.status}`}>
                    {match.status.toUpperCase()}
                </span>

                <span className="match-format">{format}</span>
            </div>

            {match.series && (
                <small className="match-series">{match.series}</small>
            )}

            <div className="match-team-row">
                <TeamIdentity team={match.team1} />

                {completed && (
                    <div className="match-team-score">
                        <strong>
                            {first.runs ?? 0}/{first.wickets ?? 0}
                        </strong>
                        <small>{formatOvers(first.legalBalls)} overs</small>
                    </div>
                )}
            </div>

            <div className="match-team-row">
                <TeamIdentity team={match.team2} />

                {completed && (
                    <div className="match-team-score">
                        <strong>
                            {second.runs ?? 0}/{second.wickets ?? 0}
                        </strong>
                        <small>{formatOvers(second.legalBalls)} overs</small>
                    </div>
                )}
            </div>

            {completed ? (
                <div className="match-result-footer">
                    <span>🏆</span>

                    <div>
                        <strong>
                            {match.result?.winner
                                ? `${match.result.winner} won`
                                : "Match completed"}
                        </strong>

                        <small>{match.result?.message}</small>
                    </div>
                </div>
            ) : (
                <div className="match-live-footer">
                    <span>Match scheduled</span>
                </div>
            )}

            {match.matchDate && (
                <small className="match-date">
                    {formatMatchDate(match.matchDate)}
                </small>
            )}

            {match.venue && (
                <small className="match-venue">{match.venue}</small>
            )}

            <div className="match-card-link">
                View Match Centre <span>→</span>
            </div>
        </Link>
    );
}

function Home() {
    const [matches, setMatches] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const fetchMatches = useCallback(async () => {
        try {
            const data = await getMatches();
            setMatches(data.matches || []);
            setError("");
        } catch (err) {
            console.error("Failed to fetch matches:", err);
            setError("Unable to load matches. Please try again.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchMatches();

        const interval = setInterval(fetchMatches, 15000);

        return () => clearInterval(interval);
    }, [fetchMatches]);

    // Hide live matches from the homepage.
    const visibleMatches = matches.filter(
        match => match.status !== "live"
    );

    const completed = visibleMatches
        .filter(match => match.status === "completed")
        .sort((a, b) =>
            new Date(b.matchDate || b.createdAt) -
            new Date(a.matchDate || a.createdAt)
        );

    const upcoming = visibleMatches
        .filter(match => match.status === "upcoming")
        .sort((a, b) =>
            new Date(a.matchDate || a.createdAt) -
            new Date(b.matchDate || b.createdAt)
        );

    return (
        <main className="container matches-page">
            <div className="matches-page-heading">
                <div>
                    <h2>International Cricket</h2>
                    <p>Men's ODI and T20I results and fixtures</p>
                </div>

                <span className="matches-count">
                    {visibleMatches.length} Matches
                </span>
            </div>

            {loading && <p>Loading matches...</p>}

            {error && <p className="error">{error}</p>}

            {!loading && !error && (
                <>
                    <section>
                        <h2>Upcoming Matches</h2>

                        <div className="match-list">
                            {upcoming.length > 0 ? (
                                upcoming.map(match => (
                                    <MatchCard
                                        key={match._id}
                                        match={match}
                                    />
                                ))
                            ) : (
                                <p>No upcoming matches available.</p>
                            )}
                        </div>
                    </section>

                    <section>
                        <h2>Recent Results</h2>

                        <div className="match-list">
                            {completed.length > 0 ? (
                                completed.map(match => (
                                    <MatchCard
                                        key={match._id}
                                        match={match}
                                    />
                                ))
                            ) : (
                                <p>No completed results available yet.</p>
                            )}
                        </div>
                    </section>
                </>
            )}
        </main>
    );
}

export default Home;
