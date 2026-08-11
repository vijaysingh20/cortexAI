import express from "express";
import { callAgent } from "../controllers/agent.controller.js";

const router = express.Router();

router.post("/call-agent", callAgent);

export default router;