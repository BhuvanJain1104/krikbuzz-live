# 🏏 Krikbuzz Live

**A real-time cricket match centre built for fans.**

Krikbuzz Live is a mobile-first cricket application designed to bring live match updates, ball-by-ball commentary, fan predictions, leaderboards, realtime chat and AI-powered match insights into one platform.

The goal is to deliver a fast, interactive match experience where fans can follow every delivery and engage with other cricket enthusiasts.

## 🚀 Project Status

Currently under development as part of **India AI Open – Round 2**.

### Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React.js + Vite |
| Backend | Node.js + Express.js |
| Database | MongoDB Atlas |
| ODM | Mongoose |
| Realtime | WebSocket (`ws`) |
| Authentication | JWT |
| Password Security | bcryptjs |
| AI Integration | Gemini (planned) |

## ✨ Features

### Implemented

- User registration and login.
- JWT authentication and role-based authorization (Fan and Admin).
- MongoDB Atlas integration.
- Match and ball data models.
- Live match scoreboard.
- Persistent ball-by-ball events with sequential IDs.
- Automatic demo match simulator.
- WebSocket live broadcasting.
- Ordered historical replay when a fan reconnects.
- Automatic innings transitions.
- Match completion and result calculation.
- Match and ball-history REST APIs.

### Under Development

- Over-by-over fan predictions.
- Prediction locking and scoring.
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
│   ├── scripts/
│   ├── services/
│   ├── socket/
│   ├── .env.example
│   ├── server.js
│   └── package.json
│
├── .gitignore
├── README.md
└── ARCHITECTURE.md
```

## ⚙️ Getting Started

### Prerequisites

- Node.js 22 recommended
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

### Implemented endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Backend health check |
| POST | `/api/auth/signup` | Register a user |
| POST | `/api/auth/login` | Authenticate a user |
| GET | `/api/auth/me` | Get authenticated user |
| GET | `/api/matches` | Get available matches |
| GET | `/api/matches/:id/balls?since=0` | Get ball history after a sequence number |

### Planned endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/matches/:id/predictions` | Submit prediction |
| GET | `/api/matches/:id/leaderboard` | Get leaderboard |
| POST | `/api/matches/:id/chat` | Send chat message |
| POST | `/api/matches/:id/ask` | Ask the match |
| POST | `/api/matches/:id/simulate` | Admin match simulation |

### WebSocket

Endpoint:

```text
ws://localhost:5000/ws?matchId=demo&since=0
```

The WebSocket connection provides:

- Live ball events.
- Increasing sequence numbers.
- Historical replay after reconnecting.
- Ordered delivery of missed events before live updates resume.

Each ball event is sent with:

```json
{
  "type": "ball",
  "seq": 1
}
```

The actual event also includes match and delivery information.

## 🧪 Testing

Testing is being developed alongside the application.

Current development scripts cover:

- Ball event creation.
- Match service and scoreboard updates.
- Automatic ball generation.
- Innings transitions.
- Match result calculation.
- WebSocket broadcasting.
- Historical replay and reconnect-to-live behaviour.

The scripts are available in `server/scripts/`.

## 📋 Feature Status

| Feature | Status |
|---|---|
| React + Vite setup | Completed |
| Express backend setup | Completed |
| MongoDB Atlas connection | Completed |
| User database model | Completed |
| Signup and login APIs | Completed |
| JWT authentication | Completed |
| Role-based authorization | Completed |
| Match and Ball models | Completed |
| Match REST APIs | Completed |
| Automatic match simulator | Completed |
| Scoreboard and innings management | Completed |
| WebSocket live feed | Completed |
| Historical reconnect replay | Completed |
| Predictions | Pending |
| Leaderboard | Pending |
| Fan chat and moderation | Pending |
| AI features | Pending |
| Deployment | Pending |

## 🏗️ Architecture

The application follows a client-server architecture.

- React handles the user interface.
- Express exposes REST APIs.
- MongoDB Atlas stores application data.
- Mongoose manages database models.
- Standard WebSocket communication handles live match events.
- JWT secures authenticated routes.
- AI services are planned for commentary, moderation and match Q&A.

See [ARCHITECTURE.md](./ARCHITECTURE.md) for the detailed system design.

## 🤖 AI Usage Log

Planned AI capabilities:

- Ball-by-ball commentary generated from match events.
- Match-related question answering using stored match data.
- Fan chat moderation.

Actual models, prompts, grounding methods, moderation behaviour and limitations will be documented after implementation.

---

**Built for cricket fans. 🏏**