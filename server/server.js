
const express = require("express");
const http = require("http");
const cors = require("cors");
const helmet = require("helmet");
const dotenv = require("dotenv");
const { Server } = require("socket.io");
const connectDB = require("./config/db");
const dns = require("node:dns");
const authRoutes = require("./routes/authRoutes");
dns.setServers(["8.8.8.8", "8.8.4.4"]);
// Load environment variables first
dotenv.config();

const app = express();
const server = http.createServer(app);

// Middleware
app.use(helmet());

app.use(cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173"
}));

app.use(express.json());
app.use("/api/auth", authRoutes);
// Socket.IO initialization
const io = new Server(server, {
    cors: {
        origin: process.env.CLIENT_URL || "http://localhost:5173",
        methods: ["GET", "POST"]
    }
});

// WebSocket connection
io.on("connection", (socket) => {
    console.log("Fan connected:", socket.id);

    socket.on("disconnect", () => {
        console.log("Fan disconnected:", socket.id);
    });
});

// Health API
app.get("/api/health", (req, res) => {
    res.status(200).json({
        status: "ok"
    });
});

// Start server only after MongoDB connects
const PORT = process.env.PORT || 5000;

const startServer = async () => {
    try {
        await connectDB();

        server.listen(PORT, () => {
            console.log(`Krikbuzz Live server running on port ${PORT}`);
        });
    } catch (error) {
        console.error("Server startup failed:", error.message);
        process.exit(1);
    }
};

startServer();
