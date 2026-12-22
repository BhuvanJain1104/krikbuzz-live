# 🏏 Krikbuzz Live

**A real-time cricket match centre built for fans.**

Krikbuzz Live is a mobile-first cricket application designed to bring live match updates, ball-by-ball commentary, fan predictions, leaderboards, realtime chat and AI-powered match insights into one platform.

The goal is to deliver a fast, interactive match experience where fans can follow every delivery and engage with other cricket enthusiasts.

## 🚀 Project Status

Currently under development as part of India AI Open – Round 2.

### Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React.js + Vite |
| Backend | Node.js + Express.js |
| Database | MongoDB Atlas |
| ODM | Mongoose |
| Realtime | Socket.IO |
| Authentication | JWT |
| Password Security | bcryptjs |
| AI Integration | Gemini (planned/in development) |

## ✨ Planned Features

- User registration and login.
- Role-based authentication (Fan and Admin).
- Live cricket scoreboard.
- Ball-by-ball match updates.
- Automatic demo match simulator.
- Realtime WebSocket communication.
- Over-by-over fan predictions.
- Live prediction leaderboard.
- Realtime fan chat.
- AI-powered commentary.
- Ask the Match – grounded cricket Q&A.
- AI moderation for fan chat.

## 📁 Project Structure

```text
krikbuzz-live/
│
├── client/
│   ├── public/
│   ├── src/
│   └── package.json
│
├── server/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── services/
│   ├── sockets/
│   ├── utils/
│   ├── .env.example
│   ├── server.js
│   └── package.json
│
├── .gitignore
└── README.md
```

## ⚙️ Getting Started

### Prerequisites

- Node.js (22 recommended for this project)
- npm
- MongoDB Atlas account
- Git

### 1. Clone the repository

```bash
git clone https://github.com/BhuvanJain1104/krikbuzz-live.git
cd krikbuzz-live
```

### 2. Setup the backend

```bash
cd server
npm install
```

Create a `.env` file inside the `server` directory using `.env.example` as a reference.

Configure the required environment variables:

```env
PORT=5000
CLIENT_URL=http://localhost:5173
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_secure_random_secret
GEMINI_API_KEY=your_gemini_api_key
```

Never commit your actual `.env` file or credentials.

Start the backend:

```bash
npm run dev
```

The backend runs at:

`http://localhost:5000`

### 3. Setup the frontend

Open another terminal:

```bash
cd client
npm install
npm run dev
```

The frontend runs at:

`http://localhost:5173`

## 🔌 API Endpoints

### Currently implemented

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Backend health check |
| POST | `/api/auth/signup` | Register a user |
| POST | `/api/auth/login` | Authenticate a user |

### Required endpoints under development

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/matches` | Get matches |
| GET | `/api/matches/:id/balls` | Get ball history |
| POST | `/api/matches/:id/predictions` | Submit prediction |
| GET | `/api/matches/:id/leaderboard` | Get leaderboard |
| POST | `/api/matches/:id/chat` | Send chat message |
| POST | `/api/matches/:id/ask` | Ask the match |
| POST | `/api/matches/:id/simulate` | Admin match simulation |

WebSocket endpoint:

`/ws?matchId=demo&since=0`

The realtime contract and implementation will be documented as development progresses.

## 🧪 Testing

Testing is being developed alongside the application.

Planned coverage includes:

- Authentication and authorization.
- Match scoring and ball sequencing.
- WebSocket delivery and reconnect replay.
- Prediction locking and scoring.
- Chat rate limiting and moderation.
- AI response grounding.

Test commands will be added as automated test suites are implemented.

## 📋 Feature Status

| Feature | Status |
|---|---|
| React + Vite setup | Completed |
| Express backend setup | Completed |
| MongoDB Atlas connection | Completed |
| User database model | Completed |
| Signup API | Implemented |
| Login API | Implemented |
| JWT middleware | Pending |
| Match simulator | Pending |
| WebSocket live feed | Pending |
| Predictions | Pending |
| Leaderboard | Pending |
| Fan chat | Pending |
| AI features | Pending |
| Deployment | Pending |

## 🏗️ Architecture

The application follows a client-server architecture.

- React handles the user interface.
- Express exposes REST APIs.
- MongoDB Atlas stores application data.
- Socket.IO handles realtime communication.
- AI services provide commentary, moderation and match Q&A.

See [ARCHITECTURE.md](./ARCHITECTURE.md) for the detailed system design. This document will be expanded as the architecture is implemented.

## 🤖 AI Usage Log

AI tools are intended to support the following application features:

- Ball-by-ball commentary generated from match events.
- Match-related question answering using stored match data.
- Fan chat moderation.

Actual models, prompts, grounding methods, moderation behaviour and limitations will be documented here after implementation.

## 🔐 Security

- Passwords are hashed using bcryptjs.
- Authentication uses JWT.
- Environment secrets are kept outside version control.
- Role-based authorization will protect administrative operations.
- API rate limiting is used for authentication requests.

## 📌 Submission

Built for **India AI Open – Round 2**.

Repository: https://github.com/BhuvanJain1104/krikbuzz-live

---

*Built with ❤️ for cricket fans.*