# CortexAI

A multi-agent AI assistant. Every prompt runs through a LangGraph state graph that routes it to a specialist agent (chat, search, coding, image, PDF, PPT), sitting behind a small Node.js microservices backend and a React chat UI.

## Status

This is an active build. The plumbing — auth, sessions, conversation storage, rolling memory, and the routing graph itself — is in place:

| Agent | Model | Status |
|---|---|---|
| `chat` | Groq (`openai/gpt-oss-120b`) | Working — general conversation, grounded in the conversation summary + recent history |
| `search` | Groq | Scaffolded — the router can send prompts here, but the handler is empty |
| `coding` | Gemini (`gemini-2.5-flash`) | Scaffolded — model is wired up, handler is empty |

The router will classify a prompt as `search`/`coding`/`image`/`pdf`/`ppt` today.

## Architecture

Four Node services behind an API gateway, plus a React frontend.

```mermaid
flowchart LR
    FE["Frontend<br/>React 19 + Vite"] -->|HTTP + session cookie| GW["Gateway<br/>Express 5"]
    GW -->|/api/auth| AUTH["Auth service<br/>Firebase verify + Mongo + Redis session"]
    GW -->|"/api/chat (protected)"| CHAT["Chat service<br/>Mongo + Redis"]
    GW -->|"/api/agents (protected)"| AGENTS["Agents service<br/>LangGraph"]
    AGENTS -->|save / load messages| CHAT
    AGENTS -->|prompt| LLM["Groq / Gemini"]
    AUTH --> MONGO[(MongoDB)]
    CHAT --> MONGO
    AGENTS --> MONGO
    AUTH --> REDIS[(Redis)]
    CHAT --> REDIS
    AGENTS --> REDIS
```

- **Gateway** — single entry point. Terminates CORS, reads the `session` cookie, resolves it in Redis, and proxies `/api/auth`, `/api/chat`, `/api/agents` to the right service, attaching the resolved `x-user-id` header.
- **Auth service** — verifies a Firebase ID token, upserts the user in MongoDB, and opens a 7-day Redis-backed session returned as an httpOnly cookie. The cookie carries only an opaque session id, never a JWT.
- **Chat service** — owns conversations and messages in MongoDB, plus a Redis-cached rolling window (last 20 messages, 2h TTL) that the agents service reads as fast working memory.
- **Agents service** — a LangGraph `StateGraph`: `memory → router → {chat|search|coding|image|pdf|ppt}`. The router asks an LLM to classify the prompt unless the frontend forces a specific agent. After a reply, a background job (fired without awaiting, so it never blocks the response) checks whether the conversation has passed 20 messages and, if so, folds the oldest ones into a running summary saved back on the conversation — so long chats don't blow the context window.

## Tech stack

| Layer | Stack |
|---|---|
| Frontend | React 19, Vite, Redux Toolkit, Tailwind CSS 4, Firebase Auth (Google sign-in), Axios |
| Gateway | Express 5, express-http-proxy, cors, cookie-parser, morgan |
| Auth service | Express 5, firebase-admin, Mongoose |
| Chat service | Express 5, Mongoose |
| Agents service | Express 5, LangGraph, LangChain core, `@langchain/groq`, `@langchain/google-genai`, Mongoose |
| Data | MongoDB (persistence), Redis (sessions + short-term memory) |

## Repo layout

```
backend/
├── docker-compose.yml         # Redis only — bring your own MongoDB
├── shared/redis/redis.js      # Shared ioredis client (REDIS_URL)
├── gateway/                   # API gateway / reverse proxy
└── services/
    ├── auth/                  # Firebase login → session, user model
    ├── chat/                  # Conversations, messages, memory cache
    └── agents/                # LangGraph router + specialist agents

frontend/
├── src/
│   ├── components/            # Sidebar, ChatArea, Markdown, CodeBlock, Artifact panel
│   ├── redux/                 # userSlice, chatSlice
│   └── pages/Home.jsx
├── features/                  # API call wrappers (chatApi, getCurrentUser)
└── utils/                     # axios instance, firebase client
```

## Getting started

### Prerequisites
- Node.js 18+
- MongoDB (local or Atlas) — one connection string works, or split per service
- Redis — a `docker-compose.yml` for Redis is included under `backend/`
- A Firebase project with **Google** sign-in enabled, plus a service account key for `firebase-admin`
- API keys for **Groq** and **Google Generative AI** (Gemini)

Each service reads its own `.env` and defaults `PORT` to `8001` when unset — set them explicitly as below or they'll collide.

### 1. Redis
```bash
cd backend
docker compose up -d
```

### 2. Auth service
```bash
cd backend/services/auth
npm install
```
Download a service account key from the Firebase console and save it as `serviceAccountKey.json` in this folder (it's git-ignored).

`.env`:
```
PORT=8001
MONGO_URI=mongodb://localhost:27017/cortexai
REDIS_URL=redis://localhost:6379
```
```bash
npm run dev
```

### 3. Chat service
```bash
cd backend/services/chat
npm install
```
`.env`:
```
PORT=8002
MONGO_URI=mongodb://localhost:27017/cortexai
REDIS_URL=redis://localhost:6379
```
```bash
npm run dev
```

### 4. Agents service
```bash
cd backend/services/agents
npm install
```
`.env`:
```
PORT=8003
MONGO_URI=mongodb://localhost:27017/cortexai
REDIS_URL=redis://localhost:6379
CHAT_SERVICE_URL=http://localhost:8002
GROQ_API_KEY=your_groq_key
GOOGLE_API_KEY=your_gemini_key
```
```bash
npm run dev
```

### 5. Gateway
```bash
cd backend/gateway
npm install
```
`.env`:
```
PORT=8000
FRONTEND_URL=http://localhost:5173
AUTH_SERVICE_URL=http://localhost:8001
CHAT_SERVICE_URL=http://localhost:8002
AGENTS_SERVICE_URL=http://localhost:8003
REDIS_URL=redis://localhost:6379
```
```bash
npm run dev
```

### 6. Frontend
```bash
cd frontend
npm install
```
`.env`:
```
VITE_SERVER_URL=http://localhost:8000
VITE_FIREBASE_API_KEY=your_firebase_web_api_key
```
```bash
npm run dev
```

The app runs on `http://localhost:5173` and talks to the gateway on `http://localhost:8000`.

## API (via the gateway)

| Route | Auth | Description |
|---|---|---|
| `POST /api/auth/login` | – | Body: `{ token }` (Firebase ID token). Verifies it, upserts the user, sets the session cookie. |
| `POST /api/auth/logout` | – | Clears the Redis session and the cookie. |
| `GET /api/me` | session | Returns the current user resolved from the session. |
| `POST /api/chat/create-conversation` | session | Creates a new conversation. |
| `GET /api/chat/get-conversations` | session | Lists the user's conversations, pinned first. |
| `PUT /api/chat/update-conversation/:id` | session | Rename and/or pin a conversation. |
| `DELETE /api/chat/delete-conversation/:id` | session | Deletes a conversation, its messages, and its cached memory. |
| `POST /api/agents/call-agent` | session | Body: `{ prompt, conversationId, agent? }`. Runs the graph, returns `{ response, agentUsed }`. Omit `agent` to let the router decide. |

## Frontend features

- Google sign-in only (Firebase), session persisted via an httpOnly cookie
- Sidebar with new chat, pin/unpin, rename, delete, collapse
- Chat area with quick-start suggestions per agent and an "agent used" badge on each reply
- Markdown rendering with fenced code blocks that pop into a slide-over **Artifact** panel (copy / download)

## Roadmap

- Implement the `search`, `coding`, `image`, `pdf`, and `ppt` agent handlers
- Root-level tooling to run all five services together (today: five separate `npm run dev`s)
- Tests, CI
- Pick a license
