
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";

function LiveChat({ socket, user }) {
    const [messages, setMessages] = useState([]);
    const [text, setText] = useState("");
    const [authStatus, setAuthStatus] = useState(
        user ? "authenticating" : "guest"
    );
    const [error, setError] = useState("");

    const messagesEndRef = useRef(null);

    // Automatically scroll to the latest message
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({
            behavior: "smooth"
        });
    }, [messages]);

    useEffect(() => {
        if (!socket) return;

        const authenticate = () => {
            if (!user) {
                setAuthStatus("guest");
                return;
            }

            const token = sessionStorage.getItem("token");

            if (!token) {
                setAuthStatus("guest");
                return;
            }

            setAuthStatus("authenticating");

            socket.send(JSON.stringify({
                type: "auth",
                token
            }));
        };

        const handleOpen = () => {
            // Request saved messages for this match
            socket.send(JSON.stringify({
                type: "chat:history"
            }));

            authenticate();
        };

        const handleMessage = (event) => {
            try {
                const data = JSON.parse(event.data);

                // Authentication successful
                if (data.type === "auth:success") {
                    setAuthStatus("authenticated");
                    setError("");
                }

                // Authentication failed
                if (data.type === "auth:error") {
                    setAuthStatus("error");
                    setError(data.message);
                }

                // Receive a new live message
                if (
                    data.type === "chat:message" &&
                    data.message
                ) {
                    setMessages((previousMessages) => {
                        if (
                            previousMessages.some(
                                (message) =>
                                    message.id === data.message.id
                            )
                        ) {
                            return previousMessages;
                        }

                        return [
                            ...previousMessages,
                            data.message
                        ];
                    });
                }

                // Receive saved chat history
                if (data.type === "chat:history") {
                    setMessages((previousMessages) => {
                        const combined = [
                            ...(data.messages || []),
                            ...previousMessages
                        ];

                        const uniqueMessages = Array.from(
                            new Map(
                                combined.map((message) => [
                                    message.id,
                                    message
                                ])
                            ).values()
                        );

                        return uniqueMessages.sort(
                            (a, b) =>
                                new Date(a.createdAt) -
                                new Date(b.createdAt)
                        );
                    });
                }

                // Chat errors from backend
                if (data.type === "chat:error") {
                    setError(data.message);
                }

            } catch (err) {
                console.error(
                    "Invalid chat message:",
                    err
                );
            }
        };

        socket.addEventListener("open", handleOpen);
        socket.addEventListener("message", handleMessage);

        // Handle a socket that connected before this component mounted
        if (socket.readyState === WebSocket.OPEN) {
            handleOpen();
        }

        return () => {
            socket.removeEventListener("open", handleOpen);
            socket.removeEventListener("message", handleMessage);
        };
    }, [socket, user]);

    // Send a new chat message
    const handleSend = (event) => {
        event.preventDefault();
        setError("");

        const message = text.trim();

        if (!message) return;

        if (
            !socket ||
            socket.readyState !== WebSocket.OPEN
        ) {
            setError("Chat connection is unavailable.");
            return;
        }

        if (authStatus !== "authenticated") {
            setError(
                "Please wait for authentication or log in again."
            );
            return;
        }

        if (message.length > 300) {
            setError(
                "Message cannot exceed 300 characters."
            );
            return;
        }

        socket.send(JSON.stringify({
            type: "chat:send",
            text: message
        }));

        setText("");
    };

    return (
        <section className="live-chat match-card">

            {/* Chat Header */}
            <div className="live-chat-header">
                <div>
                    <span className="chat-eyebrow">
                        FAN ZONE
                    </span>

                    <h3>Live Match Chat</h3>

                    <p>
                        Share your thoughts with other fans.
                    </p>
                </div>

                <span className="chat-live-indicator">
                    <span className="chat-live-dot"></span>
                    LIVE
                </span>
            </div>

            {/* Chat Messages */}
            <div className="chat-messages">

                {messages.length === 0 ? (
                    <div className="chat-empty">
                        <span className="chat-empty-icon">
                            💬
                        </span>

                        <strong>No messages yet</strong>

                        <p>
                            Be the first to start the conversation!
                        </p>
                    </div>
                ) : (
                    messages.map((message) => (
                        <div
                            className={`chat-message ${
                                user &&
                                message.userId === user.id
                                    ? "own-message"
                                    : ""
                            }`}
                            key={message.id}
                        >
                            <div className="chat-avatar">
                                {message.name
                                    ?.charAt(0)
                                    .toUpperCase() || "F"}
                            </div>

                            <div className="chat-message-content">

                                <div className="chat-message-meta">
                                    <strong>
                                        {message.name}
                                    </strong>

                                    <span>
                                        {new Date(
                                            message.createdAt
                                        ).toLocaleTimeString(
                                            "en-IN",
                                            {
                                                hour: "2-digit",
                                                minute: "2-digit"
                                            }
                                        )}
                                    </span>
                                </div>

                                <p>{message.text}</p>

                            </div>
                        </div>
                    ))
                )}

                {/* Scroll target */}
                <div ref={messagesEndRef} />

            </div>

            {/* Error Message */}
            {error && (
                <p
                    className="chat-error"
                    role="alert"
                >
                    {error}
                </p>
            )}

            {/* Authenticated User Input */}
            {user ? (
                <form
                    className="chat-input-form"
                    onSubmit={handleSend}
                >
                    <div className="chat-input-wrapper">
                        <input
                            type="text"
                            value={text}
                            onChange={(event) =>
                                setText(event.target.value)
                            }
                            placeholder={
                                authStatus === "authenticated"
                                    ? "Write a message..."
                                    : "Connecting to chat..."
                            }
                            maxLength={300}
                            disabled={
                                authStatus !== "authenticated"
                            }
                        />

                        <span className="chat-character-count">
                            {text.length}/300
                        </span>
                    </div>

                    <button
                        type="submit"
                        disabled={
                            authStatus !== "authenticated" ||
                            !text.trim()
                        }
                        aria-label="Send message"
                    >
                        Send
                    </button>
                </form>
            ) : (
                /* Guest Login Prompt */
                <div className="chat-login-prompt">
                    <p>Join the conversation!</p>

                    <Link to="/login">
                        Login to send messages →
                    </Link>
                </div>
            )}

        </section>
    );
}

export default LiveChat;
