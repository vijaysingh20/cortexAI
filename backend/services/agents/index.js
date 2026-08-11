// Must stay first: ESM evaluates imports in order, and llmModels.js constructs
// the Groq and Gemini clients at import time from GROQ_API_KEY / GOOGLE_API_KEY.
import "dotenv/config";
import express from "express";
import connectDB from "./config/db.js";
import router from "./routes/agent.routes.js";

const port = process.env.PORT || 8001;

const app = express();
app.use(express.json());
app.use("/", router);

app.listen(port, () => {
    console.log(`Agents service running on port ${port}`);
    connectDB();
})

app.get("/", (req, res) => {
    res.json({ message: "Hello from Agents service" });
})