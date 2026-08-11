// Must stay first: ESM evaluates imports in order, and the modules below read
// process.env at import time (redis.js in particular).
import "dotenv/config";
import express from "express";
import cookieParser from "cookie-parser";
import connectDB from "./config/db.js";
import router from "./routes/auth.route.js";

const port = process.env.PORT || 8001;

const app = express();
app.use(express.json());
app.use(cookieParser());
app.use("/", router);

app.listen(port, () => {
    console.log(`Auth service running on port ${port}`);
    connectDB();
})

app.get("/", (req, res) => {
    res.send("Auth service is running");
})