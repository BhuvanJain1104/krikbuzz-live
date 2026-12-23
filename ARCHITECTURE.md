# Krikbuzz Live — System Architecture

## 1. Overview

Krikbuzz Live is a mobile-first, real-time cricket match centre designed to deliver live scores, ball-by-ball updates, fan predictions, leaderboards, realtime chat and AI-powered match insights.

The application follows a client-server architecture with a React frontend, Node.js backend, MongoDB database and standard WebSocket communication.

The system is being developed for **India AI Open – Round 2**.

## 2. Technology Stack

| Component | Technology | Responsibility |
|---|---|---|
| Frontend | React + Vite | User interface |
| Backend | Node.js | Server runtime |
| API | Express.js | REST endpoints |
| Database | MongoDB Atlas | Persistent data storage |
| ODM | Mongoose | Database schemas and queries |
| Realtime | WebSocket (`ws`) | Live event communication |
| Authentication | JWT | User authentication |
| Password Security | bcryptjs | Password hashing |
| AI | Gemini (planned) | Commentary, Q&A and moderation |

## 3. High-Level Architecture

```mermaid
flowchart TD
    A[Fan / Admin] <--> B[React + Vite Frontend]

    B --> C[Express REST API]
    B <--> D[WebSocket Endpoint /ws]

    C --> E[Authentication and Authorization]
    C --> F[Match Controller and Services]
    C --> G[Future Prediction and Chat Services]

    F --> H[Match Simulator]
    H --> I[Match Service]
    I --> J[(MongoDB Atlas)]

    I --> K[WebSocket Broadcaster]
    K --> D

    G --> L[Future Gemini AI Services]
    L --> J
```

The diagram represents the current architecture and planned extensions. Prediction, chat and AI services are not yet implemented.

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

The frontend communicates with the backend through REST APIs and WebSocket connections.

## 5. Backend Architecture

The backend uses Node.js and Express.js.

The current server structure is:

```text
server/
│
├── config/
│   └── db.js
│
├── controllers/
│   ├── authController.js
│   └── matchController.js
│
├── middleware/
│   └── authMiddleware.js
│
├── models/
│   ├── User.js
│   ├── Match.js
│   └── Ball.js
│
├── routes/
│   ├── authRoutes.js
│   └── matchRoutes.js
│
├── scripts/
│   ├── seedMatch.js
│   └── testing and maintenance scripts
│
├── services/
│   ├── matchService.js
│   ├── ballGenerator.js
│   └── matchResultService.js
│
├── socket/
│   ├── socketManager.js
│   └── websocketServer.js
│
├── .env.example
├── server.js
└── package.json
```

### Responsibilities

- `config`: Database configuration.
- `controllers`: Handle incoming API requests.
- `middleware`: Authentication and authorization.
- `models`: MongoDB data schemas.
- `routes`: API endpoint definitions.
- `services`: Match business logic, ball generation and result calculation.
- `socket`: WebSocket connection management and event broadcasting.
- `scripts`: Database seeding, testing and maintenance.

## 6. Database Design

MongoDB Atlas is used for persistent storage.

### Collections

| Collection | Purpose | Status |
|---|---|---|
| users | Fan and admin accounts | Implemented |
| matches | Match information and scoreboard | Implemented |
| balls | Individual delivery records | Implemented |
| predictions | Fan predictions and scores | Planned |
| chats | Fan chat messages | Planned |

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

### Match model — Implemented

The Match schema contains:

- `matchId`
- `team1`
- `team2`
- `status`
- `currentInnings`
- `innings`
- `lastSeq`
- `result`
- `createdAt`
- `updatedAt`

The innings data maintains runs, wickets, legal deliveries and extras.

The `lastSeq` field tracks the latest ball sequence number for a match.

### Ball model — Implemented

Each delivery contains:

- `matchId`
- `seq`
- `innings`
- `over`
- `ball`
- `runs`
- `batsmanRuns`
- `extras`
- `extraType`
- `isWicket`
- `commentary`
- `createdAt`

Database indexes:

- Unique compound index on `matchId` and `seq`.
- Unique compound index on `matchId`, `innings`, `over` and `ball`.

These indexes prevent duplicate sequence numbers and duplicate delivery positions within a match.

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

The application uses the standard WebSocket protocol through the `ws` Node.js package.

### WebSocket endpoint

```text
/ws?matchId=demo&since=0
```

### Ball delivery flow

1. The ball simulator generates a delivery.
2. The match service assigns an increasing sequence number.
3. The ball and scoreboard update are saved in a MongoDB transaction.
4. The scoreboard is updated.
5. The saved ball event is broadcast to connected fans.
6. Future AI commentary will be generated asynchronously.

The database transaction ensures that the ball record and scoreboard update remain consistent.

### Ball event structure

```json
{
  "type": "ball",
  "seq": 1
}
```

The complete event also includes match ID, innings, over, ball, runs, extras, wicket information and commentary.

### Reconnection and missed-ball recovery

Every client maintains its latest processed sequence number.

When a fan reconnects, the client supplies its last sequence number using the `since` query parameter.

The server:

1. Retrieves all stored balls after the supplied sequence number.
2. Sorts historical events by increasing sequence number.
3. Buffers incoming live events while historical replay is in progress.
4. Sends any buffered events that are newer than the replayed events.
5. Switches the connection to normal live broadcasting.

This replay-and-live handoff prevents missed events and duplicate sequence delivery during reconnection.

## 8. Ball Simulator

The application includes an always-live demo match with ID `demo`.

Simulator implementation:

- Generates a delivery every three seconds.
- Runs automatically after server startup.
- Assigns increasing sequence numbers.
- Stores each delivery in MongoDB.
- Updates the scoreboard.
- Counts legal deliveries when calculating overs.
- Handles wickets and innings transitions.
- Determines the match result after the second innings.

The simulator supports a continuous demonstration without depending on an external cricket data provider.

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
- Submit predictions (planned).
- Participate in chat (planned).
- Ask match-related questions (planned).

**Admin**

- Perform administrative match operations.
- Access protected administrative routes.

Role authorization is enforced through backend middleware rather than trusting frontend role information.

## 10. Predictions and Leaderboard — Planned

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

## 11. Fan Chat and AI Moderation — Planned

Fan chat will support realtime communication within a match.

Requirements:

- Maximum five messages per user in ten seconds.
- Server-side rate limiting.
- AI moderation before accepting a message.
- Rejected abusive messages return HTTP 422.
- Accepted messages are persisted and broadcast to the relevant match.

## 12. AI Integration — Planned

Gemini is the planned AI provider.

### AI Commentary

The AI will generate short commentary lines for ball events.

Input will be restricted to delivery data and relevant match context.

Commentary generation will run asynchronously so it does not delay score updates or realtime broadcasting.

### Ask the Match

Ask the Match will answer questions using stored match information.

Examples:

- Who is the top scorer?
- How many runs has the team scored?
- How many wickets have fallen?

Answers will be generated from retrieved database information.

The AI must not invent statistics when the database does not contain sufficient information.

### AI Guardrails

- Use stored match data as the factual source.
- Do not invent player statistics.
- Refuse questions that cannot be answered from available data.
- Separate AI-generated commentary from authoritative scoreboard information.

## 13. Scalability and Performance

The current implementation uses a single Node.js server and WebSocket server.

Potential scaling improvements:

- Redis Pub/Sub for communication across multiple server instances.
- Database indexes for efficient match and ball queries.
- Efficient event broadcasting.
- Pagination for historical ball feeds.
- Separate asynchronous AI processing.
- Horizontal scaling of realtime infrastructure.

At high fan counts, WebSocket connections and event fan-out will likely become major scaling bottlenecks.

Redis-based distribution and load balancing will be considered as the system scales.

## 14. Engineering Trade-offs

### MongoDB instead of a relational database

MongoDB provides flexible document structures and works naturally with delivery and event records.

### Standard WebSocket instead of polling

Standard WebSocket communication provides persistent, bidirectional connections and supports the required sequence-based replay protocol.

### Simulator instead of an external cricket API

A custom simulator provides predictable, continuous demo data and makes testing independent of external providers.

### MongoDB transactions for match events

Ball insertion, sequence allocation and scoreboard updates are performed within a transaction to maintain data consistency.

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
| JWT generation and verification | Implemented |
| Role-based authorization | Implemented |
| Match and Ball models | Implemented |
| Match REST APIs | Implemented |
| Ball simulator | Implemented |
| Scoreboard and innings management | Implemented |
| WebSocket live broadcasting | Implemented |
| Historical replay and live handoff | Implemented |
| Match result calculation | Implemented |
| Predictions and leaderboard | Pending |
| Fan chat and moderation | Pending |
| AI commentary and Q&A | Pending |
| Frontend match experience | Pending |
| Deployment | Pending |

### Development Milestones

| Milestone | Description | Status |
|---|---|---|
| M1 | Authentication and roles | Completed |
| M2 | Ball sequence and scoreboard | Completed |
| M3 | WebSocket broadcasting and reconnect replay | Completed |
| M4 | Predictions and scoring | Pending |
| M5 | Fan chat and moderation | Pending |
| M6 | AI commentary and grounded Q&A | Pending |
| M7 | Responsive frontend and accessibility | Pending |

---

**Project:** Krikbuzz Live  
**Challenge:** India AI Open – Round 2  
**Repository:** https://github.com/BhuvanJain1104/krikbuzz-live