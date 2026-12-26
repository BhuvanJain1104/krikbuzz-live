
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { loginUser, signupUser } from "../services/authService";

function Auth({ onLogin }) {
    const [isSignup, setIsSignup] = useState(false);

    const [formData, setFormData] = useState({
        name: "",
        email: "",
        password: ""
    });

    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const navigate = useNavigate();

    const handleChange = (event) => {
        setFormData({
            ...formData,
            [event.target.name]: event.target.value
        });
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        setError("");
        setLoading(true);

        try {
            const data = isSignup
                ? await signupUser(formData)
                : await loginUser({
                    email: formData.email,
                    password: formData.password
                });

            sessionStorage.setItem("token", data.token);
            onLogin(data.user);

            navigate("/");
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Authentication failed. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <main className="container auth-container">
            <div className="match-card auth-card">
                <Link to="/">← Back to Matches</Link>

                <h2>{isSignup ? "Create Account" : "Welcome Back"}</h2>

                <p>
                    {isSignup
                        ? "Join Krikbuzz Live and start predicting matches."
                        : "Login to submit your match predictions."}
                </p>

                <form onSubmit={handleSubmit}>
                    {isSignup && (
                        <input
                            type="text"
                            name="name"
                            placeholder="Full name"
                            value={formData.name}
                            onChange={handleChange}
                            required
                        />
                    )}

                    <input
                        type="email"
                        name="email"
                        placeholder="Email address"
                        value={formData.email}
                        onChange={handleChange}
                        required
                    />

                    <input
                        type="password"
                        name="password"
                        placeholder="Password (minimum 8 characters)"
                        value={formData.password}
                        onChange={handleChange}
                        minLength={8}
                        required
                    />

                    {error && <p className="error">{error}</p>}

                    <button type="submit" disabled={loading}>
                        {loading
                            ? "Please wait..."
                            : isSignup
                                ? "Create Account"
                                : "Login"}
                    </button>
                </form>

                <p className="auth-switch">
                    {isSignup
                        ? "Already have an account?"
                        : "Don't have an account?"}

                    <button
                        type="button"
                        className="text-button"
                        onClick={() => {
                            setIsSignup(!isSignup);
                            setError("");
                        }}
                    >
                        {isSignup ? "Login" : "Sign up"}
                    </button>
                </p>
            </div>
        </main>
    );
}

export default Auth;
