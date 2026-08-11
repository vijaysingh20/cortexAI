import "dotenv/config";
import express from "express";
import connectDB from "./config/db.js";
import router from "./routes/chat.routes.js";

const port = process.env.PORT || 8001;

const app = express();
app.use(express.json());
app.use("/", router);

app.listen(port, () => {
    console.log(`Chat service running on port ${port}`);
    connectDB();
})

app.get("/", (req, res) => {
    res.send("Chat service is running");
})