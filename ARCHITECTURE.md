# Krikbuzz Live — System Architecture

## 1. Overview

Krikbuzz Live is a mobile-first, real-time cricket match centre designed to deliver live scores, ball-by-ball updates, fan predictions, leaderboards, realtime chat and AI-powered match insights.

The application follows a client-server architecture with a React frontend, Node.js backend, MongoDB database and Socket.IO for realtime communication.

The system is being developed for India AI Open – Round 2.

## 2. Technology Stack

| Component | Technology | Responsibility |
|---|---|---|
| Frontend | React + Vite | User interface |
| Backend | Node.js | Server runtime |
| API | Express.js | REST endpoints |
| Database | MongoDB Atlas | Persistent data storage |
| ODM | Mongoose | Database schemas and queries |
| Realtime | Socket.IO | Bidirectional communication |
| Authentication | JWT | User authentication |
| Password Security | bcryptjs | Password hashing |
| AI | Gemini (planned) | Commentary, Q&A and moderation |

## 3. High-Level Architecture

```mermaid
flowchart TD
    A[Fan / Admin] <--> B[React + Vite Frontend]

    B --> C[Express REST API]
    B <--> D[Socket.IO Hub]

    C --> E[Authentication]
    C --> F[Match and Prediction Services]
    C --> G[Chat and Ask Services]

    D <--> H[Match Event Broadcaster]

    H --> I[Ball Simulator]

    E --> J[(MongoDB Atlas)]
    F --> J
    G --> J
    H --> J

    G --> K[Gemini AI Services]
    H --> K
```

This represents the intended complete architecture. Components marked as planned will be implemented and verified during development.

## 4. Frontend Architecture

The frontend uses React with Vite.

Responsibilities:

- Display live match information.
- Show ball-by-ball commentary.
- Allow users to submit predictions.
- Display prediction leaderboards.
- Support realtime fan chat.
- Provide an Ask the Match interface.
- Handle loading, error and empty states.

The frontend communicates with the backend through REST APIs and realtime Socket.IO connections.

## 5. Backend Architecture

The backend uses Node.js and Express.js.

The server follows a modular structure:

```text
server/
│
├── config/
│   └── db.js
│
├── controllers/
│   └── authController.js
│
├── middleware/
│
├── models/
│   └── User.js
│
├── routes/
│   └── authRoutes.js
│
├── services/
│
├── sockets/
│
├── utils/
│
├── .env
├── .env.example
├── package.json
└── server.js
```

### Responsibilities

- `config`: Database configuration.
- `controllers`: Handle incoming API requests.
- `middleware`: Authentication, authorization and request validation.
- `models`: MongoDB data schemas.
- `routes`: API endpoint definitions.
- `services`: Business logic, simulation and AI integration.
- `sockets`: Realtime event handling.
- `utils`: Reusable helper functions.

## 6. Database Design

MongoDB Atlas is used for persistent storage.

### Planned collections

| Collection | Purpose |
|---|---|
| users | Fan and admin accounts |
| matches | Match information and scoreboard |
| balls | Individual delivery records |
| predictions | Fan predictions and scores |
| chats | Fan chat messages |

### User model — Implemented

The User schema contains:

- `_id`
- `name`
- `email`
- `password`
- `role`
- `createdAt`
- `updatedAt`

Passwords are hashed using bcryptjs before storage.

The role field supports `fan` and `admin`.

### Ball model — Planned

Each delivery will contain:

- `matchId`
- `seq`
- `innings`
- `over`
- `ball`
- `runs`
- `extras`
- `wicket`
- `commentary`
- `createdAt`

The sequence number will uniquely identify the order of deliveries within a match.

A unique compound index on `matchId` and `seq` will prevent duplicate delivery sequence numbers.

### Prediction model — Planned

Prediction records will contain:

- `userId`
- `matchId`
- `innings`
- `over`
- `bucket`
- `points`
- `createdAt`

A unique index on `userId`, `matchId`, `innings` and `over` will prevent duplicate predictions.

### Chat model — Planned

Chat records will contain:

- `userId`
- `matchId`
- `text`
- `createdAt`

## 7. Realtime Communication

Socket.IO will handle realtime communication between the server and connected fans.

### Ball delivery flow

1. The ball simulator generates a delivery.
2. The backend validates the delivery.
3. A monotonically increasing sequence number is assigned.
4. The delivery is stored in MongoDB.
5. The scoreboard is updated.
6. The server broadcasts the ball event to connected fans.
7. AI commentary is generated asynchronously.

The AI process must never block delivery broadcasting.

### Reconnection and missed-ball recovery

Every client maintains its latest processed sequence number.

When a fan reconnects, the client supplies its last sequence number.

The server retrieves all stored balls after that sequence number in ascending order.

The server must ensure that replayed events are delivered before newer live events, without gaps or duplicates.

The implementation will use an ordered replay-and-live handoff rather than relying on an independent database query and live subscription without synchronization.

### Realtime contract

WebSocket endpoint:

`/ws?matchId=demo&since=0`

Ball events use the following structure:

```json
{
  "type": "ball",
  "seq": 1
}
```

The complete event will include the delivery information and match data.

## 8. Ball Simulator

The application will include an always-live demo match with ID `demo`.

Simulator requirements:

- Generate at least one delivery every three seconds.
- Continue running in a loop.
- Assign increasing sequence numbers.
- Store every delivery.
- Maintain correct scoreboard calculations.
- Count legal deliveries when calculating overs.
- Support administrative simulation controls.

The simulator is intended to provide a continuous demonstration without depending on an external cricket data provider.

## 9. Authentication and Authorization

Authentication uses JSON Web Tokens.

### Signup flow

1. Receive registration details.
2. Validate user input.
3. Check whether the email already exists.
4. Hash the password with bcryptjs.
5. Store the user in MongoDB.
6. Generate a JWT.
7. Return the token and user information.

### Login flow

1. Receive email and password.
2. Find the registered user.
3. Compare the submitted password with the stored hash.
4. Generate a JWT after successful verification.
5. Return authentication information.

### Roles

**Fan**
- View matches.
- Submit predictions.
- Participate in chat.
- Ask match-related questions.

**Admin**
- Perform administrative match operations.
- Trigger the protected simulation endpoint.

Role authorization will be enforced by backend middleware rather than trusting frontend role information.

## 10. Predictions and Leaderboard

Fans will predict the total runs scored in the next over.

Supported prediction buckets:

- `0-5`
- `6-10`
- `11+`

Predictions will lock when the corresponding over starts.

Scoring:

- Correct bucket: 10 points.
- Adjacent bucket: 3 points.
- Other bucket: 0 points.

The leaderboard will calculate and display accumulated prediction scores.

Database uniqueness constraints and server-side locking will prevent duplicate or late submissions.

## 11. Fan Chat and AI Moderation

Fan chat will support realtime communication within a match.

Requirements:

- Maximum five messages per user in ten seconds.
- Server-side rate limiting.
- AI moderation before accepting a message.
- Rejected abusive messages return HTTP 422.
- Accepted messages are persisted and broadcast to the relevant match room.

AI moderation failures will be handled safely without silently accepting unmoderated messages.

## 12. AI Integration

Gemini is the planned AI provider.

### AI Commentary

The AI will generate one short commentary line for each ball.

Input will be restricted to the delivery data and relevant match context.

Commentary generation will run asynchronously so it does not delay score updates or realtime broadcasting.

### Ask the Match

Ask the Match will answer questions using stored match information.

Examples:

- Who is the top scorer?
- How many runs has the team scored?
- How many wickets have fallen?

Answers will be generated from retrieved database information.

The AI must not invent statistics when the database does not contain sufficient information.

Unsupported questions will receive an appropriate refusal.

### AI Guardrails

- Use stored match data as the factual source.
- Do not invent player statistics.
- Refuse questions that cannot be answered from available data.
- Separate AI-generated commentary from authoritative scoreboard information.

## 13. Scalability and Performance

The initial implementation will use a single Node.js server and Socket.IO instance.

Potential scaling improvements:

- Redis Pub/Sub for communication across multiple server instances.
- Database indexes for efficient match and ball queries.
- Efficient event broadcasting.
- Pagination for historical ball feeds.
- Separate asynchronous AI processing.
- Horizontal scaling of the realtime infrastructure.

At high fan counts, WebSocket connections and event fan-out will likely become major scaling bottlenecks.

Redis-based distribution and load balancing will be considered as the system scales.

## 14. Engineering Trade-offs

### MongoDB instead of a relational database

MongoDB provides flexible document structures and works naturally with delivery and event records.

### Socket.IO instead of manual polling

Socket.IO provides persistent connections, event-based communication and reconnection support.

### Simulator instead of an external cricket API

A custom simulator provides predictable, continuous demo data and makes testing independent of external providers.

### Asynchronous AI processing

AI generation can introduce latency. Keeping it separate from the live delivery path protects the realtime experience.

## 15. Current Implementation Status

| Component | Status |
|---|---|
| React + Vite setup | Implemented |
| Express server | Implemented |
| MongoDB Atlas connection | Implemented |
| User schema | Implemented |
| Signup and login | Implemented |
| JWT generation | Implemented |
| JWT authorization middleware | Pending |
| Match and ball models | Pending |
| Ball simulator | Pending |
| Realtime replay and broadcast | Pending |
| Predictions and leaderboard | Pending |
| Fan chat and moderation | Pending |
| AI commentary and Q&A | Pending |
| Deployment | Pending |

This document will be updated as implementation progresses.

---

**Project:** Krikbuzz Live  
**Challenge:** India AI Open – Round 2  
**Repository:** https://github.com/BhuvanJain1104/krikbuzz-live