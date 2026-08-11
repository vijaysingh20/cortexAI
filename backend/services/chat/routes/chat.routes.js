import express from "express";
import { createConversation, getConversations, updateConversation, saveMessage, getMessages, deleteConversation } from "../controllers/chat.controller.js";

const router = express.Router();

router.post("/create-conversation", createConversation);
router.get("/get-conversations", getConversations);
router.put("/update-conversation/:conversationId", updateConversation);
router.post("/save-message", saveMessage);
router.get("/get-messages/:conversationId", getMessages);
router.delete("/delete-conversation/:conversationId", deleteConversation);

export default router;