// Must stay first: ESM evaluates imports in order, and auth.middleware.js pulls
// in redis.js, which reads REDIS_URL at import time.
import "dotenv/config";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import protect from "./middleware/auth.middleware.js";
import { getCurrentUser } from "./controllers/user.controller.js";
import { proxyWithHeaders } from "./utils/proxyWithHeaders.js";

const port = process.env.PORT || 8000;

const app = express();

app.use(express.json());

const allowedOrigins = (process.env.FRONTEND_URL || "")
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean);

app.use(cors({
    origin: (origin, callback) => {
        // No Origin header: curl, same-origin, server-to-server.
        if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
        console.warn(`CORS: blocked origin ${origin}. Allowed: ${allowedOrigins.join(", ")}`);
        return callback(null, false);
    },
    credentials: true
}))

app.use(cookieParser());

app.use("/api/auth", proxyWithHeaders(process.env.AUTH_SERVICE_URL));

app.use("/api/chat", protect, proxyWithHeaders(process.env.CHAT_SERVICE_URL));

app.use("/api/agents", protect, proxyWithHeaders(process.env.AGENTS_SERVICE_URL));

app.use("/api/me", protect, getCurrentUser);

app.get("/", (req, res) => {
    res.send("Gateway is running");
})

// Surfaces proxy failures as JSON instead of Express's default HTML error page.
app.use((err, req, res, next) => {
    console.error("Gateway error:", err);
    res.status(502).json({ message: "Gateway error", error: err.message });
})

app.listen(port, () => {
    console.log(`Gateway running on port ${port}`);
})